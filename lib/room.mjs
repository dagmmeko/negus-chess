// A room holds one friendly game between two phones. The store only has to remember it for a while:
// both phones keep the whole game too, so if the store forgets, either of them puts the room back.
const AZ = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', DAY = 86400, HERE = 14000; // seconds kept, ms without a sign before a player counts as away
const okCode = c => typeof c === 'string' && /^[A-HJKMNP-Z2-9]{6}$/.test(c), okId = i => typeof i === 'string' && /^[\w-]{16,40}$/.test(i), okMoves = m => typeof m === 'string' && m.length < 1700 && /^(?:[\w-]{2}(?:~[2-5])?)*$/.test(m), okSide = s => s === 1 || s === -1;
const code = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => AZ[b % AZ.length]).join('');

export async function room(store, q) {
  const { op, id, c } = q || {}; if (!okId(id)) return [400, { e: 'bad' }];
  const save = r => { r.v++; return store.set('r:' + r.c, r, DAY); }, seen = (r, w) => store.set(`s:${r.c}:${w}`, Date.now(), 120);
  if (op === 'create') {
    if (!okSide(q.side)) return [400, { e: 'bad' }];
    let k = code(); for (let i = 0; i < 4 && await store.get('r:' + k); i++) k = code();
    const r = { c: k, v: 0, n: 1, a: id, b: null, sa: q.side, m: '', x: 0 }; await save(r); await seen(r, 'a'); return view(r, 'a', false);
  }
  if (!okCode(c)) return [400, { e: 'bad' }];
  let r = await store.get('r:' + c);
  if (op === 'heal') { // a phone that is still in the game puts back what the store has lost
    if (!(q.n >= 1 && q.n < 1e4) || !okMoves(q.m) || !okSide(q.sa)) return [400, { e: 'bad' }]; const w = q.host ? 'a' : 'b';
    if (!r) { r = { c, v: 0, n: q.n, a: null, b: null, sa: q.sa, m: q.m, x: 0 }; r[w] = id; await save(r); }
    else if (!r[w]) { r[w] = id; if (q.n > r.n || (q.n === r.n && q.m.startsWith(r.m))) { r.n = q.n; r.m = q.m; r.sa = q.sa; } await save(r); }
  }
  if (!r) return [404, { e: 'gone' }];
  let w = r.a === id ? 'a' : r.b === id ? 'b' : null;
  if (op === 'join' && !w) { if (r.b || !r.a) return [409, { e: 'full' }]; r.b = id; w = 'b'; await save(r); }
  if (!w) return [403, { e: 'full' }];
  const my = w === 'a' ? r.sa : -r.sa;
  if (op === 'move') { if (!okMoves(q.m)) return [400, { e: 'bad' }]; if (q.n === r.n && !r.x && q.m.length > r.m.length && q.m.startsWith(r.m)) { r.m = q.m; await save(r); } }
  else if (op === 'resign') { if (q.n === r.n && !r.x) { r.x = my; await save(r); } }
  else if (op === 'again') { if (q.n === r.n) { r.n++; r.m = ''; r.x = 0; r.sa = -r.sa; await save(r); } }
  if (op !== 'get' || q.hb) await seen(r, w);
  const o = await store.get(`s:${r.c}:${w === 'a' ? 'b' : 'a'}`);
  return view(r, w, Date.now() - (o || 0) < HERE);
}
const view = (r, w, on) => [200, { c: r.c, v: r.v, n: r.n, m: r.m, x: r.x, sa: r.sa, me: w === 'a' ? r.sa : -r.sa, host: w === 'a', ready: !!(r.a && r.b), on }];
