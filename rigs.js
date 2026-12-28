// Movement: skeletons, idle life, walking and running, and the fighting clips.
// Angles are added to the sculpted pose. x > 0 leans or swings toward the front, away from the front if negative for limbs hanging down.
(function () {
  const { sin, cos, max, min, abs, PI } = Math, N = new THREE.Matrix4();
  function actor(geo, mat) {
    const o = new THREE.SkinnedMesh(geo, mat), B = {}, L = [], at = {};
    for (const [n, par, x, y, z] of geo.rig.bones) { const b = new THREE.Bone(), q = at[par] || [0, 0, 0]; at[n] = [x, y, z]; b.position.set(x - q[0], y - q[1], z - q[2]); b.home = b.position.clone(); B[n] = b; L.push(b); (B[par] || o).add(b); }
    o.updateMatrixWorld(true); o.bind(new THREE.Skeleton(L), N); o.frustumCulled = false;
    Object.assign(o, { B, rig: geo.rig, act: {}, seed: Math.random() * 50, go: 0, run: 0, ph: 0, stand: 1, calm: 1, top: geo.boundingBox.max.y }); return o;
  }
  const free = o => { if (o.skeleton) o.skeleton.dispose(); };
  function pose(o, t) {
    const B = o.B; for (const k in B) { const b = B[k]; b.rotation.set(0, 0, 0); b.position.copy(b.home); }
    const r = (k, x = 0, y = 0, z = 0) => { const b = B[k]; if (b) { b.rotation.x += x; b.rotation.y += y; b.rotation.z += z; } }, w = o.go, i = o.calm * (1 - w), T = t + o.seed, p = o.ph, s = sin(p), c = cos(p), R = o.run;
    const br = sin(T * 1.9), look = sin(T * .43) * sin(T * .29 + 1), kd = o.rig.kind;
    if (kd === 'human') {
      r('chest', br * .018 * i, look * .1 * i); r('head', -br * .015 * i, look * .5 * i); r('armR', br * .035 * i, 0, br * .02 * i); r('armL', -br * .03 * i); r('foreR', sin(T * 1.1) * .04 * i); r('body', 0, 0, sin(T * .7) * .018 * i); r('cape', br * .03 * i + w * (-.0 - .32 - R * .4 + s * .06));
      if (w) { const a = .5 + R * .45; r('legL', -s * a * w); r('legR', s * a * w); r('shinL', max(0, cos(p) * -1 + .1) * -0 + max(0, sin(p + 2.3)) * (.7 + R * .7) * w); r('shinR', max(0, sin(p + 2.3 + PI)) * (.7 + R * .7) * w); r('body', 0, s * .1 * w); r('chest', (.06 + R * .22) * w, -s * .22 * w); r('head', -(.03 + R * .15) * w, s * .12 * w); r('armL', s * (.3 + R * .25) * w); r('armR', -s * (.25 + R * .2) * w); B.body.position.y += abs(c) * (.02 + R * .035) * w; }
    } else if (kd === 'horse' || kd === 'quad' || kd === 'elephant') {
      const el = kd === 'elephant'; r('tail', sin(T * 1.3) * .1, 0, sin(T * 2.1) * (el ? .5 : .28)); r('neck', br * .03 * i + max(0, sin(T * .6)) ** 8 * .3 * i, look * .12 * i); r('hhead', sin(T * .9) * .06 * i, look * .15 * i); r('body', br * .008 * i); r('chest', br * .015 * i); r('head', br * .02 * i, look * (el ? .15 : .4) * i); r('cape', br * .04 - w * .45); r('fuL', max(0, sin(T * .8)) ** 6 * -.35 * i); r('fdL', max(0, sin(T * .8 - .3)) ** 6 * .5 * i);
      r('earL', 0, sin(T * 1.6) * .22 + .1); r('earR', 0, -sin(T * 1.6) * .22 - .1); r('tr1', sin(T * .8) * .09, 0, sin(T * .6) * .12); r('tr2', sin(T * .8 + 1) * .16);
      if (w) { const a = el ? .38 : .62; if (el) { r('fuL', -s * a * w); r('buR', -s * a * w); r('fuR', s * a * w); r('buL', s * a * w); r('body', 0, 0, c * .035 * w); r('head', s * .05 * w); }
        else { const lv = kd === 'horse' ? .2 : 0; r('body', (lv + s * .2) * w); r('neck', -(lv * .6 + s * .16) * w); r('fuL', (-c * a + .1) * w); r('fuR', (-cos(p + .5) * a + .1) * w); r('fdL', max(0, s) * .7 * w); r('fdR', max(0, sin(p + .5)) * .7 * w); r('buL', cos(p + .3) * a * w); r('buR', cos(p + .8) * a * w); r('bdL', max(0, -s) * .5 * w); r('bdR', max(0, -sin(p + .5)) * .5 * w); r('tail', -.7 * w); r('chest', (.12 - s * .1) * w); r('head', kd === 'quad' ? -s * .15 * w : 0); }
        B.body.position.y += abs(s) * (el ? .012 : .06) * w; }
    } else if (kd === 'ape' || kd === 'sit') {
      r('chest', br * .025 * i, look * .12 * i); r('head', sin(T * .8) * .05 * i, look * .6 * i); r('tail', 0, sin(T * 1.4) * .3); if (kd === 'ape') { const q = max(0, sin(T * .5)) ** 6 * i; r('armR', -.5 * q, 0, .35 * q); r('foreR', (-1.1 + sin(T * 14) * .16) * q); }
      if (w) { r('body', (.12 - c * .24) * w); r('armR', (-.25 + c * .7) * w); r('armL', (-.25 + cos(p + .4) * .7) * w); r('foreR', max(0, s) * -.4 * w); r('foreL', max(0, s) * -.4 * w); r('head', c * .2 * w); B.body.position.y += max(0, s) * .16 * w; }
    } else if (kd === 'bird') {
      const f = sin(T * 1.2) * .06 * i + max(0, sin(T * .5)) ** 10 * sin(T * 9) * .22 * i, k = f + (sin(p * 1.5) * .75 - .35) * w; r('wingL', 0, 0, k); r('wingR', 0, 0, -k); r('tipL', 0, 0, k * .7); r('tipR', 0, 0, -k * .7); r('head', br * .04 * i, look * .8 * i); r('tail', sin(T) * .05 + .4 * w); r('body', .7 * w); r('head', -.5 * w);
    } else if (kd === 'castle') { r('flag', 0, sin(T * 3) * .25); if (w) { r('body', 0, s * .06 * w, s * .13 * w); B.body.position.y += abs(s) * .05 * w; } }
    else { r('body', 0, 0, sin(T * 1.1) * .012 * i); if (w) r('body', .14 * w, 0, s * .1 * w); }
    for (const k in o.act) { const b = B[k], a = o.act[k]; if (!b) continue; b.rotation.x += a[0]; b.rotation.y += a[1]; b.rotation.z += a[2]; if (a[3]) b.position.y += a[3]; if (a[4]) b.position.z += a[4]; }
    B.base.scale.setScalar(max(.001, o.stand)); B.root.position.y -= (1 - o.stand) * .088;
  }

  // ---- clips: lists of [ms, pose, event]. Poses hold [x, y, z, lift, forward] per joint.
  const h = (armR, foreR, chest, body, rest) => ({ armR, foreR, chest, body, ...rest });
  const STRIKE = {
    slash: [[[230, h([-1.75, 0, .35], [-.7, 0, 0], [-.18, -.5, 0], [0, -.25, 0], { legL: [-.35, 0, 0], legR: [.25, 0, 0] })], [110, h([.75, 0, -.55], [.35, 0, 0], [.3, .6, 0], [0, .3, 0, -.02, .1], { legL: [-.55, 0, 0], legR: [.5, 0, 0] }), 'hit']],
      [[200, h([-.5, 1.1, .8], [-.3, .5, 0], [0, -.85, 0], [0, -.4, 0])], [120, h([-.35, -1.2, -.3], [0, -.4, 0], [.15, .95, 0], [0, .5, 0, 0, .1], { legL: [-.5, 0, 0], legR: [.45, 0, 0] }), 'hit']]],
    thrust: [[[230, h([.55, 0, .1], [.5, 0, 0], [0, -.7, 0], [0, -.35, 0, 0, -.06], { legL: [-.2, 0, 0], legR: [.3, 0, 0] })], [100, h([1.0, .15, 0], [.42, 0, 0], [.22, .55, 0], [.05, .35, 0, -.03, .16], { legL: [-.7, 0, 0], legR: [.6, 0, 0] }), 'hit']],
      [[180, h([-1.7, 0, .1], [-.2, 0, 0], [-.15, -.4, 0], [0, -.2, 0])], [110, h([1.15, .1, 0], [.2, 0, 0], [.35, .4, 0], [0, .25, 0, -.03, .15], { legL: [-.65, 0, 0], legR: [.55, 0, 0] }), 'hit']]],
    spin: [[[200, h([-.4, .9, .9], [-.3, 0, 0], [0, -.8, 0], [0, -.5, 0])], [120, h([-.3, -1.1, -.2], [0, -.3, 0], [.1, .9, 0], [0, .5, 0, 0, .08]), 'hit']],
      [[160, h([-.9, .2, 1.0], [-.2, 0, 0], [0, -.5, 0], [0, -.6, 0, .05, 0])], [330, h([-.55, -.6, .9], [0, -.2, 0], [.1, .5, 0], [0, 6.9, 0, .1, .1]), 'hit']]],
    cane: [[[250, h([-1.3, .3, .3], [-.5, 0, 0], [-.1, -.5, 0], [0, -.2, 0])], [130, h([.35, -.5, -.2], [.15, 0, 0], [.2, .55, 0], [0, .3, 0, 0, .07]), 'hit']], [[260, h([-2.0, 0, .2], [-.5, 0, 0], [-.22, -.2, 0], [0, 0, 0])], [120, h([.6, 0, 0], [.2, 0, 0], [.35, .3, 0], [0, .15, 0, 0, .1]), 'hit']]],
    trample: [[[330, { body: [-.45, 0, 0, .08, 0], neck: [.25, 0, 0], fuL: [-.5, 0, 0], fuR: [-.7, 0, 0], fdL: [.5, 0, 0], fdR: [.3, 0, 0], armR: [-1.1, 0, .2], chest: [.25, -.3, 0] }], [150, { body: [.5, 0, 0, -.03, .12], neck: [-.1, 0, 0], fuL: [.35, 0, 0], fuR: [.5, 0, 0], fdL: [.4, 0, 0], armR: [.9, 0, 0], foreR: [.3, 0, 0], chest: [.2, .4, 0] }, 'hit']]],
    swipe: [[[190, { chest: [-.2, -.5, 0, .04, 0], armR: [-1.9, 0, .4], foreR: [-.4, 0, 0], head: [-.2, 0, 0] }], [100, { chest: [.4, .5, 0, 0, .1], armR: [.2, 0, -.5], head: [.1, 0, 0] }, 'hit']], [[180, { chest: [-.25, 0, 0, .1, 0], armR: [-2, 0, .3], armL: [-2, 0, -.3], head: [-.3, 0, 0] }], [110, { chest: [.5, 0, 0, .02, .16], armR: [.1, 0, 0], armL: [.1, 0, 0] }, 'hit']]],
    bite: [[[200, { chest: [-.15, 0, 0, -.03, -.08], head: [-.35, 0, 0] }], [100, { chest: [.55, 0, 0, .05, .2], head: [-.2, 0, .3], armR: [-.8, 0, 0], armL: [-.6, 0, 0] }, 'hit']], [[190, { chest: [-.2, 0, 0, 0, -.1], head: [-.3, .4, 0] }], [100, { chest: [.6, 0, 0, .1, .24], head: [-.1, -.3, -.3], armR: [-1, 0, 0], armL: [-1, 0, 0] }, 'hit']]],
    roar: [[[420, { chest: [-.35, 0, 0, .05, 0], head: [-.45, 0, 0], armR: [-.4, 0, 0] }, 'roar'], [200, { chest: [-.3, -.4, 0, .1, 0], armR: [-1.9, 0, .4], head: [-.1, 0, 0] }], [110, { chest: [.5, .4, 0, 0, .18], armR: [.2, 0, -.4], head: [.05, 0, 0] }, 'hit']]],
    trunk: [[[300, { head: [-.5, 0, 0], tr1: [-1.7, 0, 0], tr2: [-.8, 0, 0], body: [-.1, 0, 0] }, 'roar'], [130, { head: [.3, 0, 0], tr1: [-.5, 0, .6], tr2: [-.2, 0, .3], body: [.06, 0, 0, 0, .12] }, 'hit']], [[260, { body: [-.32, 0, 0, .1, 0], fuL: [-.9, 0, 0], fuR: [-1.0, 0, 0], tr1: [-1.4, 0, 0], head: [-.2, 0, 0] }], [140, { body: [.08, 0, 0, 0, .15], fuL: [.1, 0, 0], fuR: [.1, 0, 0], tr1: [-.4, 0, 0] }, 'hit']]],
    butt: [[[280, { body: [-.45, 0, 0, .08, -.05], head: [.5, 0, 0], fuL: [-.6, 0, 0], fuR: [-.6, 0, 0], fdL: [.9, 0, 0], fdR: [.9, 0, 0] }], [120, { body: [.18, 0, 0, 0, .22], head: [1.0, 0, 0], fuL: [.2, 0, 0], fuR: [.2, 0, 0] }, 'hit']]],
    swoop: [[[260, { body: [-.3, 0, 0, .55, -.1], wingL: [0, 0, .5], wingR: [0, 0, -.5], head: [.2, 0, 0] }], [150, { body: [.6, 0, 0, .15, .3], wingL: [0, 0, -.9], wingR: [0, 0, .9], tipL: [0, 0, -.4], tipR: [0, 0, .4], head: [-.3, 0, 0] }, 'hit']]],
    slam: [[[240, { body: [-.25, 0, 0, .55, -.1] }], [130, { body: [.55, 0, 0, .05, .2] }, 'hit']]],
    bless: [[[420, { armR: [-.55, 0, 0, .1, 0], foreR: [-.1, 0, 0], armL: [-.7, 0, 0], foreL: [-.5, 0, 0], head: [-.15, 0, 0], chest: [-.06, 0, 0] }], [180, { armR: [-.1, 0, 0, -.02, 0], chest: [.1, 0, 0], armL: [-.4, 0, 0] }, 'light']]],
    suns: [[[380, { armR: [-1.0, 0, .3], armL: [-1.0, 0, -.3], foreR: [-.5, 0, 0], foreL: [-.5, 0, 0], head: [-.12, 0, 0], chest: [-.1, 0, 0] }], [200, { armR: [-.3, 0, 0, 0, .08], armL: [-.3, 0, 0, 0, .08], chest: [.14, 0, 0] }, 'light']]],
    bow: [[[340, h([-.75, -.5, -.25], [-.9, 0, 0], [-.04, -.75, 0], [0, -.3, 0, -.01, -.03], { armL: [-.2, .55, 0], foreL: [-.05, 0, 0], head: [0, .7, 0], legL: [-.3, 0, 0], legR: [.3, 0, 0] })], [260, h([-.7, -.75, -.6], [-1.1, 0, 0], [-.08, -.85, 0], [0, -.35, 0, -.015, -.05], { armL: [-.26, .6, 0], foreL: [-.05, 0, 0], head: [-.05, .8, 0], legL: [-.35, 0, 0], legR: [.35, 0, 0] })], [70, h([-.6, -.2, .5], [-.8, 0, 0], [-.04, -.7, 0], [0, -.3, 0, 0, -.02], { armL: [-.22, .6, 0], foreL: [-.05, 0, 0], head: [0, .7, 0], legL: [-.3, 0, 0], legR: [.3, 0, 0] }), 'arrow']]],
    sistrum: [[[380, { armL: [-1.25, 0, -.15], foreL: [-.5, 0, 0], head: [-.16, 0, 0], chest: [-.08, 0, 0], armR: [0, 0, 0, .03, 0] }], [90, { armL: [-1.1, 0, .2], foreL: [-.4, 0, 0], head: [-.12, 0, 0], chest: [-.04, 0, 0] }, 'ring'], [90, { armL: [-1.25, 0, -.2], foreL: [-.5, 0, 0], head: [-.12, 0, 0], chest: [-.04, 0, 0] }, 'ring'], [130, { armL: [-.7, 0, 0], foreL: [-.2, 0, 0], chest: [.12, 0, 0] }, 'light']]],
    cannon: [[[320, { top: [0, 0, 0, .03, 0], body: [-.05, 0, 0] }], [70, { body: [-.13, 0, 0, 0, -.06] }, 'fire']]]
  };
  const GUARD = { bow: { armL: [-.15, -.35, 0, .02, 0], armR: [-.5, 0, .3], foreR: [-.4, 0, 0], chest: [-.12, .4, 0], body: [0, 0, 0, -.02, 0], legR: [.35, 0, 0], legL: [-.25, 0, 0] }, human: { armL: [-.55, -.3, 0, .03, .04], foreL: [-.5, -.3, 0], chest: [-.08, .35, 0], body: [0, 0, 0, -.02, 0], legR: [.35, 0, 0], legL: [-.25, 0, 0] }, horse: { body: [-.25, 0, 0, .04, 0], armL: [-.5, 0, 0], neck: [-.1, 0, 0] }, other: { body: [-.12, 0, 0], chest: [-.1, 0, 0] } };
  const FLINCH = { human: { chest: [-.35, .4, 0], head: [-.3, 0, 0], body: [-.12, 0, 0, 0, -.08], armR: [.4, 0, .5], armL: [-.3, 0, -.5] }, horse: { body: [-.35, .1, 0, .03, -.06], neck: [-.3, 0, 0], chest: [-.3, 0, 0] }, other: { body: [-.25, .15, 0, 0, -.08], head: [-.3, 0, 0], chest: [-.2, 0, 0] } };
  const READY = { human: { armR: [-.6, 0, .1], chest: [-.06, .15, 0], legL: [-.2, 0, 0], legR: [.18, 0, 0], armL: [-.25, 0, 0] }, horse: { body: [-.22, 0, 0, .03, 0], fuL: [-.3, 0, 0], neck: [.12, 0, 0], armR: [-.5, 0, 0] }, ape: { chest: [-.15, 0, 0, .04, 0], armR: [-1.5, 0, .3], armL: [-1.5, 0, -.3] }, sit: { chest: [-.12, 0, 0, .04, 0], head: [-.25, 0, 0], armR: [-.6, 0, 0] }, bird: { wingL: [0, 0, -.6], wingR: [0, 0, .6], body: [0, 0, 0, .1, 0] }, elephant: { tr1: [-1.5, 0, 0], tr2: [-.8, 0, 0], head: [-.25, 0, 0], fuL: [-.5, 0, 0] }, quad: { body: [-.2, 0, 0, .04, 0], fuL: [-.5, 0, 0], head: [-.2, 0, 0] }, castle: { body: [0, 0, 0, .06, 0], top: [0, .35, 0] }, object: { body: [0, .5, 0, .12, 0] } };
  const CHEER = { human: { armR: [-1.5, 0, .3], armL: [-1.6, 0, -.4], head: [-.25, 0, 0], body: [0, 0, 0, .06, 0] } };
  const of = (S, o) => S[o.rig.kind] || S.other || S.object || {};
  self.Rig = { actor, free, pose, STRIKE, guard: o => o.rig.atk === 'bow' ? GUARD.bow : of(GUARD, o), flinch: o => of(FLINCH, o), ready: o => READY[o.rig.kind] || READY.object, cheer: o => CHEER[o.rig.kind] || READY[o.rig.kind] || READY.object };
})();
