{
const $ = i => document.getElementById(i), PI = Math.PI, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = { adwa: ['', 'Fighter', 'Horseman', 'Priest', 'Castle', 'Empress', 'Emperor'], simien: ['', 'Gelada', 'Walia ibex', 'Wolf', 'Elephant', 'Lammergeier', 'Lion'], heritage: ['', 'Jebena', 'Festival horse', 'Lalibela cross', 'Aksum stele', 'Mesob', 'Crown'] };
const VN = { p: 'Shotel fighter', p1: 'Spearman', p2: 'Swordsman', b: 'Priest', b1: 'Sheikh' };
const ROLE = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], AM = ['', 'ወታደር', 'ፈረስ', 'ጳጳስ', 'ግንብ', 'ንግሥት', 'ንጉሥ'], KEY = 'negus-chess-1';
const cfg = { set: 'adwa', board: 'lalibela', level: 2, side: 1, sound: true, music: true, geez: true, flip: true, cine: true };
let saved = [], playing = false;
const load = d => { if (d && d.cfg) { Object.assign(cfg, d.cfg); if (!SETS.some(s => s.id === cfg.set)) cfg.set = 'adwa'; if (!BOARDS.some(b => b.id === cfg.board)) cfg.board = 'lalibela'; saved = Array.isArray(d.moves) ? d.moves : []; return d; } };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const state = () => ({ cfg, moves: saved, playing }), save = () => { try { localStorage.setItem(KEY, JSON.stringify(state())); } catch (e) {} };

// ---------- 3D stage
const cv = $('gl'); let R;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('lt').textContent = 'This device could not start 3D graphics. Try another browser.'; throw e; }
let pr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(pr); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .62; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .5, 200), hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight('#ffffff', .5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6.6, right: 6.6, top: 6.6, bottom: -6.6, near: 1, far: 34 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(hemi, sun, sun.target, rim);
const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false })); scene.add(sky);
const pmat = Sculpt.material({ envMapIntensity: .5 });

const meshes = {}, geos = {}; // sculpted meshes are cached per set and piece
const K = ' pnbrqk';
// v picks a variant of a piece, where the set has one: p, p1, p2 are three different pawns
const kind = (id, p, v) => { const k = K[Math.abs(p)] + (v || ''); return SETS.find(s => s.id === id).make[k] ? k : K[Math.abs(p)]; };
const rawMesh = (id, k) => meshes[id + k] || (meshes[id + k] = SETS.find(s => s.id === id).make[k]().mesh());
const geo = (id, p, v) => { const q = kind(id, p, v), k = id + q + Math.sign(p); return geos[k] || (geos[k] = Sculpt.geometry(rawMesh(id, q), SETS.find(s => s.id === id)[p > 0 ? 'light' : 'dark'])); };
let vr = {}; // which variant stands on each square
const vr0 = () => { vr = {}; for (let f = 0; f < 8; f++) { const v = [0, 1, 2, 0, 0, 2, 1, 0][f]; vr[16 + f] = vr[96 + f] = v; vr[f] = vr[112 + f] = f === 5 ? 1 : 0; } };
const vrMove = m => { vr[m.to] = m.pr ? 0 : vr[m.f]; delete vr[m.f]; };
const nameOf = (s, p) => cfg.set === 'adwa' && VN[kind('adwa', p, vr[s])] || NAMES[cfg.set][Math.abs(p)];
const tick = () => new Promise(r => setTimeout(r, 0));

const table = new THREE.Group(), ply = new THREE.Group(), marks = new THREE.Group(); scene.add(table, ply, marks);
let place = null, topMat = null, B = BOARDS[0];
const envs = {}, tops = {}, skies = {}, pm = new THREE.PMREMGenerator(R);
function setBoard(id) {
  B = BOARDS.find(b => b.id === id); if (place) scene.remove(place); place = envs[id] || (envs[id] = scenery(B)); scene.add(place);
  sky.material.map = skies[id] || (skies[id] = paintSky(B)); sky.material.needsUpdate = true; scene.fog = new THREE.Fog(B.fog, 26, 84);
  const L = (o, c) => o.set(c).convertSRGBToLinear(); L(hemi.color, B.amb[0]); L(hemi.groundColor, B.amb[1]); hemi.intensity = B.amb[2]; L(sun.color, B.sun); sun.intensity = B.sunI; sun.position.set(...B.sunP); L(rim.color, B.rim[0]); rim.intensity = B.rim[1]; rim.position.set(-B.sunP[0], 6, -B.sunP[2] - 3);
  if (!B.env) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ map: skies[id], side: THREE.BackSide }))); const q = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(B.sun).multiplyScalar(4) })); q.position.set(...B.sunP); s.add(q); B.env = pm.fromScene(s, .03).texture; }
  pmat.envMap = B.env; pmat.envMapIntensity = B.night ? .95 : .5; pmat.needsUpdate = true; dustMat.color.set(B.dust);
  paintTop(); shadows();
}
function paintTop() {
  const k = B.id + cfg.geez, t = tops[k] || (tops[k] = paintBoard(B, cfg.geez)); table.clear(); const W = t.size;
  topMat = new THREE.MeshStandardMaterial({ map: t.tex, roughness: .6, envMap: B.env, envMapIntensity: .28 }); const top = new THREE.Mesh(new THREE.PlaneGeometry(W, W), topMat); top.rotation.x = -PI / 2; top.receiveShadow = true;
  const s = new Sculpt(), bx = (w, h, d, x, y, z, t) => s.add(new THREE.BoxGeometry(w, h, d), t, [x, y, z]); bx(W, .3, W, 0, -.152, 0, 'e'); bx(W + .3, .12, W + .3, 0, -.36, 0, 'g'); bx(W - .5, .5, W - .5, 0, -.66, 0, 'e'); bx(W + .7, .16, W + .7, 0, GROUND + .06, 0, 'f');
  for (const q of [-1, 1]) { const o = q * (W / 2 - .02), i = q * 4.02; bx(W + .06, .09, .07, 0, .0, o, 'g'); bx(.07, .09, W + .06, o, .0, 0, 'g'); bx(8.08, .035, .035, 0, .006, i, 'g'); bx(.035, .035, 8.08, i, .006, 0, 'g'); for (const r of [-1, 1]) s.add(new THREE.SphereGeometry(.13, 16, 10), 'g', [o, .04, r * (W / 2 - .02)]); }
  const m = s.mesh(); m.tag = m.tag.map(t => t === 'g' ? 'gold' : t); const b = new THREE.Mesh(Sculpt.geometry(m, { gold: '#d9a03f', e: B.edge, f: B.frame }), pmat); b.receiveShadow = true; table.add(top, b);
}
let shadowDirty = true; const shadows = () => { shadowDirty = true; };

