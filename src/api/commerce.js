/* ============================================================
   COMMERCE — marketplace checkout + PayPal (server-validated)
   ------------------------------------------------------------
   Prices are ALWAYS computed server-side from the content model
   (never trust the client). One recordPaid() owns marking an
   order paid — the demo path and the PayPal capture both call it.
   PayPal falls back to DEMO mode when creds are absent, so the
   whole flow works today and flips to live when keys are set:
     wrangler secret put PAYPAL_CLIENT_ID / PAYPAL_SECRET
     (+ optional var PAYPAL_ENV = "sandbox" | "live")
   ============================================================ */
import { json, requireAdmin, rateLimited } from '../lib/auth.js';
import { getContent } from '../lib/store.js';

const cents = (d) => Math.round(Number(d || 0) * 100);
const money = (c, sym) => (sym || '$') + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 0 });

function orderNo() {
  return 'NR-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 9000 + 1000);
}

async function marketplace(env) {
  const c = await getContent(env);
  return c.marketplace || { packages: [], addons: [], currency: 'USD', symbol: '$' };
}

// Server-authoritative pricing from the catalog.
function priceOrder(mkt, items, addonIds) {
  const pkgs = mkt.packages || [], addons = mkt.addons || [];
  const chosen = [], addonChosen = [];
  let subtotal = 0;
  for (const it of (items || [])) {
    const p = pkgs.find((x) => x.id === it.id);
    if (!p) continue;
    const qty = Math.max(1, Math.min(20, Number(it.qty) || 1));
    const line = cents(p.price) * qty;
    subtotal += line;
    chosen.push({ id: p.id, name: p.name, unit: p.unit || 'project', price: cents(p.price), qty, line });
  }
  for (const aid of (addonIds || [])) {
    const a = addons.find((x) => x.id === aid);
    if (!a) continue;
    const c = cents(a.price);
    subtotal += c;
    addonChosen.push({ id: a.id, name: a.name, price: c });
  }
  return { items: chosen, addons: addonChosen, subtotal, total: subtotal };
}

function paypalCfg(env) {
  const id = env.PAYPAL_CLIENT_ID, secret = env.PAYPAL_SECRET;
  const live = !!(id && secret);
  const base = (env.PAYPAL_ENV === 'live') ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  return { id, secret, live, base };
}

/* ---------- PUBLIC ---------- */

// POST /api/checkout  -> creates a pending order, returns order_no + total
export async function onCheckout({ request, env }) {
  const ip = request.headers.get('cf-connecting-ip') || 'anon';
  if (await rateLimited(env, 'checkout', ip, 12, 10 * 60000)) return json({ error: 'rate_limited', retryAfter: '10m' }, 429);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({ error: 'bad_body' }, 400);
  const cust = body.customer || {};
  if (!cust.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cust.email)) return json({ error: 'email_required' }, 400);
  if (!body.terms) return json({ error: 'terms_required' }, 400);
  const mkt = await marketplace(env);
  const priced = priceOrder(mkt, body.items, body.addonIds);
  if (!priced.items.length) return json({ error: 'empty_cart' }, 400);

  const no = orderNo();
  const now = Date.now();
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO orders (order_no,ts,status,customer_name,customer_email,items,addons,subtotal,total,currency,brief,timeline,terms,provider,updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).bind(no, now, 'pending', String(cust.name || '').slice(0, 200), String(cust.email).slice(0, 200),
        JSON.stringify(priced.items), JSON.stringify(priced.addons), priced.subtotal, priced.total,
        mkt.currency || 'USD', JSON.stringify(body.brief || {}), String(body.timeline || '').slice(0, 80), 1, 'pending', now).run();
    } catch (e) { return json({ error: 'db', message: e.message }, 500); }
  }
  const pp = paypalCfg(env);
  return json({ ok: true, order_no: no, total: priced.total, subtotal: priced.subtotal, currency: mkt.currency || 'USD', mode: pp.live ? 'paypal' : 'demo' });
}

async function loadOrder(env, no) {
  if (!env.DB || !no) return null;
  try { return await env.DB.prepare('SELECT * FROM orders WHERE order_no=?').bind(no).first(); } catch (e) { return null; }
}
async function markPaid(env, no, provider, ref) {
  if (!env.DB) return;
  try { await env.DB.prepare("UPDATE orders SET status=?, provider=?, provider_ref=?, updated_at=? WHERE order_no=?")
    .bind(provider === 'demo' ? 'demo' : 'paid', provider, ref || null, Date.now(), no).run(); } catch (e) {}
}

// POST /api/checkout/complete  (DEMO path — only when PayPal is not configured)
export async function onCheckoutComplete({ request, env }) {
  const { order_no } = await request.json().catch(() => ({}));
  const pp = paypalCfg(env);
  if (pp.live) return json({ error: 'use_paypal' }, 400); // real payments must go through capture
  const o = await loadOrder(env, order_no);
  if (!o) return json({ error: 'order_not_found' }, 404);
  await markPaid(env, order_no, 'demo', null);
  return json({ ok: true, order_no, status: 'demo' });
}

