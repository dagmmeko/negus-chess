import { getCache } from '@vercel/functions';
import { room } from '../lib/room.mjs';

// open to any origin on purpose: the Android app calls it from its own address, and a room is only reachable with its code
const H = { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-max-age': '86400' };
export const OPTIONS = () => new Response(null, { status: 204, headers: H });
export async function POST(req) {
  let out;
  try {
    const t = await req.text(); if (t.length > 4000) out = [413, { e: 'bad' }];
    else { const k = getCache({ namespace: 'negus-room' }); out = await room({ get: a => k.get(a), set: (a, v, ttl) => k.set(a, v, { ttl }) }, JSON.parse(t)); }
  } catch (e) { out = e instanceof SyntaxError ? [400, { e: 'bad' }] : [500, { e: 'down' }]; if (out[0] === 500) console.error(e); }
  return new Response(JSON.stringify(out[1]), { status: out[0], headers: H });
}