// drifting dust, petals or sparks
const DN = 70, dg = new THREE.BufferGeometry(), dp = new Float32Array(DN * 3).map((_, i) => i % 3 === 1 ? Math.random() * 5 : (Math.random() - .5) * 15); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const g = dc.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }
const dtex = new THREE.CanvasTexture(dc), dustMat = new THREE.PointsMaterial({ map: dtex, size: .09, transparent: true, depthWrite: false, opacity: .75 }), dust = new THREE.Points(dg, dustMat); scene.add(dust);
// shards and smoke for captures
const SN = 90, shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.085), new THREE.MeshStandardMaterial({ roughness: .6 }), SN), sh = [], dummy = new THREE.Object3D(); shards.frustumCulled = false; shards.visible = false; scene.add(shards);
const puffs = Array.from({ length: 12 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dtex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; });
let shake = 0;
function shatter(o, dir) {
  const g = o.geometry.attributes, n = g.position.count, c = new THREE.Color(), v = new THREE.Vector3(); sh.length = 0;
  for (let i = 0; i < SN; i++) { const j = Math.floor(Math.random() * n); v.fromBufferAttribute(g.position, j).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(g.color, j); shards.setColorAt(i, c); sh.push({ p: v.clone(), v: new THREE.Vector3((Math.random() - .5) * 3 + dir.x * 2.6, 1.4 + Math.random() * 3, (Math.random() - .5) * 3 + dir.z * 2.6), r: Math.random() * 6, w: (Math.random() - .5) * 18, s: .4 + Math.random() * .9 }); }
  shards.instanceColor.needsUpdate = true; shards.visible = true; shards.t = 0; puffs.forEach((s, i) => { s.visible = true; s.t = 0; const a = i / 12 * PI * 2; s.position.set(o.position.x, .15, o.position.z); s.v = [Math.cos(a) * (1 + Math.random()), .5 + Math.random() * .6, Math.sin(a) * (1 + Math.random())]; s.material.color.set(B.dust); });
  shake = still ? 0 : .16;
}
function stepShards(dt) {
  if (!shards.visible) return; shards.t += dt; const t = shards.t; sh.forEach((q, i) => { q.v.y -= 11 * dt; q.p.addScaledVector(q.v, dt); const on = Math.max(Math.abs(q.p.x), Math.abs(q.p.z)) < 4.9, fl = on ? .03 : GROUND + .2; if (q.p.y < fl && q.v.y < 0) { q.p.y = fl; q.v.y *= -.32; q.v.x *= .6; q.v.z *= .6; q.w *= .5; } q.r += q.w * dt; dummy.position.copy(q.p); dummy.rotation.set(q.r, q.r * .7, 0); dummy.scale.setScalar(q.s * Math.max(0, Math.min(1, (1.7 - t) * 2))); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix); }); shards.instanceMatrix.needsUpdate = true;
  for (const s of puffs) { s.t += dt; const k = s.t / .8; s.position.x += s.v[0] * dt * (1 - k * .7); s.position.y += s.v[1] * dt; s.position.z += s.v[2] * dt * (1 - k * .7); s.scale.setScalar(.35 + k * 1.1); s.material.opacity = Math.max(0, .42 * (1 - k)); }
  if (t > 1.75) { shards.visible = false; puffs.forEach(s => s.visible = false); }
}

