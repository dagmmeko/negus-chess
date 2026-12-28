import { getCache } from '@vercel/functions';
import { room } from '../lib/room.mjs';

// open to any origin on purpose: the Android app calls it from its own address, and a room is only reachable with its code
const H = { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-max-age': '86400' };
export const OPTIONS = () => new Response(null, { status: 204, headers: H });
const store = () => { const k = getCache({ namespace: 'negus-room' }); return { get: a => k.get(a), set: (a, v, ttl) => k.set(a, v, { ttl }) }; };
// open /api/room in a browser to see that rooms work: two made-up players meet, one moves, the other sees it
const me = crypto.randomUUID().slice(0, 8);
export async function GET() {
  try {
    const s = store(), t = Date.now(), A = crypto.randomUUID(), B = crypto.randomUUID(), [, r] = await room(s, { op: 'create', id: A, side: 1 }), j = await room(s, { op: 'join', id: B, c: r.c });
    await room(s, { op: 'move', id: A, c: r.c, n: 1, m: 'Mc' }); const [, g] = await room(s, { op: 'get', id: B, c: r.c }), last = await s.get('check'); await s.set('check', { by: me, at: t }, 3600);
    return new Response(JSON.stringify({ ok: j[0] === 200 && g.ready && g.on && g.me === -1 && g.m === 'Mc', ms: Date.now() - t, by: me, last: last || null }), { headers: H });
  } catch (e) { console.error(e); return new Response(JSON.stringify({ ok: false }), { status: 500, headers: H }); }
}
export async function POST(req) {
  let out;
  try {
    const t = await req.text(); if (t.length > 4000) out = [413, { e: 'bad' }];
    else out = await room(store(), JSON.parse(t));
  } catch (e) { out = e instanceof SyntaxError ? [400, { e: 'bad' }] : [500, { e: 'down' }]; if (out[0] === 500) console.error(e); }
  return new Response(JSON.stringify(out[1]), { status: out[0], headers: H });
}
