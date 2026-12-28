{
const $ = i => document.getElementById(i), PI = Math.PI, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = { adwa: ['', 'Fighter', 'Horseman', 'Priest', 'Castle', 'Empress', 'Emperor'], saba: ['', 'Archer', 'Camel rider', 'Priest', 'Palace', 'Queen', 'King'], heritage: ['', 'Jebena', 'Festival horse', 'Lalibela cross', 'Aksum stele', 'Mesob', 'Crown'] };
const VN = { p: 'Shotel fighter', p1: 'Spearman', p2: 'Swordsman', b: 'Priest', b1: 'Sheikh' };
const ROLE = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], AM = ['', 'ወታደር', 'ፈረስ', 'ጳጳስ', 'ግንብ', 'ንግሥት', 'ንጉሥ'], KEY = 'negus-chess-1';
const cfg = { set: 'adwa', board: 'lalibela', level: 1, lv: 1, side: 1, buzz: true, sound: true, music: false, geez: true, flip: true, cine: true, marks: true, five: 1, quiet: 1, link: true, me: 1, room: null };
let playing = false; const S = { c: [], f: [], l: [] }, slot = () => cfg.level ? 'c' : cfg.link ? 'l' : 'f'; // one unfinished game each: computer, same phone, online
const load = d => { if (d && d.cfg) { Object.assign(cfg, d.cfg); if (!d.cfg.five) { cfg.level = [0, 1, 2, 4][cfg.level] || 0; } cfg.five = 1; if (!d.cfg.quiet) { cfg.music = false; cfg.quiet = 1; } if (!(cfg.level >= 0 && cfg.level <= 5)) cfg.level = 2; // games saved before there were five levels
  if (!SETS.some(s => s.id === cfg.set)) cfg.set = 'adwa'; if (!BOARDS.some(b => b.id === cfg.board)) cfg.board = 'lalibela'; cfg.lv = cfg.level || cfg.lv || 1; if (!d.cfg.room) { cfg.room = null; cfg.link = true; if (d.games) d.games.l = []; } if (d.games) for (const k in S) S[k] = Array.isArray(d.games[k]) ? d.games[k] : []; else S[slot()] = Array.isArray(d.moves) ? d.moves : []; return d; } };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const state = () => ({ cfg, games: S, playing }), save = () => { try { localStorage.setItem(KEY, JSON.stringify(state())); } catch (e) {} };

// ---------- 3D stage
const cv = $('gl'); let R;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('lt').textContent = 'This device could not start 3D graphics. Try another browser.'; throw e; }
let pr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(pr); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .62; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .5, 200), hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight('#ffffff', .5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6.6, right: 6.6, top: 6.6, bottom: -6.6, near: 1, far: 34 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(hemi, sun, sun.target, rim);
const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false })); scene.add(sky);
const pmat = Sculpt.material({ envMapIntensity: .5, skinning: true }), smat = Sculpt.material({ envMapIntensity: .5 }); // figures bend, the table does not

const meshes = {}, geos = {}; // sculpted meshes are cached per set and piece
const K = ' pnbrqk';
// v picks a variant of a piece, where the set has one: p, p1, p2 are three different pawns
const kind = (id, p, v) => { const k = K[Math.abs(p)] + (v || ''); return SETS.find(s => s.id === id).make[k] ? k : K[Math.abs(p)]; };
const rawMesh = (id, k) => meshes[id + k] || (meshes[id + k] = SETS.find(s => s.id === id).make[k]().mesh());
const face = (id, t) => `icons/king-${id}-${t > 0 ? 'a' : 'g'}.png`;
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
  for (const m of [pmat, smat]) { m.envMap = B.env; m.envMapIntensity = B.night ? .95 : .5; m.needsUpdate = true; } dustMat.color.set(B.dust);
  paintTop(); shadows();
}
function paintTop() {
  const k = B.id + cfg.geez, t = tops[k] || (tops[k] = paintBoard(B, cfg.geez)); table.clear(); const W = t.size;
  topMat = new THREE.MeshStandardMaterial({ map: t.tex, roughness: .72, envMap: B.env, envMapIntensity: .14 }); const top = new THREE.Mesh(new THREE.PlaneGeometry(W, W), topMat); top.rotation.x = -PI / 2; top.receiveShadow = true;
  const s = new Sculpt(), bx = (w, h, d, x, y, z, t) => s.add(new THREE.BoxGeometry(w, h, d), t, [x, y, z]); bx(W, .3, W, 0, -.152, 0, 'e'); bx(W + .3, .12, W + .3, 0, -.36, 0, 'g'); bx(W - .5, .5, W - .5, 0, -.66, 0, 'e'); bx(W + .7, .16, W + .7, 0, GROUND + .06, 0, 'f');
  for (const q of [-1, 1]) { const o = q * (W / 2 - .02), i = q * 4.02; bx(W + .06, .09, .07, 0, .0, o, 'g'); bx(.07, .09, W + .06, o, .0, 0, 'g'); bx(8.08, .035, .035, 0, .006, i, 'g'); bx(.035, .035, 8.08, i, .006, 0, 'g'); for (const r of [-1, 1]) s.add(new THREE.SphereGeometry(.13, 16, 10), 'g', [o, .04, r * (W / 2 - .02)]); }
  const m = s.mesh(); m.tag = m.tag.map(t => t === 'g' ? 'gold' : t); const b = new THREE.Mesh(Sculpt.geometry(m, { gold: '#d9a03f', e: B.edge, f: B.frame }), smat); b.receiveShadow = true; table.add(top, b);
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
// a soft shadow with a ring in the side's colour, so the two armies never blur together
const ringM = c => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), q = g.createRadialGradient(64, 64, 30, 64, 64, 64); q.addColorStop(0, '#000a'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, toneMapped: false }); };
const ringMs = { 1: ringM('#ffe9b8'), '-1': ringM('#e0392b') }, blobG = new THREE.PlaneGeometry(.98, .98).rotateX(-PI / 2);
// rank badges float above everything but pawns
const badge = {}, badgeM = (p, alt) => badge[p + (alt ? 'm' : '')] || (badge[p + (alt ? 'm' : '')] = new THREE.SpriteMaterial({ map: Medal.texOf(p, alt), depthWrite: false, transparent: true, toneMapped: false, fog: false }));
const SIZE = [0, .88, 1.03, 1, 1.02, 1.06, 1.14]; // pawns stand small, the king towers
function figure(p, v) {
  const o = Rig.actor(geo(cfg.set, p, v), pmat), bl = new THREE.Mesh(blobG, ringMs[Math.sign(p)]); bl.position.y = .004; bl.renderOrder = 2; o.add(bl); o.p = p; o.ring = bl; o.castShadow = o.receiveShadow = true; o.scale.setScalar(SIZE[Math.abs(p)]);
  const alt = cfg.set === 'adwa' && kind('adwa', p, v) === 'b1'; if (Math.abs(p) > 1) { const s = new THREE.Sprite(badgeM(p, alt)); s.scale.setScalar(.5); s.position.y = o.top + .22; s.renderOrder = 5; o.add(s); o.badge = s; }
  o.medal = Medal.medal(p, alt); o.medal.scale.setScalar(1 / o.scale.x); o.add(o.medal); return o;
}
function put(s, p) { const o = figure(p, vr[s]); o.position.set(X(s), 0, Z(s)); o.rotation.y = home(p); ply.add(o); P[s] = o; return o; }
function sync() { ply.children.forEach(Rig.free); ply.clear(); P = {}; for (let s = 0; s < 120; s++) if (!(s & 0x88) && G.b[s]) put(s, G.b[s]); shadows(); }