// tweens
const tw = new Set(); let gen = 0;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const tween = (ms, f, e = ease) => new Promise(r => { tw.add({ t: 0, d: Math.max(1, still ? ms * .4 : ms), f, e, r }); });
const runTweens = dt => { for (const q of [...tw]) { q.t += dt * 1000; const k = Math.min(1, q.t / q.d); q.f(q.e(k), k); if (k >= 1) { tw.delete(q); q.r(); } } };

// ---------- pieces on the board
const G = new Chess(); let P = {}, sel = -1, legal = [], busy = false, sans = [], hist = [], over = false, last = null;
const X = s => (s & 7) - 3.5, Z = s => 3.5 - (s >> 4), home = p => p > 0 ? PI : 0;
const blobM = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 16, 32, 32, 32); q.addColorStop(0, '#000b'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .6 }); })(), blobG = new THREE.PlaneGeometry(1.02, 1.02).rotateX(-PI / 2);
function put(s, p) { const o = new THREE.Mesh(geo(cfg.set, p, vr[s]), pmat), bl = new THREE.Mesh(blobG, blobM); bl.position.y = .004; bl.renderOrder = 2; bl.raycast = () => {}; o.add(bl); o.castShadow = o.receiveShadow = true; o.position.set(X(s), 0, Z(s)); o.rotation.y = home(p); o.p = p; ply.add(o); P[s] = o; return o; }
function sync() { ply.clear(); P = {}; for (let s = 0; s < 120; s++) if (!(s & 0x88) && G.b[s]) put(s, G.b[s]); shadows(); }

