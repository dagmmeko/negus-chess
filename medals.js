// Emblems: seen from above, each figure turns into one cut-out sign lying on its square.
// Aksum is ivory with a dark line, Gondar is ebony with a gold line. Each rank has its own silhouette and one jewel colour.
(function () {
  const PI = Math.PI, N = 384;
  const JEWEL = { 1: ['', '#b9801f', '#13804a', '#7b3aa3', '#b5512a', '#1d5fb4', '#b81f1f'], '-1': ['', '#d9a441', '#35b877', '#b784dd', '#e08555', '#6aa9f2', '#ee5a4c'] };
  const SIZE = [0, .8, .9, .92, .88, .92, .92]; // share of a square
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, gem = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.fill(); };
  // c body, l fine line, j jewel. Drawn in a 100 x 100 box
  const ART = {
    1(g, c, l, j) { // round shield before an upright spear
      g.fillStyle = c; g.fill(new Path2D('M50 -2C57 8 58 15 54 24L52.5 27V97H47.5V27L46 24C42 15 43 8 50 -2Z')); dot(g, 50, 57, 32); g.strokeStyle = l; g.lineWidth = 2.6; g.beginPath(); g.arc(50, 57, 24.5, 0, 7); g.stroke(); g.fillStyle = l; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI; dot(g, 50 + Math.cos(a) * 16, 57 + Math.sin(a) * 16, 1.9); } g.fillStyle = j; dot(g, 50, 57, 8.5);
    },
    2(g, c, l, j) { // horse with a wool crest and the almond eye of church paintings
      g.fillStyle = j; for (const [x, y, r] of [[47, 9, 6.5], [58, 12, 7.5], [68.5, 20, 8], [76, 31, 8], [81, 44, 8], [83.5, 58, 7.5], [84, 71, 6.5]]) dot(g, x, y, r);
      g.fillStyle = c; g.fill(new Path2D('M27 95C25 76 37 68 45 55C39 59 34 62 29 68C23 73 14 68 14 60C15 50 27 42 31 29L30 7C36 11 41 15 44 20C66 19 81 40 81 66C81 78 79 87 79 95Z'));
      g.strokeStyle = l; g.lineWidth = 2.6; g.lineCap = 'round'; g.stroke(new Path2D('M28.5 46C32 52 37 56 43 58M53 23C61 36 60 50 45 55M38 89C44 76 58 72 62 52')); g.fillStyle = l; g.fill(new Path2D('M36 36C40 30 47 30 50 35C46 40 40 40 36 36Z')); dot(g, 20.5, 60, 2.2); g.fillStyle = c; dot(g, 43.4, 35, 1.7); g.fillStyle = j; gem(g, 59, 52, 5);
    },
    3(g, c, l, j) { // processional cross on its stem
      g.fillStyle = c; const arm = k => { g.save(); g.translate(50, 38); g.rotate(k * PI / 2); g.fill(new Path2D('M-5 -12L-7 -24C-17 -22 -17 -34 -9 -35C-9 -43 9 -43 9 -35C17 -34 17 -22 7 -24L5 -12Z')); g.restore(); }; [0, 1, 3].forEach(arm);
      g.save(); g.translate(50, 38); g.rotate(PI / 4); g.fillRect(-16, -16, 32, 32); g.restore(); for (const [x, y] of [[29, 17], [71, 17], [29, 59], [71, 59]]) dot(g, x, y, 4.6); g.strokeStyle = c; g.lineWidth = 4; g.stroke(new Path2D('M29 17L40 28M71 17L60 28M29 59L40 48M71 59L60 48'));
      g.fill(new Path2D('M46 56H54L55.5 70H60V76H55.5L58 98H42L44.5 76H40V70H44.5Z')); g.lineWidth = 3.8; g.stroke(new Path2D('M45 66C33 64 30 78 41 80M55 66C67 64 70 78 59 80'));
      g.save(); g.translate(50, 38); g.rotate(PI / 4); g.strokeStyle = l; g.lineWidth = 2.4; g.strokeRect(-11.5, -11.5, 23, 23); g.beginPath(); g.moveTo(0, -11.5); g.lineTo(0, 11.5); g.moveTo(-11.5, 0); g.lineTo(11.5, 0); g.stroke(); g.restore(); g.fillStyle = l; for (const [x, y] of [[50, 6], [18, 38], [82, 38]]) dot(g, x, y, 2.6); g.fillStyle = j; gem(g, 50, 38, 8);
    },
    moon(g, c, l, j) { // crescent finial, for the sheikh
      g.fillStyle = c; g.beginPath(); g.arc(50, 34, 34, -PI * .17, PI * 1.17); g.bezierCurveTo(24, 40, 36, 53, 50, 53); g.bezierCurveTo(64, 53, 76, 40, 79, 16.5); g.closePath(); g.fill(); g.fillRect(47, 64, 6, 20); dot(g, 50, 74, 7); g.fill(new Path2D('M45 80H55L59 98H41Z')); g.strokeStyle = l; g.lineWidth = 2.4; g.beginPath(); g.arc(50, 33, 29.5, PI * .08, PI * .92); g.stroke(); g.fillStyle = l; g.fillRect(43, 90, 14, 2.4); g.fillStyle = j; gem(g, 50, 32, 11);
    },
    4(g, c, l, j) { // Gondar castle
      g.fillStyle = c; g.fill(new Path2D('M37 40V10H42.5V15.5H47.2V10H52.8V15.5H57.5V10H63V40Z')); g.fillRect(27, 40, 46, 55); for (const x of [30, 39.5, 54.5, 64]) g.fillRect(x, 34.5, 6, 8);
      for (const x of [8, 70]) { g.fillRect(x, 44, 22, 51); g.fill(new Path2D(`M${x - 1.5} 45C${x - 1} 31 ${x + 8} 28 ${x + 11} 17C${x + 14} 28 ${x + 23} 31 ${x + 23.5} 45Z`)); }
      g.fillStyle = l; g.fill(new Path2D('M39 95V73A11 11 0 0 1 61 73V95Z')); for (const x of [16, 78]) g.fill(new Path2D(`M${x} 69V58A3 3 0 0 1 ${x + 6} 58V69Z`)); g.fill(new Path2D('M46.5 34V26A3.5 3.5 0 0 1 53.5 26V34Z')); for (const x of [8, 70]) g.fillRect(x, 46, 22, 2.4); g.fillRect(33, 51, 34, 2.4); g.fillStyle = j; g.fill(new Path2D('M43 95V74A7 7 0 0 1 57 74V95Z'));
    },
    5(g, c, l, j) { // open crown of the empress
      g.fillStyle = c; g.fill(new Path2D('M16 76C15 60 11 46 3 33C14 41 23 43 29 38C32 32 32 24 29 15C39 23 46 20 50 6C54 20 61 23 71 15C68 24 68 32 71 38C77 43 86 41 97 33C89 46 85 60 84 76Z')); g.fill(new Path2D('M14 80H86L84 93C62 97 38 97 16 93Z')); g.strokeStyle = l; g.lineWidth = 2.6; g.lineCap = 'round'; g.stroke(new Path2D('M24 70C23 60 21 53 18 47M76 70C77 60 79 53 82 47M37 70C37 58 38 48 38 38M63 70C63 58 62 48 62 38')); g.fillStyle = l; for (const x of [27, 38.5, 61.5, 73]) gem(g, x, 87, 4); g.fillStyle = j; gem(g, 50, 52, 12); gem(g, 50, 87.5, 5);
    },
    6(g, c, l, j) { // tall tiered crown of the emperor
      g.fillStyle = c; g.fill(new Path2D('M46.8 22V13H39V6.5H46.8V-2H53.2V6.5H61V13H53.2V22Z')); g.fill(new Path2D('M22 97C15 88 14 78 19 70C14 63 15 54 21 48C18 32 31 21 50 21C69 21 82 32 79 48C85 54 86 63 81 70C86 78 85 88 78 97Z')); g.strokeStyle = l; g.lineWidth = 2.8; g.lineCap = 'round'; g.stroke(new Path2D('M20 48.5C36 54 64 54 80 48.5M18.5 70.5C36 76.5 64 76.5 81.5 70.5M50 25V46M38 27C33 33 31 40 31.5 46M62 27C67 33 69 40 68.5 46')); g.fillStyle = l; for (const x of [28, 39, 61, 72]) { gem(g, x, 62.5 - Math.abs(x - 50) * .06, 4.2); gem(g, x, 86 - Math.abs(x - 50) * .06, 4.6); } g.fillStyle = j; gem(g, 50, 63, 7); gem(g, 50, 87, 7.5);
    }
  };
  const cache = {}, soft = {}, cv = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
  const box = g => { const s = N * .72; g.translate((N - s) / 2, (N - s) / 2); g.scale(s / 100, s / 100); };
  const art = (a, alt) => ART[alt ? 'moon' : a];
  function mask(a, alt, col) { const c = cv(), g = c.getContext('2d'); box(g); art(a, alt)(g, '#fff', '#fff', '#fff'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, N, N); return c; }
  const ring = (g, m, r) => { for (let i = 0; i < 40; i++) g.drawImage(m, Math.cos(i / 40 * 2 * PI) * r, Math.sin(i / 40 * 2 * PI) * r); };
  // p: signed piece, alt: the sheikh's emblem
  function paint(p, alt) {
    const k = p + (alt ? 'm' : ''); if (cache[k]) return cache[k]; const a = Math.abs(p), sd = Math.sign(p), lt = sd > 0, c = cv(), g = c.getContext('2d');
    if (lt) { ring(g, mask(a, alt, '#2b140a'), 8.5); } else { ring(g, mask(a, alt, '#0b0609'), 13); ring(g, mask(a, alt, '#eab755'), a === 1 ? 8 : 9); }
    g.save(); box(g); const f = g.createLinearGradient(0, 0, 0, 100); if (lt) { f.addColorStop(0, '#fffaf0'); f.addColorStop(1, '#ecd9b0'); } else { f.addColorStop(0, '#33242b'); f.addColorStop(1, '#120b10'); } art(a, alt)(g, f, lt ? '#4a2614' : '#e0ab4a', JEWEL[sd][a]); g.restore(); return cache[k] = c;
  }
  function blur(p, alt) { const k = Math.abs(p) + (alt ? 'm' : ''); if (soft[k]) return soft[k]; const c = cv(), g = c.getContext('2d'), m = mask(Math.abs(p), alt, '#fff'); g.globalAlpha = .055; for (let r = 4; r <= 28; r += 4) ring(g, m, r); return soft[k] = new THREE.CanvasTexture(c); }
  const tex = {}, texOf = (p, alt) => { const k = p + (alt ? 'm' : ''); if (!tex[k]) { const t = tex[k] = new THREE.CanvasTexture(paint(p, alt)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; } return tex[k]; };
  const face = {}, shade = {}, flat = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), basic = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o });
  function medal(p, alt) {
    const a = Math.abs(p), k = p + (alt ? 'm' : ''), s = SIZE[a] / .72, G = new THREE.Group(), coin = new THREE.Group();
    if (!face[k]) face[k] = basic({ map: texOf(p, alt), side: THREE.DoubleSide }); if (!shade[k]) shade[k] = basic({ map: blur(p, alt), color: '#000', opacity: .55 });
    const h = new THREE.Mesh(flat, basic({ map: blur(p, alt), color: p > 0 ? '#fff0c4' : '#ffb067', opacity: 0 })), sh = new THREE.Mesh(flat, shade[k]), f = new THREE.Mesh(flat, face[k]);
    h.scale.setScalar(s * 1.04); h.position.y = .018; h.renderOrder = 2; sh.scale.setScalar(s); sh.position.set(.02, .02, .035); sh.renderOrder = 3; f.scale.setScalar(s); f.position.y = .06; f.renderOrder = 4; coin.add(f); G.add(h, sh, coin); G.halo = h; G.shade = sh; G.coin = coin; G.visible = false; return G;
  }
  self.Medal = { medal, texOf, paint };
})();
