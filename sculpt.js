// Digital clay: blends simple shapes into one smooth body, then turns it into a mesh (surface nets).
// Hard details (crowns, spears, towers) are ordinary THREE geometry added with add().
(function () {
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  class Sculpt {
    constructor(cell) { this.cell = cell || .021; this.pr = []; this.hard = []; }
    // o: k = blend softness, m = mirror left/right, sub = carve away, fur = [depth, frequency]
    _p(t, f, lo, hi, o = {}) {
      if (o.m) { const g = f; f = (x, y, z) => g(x < 0 ? -x : x, y, z); const X = Math.max(Math.abs(lo[0]), Math.abs(hi[0])); lo = [-X, lo[1], lo[2]]; hi = [X, hi[1], hi[2]]; }
      if (o.fur) { const g = f, [a, q] = o.fur; f = (x, y, z) => g(x, y, z) + a * Math.sin(x * q + Math.sin(y * q * .5) * 1.3) * Math.sin(z * q + y * q * .35); }
      this.pr.push({ t, f, lo, hi, k: o.k === undefined ? .04 : o.k, sub: o.sub }); return this;
    }
    cone(t, a, b, ra, rb, o) {
      const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, L = dx * dx + dy * dy + dz * dz || 1e-9, r = Math.max(ra, rb);
      return this._p(t, (x, y, z) => { x -= ax; y -= ay; z -= az; const h = cl((x * dx + y * dy + z * dz) / L, 0, 1), u = x - h * dx, v = y - h * dy, w = z - h * dz; return Math.sqrt(u * u + v * v + w * w) - ra - (rb - ra) * h; },
        [0, 1, 2].map(i => Math.min(a[i], b[i]) - r), [0, 1, 2].map(i => Math.max(a[i], b[i]) + r), o);
    }
    chain(t, pts, r, o) { for (let i = 1; i < pts.length; i++) this.cone(t, pts[i - 1], pts[i], r[i - 1], r[i], i > 1 ? { ...o, k: .012 } : o); return this; }
    ball(t, c, r, o = {}) {
      const [cx, cy, cz] = c, [a, b, d] = r.length ? r : [r, r, r], s = Math.sin(o.rx || 0), q = Math.cos(o.rx || 0), sz = Math.sin(o.rz || 0), cz2 = Math.cos(o.rz || 0), M = Math.max(a, b, d);
      return this._p(t, (x, y, z) => { x -= cx; y -= cy; z -= cz; if (o.rz) { const n = x * cz2 + y * sz; y = y * cz2 - x * sz; x = n; } if (o.rx) { const n = y * q + z * s; z = z * q - y * s; y = n; }
        const k0 = Math.sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (d * d)), k1 = Math.sqrt(x * x / (a * a * a * a) + y * y / (b * b * b * b) + z * z / (d * d * d * d)); return k1 < 1e-6 ? -Math.min(a, b, d) : k0 * (k0 - 1) / k1; },
        [cx - M, cy - M, cz - M], [cx + M, cy + M, cz + M], o);
    }
    add(geo, tag, pos = [0, 0, 0], rot = [0, 0, 0], scl = 1) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), scl.length ? new THREE.Vector3(...scl) : new THREE.Vector3(scl, scl, scl));
      this.hard.push({ geo, tag, m }); return this;
    }
    d(x, y, z) { let d = 1e3; for (const p of this.pr) { const q = p.f(x, y, z), k = p.k; if (p.sub) { const h = cl(.5 - .5 * (d + q) / k, 0, 1); d = d + (-q - d) * h + k * h * (1 - h); } else if (q < d + k || k === 0) { if (k === 0) { d = Math.min(d, q); continue; } const h = cl(.5 + .5 * (d - q) / k, 0, 1); d = d + (q - d) * h - k * h * (1 - h); } } return d; }
    tagAt(x, y, z) { let d = 1e3, t = 'main'; for (const p of this.pr) { if (p.sub) continue; const q = p.f(x, y, z); if (q < d) { d = q; t = p.t; } } return t; }
    // returns arrays plus a tag per vertex, so each side can be coloured from one mesh
    mesh() {
      const pos = [], nor = [], tag = [], ao = [], idx = [];
      if (this.pr.length) {
        const c = this.cell, lo = [9, 9, 9], hi = [-9, -9, -9];
        for (const p of this.pr) if (!p.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.lo[i]); hi[i] = Math.max(hi[i], p.hi[i]); }
        for (let i = 0; i < 3; i++) { lo[i] -= c * 2.5; hi[i] += c * 2.5; } lo[1] = Math.max(lo[1], .02);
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
          I[i] = pos.length / 3; pos.push(px, py, pz); nor.push(g[0], g[1], g[2]); ao.push(cl(.3 + .35 * o1 + .35 * o2, .28, 1)); tag.push(this.tagAt(px, py, pz));
        }
        const quad = (a, b, d2, e2, flip) => { if (a < 0 || b < 0 || d2 < 0 || e2 < 0) return; flip ? idx.push(a, d2, b, b, d2, e2) : idx.push(a, b, d2, b, e2, d2); };
        for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
          const i = x + nx * (y + ny * z), s = V[i] < 0;
          if (s !== V[i + sx] < 0) quad(I[i - sy - sz], I[i - sz], I[i - sy], I[i], !s);
          if (s !== V[i + sy] < 0) quad(I[i - sx - sz], I[i - sx], I[i - sz], I[i], !s);
          if (s !== V[i + sz] < 0) quad(I[i - sx - sy], I[i - sy], I[i - sx], I[i], !s);
        }
      }
      const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const h of this.hard) {
        const p = h.geo.attributes.position, q = h.geo.attributes.normal, u = h.geo.attributes.uv, o = pos.length / 3; nm.getNormalMatrix(h.m);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = typeof h.tag === 'function' ? h.tag(v.x, v.y, v.z, u ? u.getX(i) : 0, u ? u.getY(i) : 0) : h.tag; v.applyMatrix4(h.m); pos.push(v.x, v.y, v.z); ao.push(cl(.62 + v.y * 1.1, .62, 1)); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); tag.push(t); }
        const flip = h.m.determinant() < 0, ix = h.geo.index ? h.geo.index.array : Array.from({ length: p.count }, (_, i) => i);
        for (let i = 0; i < ix.length; i += 3) flip ? idx.push(ix[i] + o, ix[i + 2] + o, ix[i + 1] + o) : idx.push(ix[i] + o, ix[i + 1] + o, ix[i + 2] + o);
      }
      return { pos: new Float32Array(pos), nor: new Float32Array(nor), ao, tag, idx: new Uint32Array(idx) };
    }
  }
  const METAL = { gold: 1, brass: .9 }, C = {};
  Sculpt.geometry = (m, pal) => {
    const n = m.tag.length, col = new Float32Array(n * 3), met = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = m.tag[i], hex = pal[t] || pal.main, c = C[hex] || (C[hex] = new THREE.Color(hex).convertSRGBToLinear()), g = m.ao[i] * (1 + .05 * Math.sin(m.pos[i * 3] * 61 + m.pos[i * 3 + 1] * 47 + m.pos[i * 3 + 2] * 53)); col[i * 3] = c.r * g; col[i * 3 + 1] = c.g * g; col[i * 3 + 2] = c.b * g; met[i] = METAL[t] || 0; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aM', new THREE.BufferAttribute(met, 1)); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  };
  self.Sculpt = Sculpt;
})();