const mk = (g, c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
const mSq = new THREE.PlaneGeometry(.96, .96), mDot = new THREE.CircleGeometry(.15, 24), mRing = new THREE.RingGeometry(.39, .48, 40), MM = { last: mk(0, '#f0b429', .34), sel: mk(0, '#ffd34d', .6), dot: mk(0, '#1fa66a', .85), cap: mk(0, '#e02f1f', .85), chk: mk(0, '#e02f1f', .55) };
function mark() {
  marks.clear(); const add = (g, m, s, y) => { const o = new THREE.Mesh(g, m); o.rotation.x = -PI / 2; o.position.set(X(s), y, Z(s)); o.renderOrder = 1; marks.add(o); };
  if (last) { add(mSq, MM.last, last.f, .006); add(mSq, MM.last, last.to, .006); } if (playing && G.inCheck()) add(mSq, MM.chk, G.kings[G.t], .008);
  if (sel >= 0) { add(mSq, MM.sel, sel, .009); const seen = {}; for (const m of legal) if (m.f === sel && !seen[m.to]) { seen[m.to] = 1; m.cap ? add(mRing, MM.cap, m.to, .012) : add(mDot, MM.dot, m.to, .012); } }
}

const turnTo = (o, a, ms) => { const f = o.rotation.y; let d = (a - f) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return Math.abs(d) < .05 ? null : tween(ms, k => { o.rotation.y = f + d * k; }); };
async function travel(o, x1, z1, leap) { // each set has its own way of moving
  const x0 = o.position.x, z0 = o.position.z, D = Math.hypot(x1 - x0, z1 - z0), st = SETS.find(s => s.id === cfg.set).step;
  if (leap) { Sound.glide(); await tween(620, (k, t) => { o.position.set(x0 + (x1 - x0) * k, Math.sin(t * PI) * 1.75, z0 + (z1 - z0) * k); o.rotation.x = -Math.cos(t * PI) * .3; if (st === 'glide') o.rotation.y += 0; }); o.rotation.x = 0; Sound.land(); await squash(o); return; }
  if (st === 'glide') { Sound.glide(); await tween(420 + D * 75, (k, t) => { o.position.set(x0 + (x1 - x0) * k, Math.sin(Math.min(1, t * 1.0) * PI) ** .6 * .5, z0 + (z1 - z0) * k); o.rotation.z = Math.sin(t * PI * 2) * .09; }); o.rotation.z = 0; Sound.land(); return squash(o); }
  const n = Math.max(1, Math.round(D * (st === 'walk' ? 2 : 1))); let i = -1;
  await tween(260 + D * (st === 'walk' ? 190 : 165), (k, t) => { const u = k * n, a = Math.abs(Math.sin(u * PI)); if (Math.floor(u) !== i && u < n) { i = Math.floor(u); Sound.step(i); } o.position.set(x0 + (x1 - x0) * k, a * (st === 'walk' ? .11 : .34), z0 + (z1 - z0) * k); if (st === 'walk') o.rotation.z = Math.sin(u * PI) * .1 * (i & 1 ? 1 : -1); else o.rotation.x = Math.cos(u * PI) * .16 * (Math.floor(u) & 1 ? 1 : -1) * (t < .98 ? 1 : 0); });
  o.rotation.x = o.rotation.z = 0; o.position.y = 0; Sound.land();
}
const squash = o => tween(170, (k, t) => { const q = Math.sin(t * PI) * .1; o.scale.set(1 + q * .6, 1 - q, 1 + q * .6); });
async function show(m, mover) {
  const g = gen, o = P[m.f], glide = SETS.find(s => s.id === cfg.set).step === 'glide', knight = Math.abs(o.p) === 2, vs = m.fl === 2 ? (m.f & 0x70) | (m.to & 7) : m.to, vic = m.cap ? P[vs] : null, x1 = X(m.to), z1 = Z(m.to), dx = x1 - o.position.x, dz = z1 - o.position.z, D = Math.hypot(dx, dz), ux = dx / D, uz = dz / D;
  if (vic && cfg.cine && !still && !view.top) { fx.x = (o.position.x + x1) / 2 * .35 + x1 * .65; fx.z = (o.position.z + z1) / 2 * .35 + z1 * .65; fx.go = 1; }
  delete P[m.f]; if (!glide) await turnTo(o, Math.atan2(dx, dz), 170);
  if (vic) {
    delete P[vs]; const vx = vic.position.x, vz = vic.position.z, vd = Math.hypot(vx - o.position.x, vz - o.position.z), wx = (vx - o.position.x) / vd, wz = (vz - o.position.z) / vd;
    if (!glide && m.fl !== 2) turnTo(vic, Math.atan2(-dx, -dz), 220);
    const strike = () => { Sound.hit(); shatter(vic, { x: wx, z: wz }); ply.remove(vic); };
    if (knight) { const x0 = o.position.x, z0 = o.position.z; Sound.glide(); await tween(640, (k, t) => { o.position.set(x0 + dx * k, Math.sin(t * PI) * 2.1, z0 + dz * k); o.rotation.x = Math.sin(t * PI * 2) * -.25; }); o.rotation.x = 0; strike(); await squash(o); }
    else {
      if (vd > 1.5) await travel(o, vx - wx * .95, vz - wz * .95);
      const x0 = o.position.x, z0 = o.position.z, tilt = (a) => { o.rotation.x = a; };
      await tween(210, k => { o.position.x = x0 - wx * .2 * k; o.position.z = z0 - wz * .2 * k; glide ? o.position.y = .55 * k : tilt(-.24 * k); });
      await tween(130, k => { o.position.x = x0 + wx * (-.2 + .62 * k); o.position.z = z0 + wz * (-.2 + .62 * k); glide ? o.position.y = .55 * (1 - k) + .1 : tilt(-.24 + .62 * k); }, t => t * t); strike();
      const x2 = o.position.x, z2 = o.position.z, y2 = o.position.y; await tween(80, () => {}); await tween(360, k => { o.position.set(x2 + (x1 - x2) * k, y2 * (1 - k), z2 + (z1 - z2) * k); if (!glide) tilt(.38 * (1 - k)); });
    }
  } else await travel(o, x1, z1, knight);
  if (g !== gen) return; if (fx.go) tween(650, () => {}).then(() => { fx.go = 0; }); P[m.to] = o; o.position.set(x1, 0, z1); o.scale.set(1, 1, 1);
  if (m.fl > 2) { const a = m.fl === 3 ? m.to + 1 : m.to - 2, b = m.fl === 3 ? m.to - 1 : m.to + 1, r = P[a]; delete P[a]; await travel(r, X(b), Z(b), true); if (g !== gen) return; P[b] = r; }
  if (m.pr) { const p = m.pr * mover; await tween(260, k => { o.scale.setScalar(1 - k * .95); o.rotation.y += .3; }); ply.remove(o); const q = put(m.to, p); Sound.check(); await tween(420, k => { q.scale.setScalar(.05 + .95 * k); q.rotation.y = home(p) + (1 - k) * PI * 2; }); return; }
  await turnTo(o, home(o.p), 180);
}

// ---------- game flow
const say = t => { $('say').textContent = t; }, human = () => !cfg.level || G.t === cfg.side, side = t => t > 0 ? 'Aksum' : 'Gondar';
function status() { if (!playing || over) return; const c = G.inCheck() ? 'Check! ' : ''; if (!cfg.level) say(c + side(G.t) + ' to move'); else if (human()) say(c ? 'Check! Guard your king' : last ? $('say').textContent : 'Your move'); }
const GL = ['', '♟', '♞', '♝', '♜', '♛', '♚'], VV = [0, 1, 3, 3, 5, 9, 0];
function hud() {
  const n = { 1: [0, 8, 2, 2, 2, 1], '-1': [0, 8, 2, 2, 2, 1] }, mat = { 1: 0, '-1': 0 }; for (let s = 0; s < 120; s++) if (!(s & 0x88) && G.b[s]) { const p = G.b[s], a = Math.abs(p), t = Math.sign(p); mat[t] += VV[a]; if (a < 6) n[t][a]--; }
  for (const t of [1, -1]) { const e = $('p' + t), d = mat[t] - mat[-t]; let h = ''; for (let a = 5; a > 0; a--) h += (GL[a] + '\uFE0E').repeat(Math.max(0, n[-t][a])); e.querySelector('.cap').innerHTML = h + (d > 0 ? `<em>+${d}</em>` : ''); e.classList.toggle('on', G.t === t && !over); const im = e.querySelector('img'), u = thumb(cfg.set, 6 * t, 0, 1); if (im.src !== u) im.src = u; e.querySelector('small').textContent = cfg.level ? (t === cfg.side ? 'You' : ['', 'Easy', 'Medium', 'Hard'][cfg.level]) : ''; }
  $('ml').innerHTML = sans.map((s, i) => (i & 1 ? '' : `<span><i>${i / 2 + 1}.</i>`) + ' ' + s + (i & 1 || i === sans.length - 1 ? '</span>' : '')).join('') || '<span><i>Tap a piece to start. Drag to look around.</i></span>'; $('ml').scrollLeft = sans.length ? 1e6 : 0;
  $('bU').disabled = !hist.length; $('bS').lastElementChild.textContent = cfg.sound ? 'Sound' : 'Muted';
}
const keys = []; // positions so far, for repetition
async function play(m) {
  const mover = G.t, g = gen, sn = G.san(m), vs = m.fl === 2 ? (m.f & 0x70) | (m.to & 7) : m.to; busy = true; sel = -1; mark(); say(`${nameOf(m.f, G.b[m.f])} ${m.fl > 2 ? 'castles' : (m.cap ? 'takes ' + nameOf(vs, m.cap).toLowerCase() + ' on ' : 'to ') + sqName(m.to)}`);
  G.make(m); hist.push(m); sans.push(sn); vrMove(m); keys.push(G.key()); saved = hist.map(q => [q.f, q.to, q.pr]); last = m; save(); hud();
  await show(m, mover); if (g !== gen) return; mark(); busy = false; shadows(); next();
}
function result() {
  if (!G.moves().length) return G.inCheck() ? ['mate', -G.t] : ['Stalemate', 0, 'No legal move is left, so the game is a draw.'];
  if (G.bare()) return ['Draw', 0, 'Too few pieces are left to give checkmate.']; if (G.h >= 100) return ['Draw', 0, 'Fifty moves without a capture or pawn move.'];
  const k = keys[keys.length - 1]; if (k && keys.filter(q => q === k).length >= 3) return ['Draw', 0, 'The same position came up three times.'];
}
async function next(quiet) {
  const r = result(), g = gen; if (r) { over = true; hud(); mark(); saved = []; save(); say(r[0] === 'mate' ? 'Checkmate' : r[0]); if (r[1]) { const k = P[G.kings[-r[1]]]; if (k) { await tween(900, q => { k.rotation.z = q * q * 1.45; k.position.y = q * .16; }, t => t * t); shadows(); } } if (g !== gen) return;
    const win = r[1] && (!cfg.level || r[1] === cfg.side); if (!quiet) Sound.end(win); await tween(700, () => {}); if (g !== gen) return; $('eT').textContent = r[1] ? (cfg.level ? (win ? 'You win' : 'You lost') : side(r[1]) + ' wins') : r[0]; $('eP').textContent = r[1] ? `Checkmate in ${Math.ceil(sans.length / 2)} moves.` + (cfg.level && !win ? ' Undo from the board to try another line.' : '') : r[2]; $('end').hidden = false; return; }
  if (G.inCheck() && !quiet) Sound.check(); status(); legal = human() ? G.moves() : []; hud();
  if (!cfg.level && cfg.flip && playing) swing(G.t); if (!human()) ai();
}
let W = null, job = 0; const wait = {};
try { W = new Worker('engine.js'); W.onmessage = e => { const f = wait[e.data.id]; delete wait[e.data.id]; f && f(e.data.move); }; W.onerror = () => { W = null; for (const k in wait) { const f = wait[k]; delete wait[k]; f(null); } }; } catch (e) {}
async function ai() {
  busy = true; const g = gen, fen = G.fen(), t0 = performance.now(), h = keys.slice(0, -1); let m = null;
  if (W) m = await new Promise(r => { const id = ++job; wait[id] = r; W.postMessage({ id, fen, level: cfg.level, hist: h }); });
  if (g !== gen) return; if (!m) { await new Promise(r => setTimeout(r, 60)); if (g !== gen) return; m = think(fen, Math.min(cfg.level, 2), h); }
  const d = 450 - (performance.now() - t0); if (d > 0) await new Promise(r => setTimeout(r, d)); if (g !== gen || !playing) return; const q = G.moves().find(x => x.f === m.f && x.to === m.to && x.pr === m.pr); if (q) play(q);
}
function reset(moves) {
  gen++; tw.clear(); fx.go = 0; shards.visible = false; puffs.forEach(s => s.visible = false); busy = over = false; sel = -1; last = null; hist = []; sans = []; keys.length = 0; vr0(); G.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); keys.push(G.key());
  for (const [f, to, pr2] of moves || []) { const m = G.moves().find(x => x.f === f && x.to === to && x.pr === pr2); if (!m) break; sans.push(G.san(m)); G.make(m); vrMove(m); hist.push(m); keys.push(G.key()); last = m; }
  saved = hist.map(q => [q.f, q.to, q.pr]); $('say').textContent = ''; sync(); mark();
}
function begin(moves) { Sound.start(); playing = true; $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; reset(moves); save(); say(moves && moves.length ? 'Welcome back' : 'Your move'); swing(cfg.level ? cfg.side : cfg.flip ? G.t : 1, 1500); next(true); }
function undo() {
  if (!hist.length) return; let n = 1; if (cfg.level) { const mine = G.t === cfg.side; n = mine ? 2 : 1; if (hist.length < n) return; } const mv = hist.slice(0, hist.length - n).map(q => [q.f, q.to, q.pr]); $('end').hidden = true; reset(mv); save(); say('Move taken back'); next(true);
}
function toMenu() { gen++; tw.clear(); playing = false; save(); $('end').hidden = $('opt').hidden = $('pro').hidden = true; $('hud').hidden = true; $('menu').hidden = false; reset(saved); menuUI(); lineup(); view.top = false; spin = turn = 0; }

