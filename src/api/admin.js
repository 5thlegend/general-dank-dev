/* ============================================================
   ADMIN API — Command Center backend (CMS + leads)
   ------------------------------------------------------------
   /api/config           PUBLIC  — merged content for the live site
   /api/contact          PUBLIC  — capture a lead
   /api/admin/*          GATED   — Authorization: Bearer <ADMIN_TOKEN>
   ADMIN_TOKEN is a Worker secret; if unset admin is locked (503).
   ============================================================ */

import {
  getContent, getOverrides, setOverrides, recordLead, listLeads, metrics,
} from '../lib/store.js';
import { json, requireAdmin, rateLimited } from '../lib/auth.js';

/* ---------- PUBLIC ---------- */
export async function onConfig({ env }) {
  return json(await getContent(env));
}

export async function onContact({ env, request }) {
  const ip = request.headers.get('cf-connecting-ip') || 'anon';
  if (await rateLimited(env, 'contact', ip, 5, 10 * 60000)) return json({ error: 'rate_limited', retryAfter: '10m' }, 429);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({ error: 'bad_body' }, 400);
  if (!body.email && !body.name && !body.message) return json({ error: 'empty' }, 400);
  const res = await recordLead(env, body);
  return json(res);
}

/* ---------- ADMIN (gated) ---------- */
export async function onMetrics({ env, request }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  return json({ ok: true, metrics: await metrics(env) });
}

// GET /api/admin/content -> { overrides, merged, defaultsAvailable }
export async function onContentGet({ env, request }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  return json({ ok: true, overrides: await getOverrides(env), merged: await getContent(env) });
}

// POST /api/admin/content  body = full overrides object (REPLACES overrides)
export async function onContentSave({ env, request }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'bad_body' }, 400);
  const res = await setOverrides(env, body);
  return json({ ...res, merged: await getContent(env) });
}

export async function onLeads({ env, request }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  return json({ ok: true, leads: await listLeads(env) });
}