const mk = (g, c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
const mSq = new THREE.PlaneGeometry(.96, .96), mDot = new THREE.CircleGeometry(.15, 24), mRing = new THREE.RingGeometry(.39, .48, 40), MM = { last: mk(0, '#f0b429', .34), sel: mk(0, '#ffd34d', .6), dot: mk(0, '#1fa66a', .85), cap: mk(0, '#e02f1f', .85), capSq: mk(0, '#ff3a22', .5), chk: mk(0, '#e02f1f', .55) };
function mark() {
  marks.clear(); const add = (g, m, s, y) => { const o = new THREE.Mesh(g, m); o.rotation.x = -PI / 2; o.position.set(X(s), y, Z(s)); o.renderOrder = 1; marks.add(o); };
  if (last) { add(mSq, MM.last, last.f, .006); add(mSq, MM.last, last.to, .006); } if (playing && G.inCheck()) add(mSq, MM.chk, G.kings[G.t], .008);
  if (sel >= 0) { add(mSq, MM.sel, sel, .009); const seen = {}; for (const m of legal) if (m.f === sel && !seen[m.to]) { seen[m.to] = 1; if (m.cap) { add(mSq, MM.capSq, m.to, .01); add(mRing, MM.cap, m.to, .012); } else add(mDot, MM.dot, m.to, .012); } }
}

const turnTo = (o, a, ms) => { const f = o.rotation.y; let d = (a - f) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return Math.abs(d) < .05 ? null : tween(ms, k => { o.rotation.y = f + d * k; }); };
// blend a figure into a pose; a newer pose always wins over an older one
function key(o, ms, pose, e) { const from = o.act, to = pose, id = o.kid = (o.kid || 0) + 1, z = [0, 0, 0, 0, 0], ks = new Set([...Object.keys(from), ...Object.keys(to)]); return tween(ms, k => { if (o.kid !== id) return; const q = {}; for (const b of ks) { const a = from[b] || z, c = to[b] || z; q[b] = [0, 1, 2, 3, 4].map(i => (a[i] || 0) + ((c[i] || 0) - (a[i] || 0)) * k); } o.act = k >= 1 ? to : q; }, e); }
const standOn = (o, v, ms = 160) => { const f = o.stand; return tween(ms, k => { o.stand = f + (v - f) * k; }); };
const kindOf = o => o.rig.kind, solid = o => kindOf(o) === 'castle' || kindOf(o) === 'object';
const PACE = { human: [1.5, 3.1, .62, 1.15], horse: [2.6, 3.5, 1.3, 1.5], quad: [2.6, 3.3, 1.1, 1.3], elephant: [1.6, 2.4, .8, 1.1], ape: [2, 3, .7, 1], sit: [2.2, 3.4, .9, 1.25], bird: [2.4, 3.6, 1, 1.4], castle: [1.7, 2.6, .9, 1.2], object: [1.9, 3, .8, 1] };
// walk, run, gallop, fly or stomp to a point. leap clears the pieces in between
async function travel(o, x1, z1, { leap = 0, keep = 0 } = {}) {
  const x0 = o.position.x, z0 = o.position.z, D = Math.hypot(x1 - x0, z1 - z0); if (D < .02) return; const K = kindOf(o), pc = PACE[K], run = D > 1.7 ? 1 : 0, ms = Math.max(340, Math.min(1900, D / pc[run] * 1000)), cyc = pc[2 + run], ph0 = o.ph; let step = -1;
  o.run = run; standOn(o, 0, 140); if (K === 'object') Sound.glide();
  await tween(ms, (k, t) => { const u = .65 * t + .35 * k, d = D * u, n = Math.floor(d / cyc * 2); o.go = Math.min(1, t * 7, (1 - t) * 7 + .001); o.ph = ph0 + d / cyc * 2 * PI; o.position.set(x0 + (x1 - x0) * u, (leap ? Math.sin(Math.min(1, Math.max(0, (t - .12) / .76)) * PI) * leap : 0) + (K === 'bird' ? Math.sin(t * PI) * .75 : 0), z0 + (z1 - z0) * u);
    if (n !== step) { step = n; const air = o.position.y > .25; if (K === 'bird') Sound.wing(); else if (!air && K === 'horse') { Sound.hoof(); emit(o.position, B.dust, 3, { v: .5, up: .5, life: .45 }); } else if (!air && (K === 'castle' || K === 'elephant')) { Sound.stomp(); shake = Math.max(shake, still ? 0 : .035); emit(o.position, B.dust, 5, { v: .7, up: .4, life: .5 }); } else if (!air && K !== 'object') { Sound.step(n); if (run) emit(o.position, B.dust, 2, { v: .35, up: .4, life: .35 }); } } });
  o.go = 0; o.position.set(x1, 0, z1); if (leap) { Sound.stomp(); shake = Math.max(shake, still ? 0 : .05); emit(o.position, B.dust, 12, { v: 1.1, up: .6, life: .5 }); }
  if (!keep) { Sound.land(); await standOn(o, 1, 170); }
}
// sparks, dust and light motes share one pool
const PN = 320, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3).fill(-99), pcol = new Float32Array(PN * 3), prt = Array.from({ length: PN }, () => ({ l: 0 })); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pcol, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: dtex, size: .1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pts.frustumCulled = false; scene.add(pts); let pi = 0; const ec = new THREE.Color();
function emit(p, c, n, { v = 1, up = 1, g = 3, life = .6, y = .05, dir } = {}) { ec.set(c).convertSRGBToLinear(); for (let i = 0; i < n; i++) { const q = prt[pi], a = Math.random() * 7, s = v * (.3 + Math.random()); Object.assign(q, { l: life * (.6 + Math.random() * .7), g, x: p.x + (Math.random() - .5) * .14, y: p.y + y + Math.random() * .08, z: p.z + (Math.random() - .5) * .14, vx: Math.cos(a) * s + (dir ? dir[0] : 0), vy: up * (.4 + Math.random()), vz: Math.sin(a) * s + (dir ? dir[1] : 0), r: ec.r, gr: ec.g, b: ec.b }); q.L = q.l; pi = (pi + 1) % PN; } live = 2; }
let live = 0; function stepParts(dt) { if (live <= 0) return; live -= dt; prt.forEach((q, i) => { if (q.l <= 0) { pp[i * 3 + 1] = -99; return; } q.l -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(.02, q.y + q.vy * dt); q.z += q.vz * dt; const k = Math.max(0, q.l / q.L) * .8; pp[i * 3] = q.x; pp[i * 3 + 1] = q.y; pp[i * 3 + 2] = q.z; pcol[i * 3] = q.r * k; pcol[i * 3 + 1] = q.gr * k; pcol[i * 3 + 2] = q.b * k; }); pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; }
const lin = c => new THREE.Color(c).convertSRGBToLinear(), glowM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
const fxAdd = m => { scene.add(m); return m; }, fxEnd = m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); };
function swish(o, flat) { const m = fxAdd(new THREE.Mesh(new THREE.RingGeometry(.44, .53, 26, 1, 0, 2.1), glowM('#ffe2a8', .5))); m.position.copy(o.position); m.position.y = .55; m.rotation.order = 'YXZ'; m.rotation.set(flat ? -PI / 2 : 0, o.rotation.y + (flat ? 0 : -PI / 2), flat ? 2 : -.5); tween(190, k => { m.material.opacity = .55 * (1 - k); m.rotation.z -= .09; }).then(() => fxEnd(m)); setTimeout(() => m.parent && fxEnd(m), 2500); }
function ringWave(p, c, r = 1.5) { const m = fxAdd(new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), glowM(c, .8))); m.rotation.x = -PI / 2; m.position.set(p.x, .03, p.z); tween(520, k => { m.scale.setScalar(.1 + r * k); m.material.opacity = .8 * (1 - k); }).then(() => fxEnd(m)); setTimeout(() => m.parent && fxEnd(m), 3000); }
function beam(p, c) { const m = fxAdd(new THREE.Mesh(new THREE.CylinderGeometry(.3, .42, 5, 28, 1, true), glowM(c, 0))); m.position.set(p.x, 2.5, p.z); tween(900, (k, t) => { m.material.opacity = Math.sin(t * PI) * .3; m.scale.set(1 - t * .5, 1, 1 - t * .5); }).then(() => fxEnd(m)); setTimeout(() => m.parent && fxEnd(m), 4000); }