// GET /api/pay/config -> client SDK config
export async function onPayConfig({ env }) {
  const pp = paypalCfg(env);
  const mkt = await marketplace(env);
  return json({ mode: pp.live ? (env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox') : 'demo', clientId: pp.id || '', currency: mkt.currency || 'USD' });
}

async function ppToken(pp) {
  const r = await fetch(pp.base + '/v1/oauth2/token', {
    method: 'POST',
    headers: { authorization: 'Basic ' + btoa(pp.id + ':' + pp.secret), 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('paypal_auth_' + r.status);
  return (await r.json()).access_token;
}

// POST /api/pay/create  { order_no } -> creates a PayPal order for the server total
export async function onPayCreate({ request, env }) {
  const pp = paypalCfg(env);
  if (!pp.live) return json({ error: 'paypal_not_configured' }, 503);
  const { order_no } = await request.json().catch(() => ({}));
  const o = await loadOrder(env, order_no);
  if (!o) return json({ error: 'order_not_found' }, 404);
  if (o.status === 'paid') return json({ error: 'already_paid' }, 409);
  const token = await ppToken(pp);
  const amount = (o.total / 100).toFixed(2);
  const r = await fetch(pp.base + '/v2/checkout/orders', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ intent: 'CAPTURE', purchase_units: [{ reference_id: o.order_no, amount: { currency_code: o.currency || 'USD', value: amount } }] }),
  });
  const data = await r.json();
  if (!r.ok) return json({ error: 'paypal_create_failed', detail: data }, 502);
  try { await env.DB.prepare('UPDATE orders SET provider=?, provider_ref=?, updated_at=? WHERE order_no=?').bind('paypal', data.id, Date.now(), order_no).run(); } catch (e) {}
  return json({ ok: true, id: data.id });
}

// POST /api/pay/capture  { order_no } -> captures + marks paid
export async function onPayCapture({ request, env }) {
  const pp = paypalCfg(env);
  if (!pp.live) return json({ error: 'paypal_not_configured' }, 503);
  const { order_no, paypalOrderId } = await request.json().catch(() => ({}));
  const o = await loadOrder(env, order_no);
  if (!o) return json({ error: 'order_not_found' }, 404);
  const ppId = paypalOrderId || o.provider_ref;
  if (!ppId) return json({ error: 'no_paypal_order' }, 400);
  const token = await ppToken(pp);
  const r = await fetch(pp.base + '/v2/checkout/orders/' + ppId + '/capture', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  });
  const data = await r.json();
  if (!r.ok || (data.status && data.status !== 'COMPLETED')) return json({ error: 'capture_failed', detail: data }, 502);
  await markPaid(env, order_no, 'paypal', ppId);
  return json({ ok: true, order_no, status: 'paid' });
}

/* ---------- ADMIN ---------- */
// Admin-settable fulfillment states. 'paid'/'demo' are set by the pay flow;
// admin can advance an order to fulfilled/refunded/cancelled (or correct it).
const ORDER_STATUSES = ['pending', 'paid', 'demo', 'fulfilled', 'refunded', 'cancelled'];

// POST /api/admin/order/update { order_no, status } -> set fulfillment status
export async function onOrderUpdate({ request, env }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  if (!env.DB) return json({ error: 'no_db' }, 503);
  const { order_no, status } = await request.json().catch(() => ({}));
  if (!order_no || !ORDER_STATUSES.includes(status)) return json({ error: 'bad_status', allowed: ORDER_STATUSES }, 400);
  const o = await loadOrder(env, order_no);
  if (!o) return json({ error: 'order_not_found' }, 404);
  try { await env.DB.prepare('UPDATE orders SET status=?, updated_at=? WHERE order_no=?').bind(status, Date.now(), order_no).run(); }
  catch (e) { return json({ error: 'db', message: e.message }, 500); }
  return json({ ok: true, order_no, status });
}

export async function onAdminOrders({ request, env }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  if (!env.DB) return json({ ok: true, orders: [] });
  let rows = [];
  try { rows = (await env.DB.prepare('SELECT * FROM orders ORDER BY ts DESC LIMIT 300').all()).results || []; } catch (e) {}
  const orders = rows.map((o) => ({
    order_no: o.order_no, ts: o.ts, status: o.status, name: o.customer_name, email: o.customer_email,
    items: safe(o.items), addons: safe(o.addons), total: o.total, currency: o.currency, timeline: o.timeline,
    brief: safe(o.brief), provider: o.provider, provider_ref: o.provider_ref,
  }));
  return json({ ok: true, orders });
}
function safe(s) { try { return JSON.parse(s); } catch (e) { return null; } }
