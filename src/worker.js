/* ============================================================
   GENERAL DANK — COMMAND CENTER · Cloudflare Worker entry
   ------------------------------------------------------------
   • Static files live in /public, served by the ASSETS binding.
   • /api/* dispatches to handler modules ({ env, request }).
   • All content is served from D1 (merged over code defaults);
     admin writes are token-gated. No paywall — this is a
     founder command center, not a paid membership world.
   ============================================================ */

import {
  onConfig, onContact, onMetrics, onContentGet, onContentSave, onLeads,
} from './api/admin.js';
import { onUpload, onMediaList, onMediaDelete, serveMedia } from './api/media.js';
import { onLogin, onLogout } from './lib/auth.js';
import { onCheckout, onCheckoutComplete, onPayConfig, onPayCreate, onPayCapture, onAdminOrders, onOrderUpdate } from './api/commerce.js';

// "METHOD /path" -> handler
const ROUTES = {
  // public
  'GET /api/config': onConfig,
  'POST /api/contact': onContact,
  // marketplace / checkout (public; prices computed server-side)
  'POST /api/checkout': onCheckout,
  'POST /api/checkout/complete': onCheckoutComplete,
  'GET /api/pay/config': onPayConfig,
  'POST /api/pay/create': onPayCreate,
  'POST /api/pay/capture': onPayCapture,
  'GET /api/admin/orders': onAdminOrders,
  'POST /api/admin/order/update': onOrderUpdate,
  // auth (login exchanges ADMIN_TOKEN for an HttpOnly session cookie)
  'POST /api/admin/login': onLogin,
  'POST /api/admin/logout': onLogout,
  // admin (gated inside each handler by ADMIN_TOKEN)
  'GET /api/admin/metrics': onMetrics,
  'GET /api/admin/content': onContentGet,
  'POST /api/admin/content': onContentSave,
  'GET /api/admin/leads': onLeads,
  // media manager (upload/list/delete gated; serve is public via /media/ prefix)
  'POST /api/admin/upload': onUpload,
  'GET /api/admin/media': onMediaList,
  'POST /api/admin/media/delete': onMediaDelete,
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      const handler = ROUTES[`${request.method} ${url.pathname}`];
      if (!handler) return json({ error: 'not_found', path: url.pathname }, 404);
      try {
        return await handler({ request, env, waitUntil: ctx.waitUntil.bind(ctx) });
      } catch (err) {
        console.log('worker_exception', url.pathname, String((err && err.stack) || err));
        return json({ error: 'worker_exception', message: String((err && err.message) || err) }, 500);
      }
    }

    // Public media (R2) — served at /media/<key>
    if (url.pathname.startsWith('/media/')) {
      try { return await serveMedia(request, env); }
      catch (err) { console.log('media_exception', String((err && err.stack) || err)); return new Response('media error', { status: 500 }); }
    }

    // Everything else -> static assets in /public (SPA-style; 404s fall back to index)
    const res = await env.ASSETS.fetch(request);
    return withSecurity(res);
  },
};

// Content Security Policy — defense-in-depth. No inline scripts in our HTML;
// inline STYLE attributes are used (style-src unsafe-inline). Google Fonts +
// PayPal SDK allowlisted; framing denied.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://www.paypal.com https://*.paypal.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  "connect-src 'self' https://*.paypal.com",
  "frame-src https://*.paypal.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function withSecurity(res) {
  const h = new Headers(res.headers);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('X-Frame-Options', 'DENY');
  h.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if ((h.get('content-type') || '').includes('text/html')) h.set('Content-Security-Policy', CSP);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