// how a figure leaves the board: stone breaks, clergy rise in light, everyone else falls
async function fall(v, wx, wz, holy) {
  v.dead = 1; v.ring.visible = false; if (v.badge) v.badge.visible = false;
  if (solid(v) && !holy) { buzz(35); Sound.hit(); shatter(v, { x: wx, z: wz }); ply.remove(v); return tween(260, () => {}); }
  if (holy || Math.abs(v.p) === 3) { const s = v.scale.x; beam(v.position, '#ffd98a'); emit(v.position, '#ffcf6a', 46, { v: .55, up: 1.5, g: -.6, life: 1.1, y: .3 }); key(v, 300, kindOf(v) === 'human' ? { head: [.5, 0, 0], chest: [.25, 0, 0], armL: [-.3, 0, -.2] } : { head: [.4, 0, 0] }); await tween(760, (k, t) => { v.position.y = k * .55; v.scale.setScalar(s * (1 - Math.max(0, t - .35) / .65)); v.rotation.y += .035; }); ply.remove(v); return; }
  buzz(35); Sound.hit(); shake = still ? 0 : .11; emit(v.position, '#ffd9a0', 16, { v: 1.5, up: 1.6, life: .4, y: .5, dir: [wx, wz] }); const F = Rig.flinch(v); await key(v, 110, F);
  const side = kindOf(v) === 'human' || kindOf(v) === 'ape' ? [-1.52, .25, 0, .07, -.06] : [-.12, 0, (Math.random() < .5 ? -1 : 1) * 1.45, .12, 0]; await key(v, 330, { ...F, root: side, legL: [-.5, 0, 0], shinL: [.7, 0, 0], armR: [-.9, 0, .9], armL: [-.8, 0, -.8], tail: [0, 0, 0] }, t => t * t); Sound.thud(); emit(v.position, B.dust, 14, { v: 1.1, up: .5, life: .6 });
  tween(320, () => {}).then(() => tween(520, k => { v.position.y = -.62 * k; })).then(() => { ply.remove(v); }); return tween(480, () => {});
}
async function fight(o, v, tx, tz, g) {
  const A = o.rig.atk || 'slam', holy = A === 'bless' || A === 'suns' || A === 'sistrum', far = A === 'cannon' || A === 'bow', horse = kindOf(o) === 'horse', gap = holy ? 1.12 : horse ? .98 : kindOf(o) === 'human' ? .72 : .86;
  let wx = v.position.x - o.position.x, wz = v.position.z - o.position.z; const D = Math.hypot(wx, wz); wx /= D; wz /= D; const face = Math.atan2(-wx, -wz), knight = Math.abs(o.p) === 2;
  if (!far && D > gap + .12) { const w = travel(o, v.position.x - wx * gap, v.position.z - wz * gap, { leap: knight ? .95 : 0, keep: 1 }); tween(200, () => {}).then(() => { turnTo(v, face, 260); standOn(v, 0); key(v, 260, Rig.guard(v)); }); await w; }
  else { if (!far && D < gap) { const bx = v.position.x - wx * gap, bz = v.position.z - wz * gap; tween(200, k => { o.position.x += (bx - o.position.x) * k; o.position.z += (bz - o.position.z) * k; }); } standOn(o, 0); standOn(v, 0); await Promise.all([turnTo(v, face, 230), key(v, 230, Rig.guard(v))]); }
  if (g !== gen) return; const all = Rig.STRIKE[A], clips = cfg.cine && !still ? all : all.slice(-1);
  for (let i = 0; i < clips.length; i++) { const end = i === clips.length - 1; let done;
    for (const [ms, ps, ev] of clips[i]) {
      if (ev === 'hit') { Sound.whoosh(); if (kindOf(o) === 'human') swish(o, i === 1 && A !== 'cane'); }
      await key(o, ms, ps, ev === 'hit' ? t => t * t : undefined); if (g !== gen) return;
      if (ev === 'roar') { Sound.roar(); emit(o.position, '#ffcf9a', 8, { v: .9, up: .6, y: .7, life: .4 }); }
      if (ev === 'hit' && !end) { const m = { x: (o.position.x + v.position.x) / 2, y: 0, z: (o.position.z + v.position.z) / 2 }; Sound.clang(); emit(m, '#ffd27a', 26, { v: 1.7, up: 1.5, g: 6, life: .35, y: .55 }); shake = still ? 0 : .05; const G1 = Rig.guard(v), x = v.position.x, z = v.position.z; tween(150, k => { v.position.x = x + wx * .07 * k; v.position.z = z + wz * .07 * k; }); key(v, 90, { ...G1, chest: [-.22, .2, 0], body: [-.08, 0, 0, -.03, 0] }).then(() => key(v, 170, G1)); await key(o, 170, { chest: [-.08, 0, 0] }); }
      if (ev === 'hit' && end) done = fall(v, wx, wz);
      if (ev === 'light') { Sound.holy(); ringWave(o.position, '#ffd98a', 1.7); if (A === 'suns') emit({ x: o.position.x + wx * .4, y: 0, z: o.position.z + wz * .4 }, '#ffd05a', 50, { v: .7, up: .5, g: 0, life: .8, y: .6, dir: [wx * 1.9, wz * 1.9] }); await tween(230, () => {}); ringWave(v.position, '#fff0c0', .9); done = fall(v, wx, wz, 1); }
      if (ev === 'ring') { Sound.ring(); emit(o.position, '#ffe3a0', 8, { v: .5, up: .5, g: 1, y: .85, life: .4 }); }
      if (ev === 'arrow') { const a = fxAdd(new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .42, 6).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: lin('#ffdf9a') }))), s = o.position, l = Math.max(.01, D - .45); Sound.shot(); a.rotation.y = Math.atan2(wx, wz); await tween(80 + D * 45, (k, t) => { a.position.set(s.x + wx * (.3 + l * t), .66 - t * .06 + Math.sin(t * PI) * D * .03, s.z + wz * (.3 + l * t)); }, t => t); fxEnd(a); if (g !== gen) return; if (fx.go) { fx.x = v.position.x; fx.z = v.position.z; fx.w = 1.15; } done = fall(v, wx, wz); }
      if (ev === 'fire') { const b = fxAdd(new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), new THREE.MeshStandardMaterial({ color: '#0c0b0d', roughness: .4, metalness: .6 }))), s = o.position, y = .62; Sound.boom(); shake = still ? 0 : .09; emit({ x: s.x + wx * .32, y, z: s.z + wz * .32 }, '#ffb35a', 34, { v: .6, up: .5, g: .4, life: .6, dir: [wx * 1.6, wz * 1.6] }); key(o, 260, { body: [.05, 0, 0] }).then(() => key(o, 200, {}));
        await tween(170 + D * 55, (k, t) => { b.position.set(s.x + (v.position.x - s.x) * t, y + Math.sin(t * PI) * D * .1 - t * .15, s.z + (v.position.z - s.z) * t); }, t => t); fxEnd(b); if (g !== gen) return; if (fx.go) { fx.x = v.position.x; fx.z = v.position.z; fx.w = 1.15; } emit(v.position, '#ffb35a', 30, { v: 1.6, up: 1.8, life: .5, y: .45 }); Sound.thud(); done = fall(v, wx, wz); } }
    if (end) { key(o, 260, {}); await done; } if (g !== gen) return; }
}
async function show(m, mover) {
  const g = gen, o = P[m.f], knight = Math.abs(o.p) === 2, vs = m.fl === 2 ? (m.f & 0x70) | (m.to & 7) : m.to, vic = m.cap ? P[vs] : null, x1 = X(m.to), z1 = Z(m.to), dx = x1 - o.position.x, dz = z1 - o.position.z;
  fx.who = [o, vic]; if (vic && cfg.cine && !still) { const q = vic.position, r = o.position, D = Math.hypot(q.x - r.x, q.z - r.z), far = o.rig.atk === 'cannon' || o.rig.atk === 'bow', k = far ? 1 : Math.min(1, .9 / D); frame({ x: q.x + (r.x - q.x) * k, z: q.z + (r.z - q.z) * k }, q, far ? Math.max(1.35, D * .56 + .7) : 1.08); }
  key(o, 160, {}); delete P[m.f]; if (o.badge) o.badge.visible = false; await turnTo(o, Math.atan2(vic ? vic.position.x - o.position.x : dx, vic ? vic.position.z - o.position.z : dz), 190); if (g !== gen) return;
  if (vic) { delete P[vs]; await fight(o, vic, x1, z1, g); if (g !== gen) return; fx.go = 0; await turnTo(o, Math.atan2(x1 - o.position.x, z1 - o.position.z), 120); await travel(o, x1, z1); }
  else await travel(o, x1, z1, { leap: knight ? .95 : 0 });
  if (g !== gen) return; P[m.to] = o; o.position.set(x1, 0, z1);
  if (m.fl > 2) { const a = m.fl === 3 ? m.to + 1 : m.to - 2, b = m.fl === 3 ? m.to - 1 : m.to + 1, r = P[a]; delete P[a]; await turnTo(r, m.fl === 3 ? -PI / 2 : PI / 2, 160); await travel(r, X(b), Z(b), { leap: .9 }); if (g !== gen) return; P[b] = r; turnTo(r, home(r.p), 200); }
  if (m.pr) { const p = m.pr * mover; beam(o.position, '#ffd98a'); Sound.holy(); await tween(420, k => { o.scale.setScalar(SIZE[1] * (1 - k * .95)); o.rotation.y += .25; }); ply.remove(o); const q = put(m.to, p); emit(q.position, '#ffd98a', 40, { v: .8, up: 1.6, g: .5, life: .9 }); await tween(520, k => { q.scale.setScalar(SIZE[m.pr] * (.05 + .95 * k)); q.rotation.y = home(p) + (1 - k) * PI * 3; }); await key(q, 200, Rig.cheer(q)); await key(q, 260, {}); return; }
  if (o.badge) o.badge.visible = true; await turnTo(o, home(o.p), 200);
}
async function cheer(t) { for (let n = 0; n < 3; n++) { const L = Object.values(P).filter(o => Math.sign(o.p) === t); L.forEach(o => tween(Math.random() * 160, () => {}).then(() => key(o, 190, Rig.cheer(o))).then(() => key(o, 230, {}))); await tween(620, () => {}); } }

