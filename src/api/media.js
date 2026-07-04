/* ============================================================
   MEDIA API — R2-backed asset manager for the admin dashboard
   ------------------------------------------------------------
   POST /api/admin/upload        (gated) multipart file -> R2
   GET  /api/admin/media         (gated) list objects
   POST /api/admin/media/delete  (gated) { key } -> delete
   GET  /media/<key>             PUBLIC  serve object from R2
   Uploads are image-only, size-capped, admin-token gated.
   ============================================================ */

import { json, requireAdmin } from '../lib/auth.js';

const MAX_BYTES = 8 * 1024 * 1024; // 8MB
// image-only allowlist (NO svg — svg can carry script and we serve same-origin)
const TYPES = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
};

function slug(name) {
  return String(name || 'file').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
}

export async function onUpload({ request, env }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  if (!env.MEDIA) return json({ error: 'media_not_configured' }, 503);
  let form;
  try { form = await request.formData(); } catch (e) { return json({ error: 'bad_form' }, 400); }
  const file = form.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') return json({ error: 'no_file' }, 400);
  const type = file.type || '';
  const ext = TYPES[type];
  if (!ext) return json({ error: 'unsupported_type', detail: type, allowed: Object.keys(TYPES) }, 415);
  const buf = await file.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) return json({ error: 'too_large', maxBytes: MAX_BYTES }, 413);
  const id = (crypto.randomUUID && crypto.randomUUID().slice(0, 8)) || String(Date.now());
  const key = `uploads/${slug(file.name)}-${id}.${ext}`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
  return json({ ok: true, key, url: '/media/' + key, size: buf.byteLength, type });
}

export async function onMediaList({ request, env }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  if (!env.MEDIA) return json({ ok: true, media: [] });
  const list = await env.MEDIA.list({ prefix: 'uploads/', limit: 500 });
  const media = (list.objects || []).map((o) => ({
    key: o.key, url: '/media/' + o.key, size: o.size, uploaded: o.uploaded ? +new Date(o.uploaded) : null,
  })).sort((a, b) => (b.uploaded || 0) - (a.uploaded || 0));
  return json({ ok: true, media });
}

export async function onMediaDelete({ request, env }) {
  const denied = await requireAdmin(env, request); if (denied) return denied;
  if (!env.MEDIA) return json({ error: 'media_not_configured' }, 503);
  const { key } = await request.json().catch(() => ({}));
  if (!key || key.indexOf('..') !== -1 || !key.startsWith('uploads/')) return json({ error: 'bad_key' }, 400);
  await env.MEDIA.delete(key);
  return json({ ok: true });
}

// PUBLIC — GET /media/<key>
export async function serveMedia(request, env) {
  const url = new URL(request.url);
  let key = decodeURIComponent(url.pathname.replace(/^\/media\//, ''));
  if (!key || key.indexOf('..') !== -1 || key.startsWith('/')) return new Response('bad key', { status: 400 });
  if (!env.MEDIA) return new Response('not found', { status: 404 });
  const obj = await env.MEDIA.get(key);
  if (!obj || !obj.body) return new Response('not found', { status: 404 });
  const headers = new Headers();
  headers.set('content-type', (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream');
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  if (obj.httpEtag) headers.set('etag', obj.httpEtag);
  return new Response(obj.body, { headers });
}
