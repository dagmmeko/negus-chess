// The four places you can play in: board artwork, light, sky, ground and scenery.
(function () {
  const PI = Math.PI, T = THREE, F = "'Noto Serif Ethiopic',serif";
  const rnd = s => { let a = s; return () => { a = (a * 16807 + 11) % 2147483647; return a / 2147483647; }; };
  const noise = (x, y) => Math.sin(x * 1.3 + Math.sin(y * .9) * 1.7) * .5 + Math.sin(y * 1.7 + Math.sin(x * 1.1 + 2) * 1.4) * .35 + Math.sin((x + y) * 3.1) * .15;
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // sunI, amb[2] and rim are kept low on purpose: cotton and ivory must never burn out to white
  const BOARDS = [
    { id: 'lalibela', name: 'Lalibela', am: 'ላሊበላ', light: '#b99c74', dark: '#5c2a20', frame: '#3a1713', inkc: '#e2b866', pat: ['#b8812c', '#cdb98f', '#1f5a44'], edge: '#2a100d',
      sky: ['#2f4f7d', '#c98d68', '#e0a36a'], fog: '#a8705a', sun: '#ffd9a8', sunI: 1.95, amb: ['#d3d8ec', '#8a5a44', .72], sunP: [-6, 9, 6], rim: ['#b4c4ff', .95], ground: ['#6e3a2c', '#4f281f', '#8a5640'], dust: '#ffd9a0' },
    { id: 'simien', name: 'Meadow', am: 'ዐደይ አበባ', light: '#bfb183', dark: '#2f5436', frame: '#1c3323', inkc: '#e8c860', pat: ['#c49a26', '#cfc7a2', '#8f2d22'], edge: '#132318',
      sky: ['#2b6ba6', '#a9c9d6', '#dfe3cc'], fog: '#9db9bd', sun: '#fff0cf', sunI: 1.75, amb: ['#d2e2f2', '#56704a', .68], sunP: [6, 9, 6], rim: ['#cfe4ff', .85], ground: ['#3f6431', '#2f4f29', '#64803a'], dust: '#fff0a8' },
    { id: 'dallol', name: 'Dallol', am: 'ዳሎል', light: '#c2b68f', dark: '#17605f', frame: '#7a4a12', inkc: '#f1d58a', pat: ['#d9b45a', '#e4d8b0', '#174f4e'], edge: '#4a2c0c',
      sky: ['#4f93ad', '#d9d2ae', '#e6c380'], fog: '#c9b27a', sun: '#ffeec8', sunI: 1.65, amb: ['#e2e8e4', '#94753a', .66], sunP: [5, 9, 5], rim: ['#d6f0ff', .8], ground: ['#b48a26', '#8f601a', '#c9bb86'], dust: '#fff8e0' },
    { id: 'gondar', name: 'Gondar night', am: 'ጎንደር', light: '#9a8d7e', dark: '#262a4a', frame: '#17162a', inkc: '#d9ae58', pat: ['#a8762a', '#8a2420', '#c4b799'], edge: '#0e0d1a',
      sky: ['#070b22', '#1a2348', '#43365c'], fog: '#171c36', sun: '#ffd3a0', sunI: 1.6, amb: ['#93a2de', '#5a4238', .72], sunP: [-5, 8, 6], rim: ['#8fa8ff', 1.25], ground: ['#26332a', '#1c2624', '#3a3834'], dust: '#ffb45a', night: true }
  ];
  const GEEZ = ['፩', '፪', '፫', '፬', '፭', '፮', '፯', '፰'];

  // S = pixels per square
  function paintBoard(B, geez) {
    const S = 252, M = 176, W = S * 8 + M * 2, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), r = rnd(77);
    g.fillStyle = B.frame; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > .5 ? '#ffffff08' : '#0000000d'; g.fillRect(r() * W, r() * W, 4 + r() * 40, 1 + r() * 2); }
    // tibeb border on each side
    for (let s = 0; s < 4; s++) {
      g.save(); g.translate(W / 2, W / 2); g.rotate(s * PI / 2); g.translate(-W / 2, -W / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W - M, M); g.lineTo(M, M); g.clip();
      const [a, b, d] = B.pat; g.fillStyle = a; g.fillRect(0, 12, W, 6); g.fillRect(0, 92, W, 5); g.fillRect(0, M - 9, W, 9);
      const n = 34, w = W / n; for (let i = 0; i < n; i++) { const x = (i + .5) * w, y = 55; const dia = (q, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q * .8, y); g.lineTo(x, y + q); g.lineTo(x - q * .8, y); g.fill(); }; dia(32, i & 1 ? b : a); dia(22, B.frame); dia(14, i & 1 ? d : b); dia(5, a);
        g.fillStyle = d; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + w / 2 - 9, y + k * 34); g.lineTo(x + w / 2 + 9, y + k * 34); g.lineTo(x + w / 2, y + k * 17); g.fill(); } }
      g.restore();
    }
    g.fillStyle = B.inkc; g.textAlign = 'center'; g.textBaseline = 'middle';
    const put = (t, x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillText(t, 0, 3); g.restore(); };
    g.font = '700 50px ' + F;
    for (let i = 0; i < 8; i++) { const m = M + (i + .5) * S, o = M - 46; put('abcdefgh'[i], m, W - o, 0); put('abcdefgh'[i], m, o, PI); const k = geez ? GEEZ[7 - i] : 8 - i; put(k, o, m, 0); put(k, W - o, m, PI); }
    // squares with stone veins
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const lt = (x + y) % 2 === 0, X = M + x * S, Y = M + y * S; g.save(); g.beginPath(); g.rect(X, Y, S, S); g.clip(); g.fillStyle = lt ? B.light : B.dark; g.fillRect(X, Y, S, S); g.fillStyle = r() > .5 ? '#ffffff' : '#000000'; g.globalAlpha = r() * .07; g.fillRect(X, Y, S, S);
      for (let i = 0; i < 9; i++) { g.globalAlpha = .05 + r() * .1; g.strokeStyle = lt ? '#6b4326' : i % 3 ? '#ffffff' : '#000000'; g.lineWidth = .6 + r() * 2.4; let px = X + r() * S, py = Y + r() * S, an = r() * 7; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 9; j++) { an += (r() - .5) * 1.3; px += Math.cos(an) * 24; py += Math.sin(an) * 24; g.lineTo(px, py); } g.stroke(); }
      g.globalAlpha = lt ? .3 : .34; g.strokeStyle = lt ? B.dark : B.pat[0]; g.lineWidth = 2; g.strokeRect(X + 11, Y + 11, S - 22, S - 22); g.globalAlpha = .16; g.fillStyle = '#fff'; g.fillRect(X, Y, S, 2.5); g.fillRect(X, Y, 2.5, S); g.fillStyle = '#000'; g.fillRect(X, Y + S - 3, S, 3); g.fillRect(X + S - 3, Y, 3, S); g.restore();
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return { tex: t, size: W / S };
  }

  function paintSky(B) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), G = g.createLinearGradient(0, 0, 0, 262), r = rnd(9); G.addColorStop(0, B.sky[0]); G.addColorStop(.72, B.sky[1]); G.addColorStop(1, B.sky[2]); g.fillStyle = G; g.fillRect(0, 0, 1024, 512); g.fillStyle = B.fog; g.fillRect(0, 262, 1024, 250);
    if (B.night) { for (let i = 0; i < 700; i++) { g.globalAlpha = .3 + r() * .7; g.fillStyle = r() > .8 ? '#ffe3b0' : '#fff'; const q = r() * 1.3; g.fillRect(r() * 1024, r() * 215, q + .4, q + .4); } g.globalAlpha = 1; for (const x of [250, 762]) { const h = g.createRadialGradient(x, 175, 8, x, 175, 60); h.addColorStop(0, '#dfe6ffaa'); h.addColorStop(1, '#dfe6ff00'); g.fillStyle = h; g.fillRect(x - 60, 115, 120, 120); g.fillStyle = '#f4f1e2'; g.beginPath(); g.arc(x, 175, 13, 0, 7); g.fill(); g.fillStyle = '#d8d3c2'; g.beginPath(); g.arc(x - 3, 172, 3, 0, 7); g.arc(x + 4, 179, 2.4, 0, 7); g.fill(); } }
    else for (let i = 0; i < 26; i++) { const x = r() * 1024, y = 130 + r() * 105, w = 40 + r() * 90; for (let j = 0; j < 9; j++) { g.globalAlpha = .1; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + (r() - .5) * w, y + (r() - .5) * 8, w * .3 * (r() + .3), 3 + r() * 6, 0, 0, 7); g.fill(); } }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  const height = { // ground height by distance and direction; flat near the board
    lalibela: (x, z, d) => sm(11, 14, d) * (1.6 + noise(x * .3, z * .3) * .7) + sm(24, 44, d) * (5 + noise(x * .12, z * .12) * 6),
    simien: (x, z, d) => sm(7, 20, d) * noise(x * .25, z * .25) * .9 + sm(26, 34, d) * (4 + 3 * noise(x * .1, z * .1)) + sm(.1, .35, noise(x * .085 + 1, z * .085)) * sm(28, 38, d) * 12,
    dallol: (x, z, d) => sm(6, 12, d) * noise(x * .7, z * .7) * .28 + sm(32, 52, d) * (2 + noise(x * .14, z * .14) * 4),
    gondar: (x, z, d) => sm(9, 22, d) * noise(x * .25, z * .25) * .8 + sm(28, 46, d) * (5 + noise(x * .11, z * .11) * 6)
  };
  const GY = -.95;
  function grain(id) { // repeating ground detail: grass blades, salt crust or gravel
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rnd(5), grass = id === 'simien' || id === 'gondar'; g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < (grass ? 9000 : 5200); i++) { const x = r() * 512, y = r() * 512, v = r(); g.globalAlpha = .12 + r() * .3; g.fillStyle = g.strokeStyle = v > .5 ? '#fff' : '#5a5a5a'; for (const X of [x, x - 512]) for (const Y of [y, y - 512]) { if (grass) { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (v - .5) * 9, Y - 5 - v * 9); g.stroke(); } else { g.beginPath(); g.ellipse(X, Y, .6 + v * v * 5, .5 + v * v * 3.4, v * 6, 0, 7); g.fill(); } } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function scenery(B) {
    const grp = new T.Group(), H = height[B.id], gy = (x, z) => GY + H(x, z, Math.hypot(x, z)), r = rnd(31), pal = {}, s = new Sculpt(), low = new Sculpt(); // low = things too small to block the view
    // ground: rings of vertices, tight near the board and wide far away
    const R = 72, A = 120, pos = [], col = [], idx = [], c0 = new T.Color(B.ground[0]).convertSRGBToLinear(), c1 = new T.Color(B.ground[1]).convertSRGBToLinear(), c2 = new T.Color(B.ground[2]).convertSRGBToLinear(), c = new T.Color();
    for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const d = Math.pow(i / R, 1.7) * 75, a = j / A * PI * 2, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x, gy(x, z), z); c.copy(c0).lerp(c1, Math.max(0, noise(x * .6, z * .6)) * .9).lerp(c2, Math.max(0, noise(x * 1.1 + 5, z * .9)) * .6); if (B.id === 'lalibela' || d > 26) c.multiplyScalar(.9 + .18 * Math.sin(pos[pos.length - 2] * 5)); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 1).map(q => q * .11), 2)); G.setIndex(idx); G.computeVertexNormals(); const gm = new T.Mesh(G, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: grain(B.id) })); gm.receiveShadow = true; grp.add(gm);
    const box = (x, y, z, w, h, d, t, ry = 0) => s.add(new T.BoxGeometry(w, h, d), t, [x, y + h / 2, z], [0, ry, 0]);
    if (B.id === 'lalibela') {
      Object.assign(pal, { a: '#a5614a', b: '#83432f', w: '#1f0d0a', r: '#bd7d61', t: '#4c6a35', k: '#5b3a24' });
      for (const q of [-1, 1]) { const z = q * 12.6, y = GY - .1; // cross-shaped church carved from rock
        for (const [w, d] of [[6.4, 2.4], [2.4, 6.4]]) { box(0, y, z, w + .7, .5, d + .7, 'b'); box(0, y + .5, z, w, 4.2, d, 'a'); for (const h of [1.6, 3]) box(0, y + h, z, w + .16, .14, d + .16, 'r'); box(0, y + 4.55, z, w + .24, .24, d + .24, 'r'); }
        for (const k of [1, .72, .44]) for (const [w, d] of [[6, 2], [2, 6]]) box(0, y + 4.79, z, w * k, .14 + (1 - k) * .5, d * k + (k < 1 ? -.1 : 0), k === .72 ? 'b' : 'r');
        for (let i = 0; i < 4; i++) { const a = i * PI / 2, cs = Math.cos(a), sn = Math.sin(a); for (const o of [-.72, 0, .72]) { const X = sn * 3.21 + cs * o, Z = z + cs * 3.21 - sn * o; box(X, y + 3.35, Z, .34, .6, .06, 'w', a); if (!o) box(X, y + .5, Z, .7, 1.2, .08, 'w', a); else box(X, y + 1.95, Z, .3, .5, .06, 'w', a); } }
      }
      for (let i = 0; i < 26; i++) { const a = r() * PI * 2, d = 15 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 5 && Math.abs(z) < 19) continue; tree(x, z, .8 + r() * .7); }
    }
    if (B.id === 'simien') {
      Object.assign(pal, { w: '#8a6340', t: '#355f30', k: '#5b3a24', s: '#97773f', s2: '#7a5a2c', dk: '#3b2417', gr: '#8c9488', l: '#7fae55', p: '#6f5a9a' });
      for (const [x, z, k] of [[-8.5, -11, 1], [-4, -15, 1.25], [9, -13, 1.1], [8, 11.5, 1.1], [3, 15, 1.2], [-9.5, 12, 1]]) { const y = gy(x, z) - .1; s.add(new T.CylinderGeometry(1.5 * k, 1.5 * k, 1.6 * k, 22), 'w', [x, y + .8 * k, z]).add(new T.ConeGeometry(2.15 * k, 1.7 * k, 22), 's', [x, y + 2.4 * k, z]).add(new T.ConeGeometry(1.35 * k, 1.12 * k, 22), 's2', [x, y + 2.75 * k, z]).add(new T.SphereGeometry(.13, 8, 6), 'dk', [x, y + 3.32 * k, z]); const a = Math.atan2(-x, -z); s.add(new T.BoxGeometry(.6 * k, 1.15 * k, .1), 'dk', [x + Math.sin(a) * 1.48 * k, y + .58 * k, z + Math.cos(a) * 1.48 * k], [0, a, 0]); }
      for (let i = 0; i < 22; i++) { const a = r() * 7, d = 9 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d, y = gy(x, z), h = 1 + r() * 1.4; s.add(new T.CylinderGeometry(.09, .13, h, 7), 'k', [x, y + h / 2, z]); for (let j = 0; j < 9; j++) { const b = j / 9 * PI * 2; s.add(new T.ConeGeometry(.1, .75, 4), 'l', [x + Math.cos(b) * .26, y + h + .16, z + Math.sin(b) * .26], [Math.sin(b) * .95, 0, -Math.cos(b) * .95], [1, 1, .5]); } if (i % 3 === 0) s.add(new T.ConeGeometry(.13, 1.3, 8), 'p', [x, y + h + .7, z]); }
      for (let i = 0; i < 40; i++) { const a = r() * 7, d = 6.4 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < 5.6) continue; low.add(new T.IcosahedronGeometry(.2 + r() * .4, 0), 'gr', [x, gy(x, z), z], [r() * 3, r() * 3, 0], [1, .7, 1]); }
      const pet = new Sculpt(); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; pet.add(new T.SphereGeometry(1, 6, 4), 'y', [Math.cos(a) * .058, .0, Math.sin(a) * .058], [0, -a, 0], [.05, .012, .024]); } pet.add(new T.SphereGeometry(.03, 7, 5), 'o', [0, .01, 0], [0, 0, 0], [1, .7, 1]).add(new T.CylinderGeometry(.006, .006, .24, 4), 'g', [0, -.12, 0]);
      const N = 1500, im = new T.InstancedMesh(Sculpt.geometry(pet.mesh(), { y: '#e2ab14', o: '#a85e0c', g: '#3d7030' }), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), N), m = new T.Object3D(); let n = 0;
      while (n < N) { const a = r() * 7, d = 5 + Math.pow(r(), 1.4) * 17, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < 5.5) continue; m.position.set(x, gy(x, z) + .16 + r() * .08, z); m.rotation.set((r() - .5) * .8, r() * 6, (r() - .5) * .8); m.scale.setScalar(.8 + r() * 1.1); m.updateMatrix(); im.setMatrixAt(n++, m.matrix); } grp.add(im);
    }
    if (B.id === 'dallol') {
      Object.assign(pal, { w: '#cfc6a4', y: '#c08f16', o: '#a04c16', g: '#8c9e3a' });
      const pm = ['#1c7f74', '#3a9478', '#7ba243'].map(q => new T.MeshStandardMaterial({ color: new T.Color(q).convertSRGBToLinear(), roughness: .12, metalness: .1 }));
      for (let i = 0; i < 46; i++) { const a = r() * 7, d = 7.4 + r() * 20, x = Math.cos(a) * d, z = Math.sin(a) * d, k = .5 + r() * 1.5; if (Math.max(Math.abs(x), Math.abs(z)) < 6 + k * .7) continue; const y = gy(x, z) + .06; low.add(new T.TorusGeometry(k, .16, 6, 22), 'y', [x, y, z], [PI / 2, 0, r() * 3], [1, .8, 1]).add(new T.TorusGeometry(k + .2, .13, 6, 22), i & 1 ? 'w' : 'o', [x, y - .05, z], [PI / 2, 0, r() * 3], [1, .82, 1]); const p = new T.Mesh(new T.CircleGeometry(k, 24), pm[i % 3]); p.rotation.x = -PI / 2; p.position.set(x, y + .05, z); p.scale.y = .86; p.receiveShadow = true; grp.add(p); }
      for (let i = 0; i < 90; i++) { const a = r() * 7, d = 6.8 + r() * 21, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .3 + r() * (d > 11 ? 2.4 : .9); if (Math.max(Math.abs(x), Math.abs(z)) < 6) continue; const y = gy(x, z); for (let j = 0; j < 4; j++) s.add(new T.ConeGeometry(h * (.42 - j * .05), h * (1 - j * .16), 9), ['y', 'w', 'o', 'g'][(i + j) % 4 === 3 ? 0 : (i + j) % 3], [x + (r() - .5) * h * .5, y + h * (.42 - j * .06), z + (r() - .5) * h * .5], [(r() - .5) * .15, r() * 3, (r() - .5) * .15]); }
    }
    if (B.id === 'gondar') {
      Object.assign(pal, { a: '#8b7868', b: '#75655a', w: '#ffb14a', d: '#2b211e', c: '#6b5a52', t: '#24382c', k: '#2e211a', pv: '#4b4750' });
      for (const q of [-1, 1]) { const z = q * 14, y = GY - .1; box(0, y, z, 6, 5, 5, 'a'); for (let i = 0; i < 11; i++) for (const e of [-1, 1]) box(-2.85 + i * .57, y + 5, z + e * 2.4, .32, .42, .3, 'a'); for (let i = 0; i < 9; i++) for (const e of [-1, 1]) box(e * 2.85, y + 5, z - 2.2 + i * .55, .3, .42, .32, 'a'); box(.9, y + 5, z, 2.4, 2.8, 2.4, 'b'); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { box(.9 - 1.05 + i * .53, y + 7.8, z + e * 1.05, .28, .36, .26, 'b'); box(.9 + e * 1.05, y + 7.8, z - 1.05 + i * .53, .26, .36, .28, 'b'); }
        for (const x of [-3, 3]) for (const e of [-2.5, 2.5]) { s.add(new T.CylinderGeometry(1, 1.15, 5.7, 20), 'b', [x, y + 2.85, z + e]).add(new T.SphereGeometry(1.03, 20, 12), 'c', [x, y + 5.7, z + e], [0, 0, 0], [1, 1.25, 1]).add(new T.TorusGeometry(1.03, .07, 6, 22), 'a', [x, y + 5.7, z + e], [PI / 2, 0, 0]); }
        const f = z - q * 2.52; for (const [x, h, w, k] of [[0, 0, 1, 1.7], [-1.5, 3, .5, .8], [0, 3, .5, .8], [1.5, 3, .5, .8], [-1.5, .9, .4, .7], [1.5, .9, .4, .7]]) { box(x, y + h, f, w, k, .06, h ? 'w' : 'd'); s.add(new T.CylinderGeometry(w / 2, w / 2, .06, 16), h ? 'w' : 'd', [x, y + h + k, f], [PI / 2, 0, 0]); } box(.9, y + 6, z - q * 1.21, .4, .9, .05, 'w');
        for (const e of [-1, 1]) { box(e * 9, y, z, 10, 1.7, .6, 'b'); for (let i = 0; i < 12; i++) box(e * 9 - 4.7 + i * .86, y + 1.7, z, .45, .4, .6, 'b'); } }
      for (let i = 0; i < 26; i++) { const a = r() * 7, d = 17 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 15 && Math.abs(Math.abs(z) - 14) < 4) continue; tree(x, z, 1 + r()); }
      const fl = document.createElement('canvas'); fl.width = fl.height = 64; const g = fl.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff0c0'); q.addColorStop(.2, '#ffb04ae0'); q.addColorStop(1, '#ff6a0000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const ft = new T.CanvasTexture(fl);
      grp.flames = []; for (const x of [-6.1, 6.1]) for (const z of [-6.1, 6.1]) { s.add(new T.CylinderGeometry(.09, .14, 2.1, 10), 'k', [x, GY + 1.05, z]).add(new T.CylinderGeometry(.34, .16, .3, 14), 'c', [x, GY + 2.2, z]); const p = new T.Sprite(new T.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); p.position.set(x, GY + 2.65, z); p.scale.set(1.7, 2, 1); grp.add(p); grp.flames.push(p); }
      for (const z of [-7, 7]) { const l = new T.PointLight('#ff9a3c', .55, 22, 1.6); l.position.set(0, 3.4, z); grp.add(l); grp.flames.push(l); }
    }
    // acacia: a leaning trunk under flat, layered crowns
    function tree(x, z, k) { const y = gy(x, z), h = 1.7 * k; s.add(new T.CylinderGeometry(.06 * k, .15 * k, h, 6), 'k', [x, y + h / 2, z], [0, 0, .08]); for (const [dx, dy, dz, q] of [[0, .1, 0, 1.15], [.75, -.22, .2, .75], [-.7, -.12, -.3, .8], [.1, .34, .15, .7]]) s.add(new T.IcosahedronGeometry(q * k, 1), 't', [x + dx * k, y + h + dy * k, z + dz * k], [0, x + dx, 0], [1, .3, 1]); }
    // tall scenery between the camera and the board melts away, so it never hides the game
    const cut = grp.cut = { value: 0 }, tall = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
    tall.onBeforeCompile = q => { q.uniforms.uCut = cut; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vViewPosition.z<uCut+fract(52.98*fract(.0671*floor(gl_FragCoord.x)+.00584*floor(gl_FragCoord.y))))discard;'); };
    for (const [q, mt] of [[s, tall], [low, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })]]) if (q.hard.length) grp.add(new T.Mesh(Sculpt.geometry(q.mesh(), pal), mt));
    return grp;
  }
  self.BOARDS = BOARDS; self.paintBoard = paintBoard; self.paintSky = paintSky; self.scenery = scenery; self.GROUND = GY;
})();