// ---------- camera
const view = { az: .6, el: .3, d: 14, ty: .3, top: false, zoom: 1, free: 0 }; let land = 0;
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); if (hero.children.length) lineup(); }
const fit = () => { const v = Math.tan(cam.fov * PI / 360), h = v * cam.aspect, w = innerWidth, e = view.top ? 1.5 : view.el; land = cam.aspect > 1; view.base = Math.max((cam.aspect < .8 ? 4.72 : 5.4) / h + 3.0, (land ? 6.7 : 5.6) / v); return view.base; };
const fx = { k: 0, go: 0, x: 0, z: 0 }; let camGo = 0; // fx leans the camera in on a capture
function swing(t, ms = 900) { const id = ++camGo, a0 = view.az, e0 = view.el, z0 = view.zoom; let a1 = t > 0 ? 0 : PI, d = (a1 - a0) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; const e1 = view.top ? 1.5 : cam.aspect < .8 ? .86 : .8; return tween(ms, k => { if (id !== camGo) return; view.az = a0 + d * k; view.el = e0 + (e1 - e0) * k; view.zoom = z0 + (1 - z0) * k; }); }
function aim(dt, t) {
  const m = !$('menu').hidden, q = 1 - Math.exp(-dt * 3); hero.visible = m; ply.visible = marks.visible = !m;
  if (m) { if (!still && !ptr.size) spin += dt; view.az += ((Math.sin(spin * .32) * .42 + turn) - view.az) * q; view.el += (.2 - view.el) * q; }
  fx.k += ((fx.go ? 1 : 0) - fx.k) * (1 - Math.exp(-dt * (fx.go ? 5 : 3.2)));
  const wide = cam.aspect >= 1.25 && innerWidth >= 900, tall = innerHeight - ($('sheet').offsetHeight || 0), k = fx.k * .62, el = view.el - k * Math.max(0, view.el - .5) * .75;
  const v = Math.tan(cam.fov * PI / 360), fitH = wide ? innerHeight : tall, dm = Math.max(1.02 / v / (fitH * .76 / innerHeight), 1.6 / (v * cam.aspect) / (wide ? .62 : 1)) + .8;
  const d = m ? dm : view.base * view.zoom * (view.top ? .96 : 1) * (1 - k * .72), c = Math.cos(el), s = Math.sin(el);
  const sx = shake * (Math.random() - .5), sy = shake * (Math.random() - .5); shake *= Math.exp(-dt * 7);
  const tx = m ? 0 : fx.x * k * 1.35, ty = m ? .72 : .1 + k * .55, tz = m ? 0 : fx.z * k * 1.35;
  cam.position.set(tx + Math.sin(view.az) * c * d + sx, Math.max(.4, ty + s * d + sy), tz + Math.cos(view.az) * c * d); cam.up.set(0, 1, 0); cam.lookAt(tx + sx * .5, ty, tz);
  if (place && place.cut) { place.cut.value = m ? d * .55 : d - 7 * c - 1.2; if (place.flames) for (const f of place.flames) if (f.isSprite) f.visible = f.position.x * Math.sin(view.az) * c + f.position.y * s + f.position.z * Math.cos(view.az) * c < 7 * c + 1.2; }
  const w = innerWidth, h = innerHeight; if (m) wide ? cam.setViewOffset(w, h, 215, 0, w, h) : cam.setViewOffset(w, h, 0, (h - tall) / 2 - tall * .07, w, h); else cam.setViewOffset(w, h, 0, cam.aspect < .8 ? -h * .012 : h * .03, w, h);
}
let spin = 0, turn = 0;
// the line-up shown behind the menu
const hero = new THREE.Group(); scene.add(hero);
function lineup() {
  hero.clear(); const L = cam.aspect < .9 ? [[6, 0, -.42, -.35], [5, 0, .52, -.35], [3, 0, -1.22, .1], [2, 0, 1.36, -.05], [1, 0, -.62, .62], [3, 1, .3, .55], [1, 1, 1.02, .85]] : [[6, 0, -.45, -.3], [5, 0, .5, -.3], [3, 0, -1.35, -.05], [3, 1, 1.4, -.05], [2, 0, 2.35, -.1], [4, 0, -2.3, -.1], [1, 0, -.85, .75], [1, 1, .05, .85], [1, 2, .95, .75]];
  for (const [p, v, x, z] of L) { const o = new THREE.Mesh(geo(cfg.set, p, v), pmat), bl = new THREE.Mesh(blobG, blobM); bl.position.y = .012; o.add(bl); o.castShadow = o.receiveShadow = true; o.position.set(x, 0, z); o.rotation.y = -x * .16; hero.add(o); } shadows();
}
const ptr = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; else moved = 99; pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom = Math.min(1.35, Math.max(.35, view.zoom * pinch / q)); pinch = q; return; } moved += Math.abs(dx) + Math.abs(dy); if (moved > 9 && !$('menu').hidden) { turn -= dx * .008; view.az -= dx * .008; } else if (moved > 9) { camGo++; view.top = false; view.az -= dx * .0065; view.el = Math.min(1.5, Math.max(.12, view.el + dy * .005)); } });
const up = e => { const tap = ptr.delete(e.pointerId) && moved <= 9 && e.type === 'pointerup'; if (tap) pick(e.clientX, e.clientY); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom = Math.min(1.35, Math.max(.35, view.zoom * Math.exp(e.deltaY * .001))); }, { passive: false });

