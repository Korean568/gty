// 공통 도구: 수학 함수, 난수, 도형 합치기
'use strict';
const G = window.G = {};
THREE.ColorManagement.legacyMode = false;

G.S = 72;            // 교차로 사이 간격
G.HR = 8;            // 도로 반폭
G.EDGE = 302;        // 섬 가장자리
G.X = i => (i - 4) * G.S;
G.BRIDGES = [1, 4, 7];   // 다리가 있는 가로 도로
G.RIVER0 = 12; G.RIVER1 = 60;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const won = n => Math.round(n).toLocaleString('ko-KR') + '원';

// 도시를 항상 똑같이 만들기 위한 고정 난수
G.seeded = seed => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// 여러 도형을 하나로 합쳐서 그리기 횟수를 줄인다
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _v = new THREE.Vector3(),
  _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  quad(a, b, c, d, color, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    _c.set(color);
    const t = uv || [0, 0, 1, 0, 1, 1, 0, 1], P = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(P[i][0], P[i][1], P[i][2]); this.n.push(nx, ny, nz);
      this.c.push(_c.r, _c.g, _c.b); this.u.push(t[i * 2], t[i * 2 + 1]);
    }
    return this;
  }
  // 아래와 위의 크기가 다른 상자
  frustum(cx, y0, y1, wb, zb0, zb1, wt, zt0, zt1, color, noBottom) {
    const b = wb / 2, t = wt / 2, L = cx - b, R = cx + b, l = cx - t, r = cx + t;
    this.quad([L, y0, zb1], [R, y0, zb1], [r, y1, zt1], [l, y1, zt1], color);
    this.quad([R, y0, zb0], [L, y0, zb0], [l, y1, zt0], [r, y1, zt0], color);
    this.quad([R, y0, zb1], [R, y0, zb0], [r, y1, zt0], [r, y1, zt1], color);
    this.quad([L, y0, zb0], [L, y0, zb1], [l, y1, zt1], [l, y1, zt0], color);
    this.quad([l, y1, zt1], [r, y1, zt1], [r, y1, zt0], [l, y1, zt0], color);
    if (!noBottom) this.quad([L, y0, zb0], [R, y0, zb0], [R, y0, zb1], [L, y0, zb1], color);
    return this;
  }
  box(cx, cy, cz, w, h, d, color) {
    return this.frustum(cx, cy - h / 2, cy + h / 2, w, cz - d / 2, cz + d / 2, w, cz - d / 2, cz + d / 2, color);
  }
  // 바닥에 까는 사각형
  flat(x0, z0, x1, z1, y, color, uvScale) {
    const k = uvScale || 0;
    return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color,
      k ? [x0 / k, z1 / k, x1 / k, z1 / k, x1 / k, z0 / k, x0 / k, z0 / k] : null);
  }
  add(geom, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geom.index ? geom.toNonIndexed() : geom;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    _nm.getNormalMatrix(_m); _c.set(color);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    return this;
  }
  cyl(x, y, z, r, h, color, seg = 8, rTop = r, rx = 0, rz = 0) {
    return this.add(new THREE.CylinderGeometry(rTop, r, h, seg), color, x, y, z, rx, 0, rz);
  }
  ball(x, y, z, r, color, detail = 1, sy = 1) {
    return this.add(new THREE.IcosahedronGeometry(1, detail), color, x, y, z, 0, 0, 0, r, r * sy, r);
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2));
    return g;
  }
}
// 큰 도형을 구역별로 나눠서, 화면에 보이는 구역만 그리게 한다
Geo.prototype.split = function (size) {
  const M = new Map();
  for (let i = 0; i < this.p.length / 9; i++) {
    const q = i * 9, x = (this.p[q] + this.p[q + 3] + this.p[q + 6]) / 3, z = (this.p[q + 2] + this.p[q + 5] + this.p[q + 8]) / 3, k = Math.floor(x / size) + ',' + Math.floor(z / size);
    let g = M.get(k); if (!g) M.set(k, g = new Geo());
    for (let j = 0; j < 9; j++) { g.p.push(this.p[q + j]); g.n.push(this.n[q + j]); g.c.push(this.c[q + j]); }
    for (let j = 0; j < 6; j++) g.u.push(this.u[i * 6 + j]);
  }
  return [...M.values()].map(g => g.build());
};
G.canvas = (w, h, draw, repeat) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// 움직이지 않는 물체와의 충돌을 빨리 찾기 위한 격자
G.solids = {
  cell: 24, map: new Map(), stamp: 0,
  add(x0, z0, x1, z1, h, soft) {
    const o = { x0, z0, x1, z1, h, soft: !!soft, s: 0, off: false };
    for (let i = Math.floor(x0 / 24); i <= Math.floor(x1 / 24); i++)
      for (let j = Math.floor(z0 / 24); j <= Math.floor(z1 / 24); j++) {
        const k = i * 1000 + j; let a = this.map.get(k); if (!a) this.map.set(k, a = []); a.push(o);
      }
    return o;
  },
  query(x0, z0, x1, z1, out) {
    out.length = 0; const st = ++this.stamp;
    for (let i = Math.floor(x0 / 24); i <= Math.floor(x1 / 24); i++)
      for (let j = Math.floor(z0 / 24); j <= Math.floor(z1 / 24); j++) {
        const a = this.map.get(i * 1000 + j); if (!a) continue;
        for (const o of a) if (o.s !== st && !o.off) { o.s = st; if (o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1) out.push(o); }
      }
    return out;
  },
  _r: [],
  // 선분이 처음 부딪히는 위치(0~1), 없으면 1
  ray(ax, ay, az, bx, by, bz) {
    const L = this.query(Math.min(ax, bx) - .01, Math.min(az, bz) - .01, Math.max(ax, bx) + .01, Math.max(az, bz) + .01, this._r);
    const dx = bx - ax, dy = by - ay, dz = bz - az; let best = 1;
    for (const o of L) {
      if (o.soft) continue;
      let t0 = 0, t1 = best, ok = true;
      for (const [p, d, lo, hi] of [[ax, dx, o.x0, o.x1], [az, dz, o.z0, o.z1], [ay, dy, 0, o.h]]) {
        if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { ok = false; break; } }
        else { let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) { ok = false; break; } }
      }
      if (ok && t0 < best) best = t0;
    }
    return best;
  },
  sees(ax, az, bx, bz) { return this.ray(ax, 1.6, az, bx, 1.6, bz) >= 1; }
};