// ---------- game flow
const say = t => { $('say').textContent = t; }, online = () => !watch && !cfg.level && cfg.link, human = () => !watch && (cfg.level ? G.t === cfg.side : !cfg.link || G.t === cfg.me), front = () => cfg.level ? cfg.side : cfg.link ? cfg.me : cfg.flip ? G.t : 1, side = t => t > 0 ? 'Aksum' : 'Gondar';
function status() { if (!playing || over) return; const c = G.inCheck() ? 'Check! ' : ''; if (online()) say(human() ? c + 'Your move' : 'Your friend is thinking'); else if (!cfg.level) say(c + side(G.t) + ' to move'); else if (human()) say(c ? 'Check! Guard your king' : last ? $('say').textContent : 'Your move'); }
const GL = ['', '♟', '♞', '♝', '♜', '♛', '♚'], VV = [0, 1, 3, 3, 5, 9, 0];
// ---------- watching famous games
let watch = null, rate = 1, paused = false; const SPEED = [1, 2, 4, .5];
function hud() {
  const n = { 1: [0, 8, 2, 2, 2, 1], '-1': [0, 8, 2, 2, 2, 1] }, mat = { 1: 0, '-1': 0 }; for (let s = 0; s < 120; s++) if (!(s & 0x88) && G.b[s]) { const p = G.b[s], a = Math.abs(p), t = Math.sign(p); mat[t] += VV[a]; if (a < 6) n[t][a]--; }
  for (const t of [1, -1]) { const e = $('p' + t), d = mat[t] - mat[-t]; let h = ''; for (let a = 5; a > 0; a--) h += (GL[a] + '\uFE0E').repeat(Math.max(0, n[-t][a])); e.querySelector('.cap').innerHTML = h + (d > 0 ? `<em>+${d}</em>` : ''); e.classList.toggle('on', G.t === t && !over); e.classList.toggle('away', online() && t !== cfg.me && Net.away); const im = e.querySelector('img'), u = face(cfg.set, t); if (im.dataset.u !== u) im.src = im.dataset.u = u; e.querySelector('b').textContent = watch ? (t > 0 ? watch.g.w : watch.g.b) : side(t); e.querySelector('small').textContent = watch ? (t > 0 ? 'White' : 'Black') : cfg.level ? (t === cfg.side ? 'You' : LEVELS[cfg.level].name) : cfg.link ? (t === cfg.me ? 'You' : Net.away ? 'Your friend is away' : 'Your friend') : ''; }
  $('ml').innerHTML = sans.map((s, i) => (i & 1 ? '' : `<span><i>${i / 2 + 1}.</i>`) + ' ' + s + (i & 1 || i === sans.length - 1 ? '</span>' : '')).join('') || '<span><i>Tap a piece to start. Drag to look around.</i></span>'; $('ml').scrollLeft = sans.length ? 1e6 : 0;
  $('bar').hidden = !!watch; $('wbar').hidden = !watch; if (watch) { $('wP').querySelector('path').setAttribute('d', paused ? 'M7 4l13 8-13 8z' : 'M8 5v14M16 5v14'); $('wP').lastElementChild.textContent = paused ? 'Play' : 'Pause'; $('wB').disabled = !hist.length; $('wF').disabled = hist.length >= watch.m.length; $('wS').firstElementChild.textContent = rate + '×'; $('prog').style.width = hist.length / watch.m.length * 100 + '%'; } $('prog').parentNode.hidden = !watch; $('bU').disabled = !hist.length || online(); $('bV').lastElementChild.textContent = view.top ? 'Figures' : 'Top view'; $('bS').lastElementChild.textContent = cfg.sound ? 'Sound' : 'Muted';
}
const buzz = n => { if (cfg.buzz && navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
const keys = []; // positions so far, for repetition
async function play(m) {
  const mover = G.t, g = gen, sn = G.san(m), vs = m.fl === 2 ? (m.f & 0x70) | (m.to & 7) : m.to; busy = true; sel = -1; mark(); say(`${nameOf(m.f, G.b[m.f])} ${m.fl > 2 ? 'castles' : (m.cap ? 'takes ' + nameOf(vs, m.cap).toLowerCase() + ' on ' : 'to ') + sqName(m.to)}`);
  G.make(m); hist.push(m); sans.push(sn); vrMove(m); keys.push(G.key()); if (!watch) S[slot()] = hist.map(q => [q.f, q.to, q.pr]); last = m; save(); hud(); if (online() && mover === cfg.me) Net.sendMove();
  await show(m, mover); if (g !== gen) return; mark(); busy = false; shadows(); next();
}
function result() {
  if (!G.moves().length) return G.inCheck() ? ['mate', -G.t] : ['Stalemate', 0, 'No legal move is left, so the game is a draw.'];
  if (G.bare()) return ['Draw', 0, 'Too few pieces are left to give checkmate.']; if (G.h >= 100) return ['Draw', 0, 'Fifty moves without a capture or pawn move.'];
  const k = keys[keys.length - 1]; if (k && keys.filter(q => q === k).length >= 3) return ['Draw', 0, 'The same position came up three times.'];
}
async function finish(w) { const k = P[G.kings[-w]]; if (!k) return; fx.who = [k]; if (cfg.cine && !still) { frame({ x: k.position.x, z: k.position.z + w * .5 }, k.position, 1.6); } k.dead = 1; k.ring.visible = false; if (k.badge) k.badge.visible = false; standOn(k, 0); const F = Rig.flinch(k); await key(k, 260, F); await key(k, 700, { ...F, root: kindOf(k) === 'human' ? [-1.5, .2, 0, .07, -.06] : [-.1, 0, 1.42, .12, 0] }, t => t * t); Sound.thud(); emit(k.position, B.dust, 20, { v: 1.2, up: .6, life: .7 }); await tween(420, () => {}); fx.go = 0; cheer(w); }
const endPic = (t, k) => { $('eI').src = face(cfg.set, t); $('eW').className = k; };
async function next(quiet) {
  if (watch) return watchNext(quiet);
  for (const t of [1, -1]) { const k = P[G.kings[t]]; if (k) key(k, 260, G.t === t && G.inCheck() ? Rig.guard(k) : {}); }
  const r = result(), g = gen; if (r) { over = true; hud(); mark(); S[slot()] = []; save(); say(r[0] === 'mate' ? 'Checkmate' : r[0]); if (r[1]) await finish(r[1]); if (g !== gen) return;
    const win = r[1] && (online() ? r[1] === cfg.me : !cfg.level || r[1] === cfg.side); if (!quiet) Sound.end(win); await tween(700, () => {}); if (g !== gen) return; $('eT').textContent = r[1] ? (cfg.level ? (win ? 'You win' : 'You lost') : side(r[1]) + ' wins') : r[0]; $('eP').textContent = r[1] ? `Checkmate in ${Math.ceil(sans.length / 2)} moves.` + (cfg.level && !win ? ' Undo from the board to try another line.' : '') : r[2]; const to = watch || !cfg.level || !r[1] ? 0 : win ? Math.min(5, cfg.level + 1) : Math.max(1, cfg.level - 1); endPic(r[1] || 1, !r[1] ? '' : online() || cfg.level ? (win ? 'won' : 'lost') : 'won'); $('eL').hidden = !to || to === cfg.level; if (to) { $('eL').textContent = (win ? 'Step up to ' : 'Try ') + LEVELS[to].name; $('eL').onclick = () => { cfg.level = cfg.lv = to; begin(); }; } if (online() && r[1]) $('eT').textContent = win ? 'You win' : 'You lost'; $('end').hidden = false; return; }
  if (online() && Net.x) return Net.over();
  if (G.inCheck() && !quiet) Sound.check(); status(); legal = human() ? G.moves() : []; movers.clear(); for (const m of legal) movers.add(P[m.f]); hud();
  if (!cfg.level && !cfg.link && cfg.flip && playing) swing(G.t); if (!human()) online() || ai(); if (online()) Net.catchUp();
}
function beginWatch(id) {
  const g = GAMES.find(x => x.id === id), c = new Chess(), m = []; for (const s of g.pgn.split(' ')) { const q = c.moves().find(x => c.san(x) === s); c.make(q); m.push([q.f, q.to, q.pr]); }
  Sound.start(); watch = { g, m }; paused = false; playing = true; $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; view.top = false; reset([]); try { history.replaceState(null, '', '#' + id); } catch (e) {} swing(1, 1500); hud(); say(`${g.title} · ${g.place}`); const n = gen; tween(2200, () => {}).then(() => { if (n === gen) watchNext(); });
}
async function watchNext() {
  const g = gen, i = hist.length, w = watch, note = w.g.notes[i]; busy = false; hud(); if (note) say(note);
  if (i >= w.m.length) { over = true; hud(); const r = w.g.res, name = r > 0 ? w.g.w : w.g.b, mate = !G.moves().length; await finish(r); if (g !== gen) return; Sound.end(true); await tween(1500, () => {}); if (g !== gen) return; endPic(r, 'won'); $('eT').textContent = name + (name.includes('&') ? ' win' : ' wins'); $('eP').textContent = `${w.g.title}, ${w.g.place}. ${mate ? 'Checkmate' : 'Resignation'} on move ${Math.ceil(i / 2)}.`; $('eL').hidden = true; $('eN').textContent = 'Watch again'; $('eM').textContent = 'More games'; $('end').hidden = false; return; }
  if (G.inCheck()) Sound.check(); if (paused) return; await tween(note ? 1900 : 420, () => {}); if (g !== gen || paused || watch !== w) return; const [f, to, pr] = w.m[i]; play(G.moves().find(x => x.f === f && x.to === to && x.pr === pr));
}
function watchTo(n, go) { n = Math.max(0, Math.min(watch.m.length, n)); $('end').hidden = true; reset(watch.m.slice(0, n)); hud(); say(watch.g.notes[n] || `Move ${Math.ceil(n / 2)}`); if (go && n < watch.m.length) { const [f, to, pr] = watch.m[n]; play(G.moves().find(x => x.f === f && x.to === to && x.pr === pr)); } else if (!paused) watchNext(); }
let W = null, job = 0; const wait = {};
const hire = src => { try { const w = W = new Worker(src); w.onmessage = e => { const f = wait[e.data.id]; delete wait[e.data.id]; f && f(e.data.move); }; w.onerror = () => { if (W !== w) return; W = null; for (const k in wait) { const f = wait[k]; delete wait[k]; f(null); } if (src === 'engine.js') fetch(src).then(r => r.text()).then(t => hire(URL.createObjectURL(new Blob([t], { type: 'text/javascript' })))).catch(() => {}); }; } catch (e) { W = null; } }; hire('engine.js');
async function ai() {
  busy = true;
  const who = $('p' + G.t); who.classList.add('think'); const g = gen, fen = G.fen(), t0 = performance.now(), h = keys.slice(0, -1); let m = null;
  if (W) m = await new Promise(r => { const id = ++job; wait[id] = r; W.postMessage({ id, fen, level: cfg.level, hist: h }); });
  who.classList.remove('think'); if (g !== gen) return; if (!m) { await new Promise(r => setTimeout(r, 60)); if (g !== gen) return; m = think(fen, Math.min(cfg.level, 4), h); }
  const d = 450 - (performance.now() - t0); if (d > 0) await new Promise(r => setTimeout(r, d)); if (g !== gen || !playing) return; const q = G.moves().find(x => x.f === m.f && x.to === m.to && x.pr === m.pr); if (q) play(q);
}
function reset(moves) {
  gen++; tw.clear(); fx.go = 0; shards.visible = false; puffs.forEach(s => s.visible = false); busy = over = false; sel = -1; last = null; hist = []; sans = []; keys.length = 0; vr0(); G.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); keys.push(G.key());
  for (const [f, to, pr2] of moves || []) { const m = G.moves().find(x => x.f === f && x.to === to && x.pr === pr2); if (!m) break; sans.push(G.san(m)); G.make(m); vrMove(m); hist.push(m); keys.push(G.key()); last = m; }
  if (!watch) S[slot()] = hist.map(q => [q.f, q.to, q.pr]); $('say').textContent = ''; sync(); mark();
}
function begin(moves) { watch = null; $('inv').hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} $('eN').textContent = 'Play again'; $('eM').textContent = 'Main menu'; Sound.start(); playing = true; $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; reset(moves); save(); say(moves && moves.length ? 'Welcome back' : 'Your move'); swing(front(), 1500); next(true); }
function undo() {
  if (!hist.length || online()) return; let n = 1; if (cfg.level) { const mine = G.t === cfg.side; n = mine ? 2 : 1; if (hist.length < n) return; } const mv = hist.slice(0, hist.length - n).map(q => [q.f, q.to, q.pr]); $('end').hidden = true; reset(mv); save(); say('Move taken back'); next(true);
}
function toMenu() { Net.leave(); if (cfg.room) cfg.room.t = 0; gen++; tw.clear(); playing = false; watch = null; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} save(); $('end').hidden = $('opt').hidden = $('pro').hidden = $('inv').hidden = true; $('hud').hidden = true; $('menu').hidden = false; reset(S[slot()]); menuUI(); lineup(); view.top = false; spin = turn = 0; }