const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitv = new THREE.Vector3();
function pick(x, y) {
  if (!playing || busy || over || !human()) return; ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); let ps = -1; if (ray.ray.intersectPlane(flat, hitv)) { const f = Math.floor(hitv.x + 4), r = Math.floor(4 - hitv.z); if (f >= 0 && f < 8 && r >= 0 && r < 8) ps = r * 16 + f; }
  const can = s => legal.filter(m => m.f === sel && m.to === s), h = ray.intersectObjects(ply.children)[0]; let hs = -1; if (h) for (const s in P) if (P[s] === h.object) hs = +s;
  let to = sel >= 0 ? (can(ps).length ? ps : can(hs).length ? hs : -1) : -1; if (to >= 0) { const ms = can(to); return ms.length > 1 ? promote(ms) : play(ms[0]); }
  const own = s => s >= 0 && G.b[s] * G.t > 0, s = own(hs) ? hs : own(ps) ? ps : -1; if (s < 0 || s === sel) { sel = -1; mark(); return; }
  if (!legal.some(m => m.f === s)) { sel = -1; mark(); Sound.no(); const o = P[s]; tween(260, (k, t) => { o.rotation.z = Math.sin(t * PI * 4) * .07; }).then(() => { o.rotation.z = 0; }); return say(G.inCheck() ? 'That piece can’t stop the check' : 'That piece can’t move yet'); }
  sel = s; mark(); Sound.pick(); const o = P[s]; tween(280, (k, t) => { o.position.y = Math.sin(t * PI) * .22; }); say(`${nameOf(s, G.b[s])}, ${ROLE[G.b[s] * G.t]} · ${AM[G.b[s] * G.t]}`);
}
function promote(ms) { const w = G.t; $('pc').innerHTML = [5, 4, 3, 2].map(p => `<button data-p="${p}"><img alt="" src="${thumb(cfg.set, p * w)}">${NAMES[cfg.set][p]}</button>`).join(''); $('pro').hidden = false; $('pc').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('pro').hidden = true; play(ms.find(m => m.pr === +b.dataset.p)); }; }

