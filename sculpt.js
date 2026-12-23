// Digital clay: blends simple shapes into one smooth body, then turns it into a mesh (surface nets).
// Hard details (crowns, spears, towers) are ordinary THREE geometry added with add().
(function () {
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const side = (b, x) => b.replace('*', x > 0 ? 'L' : 'R');
  class Sculpt {
    constructor(cell) { this.cell = cell || .021; this.pr = []; this.hard = []; this.kids = []; this.b = 'body'; this.w = null; }
    // joint that the next shapes belong to. '*' becomes L or R by side; w(x, y, z) can share a shape between joints
    on(b, w = null) { this.b = b; this.w = w; return this; }
    // o: k = blend softness, m = mirror left/right, sub = carve away, fur = [depth, frequency]
    _p(t, f, lo, hi, o = {}) {
      if (o.m) { const g = f; f = (x, y, z) => g(x < 0 ? -x : x, y, z); const X = Math.max(Math.abs(lo[0]), Math.abs(hi[0])); lo = [-X, lo[1], lo[2]]; hi = [X, hi[1], hi[2]]; }
      if (o.fur) { const g = f, [a, q] = o.fur; f = (x, y, z) => g(x, y, z) + a * Math.sin(x * q + Math.sin(y * q * .5) * 1.3) * Math.sin(z * q + y * q * .35); }
      this.pr.push({ b: this.b, t, f, lo, hi, k: o.k === undefined ? .04 : o.k, sub: o.sub }); return this;
    }
    cone(t, a, b, ra, rb, o) {
      const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, L = dx * dx + dy * dy + dz * dz || 1e-9, r = Math.max(ra, rb);
      return this._p(t, (x, y, z) => { x -= ax; y -= ay; z -= az; const h = cl((x * dx + y * dy + z * dz) / L, 0, 1), u = x - h * dx, v = y - h * dy, w = z - h * dz; return Math.sqrt(u * u + v * v + w * w) - ra - (rb - ra) * h; },
        [0, 1, 2].map(i => Math.min(a[i], b[i]) - r), [0, 1, 2].map(i => Math.max(a[i], b[i]) + r), o);
    }
    chain(t, pts, r, o, bs) { const b0 = this.b; for (let i = 1; i < pts.length; i++) bs && (this.b = bs[i - 1]), this.cone(t, pts[i - 1], pts[i], r[i - 1], r[i], i > 1 ? { ...o, k: .012 } : o); this.b = b0; return this; }
    ball(t, c, r, o = {}) {
      const [cx, cy, cz] = c, [a, b, d] = r.length ? r : [r, r, r], s = Math.sin(o.rx || 0), q = Math.cos(o.rx || 0), sz = Math.sin(o.rz || 0), cz2 = Math.cos(o.rz || 0), M = Math.max(a, b, d);
      return this._p(t, (x, y, z) => { x -= cx; y -= cy; z -= cz; if (o.rz) { const n = x * cz2 + y * sz; y = y * cz2 - x * sz; x = n; } if (o.rx) { const n = y * q + z * s; z = z * q - y * s; y = n; }
        const k0 = Math.sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (d * d)), k1 = Math.sqrt(x * x / (a * a * a * a) + y * y / (b * b * b * b) + z * z / (d * d * d * d)); return k1 < 1e-6 ? -Math.min(a, b, d) : k0 * (k0 - 1) / k1; },
        [cx - M, cy - M, cz - M], [cx + M, cy + M, cz + M], o);
    }
    // place geometry so its own +y points along dir, starting at base
    dir(geo, tag, base, d, len, w = 1) { const v = new THREE.Vector3(...d).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), m = new THREE.Matrix4().compose(new THREE.Vector3(...base).addScaledVector(v, len / 2), q, new THREE.Vector3(w, len, w)); this.hard.push({ geo, tag, m, b: this.b, w: this.w }); return this; }
    // a finer sculpt (a face, say) set inside this one
    kid(s, pos, rot = [0, 0, 0], k = 1) { this.kids.push({ s, m: new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(k, k, k)), b: this.b }); return this; }
    add(geo, tag, pos = [0, 0, 0], rot = [0, 0, 0], scl = 1) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), scl.length ? new THREE.Vector3(...scl) : new THREE.Vector3(scl, scl, scl));
      this.hard.push({ geo, tag, m, b: this.b, w: this.w }); return this;
    }
    d(x, y, z) { let d = 1e3; for (const p of this.pr) { const q = p.f(x, y, z), k = p.k; if (p.sub) { const h = cl(.5 - .5 * (d + q) / k, 0, 1); d = d + (-q - d) * h + k * h * (1 - h); } else if (q < d + k || k === 0) { if (k === 0) { d = Math.min(d, q); continue; } const h = cl(.5 + .5 * (d - q) / k, 0, 1); d = d + (q - d) * h - k * h * (1 - h); } } return d; }
    tagAt(x, y, z) { let d = 1e3, t = 'main'; for (const p of this.pr) { if (p.sub) continue; const q = p.f(x, y, z); if (q < d) { d = q; t = p.t; } } return t; }
    // joints near a point, weighted so that skin bends smoothly between them
    skin(x, y, z) { const B = {}; for (const p of this.pr) { if (p.sub) continue; const q = p.f(x, y, z), b = side(p.b, x); if (!(b in B) || q < B[b]) B[b] = q; } const e = Object.entries(B).sort((a, b) => a[1] - b[1]).slice(0, 3), m = e[0][1]; return e.map(([b, q]) => [b, Math.exp(-(q - m) / .016)]); }
    // returns arrays plus a tag per vertex, so each side can be coloured from one mesh
    mesh() {
      const pos = [], nor = [], tag = [], ao = [], idx = [], uv = [], sk = [];
      if (this.pr.length) {
        const c = this.cell, lo = [9, 9, 9], hi = [-9, -9, -9];
        for (const p of this.pr) if (!p.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.lo[i]); hi[i] = Math.max(hi[i], p.hi[i]); }
        for (let i = 0; i < 3; i++) { lo[i] -= c * 2.5; hi[i] += c * 2.5; } if (!this.free) lo[1] = Math.max(lo[1], .02);
        const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / c) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), B = 4, R = c * B * 1.5;
        for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
          const m = this.d(lo[0] + (bx + 1.5) * c, lo[1] + (by + 1.5) * c, lo[2] + (bz + 1.5) * c), far = Math.abs(m) > R;
          for (let z = bz; z < Math.min(nz, bz + B); z++) for (let y = by; y < Math.min(ny, by + B); y++) for (let x = bx; x < Math.min(nx, bx + B); x++) V[x + nx * (y + ny * z)] = far ? m : this.d(lo[0] + x * c, lo[1] + y * c, lo[2] + z * c);
        }
        const I = new Int32Array(nx * ny * nz).fill(-1), sx = 1, sy = nx, sz = nx * ny, C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
        const e = c * .5, G = (x, y, z) => { const a = this.d(x + e, y, z) - this.d(x - e, y, z), b = this.d(x, y + e, z) - this.d(x, y - e, z), g = this.d(x, y, z + e) - this.d(x, y, z - e), l = Math.hypot(a, b, g) || 1; return [a / l, b / l, g / l, l / (2 * e)]; };
        for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
          const i = x + nx * (y + ny * z); let mask = 0; for (let q = 0; q < 8; q++) if (V[i + C[q]] < 0) mask |= 1 << q; if (mask === 0 || mask === 255) continue;
          let X = 0, Y = 0, Z = 0, k = 0; for (const [a, b] of E) { if ((mask >> a & 1) === (mask >> b & 1)) continue; const va = V[i + C[a]], t = va / (va - V[i + C[b]]); X += (a & 1) + t * ((b & 1) - (a & 1)); Y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); Z += (a >> 2) + t * ((b >> 2) - (a >> 2)); k++; }
          let px = lo[0] + (x + X / k) * c, py = lo[1] + (y + Y / k) * c, pz = lo[2] + (z + Z / k) * c; let g = G(px, py, pz); const dd = cl(this.d(px, py, pz) / Math.max(g[3], .5), -c * .5, c * .5);
          px -= g[0] * dd; py -= g[1] * dd; pz -= g[2] * dd; g = G(px, py, pz);
          const o1 = this.d(px + g[0] * .05, py + g[1] * .05, pz + g[2] * .05) / .05, o2 = this.d(px + g[0] * .13, py + g[1] * .13, pz + g[2] * .13) / .13;
          I[i] = pos.length / 3; pos.push(px, py, pz); nor.push(g[0], g[1], g[2]); ao.push(cl(.3 + .35 * o1 + .35 * o2, .28, 1)); tag.push(this.tagAt(px, py, pz)); sk.push(this.skin(px, py, pz));
        }
        const quad = (a, b, d2, e2, flip) => { if (a < 0 || b < 0 || d2 < 0 || e2 < 0) return; flip ? idx.push(a, d2, b, b, d2, e2) : idx.push(a, b, d2, b, e2, d2); };
        for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
          const i = x + nx * (y + ny * z), s = V[i] < 0;
          if (s !== V[i + sx] < 0) quad(I[i - sy - sz], I[i - sz], I[i - sy], I[i], !s);
          if (s !== V[i + sy] < 0) quad(I[i - sx - sz], I[i - sx], I[i - sz], I[i], !s);
          if (s !== V[i + sz] < 0) quad(I[i - sx - sy], I[i - sy], I[i - sx], I[i], !s);
        }
      }
      for (let i = 0; i < pos.length / 3; i++) uv.push(0, 0);
      const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const h of this.hard) {
        const p = h.geo.attributes.position, q = h.geo.attributes.normal, u = h.geo.attributes.uv, o = pos.length / 3; nm.getNormalMatrix(h.m);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = typeof h.tag === 'function' ? h.tag(v.x, v.y, v.z, u ? u.getX(i) : 0, u ? u.getY(i) : 0) : h.tag; v.applyMatrix4(h.m); sk.push(h.w ? h.w(v.x, v.y, v.z) : [[side(h.b, v.x), 1]]); pos.push(v.x, v.y, v.z); ao.push(cl(.62 + v.y * 1.1, .62, 1)); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); tag.push(t); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
        const flip = h.m.determinant() < 0, ix = h.geo.index ? h.geo.index.array : Array.from({ length: p.count }, (_, i) => i);
        for (let i = 0; i < ix.length; i += 3) flip ? idx.push(ix[i] + o, ix[i + 2] + o, ix[i + 1] + o) : idx.push(ix[i] + o, ix[i + 1] + o, ix[i + 2] + o);
      }
      for (const k of this.kids) { const c = k.s.mesh(), o = pos.length / 3; nm.getNormalMatrix(k.m);
        for (let i = 0; i < c.tag.length; i++) { v.set(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]).applyMatrix4(k.m); pos.push(v.x, v.y, v.z); const kx = v.x; v.set(c.nor[i * 3], c.nor[i * 3 + 1], c.nor[i * 3 + 2]).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); tag.push(c.tag[i]); sk.push([[side(k.b, kx), 1]]); ao.push(c.ao[i]); uv.push(c.uv[i * 2], c.uv[i * 2 + 1]); }
        for (const i of c.idx) idx.push(i + o); }
      return { sk, rig: this.rig, uv: new Float32Array(uv), pos: new Float32Array(pos), nor: new Float32Array(nor), ao, tag, idx: new Uint32Array(idx) };
    }
  }
  // A tag is 'colour' or 'colour~pattern'. Patterns are drawn by the shader, so embroidery stays sharp up close.
  const PAT = { sun: 1, brocade: 2, tibeb: 3, trim: 4, fur: 5, shield: 6, cotton: 7, basket: 8, clay: 9, crown: 10, brick: 11, stripe: 12, stud: 13, yarn: 14, check: 15 };
  const METAL = { gold: 1, silver: 1, blade: 1 }, C = {};
  Sculpt.geometry = (m, pal) => {
    const n = m.tag.length, col = new Float32Array(n * 3), aux = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const [t, p] = m.tag[i].split('~'), hex = pal[t] || pal.main, c = C[hex] || (C[hex] = new THREE.Color(hex).convertSRGBToLinear()), g = m.ao[i]; col[i * 3] = c.r * g; col[i * 3 + 1] = c.g * g; col[i * 3 + 2] = c.b * g; aux[i * 2] = METAL[t] || 0; aux[i * 2 + 1] = PAT[p] || 0; }
    const g = new THREE.BufferGeometry(), A = (k, a, q) => g.setAttribute(k, new THREE.BufferAttribute(a, q)); A('position', m.pos, 3); A('normal', m.nor, 3); A('color', col, 3); A('aX', aux, 2); A('aU', m.uv, 2);
    const rig = m.rig || (m.rig = { kind: 'object', bones: [['root', null, 0, 0, 0], ['base', 'root', 0, 0, 0], ['body', 'root', 0, .1, 0]] }), ix = {}, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); rig.bones.forEach((b, i) => { ix[b[0]] = i; });
    for (let i = 0; i < n; i++) { let t = 0; const e = m.sk[i].filter(q => q[1] > .01).slice(0, 4); for (const q of e) t += q[1]; e.forEach(([b, w], j) => { si[i * 4 + j] = b in ix ? ix[b] : ix.body; sw[i * 4 + j] = w / t; }); } A('skinIndex', si, 4); A('skinWeight', sw, 4); g.rig = rig; g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  };
  // the material all pieces share: cloth, fur, metal and embroidery in one
  Sculpt.material = o => {
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide, ...o }); mt.extensions = { derivatives: true };
    mt.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aX,aU;varying float vM;flat varying float vT;varying vec2 vU;varying vec3 vP,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aX.x;vT=aX.y;vU=aU;vP=position;vO=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vM;flat varying float vT;varying vec2 vU;varying vec3 vP,vO;