// ---------- camera
const view = { az: .6, el: .3, d: 14, ty: .3, top: false, zoom: 1, free: 0 }; let land = 0;
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); if (hero.children.length) lineup(); }
const fit = () => { const v = Math.tan(cam.fov * PI / 360), h = v * cam.aspect, w = innerWidth, e = view.top ? 1.5 : view.el; land = cam.aspect > 1; view.base = Math.max((cam.aspect < .8 ? 4.72 : 5.4) / h + 3.0, (land ? 6.7 : 5.6) / v); return view.base; };
const fx = { k: 0, go: 0, x: 0, z: 0, az: 0, w: 1.5 };
// frame a fight from the side, whichever side is nearer to where the player is looking from
function frame(a, b, w) { fx.x = b.x * .6 + a.x * .4; fx.z = b.z * .6 + a.z * .4; const t = Math.atan2(b.x - a.x, b.z - a.z); let best = 9; for (const s of [1, -1]) { let d = (t + s * (PI / 2 - .12) - view.az) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; if (Math.abs(d) < Math.abs(best)) best = d; } fx.az = best; fx.w = w; fx.go = 1; }
 let camGo = 0; // fx leans the camera in on a capture
function swing(t, ms = 900) { const id = ++camGo, a0 = view.az, e0 = view.el, z0 = view.zoom; let a1 = t > 0 ? 0 : PI, d = (a1 - a0) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; const e1 = view.top ? 1.5 : cam.aspect < .8 ? .9 : .76; return tween(ms, k => { if (id !== camGo) return; view.az = a0 + d * k; view.el = e0 + (e1 - e0) * k; view.zoom = z0 + (1 - z0) * k; }); }
function aim(dt, t) {
  const m = !$('menu').hidden, q = 1 - Math.exp(-dt * 3); hero.visible = m; ply.visible = marks.visible = !m;
  if (m) { if (!still && !ptr.size) spin += dt; view.az += ((Math.sin(spin * .32) * .42 + turn) - view.az) * q; view.el += (.2 - view.el) * q; }
  fx.k += ((fx.go ? 1 : 0) - fx.k) * (1 - Math.exp(-dt * (fx.go ? 5 : 3.2)));
  const wide = cam.aspect >= 1.25 && innerWidth >= 640, tall = innerHeight - ($('sheet').offsetHeight || 0), k = fx.k, el = view.el - k * Math.max(0, view.el - .36), az = view.az + k * fx.az; lookEl = m ? 0 : el;
  const v = Math.tan(cam.fov * PI / 360), fitH = wide ? innerHeight : tall, dm = Math.max(1.02 / v / (fitH * .76 / innerHeight), 1.6 / (v * cam.aspect) / (wide ? .62 : 1)) + .8;
  const d0 = view.base * view.zoom * (view.top ? .9 : 1), d = m ? dm : d0 + (Math.max(fx.w / (v * cam.aspect), 1.25 / v) - d0) * k, c = Math.cos(el), s = Math.sin(el);
  const sx = shake * (Math.random() - .5), sy = shake * (Math.random() - .5); shake *= Math.exp(-dt * 7);
  const tx = m ? 0 : fx.x * k, ty = m ? .72 : .1 + k * .4, tz = m ? 0 : fx.z * k;
  cam.position.set(tx + Math.sin(az) * c * d + sx, Math.max(.4, ty + s * d + sy), tz + Math.cos(az) * c * d); cam.up.set(0, 1, 0); cam.lookAt(tx + sx * .5, ty, tz);
  if (place && place.cut) { place.cut.value = m ? d * .55 : (d - 7 * c - 1.2) * (1 - k) + d * .5 * k; if (place.flames) for (const f of place.flames) if (f.isSprite) f.visible = f.position.x * Math.sin(view.az) * c + f.position.y * s + f.position.z * Math.cos(view.az) * c < 7 * c + 1.2; }
  const w = innerWidth, h = innerHeight; if (m) wide ? cam.setViewOffset(w, h, $('sheet').offsetWidth / 2, 0, w, h) : cam.setViewOffset(w, h, 0, (h - tall) / 2 - tall * .07, w, h); else cam.setViewOffset(w, h, 0, cam.aspect < .8 ? -h * .012 : h * .03, w, h);
}
let spin = 0, turn = 0;
// the line-up shown behind the menu
const hero = new THREE.Group(); scene.add(hero);
function lineup() {
  hero.children.forEach(Rig.free); hero.clear(); const L = cam.aspect < .9 ? [[6, 0, -.42, -.35], [5, 0, .55, -.35], [3, 0, -1.25, .1], [2, 0, 1.4, -.05], [1, 0, -.66, .66], [3, 1, .3, .55], [1, 1, 1.02, .88]] : [[6, 0, -.45, -.3], [5, 0, .5, -.3], [3, 0, -1.35, -.05], [3, 1, 1.4, -.05], [2, 0, 2.35, -.1], [4, 0, -2.3, -.1], [1, 0, -.85, .75], [1, 1, .05, .85], [1, 2, .95, .75]];
  for (const [p, v, x, z] of L) { const o = figure(p, v); if (o.badge) o.badge.visible = false; o.ring.position.y = .012; o.position.set(x, 0, z); o.rotation.y = -x * .16; hero.add(o); } shadows();
}
// every few seconds one of the line-up shows off
let flair = 2; function heroLife(dt) { if (still || (flair -= dt) > 0 || !hero.children.length) return; flair = 1.8 + Math.random() * 1.8; const o = hero.children[Math.floor(Math.random() * hero.children.length)], A = Rig.STRIKE[o.rig.atk]; if (!A || o.rig.atk === 'cannon' || Object.keys(o.act).length) return; (async () => { for (const [ms, ps] of A[A.length - 1]) await key(o, ms * 1.35, ps); await tween(260, () => {}); key(o, 420, {}); })(); }
const ptr = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; else moved = 99; pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom = Math.min(1.35, Math.max(.35, view.zoom * pinch / q)); pinch = q; return; } moved += Math.abs(dx) + Math.abs(dy); if (moved > 9 && !$('menu').hidden) { turn -= dx * .008; view.az -= dx * .008; } else if (moved > 9) { camGo++; view.top = false; view.az -= dx * .0065; view.el = Math.min(1.5, Math.max(.12, view.el + dy * .005)); } });
const up = e => { const tap = ptr.delete(e.pointerId) && moved <= 9 && e.type === 'pointerup'; if (tap) pick(e.clientX, e.clientY); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom = Math.min(1.35, Math.max(.35, view.zoom * Math.exp(e.deltaY * .001))); }, { passive: false });

