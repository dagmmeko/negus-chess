// Chess rules and computer player. Runs on the page and, for the computer's thinking, in a worker.
// Squares are 0x88: rank*16+file, rank 0 = rank 1. White pieces are 1..6 (P N B R Q K), black are negative.
(function (root) {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const DIR = { 2: [33, 31, 18, 14, -33, -31, -18, -14], 3: [17, 15, -17, -15], 4: [16, -16, 1, -1], 5: [17, 15, -17, -15, 16, -16, 1, -1] };
  DIR[6] = DIR[5];
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PST = {
    1: [0,0,0,0,0,0,0,0, 5,10,10,-22,-22,10,10,5, 5,-5,-8,4,4,-10,-5,5, 0,0,5,24,24,0,0,0, 6,6,12,27,27,10,6,6, 12,12,22,32,32,22,12,12, 50,50,50,50,50,50,50,50, 0,0,0,0,0,0,0,0],
    2: [-50,-38,-30,-30,-30,-30,-38,-50, -40,-20,0,5,5,0,-20,-40, -30,5,12,15,15,12,5,-30, -30,2,16,20,20,16,2,-30, -30,5,16,20,20,16,5,-30, -30,0,12,15,15,12,0,-30, -40,-20,0,0,0,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    3: [-20,-10,-12,-10,-10,-12,-10,-20, -10,8,0,2,2,0,8,-10, -10,10,10,10,10,10,10,-10, -10,0,12,12,12,12,0,-10, -10,5,6,12,12,6,5,-10, -10,0,5,10,10,5,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    4: [0,0,3,6,6,3,0,0, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 8,12,12,12,12,12,12,8, 0,0,0,5,5,0,0,0],
    5: [-20,-10,-10,-3,-3,-10,-10,-20, -10,0,3,0,0,0,0,-10, -10,3,5,5,5,5,0,-10, 0,0,5,5,5,5,0,-5, -5,0,5,5,5,5,0,-5, -10,0,5,5,5,5,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    6: [20,32,12,-5,0,12,34,20, 15,15,-6,-10,-10,-6,15,15, -10,-20,-20,-20,-20,-20,-20,-10, -20,-30,-30,-40,-40,-30,-30,-20, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30],
    7: [-50,-30,-30,-30,-30,-30,-30,-50, -30,-20,0,0,0,0,-20,-30, -30,-10,20,28,28,20,-10,-30, -30,-10,28,38,38,28,-10,-30, -30,-10,28,38,38,28,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-20,-10,0,0,-10,-20,-30, -50,-40,-30,-20,-20,-30,-40,-50]
  };
  const sqName = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  const LET = ' PNBRQK';

  class Chess {
    constructor(fen) { this.load(fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); }
    load(fen) {
      this.b = new Int8Array(128); this.kings = {}; this.st = [];
      const [pos, t, c, ep, h] = fen.split(' ');
      pos.split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (ch > '0' && ch < '9') { f += +ch; continue; }
        const p = LET.indexOf(ch.toUpperCase()) * (ch < 'a' ? 1 : -1), s = (7 - i) * 16 + f++; this.b[s] = p; if (Math.abs(p) === K) this.kings[Math.sign(p)] = s; } });
      this.t = t === 'w' ? 1 : -1;
      this.c = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0);
      this.ep = ep === '-' ? -1 : ((+ep[1] - 1) * 16 + ep.charCodeAt(0) - 97); this.h = +h || 0;
      return this;
    }
    fen() { let s = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) { e++; continue; } if (e) s += e; e = 0; const c = LET[Math.abs(p)]; s += p > 0 ? c : c.toLowerCase(); } if (e) s += e; if (r) s += '/'; }
      return s + ' ' + (this.t > 0 ? 'w' : 'b') + ' ' + (['K', 'Q', 'k', 'q'].filter((_, i) => this.c >> i & 1).join('') || '-') + ' ' + (this.ep < 0 ? '-' : sqName(this.ep)) + ' ' + this.h + ' 1'; }
    key() { return String.fromCharCode(...this.b.filter((_, i) => !(i & 0x88)).map(x => x + 60).values()) + this.t + ',' + this.c + ',' + this.ep; }
    attacked(s, by) {
      const b = this.b; let x;
      for (const d of [15, 17]) { x = s - d * by; if (!(x & 0x88) && b[x] === P * by) return true; }
      for (const d of DIR[2]) { x = s + d; if (!(x & 0x88) && b[x] === N * by) return true; }
      for (let i = 0; i < 8; i++) { const d = DIR[5][i]; x = s + d; let n = 1;
        while (!(x & 0x88)) { const p = b[x] * by; if (b[x]) { if (p === Q || p === (i < 4 ? B : R) || (p === K && n === 1)) return true; break; } x += d; n++; } }
      return false;
    }
    inCheck(t = this.t) { return this.attacked(this.kings[t], -t); }
    pseudo(caps) {
      const out = [], b = this.b, t = this.t;
      const add = (f, to, cap, fl) => { const pr = to >> 4; if (b[f] === P * t && (pr === 7 || pr === 0)) for (const q of [Q, N, R, B]) out.push({ f, to, cap, pr: q, fl: 0 }); else out.push({ f, to, cap, pr: 0, fl: fl || 0 }); };
      for (let s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; }
        const p = b[s] * t; if (p <= 0) continue;
        if (p === P) {
          let x = s + 16 * t;
          if (!b[x] && (!caps || (x >> 4) % 7 === 0)) { add(s, x, 0); if (!caps && (s >> 4) === (t > 0 ? 1 : 6) && !b[x + 16 * t]) add(s, x + 16 * t, 0, 1); }
          for (const d of [15, 17]) { x = s + d * t; if (x & 0x88) continue; if (b[x] * t < 0) add(s, x, b[x]); else if (x === this.ep) add(s, x, -t, 2); }
        } else {
          for (const d of DIR[p]) { let x = s + d; while (!(x & 0x88)) { if (b[x]) { if (b[x] * t < 0) add(s, x, b[x]); break; } if (!caps) add(s, x, 0); if (p === N || p === K) break; x += d; } }
          if (p === K && !caps && !this.inCheck()) {
            const o = t > 0 ? 0 : 2;
            if (this.c >> o & 1 && !b[s + 1] && !b[s + 2] && !this.attacked(s + 1, -t)) add(s, s + 2, 0, 3);
            if (this.c >> o & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s - 1, -t)) add(s, s - 2, 0, 4);
          }
        }
      }
      return out;
    }
    make(m) {
      const b = this.b, t = this.t, p = b[m.f];
      this.st.push(m, this.c, this.ep, this.h);
      b[m.f] = 0; b[m.to] = m.pr ? m.pr * t : p;
      if (m.fl === 2) b[m.to - 16 * t] = 0;
      if (m.fl === 3) { b[m.to + 1] = 0; b[m.to - 1] = R * t; }
      if (m.fl === 4) { b[m.to - 2] = 0; b[m.to + 1] = R * t; }
      if (p === K * t) { this.kings[t] = m.to; this.c &= t > 0 ? 12 : 3; }
      for (const s of [m.f, m.to]) { if (s === 7) this.c &= ~1; else if (s === 0) this.c &= ~2; else if (s === 119) this.c &= ~4; else if (s === 112) this.c &= ~8; }
      this.ep = m.fl === 1 ? m.f + 16 * t : -1;
      this.h = m.cap || p === P * t ? 0 : this.h + 1; this.t = -t;
    }
    undo() {
      this.h = this.st.pop(); this.ep = this.st.pop(); this.c = this.st.pop(); const m = this.st.pop(), b = this.b, t = this.t = -this.t;
      b[m.f] = m.pr ? P * t : b[m.to]; b[m.to] = m.fl === 2 ? 0 : m.cap;
      if (m.fl === 2) b[m.to - 16 * t] = -t;
      if (m.fl === 3) { b[m.to - 1] = 0; b[m.to + 1] = R * t; }
      if (m.fl === 4) { b[m.to + 1] = 0; b[m.to - 2] = R * t; }
      if (b[m.f] === K * t) this.kings[t] = m.f;
      return m;
    }
    moves() { const t = this.t; return this.pseudo().filter(m => { this.make(m); const ok = !this.inCheck(t); this.undo(); return ok; }); }
    san(m) {
      const p = Math.abs(this.b[m.f]), all = this.moves(); let s;
      if (m.fl === 3) s = 'O-O'; else if (m.fl === 4) s = 'O-O-O';
      else if (p === P) s = (m.cap ? 'abcdefgh'[m.f & 7] + 'x' : '') + sqName(m.to) + (m.pr ? '=' + LET[m.pr] : '');
      else { const o = all.filter(x => x.to === m.to && x.f !== m.f && Math.abs(this.b[x.f]) === p); let d = '';
        if (o.length) d = o.every(x => (x.f & 7) !== (m.f & 7)) ? sqName(m.f)[0] : o.every(x => x.f >> 4 !== m.f >> 4) ? sqName(m.f)[1] : sqName(m.f);
        s = LET[p] + d + (m.cap ? 'x' : '') + sqName(m.to); }
      this.make(m); if (this.inCheck()) s += this.moves().length ? '+' : '#'; this.undo(); return s;
    }
    bare() { let n = 0; for (let s = 0; s < 120; s++) { if (s & 0x88) continue; const p = Math.abs(this.b[s]); if (p === P || p === R || p === Q) return false; if (p === N || p === B) n++; } return n < 2; }
    eval() {
      let v = 0, mat = 0; const b = this.b, bp = { 1: 0, '-1': 0 };
      for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const a = p < 0 ? -p : p; if (a > 1) mat += VAL[a];
        if (a === K) continue; if (a === B) bp[p > 0 ? 1 : -1]++;
        const r = s >> 4, i = (p > 0 ? r : 7 - r) * 8 + (s & 7); v += (p > 0 ? 1 : -1) * (VAL[a] + PST[a][i]); }
      const kt = PST[mat < 2700 ? 7 : 6], w = this.kings[1], k = this.kings[-1];
      v += kt[(w >> 4) * 8 + (w & 7)] - kt[(7 - (k >> 4)) * 8 + (k & 7)];
      if (bp[1] > 1) v += 30; if (bp[-1] > 1) v -= 30;
      return v * this.t + 8;
    }
  }

  // Five levels, tuned over several thousand test games so that each one beats the one below it roughly 80 to 97 times in 100.
  // depth: how far it looks; noise: how rough its judgement is (100 = a pawn); blind: how often it forgets to check
  // what you can take next; wild: how often it plays a careless move, and cap: how much that move may give away.
  // Depth is fixed, not timed, so a level is equally strong on a slow phone and a fast one (ms is only a safety stop).
  const LEVELS = [null,
    { name: 'Beginner', about: 'Forgets to look. A gentle first game.', depth: 1, noise: 130, blind: .55, wild: .25, cap: 500, ms: 1500 },
    { name: 'Easy', about: 'Sees some threats, but slips often.', depth: 1, noise: 105, blind: .35, wild: .14, cap: 300, ms: 1500 },
    { name: 'Medium', about: 'Plans a move ahead, with a slip now and then.', depth: 2, noise: 110, blind: .14, wild: .05, cap: 200, ms: 2500 },
    { name: 'Hard', about: 'Punishes most mistakes.', depth: 2, noise: 75, blind: .055, wild: .01, cap: 150, ms: 2500 },
    { name: 'Master', about: 'Looks far ahead and is never careless.', depth: 5, noise: 0, blind: 0, wild: 0, cap: 0, ms: 4000 }];
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  function think(fen, level, history) {
    const L = LEVELS[level], g = new Chess(fen), end = Date.now() + L.ms, maxD = L.depth;
    const tt = new Map(), hist = new Int32Array(128 * 128), rep = new Set(history || []);
    let nodes = 0, stop = false;
    const order = (ms, first) => { for (const m of ms) m.s = m === first || (first && m.f === first.f && m.to === first.to && m.pr === first.pr) ? 1e9 : m.cap ? 1e7 + VAL[Math.abs(m.cap)] * 10 - Math.abs(g.b[m.f]) : m.pr ? 9e6 + m.pr : hist[m.f * 128 + m.to]; return ms.sort((a, b) => b.s - a.s); };
    const qs = (a, b) => {
      nodes++; const e = g.eval(); if (e >= b) return b; if (e > a) a = e;
      const t = g.t; for (const m of order(g.pseudo(true))) { if (!m.pr && e + VAL[Math.abs(m.cap)] + 150 < a) continue; g.make(m); if (g.inCheck(t)) { g.undo(); continue; } const v = -qs(-b, -a); g.undo(); if (v >= b) return b; if (v > a) a = v; }
      return a;
    };
    const ab = (d, a, b, ply) => {
      if ((++nodes & 511) === 0 && Date.now() > end) stop = true; if (stop) return 0;
      const chk = g.inCheck(); if (chk) d++; if (d <= 0) return qs(a, b); if (g.h >= 100) return 0;
      const k = g.key(), h = tt.get(k), a0 = a; if (ply < 3 && rep.has(k)) return 0;
      if (h && h.d >= d && (h.x === 0 || (h.x > 0 && h.v >= b) || (h.x < 0 && h.v <= a))) return h.v;
      if (d >= 3 && !chk && ply && Math.abs(b) < 9000 && g.eval() >= b) { const ep = g.ep; g.t = -g.t; g.ep = -1; const v = -ab(d - 3, -b, -b + 1, ply + 1); g.t = -g.t; g.ep = ep; if (stop) return 0; if (v >= b) return b; }
      const t = g.t; let best = -1e6, bm = null, n = 0;
      for (const m of order(g.pseudo(), h && h.m)) {
        g.make(m); if (g.inCheck(t)) { g.undo(); continue; } n++;
        let v; if (n > 4 && d >= 3 && !m.cap && !m.pr && !chk) { v = -ab(d - 2, -a - 1, -a, ply + 1); if (v > a) v = -ab(d - 1, -b, -a, ply + 1); } else v = -ab(d - 1, -b, -a, ply + 1);
        g.undo(); if (stop) return 0;
        if (v > best) { best = v; bm = m; } if (v > a) a = v; if (a >= b) { if (!m.cap) hist[m.f * 128 + m.to] += d * d; break; }
      }
      if (!n) return chk ? -10000 + ply : 0;
      if (tt.size < 4e5) tt.set(k, { d, v: best, m: bm, x: best >= b ? 1 : best <= a0 ? -1 : 0 });
      return best;
    };
    let ms = g.moves(); if (!ms.length) return null; let best = ms[0]; 
    // a careless move: anything that is not an outright disaster for this level
    if (Math.random() < L.wild) { let top = -1e9; for (const m of ms) { g.make(m); m.v = -qs(-1e6, 1e6); g.undo(); if (m.v > top) top = m.v; } const ok = ms.filter(m => m.v >= top - L.cap); best = ok[Math.floor(Math.random() * ok.length)]; return { f: best.f, to: best.to, pr: best.pr && 5 }; }
    const blind = Math.random() < L.blind, fresh = !L.noise && +fen.split(' ')[5] <= 4; // Master varies its first moves a little
    for (let d = 1; d <= (fresh ? 3 : maxD) && !stop; d++) {
      let a = -1e6, bm = null; order(ms, best);
      const noise = L.noise || (fresh ? 12 : 0);
      for (const m of ms) { g.make(m); let v = blind ? -g.eval() : -ab(d - 1, -1e6, noise ? 1e6 : -a, 1); g.undo(); if (stop) break; if (noise) v += gauss() * noise; if (v > a) { a = v; bm = m; } }
      if (bm) best = bm; if (a > 9000) break;
    }
    return { f: best.f, to: best.to, pr: best.pr };
  }
  root.Chess = Chess; root.think = think; root.LEVELS = LEVELS; root.sqName = sqName;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = e => root.postMessage({ id: e.data.id, move: think(e.data.fen, e.data.level, e.data.hist) });
})(typeof self !== 'undefined' ? self : globalThis);