// ---------- small pictures of pieces, drawn once with a second renderer
let tr, tscene, tcam, tmat; const th = {};
function thumb(id, p, v, bust) {
  const k = id + p + (v || '') + (bust || ''); if (th[k]) return th[k]; if (!tr) { tr = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); tr.setSize(240, 240, false); tr.outputEncoding = THREE.sRGBEncoding; tr.toneMapping = THREE.ACESFilmicToneMapping; tr.toneMappingExposure = .72; tscene = new THREE.Scene(); tscene.add(new THREE.HemisphereLight('#dfe4ff', '#8a5a40', .7)); const l = new THREE.DirectionalLight('#ffe2b8', 1.7), l2 = new THREE.DirectionalLight('#9fb4ff', 1); l.position.set(-3, 5, 5); l2.position.set(4, 3, -3); tscene.add(l, l2); tcam = new THREE.PerspectiveCamera(22, 1, .1, 20);
    const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(9, 16, 10), new THREE.MeshBasicMaterial({ color: '#6b5648', side: THREE.BackSide }))); const b = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5, 4) })); b.position.set(-3, 5, 5); e.add(b); tmat = Sculpt.material({ envMap: new THREE.PMREMGenerator(tr).fromScene(e, .04).texture, envMapIntensity: .6 }); }
  const o = new THREE.Mesh(geo(id, p, v), tmat), h = o.geometry.boundingBox.max.y; o.rotation.y = -.35; tscene.add(o); const f = bust ? .42 : 1, y = bust ? h - h * .24 : h * .5; tcam.position.set(0, y + (bust ? .1 : .35), (h * f + (bust ? .1 : .12)) * 2.75); tcam.lookAt(0, y, 0); tr.render(tscene, tcam); tscene.remove(o); return th[k] = tr.domElement.toDataURL('image/png');
}