const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitv = new THREE.Vector3();
function pick(x, y) {
  if (!playing || busy || over || !human()) return; ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); let ps = -1; if (ray.ray.intersectPlane(flat, hitv)) { const f = Math.floor(hitv.x + 4), r = Math.floor(4 - hitv.z); if (f >= 0 && f < 8 && r >= 0 && r < 8) ps = r * 16 + f; }
  const can = s => legal.filter(m => m.f === sel && m.to === s), A1 = new THREE.Vector3(), B1 = new THREE.Vector3(), C1 = new THREE.Vector3(); let hs = -1, hd = 1e9; if (lookEl < 1.1) for (const s in P) { const o = P[s]; A1.set(o.position.x, .12, o.position.z); B1.set(o.position.x, o.top * o.scale.x - .1, o.position.z); if (ray.ray.distanceSqToSegment(A1, B1, C1) < .075) { const d = C1.distanceTo(cam.position); if (d < hd) { hd = d; hs = +s; } } }
  let to = sel >= 0 ? (can(ps).length ? ps : can(hs).length ? hs : -1) : -1; if (to >= 0) { const ms = can(to); return ms.length > 1 ? promote(ms) : play(ms[0]); }
  const own = s => s >= 0 && G.b[s] * G.t > 0, go = s => own(s) && legal.some(m => m.f === s), s = go(hs) ? hs : go(ps) ? ps : own(hs) ? hs : own(ps) ? ps : -1; // a tall piece in front never blocks one that can move
  if (sel >= 0 && P[sel]) key(P[sel], 200, {}); if (s < 0 || s === sel) { sel = -1; mark(); return; }
  if (!legal.some(m => m.f === s)) { sel = -1; mark(); Sound.no(); const o = P[s]; tween(300, (k, t) => { o.rotation.y = home(o.p) + Math.sin(t * PI * 4) * .22; }).then(() => { o.rotation.y = home(o.p); }); return say(G.inCheck() ? 'That piece can’t stop the check' : 'That piece can’t move yet'); }
  sel = s; mark(); buzz(8); Sound.pick(); const o = P[s]; key(o, 220, Rig.ready(o)); say(`${nameOf(s, G.b[s])}, ${ROLE[G.b[s] * G.t]} · ${AM[G.b[s] * G.t]}`);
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
  $('sets').innerHTML = SETS.map(s => `<button data-v="${s.id}" aria-pressed="${s.id === cfg.set}"><img alt="" src="icons/${s.id === 'heritage' ? 'king-heritage-a' : 'set-' + s.id}.png"><b>${s.name}</b></button>`).join('');
  $('bds').innerHTML = BOARDS.map(b => `<button data-v="${b.id}" aria-pressed="${b.id === cfg.board}"><span style="border-color:${b.frame};background:repeating-conic-gradient(${b.dark} 0 25%,${b.light} 0 50%) 0 0/20px 20px"></span>${b.name}</button>`).join('');
  for (const [i, v] of [['opp', cfg.level], ['side', cfg.side]]) for (const b of $(i).children) b.setAttribute('aria-pressed', +b.dataset.v === v); $('opp').hidden = $('lvH').hidden = !cfg.level; $('side').hidden = !cfg.level && !cfg.link; $('joinF').hidden = !!cfg.level || !cfg.link; $('start').textContent = !cfg.level && cfg.link ? 'Invite a friend' : 'New game'; $('how').hidden = !!cfg.level; for (const b of $('how').children) b.setAttribute('aria-pressed', !!+b.dataset.v === !!cfg.link); $('lvT').textContent = cfg.level ? LEVELS[cfg.level].about : cfg.link ? 'Send an invite. The game starts when your friend comes in.' : 'Take turns on one screen.'; $('cont').hidden = !cfg.level && cfg.link ? !cfg.room : !S[slot()].length;
}
const pickIn = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); save(); menuUI(); } });
pickIn('sets', v => { cfg.set = v; sync(); lineup(); Sound.start(); Sound.pick(); }); pickIn('bds', v => { cfg.board = v; setBoard(v); Sound.start(); Sound.pick(); }); pickIn('opp', v => { cfg.level = cfg.lv = +v; }); pickIn('side', v => { cfg.side = +v; }); pickIn('how', v => { cfg.link = !!+v; });
$('wB').onclick = () => { paused = true; watchTo(hist.length - 1); }; $('wP').onclick = () => { paused = !paused; if (!paused && !busy && !over) watchNext(); else if (!paused && over) watchTo(0); hud(); }; $('wF').onclick = () => { paused = true; watchTo(busy && tw.size ? hist.length : hist.length, true); }; $('wS').onclick = () => { rate = SPEED[(SPEED.indexOf(rate) + 1) % SPEED.length]; hud(); }; $('wM').onclick = () => $('bM').onclick();
const tab = v => { $('playP').hidden = v === 1; $('watchP').hidden = v !== 1; $('goR').hidden = v === 1; if (v !== 1) cfg.level = v ? 0 : cfg.lv; $('tabP').setAttribute('aria-selected', !v); $('tabF').setAttribute('aria-selected', v === 2); $('tabW').setAttribute('aria-selected', v === 1); menuUI(); }; $('tabP').onclick = () => tab(0); $('tabF').onclick = () => tab(2); $('tabW').onclick = () => tab(1);
$('watchP').innerHTML = GAMES.map(g => `<button data-g="${g.id}"><b>${g.title}</b><span>${g.w} v ${g.b} · ${g.place}</span><small>${g.about}</small></button>`).join(''); $('watchP').onclick = e => { const b = e.target.closest('button'); if (b) beginWatch(b.dataset.g); };
$('start').onclick = () => !cfg.level && cfg.link ? Net.invite() : begin(); $('cont').onclick = () => !cfg.level && cfg.link ? Net.resume() : begin(S[slot()]); $('bU').onclick = undo; $('bM').onclick = () => { tog(); $('oT').textContent = watch ? 'Watching' : 'Paused'; $('oX').hidden = !!watch || !hist.length || (online() && over); $('oX').textContent = online() ? 'Resign' : 'Start this game again'; $('oX').ask = 0; $('oN').hidden = false; $('oR').textContent = watch ? 'Back to the game' : 'Keep playing'; $('opt').hidden = false; }; $('gear').onclick = () => { tog(); $('oT').textContent = 'Settings'; $('oX').hidden = $('oN').hidden = true; $('oR').textContent = 'Done'; $('opt').hidden = false; }; $('oX').onclick = () => { if (online()) { if (!$('oX').ask) { $('oX').ask = 1; $('oX').textContent = 'Tap again to resign'; return; } $('opt').hidden = true; return Net.resign(); } $('opt').hidden = true; begin(); }; $('oR').onclick = () => { $('opt').hidden = true; }; $('oN').onclick = () => { const w = watch; toMenu(); tab(w ? 1 : cfg.level ? 0 : 2); }; $('eM').onclick = $('oN').onclick; $('eN').onclick = () => watch ? beginWatch(watch.g.id) : online() ? Net.again() : begin(); $('eB').onclick = () => { $('end').hidden = true; };
$('bV').onclick = () => { view.top = !view.top; hud(); view.zoom = 1; fit(); swing(front()); };
const snd = () => { Sound.start(); Sound.set(cfg.sound, cfg.music); save(); hud(); }; $('bS').onclick = () => { cfg.sound = !cfg.sound; snd(); };
const tog = () => { for (const [i, k] of [['tS', 'sound'], ['tM', 'music'], ['tV', 'buzz'], ['tG', 'geez'], ['tF', 'flip'], ['tC', 'cine'], ['tB', 'marks']]) $(i).setAttribute('aria-pressed', !!cfg[k]); $('tF').hidden = !!cfg.level || cfg.link; };
for (const [i, k] of [['tS', 'sound'], ['tM', 'music'], ['tV', 'buzz'], ['tG', 'geez'], ['tF', 'flip'], ['tC', 'cine'], ['tB', 'marks']]) $(i).onclick = () => { cfg[k] = !cfg[k]; if (k === 'geez') { paintTop(); } if (k === 'flip' && cfg.flip) swing(front()); tog(); snd(); };

