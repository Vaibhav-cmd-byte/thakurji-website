// Tiny Firestore REST client for the public pages (no SDK download).
// Reads the live menu (prices / sold out / new items) and saves orders.
import { FIREBASE } from './firebase-config.js';

const ON = !!(FIREBASE.apiKey && FIREBASE.projectId);
const BASE = ON ? `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents` : '';
const CACHE = 'tjMenuV1';

export const liveEnabled = ON;

// Returns the menu overrides object, or null. Never throws, never waits more than ~2.5 s.
export async function loadMenu() {
  if (!ON) return null;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch {}
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(`${BASE}/settings/menu?key=${FIREBASE.apiKey}`, { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (r.status === 404) { try { localStorage.removeItem(CACHE); } catch {} return null; }
    if (!r.ok) return cached;
    const doc = await r.json();
    const m = JSON.parse(doc?.fields?.data?.stringValue || 'null');
    try { localStorage.setItem(CACHE, JSON.stringify(m)); } catch {}
    return m;
  } catch { return cached; }
}

// Firestore REST typed values
const val = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(val) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } };
};

// order = { name, phone, items:[{name, qty, amount}], total, note, source }
// Fire-and-forget: keepalive lets it finish even while WhatsApp opens.
export function saveOrder(order) {
  if (!ON) return;
  const o = {
    name: String(order.name || '').slice(0, 60),
    phone: String(order.phone || '').replace(/[^\d+]/g, '').slice(0, 15),
    items: (order.items || []).slice(0, 40).map((i) => ({ name: String(i.name).slice(0, 80), qty: String(i.qty).slice(0, 30), amount: i.amount == null ? null : Math.round(i.amount) })),
    total: Math.round(order.total || 0),
    note: String(order.note || '').slice(0, 300),
    source: String(order.source || 'website').slice(0, 30),
    status: 'new',
    createdAt: new Date(),
  };
  try {
    fetch(`${BASE}/orders?key=${FIREBASE.apiKey}`, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) }),
    }).catch(() => {});
  } catch {}
}
