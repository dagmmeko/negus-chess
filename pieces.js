// The three piece sets. Every maker returns a Sculpt; +z is the way the piece faces. y = .1 is the top of its stand.
(function () {
  const PI = Math.PI, T = THREE;
  const box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), sph = (r, a = 18, b = 12) => new T.SphereGeometry(r, a, b), tor = (r, t, a = 8, b = 28) => new T.TorusGeometry(r, t, a, b), cone = (r, h, n = 16) => new T.ConeGeometry(r, h, n);
  const lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
  const smooth = (pts, n) => new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(n).map(p => [Math.max(0, p.x), p.y]);
  const tube = (pts, r, n = 20) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 8);
  // tibeb: the woven border pattern, as a colour rule on a round surface
  const zig = (u, v, n) => { const a = Math.abs((u * n) % 1 - .5) * 2; return Math.abs(v - a); };
  const stand = (s, r = .36, band) => { s.on('base').add(lathe([[0, 0], [r - .02, 0], [r - .012, .012], [r - .012, .05], [r - .02, .062], [r - .03, .062], [r - .036, .07], [r - .05, .1], [0, .1]], 44), 'base').add(tor(r - .016, .0085, 6, 44), 'gold', [0, .058, 0], [PI / 2, 0, 0]).add(tor(r - .011, .006, 6, 44), 'gold', [0, .012, 0], [PI / 2, 0, 0]); if (band) s.add(cyl(r - .004, r - .004, .03, 44), band, [0, .035, 0]); return s.on('body'); };
  const eyes = (s, x, y, z, r = .014, t = 'dark') => s.add(sph(r, 8, 6), t, [x, y, z]).add(sph(r, 8, 6), t, [-x, y, z]);

  // Processional cross of the Lalibela kind: a pierced diamond lattice with flared arms.
  function cross(s, y, h, t = 'gold', t2 = t, z = 0, x = 0, d = .035) {
    const q = h * .27, a = h * .045;
    for (const k of [1, .55]) for (let i = 0; i < 4; i++) { const an = i * PI / 2, e = q * k / 2; s.add(box(q * k * Math.SQRT2 * 1.02, a, d), k === 1 ? t : t2, [x + Math.cos(an + PI / 4) * e * Math.SQRT2 * .72, y + Math.sin(an + PI / 4) * e * Math.SQRT2 * .72, z], [0, 0, an + PI / 4 + PI / 2], [k === 1 ? .74 : .74, 1, 1]); }
    for (let i = 0; i < 4; i++) { const an = i * PI / 2, c = Math.cos(an), n = Math.sin(an); const P = (r, o = 0) => [x + c * r - n * o, y + n * r + c * o, z];
      s.add(box(q * .75, a * 1.3, d), t, P(q * 1.2), [0, 0, an]).add(box(a, q * .85, d), t, P(q * 1.5), [0, 0, an]).add(sph(a * 1.15, 10, 8), t, P(q * 1.76)).add(sph(a * .8, 8, 6), t, P(q * 1.5, q * .5)).add(sph(a * .8, 8, 6), t, P(q * 1.5, -q * .5));
      s.add(sph(a * .9, 8, 6), t, P(0).map((v, j) => j === 0 ? v + Math.cos(an + PI / 4) * q * .82 : j === 1 ? v + Math.sin(an + PI / 4) * q * .82 : v)); }
    return s.add(box(a * 1.5, a * 1.5, d * 1.3), 'red', [x, y, z], [0, 0, PI / 4]);
  }
  function crown(s, y, r, z = 0, tall = 1, x = 0) {
    s.add(lathe([[r, 0], [r * 1.12, .03], [r * 1.02, .05], [r * 1.05, .085 * tall], [r * .82, .1 * tall], [r * .85, .14 * tall], [r * .5, .19 * tall], [0, .215 * tall]], 24), (a, b) => b > .1 * tall && b < .15 * tall ? 'red' : 'gold', [x, y, z]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; s.add(cone(r * .17, .07 * tall, 6), 'gold', [x + Math.cos(a) * r * 1.03, y + .105 * tall, z + Math.sin(a) * r * 1.03]).add(sph(r * .1, 6, 5), i & 1 ? 'red' : 'acc', [x + Math.cos(a) * r * 1.12, y + .04, z + Math.sin(a) * r * 1.12]); }
    const cy = y + .215 * tall; return s.add(box(.014, .085, .014), 'gold', [x, cy + .035, z]).add(box(.06, .014, .014), 'gold', [x, cy + .045, z]);
  }
  // ---- joints. A figure's skeleton: heights and elbows differ from piece to piece
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const human = (s, atk, { hip = .43, waist = .49, neck = .76, sh = .665, sx = .125, er = [.2, .54, .02], el = [.19, .54, .03], leg = .055, knee = .23 } = {}) => { s.rig = { kind: 'human', atk, bones: [['root', null, 0, 0, 0], ['base', 'root', 0, 0, 0], ['body', 'root', 0, hip, 0], ['chest', 'body', 0, waist, 0], ['head', 'chest', 0, neck, 0], ['armR', 'chest', -sx, sh, 0], ['foreR', 'armR', -er[0], er[1], er[2]], ['armL', 'chest', sx, sh, 0], ['foreL', 'armL', el[0], el[1], el[2]], ['legL', 'body', leg, hip, 0], ['shinL', 'legL', leg, knee, 0], ['legR', 'body', -leg, hip, 0], ['shinR', 'legR', -leg, knee, 0], ['cape', 'chest', 0, neck - .06, -.04]] }; return s; };
  // cloth below the belt follows the legs; a cape swings from the neck
  const skirt = (top, bot, a = .8) => (x, y) => { const t = Math.min(1, Math.max(0, (top - y) / (top - bot))) * a, q = sm(-.09, .09, x), c = sm(top, top + .06, y); return [['body', (1 - t) * (1 - c)], ['chest', c], ['legL', t * q], ['legR', t * (1 - q)]]; };
  const capeW = (top, bot, a = .95) => (x, y) => { const t = sm(0, 1, (top - y) / (top - bot)) * a; return [['chest', 1 - t], ['cape', t]]; };

  // ---- cloth and costume helpers
  const T2 = PI * 2;
  // a turned shape with folds; phi 0 is the front, open = half-width of the front opening
  function drape(pts, { n = 54, open = 0, amp = 0, k = 9, seg = 15, from = 0, to = 0 } = {}) {
    const st = open ? open : -PI, ln = open ? T2 - open * 2 : T2, g = new T.LatheGeometry(smooth(pts, seg).map(p => new T.Vector2(...p)), n, from || to ? from : st, from || to ? to - from : ln);
    if (amp) { const p = g.attributes.position, hi = pts[pts.length - 1][1], lo = pts[0][1]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), w = Math.min(1, Math.max(0, 1.15 - (y - lo) / (hi - lo) * 1.15)), a = Math.atan2(x, z), f = 1 + amp * w * (Math.sin(a * k) + .5 * Math.sin(a * (k * 2 + 1) + 1)); p.setX(i, x * f); p.setZ(i, z * f); } g.computeVertexNormals(); if (!open && !from && !to) { const N = g.attributes.normal, m = pts.length ? seg + 1 : 0; for (let j = 0; j < m; j++) { const a = j, b = n * m + j, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } } }
    return g;
  }
  const uvs = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };
  // woven tibeb band around a skirt, sleeve or hem
  const band = (s, y, h, r0, r1, n, o = {}) => s.add(uvs(drape([[r0 + .004, 0], [(r0 + r1) / 2 + .005, h / 2], [r1 + .004, h]], { seg: 3, n: 54, ...o }), n, 1), 'red~tibeb', [0, y, 0]);
  // open cape with gold ribbon down both front edges
  function cape(s, y, pts, tag, { open = .55, trim = .13, amp = .045, k = 8, z = 0, hem = 1 } = {}) {
    s.add(drape(pts, { open, amp, k }), tag, [0, y, z]); const out = pts.map(p => [p[0] + .006, p[1]]), H = pts[pts.length - 1][1];
    for (const d of [-1, 1]) s.add(uvs(drape(out, { from: d > 0 ? open : -open - trim * 1.2, to: d > 0 ? open + trim * 1.2 : -open, n: 5, amp: amp, k }), 1, H * 15), 'velvet~trim', [0, y, z]);
    if (hem) { const g = drape([[out[0][0] + .002, out[0][1]], [out[0][0] * .985, out[0][1] + .022], [out[0][0] * .97, out[0][1] + .044]], { open, seg: 2, n: 54, amp, k }), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getY(i), a.getX(i) * 40); s.add(g, 'velvet~trim', [0, y, z]); }
    return s;
  }
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, lock = new T.ConeGeometry(1, 1, 3, 2, true), hair = t => (x, y) => y < -.2 ? t + 'D' : y > .1 ? t + 'L' : t;
  // lion-mane headdress: layered locks standing up and back from a headband
  function mane(s, y, z, k, len = .13, t = 'mane') {
    s.ball(t + '~fur', [0, y + .085 * k, z - .035 * k], [.142 * k, .125 * k, .125 * k], { k: .01, fur: [.014, 62] });
    for (let l = 0; l < 5; l++) { const n = 40 - l * 7; for (let i = 0; i < n; i++) { const a = i / n * T2 + l * .3 + rn() * .12, e = .1 + l * .33 + rn() * .2, fr = Math.max(0, Math.cos(a)), q = len * (1 - fr * .3) * (.8 + rn() * .45); s.dir(lock, hair(t), [Math.sin(a) * .088 * k * Math.cos(e * .6), y + (.03 + l * .022) * k, z - .008 + Math.cos(a) * .088 * k * Math.cos(e * .6)], [Math.sin(a) * Math.cos(e), Math.sin(e) + .22, Math.cos(a) * Math.cos(e) - .16], q * 1.12, .027 * k); } }
    return s.add(uvs(tor(.092 * k, .013 * k, 6, 30), 1, 1), 'red', [0, y + .042 * k, z], [PI / 2 - .1, 0, 0]).add(tor(.0935 * k, .006 * k, 5, 30), 'gold', [0, y + .042 * k, z], [PI / 2 - .1, 0, 0]).add(tor(.0915 * k, .005 * k, 5, 30), 'gold', [0, y + .026 * k, z], [PI / 2 - .1, 0, 0]);
  }
  // fur over the shoulders
  function pelt(s, y, z, r, len = .13, t = 'mane') {
    s.cone(t + 'D~fur', [r * .45, y, z], [-r * .45, y, z], r * .62, r * .62, { k: .03, fur: [.008, 60] });
    for (let l = 0; l < 4; l++) { const n = 26 + l * 5, q = r * (.62 + l * .16); for (let i = 0; i < n; i++) { const a = i / n * T2 + l * .13 + rn() * .1; s.dir(lock, hair(t), [Math.sin(a) * q * 1.2, y + .045 - l * .026, z + Math.cos(a) * q * .85], [Math.sin(a) * .75, -.8 - rn() * .35, Math.cos(a) * .75], len * (.8 + rn() * .5), .029); } }
    return s;
  }
  // a modelled head; k scales it, beard: 0 none, 1 short, 2 full
  function face(s, y, z, k, { beard = 0, bt = 'hair', hairy = 1, tilt = 0, woman = 0 } = {}) {
    s.on('head'); const h = new Sculpt(.0105); h.free = true; h.cone('skin', [0, -.17, -.02], [0, -.06, -.005], .044, .04, { k: .02 }).ball('skin', [0, .022, -.012], [.079, .09, .09], { k: .02 }).cone('skin', [0, -.04, .02], [0, -.066, .036], .054, woman ? .03 : .037, { k: .04 }).ball('skin', [.036, -.018, .05], [.028, .03, .024], { m: 1, k: .03 });
    h.ball('skin', [.032, .01, .092], [.02, .013, .016], { m: 1, k: .014, sub: 1 }).cone('skin', [.012, .031, .08], [.05, .03, .063], .01, .008, { m: 1, k: .014 }).cone('skin', [0, .02, .08], [0, -.016, .1], .0085, .0125, { k: .012 }).ball('skin', [.011, -.02, .09], .0095, { m: 1, k: .008 });
    h.ball('lip', [0, -.0425, .083], [.022, .0055, .011], { k: .006 }).ball('lip', [0, -.052, .081], [.018, .0065, .01], { k: .006 }).ball('skin', [.08, .002, -.004], [.011, .024, .017], { m: 1, k: .01 });
    if (beard) { const L = beard > 1 ? .055 : .012; h.cone(bt, [.056, -.02, .03], [.03, -.066, .058], .02, .025, { m: 1, k: .012, fur: [.003, 170] }).cone(bt, [0, -.072, .064], [0, -.085 - L, .058], .031, .017, { k: .02, fur: [.004, 150] }).cone(bt, [.004, -.033, .097], [.034, -.044, .082], .007, .0055, { m: 1, k: .006 }); }
    if (hairy) h.ball('hair', [0, .036, -.03], [.086, .085, .088], { k: .005, fur: [.004, 150] });
    for (const x of [-1, 1]) h.add(sph(.0125, 12, 9), 'eye', [x * .032, .0085, .0695], [0, 0, 0], [1.15, .72, 1]).add(sph(.0075, 10, 8), 'dark', [x * .0322, .0092, .0762]).add(sph(.002, 5, 4), 'eye', [x * .0325 + .003, .012, .0825]).add(sph(1, 10, 6), 'hair', [x * .033, .0365, .0835], [0, x * .35, x * -.12], [.018, .0035, .004]);
    return s.kid(h, [0, y, z], [tilt, 0, 0], k);
  }
  const arm = (s, x, sh, el, ha, t, r = .042) => s.on(x < 0 ? 'armR' : 'armL').cone(t, [x * sh[0], sh[1], sh[2]], [x * el[0], el[1], el[2]], r, r * .86, { k: .025 }).on(x < 0 ? 'foreR' : 'foreL').cone(t, [x * el[0], el[1], el[2]], [x * ha[0], ha[1], ha[2]], r * .86, r * .74, { k: .02 }).cone('gold', [x * (ha[0] * .93 + el[0] * .07), ha[1] * .93 + el[1] * .07, ha[2] * .93 + el[2] * .07], [x * ha[0], ha[1], ha[2]], r * .8, r * .8, { k: .003 }).ball('skin', [x * ha[0] + (ha[0] - el[0]) * x * .16, ha[1] + (ha[1] - el[1]) * .16, ha[2] + (ha[2] - el[2]) * .16], r * .68, { k: .006 });
  // round hide shield with embossed metalwork
  function shield(s, p, r, ry, rx = 0) {
    const pts = smooth([[0, .5], [.13, .48], [.2, .34], [.24, .27], [.55, .2], [.85, .02], [1, -.1]], 13), g = lathe(pts.map(a => [a[0] * r, a[1] * r * .42]).reverse(), 34), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, Math.hypot(q.getX(i), q.getZ(i)) / r, u.getX(i));
    const m = new T.Matrix4().makeRotationX(PI / 2); g.applyMatrix4(m); return s.add(g, 'hide~shield', p, [rx, ry, 0]).add(sph(r * .1, 12, 8), 'gold', [p[0] + Math.sin(ry) * r * .2, p[1] - Math.sin(rx) * r * .2, p[2] + Math.cos(ry) * r * .2]);
  }
  const spear = (s, x, z, y0, h, rx = 0, rz = 0) => { const g = new Sculpt(); g.add(cyl(.0085, .0095, h, 8), 'wood', [0, h / 2, 0]).add(cone(.026, .15, 4), 'blade', [0, h + .06, 0], [0, 0, 0], [1, 1, .35]).add(cyl(.014, .011, .04, 8), 'gold', [0, h - .01, 0]).add(cone(.024, .06, 8), 'red~yarn', [0, h - .05, 0], [PI, 0, 0]); return s.kid(g, [x, y0, z], [rx, 0, rz]); };
  // shotel: the deeply curved sword
  function shotel(s, p, rot, k = 1) {
    const n = 26, pos = [], idx = [], g = new Sculpt(); for (let i = 0; i <= n; i++) { const t = i / n, a = -.35 + t * 2.0, R = .23, x = R * (Math.cos(-.35) - Math.cos(a)) * -1 * (1), y = R * (Math.sin(a) + Math.sin(.35)) * 1.15, w = .02 * (1 - t * t * .92) + .001, nx = Math.cos(a), ny = Math.sin(a) * 1.0; pos.push(x - nx * w, y - ny * w, 0, x, y, .0055 * (1 - t * .7), x + nx * w, y + ny * w, 0, x, y, -.0055 * (1 - t * .7)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); }
    let b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setIndex(idx); b = b.toNonIndexed(); b.computeVertexNormals();
    g.add(b, 'blade').add(cyl(.0125, .0125, .085, 10), 'horn', [0, -.045, 0]).add(box(.062, .012, .02), 'gold', [0, 0, 0]).add(sph(.017, 10, 8), 'gold', [0, -.092, 0]); return s.kid(g, p, rot, k);
  }
  // rolled turban: stacked wraps, each a little off level
  function turban(s, y, z, r, rows, h, t = 'cloth~cotton', wide = 1) {
    for (let i = 0; i < rows; i++) { const q = i / Math.max(1, rows - 1); s.add(tor(r * (1 + (wide - 1) * Math.sin(q * PI * .8 + .4)), h, 9, 34), t, [0, y + i * h * 1.05, z], [PI / 2 + (i & 1 ? .13 : -.1), 0, (i & 1 ? .1 : -.08)]); }
    return s.add(sph(r * 1.02, 22, 12), t, [0, y + (rows - 1.4) * h, z], [0, 0, 0], [1, .62, 1]);
  }
  // tiered imperial crown over a white head cloth
  function imperial(s, y, z, r, tiers = 3) {
    s.add(tor(r * .98, r * .13, 8, 30), 'cloth', [0, y - .004, z], [PI / 2, 0, 0]); let q = y + .004; for (let i = 0; i < tiers; i++) { const R = r * (1.13 - i * .035), h = r * .47; s.add(drape([[R, 0], [R * 1.035, h * .5], [R, h]], { seg: 6, n: 60 }), 'gold~crown', [0, q, z]); for (const e of [0, h]) s.add(tor(R * 1.02, r * .055, 6, 40), 'gold', [0, q + e, z], [PI / 2, 0, 0]); for (let j = 0; j < 22; j++) { const a = j / 22 * T2; s.add(sph(r * .055, 6, 5), j % 2 ? 'gold' : 'pearl', [Math.sin(a) * R * 1.08, q + h, z + Math.cos(a) * R * 1.08]); } q += h * 1.04; }
    s.add(sph(r * 1.0, 26, 10), 'red', [0, q, z], [0, 0, 0], [1, .5, 1]); for (let j = 0; j < 4; j++) s.add(tor(r * 1.0, r * .05, 6, 26), 'gold', [0, q, z], [0, j * PI / 4, 0], [1, .54, 1]);
    q += r * .52; s.add(sph(r * .2, 12, 8), 'gold', [0, q + r * .1, z]); for (const [x, h] of [[0, .7], [-.42, .36], [.42, .36]]) { const c = q + r * (h - .1) - (x ? r * .22 : 0); s.add(box(r * .07, r * .42, r * .06), 'gold', [x * r, c, z]).add(box(r * .3, r * .07, r * .06), 'gold', [x * r, c + r * .05, z]); } return s;
  }
  const tassel = (s, x, y, z, k = 1, t = 'red~yarn') => s.add(sph(.013 * k, 8, 6), 'gold', [x, y, z]).add(cone(.017 * k, .06 * k, 8), t, [x, y - .034 * k, z]);
  const legs = (s, t = 'cloth~cotton', x = .052) => s.on('leg*').cone(t, [x, .44, 0], [x * 1.06, .29, .004], .056, .044, { m: 1, k: .02 }).on('shin*').cone(t, [x * 1.06, .29, .004], [x * 1.1, .2, .005], .044, .034, { m: 1, k: .02 }).cone('skin', [x * 1.1, .2, .005], [x * 1.12, .125, 0], .024, .019, { m: 1, k: .006 }).cone('skin', [x * 1.12, .117, -.008], [x * 1.25, .112, .055], .021, .016, { m: 1, k: .012 });
  const torso = (s, t, y0 = .42, y1 = .66, r = .088) => s.on('chest').cone(t, [0, y1, 0], [0, y0, 0], r, r * 1.05, { k: .02 }).cone(t, [.03, y1 + .025, -.004], [.095, y1 + .005, -.004], .047, .044, { m: 1, k: .035 });

  // ---------- 1. Adwa: emperors, clergy and highland fighters
  const adwa = {
    // three fighters stand in the pawn row
    p() { // shotel fighter in lion mane and studded lemd
      const s = stand(new Sculpt(.0215), .27); human(s, 'slash'); legs(s); torso(s, 'cloth~cotton');
      s.on('body', skirt(.5, .29)); s.add(drape([[.165, 0], [.145, .1], [.108, .21], [.1, .3]], { amp: .06, k: 9 }), 'cloth~cotton', [0, .29, 0]); band(s, .288, .045, .17, .163, 16, { amp: .06, k: 9 });
      s.add(drape([[.168, 0], [.15, .09], [.116, .2], [.108, .29], [.095, .36]], { from: -.62, to: .62, n: 16, amp: .02, k: 9 }), 'velvet~stud', [0, .315, .012]);
      s.add(tor(.112, .014, 8, 30), 'red', [0, .5, .004], [PI / 2, 0, 0]);
      arm(s, -1, [.125, .665, 0], [.2, .54, .02], [.155, .5, .13], 'cloth~cotton', .038); arm(s, 1, [.125, .665, 0], [.19, .54, .03], [.15, .52, .12], 'cloth~cotton', .038);
      s.on('chest'); pelt(s, .705, -.004, .12, .12); face(s, .835, .012, .82, { beard: 1 }); mane(s, .835, .008, .86, .13); s.on('foreR'); shotel(s, [-.165, .5, .165], [.2, .75, -.12], 1.05); s.on('foreL'); return shield(s, [.17, .5, .185], .135, .42);
    },
    p1() { // spearman in dark fur with full hair
      const s = stand(new Sculpt(.0215), .27); human(s, 'thrust', { er: [.21, .55, .02] }); legs(s); torso(s, 'cloth~cotton');
      s.on('body', skirt(.48, .27)); s.add(drape([[.172, 0], [.15, .11], [.112, .22], [.1, .31]], { amp: .07, k: 8 }), 'cloth~cotton', [0, .275, 0]); band(s, .273, .045, .178, .17, 16, { amp: .07, k: 8 });
      s.on('chest').cone('red', [-.1, .69, .055], [.085, .47, .098], .03, .03, { k: .006 }).cone('sash', [-.1, .69, -.055], [.085, .47, -.098], .03, .03, { k: .006 }).add(tor(.112, .013, 8, 30), 'gold', [0, .485, .004], [PI / 2, 0, 0]);
      arm(s, -1, [.125, .665, 0], [.21, .55, .02], [.185, .6, .12], 'cloth~cotton', .038); arm(s, 1, [.125, .665, 0], [.19, .54, .03], [.15, .52, .12], 'cloth~cotton', .038);
      s.on('chest'); pelt(s, .705, -.004, .118, .105, 'pelt'); face(s, .835, .012, .82, { hairy: 0 }); s.ball('hair~fur', [0, .902, -.034], [.112, .1, .1], { k: .004, fur: [.007, 100] }).add(tor(.081, .007, 6, 28), 'gold', [0, .884, .006], [PI / 2 - .1, 0, 0]);
      s.on('chest').add(tor(.05, .007, 6, 20), 'gold', [0, .738, .035], [PI / 2 - .6, 0, 0]); s.on('foreR'); spear(s, -.192, .15, .09, 1.05); s.on('foreL'); return shield(s, [.17, .49, .185], .14, .42);
    },
    p2() { // swordsman in turban and long gold-edged coat
      const s = stand(new Sculpt(.0215), .27); human(s, 'spin', { er: [.205, .56, .02] }); legs(s, 'cloth~cotton', .05); torso(s, 'coat');
      s.on('body', skirt(.48, .2)); s.add(drape([[.185, 0], [.16, .15], [.115, .3], [.103, .4]], { amp: .05, k: 8, open: .26 }), 'coat', [0, .2, 0]); for (const d of [-1, 1]) s.add(uvs(drape([[.192, 0], [.166, .15], [.121, .3], [.109, .4]], { from: d > 0 ? .24 : -.4, to: d > 0 ? .4 : -.24, n: 4, amp: .05, k: 8 }), 1, 8), 'velvet~trim', [0, .2, 0]);
      s.on('body').cone('cloth~cotton', [.0, .4, .0], [0, .33, 0], .1, .11, { k: .01 }).on('body', skirt(.47, .2)).add(drape([[.12, 0], [.124, .025], [.12, .05]], { seg: 4 }), 'sash', [0, .475, .002]).add(tor(.122, .007, 6, 30), 'gold', [0, .5, .002], [PI / 2, 0, 0]).add(box(.03, .15, .012), 'sash', [.05, .42, .128], [-.15, 0, .1]);
      s.on('chest').cone('cloth~cotton', [-.1, .7, .05], [.09, .54, .09], .032, .028, { k: .006 }).cone('cloth~cotton', [-.1, .7, -.05], [.09, .54, -.09], .032, .028, { k: .006 });
      arm(s, -1, [.125, .665, 0], [.205, .56, .02], [.175, .59, .13], 'coat', .04); arm(s, 1, [.125, .665, 0], [.19, .54, .03], [.15, .52, .12], 'coat', .04);
      s.on('chest').add(tor(.066, .02, 8, 24), 'cloth~cotton', [0, .725, .01], [PI / 2 - .15, 0, 0]); face(s, .825, .012, .82, { beard: 1 }); turban(s, .862, .002, .068, 4, .019); s.on('foreR'); shotel(s, [-.185, .6, .165], [.1, .8, -.3], 1.05); s.on('foreL'); return shield(s, [.17, .49, .185], .135, .42);
    },
    r() { // four-towered castle, after the royal enclosure at Gondar
      const s = stand(new Sculpt(), .385, 'b_r'), B = 'stone~brick';
      s.add(box(.4, .5, .4), B, [0, .33, 0]).add(box(.45, .05, .45), 'stone2~brick', [0, .11, 0]).add(box(.43, .022, .43), 'trimstone', [0, .58, 0]).add(box(.415, .012, .415), 'trimstone', [0, .36, 0]);
      for (let i = 0; i < 4; i++) for (const k of [-.12, -.06, 0, .06, .12]) { const a = i * PI / 2, x = Math.cos(a) * .2 - Math.sin(a) * k, z = Math.sin(a) * .2 + Math.cos(a) * k; s.add(box(.034, .05, .034), B, [x, .615, z]).add(cone(.026, .022, 4), 'trimstone', [x, .65, z], [0, PI / 4, 0]); }
      s.on('top').add(box(.2, .3, .2), B, [.0, .74, 0]).add(box(.225, .018, .225), 'trimstone', [0, .89, 0]); for (const x of [-.09, -.03, .03, .09]) for (const z of [-.09, -.03, .03, .09]) if (Math.abs(x) > .08 || Math.abs(z) > .08) s.add(box(.03, .045, .03), B, [x, .92, z]);
      s.on('body'); for (const x of [-.2, .2]) for (const z of [-.2, .2]) { s.add(cyl(.082, .1, .56, 24), B, [x, .36, z]).add(tor(.086, .01, 6, 24), 'trimstone', [x, .4, z], [PI / 2, 0, 0]).add(tor(.087, .011, 6, 24), 'trimstone', [x, .64, z], [PI / 2, 0, 0]).add(lathe(smooth([[.084, 0], [.088, .04], [.066, .1], [.025, .145], [0, .16]], 14), 24), 'dome', [x, .64, z]).add(sph(.014, 8, 6), 'gold', [x, .81, z]).add(box(.006, .04, .006), 'gold', [x, .835, z]).add(box(.022, .006, .006), 'gold', [x, .84, z]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; s.add(box(.02, .055, .012), 'dark', [x + Math.sin(a) * .084, .53, z + Math.cos(a) * .084], [0, a, 0]); } }
      for (let i = 0; i < 4; i++) { const a = i * PI / 2, g = new Sculpt(); const A = (k, y, w, h, r) => { for (const [q, t, d] of [[1.5, 'trimstone', r + .002], [1, 'dark', r + .007]]) g.add(box(w * q, h, .012), t, [k, y + h / 2, d]).add(cyl(w * q / 2, w * q / 2, .012, 20), t, [k, y + h, d], [PI / 2, 0, 0]); }; A(0, .085, .085, .12, .2); A(-.06, .42, .03, .06, .2); A(.06, .42, .03, .06, .2); A(0, .42, .03, .06, .2); A(0, .72, .045, .07, .1); s.kid(g, [0, 0, 0], [0, a, 0]); }
      s.rig = { kind: 'castle', atk: 'cannon', bones: [['root', null, 0, 0, 0], ['base', 'root', 0, 0, 0], ['body', 'root', 0, .1, 0], ['top', 'body', 0, .6, 0], ['flag', 'top', 0, 1.0, 0]] };
      s.on('flag'); return s.add(cyl(.005, .005, .22, 6), 'wood', [0, 1.0, 0]).add(box(.13, .024, .005), 'green', [.066, 1.09, 0]).add(box(.13, .024, .005), 'yellow', [.066, 1.066, 0]).add(box(.13, .024, .005), 'red', [.066, 1.042, 0]);
    },
    n() { // Oromo horseman, horse dressed in red wool and brass
      const s = stand(new Sculpt(.022), .36, 'b_n'); horse(s, 'horse', 'hmane', 1);
      // wool pom-pom crest along brow and neck
      s.on('neck'); const c = [[0, .955, .285], [0, .975, .225], [0, .95, .165], [0, .9, .12], [0, .84, .09], [0, .775, .062], [0, .71, .035]]; c.forEach((p, i) => { s.on(i < 4 ? 'hhead' : 'neck'); for (const x of [-.03, .03]) s.ball('red~yarn', [x, p[1], p[2]], .043 - Math.abs(i - 2) * .003, { k: .012, fur: [.009, 85] }); }); s.on('hhead').ball('pom2~yarn', [0, .945, .318], .026, { k: .008, fur: [.007, 100] });
      for (let i = 0; i < 6; i++) s.add(sph(.0135, 9, 7), 'gold', [0, .885 - i * .024, .33 + i * .0165]);
      for (const x of [-1, 1]) { tassel(s, x * .062, .8, .335, 1); tassel(s, x * .058, .755, .372, .9, 'pom3~yarn'); }
      // saddle cloth and breast band
      s.on('body'); for (const x of [-1, 1]) { const g = new T.PlaneGeometry(.23, .2, 8, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -Math.pow((q.getY(i) + .02) * 2.6, 2) * .18); g.computeVertexNormals(); s.add(uvs(g, 5, 1), 'red~tibeb', [x * .134, .47, -.045], [-.0, x * PI / 2, 0]); for (let i = 0; i < 6; i++) tassel(s, x * .137, .372, -.145 + i * .04, .85, i & 1 ? 'red~yarn' : 'pom2~yarn'); }
      for (let i = -4; i <= 4; i++) { const a = i * .34, X = Math.sin(a) * .13, Z = .12 + Math.cos(a) * .125, Y = .535 - Math.cos(a) * .045; s.add(sph(.014, 8, 6), 'gold', [X, Y, Z]); if (i % 2 === 0) s.ball('red~yarn', [X, Y - .045, Z + .004], .026, { k: .004, fur: [.006, 100] }); }
      // rider
      s.on('body').cone('cloth~cotton', [.05, .6, -.04], [.145, .5, .05], .052, .042, { m: 1, k: .02 }).cone('cloth~cotton', [.145, .5, .05], [.155, .37, .02], .038, .03, { m: 1, k: .01 }).cone('skin', [.155, .36, .02], [.155, .335, .06], .02, .016, { m: 1, k: .01 }); s.on('chest').cone('cloth~cotton', [0, .6, -.055], [0, .77, -.07], .078, .076, { k: .02 }).cone('cloth~cotton', [.03, .795, -.07], [.09, .78, -.07], .044, .042, { m: 1, k: .03 });
      s.on('chest', capeW(.8, .55)).add(drape([[.2, 0], [.175, .12], [.13, .22], [.055, .285]], { open: .85, amp: .06, k: 7, n: 48 }), 'c_n~brocade', [0, .545, -.075], [.12, 0, 0]); { const g = drape([[.208, 0], [.2, .035]], { open: .85, amp: .06, k: 7, seg: 2, n: 48 }); s.add(uvs(g, 18, 1), 'red~tibeb', [0, .54, -.076], [.12, 0, 0]); }
      for (const [r, t] of [[.052, 'green'], [.037, 'yellow'], [.021, 'red']]) s.add(cyl(r, r, .006 + (.052 - r) * .2, 26), t, [0, .67, -.238], [PI / 2 + .42, 0, 0]);
      arm(s, -1, [.11, .775, -.06], [.19, .69, .0], [.175, .76, .08], 'cloth~cotton', .037); arm(s, 1, [.11, .775, -.06], [.17, .68, .02], [.13, .67, .09], 'cloth~cotton', .037);
      face(s, .925, -.058, .8, { beard: 1 }); mane(s, .925, -.062, .84, .125); s.on('chest').add(tor(.05, .008, 6, 20), 'gold', [0, .825, -.035], [PI / 2 - .5, 0, 0]);
      s.on('foreR'); spear(s, -.19, .02, .45, .92, .16, .05); s.on('foreL'); return shield(s, [.2, .67, .06], .115, 1.05);
    },
    b() { // priest: velvet cape, rolled turban, processional and hand crosses
      const s = stand(new Sculpt(.0215), .33, 'b_b'); human(s, 'bless', { hip: .42, waist: .5, neck: .82, sh: .74, sx: .13, er: [.215, .62, .07], el: [.155, .56, .13] });
      s.on('body', skirt(.52, .09, .5)); s.add(drape([[.215, 0], [.19, .2], [.145, .5], [.12, .68], [.05, .76]], { amp: .05, k: 10 }), 'cloth~cotton', [0, .085, 0]); band(s, .09, .055, .222, .213, 20, { amp: .05, k: 10 });
      s.on('chest', capeW(.78, .1)); cape(s, .1, [[.262, 0], [.235, .2], [.19, .46], [.155, .62], [.065, .72]], 'c_b', { open: .52, trim: .17 });
      s.on('chest').cone('cloth~cotton', [-.07, .775, .04], [.07, .74, .06], .043, .04, { k: .02 }).cone('cloth~cotton', [0, .79, -.02], [0, .76, .02], .065, .075, { k: .03 }).cone('cloth~cotton', [.05, .74, .075], [-.09, .56, .13], .03, .034, { k: .02 });
      s.on('armR').cone('c_b', [-.13, .74, 0], [-.215, .62, .07], .05, .046, { k: .02 }).on('foreR').cone('cloth~cotton', [-.215, .62, .07], [-.19, .66, .18], .034, .03, { k: .008 }).ball('skin', [-.186, .672, .205], .027, { k: .005 }); s.on('armL').cone('cloth~cotton', [.12, .69, .06], [.155, .56, .13], .038, .036, { k: .015 }).on('foreL').cone('cloth~cotton', [.155, .56, .13], [.06, .555, .195], .034, .03, { k: .01 }).ball('skin', [.035, .557, .205], .026, { k: .005 });
      face(s, .91, .015, .86, { beard: 2, bt: 'beard' }); turban(s, .948, .0, .078, 4, .024, 'cloth~cotton', 1.32);
      s.on('foreR').add(cyl(.011, .012, .98, 10), 'wood', [-.186, .585, .222]).add(sph(.022, 10, 8), 'gold', [-.186, 1.07, .222]).add(tor(.017, .006, 6, 14), 'gold', [-.186, 1.03, .222], [PI / 2, 0, 0]); cross(s, 1.225, .3, 'gold', 'gold', .222, -.186, .022);
      s.on('foreL').add(box(.014, .1, .012), 'gold', [.035, .59, .232]); cross(s, .665, .12, 'gold', 'gold', .234, .035, .012);
      s.add(cyl(.009, .009, .16, 8), 'gold', [.17, .5, .185], [0, 0, .25]); for (let i = 0; i < 22; i++) { const a = i / 22 * T2; s.dir(lock, hair('whisk'), [.19 + Math.sin(a) * .009, .43, .185 + Math.cos(a) * .009], [Math.sin(a) * .1, -1, Math.cos(a) * .1], .24 + rn() * .06, .009); } return s;
    },
    b1() { // sheikh: white shawl, gold-edged bisht, staff and prayer beads
      const s = stand(new Sculpt(.0215), .33, 'b_b'); human(s, 'bless', { hip: .42, waist: .5, neck: .82, sh: .74, sx: .13, er: [.21, .61, .06], el: [.17, .55, .12] });
      s.on('body', skirt(.52, .09, .5)); s.add(drape([[.215, 0], [.185, .2], [.145, .5], [.12, .68], [.05, .76]], { amp: .05, k: 10 }), 'cloth~cotton', [0, .085, 0]);
      s.on('chest', capeW(.78, .1)); cape(s, .1, [[.258, 0], [.235, .2], [.195, .46], [.158, .62], [.065, .72]], 'bisht', { open: .5, trim: .12, hem: 0 });
      s.on('chest').cone('cloth~cotton', [0, .8, -.03], [0, .775, .03], .068, .078, { k: .03 }).cone('cloth~cotton', [-.085, .775, .02], [.03, .69, .125], .043, .034, { k: .02 }).cone('cloth~cotton', [.085, .775, .02], [-.02, .68, .13], .043, .034, { k: .02 }).cone('cloth~cotton', [.075, .76, .08], [.09, .44, .165], .034, .03, { k: .015 });
      s.on('armR').cone('bisht', [-.13, .74, 0], [-.21, .61, .06], .05, .05, { k: .02 }).on('foreR').cone('cloth~cotton', [-.21, .61, .06], [-.175, .64, .17], .035, .03, { k: .008 }).ball('skin', [-.17, .65, .195], .027, { k: .005 }); s.on('armL').cone('cloth~cotton', [.12, .69, .05], [.17, .55, .12], .038, .036, { k: .015 }).on('foreL').cone('cloth~cotton', [.17, .55, .12], [.07, .54, .195], .034, .03, { k: .01 }).ball('skin', [.045, .542, .207], .026, { k: .005 });
      face(s, .915, .015, .86, { beard: 2, bt: 'beard' }); turban(s, .948, .0, .078, 5, .02, 'cloth~cotton', 1.12); s.cone('cloth~cotton', [.02, .95, -.085], [.05, .72, -.13], .026, .036, { k: .01 }).add(sph(.055, 16, 10), 'bisht', [0, 1.04, 0], [0, 0, 0], [1, .55, 1]);
      s.on('foreR').add(cyl(.011, .012, .74, 10), 'wood', [-.17, .455, .215]).add(tor(.032, .011, 8, 18, PI), 'wood', [-.17, .82, .247], [0, PI / 2, 0]).add(tor(.032, .011, 8, 16), 'wood', [-.17, .826, .222], [0, PI / 2, 0], [1, .9, 1]).add(cyl(.0145, .0145, .03, 10), 'gold', [-.17, .75, .215]);
      s.on('foreL'); for (let i = 0; i < 22; i++) { const a = i / 22 * T2; s.add(sph(.0082, 7, 5), i % 11 ? 'bead' : 'gold', [.045 + Math.sin(a) * .036, .478 + Math.cos(a) * .062, .232]); } return tassel(s, .045, .408, .232, .6, 'green~yarn');
    },
    q() { // empress: tibeb gown, embroidered velvet cape, crown over white veil
      const s = stand(new Sculpt(.0215), .36, 'b_q'); human(s, 'suns', { hip: .5, waist: .66, neck: .885, sh: .81, sx: .115, er: [.185, .69, .07], el: [.185, .69, .07] });
      s.on('body', skirt(.64, .09, .5)); s.add(drape([[.275, 0], [.235, .14], [.165, .42], [.1, .64], [.098, .7]], { amp: .055, k: 11 }), 'cloth~cotton', [0, .085, 0]); band(s, .09, .075, .283, .262, 24, { amp: .055, k: 11 }); band(s, .66, .035, .112, .108, 12);
      { const g = drape([[.262, 0], [.225, .12], [.158, .4], [.108, .6]], { from: -.2, to: .2, n: 6, amp: .055, k: 11 }), a = g.attributes.uv; s.add(uvs(g, 1, 9), 'red~trim', [0, .165, .006]); }
      torso(s, 'cloth~cotton', .72, .82, .078); s.on('chest', capeW(.86, .1)); cape(s, .1, [[.33, 0], [.27, .2], [.19, .5], [.148, .68], [.06, .78]], 'c_q~sun', { open: .85, trim: .12, amp: .05, k: 9 });
      arm(s, -1, [.115, .81, .01], [.185, .69, .07], [.08, .655, .165], 'cloth~cotton', .036); arm(s, 1, [.115, .81, .01], [.185, .69, .07], [.08, .655, .165], 'cloth~cotton', .036);
      s.on('foreR').add(sph(.04, 18, 12), 'gold~crown', [0, .69, .19]).add(tor(.041, .006, 6, 20), 'gold', [0, .69, .19], [PI / 2, 0, 0]).add(box(.01, .055, .01), 'gold', [0, .755, .19]).add(box(.034, .01, .01), 'gold', [0, .76, .19]);
      s.on('head').ball('hair~fur', [0, 1.005, -.04], [.092, .1, .085], { k: .006 }).cone('cloth~cotton', [0, 1.05, -.05], [0, .8, -.12], .088, .1, { k: .02 }); for (const x of [-1, 1]) for (let i = 0; i < 6; i++) s.add(sph(.0155, 8, 6), 'hair', [x * (.068 + i * .003), .985 - i * .024, .028 - i * .002], [0, 0, 0], [1, .85, 1]);
      face(s, .995, .012, .82, { woman: 1, hairy: 0 }); s.add(sph(.013, 8, 6), 'gold', [.069, .955, .022]).add(sph(.013, 8, 6), 'gold', [-.069, .955, .022]); s.on('chest'); for (const [r, y] of [[.045, .885], [.056, .87], [.069, .855]]) s.add(tor(r, .0065, 6, 26), 'gold', [0, y, .024], [PI / 2 - .45, 0, 0]); cross(s, .8, .075, 'gold', 'gold', .1, 0, .01);
      s.on('head'); return imperial(s, 1.045, .004, .078, 2);
    },
    k() { // emperor: sun-embroidered cape, tall tiered crown, cane and sword
      const s = stand(new Sculpt(.0215), .385, 'b_k'); human(s, 'cane', { hip: .5, waist: .6, neck: .95, sh: .8, sx: .15, er: [.2, .75, .06], el: [.2, .72, .06] });
      s.on('body', skirt(.62, .09, .5)); s.add(drape([[.25, 0], [.215, .16], [.16, .48], [.125, .72], [.06, .82]], { amp: .05, k: 10 }), 'robe~brocade', [0, .085, 0]); band(s, .09, .07, .258, .24, 22, { amp: .05, k: 10 });
      { const g = drape([[.232, 0], [.2, .14], [.155, .42], [.128, .62]], { from: -.17, to: .17, n: 5, amp: .04, k: 10 }); s.add(uvs(g, 1, 9), 'velvet~trim', [0, .17, .01]); }
      s.on('chest', capeW(.92, .1)); cape(s, .1, [[.335, 0], [.285, .22], [.22, .52], [.18, .72], [.066, .845]], 'c_k~sun', { open: .62, trim: .13, amp: .05, k: 9 });
      s.on('chest').add(drape([[.232, 0], [.215, .07], [.165, .17], [.066, .235]], { open: .16, amp: .06, k: 10 }), 'c_k~sun', [0, .725, 0]); { const g = drape([[.244, -.02], [.236, .02]], { open: .16, amp: .06, k: 10, seg: 2 }); s.add(uvs(g, 1, 1), 'gold', [0, .722, 0]); for (let i = 0; i < 44; i++) { const a = .2 + i / 43 * (T2 - .4); s.add(cone(.0075, .034, 5), 'gold', [Math.sin(a) * .24, .692, Math.cos(a) * .24], [PI, 0, 0]); } }
      s.add(tor(.062, .017, 8, 26), 'gold~crown', [0, .95, .008], [PI / 2 - .15, 0, 0]);
      s.on('foreR').cone('cloth~cotton', [-.2, .75, .06], [-.2, .71, .2], .045, .038, { k: .01 }).cone('gold', [-.2, .713, .19], [-.2, .708, .205], .041, .041, { k: .003 }).ball('skin', [-.2, .706, .232], .031, { k: .005 }); s.on('foreL').cone('cloth~cotton', [.2, .72, .06], [.13, .65, .2], .044, .036, { k: .01 }).ball('skin', [.112, .642, .222], .03, { k: .005 });
      face(s, 1.055, .014, .9, { beard: 2 }); s.cone('cloth~cotton', [.066, 1.09, .02], [.078, .99, -.01], .025, .028, { m: 1, k: .01 }).cone('cloth~cotton', [0, 1.09, -.05], [0, .98, -.055], .07, .07, { k: .02 });
      s.on('foreR').add(cyl(.011, .013, .72, 10), 'wood', [-.2, .455, .25]).add(cyl(.0165, .0145, .055, 12), 'silver', [-.2, .835, .25]).add(sph(.02, 10, 8), 'gold', [-.2, .87, .25]);
      s.on('body').kid(new Sculpt().add(cyl(.013, .008, .46, 10), 'coat', [0, -.23, 0]).add(cyl(.0145, .0145, .03, 10), 'gold', [0, -.03, 0]).add(cyl(.0145, .012, .03, 10), 'gold', [0, -.44, 0]).add(box(.07, .012, .02), 'gold', [0, .005, 0]).add(cyl(.011, .011, .07, 8), 'horn', [0, .04, 0]).add(sph(.017, 10, 8), 'gold', [0, .083, 0]), [.115, .6, .255], [.0, 0, .12]);
      s.on('head'); return imperial(s, 1.108, .004, .088, 3);
    }
  };
  function horse(s, t, mane, rear) {
    s.rig = { kind: 'horse', atk: 'trample', bones: [['root', null, 0, 0, 0], ['base', 'root', 0, 0, 0], ['body', 'root', 0, .4, -.12], ['neck', 'body', 0, .57, .13], ['hhead', 'neck', 0, .85, .235], ['fuL', 'body', .07, .46, .15], ['fdL', 'fuL', .085, .42, .29], ['fuR', 'body', -.07, .46, .15], ['fdR', 'fuR', -.085, .42, .29], ['buL', 'body', .08, .37, -.18], ['bdL', 'buL', .095, .25, -.11], ['buR', 'body', -.08, .37, -.18], ['bdR', 'buR', -.095, .25, -.11], ['tail', 'body', 0, .43, -.26],
      ['chest', 'body', 0, .6, -.055], ['head', 'chest', 0, .84, -.055], ['armR', 'chest', -.11, .775, -.06], ['foreR', 'armR', -.19, .69, 0], ['armL', 'chest', .11, .775, -.06], ['foreL', 'armL', .17, .68, .02], ['cape', 'chest', 0, .78, -.1]] };
    s.on('body'); const o = { m: 1, k: .04 };
    s.cone(t, [0, .38, -.17], [0, .5, .1], .115, .12, { k: .05 }).ball(t, [0, .46, -.04], [.115, .12, .17], { rx: -.45, k: .05 }).ball(t, [.045, .47, .15], [.06, .075, .06], { m: 1, k: .03 });
    s.on('neck').cone(t, [0, .54, .14], [0, .82, .24], .095, .06, { k: .05 }).on('hhead').cone(t, [0, .855, .25], [0, .745, .385], .058, .033, { k: .025 }).ball(t, [.022, .82, .27], [.034, .05, .04], { m: 1, k: .02 }).ball('muzzle', [0, .738, .392], [.035, .033, .035], { k: .018 }).ball('dark', [.017, .748, .42], .007, { m: 1, k: .002 }).cone('dark', [.0, .722, .418], [.022, .73, .4], .004, .004, { m: 1, k: .002 });
    s.cone(t, [.03, .89, .23], [.045, .96, .225], .019, .006, { m: 1, k: .012 });
    s.on('bu*').ball(t, [.07, .37, -.18], [.06, .09, .075], { m: 1, k: .03 }).cone(t, [.075, .34, -.18], [.095, .25, -.11], .058, .034, o).on('bd*').cone(t, [.095, .25, -.11], [.09, .17, -.21], .032, .021, { m: 1, k: .015 }).cone(t, [.09, .17, -.21], [.09, .125, -.18], .02, .021, { m: 1, k: .012 }).cone('dark', [.09, .118, -.175], [.09, .1, -.165], .024, .028, { m: 1, k: .004 });
    s.on('fu*').cone(t, [.065, .47, .14], [.085, .42, .29], .054, .032, o).on('fd*').cone(t, [.085, .42, .29], [.08, .3, .27], .028, .018, { m: 1, k: .015 }).cone('dark', [.08, .285, .27], [.08, .262, .26], .022, .027, { m: 1, k: .004 });
    s.on('tail').chain(mane + '~fur', [[0, .43, -.27], [0, .42, -.34], [0, .3, -.38], [0, .15, -.35]], [.026, .042, .047, .014], { k: .02, fur: [.008, 80] });
    s.on('hhead'); eyes(s, .049, .842, .285, .0125); eyes(s, .054, .845, .29, .004, 'eye');
    s.add(tor(.046, .0065, 6, 20), 'strap', [0, .785, .335], [.7, 0, 0]).add(tor(.071, .007, 6, 24), 'strap', [0, .84, .245], [-1.05, 0, 0]);
    for (const x of [-1, 1]) s.add(tube([[x * .064, .85, .25], [x * .056, .82, .295], [x * .046, .785, .335]], .006, 10), 'strap').add(sph(.013, 8, 6), 'gold', [x * .046, .785, .336]).add(sph(.013, 8, 6), 'gold', [x * .066, .85, .25]).add(tube([[x * .046, .775, .34], [x * .11, .7, .22], [x * .11, .67, .1]], .0055, 16), 'strap');
    return s;
  }

  // ---------- 2. Sheba: the court of ancient Aksum, after its coins, palaces and the story of Queen Makeda
  const saba = {
    p() { // archer in a striped kilt, one feather in his hair
      const s = stand(new Sculpt(.0205), .27); human(s, 'bow', { er: [.2, .55, .03], el: [.205, .575, .06] });
      s.on('leg*').cone('skin', [.052, .44, 0], [.056, .28, .006], .054, .038, { m: 1, k: .02 }).on('shin*').cone('skin', [.056, .28, .006], [.058, .2, -.006], .037, .034, { m: 1, k: .02 }).cone('skin', [.058, .2, -.006], [.059, .125, 0], .033, .02, { m: 1, k: .012 }).cone('skin', [.059, .117, -.008], [.066, .112, .055], .021, .016, { m: 1, k: .012 });
      for (const x of [-1, 1]) for (const y of [.15, .172, .194]) s.on('shin*').add(tor(.028, .0045, 5, 14), 'hide', [x * .058, y, -.001], [PI / 2, 0, 0]);
      s.on('chest').cone('skin', [0, .655, 0], [0, .52, 0], .086, .07, { k: .03 }).cone('skin', [.04, .675, .03], [.055, .635, .045], .046, .036, { m: 1, k: .025 }).cone('skin', [.03, .69, -.004], [.1, .672, -.004], .046, .044, { m: 1, k: .035 }).cone('skin', [0, .53, .0], [0, .45, 0], .07, .082, { k: .03 });
      s.on('body', skirt(.48, .27)); s.add(drape([[.158, 0], [.145, .08], [.112, .17], [.094, .24]], { amp: .055, k: 10 }), 'cloth~stripe', [0, .27, 0]); band(s, .268, .042, .164, .157, 15, { amp: .055, k: 10 });
      s.add(uvs(drape([[.099, 0], [.102, .022], [.097, .044]], { seg: 3 }), 11, 1), 'red~tibeb', [0, .478, 0]); { const g = drape([[.166, 0], [.15, .08], [.114, .17], [.1, .22]], { from: -.24, to: .24, n: 5, amp: .03, k: 10 }); s.add(uvs(g, 1, 4), 'c_p~trim', [0, .28, .008]); }
      // crossed straps, collar and arm rings
      s.on('chest').cone('hide', [-.095, .695, .035], [.06, .5, .075], .0135, .0135, { k: .004 }).cone('hide', [.095, .695, .035], [-.06, .5, .075], .0135, .0135, { k: .004 }).add(sph(.017, 12, 8), 'gold', [0, .595, .09]); for (const [r, y, t] of [[.05, .735, 'gold'], [.062, .725, 'c_p'], [.074, .714, 'gold']]) s.add(tor(r, .0075, 6, 26), t, [0, y, .01], [PI / 2 - .18, 0, 0]);
      const limb = (x, el, ha) => { s.on(x < 0 ? 'armR' : 'armL').cone('skin', [x * .125, .665, 0], [x * el[0], el[1], el[2]], .04, .032, { k: .025 }).on(x < 0 ? 'foreR' : 'foreL').cone('skin', [x * el[0], el[1], el[2]], [x * ha[0], ha[1], ha[2]], .033, .022, { k: .02 }).cone('gold', [x * (ha[0] * .8 + el[0] * .2), ha[1] * .8 + el[1] * .2, ha[2] * .8 + el[2] * .2], [x * (ha[0] * .93 + el[0] * .07), ha[1] * .93 + el[1] * .07, ha[2] * .93 + el[2] * .07], .029, .027, { k: .002 }).ball('skin', [x * ha[0], ha[1], ha[2] + .012], .026, { k: .008 }); };
      limb(-1, [.2, .55, .03], [.15, .53, .14]); limb(1, [.205, .575, .06], [.205, .62, .185]);
      for (const x of [-1, 1]) s.on(x < 0 ? 'armR' : 'armL').add(tor(.041, .0075, 6, 18), 'gold', [x * .158, .614, .018], [PI / 2 + .1, 0, x * -.62]);
      face(s, .835, .012, .82, { hairy: 0 }); s.ball('hair~fur', [0, .893, -.022], [.094, .083, .09], { k: .004, fur: [.006, 105] }).add(uvs(tor(.0825, .011, 6, 30), 1, 1), 'red', [0, .878, .004], [PI / 2 - .12, 0, 0]).add(tor(.084, .005, 5, 30), 'gold', [0, .892, .002], [PI / 2 - .12, 0, 0]);
      for (const [x, l, r, t] of [[.03, .2, -.2, 'pearl'], [.052, .16, -.42, 'c_p']]) s.add(sph(1, 10, 10), t, [x + l * .2 * -r, .95 + l * .42, -.045], [-.22, 0, r], [.0185, l * .55, .006]);
      // quiver
      s.on('chest').kid(new Sculpt().add(cyl(.036, .028, .27, 14), 'hide~stud', [0, 0, 0]).add(tor(.036, .007, 6, 18), 'gold', [0, .135, 0], [PI / 2, 0, 0]).add(tor(.029, .007, 6, 18), 'gold', [0, -.13, 0], [PI / 2, 0, 0]).add(cyl(.004, .004, .14, 5), 'wood', [.012, .19, 0], [0, 0, -.06]).add(cyl(.004, .004, .14, 5), 'wood', [-.014, .185, .008], [0, 0, .08]).add(cyl(.004, .004, .14, 5), 'wood', [0, .195, -.014]).add(cone(.013, .05, 4), 'pearl', [.017, .25, 0]).add(cone(.013, .05, 4), 'red', [-.02, .245, .008]).add(cone(.013, .05, 4), 'pearl', [0, .255, -.014]), [-.045, .63, -.125], [.1, 0, .42]);
      // long recurved bow and the arrow
      s.on('foreL').add(tube([[.205, .27, .13], [.205, .3, .168], [.205, .4, .235], [.205, .52, .212], [.205, .62, .2], [.205, .72, .212], [.205, .84, .235], [.205, .94, .168], [.205, .97, .13]], .0105, 40), 'wood').add(cyl(.0155, .0155, .085, 10), 'red', [.205, .62, .2]).add(cyl(.0026, .0026, .7, 5), 'pearl', [.205, .62, .13]); for (const y of [.275, .965]) s.add(sph(.014, 8, 6), 'gold', [.205, y, .132]);
      s.on('foreR').add(cyl(.0055, .0055, .44, 6), 'wood', [-.15, .63, .17], [.32, 0, .1]).add(cone(.016, .055, 4), 'blade', [-.128, .425, .1], [PI + .32, 0, .1], [1, 1, .4]).add(cone(.02, .07, 4), 'pearl', [-.17, .82, .233], [.32, 0, .1], [1, 1, .35]); return s;
    },
    n() { // camel rider of the salt road
      const s = stand(new Sculpt(.021), .37, 'b_n'), t = 'camel', o = { m: 1, k: .035 };
      s.rig = { kind: 'horse', atk: 'trample', bones: [['root', null, 0, 0, 0], ['base', 'root', 0, 0, 0], ['body', 'root', 0, .46, -.06], ['neck', 'body', 0, .5, .17], ['hhead', 'neck', 0, .83, .3], ['fuL', 'body', .065, .45, .12], ['fdL', 'fuL', .072, .28, .14], ['fuR', 'body', -.065, .45, .12], ['fdR', 'fuR', -.072, .28, .14], ['buL', 'body', .07, .45, -.2], ['bdL', 'buL', .078, .28, -.225], ['buR', 'body', -.07, .45, -.2], ['bdR', 'buR', -.078, .28, -.225], ['tail', 'body', 0, .5, -.29],
        ['chest', 'body', 0, .7, -.06], ['head', 'chest', 0, .93, -.06], ['armR', 'chest', -.11, .865, -.065], ['foreR', 'armR', -.19, .78, 0], ['armL', 'chest', .11, .865, -.065], ['foreL', 'armL', .17, .77, .02], ['cape', 'chest', 0, .87, -.1]] };
      s.on('body').cone(t, [0, .48, -.17], [0, .47, .11], .108, .112, { k: .05 }).ball(t, [0, .6, -.06], [.075, .115, .12], { k: .06 }).ball(t, [0, .45, .13], [.09, .1, .08], { k: .04 });
      s.on('neck').cone(t, [0, .47, .17], [0, .5, .3], .078, .058, { k: .05 }).cone(t, [0, .5, .3], [0, .68, .33], .055, .043, { k: .04 }).cone(t, [0, .68, .33], [0, .83, .29], .043, .042, { k: .03 }); s.ball('cmane~fur', [0, .5, .335], [.045, .075, .035], { k: .02, fur: [.008, 80] }).ball('cmane~fur', [0, .8, .25], [.035, .07, .03], { k: .02, fur: [.007, 85] });
      s.on('hhead').ball(t, [0, .865, .305], [.046, .046, .058], { k: .025 }).cone(t, [0, .862, .33], [0, .838, .41], .036, .029, { k: .025 }).ball('muzzle', [0, .826, .422], [.03, .022, .025], { k: .012 }).ball('muzzle', [.014, .845, .432], [.016, .014, .014], { m: 1, k: .01 }).cone(t, [.03, .895, .28], [.052, .925, .262], .014, .006, { m: 1, k: .012 }).ball('cmane~fur', [0, .915, .285], [.03, .02, .035], { k: .012, fur: [.006, 95] }).ball('dark', [.012, .85, .444], .005, { m: 1, k: .002 }); eyes(s, .041, .877, .335, .0105); eyes(s, .0445, .8795, .34, .0032, 'eye');
      s.on('fu*').cone(t, [.065, .46, .12], [.072, .29, .14], .05, .029, o).on('fd*').cone(t, [.072, .285, .142], [.074, .14, .13], .031, .019, { m: 1, k: .015 }).cone('muzzle', [.074, .122, .125], [.076, .116, .158], .026, .023, { m: 1, k: .01 });
      s.on('bu*').ball(t, [.062, .45, -.2], [.055, .085, .07], { m: 1, k: .03 }).cone(t, [.068, .42, -.2], [.078, .285, -.225], .046, .03, o).on('bd*').cone(t, [.078, .28, -.228], [.078, .14, -.19], .031, .019, { m: 1, k: .015 }).cone('muzzle', [.078, .122, -.19], [.08, .116, -.157], .026, .023, { m: 1, k: .01 });
      s.on('tail').chain('cmane~fur', [[0, .5, -.28], [0, .42, -.31], [0, .3, -.31]], [.016, .014, .022], { k: .015, fur: [.006, 90] });
      // halter, neck tassels
      s.on('hhead').add(tor(.036, .0062, 6, 20), 'red', [0, .85, .372], [.28, 0, 0]).add(tor(.056, .0065, 6, 22), 'red', [0, .86, .292], [-.55, 0, 0]); for (const x of [-1, 1]) { s.add(sph(.011, 8, 6), 'gold', [x * .037, .852, .372]); tassel(s, x * .054, .84, .3, .9); } s.ball('red~yarn', [0, .932, .315], .026, { k: .006, fur: [.007, 100] });
      s.on('neck'); [[.66, .33, .052], [.57, .322, .06]].forEach(([y, z, r], j) => { s.add(tor(r, .008, 6, 24), j ? 'gold' : 'c_n', [0, y, z], [PI / 2 + .1, 0, 0]); for (let i = -3; i <= 3; i++) { const a = i * .5; tassel(s, Math.sin(a) * r * 1.05, y - .008, z + Math.cos(a) * r * 1.05, .72, i & 1 ? 'pom2~yarn' : 'red~yarn'); } });
      // saddle cloths, fringe and two bars of salt
      s.on('body'); for (const x of [-1, 1]) { const g = new T.PlaneGeometry(.27, .24, 8, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setZ(i, y > .02 ? -Math.pow((y - .02) * 3.1, 2) * .5 : 0); } g.computeVertexNormals(); s.add(uvs(g, 5, 2), 'red~tibeb', [x * .122, .53, -.05], [0, x * PI / 2, 0]); for (let i = 0; i < 7; i++) tassel(s, x * .125, .413, -.17 + i * .04, .85, i & 1 ? 'c_n~yarn' : 'pom2~yarn'); s.add(box(.034, .085, .13), 'salt', [x * .148, .47, -.16]).add(box(.037, .01, .134), 'hide', [x * .148, .47, -.16]); }
      s.cone('hide', [0, .69, .045], [0, .755, .06], .024, .014, { k: .01 }).cone('hide', [0, .69, -.17], [0, .765, -.19], .03, .02, { k: .01 }).add(sph(.017, 10, 8), 'gold', [0, .775, .064]).add(sph(.017, 10, 8), 'gold', [0, .79, -.196]);
      // rider
      s.on('body').cone('cloth~cotton', [.05, .7, -.05], [.135, .62, .05], .05, .042, { m: 1, k: .02 }).cone('cloth~cotton', [.135, .62, .05], [.14, .49, .05], .038, .03, { m: 1, k: .01 }).cone('skin', [.14, .48, .05], [.142, .455, .09], .02, .016, { m: 1, k: .01 }); s.on('chest').cone('cloth~cotton', [0, .69, -.06], [0, .855, -.072], .078, .074, { k: .02 }).cone('cloth~cotton', [.03, .885, -.07], [.09, .868, -.07], .043, .041, { m: 1, k: .03 });
      s.add(uvs(drape([[.09, 0], [.093, .025], [.088, .05]], { seg: 3 }), 9, 1), 'red~tibeb', [0, .7, -.062]).cone('c_n', [-.08, .895, -.03], [.075, .74, .005], .03, .028, { k: .006 }).cone('c_n', [-.08, .895, -.11], [.075, .74, -.13], .03, .028, { k: .006 });
      s.on('chest', capeW(.88, .6)).add(drape([[.19, 0], [.165, .1], [.125, .2], [.055, .265]], { open: .95, amp: .07, k: 7, n: 48 }), 'c_n~brocade', [0, .645, -.08], [.12, 0, 0]);
      arm(s, -1, [.11, .865, -.065], [.19, .78, .0], [.18, .85, .08], 'cloth~cotton', .037); arm(s, 1, [.11, .865, -.065], [.17, .77, .02], [.09, .75, .1], 'cloth~cotton', .037);
      face(s, 1.012, -.062, .78, { beard: 1 }); turban(s, 1.04, -.07, .068, 4, .021, 'cloth~cotton', 1.15); s.cone('cloth~cotton', [.03, 1.04, -.135], [.06, .86, -.16], .024, .036, { k: .01 }).add(sph(.012, 8, 6), 'gold', [0, 1.075, .012]);
      s.on('foreL').add(tube([[.08, .75, .115], [.05, .77, .22], [.036, .85, .37]], .0048, 14), 'red'); s.on('foreR'); spear(s, -.19, .1, .48, .84, .1, .04); return s;
    },
    b() { // priest under the ceremonial umbrella, sistrum in hand
      const s = stand(new Sculpt(.0215), .34, 'b_b'); human(s, 'sistrum', { hip: .42, waist: .5, neck: .8, sh: .725, sx: .13, er: [.205, .61, .05], el: [.19, .58, .08] });
      s.on('body', skirt(.52, .09, .5)); s.add(drape([[.225, 0], [.195, .2], [.145, .5], [.12, .66], [.05, .74]], { amp: .055, k: 11 }), 'cloth~cotton', [0, .085, 0]); band(s, .09, .055, .232, .222, 20, { amp: .055, k: 11 });
      { const g = drape([[.21, 0], [.18, .16], [.14, .4], [.122, .54]], { from: -.21, to: .21, n: 6, amp: .04, k: 11 }); s.add(uvs(g, 1, 8), 'c_b~trim', [0, .15, .012]); }
      s.on('chest', capeW(.74, .35)).add(drape([[.225, 0], [.205, .11], [.165, .24], [.062, .335]], { open: .3, amp: .055, k: 10 }), 'c_b~sun', [0, .455, 0]); { const g = drape([[.236, -.022], [.228, .022]], { open: .3, amp: .055, k: 10, seg: 2 }); s.add(uvs(g, 22, 1), 'red~tibeb', [0, .455, 0]); }
      s.on('chest').cone('cloth~cotton', [0, .78, -.02], [0, .745, .02], .062, .07, { k: .03 });
      arm(s, -1, [.13, .725, 0], [.205, .61, .05], [.17, .62, .165], 'cloth~cotton', .037); arm(s, 1, [.13, .725, 0], [.19, .58, .08], [.13, .6, .195], 'cloth~cotton', .037);
      face(s, .885, .015, .85, { beard: 2, bt: 'beard' }); turban(s, .922, .0, .077, 4, .021, 'cloth~cotton', 1.12);
      // umbrella
      s.on('foreR').add(cyl(.0105, .012, 1.1, 10), 'wood', [-.17, .66, .185], [0, 0, 0]); const U = [-.1, 1.17, .09]; s.add(tube([[-.17, 1.15, .185], [-.13, 1.2, .13], [-.1, 1.24, .09]], .0095, 10), 'gold');
      { const g = new T.LatheGeometry(smooth([[.285, 0], [.24, .062], [.13, .118], [.012, .14]], 12).map(p => new T.Vector2(...p)), 48), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z) / .285, a = Math.atan2(x, z), c = Math.abs(Math.sin(a * 4)); q.setY(i, q.getY(i) + (1 - c) * -.02 * r * r); } g.computeVertexNormals(); s.add(g, 'c_b~sun', U); }
      for (let i = 0; i < 8; i++) { const a = i * PI / 4; s.add(tube([[.284, -.018, 0], [.24, .05, 0], [.13, .108, 0], [.01, .142, 0]].map(([r, y]) => [U[0] + Math.sin(a) * r, U[1] + y + .006, U[2] + Math.cos(a) * r]), .0048, 14), 'gold'); tassel(s, U[0] + Math.sin(a) * .284, U[1] - .024, U[2] + Math.cos(a) * .284, .95, i & 1 ? 'red~yarn' : 'pom2~yarn'); }
      for (let i = 0; i < 64; i++) { const a = i / 64 * T2, c = Math.abs(Math.sin(a * 4)); s.add(cone(.008, .042, 4), i % 2 ? 'gold' : 'pearl', [U[0] + Math.sin(a) * .283, U[1] - .02 - (1 - c) * .02, U[2] + Math.cos(a) * .283], [PI, 0, 0]); }
      s.add(sph(.022, 12, 8), 'gold', [U[0], U[1] + .155, U[2]]); cross(s, U[1] + .245, .15, 'gold', 'gold', U[2], U[0], .014);
      // sistrum
      s.on('foreL').add(cyl(.0095, .011, .1, 8), 'wood', [.13, .62, .215]).add(tube([[.105, .67, .215], [.088, .72, .215], [.095, .78, .215], [.13, .8, .215], [.165, .78, .215], [.172, .72, .215], [.155, .67, .215], [.105, .67, .215]], .0065, 30), 'gold'); for (const y of [.705, .735, .763]) { s.add(cyl(.003, .003, .085, 5), 'silver', [.13, y, .215], [0, 0, PI / 2]); for (const x of [.112, .13, .148]) s.add(cyl(.012, .012, .003, 10), 'silver', [x, y, .215], [0, 0, PI / 2]); } return s;
    },
    r() { // royal palace of Aksum: four corner towers, timber courses and rows of beam ends
      const s = stand(new Sculpt(), .39, 'b_r');
      for (let i = 0; i < 3; i++) s.add(box(.55 - i * .04, .032, .55 - i * .04), i & 1 ? 'stone2' : 'stone', [0, .116 + i * .032, 0]);
      const wall = (x, z, w, y0, n, h, m) => { for (let f = 0; f < n; f++) { const y = y0 + f * h, q = w * (1 - f * .03); s.add(box(q, h, q), 'stone', [x, y + h / 2, z]).add(box(q + .012, h * .13, q + .012), 'wood', [x, y + h * .93, z]); for (let i = 0; i < 4; i++) { const a = i * PI / 2; for (let j = 0; j < m; j++) { const k = (j - (m - 1) / 2) * q / m; s.add(box(.017, .017, .02), 'trimstone', [x + Math.sin(a) * (q / 2 + .01) + Math.cos(a) * k, y + h * .93, z + Math.cos(a) * (q / 2 + .01) - Math.sin(a) * k], [0, a, 0]); } } } };
      const win = (x, z, r, y, w = .032, h = .06) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2, X = d => x + Math.sin(a) * (r + d), Z = d => z + Math.cos(a) * (r + d); s.add(box(w + .018, h + .02, .008), 'trimstone', [X(.002), y, Z(.002)], [0, a, 0]).add(box(w, h, .008), 'dark', [X(.006), y, Z(.006)], [0, a, 0]); } };
      wall(0, 0, .33, .196, 2, .2, 0); for (const x of [-.175, .175]) for (const z of [-.175, .175]) { wall(x, z, .15, .196, 4, .165, 3); win(x, z, .0735, .43); win(x, z, .0712, .595); win(x, z, .0689, .76); s.add(box(.165, .018, .165), 'stone2', [x, .864, z]); for (const a of [-1, 1]) for (const b of [-1, 1]) s.add(box(.036, .045, .036), 'stone', [x + a * .06, .893, z + b * .06]).add(cone(.027, .034, 4), 'gold', [x + a * .06, .932, z + b * .06], [0, PI / 4, 0]); }
      for (let i = 0; i < 4; i++) { const a = i * PI / 2, g = new Sculpt(); for (const [w, h, d, t] of [[.128, .2, .168, 'wood'], [.1, .182, .173, 'gold'], [.082, .172, .177, 'dark']]) g.add(box(w, h, .012), t, [0, .196 + h / 2, d]); for (const x of [-.058, .058]) for (const y of [.21, .384]) g.add(box(.028, .028, .032), 'trimstone', [x, y, .176]); for (const x of [-.052, 0, .052]) g.add(box(.03, .07, .01), 'trimstone', [x, .5, .163]).add(box(.02, .058, .012), 'dark', [x, .5, .165]); s.kid(g, [0, 0, 0], [0, a, 0]); }
      s.on('top'); s.add(box(.35, .018, .35), 'stone2', [0, .605, 0]); wall(0, 0, .2, .61, 2, .15, 4); win(0, 0, .1, .7, .04, .07); s.add(box(.215, .02, .215), 'stone2', [0, .92, 0]).add(lathe([[.092, 0], [.09, .035], [.07, .07], [.035, .1], [0, .108]], 28), 'gold~crown', [0, .93, 0]);
      s.rig = { kind: 'castle', atk: 'slam', bones: [['root', null, 0, 0, 0], ['base', 'root', 0, 0, 0], ['body', 'root', 0, .1, 0], ['top', 'body', 0, .6, 0], ['flag', 'top', 0, 1.03, 0]] };
      // the disc and crescent of the old Aksumite coins
      s.on('flag').add(cyl(.007, .01, .05, 8), 'gold', [0, 1.05, 0]).add(tor(.05, .012, 8, 26, PI * 1.12), 'gold', [0, 1.125, 0], [0, 0, PI - PI * .06]).add(sph(.027, 16, 10), 'red', [0, 1.135, 0], [0, 0, 0], [1, 1, .5]).add(tor(.028, .005, 6, 20), 'gold', [0, 1.135, 0]); return s;
    },
    q() { // Makeda, Queen of Sheba: flared gold crown, beaded collar, long braids
      const s = stand(new Sculpt(.0205), .365, 'b_q'); human(s, 'suns', { hip: .5, waist: .66, neck: .885, sh: .81, sx: .115, er: [.185, .69, .07], el: [.185, .69, .07] });
      s.on('body', skirt(.64, .09, .5)); s.add(drape([[.235, 0], [.17, .12], [.135, .34], [.118, .5], [.086, .64], [.09, .7]], { amp: .045, k: 12 }), 'cloth~cotton', [0, .085, 0]); band(s, .09, .06, .243, .208, 22, { amp: .045, k: 12 });
      s.add(uvs(drape([[.1, 0], [.098, .03], [.094, .06]], { seg: 3 }), 10, 1), 'red~tibeb', [0, .665, 0]); { const g = drape([[.236, 0], [.172, .12], [.138, .34], [.122, .54]], { from: -.17, to: .17, n: 6, amp: .03, k: 12 }); s.add(uvs(g, 1, 9), 'c_q~trim', [0, .125, .01]); }
      for (const x of [-.03, .03]) s.add(box(.022, .17, .008), 'sash', [x, .59, .108], [-.1, 0, x * 2]).add(cone(.013, .03, 6), 'gold', [x * 1.5, .498, .121], [PI, 0, 0]);
      torso(s, 'cloth~cotton', .72, .82, .076); s.on('chest').ball('cloth~cotton', [.035, .775, .05], [.036, .034, .034], { m: 1, k: .02 });
      s.on('chest', capeW(.86, .1)); cape(s, .095, [[.345, 0], [.262, .16], [.18, .46], [.14, .68], [.075, .765]], 'c_q~sun', { open: 1.2, trim: .1, amp: .06, k: 9 });
      const bare = x => s.on(x < 0 ? 'armR' : 'armL').cone('skin', [x * .112, .81, .01], [x * .185, .69, .07], .034, .028, { k: .02 }).cone('gold', [x * .145, .757, .036], [x * .155, .74, .044], .034, .034, { k: .002 }).on(x < 0 ? 'foreR' : 'foreL').cone('skin', [x * .185, .69, .07], [x * .075, .67, .17], .028, .02, { k: .015 }).cone('gold', [x * .11, .676, .138], [x * .09, .673, .156], .026, .025, { k: .002 }).ball('skin', [x * .058, .672, .183], .023, { k: .008 }); bare(-1); bare(1);
      // golden incense bowl
      s.on('foreR').add(lathe(smooth([[.0, 0], [.03, .004], [.014, .02], [.018, .032], [.052, .055], [.062, .085], [.054, .09], [0, .078]], 22), 28), 'gold', [0, .655, .195]).add(tor(.058, .006, 6, 26), 'gold', [0, .743, .195], [PI / 2, 0, 0]).add(sph(.043, 14, 8), 'red', [0, .738, .195], [0, 0, 0], [1, .45, 1]); for (let i = 0; i < 9; i++) s.add(sph(.011, 7, 5), i % 2 ? 'pearl' : 'pom2', [Math.sin(i * 2.4) * .026, .757 + (i % 3) * .004, .195 + Math.cos(i * 2.4) * .026]);
      // collar of beads
      s.on('chest'); [[.05, .882, 'gold'], [.063, .872, 'c_q'], [.076, .86, 'gold'], [.09, .846, 'red'], [.103, .831, 'gold']].forEach(([r, y, t]) => s.add(tor(r, .0085, 6, 32), t, [0, y, .008], [PI / 2 - .2, 0, 0], [1, .92, 1])); for (let i = -6; i <= 6; i++) { const a = i * .24; s.add(cone(.0085, .03, 5), 'gold', [Math.sin(a) * .108, .806 - Math.cos(a) * .021, .008 + Math.cos(a) * .1], [PI, 0, 0]); }
      // hair in long braids with gold ends
      s.on('head').ball('hair~fur', [0, 1.0, -.03], [.088, .095, .086], { k: .006, fur: [.004, 120] }).cone('hair~fur', [0, 1.0, -.07], [0, .86, -.095], .072, .06, { k: .02, fur: [.005, 120] }); for (const x of [-1, 1]) for (let j = 0; j < 4; j++) { const X = .078 + j * .0045, Z = .034 - j * .03; for (let i = 0; i < 9; i++) s.add(sph(.0118, 7, 5), i === 8 || i === 4 ? 'gold' : 'hair', [x * (X + Math.sin(i * .35) * .012), .985 - i * .02, Z + (i > 4 ? (i - 4) * .003 : 0)], [0, 0, 0], [1, 1.05, 1]); }
      face(s, .99, .012, .82, { woman: 1, hairy: 0 }); for (const x of [-1, 1]) s.add(tor(.015, .004, 6, 16), 'gold', [x * .071, .94, .028], [0, .4, 0]);
      s.add(uvs(tor(.0795, .0125, 8, 32), 1, 1), 'gold', [0, 1.044, .0], [PI / 2 - .1, 0, 0]); for (let i = -4; i <= 4; i++) { const a = i * .3; s.add(sph(.008, 7, 5), i & 1 ? 'red' : 'c_q', [Math.sin(a) * .09, 1.045 - Math.cos(a) * .008, Math.cos(a) * .09]).add(cone(.006, .024, 5), 'gold', [Math.sin(a) * .086, 1.024 - Math.cos(a) * .008, Math.cos(a) * .086], [PI, 0, 0]); }
      // tall crown that opens upward, with a sun disc between plumes
      s.add(drape([[.078, 0], [.08, .05], [.094, .11], [.118, .165]], { seg: 9, n: 60 }), 'gold~crown', [0, 1.052, -.006]).add(tor(.119, .009, 8, 40), 'gold', [0, 1.217, -.006], [PI / 2, 0, 0]).add(sph(.116, 28, 10), 'c_q', [0, 1.212, -.006], [0, 0, 0], [1, .3, 1]); for (let i = 0; i < 20; i++) { const a = i / 20 * T2; s.add(sph(.0085, 7, 5), i % 2 ? 'gold' : 'pearl', [Math.sin(a) * .12, 1.228, -.006 + Math.cos(a) * .12]); }
      return s.add(cyl(.01, .016, .045, 8), 'gold', [0, 1.262, -.006]).add(tor(.047, .0105, 8, 28, PI * 1.12), 'gold', [0, 1.335, -.006], [0, 0, PI - PI * .06]).add(sph(.027, 16, 10), 'red', [0, 1.345, -.006], [0, 0, 0], [1, 1, .55]).add(tor(.029, .005, 6, 22), 'gold', [0, 1.345, -.006]);
    },
    k() { // king of Aksum as on his gold coins: tiara over a head cloth, spear, framed by ears of wheat
      const s = stand(new Sculpt(.0215), .39, 'b_k'); human(s, 'thrust', { hip: .5, waist: .6, neck: .93, sh: .8, sx: .15, er: [.225, .69, .05], el: [.2, .7, .07] });
      s.on('body', skirt(.62, .09, .5)); s.add(drape([[.245, 0], [.21, .16], [.16, .46], [.122, .62], [.13, .74]], { amp: .05, k: 11 }), 'robe~cotton', [0, .085, 0]); band(s, .09, .075, .253, .235, 22, { amp: .05, k: 11 }); band(s, .26, .03, .224, .218, 26, { amp: .045, k: 11 });
      { const g = drape([[.232, 0], [.2, .14], [.155, .4], [.128, .52]], { from: -.2, to: .2, n: 6, amp: .04, k: 11 }); s.add(uvs(g, 1, 8), 'c_k~trim', [0, .165, .012]); } s.add(uvs(drape([[.132, 0], [.134, .035], [.13, .07]], { seg: 3 }), 12, 1), 'red~tibeb', [0, .665, 0]).add(cyl(.036, .036, .016, 24), 'gold', [0, .7, .134], [PI / 2, 0, 0]).add(sph(.017, 12, 8), 'c_k', [0, .7, .145], [0, 0, 0], [1, 1, .6]);
      torso(s, 'robe~cotton', .74, .82, .098); s.on('chest').cone('robe~cotton', [.05, .84, 0], [.125, .815, 0], .055, .05, { m: 1, k: .04 });
      s.on('chest', capeW(.9, .1)); cape(s, .095, [[.35, 0], [.3, .2], [.235, .5], [.185, .7], [.075, .835]], 'c_k~sun', { open: .95, trim: .11, amp: .055, k: 9 });
      s.on('chest'); [[.066, .925, 'gold'], [.084, .912, 'c_k'], [.101, .897, 'gold'], [.118, .88, 'red'], [.134, .862, 'gold']].forEach(([r, y, t]) => s.add(tor(r, .0105, 6, 34), t, [0, y, .006], [PI / 2 - .16, 0, 0], [1, .9, 1])); for (let i = -7; i <= 7; i++) { const a = i * .22; s.add(cone(.01, .036, 5), 'gold', [Math.sin(a) * .139, .84 - Math.cos(a) * .02, .006 + Math.cos(a) * .125], [PI, 0, 0]); }
      arm(s, -1, [.15, .8, 0], [.225, .69, .05], [.215, .735, .17], 'robe~cotton', .043); arm(s, 1, [.15, .8, 0], [.2, .7, .07], [.13, .685, .19], 'robe~cotton', .043);
      face(s, 1.035, .014, .9, { beard: 1, hairy: 0 }); s.ball('cloth~stripe', [0, 1.085, -.018], [.094, .08, .096], { k: .004 }).cone('cloth~stripe', [.07, 1.07, -.01], [.093, .945, .012], .032, .036, { m: 1, k: .015 }).cone('cloth~stripe', [0, 1.06, -.07], [0, .92, -.09], .065, .06, { k: .02 }); for (const x of [-1, 1]) s.add(box(.026, .16, .006), 'red', [x * .03, .93, -.158], [.12, 0, x * .12]).add(cone(.015, .03, 5), 'gold', [x * .041, .842, -.168], [PI, 0, 0]);
      // tiara: arcade of columns carrying a row of ears
      s.add(tor(.0965, .0125, 8, 34), 'gold', [0, 1.112, -.008], [PI / 2 - .05, 0, 0]).add(drape([[.092, 0], [.092, .05], [.096, .1]], { seg: 6, n: 60 }), 'gold~crown', [0, 1.118, -.008]).add(tor(.099, .009, 8, 34), 'gold', [0, 1.216, -.008], [PI / 2, 0, 0]).add(sph(.095, 26, 10), 'c_k', [0, 1.212, -.008], [0, 0, 0], [1, .5, 1]);
      for (let i = 0; i < 10; i++) { const a = i / 10 * T2, x = Math.sin(a) * .099, z = -.008 + Math.cos(a) * .099; s.add(cyl(.0065, .0085, .058, 7), 'gold', [x, 1.245, z]).add(sph(.0145, 9, 7), i & 1 ? 'red' : 'pearl', [x, 1.284, z]).add(cone(.0085, .035, 6), 'gold', [x, 1.308, z]); } s.add(cyl(.011, .014, .07, 8), 'gold', [0, 1.29, -.008]).add(tor(.032, .008, 8, 24, PI * 1.15), 'gold', [0, 1.352, -.008], [0, 0, PI - PI * .075]).add(sph(.0185, 14, 9), 'red', [0, 1.362, -.008], [0, 0, 0], [1, 1, .55]);
      // two ears of wheat
      s.on('chest'); for (const x of [-1, 1]) { const c = new T.CatmullRomCurve3([[.1, .66, -.15], [.235, .86, -.13], [.27, 1.06, -.11], [.225, 1.25, -.1], [.12, 1.4, -.09]].map(p => new T.Vector3(p[0] * x, p[1], p[2]))); s.add(new T.TubeGeometry(c, 30, .0075, 7), 'gold'); for (let i = 0; i < 11; i++) { const t = .46 + i * .052, p = c.getPoint(t), d = c.getTangent(t); for (const o of [-1, 0, 1]) { const v = [d.x + o * d.y * .75, d.y - o * d.x * .75, d.z + (o ? 0 : .5)]; s.dir(sph(.5, 8, 6), i & 1 ? 'straw' : 'gold', [p.x, p.y, p.z], v, .05, .019); } if (i > 6) for (const o of [-1, 1]) s.dir(cyl(.5, .1, 1, 4), 'gold', [p.x, p.y, p.z], [d.x + o * d.y * .4, d.y - o * d.x * .4, d.z], .1, .0035); } s.add(new T.TubeGeometry(new T.CatmullRomCurve3([[.175, .77, -.14], [.25, .84, -.13], [.3, .82, -.12]].map(p => new T.Vector3(p[0] * x, p[1], p[2]))), 10, .006, 5), 'gold'); }
      s.on('foreR'); spear(s, -.22, .2, .1, 1.12); s.on('foreL').add(tube([[.13, .6, .21], [.128, .7, .22], [.115, .8, .235], [.09, .89, .25]], .006, 14), 'wood'); for (let i = 0; i < 7; i++) for (const o of [-1, 1]) s.dir(sph(.5, 8, 6), 'green', [.129 - i * i * .0008, .73 + i * .025, .223 + i * .0045], [o * .8, .6, .25], .058, .02); return s;
    }
  };

  // ---------- 3. Heritage: objects and monuments
  const heritage = {
    p() { // jebena
      const s = new Sculpt(.017); s.add(lathe(smooth([[0, 0], [.27, .0], [.31, .03], [.27, .065], [.2, .075], [0, .07]], 22), 72), (x, y, z, u) => (Math.floor(u * 36) + Math.floor(Math.hypot(x, z) * 22)) & 1 ? 'acc' : 'acc2');
      s.add(lathe(smooth([[0, .07], [.12, .075], [.215, .17], [.225, .26], [.17, .36], [.085, .43], [.055, .5], [.052, .62], [.075, .69], [.06, .695], [0, .68]], 56), 72), 'pot', [0, 0, 0]);
      for (const [y0, h, r0, r1, n] of [[.225, .085, .2275, .213, 16], [.35, .03, .181, .158, 26], [.53, .035, .0555, .0545, 9]]) s.add(uvs(drape([[r0, 0], [(r0 + r1) / 2 + .003, h / 2], [r1, h]], { seg: 6 }), n, 1), 'band~clay', [0, y0, 0]);
      s.chain('pot', [[0, .6, -.05], [0, .62, -.14], [0, .52, -.23], [0, .37, -.245], [0, .28, -.2]], [.024, .026, .028, .026, .028], { k: .02 }).chain('pot', [[0, .3, .17], [0, .4, .26], [0, .5, .31]], [.048, .031, .025], { k: .02 });
      return s.add(cyl(.02, .02, .008, 12), 'dark', [0, .522, .322], [.45, 0, 0]).add(lathe(smooth([[.05, 0], [.055, .035], [.03, .07], [0, .085]], 10), 20), 'straw', [0, .685, 0]).add(tor(.045, .008, 6, 20), 'red', [0, .7, 0], [PI / 2, 0, 0]);
    },
    r() { // stele of Aksum
      const s = stand(new Sculpt(), .385, 'b_r'); s.add(box(.5, .05, .42), 'stone2', [0, .125, 0]).add(box(.42, .05, .34), 'stone', [0, .17, 0]); let y = .195, w = .27, d = .19;
      for (let i = 0; i < 5; i++) { const h = .175 - i * .008;
        s.add(box(w, h, d), i & 1 ? 'stone2' : 'stone', [0, y + h / 2, 0]).add(box(w + .022, .018, d + .022), 'stone', [0, y + h - .009, 0]);
        for (const g of [1, -1]) { for (const k of i ? [-1, 0, 1] : [0]) s.add(box(i ? w * .19 : w * .34, h * .56, .01), 'dark', [k * w * .3, y + h * .42, g * (d / 2 + .002)]).add(box(i ? w * .25 : w * .46, .012, .02), 'gold', [k * w * .3, y + h * .74, g * d / 2]).add(box(i ? w * .25 : w * .46, .012, .02), 'gold', [k * w * .3, y + h * .12, g * d / 2]); for (const k of [-.45, -.15, .15, .45]) s.add(cyl(.011, .011, .03, 8), 'stone2', [k * w, y + h - .03, g * d / 2], [PI / 2, 0, 0]); }
        for (const g of [1, -1]) s.add(box(.01, h * .56, d * .4), 'dark', [g * (w / 2 + .002), y + h * .42, 0]);
        y += h; w -= .017; d -= .013; }
      s.add(cyl(w * .5, w * .5, d, 28), 'stone', [0, y + .01, 0], [PI / 2, 0, 0]).add(cyl(w * .3, w * .3, d + .014, 24), 'gold', [0, y + .03, 0], [PI / 2, 0, 0]).add(cyl(w * .2, w * .2, d + .02, 24), 'red', [0, y + .03, 0], [PI / 2, 0, 0]);
      return s.add(box(.05, .025, .012), 'gold', [0, .28, .1]);
    },
    n() { // carved horse in festival harness
      const s = stand(new Sculpt(.021), .35, 'b_n'); s.add(lathe([[.25, 0], [.26, .03], [.19, .07], [.17, .1], [0, .1]], 36), 'main', [0, .1, 0]).add(tor(.19, .014), 'gold', [0, .175, 0], [PI / 2, 0, 0]);
      s.cone('horse', [0, .24, -.04], [0, .52, .0], .165, .125, { k: .04 }).cone('horse', [0, .52, .0], [0, .82, .05], .125, .085, { k: .05 }).ball('horse', [0, .4, .08], [.13, .15, .1], { k: .05 });
      s.cone('horse', [0, .9, .08], [0, .7, .32], .098, .056, { k: .04 }).ball('horse', [.03, .83, .13], [.065, .085, .075], { m: 1, k: .03 }).ball('horse', [0, .68, .335], [.058, .05, .055], { k: .025 }).cone('horse', [.045, .97, .04], [.06, 1.06, .05], .03, .009, { m: 1, k: .02 }).ball('dark', [.034, .7, .378], .011, { m: 1, k: .003 });
      s.chain('hmane~fur', [[0, 1.0, .06], [0, .95, -.04], [0, .8, -.1], [0, .6, -.14], [0, .42, -.18]], [.03, .05, .055, .055, .035], { k: .01, fur: [.012, 58] }).cone('hmane~fur', [0, 1.01, .07], [0, .92, .17], .032, .014, { k: .01, fur: [.006, 70] });
      eyes(s, .083, .87, .165, .019); s.add(tor(.078, .012, 8, 26), 'red', [0, .76, .245], [.75, 0, 0]).add(tor(.125, .013, 8, 28), 'red', [0, .865, .075], [-1.0, 0, 0], [.92, 1.05, 1]).add(sph(.036, 12, 8), 'gold', [0, .905, .195]).add(sph(.026, 10, 8), 'gold', [.107, .83, .14]).add(sph(.026, 10, 8), 'gold', [-.107, .83, .14]);
      for (let i = -4; i <= 4; i++) { const a = i * .34; s.add(sph(.026, 10, 8), i & 1 ? 'acc' : 'gold', [Math.sin(a) * .155, .5 - Math.cos(a) * .07, .01 + Math.cos(a) * .155]).add(cone(.018, .07, 6), 'red', [Math.sin(a) * .165, .44 - Math.cos(a) * .07, .015 + Math.cos(a) * .165]); } for (const [x, y, z] of [[0, 1.0, .11], [0, .985, .17], [0, 1.02, .05], [-.035, .985, .12], [.035, .985, .12]]) s.ball('red~yarn', [x, y, z], .045, { k: .012, fur: [.009, 85] }); return s;
    },
    b() { const s = stand(new Sculpt(), .33, 'b_b'); s.add(lathe(smooth([[.2, 0], [.21, .04], [.1, .09], [.05, .16], [.075, .22], [.04, .28], [.03, .38], [.06, .42], [.03, .46]], 40), 32), (x, y) => (y > .19 && y < .25) || y > .39 ? 'gold' : 'main', [0, .1, 0]);
      for (const x of [-1, 1]) s.add(tube([[x * .03, .5, 0], [x * .15, .47, 0], [x * .2, .56, 0], [x * .11, .62, 0]], .014, 18), 'gold').add(sph(.022, 8, 6), 'gold', [x * .11, .62, 0]); return cross(s, .885, .62, 'main', 'gold', 0, 0, .07); },
    q() { // mesob basket table
      const s = stand(new Sculpt(), .36, 'b_q'), W = () => 'basket~basket';
      s.add(lathe(smooth([[.24, 0], [.21, .1], [.12, .22], [.105, .27], [.17, .36], [.29, .43], [.305, .48], [.3, .51]], 56), 96), W(12, .1666), [0, .1, 0]).add(tor(.302, .017), 'gold', [0, .605, 0], [PI / 2, 0, 0]).add(tor(.112, .017), 'red', [0, .365, 0], [PI / 2, 0, 0]);
      s.add(lathe(smooth([[.315, 0], [.3, .05], [.21, .2], [.12, .36], [.07, .45], [.035, .5], [0, .51]], 56), 96), W(12, .1666), [0, .62, 0]).add(tor(.312, .014), 'red', [0, .63, 0], [PI / 2, 0, 0]).add(sph(.04, 14, 10), 'gold', [0, 1.15, 0]).add(cone(.03, .08, 12), 'red', [0, 1.21, 0]).add(tor(.066, .012), 'gold', [0, 1.08, 0], [PI / 2, 0, 0]);
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; s.add(cone(.017, .075, 6), 'red', [Math.cos(a) * .325, .56, Math.sin(a) * .325]).add(sph(.015, 8, 6), 'gold', [Math.cos(a) * .325, .6, Math.sin(a) * .325]); } return s; },
    k() { // tiered imperial crown
      const s = stand(new Sculpt(), .385, 'b_k'); s.add(lathe(smooth([[.27, 0], [.28, .04], [.17, .1], [.13, .2], [.15, .27], [.26, .32], [.27, .35], [0, .36]], 40), 40), (x, y) => y > .3 ? 'red' : y > .16 && y < .21 ? 'gold' : 'main', [0, .1, 0]);
      const tier = (y, r, h) => { s.add(tor(r * 1.03, .013, 8, 48), 'gold', [0, y, 0], [PI / 2, 0, 0]).add(tor(r * 1.05, .013, 8, 48), 'gold', [0, y + h, 0], [PI / 2, 0, 0]).add(lathe([[r, 0], [r * .99, h * .5], [r * 1.02, h]], 60), 'gold~crown', [0, y, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; s.add(cone(r * .13, .085, 5), 'gold', [Math.cos(a) * r * 1.04, y + h + .03, Math.sin(a) * r * 1.04]).add(sph(r * .07, 8, 6), i & 1 ? 'acc' : 'red', [Math.cos(a) * r * 1.09, y + h - .02, Math.sin(a) * r * 1.09]); } };
      tier(.47, .225, .17); tier(.66, .175, .15); tier(.83, .125, .13); s.add(lathe(smooth([[.12, 0], [.115, .06], [.06, .12], [0, .14]], 16), 28), 'acc', [0, .96, 0]).add(sph(.032, 12, 8), 'gold', [0, 1.11, 0]); return cross(s, 1.235, .2, 'gold', 'gold', 0, 0, .026); }
  };

  // Aksum: undyed cotton, sky-blue brocade and tawny lion hair. Gondar: midnight velvet, crimson and dark fur.
  const L = { main: '#c9b897', alt: '#d8cbb0', cloth: '#d2c6ae', acc: '#1c6b45', acc2: '#c98f22', red: '#a5241d', sash: '#1d6a48', skin: '#7d4a2e', lip: '#6b3329', hair: '#17100d', eye: '#a89a86', dark: '#150e0b', gold: '#d39a3c', silver: '#b9b6ae', blade: '#c9ccd0', pearl: '#e4dccb', base: '#b7a27c', stone: '#b89f78', stone2: '#a68c66', trimstone: '#8c5a3c', dome: '#c4ae88', wood: '#7a4a28', hide: '#6b3a22', horn: '#3a2418', horse: '#c4bbab', hmane: '#6e6358', muzzle: '#8f8078', strap: '#5c2f1c', beard: '#b9b4aa',
    mane: '#a87838', maneD: '#6b4420', maneL: '#cfa45c', pelt: '#7a6248', peltD: '#45331f', peltL: '#a58a66', whisk: '#c7a868', whiskD: '#a5854a', whiskL: '#ddc894', velvet: '#1f1a22', royal: '#2f6f9f', robe: '#cfc0a0', coat: '#2f6a70', priest: '#e0d5bd', bisht: '#b48f55', pom2: '#e0a021', pom3: '#1f5fa0', bead: '#1c6b45', rock: '#a8956f', ear: '#b3a284', tusk: '#ddd2ba', tip: '#6e5334', band: '#3a1d12', straw: '#c79c48', pot: '#a5583a', basket: '#cdb27a', green: '#17703c', yellow: '#e0a81c', b_r: '#8c5a3c', b_n: '#17703c', b_b: '#6b2f86', b_q: '#1f62b0', b_k: '#b3201a', c_n: '#1d7a46', c_b: '#6f4a94', c_q: '#2b77b4', c_k: '#a01f1a' };
  const D = { main: '#33241f', alt: '#7a3b2a', cloth: '#4d4550', acc: '#7d1a22', acc2: '#b8741c', red: '#8f1b18', sash: '#8f1b18', skin: '#5d3723', lip: '#4e241d', hair: '#0e0a09', eye: '#a09280', dark: '#0a0706', gold: '#c4862f', silver: '#8f8c86', blade: '#a9adb3', pearl: '#cfc4ae', base: '#221513', stone: '#5a3b31', stone2: '#472d27', trimstone: '#a8782f', dome: '#3b2320', wood: '#4a2a18', hide: '#1c1424', horn: '#1c110c', horse: '#3a2018', hmane: '#120c0a', muzzle: '#1d1210', strap: '#8a5a26', beard: '#8f8a82',
    mane: '#3a2415', maneD: '#170e09', maneL: '#6b4423', pelt: '#1d1512', peltD: '#0c0807', peltL: '#3b2c25', whisk: '#8f744a', whiskD: '#5c4628', whiskL: '#b59a6a', velvet: '#120e1c', royal: '#171a4e', robe: '#1c1522', coat: '#5a1420', priest: '#1e1638', bisht: '#3a2014', pom2: '#c9821c', pom3: '#234a8c', bead: '#a8782f', rock: '#33221e', ear: '#432c27', tusk: '#cdbb98', tip: '#0f0a09', band: '#8a5a26', straw: '#8f6a30', pot: '#1f1614', basket: '#6e4a28', green: '#17703c', yellow: '#e0a81c', b_r: '#7a4a2c', b_n: '#17703c', b_b: '#6b2f86', b_q: '#1f62b0', b_k: '#b3201a', c_n: '#0f3d26', c_b: '#2c1840', c_q: '#152a63', c_k: '#5e0f12' };
  // Sheba wears white linen, lapis and gold against ebony, malachite and copper
  const SL = { cloth: '#dacfb8', robe: '#ddd2bb', c_p: '#22628f', c_n: '#22628f', c_b: '#9c2a24', c_q: '#1c5c94', c_k: '#1b4f8c', camel: '#b98d57', cmane: '#8a6238', muzzle: '#94704a', salt: '#dcd8cd', wood: '#5e3a24', stone: '#c0aa84', stone2: '#a58d67', trimstone: '#7b4c30', sash: '#22628f', straw: '#d8ac48', green: '#3f7a35' };
  const SD = { cloth: '#4a3a3a', robe: '#2c2026', gold: '#c97a34', c_p: '#11594a', c_n: '#11594a', c_b: '#1d3f38', c_q: '#0f4d41', c_k: '#0e4238', camel: '#4a2f1e', cmane: '#1d120c', muzzle: '#2c1b12', salt: '#8f8a80', wood: '#26150d', stone: '#574039', stone2: '#41302b', trimstone: '#9a5f2c', sash: '#11594a', straw: '#b5682a', green: '#5c7a3a', pom2: '#c9821c' };
  self.SETS = [
    { id: 'adwa', name: 'Emperors', am: 'ነገሥታት', pawn: 'Lion-mane fighters', make: adwa, step: 'walk', light: L, dark: D },
    { id: 'saba', name: 'Sheba', am: 'ሳባ', pawn: 'Archers', make: saba, step: 'walk', light: { ...L, ...SL }, dark: { ...D, ...SD } },
    { id: 'heritage', name: 'Heritage', am: 'ቅርስ', pawn: 'Jebenas', make: heritage, step: 'glide', light: L, dark: D }
  ];
})();