// ---------- a friend online: both phones enter one room, and every move goes across by itself
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', i64 = s => (s >> 4) * 8 + (s & 7), s88 = i => (i >> 3) * 16 + (i & 7);
const pack = ms => ms.map(m => B64[i64(m.f)] + B64[i64(m.to)] + (m.pr ? '~' + m.pr : '')).join('');
function unpack(str) { const c = new Chess(), out = []; for (const [, a, b, p] of str.matchAll(/([\w-])([\w-])(?:~([2-5]))?/g)) { const f = s88(B64.indexOf(a)), to = s88(B64.indexOf(b)), m = c.moves().find(x => x.f === f && x.to === to && (x.pr || 0) === (+p || 0)); if (!m) return null; c.make(m); out.push([m.f, m.to, m.pr]); } return out; }
const native = self.NegusApp, SITE = 'https://negus-chess.vercel.app/', nice = c => c.slice(0, 3) + ' ' + c.slice(3);
const Net = {
  away: false, x: 0, last: null, timer: 0, run: 0, since: 0, beat: 0, bad: 0, inGame: false,
  async call(op, o) { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000); try { const r = await fetch((native ? SITE : '/') + 'api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, id: cfg.room && cfg.room.id, c: cfg.room && cfg.room.c, ...o }), signal: ctl.signal }); const j = await r.json(); return r.ok ? j : { e: j.e || 'down' }; } catch (e) { return { e: 'net' }; } finally { clearTimeout(t); } },
  newId: () => [...crypto.getRandomValues(new Uint8Array(18))].map(b => B64[b & 63]).join(''),
  link: () => (native ? SITE : location.origin + location.pathname) + '#g=' + cfg.room.c,
  box(title, text, wait, ok) { $('iT').textContent = title; $('iP').textContent = text; $('iC').hidden = !ok; $('iC').textContent = ok ? nice(cfg.room.c) : ''; $('iW').className = wait ? '' : 'off'; $('iW').querySelector('span').textContent = wait || ''; $('iS').hidden = $('iK').hidden = !ok; $('iS').textContent = 'Send the invite'; $('iK').textContent = 'Copy the link'; $('iX').textContent = wait ? 'Cancel' : 'Close'; $('inv').hidden = false; },
  // the host opens a room first, then sends the invite, and waits there until the friend walks in
  async invite() { const run = this.stop(); Sound.start(); cfg.room = null; this.inGame = false; this.box('Invite your friend', 'Opening the room…', 'One moment', false); const id = this.newId(), v = await this.call('create', { id, side: cfg.side }); if (run !== this.run) return; if (v.e) return this.box('No connection', 'The room could not be opened. Check your internet and try again.', '', false); this.keep(v, id); this.box('Invite your friend', 'Send this. When your friend opens it, you both enter the game.', 'Waiting for your friend', true); this.go(); },
  async join(c) { const run = this.stop(); Sound.start(); cfg.level = 0; cfg.link = true; c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('opt').hidden = $('end').hidden = true; if (cfg.room && cfg.room.c === c) return this.resume();
    if (c.length !== 6) return this.box('Check the code', 'A code has six letters and numbers.', '', false); this.inGame = false; this.box('Joining your friend', 'Room ' + nice(c), 'Coming in', false); const id = this.newId(), v = await this.call('join', { id, c }); if (run !== this.run) return;
    if (v.e) return this.box(v.e === 'net' || v.e === 'down' ? 'No connection' : v.e === 'full' ? 'This room is full' : 'This invite has ended', v.e === 'net' || v.e === 'down' ? 'Check your internet and open the invite again.' : 'Ask your friend to send you a new one.', '', false); S.l = []; this.keep(v, id); this.enter(v); this.go(); },
  resume() { this.stop(); const q = cfg.room; if (q.ready) { this.enter({ n: q.n, me: cfg.me, m: null, x: 0 }); this.go(); } else { this.inGame = false; this.box('Invite your friend', 'Send this. When your friend opens it, you both enter the game.', 'Waiting for your friend', true); this.go(); } },
  keep(v, id) { cfg.me = v.me; cfg.room = { id: id || cfg.room.id, c: v.c, host: v.host, n: v.n, sa: v.sa, ready: v.ready, t: Date.now() }; save(); },
  enter(v) { this.inGame = true; this.x = 0; this.last = v.m === null ? null : v; $('inv').hidden = true; view.top = false; if (v.m !== null && !S.l.length && v.m) { const ms = unpack(v.m); if (ms) S.l = ms; } begin(S.l); if (!hist.length) say(human() ? 'Your friend is here. Your move' : 'You are in. Your friend starts'); buzz(30); },
  stop() { clearTimeout(this.timer); this.timer = 0; return ++this.run; },
  leave() { this.stop(); if (this.inGame && over && online()) { cfg.room = null; S.l = []; } this.inGame = false; this.x = 0; this.away = false; },
  go() { this.since = performance.now(); this.tick(this.run); },
  // ask often while something is expected, seldom while it is my turn, and never from the background
  gap() { const idle = performance.now() - this.since; return this.bad ? Math.min(8000, 1000 * 2 ** this.bad) : over ? 2500 : this.inGame && human() ? 3500 : idle < 6e4 ? 900 : idle < 3e5 ? 1800 : 4000; },
  async tick(run) { if (run !== this.run || !cfg.room) return; if (!document.hidden) { const now = performance.now(), hb = now - this.beat > 5000 ? 1 : 0; if (hb) this.beat = now; const v = await this.call('get', { hb }); if (run !== this.run) return; await this.got(v, run); if (run !== this.run) return; } clearTimeout(this.timer); this.timer = setTimeout(() => this.tick(run), this.gap()); },
  poke() { if (this.timer && cfg.room) { clearTimeout(this.timer); this.beat = 0; this.tick(this.run); } },
  async got(v, run) {
    if (v.e === 'net' || v.e === 'down') { this.bad = Math.min(4, this.bad + 1); if (this.bad > 1) this.inGame ? over || say('No connection. Trying again') : $('iW').querySelector('span').textContent = 'No connection. Trying again'; return; }
    if (this.bad > 1) this.inGame ? over || status() : $('iW').querySelector('span').textContent = 'Waiting for your friend'; this.bad = 0;
    if (v.e === 'gone' || (v.e === 'full' && this.inGame)) { const q = cfg.room, h = await this.call('heal', { host: q.host, sa: q.sa, n: q.n, m: this.inGame ? pack(hist) : '' }); if (run !== this.run || (h.e && h.e !== 'full')) return; v = h; if (this.inGame) v.ready = true; }
    if (v.e) { if (v.e === 'full') { this.stop(); cfg.room = null; save(); if (this.inGame) toMenu(), tab(2); this.box('This room has ended', 'Invite your friend again to start a new game.', '', false); } return; }
    if (!this.inGame) { if (!v.ready) return; this.keep(v); Sound.holy(); return this.enter(v); }
    const away = !v.on; if (away !== this.away) { this.away = away; hud(); }
    if (v.n > cfg.room.n) { S.l = []; this.keep(v); this.x = 0; this.last = v; begin([]); say(human() ? 'New game. Your move' : 'New game. Your friend starts'); return; }
    this.last = v; this.catchUp();
  },
  // bring the board to what the room says: play the friend's move, or send mine again if it never arrived
  catchUp() {
    const v = this.last; if (!v || busy || over || !this.inGame || v.n !== cfg.room.n) return; const mine = pack(hist);
    if (v.m.length > mine.length && v.m.startsWith(mine)) { const ms = unpack(v.m); if (!ms) return; this.since = performance.now(); if (ms.length - hist.length > 1) return begin(ms); const [f, to, p] = ms[ms.length - 1]; buzz(20); return void play(G.moves().find(x => x.f === f && x.to === to && x.pr === p)); }
    if (mine.length > v.m.length && mine.startsWith(v.m) && !this.out) return void this.sendMove();
    if (v.x && !this.x) { this.x = v.x; this.over(); }
  },
  async sendMove() { cfg.room.t = Date.now(); save(); const run = this.run, n = cfg.room.n; this.since = performance.now(); this.out = (this.out || 0) + 1; const v = await this.call('move', { n, m: pack(hist) }); this.out--; if (run !== this.run) return; if (!v.e) this.last = v; else if (v.e === 'gone' || v.e === 'full') await this.got(v, run); if (run !== this.run) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.tick(run), v.e ? 600 : this.gap()); },
  async resign() { this.x = cfg.me; const v = await this.call('resign', { n: cfg.room.n }); if (v.e) { this.x = 0; return say('No connection. Try again'); } this.over(); },
  async over() { if (over) return; const g = gen, w = -this.x; over = true; S.l = []; save(); hud(); mark(); say(w === cfg.me ? 'Your friend resigned' : 'You resigned'); await finish(w); if (g !== gen) return; Sound.end(w === cfg.me); await tween(600, () => {}); if (g !== gen) return; $('eT').textContent = w === cfg.me ? 'You win' : 'You lost'; $('eP').textContent = w === cfg.me ? 'Your friend resigned.' : 'You resigned.'; endPic(w, w === cfg.me ? 'won' : 'lost'); $('eL').hidden = true; $('end').hidden = false; },
  async again() { $('eN').disabled = true; const run = this.run, v = await this.call('again', { n: cfg.room.n }); $('eN').disabled = false; if (run !== this.run) return; if (v.e) { $('eP').textContent = v.e === 'net' || v.e === 'down' ? 'No connection. Try again.' : 'Your friend has left. Go to the menu to send a new invite.'; return; } await this.got(v, run); this.poke(); },
};
$('iX').onclick = () => { $('inv').hidden = true; Net.stop(); if (cfg.room && !cfg.room.ready) cfg.room = null; save(); menuUI(); };
$('iK').onclick = async () => { const u = Net.link(); let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { const t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (e2) {} t.remove(); } if (ok) $('iK').textContent = 'Copied. Paste it to your friend'; else prompt('Copy this link', u); };
$('iS').onclick = async () => { const text = `Play Negus Chess with me ♟️ ንጉሥ ቼዝ እንጫወት! Code: ${nice(cfg.room.c)}`; if (native) return native.share(text + '\n' + Net.link()); if (!navigator.share) return $('iK').onclick(); try { await navigator.share({ title: 'Negus Chess', text, url: Net.link() }); } catch (e) { if (e.name !== 'AbortError') $('iK').onclick(); } };
$('joinF').onsubmit = e => { e.preventDefault(); const c = $('joinC').value; $('joinC').value = ''; $('joinC').blur(); Net.join(c); };
function openLink(h) { const m = /^g=([A-Za-z0-9]{4,9})$/.exec(h); if (!m) return false; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (!$('hud').hidden && !(Net.inGame && cfg.room && cfg.room.c === m[1].toUpperCase())) toMenu(); else if (!$('hud').hidden) return true; cfg.link = true; tab(2); Net.join(m[1]); return true; }

// ---------- figures become medallions as the camera climbs, in a wave across the board
const smooth01 = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let lookEl = .8;
function morph(o, el, dt, t) {
  const late = (Math.abs(o.position.x) + Math.abs(o.position.z)) * .012, want = o.hid > .5 && fx.go ? 0 : smooth01(1.0 + late, 1.17 + late, el); o.mo = want; const g = o.medal, c = g.coin; g.visible = want > .01; if (!g.visible) return;
  const pop = want < 1 ? want * (1 + .35 * Math.sin(want * PI)) : 1, s = P[sel] === o, body = o.act.body || [], lean = o.act.chest || [];
  g.rotation.y = view.az + fx.k * fx.az - o.rotation.y; o.lo = (o.lo || 0) + ((s ? .5 : 0) - (o.lo || 0)) * Math.min(1, dt * 10);
  if (o.dead) o.dk = Math.min(1, (o.dk || 0) + dt * 2.2); const dk = o.dk || 0; c.scale.setScalar(Math.max(.001, pop * (1 + (s ? .1 : 0)) * (1 - dk * dk))); c.position.y = o.lo + Math.sin(want * PI) * .5 + dk * .8;
  c.rotation.set((1 - want) * 2.4 + dk * 7 + (lean[0] || 0) * .5, 0, o.go * Math.sin(o.ph) * .2 + dk * 3 + (s ? Math.sin(t * 3) * .06 : 0)); c.position.z = 0; const f = (body[4] || 0) * 2.4; c.position.x = Math.sin(-g.rotation.y) * f; c.position.z = Math.cos(-g.rotation.y) * f;
  const can = human() && !busy && !over && movers.has(o); g.halo.material.opacity = want * (1 - dk) * (s ? 1 : can ? .55 + .2 * Math.sin(t * 2.6) : 0); g.shade.scale.x = g.shade.scale.z = f0(g.shade) * Math.max(.001, want * (1 - dk)); g.shade.position.set(.02 + c.position.x + o.lo * .3, .02, .035 + c.position.z + o.lo * .35);
}
const movers = new Set(), f0 = m => m.s0 || (m.s0 = m.scale.x);

// ---------- frame loop: full speed while something moves, slower when the board is at rest
let sk = 0, t0 = performance.now(), slow = 0, cnt = 0, acc = 0, casters = 0, wasMoving = false;
function draw(dt, t) {
  const sl = dt; dt *= watch ? rate : 1; runTweens(dt); stepShards(dt); stepParts(dt); aim(sl, t); const menu = !$('menu').hidden, set = menu ? hero.children : ply.children, bg = cfg.marks && !menu && fx.k < .25; if (menu) heroLife(dt);
  const lift = smooth01(.7, 1.05, lookEl); const cx = Math.sin(view.az + fx.k * fx.az), cz = Math.cos(view.az + fx.k * fx.az); if (!still || tw.size) for (const o of set) { // figures standing between the camera and a fight duck out of the way
    if (!menu) { const X = o.position.x - fx.x, Z = o.position.z - fx.z, near = X * cx + Z * cz, off = Math.abs(X * cz - Z * cx), hid = fx.go && near > .15 && off < fx.w + .2 && !(fx.who || []).includes(o) ? 1 : 0; o.hid = (o.hid || 0) + (hid - (o.hid || 0)) * Math.min(1, sl * 9); morph(o, menu ? 0 : lookEl, sl, t); o.B.root.scale.setScalar(Math.max(.001, (1 - o.hid) * (1 - o.mo))); o.ring.visible = o.hid < .5 && o.mo < .4 && !o.dead; } Rig.pose(o, still ? 0 : t); if (o.badge) { const q = o.badge; q.material.opacity = bg ? 1 : 0; q.scale.setScalar((.52 + .16 * lift) * (1 - (o.mo || 0)) + .001); } }
  const dim = menu ? 0 : smooth01(1.0, 1.26, lookEl); R.toneMappingExposure = .62 - .24 * dim; // the board and land darken from above, the medallions do not
  if (!still) { for (let i = 0; i < DN; i++) { const y = i * 3 + 1; dp[y] += dt * (B.night ? .35 : .1); dp[y - 1] += Math.sin(t * .4 + i) * dt * .14; if (dp[y] > 5) dp[y] = 0; } dg.attributes.position.needsUpdate = true; if (place && place.flames) place.flames.forEach((f, i) => { const k = 1 + Math.sin(t * 9 + i * 2) * .06 + Math.sin(t * 23 + i) * .05; f.isLight ? f.intensity = .55 * k : f.scale.set(1.7 * k, 2 * k, 1); }); }
  const mv = tw.size > 0 || shards.visible || (!still && pr > 1.3 && ++sk % 4 === 0); if ((mv && (pr > 1.3 || ++sk % 3 === 0)) || (wasMoving && !mv) || shadowDirty) R.shadowMap.needsUpdate = true; wasMoving = mv; shadowDirty = false; R.render(scene, cam);
}
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - t0) / 1000), lively = tw.size || shards.visible || ptr.size || !$('menu').hidden || shake > .004; if (!lively && now - t0 < (pr > 1.3 ? 28 : 40)) return; const raw = now - t0; t0 = now; draw(dt, now / 1000);
  if (lively && raw < 400) { slow += raw; if (++cnt === 50) { if (slow / 50 > 30 && pr > .9) { pr = Math.max(.85, pr * .78); R.setPixelRatio(pr); size(); if (pr < 1.2) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } shadows(); } } slow = cnt = 0; } }
}
addEventListener('resize', size); addEventListener('hashchange', () => { const h = location.hash.slice(1); if (openLink(h)) return; if (GAMES.some(g => g.id === h) && (!watch || watch.g.id !== h)) beginWatch(h); }); document.addEventListener('visibilitychange', () => { t0 = performance.now(); Sound.rest(document.hidden); if (!document.hidden) Net.poke(); });
addEventListener('online', () => Net.poke());
// the phone's back button: close what is open, then pause, then the menu; false means leave the app
self.goBack = () => { if (!$('inv').hidden) { $('iX').onclick(); return true; } for (const i of ['pro', 'opt', 'end']) if (!$(i).hidden) { $(i).hidden = true; return true; } if (!$('hud').hidden) { $('bM').onclick(); return true; } if ($('tabP').getAttribute('aria-selected') !== 'true') { tab(0); return true; } return false; };