// ---------- menus
function menuUI() {
  $('sets').innerHTML = SETS.map(s => `<button data-v="${s.id}" aria-pressed="${s.id === cfg.set}"><img alt="" src="${thumb(s.id, 1)}"><b>${s.name}</b></button>`).join('');
  $('bds').innerHTML = BOARDS.map(b => `<button data-v="${b.id}" aria-pressed="${b.id === cfg.board}"><span style="border-color:${b.frame};background:repeating-conic-gradient(${b.dark} 0 25%,${b.light} 0 50%) 0 0/20px 20px"></span>${b.name}</button>`).join('');
  for (const [i, v] of [['opp', cfg.level], ['side', cfg.side]]) for (const b of $(i).children) b.setAttribute('aria-pressed', +b.dataset.v === v); $('side').hidden = !cfg.level; $('cont').hidden = !saved.length;
}
const pickIn = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); save(); menuUI(); } });
pickIn('sets', v => { cfg.set = v; sync(); lineup(); Sound.start(); Sound.pick(); }); pickIn('bds', v => { cfg.board = v; setBoard(v); Sound.start(); Sound.pick(); }); pickIn('opp', v => { cfg.level = +v; }); pickIn('side', v => { cfg.side = +v; });
$('start').onclick = () => begin(); $('cont').onclick = () => begin(saved); $('bU').onclick = undo; $('bM').onclick = () => { tog(); $('opt').hidden = false; }; $('oR').onclick = () => { $('opt').hidden = true; }; $('oN').onclick = $('eM').onclick = toMenu; $('eN').onclick = () => begin(); $('eB').onclick = () => { $('end').hidden = true; };
$('bV').onclick = () => { view.top = !view.top; view.zoom = 1; fit(); swing(cfg.level ? cfg.side : cfg.flip ? G.t : 1); };
const snd = () => { Sound.start(); Sound.set(cfg.sound, cfg.music); save(); hud(); }; $('bS').onclick = () => { cfg.sound = !cfg.sound; snd(); };
const tog = () => { for (const [i, k] of [['tS', 'sound'], ['tM', 'music'], ['tG', 'geez'], ['tF', 'flip'], ['tC', 'cine']]) $(i).setAttribute('aria-pressed', !!cfg[k]); $('tF').hidden = !!cfg.level; };
for (const [i, k] of [['tS', 'sound'], ['tM', 'music'], ['tG', 'geez'], ['tF', 'flip'], ['tC', 'cine']]) $(i).onclick = () => { cfg[k] = !cfg[k]; if (k === 'geez') { paintTop(); } if (k === 'flip' && cfg.flip) swing(G.t); tog(); snd(); };

// ---------- frame loop: full speed while something moves, slower when the board is at rest
let sk = 0, t0 = performance.now(), slow = 0, cnt = 0, acc = 0, casters = 0, wasMoving = false;
function draw(dt, t) {
  runTweens(dt); stepShards(dt); aim(dt, t);
  if (!still) { for (let i = 0; i < DN; i++) { const y = i * 3 + 1; dp[y] += dt * (B.night ? .35 : .1); dp[y - 1] += Math.sin(t * .4 + i) * dt * .14; if (dp[y] > 5) dp[y] = 0; } dg.attributes.position.needsUpdate = true; if (place && place.flames) place.flames.forEach((f, i) => { const k = 1 + Math.sin(t * 9 + i * 2) * .06 + Math.sin(t * 23 + i) * .05; f.isLight ? f.intensity = .55 * k : f.scale.set(1.7 * k, 2 * k, 1); }); }
  const mv = tw.size > 0 || shards.visible; if ((mv && (pr > 1.3 || ++sk % 3 === 0)) || (wasMoving && !mv) || shadowDirty) R.shadowMap.needsUpdate = true; wasMoving = mv; shadowDirty = false; R.render(scene, cam);
}
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - t0) / 1000), lively = tw.size || shards.visible || ptr.size || !$('menu').hidden || shake > .004; if (!lively && now - t0 < 36) return; const raw = now - t0; t0 = now; draw(dt, now / 1000);
  if (lively && raw < 400) { slow += raw; if (++cnt === 50) { if (slow / 50 > 30 && pr > .9) { pr = Math.max(.85, pr * .78); R.setPixelRatio(pr); size(); if (pr < 1.2) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } shadows(); } } slow = cnt = 0; } }
}
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { t0 = performance.now(); });

async function boot(d) {
  const h = load(d && d.cfg ? d : null); const bar = q => { $('lb').style.width = q * 100 + '%'; };
  try { await Promise.race([Promise.all(['700 40px "Noto Serif Ethiopic"', '900 40px "Noto Serif Ethiopic"'].map(f => document.fonts.load(f, 'ሀ፩a1'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  let n = 0; const todo = []; for (const s of [...SETS].sort((a, b) => (b.id === cfg.set) - (a.id === cfg.set))) for (const k in s.make) todo.push([s.id, k]);
  for (const [i, p] of todo) { rawMesh(i, p); bar(++n / todo.length); await tick(); }
  size(); setBoard(cfg.board); Sound.set(cfg.sound, cfg.music); bar(1); await tick(); reset(saved); menuUI(); hud(); $('menu').hidden = false; lineup(); view.az = 0; view.el = .2; if (h && h.playing) begin(saved);
  t0 = performance.now(); requestAnimationFrame(loop); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 550);
}
self.__cam = cam; self.__t = { R, scene, get P() { return P; }, lineup, fx, G, step: dt => { runTweens(dt); stepShards(dt); aim(dt, 0); cam.updateMatrixWorld(); }, cfg, view, draw, play, setBoard, sync, get busy() { return busy; }, get over() { return over; }, get tw() { return tw; } }; // handles used for testing
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => state());
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
}