// 땅 높이와 물 위인지 여부
G.onBridge = z => { for (const j of G.BRIDGES) if (Math.abs(z - G.X(j)) < 10) return true; return false; };
G.overWater = (x, z) => Math.abs(x) > 304 || Math.abs(z) > 304 || (x > G.RIVER0 && x < G.RIVER1 && !G.onBridge(z));
G.ground = (x, z) => {
  if (Math.abs(x) > 296 || Math.abs(z) > 296) return .15;
  if (x > 8 && x < 64) return G.onBridge(z) && Math.abs(z - G.X(Math.round(z / 72) + 4)) < 8 ? 0 : (x < 12 || x > 60 || G.onBridge(z)) ? .15 : -1.3;
  const u = ((x % 72) + 72) % 72, w = ((z % 72) + 72) % 72;
  return u > 8 && u < 64 && w > 8 && w < 64 ? .15 : 0;
};

// 도로 연결망
G.hasEdge = (i, j, k, l) => {
  if (k < 0 || l < 0 || k > 8 || l > 8) return false;
  return !(j === l && Math.min(i, k) === 4 && !G.BRIDGES.includes(j));
};
G.DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
G.neighbors = (i, j) => G.DIRS.map(d => [i + d[0], j + d[1]]).filter(n => G.hasEdge(i, j, n[0], n[1]));
G.nearNode = (x, z) => {
  let i = clamp(Math.round(x / 72) + 4, 0, 8), j = clamp(Math.round(z / 72) + 4, 0, 8);
  if (x > 12 && x < 60) { // 강 위라면 가장 가까운 다리의 교차로
    j = G.BRIDGES.reduce((a, b) => Math.abs(G.X(b) - z) < Math.abs(G.X(a) - z) ? b : a); i = x < 36 ? 4 : 5;
  }
  return [i, j];
};
// 넓이 우선 탐색으로 길 찾기 (교차로 목록)
G.route = (a, b) => {
  const id = n => n[0] * 9 + n[1], prev = new Int16Array(81).fill(-1), Q = [id(b)]; prev[id(b)] = id(b);
  for (let q = 0; q < Q.length; q++) {
    const c = Q[q]; if (c === id(a)) break;
    for (const n of G.neighbors(Math.floor(c / 9), c % 9)) if (prev[id(n)] < 0) { prev[id(n)] = c; Q.push(id(n)); }
  }
  const out = [a]; let c = id(a); while (c !== id(b)) { c = prev[c]; if (c < 0) break; out.push([Math.floor(c / 9), c % 9]); }
  return out;
};
// 신호등: 20초 주기
G.signal = (axis, t) => { t = (t + (axis === 'x' ? 10 : 0)) % 20; return t < 8 ? 'g' : t < 10 ? 'y' : 'r'; };