async function boot(d) {
  const h = load(d && d.cfg ? d : null); const bar = q => { $('lb').style.width = q * 100 + '%'; };
  let fonts; try { fonts = Promise.race([Promise.all(['700 40px "Noto Serif Ethiopic"', '900 40px "Noto Serif Ethiopic"'].map(f => document.fonts.load(f, 'ሀ፩a1'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}); } catch (e) {}
  // the chosen army first; the others are shaped while the menu is already open
  const jobs = id => Object.keys(SETS.find(s => s.id === id).make).map(k => [id, k]), todo = jobs(cfg.set), first = todo.length; let n = 0; for (const s of SETS) if (s.id !== cfg.set) todo.push(...jobs(s.id));
  await new Promise(open => { const step = () => { bar(++n / first); if (n >= first) open(); }, left = new Set(todo.slice(0, first).map(j => j.join())), mark = j => { if (left.delete(j.join())) step(); };
    const hire = () => { let w, job; const next = () => { while (todo.length && meshes[todo[0].join('')]) mark(todo.shift()); job = todo.shift(); if (job) w.postMessage(job); else w.terminate(); };
      const alone = async () => { if (w) w.terminate(); w = null; if (job && left.has(job.join())) { rawMesh(...job); mark(job); } for (;;) { const i = todo.findIndex(j => left.has(j.join())); if (i < 0) return; const j = todo.splice(i, 1)[0]; rawMesh(...j); mark(j); await tick(); } };
      try { w = new Worker('clay.js'); w.onmessage = e => { const d = e.data; meshes[d.id + d.k] = meshes[d.id + d.k] || d.m; mark(job); next(); }; w.onerror = e => { e.preventDefault && e.preventDefault(); alone(); }; next(); } catch (e) { alone(); } };
    // this page lends a hand too, one figure at a time, so the bar keeps moving
    (async () => { for (;;) { await tick(); let i = todo.length - 1; while (i >= 0 && !left.has(todo[i].join())) i--; if (i < 0) return; const j = todo.splice(i, 1)[0]; rawMesh(...j); mark(j); } })();
    for (let i = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); i > 0; i--) hire(); });
  await fonts; size(); setBoard(cfg.board); Sound.set(cfg.sound, cfg.music); bar(1); await tick(); reset(S[slot()]); tab(cfg.level ? 0 : 2); hud(); $('menu').hidden = false; lineup(); view.az = 0; view.el = .2; const hs = location.hash.slice(1); if (openLink(hs)) ; else if (GAMES.some(g => g.id === hs)) beginWatch(hs); else if (h && h.playing && S[slot()].length) begin(S[slot()]); else if (cfg.room && Date.now() - (cfg.room.t || 0) < 36e5) { cfg.link = true; tab(2); Net.resume(); }
  t0 = performance.now(); requestAnimationFrame(loop); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 550);
}
self.__cam = cam; self.__t = { R, scene, travel, key, fight, get P() { return P; }, lineup, fx, G, step: dt => { runTweens(dt); stepShards(dt); stepParts(dt); aim(dt, 0); cam.updateMatrixWorld(); }, cfg, view, draw, play, setBoard, sync, get busy() { return busy; }, get over() { return over; }, get tw() { return tw; } }; // handles used for testing
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => state());
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
}
