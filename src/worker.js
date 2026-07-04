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
import { onCheckout, onCheckoutComplete, onPayConfig, onPayCreate, onPayCapture, onAdminOrders } from './api/commerce.js';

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
    return env.ASSETS.fetch(request);
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