float gM,gH,gR;
const vec3 GO=vec3(.60,.33,.07),RE=vec3(.42,.025,.02),GR=vec3(.02,.2,.07),YE=vec3(.72,.42,.03),NA=vec3(.02,.03,.13),CR=vec3(.62,.53,.38);
float ln(float d,float w){float a=fwidth(d)+1e-5;return 1.-smoothstep(w-a,w+a,abs(d));}
float ds(float d){float a=fwidth(d)+1e-5;return 1.-smoothstep(-a,a,d);}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void pat(inout vec3 c){
  gM=vM*.8;gH=0.;gR=0.;int t=int(vT+.5);if(t==0)return;
  vec3 an=abs(vO);vec2 q=an.x>an.z?vec2(vP.z,vP.y):vec2(vP.x,vP.y);float an2=atan(vP.x,vP.z),g=0.;
  if(t==1){vec2 u=q*8.2+vec2(.5,.1);float row=floor(u.y);u.x+=mod(row,2.)*.5;vec2 f=fract(u)-.5;float r=length(f),a=atan(f.y,f.x);
    float big=step(.35,hs(floor(u)));g=max(ln(r-.36,.028),ln(r-.13,.02));g=max(g,ds(r-.075));g=max(g,ds(abs(sin(a*mix(6.,4.,big)))*.11*r/.3-.035)*step(.15,r)*step(r,.33));
    vec2 e=abs(fract(u+.5)-.5);g=max(g,ds(length(e)-.05));g=max(g,ds(min(e.x,e.y)+.6*max(e.x,e.y)-.075));}
  else if(t==2){vec2 u=q*7.;float w=abs(fract(u.x+.17*sin(u.y*3.1416))-.5);float w2=abs(fract(u.x-.17*sin(u.y*3.1416)+.0)-.5);g=max(ln(w-.02,.035),ln(w2-.02,.035));
    vec2 f=vec2(fract(u.x)-.5+.5,fract(u.y*.5+.25)*2.-1.);f=vec2(fract(u.x+.0)-.5,(fract(u.y)-.5));vec2 b=abs(f);float cr=min(max(b.x-.045-.25*b.y,b.y-.24),max(b.y-.045-.25*b.x,b.x-.24));g=max(g,ds(cr));}
  else if(t==3){vec2 u=vU;float y=u.y;vec2 f=vec2(abs(fract(u.x)-.5),abs(y-.5));float d=f.x*.62+f.y;vec3 k=RE;
    k=mix(k,YE,ds(d-.34));k=mix(k,GR,ds(d-.255));k=mix(k,CR,ds(d-.165));k=mix(k,RE,ds(d-.08));
    float ed=abs(y-.5);k=mix(k,NA,step(.385,ed));k=mix(k,YE,step(.44,ed)*step(.5,fract(u.x*4.)));gH=k.g*.4;c=k*mix(.75,1.,clamp(c.g*2.,0.,1.));gH+=.15*sin(u.x*90.);}
  else if(t==4){vec2 u=vU;float e=abs(u.x-.5);vec2 f=vec2(e,fract(u.y)-.5);float d=abs(f.x)+abs(f.y)*.8;float m=max(ln(d-.27,.05),ds(d-.09));m=max(m,ds(abs(e-.41)-.03));c=mix(GO,c*.35,m);gM=.75*(1.-m);gH=1.-m;}
  else if(t==5){float s=nz(vec2(an2*26.+vP.y*9.,vP.y*7.+vP.x*5.))*.6+nz(vec2(an2*60.+vP.y*16.,vP.y*15.))*.4;c*=.35+1.35*s;gH=s*1.5;}
  else if(t==6){float r=vU.x,a=vU.y*6.28318;float rib=.5+.5*cos(a*28.);vec3 k=c*(.6+.7*rib);gM=.25;gH=rib*.6;g=ds(abs(r-.95)-.05);g=max(g,ds(abs(r-.44)-.025));
    float n=14.;float s=(fract(vU.y*n)-.5)/n*6.283*.70;g=max(g,ds(length(vec2(s,r-.70))-.062));n=9.;s=(fract(vU.y*n)-.5)/n*6.283*.33;g=max(g,ds(length(vec2(s,r-.33))-.042));g=max(g,ds(r-.2));c=k;gH+=g;}
  else if(t==7){float s=nz(vec2(an2*7.,vP.y*2.))+.5*nz(vec2(an2*17.,vP.y*3.));c*=.72+.32*s;c*=.96+.04*sin(vP.y*620.);gH=s*.8;}
  else if(t==8){float y=vP.y*46.,n=20.;float u=an2/6.28318*n;float cy=mod(floor(y),12.);float z=abs(fract(u+.5*step(6.,cy))-.5)*2.;float v=abs(cy-(cy<6.?2.5:8.5))/3.;vec3 k=c;
    float in1=step(z*1.05+v*.9,.95);k=mix(k,cy<6.?RE:GR,in1);k=mix(k,YE,step(z*1.05+v*.9,.62));k=mix(k,cy<6.?NA:RE,step(z*1.05+v*.9,.3));if(cy==0.||cy==6.||cy==11.)k=mix(k,NA,.85);
    float co=abs(sin(y*3.14159));c=k*(.55+.5*co)*(.82+.25*abs(sin(u*30.)));gH=co*.8;}
  else if(t==9){float y=vU.y,n=vU.x;vec2 f=vec2(abs(fract(n)-.5),abs(y-.5));float d=f.x+f.y*.9;g=max(ln(d-.4,.035),ln(d-.25,.03));g=max(g,ds(d-.1));g=max(g,ds(.44-f.y));gH=-g;}
  else if(t==10){vec2 u=vec2(vU.x*18.,vU.y);vec2 f=vec2(fract(u.x)-.5,u.y-.5);float a=atan(f.y,f.x),r=length(f*vec2(1.,.9));float m=max(ln(r-.36,.05),ln(abs(f.x)-.5,.05));m=max(m,ds(abs(sin(a*4.))*.09-.03)*step(.17,r)*step(r,.32));c=mix(c,c*.16,m);float j=ds(r-.13);vec3 jw=mod(floor(u.x),3.)<1.?RE*1.6:mod(floor(u.x),3.)<2.?GR*1.4:vec3(.02,.09,.4);c=mix(c,jw,j);gM=.8*(1.-m)*(1.-j);gR=-.35*j;gH=-m*1.4+j;}
  else if(t==11){vec2 u=vec2((an.x>an.z?vP.z:vP.x)*15.,vP.y*24.);float row=floor(u.y);u.x+=mod(row,2.)*.5+hs(vec2(row,3.))*.3;vec2 f=fract(u);float m=max(step(f.y,.13),step(f.x,.07));c*=.72+.5*hs(floor(u));c*=.85+.3*nz(vP.xy*70.+vP.z*50.);c=mix(c,c*.35,m);gH=-m*1.2;}
  else if(t==12){float y=fract(vP.y*24.+.35*sin(an2*2.));c=mix(c,NA*.6,step(.58,y)*step(y,.9));gH=.6*sin(vP.y*150.);}
  else if(t==13){vec2 u=vec2(vU.x*4.,vU.y*7.);vec2 f=fract(u)-.5;f.x*=.8;g=ds(length(f)-.17);g=max(g,ds(abs(abs(vU.x-.5)-.44)-.045));g=max(g,ds(abs(vU.x-.5)-.02));}
  else if(t==14){float s=nz(vP.xy*95.+vP.z*70.);c*=.45+1.1*s;gH=s*3.;}
  else if(t==15){vec2 u=q*52.;float k=step(.5,fract(u.x+u.y))*.6+step(.5,fract(u.x-u.y))*.4;c=mix(c,CR*1.05,k*.75);}
  if(g>0.&&t!=9){c=mix(c,GO*(.8+.4*nz(vP.xy*160.)),g);gM=mix(gM,.75,g);if(t!=6)gH=g;}
  if(t==9){c=mix(c,CR*.9,g);}
}`).replace('#include <color_fragment>', '#include <color_fragment>\npat(diffuseColor.rgb);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(roughness,.36,smoothstep(0.,.7,gM))+gR,.1,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 ra=cross(sy,normal),rb=cross(normal,sx);float de=dot(sx,ra);float k=.0035;vec2 dh=clamp(vec2(dFdx(gH),dFdy(gH))*k,-.02,.02);vec3 gr=sign(de)*(dh.x*ra+dh.y*rb);normal=normalize(abs(de)*normal-gr);}`);
    }; return mt;
  };
  self.Sculpt = Sculpt;
})();
