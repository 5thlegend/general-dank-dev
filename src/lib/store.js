/* ============================================================
   STORE — D1-backed content overrides + lead capture
   ------------------------------------------------------------
   Defensive by design: if env.DB is missing (D1 not provisioned
   yet / local demo) every function no-ops or returns safe
   defaults, so the site ALWAYS serves from code defaults.
   Times are epoch ms.
   ============================================================ */

import { DEFAULTS } from '../content.js';

/* ---------- deep merge: objects merge recursively; arrays + primitives replace ---------- */
export function deepMerge(base, over) {
  if (Array.isArray(over)) return over.slice();
  if (over && typeof over === 'object') {
    const out = base && typeof base === 'object' && !Array.isArray(base) ? { ...base } : {};
    for (const k of Object.keys(over)) out[k] = deepMerge(out[k], over[k]);
    return out;
  }
  return over === undefined ? base : over;
}

/* ---------- content overrides (the CMS document) ---------- */
export async function getOverrides(env) {
  if (!env.DB) return {};
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key='content'").first();
    return row && row.value ? JSON.parse(row.value) : {};
  } catch (e) { return {}; }
}

export async function setOverrides(env, obj) {
  if (!env.DB) return { error: 'no_db' };
  const v = JSON.stringify(obj || {});
  await env.DB.prepare(
    "INSERT INTO settings (key,value,updated_at) VALUES ('content',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at",
  ).bind(v, Date.now()).run();
  return { ok: true };
}

/* Effective content served to the live site = defaults deep-merged with overrides */
export async function getContent(env) {
  const merged = deepMerge(DEFAULTS, await getOverrides(env));
  merged.meta = { ...(merged.meta || {}), updated: merged.meta && merged.meta.updated };
  return merged;
}

/* ---------- leads (contact + CTA capture) ---------- */
export async function recordLead(env, lead) {
  if (!env.DB) return { ok: true, stored: false };
  try {
    await env.DB.prepare(
      'INSERT INTO leads (ts,name,email,message,intent,source) VALUES (?,?,?,?,?,?)',
    ).bind(
      Date.now(),
      String(lead.name || '').slice(0, 200),
      String(lead.email || '').slice(0, 200),
      String(lead.message || '').slice(0, 4000),
      String(lead.intent || '').slice(0, 80),
      String(lead.source || '').slice(0, 200),
    ).run();
    return { ok: true, stored: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function listLeads(env, limit = 200) {
  if (!env.DB) return [];
  try {
    return (await env.DB.prepare(
      'SELECT id,ts,name,email,message,intent,source FROM leads ORDER BY ts DESC LIMIT ?',
    ).bind(limit).all()).results || [];
  } catch (e) { return []; }
}

export async function metrics(env) {
  if (!env.DB) return { leads: 0, overridesSet: false };
  try {
    const leads = await env.DB.prepare('SELECT COUNT(*) c FROM leads').first();
    const recent = (await env.DB.prepare('SELECT id,ts,name,email,intent FROM leads ORDER BY ts DESC LIMIT 10').all()).results || [];
    const ov = await env.DB.prepare("SELECT updated_at FROM settings WHERE key='content'").first();
    return { leads: leads.c, recent, overridesSet: !!ov, contentUpdated: ov && ov.updated_at };
  } catch (e) { return { error: e.message }; }
}
