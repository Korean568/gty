// 차량 물리, 충돌, 교통 흐름
'use strict';
(() => {
  G.cars = []; const COLORS = ['#f4efe6', '#2f3b46', '#8d99a3', '#c8553d', '#2a7f8e', '#e9b44c', '#5b7f5a', '#7a4b63', '#dfe6e9', '#38618c'];
  let uid = 1;
  G.spawnCar = (type, x, z, h, o = {}) => {
    const T = G.VT[type], c = { id: uid++, type, T, x, z, y: G.ground(x, z), h, vx: 0, vz: 0, w: 0, steer: 0, thr: 0, hand: false, hp: T.hp, driver: null, hit: 0, roll: 0, pitch: 0, wheelRot: 0, wheelTurn: 0, splats: [], color: type === 'police' ? '#f4f6f6' : type === 'taxi' ? '#f08a3c' : type === 'bus' ? pick(['#3d9970', '#3a86c8']) : type === 'scooter' ? '#3ddbd0' : pick(COLORS), nitro: 0, ...o };
    const n = T.bike ? 1 : T.L > 7 ? 4 : 3, r = T.bike ? .55 : T.W / 2; c.circ = []; for (let i = 0; i < n; i++) c.circ.push(n === 1 ? 0 : lerp(-T.L / 2 + r, T.L / 2 - r, i / (n - 1))); c.cr = r; c.I = T.m * (T.L * T.L + T.W * T.W) / 12;
    G.cars.push(c); return c;
  };
  G.removeCar = c => { const i = G.cars.indexOf(c); if (i >= 0) G.cars.splice(i, 1); c.gone = true; if (c.spot) { c.spot.used = false; c.spot = null; } };
  const maxCurv = (c, f) => c.T.c0 / (1 + f * f / 75);
  G.fwd = c => c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
  G.speed = c => Math.hypot(c.vx, c.vz);

  G.damageCar = (c, d, byPlayer) => {
    if (c.dead || c.god) return; if (c === G.player.car) d *= .65; c.hp -= d; if (byPlayer) c.byPlayer = true;
    if (c === G.player.car && G.mission && G.mission.onDamage) G.mission.onDamage(d);
    if (c.hp <= 0 && !c.fire) { c.fire = 4; c.hp = 0; if (c === G.player.car) G.toast('차에 불이 났어요! E를 눌러 내리세요', 'bad'); }
  };
  G.explode = c => {
    c.dead = true; c.deadT = 14; c.fire = 0; const d = dist2(c.x, c.z, G.player.x, G.player.z);
    G.burst(c.x, 1, c.z, 34, { c: ['#ffb03a', '#ff7a3a', '#ffe08a'], speed: 11, up: 9, r: .7, life: .8, fire: true }); G.burst(c.x, 1.4, c.z, 22, { c: ['#4a4643', '#6b6560'], speed: 5, up: 6, r: .9, life: 2, grow: 1.4 }); G.burst(c.x, 1, c.z, 20, { c: [c.color, '#333'], speed: 12, up: 11, r: .2, g: 16, life: 1.6 });
    G.sfx('boom', d); G.shake(clamp(30 / (d + 6), 0, 2)); c.driver = c.driver === 'player' ? c.driver : null;
    if (G.player.car === c) { G.leaveCar(true); G.hurt(55); }
    else if (d < 8) { G.knock(G.player, (G.player.x - c.x) / d * 8, (G.player.z - c.z) / d * 8); G.hurt(40 * (1 - d / 9)); }
    for (const p of G.peds) { const e = dist2(p.x, p.z, c.x, c.z); if (e < 9) G.knock(p, (p.x - c.x) / (e + .1) * 8, (p.z - c.z) / (e + .1) * 8); else if (e < 45) G.scare(p, c.x, c.z); }
    for (const o of G.cars) if (o !== c && !o.dead) { const e = dist2(o.x, o.z, c.x, c.z); if (e < 9) { o.vx += (o.x - c.x) / e * 7; o.vz += (o.z - c.z) / e * 7; o.hit = 1.5; G.damageCar(o, 45); } }
    if (c.byPlayer) G.crime(1, c.x, c.z);
  };

  const near = [], R = G.solids;
  function hitStatic(c) {
    const r = c.T.L / 2 + 1; R.query(c.x - r, c.z - r, c.x + r, c.z + r, near); if (!near.length) return;
    for (const off of c.circ) for (const o of near) {
      if (o.off) continue; const rx = Math.sin(c.h) * off, rz = Math.cos(c.h) * off, px = c.x + rx, pz = c.z + rz, qx = clamp(px, o.x0, o.x1), qz = clamp(pz, o.z0, o.z1); let nx = px - qx, nz = pz - qz, d = Math.hypot(nx, nz);
      if (d >= c.cr) continue;
      const sp = G.speed(c);
      if (o.prop && sp > 4) { knockProp(o, c); continue; }
      let pen; if (d < 1e-4) { const a = [px - o.x0, o.x1 - px, pz - o.z0, o.z1 - pz], m = a.indexOf(Math.min(...a)); nx = [-1, 1, 0, 0][m]; nz = [0, 0, -1, 1][m]; pen = a[m] + c.cr; } else { nx /= d; nz /= d; pen = c.cr - d; }
      c.x += nx * pen; c.z += nz * pen;
      const vn = (c.vx + c.w * rz) * nx + (c.vz - c.w * rx) * nz; if (vn >= 0) continue;
      const rn = rz * nx - rx * nz, j = -1.25 * vn / (1 / c.T.m + rn * rn / c.I); c.vx += j * nx / c.T.m; c.vz += j * nz / c.T.m; c.w = clamp(c.w + j * rn / c.I, -4, 4);
      if (vn < -5) { impact(c, -vn, px - nx * c.cr, pz - nz * c.cr); G.damageCar(c, (-vn - 4) * 1.7, c.driver === 'player'); if (c.driver !== 'player' && c.driver !== 'cop') c.hit = .6; }
    }
  }
  function impact(c, v, x, z) { const d = dist2(c.x, c.z, G.cam.x, G.cam.z); if (d > 90) return; G.burst(x, .7, z, Math.min(12, v | 0), { c: ['#ffd98a', '#fff3cf'], speed: 6, up: 5, r: .07, g: 12, life: .5, fire: true }); G.sfx('crash', d, clamp(v / 18, .2, 1)); if (c === G.player.car) G.shake(clamp(v / 22, 0, 1.2)); }
  const flying = [];
  function knockProp(o, c) {
    const p = o.prop; o.off = true; const s = G.speed(c); flying.push({ p, o, x: p.x, y: p.y, z: p.z, vx: c.vx * .8, vz: c.vz * .8, vy: 2 + s * .16, ax: rnd(-3, 3), rx: 0, t: 0 }); c.vx *= .9; c.vz *= .9; G.damageCar(c, 1.5); G.sfx('clang', dist2(p.x, p.z, G.cam.x, G.cam.z), .6);
    if (p.kind === 'vend') G.burst(p.x, 1, p.z, 12, { c: ['#d1495b', '#3d9970', '#3a86c8', '#f2c14e'], speed: 5, up: 6, g: 14, r: .12, life: 1.6 }); if (p.kind === 'planter') G.burst(p.x, .7, p.z, 12, { c: ['#d1495b', '#f2c14e', '#5d8f4a'], speed: 4, up: 5, g: 10, r: .13, life: 1.3 });
    if (p.kind === 'lamp') { const z = new THREE.Matrix4().makeScale(0, 0, 0); G.lampGlow.setMatrixAt(p.gi, z); G.lampGlow.instanceMatrix.needsUpdate = true; G.lampHeads.setMatrixAt(p.gi, z); G.lampHeads.instanceMatrix.needsUpdate = true; }
  }
  const O = new THREE.Object3D();
  G.stepProps = dt => { for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt; f.vy -= 18 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.rx += f.ax * dt; if (f.y < .15) { f.y = .15; f.vy *= -.3; f.vx *= .8; f.vz *= .8; f.ax *= .7; f.rx = lerp(f.rx, Math.PI / 2 * Math.sign(f.rx || 1), .2); }
      const end = f.t > 9; O.position.set(f.x, f.y, f.z); O.rotation.set(f.rx, f.p.ry, 0); O.scale.setScalar(end ? 0 : f.p.s); O.updateMatrix(); f.p.im.setMatrixAt(f.p.i, O.matrix); f.p.im.instanceMatrix.needsUpdate = true; if (end) flying.splice(i, 1); } };

  function carPair(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, lim = (a.T.L + b.T.L) / 2 + .5; if (dx * dx + dz * dz > lim * lim) return;
    for (const p of a.circ) for (const q of b.circ) {
      const ax = Math.sin(a.h) * p, az = Math.cos(a.h) * p, bx = Math.sin(b.h) * q, bz = Math.cos(b.h) * q; let nx = b.x + bx - a.x - ax, nz = b.z + bz - a.z - az, d = Math.hypot(nx, nz), rr = a.cr + b.cr; if (d >= rr || d < 1e-4) continue;
      nx /= d; nz /= d; const ma = a.T.m, mb = b.T.m, k = (rr - d) / (ma + mb); a.x -= nx * k * mb; a.z -= nz * k * mb; b.x += nx * k * ma; b.z += nz * k * ma;
      const vn = (b.vx + b.w * bz - a.vx - a.w * az) * nx + (b.vz - b.w * bx - a.vz + a.w * ax) * nz; if (vn >= 0) continue;
      const ra = az * nx - ax * nz, rb = bz * nx - bx * nz, j = -1.3 * vn / (1 / ma + 1 / mb + ra * ra / a.I + rb * rb / b.I);
      a.vx -= j * nx / ma; a.vz -= j * nz / ma; a.w = clamp(a.w - j * ra / a.I, -4, 4); b.vx += j * nx / mb; b.vz += j * nz / mb; b.w = clamp(b.w + j * rb / b.I, -4, 4);
      if (vn < -3) {
        const me = a.driver === 'player' ? a : b.driver === 'player' ? b : null, o = me === a ? b : a; impact(me || a, -vn, a.x + ax + nx * a.cr, a.z + az + nz * a.cr);
        G.damageCar(a, (-vn - 2) * 1.5 * mb / (ma + mb) * 1.4, !!me); G.damageCar(b, (-vn - 2) * 1.5 * ma / (ma + mb) * 1.4, !!me);
        for (const c of [a, b]) if (c.driver === 'ai') { c.hit = 1.3; c.angry = 2; }
        if (me) { if (o.type === 'police' && vn < -6) G.crime(.5, o.x, o.z); else if (o.driver === 'ai' && vn < -9) G.crime(.25, o.x, o.z); if (o.driver === 'ai' && Math.random() < .5) G.say(o, pick(['내 차!', '조심해요!', '보험 불러요!', '아이고!'])); }
      }
    }
  }

  function physics(c, dt) {
    const T = c.T, s = Math.sin(c.h), k = Math.cos(c.h); let f = c.vx * s + c.vz * k, l = c.vx * k - c.vz * s; // l: 왼쪽(+x일 때) 미끄러짐
    const water = G.overWater(c.x, c.z); let a = 0;
    if (!c.dead && !c.stun) { if (c.thr > 0) a = f < -.5 ? 20 : T.pow * c.thr * (c.boost || 1) * Math.max(0, 1 - f / (T.max * (c.boost || 1))); else if (c.thr < 0) a = f > .6 ? -20 * -c.thr : -7 * -c.thr * Math.max(0, 1 + f / 9); }
    f += a * dt; const drag = c.thr || Math.abs(f) > 26 ? .08 : .7; f -= f * drag * dt; if (!c.driver || c.dead) f = damp(f, 0, 2.2, dt); if (c.hand || c.stun) f -= Math.sign(f) * Math.min(Math.abs(f), 9 * dt);
    const slip = Math.abs(l), grip = (c.hand ? 1.5 : slip > 7 ? T.grip * .5 : T.grip); l *= Math.exp(-grip * dt);
    const tw = c.steer * maxCurv(c, Math.abs(f)) * f * (c.hand ? 1.75 : 1); c.w = damp(c.w, tw, c.hit > 0 ? 2 : 9, dt); c.h += c.w * dt;
    const s2 = Math.sin(c.h), k2 = Math.cos(c.h), vx = f * s + l * k, vz = f * k - l * s; c.vx = vx; c.vz = vz; void s2; void k2;
    c.x += vx * dt; c.z += vz * dt; c.slip = slip; c.f = f;
    c.x = clamp(c.x, -G.EDGE, G.EDGE); c.z = clamp(c.z, -G.EDGE, G.EDGE); c.y = water ? c.y : damp(c.y, G.ground(c.x, c.z), 14, dt);
    c.wheelRot += f / T.wr * dt; c.wheelTurn = damp(c.wheelTurn, c.steer * .5, 12, dt); const tr = T.bike ? -c.w * Math.min(Math.abs(f), 14) * .045 : clamp(c.w * f * .006, -.09, .09); c.roll = damp(c.roll, tr, 7, dt); c.pitch = damp(c.pitch, clamp(-a * .0032, -.06, .06), 6, dt);
    if (slip > 3.6 && Math.abs(f) > 3 || c.hand && Math.abs(f) > 6) { c.sk = (c.sk || 0) + dt; if (c.sk > .035 && dist2(c.x, c.z, G.cam.x, G.cam.z) < 80) { c.sk = 0; for (const w of T.wheels) if (w[1] < 0) { const x = c.x + s * w[1] + k * w[0], z = c.z + k * w[1] - s * w[0]; G.skid(x, z, Math.atan2(vx, vz)); if (Math.random() < .35) G.puff(x, .2, z, { c: '#d9d9d6', r: .22, grow: 2, vy: .7, life: .6 }); } } c.squeal = 1; } else c.squeal = 0;
    if (!c.dead && c.hp < c.T.hp * .4 && Math.random() < dt * 9) { const q = T.L / 2 - .6; G.puff(c.x + s * q, 1, c.z + k * q, { c: c.hp < c.T.hp * .2 ? '#4a4643' : '#a7a39c', r: .25, grow: 2.4, vy: 1.8, life: 1.1 }); }
    if (c.fire > 0) { c.fire -= dt; if (Math.random() < dt * 30) G.puff(c.x + s * (T.L / 2 - .7) + rnd(-.4, .4), .9, c.z + k * (T.L / 2 - .7) + rnd(-.4, .4), { c: pick(['#ffb03a', '#ff7a3a', '#ffe08a']), r: .32, vy: 2.6, life: .5, fire: true }); if (c.fire <= 0) G.explode(c); }
    if (c.dead) { c.deadT -= dt; if (c.deadT < 0 && c !== G.player.car) G.removeCar(c); }
    c.hit = Math.max(0, c.hit - dt); c.stun = Math.max(0, (c.stun || 0) - dt);
  }

  // ---------- 교통 ----------
  const lane = 3.2;
  G.setEdge = (c, A, B, t0) => { const dx = B[0] - A[0], dz = B[1] - A[1], rx = -dz, rz = dx, ax = G.X(A[0]) + rx * lane, az = G.X(A[1]) + rz * lane; c.path = []; for (let t = t0; t < 58; t += 9) c.path.push({ x: ax + dx * t, z: az + dz * t }); c.path.push({ x: ax + dx * 59, z: az + dz * 59 }); c.A = A; c.B = B; c.dir = [dx, dz]; c.stopAt = { x: ax + dx * 58.4, z: az + dz * 58.4, lit: G.neighbors(...B).length > 2 }; };
  function nextEdge(c) {
    const { A, B } = c, opt = G.neighbors(...B).filter(n => n[0] !== A[0] || n[1] !== A[1]), N = opt.length ? pick(opt) : A, d1 = c.dir, d2 = [N[0] - B[0], N[1] - B[1]], bx = G.X(B[0]), bz = G.X(B[1]), r1 = [-d1[1], d1[0]], r2 = [-d2[1], d2[0]], st = d1[0] === d2[0] && d1[1] === d2[1];
    const p0 = [bx + r1[0] * lane - d1[0] * 11, bz + r1[1] * lane - d1[1] * 11], p2 = [bx + r2[0] * lane + d2[0] * 11, bz + r2[1] * lane + d2[1] * 11], p1 = [bx + (r1[0] + r2[0]) * lane, bz + (r1[1] + r2[1]) * lane], old = c.path;
    G.setEdge(c, B, N, 13); const mid = []; if (!st) for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; mid.push({ x: u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], z: u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], slow: true }); } c.path = [...old, ...mid, ...c.path];
  }
  // 앞이 막혔는지: 앞 물체까지의 거리
  G.gapAhead = (c, range) => { const s = Math.sin(c.h), k = Math.cos(c.h); let g = range; const chk = (x, z, r, l) => { const dx = x - c.x, dz = z - c.z, f = dx * s + dz * k; if (f < 0 || f > range + 6) return; if (Math.abs(dx * k - dz * s) < c.T.W / 2 + r) g = Math.min(g, f - c.T.L / 2 - l); };
    for (const o of G.cars) if (o !== c && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 34) { const al = Math.abs(Math.cos(o.h - c.h)); chk(o.x, o.z, lerp(o.T.L, o.T.W, al) / 2 + .15, lerp(o.T.W, o.T.L, al) / 2); }
    for (const p of G.peds) if (Math.abs(p.x - c.x) + Math.abs(p.z - c.z) < 24 && !p.fall) chk(p.x, p.z, .5, .4); if (!G.player.car) chk(G.player.x, G.player.z, .5, .4); return g; };
  G.follow = (c, tx, tz) => { const dx = tx - c.x, dz = tz - c.z, a = angDiff(c.h, Math.atan2(dx, dz)), d = Math.max(2.5, Math.hypot(dx, dz)); c.steer = clamp((2 * Math.sin(clamp(a, -1.5, 1.5)) / d) / maxCurv(c, Math.abs(c.f || 0)), -1, 1); return a; };
  function drive(c, dt) {
    if (c.hit > 0) { c.thr = 0; c.steer = 0; c.hand = true; return; } c.hand = false;
    if (c.back > 0) { // 벽에 막혔을 때: 뒤로 뺀 다음 가까운 길로 다시 들어간다
      c.back -= dt; c.thr = -1; c.steer = c.backS; if (c.back <= 0) { const n = G.nearNode(c.x, c.z); c.stopAt = null; G.setEdge(c, n, G.neighbors(...n).reduce((a, b) => dist2(c.x, c.z, G.X(b[0]), G.X(b[1])) < dist2(c.x, c.z, G.X(a[0]), G.X(a[1])) ? b : a), 13); } return;
    }
    if (c.path.length < 4) nextEdge(c);
    const s = Math.sin(c.h), k = Math.cos(c.h); while (c.path.length > 1) { const p = c.path[0], f = (p.x - c.x) * s + (p.z - c.z) * k; if (f < 2.2 || dist2(p.x, p.z, c.x, c.z) < 3) c.path.shift(); else break; }
    const p = c.path[0]; G.follow(c, p.x, p.z); let want = c.flee ? (c.fleeV || 24) : c.cruise; for (let i = 0; i < Math.min(3, c.path.length); i++) if (c.path[i].slow) want = Math.min(want, i ? 7.5 : 5.5);
    let gap = c.blocked > 5 ? 30 : G.gapAhead(c, 26); if (gap < 26) want = Math.min(want, Math.sqrt(Math.max(0, gap - 1.6) * 7));
    const st = c.lit || c.stopAt; // 신호: 지금 가고 있는 길 끝의 정지선
    for (const q of [c.prevStop, c.stopAt]) if (q && q.lit && !c.flee) { const r = (q.x - c.x) * q.d[0] + (q.z - c.z) * q.d[1] - c.T.L / 2, side = Math.abs((q.x - c.x) * q.d[1] - (q.z - c.z) * q.d[0]); if (r > -.8 && r < 30 && side < 2.5 && G.signal(q.d[0] ? 'x' : 'z', G.time) !== 'g' && !(G.signal(q.d[0] ? 'x' : 'z', G.time) === 'y' && r < 7)) want = Math.min(want, Math.sqrt(Math.max(0, r - .3) * 7)); } void st;
    const f = c.f || 0; if (want > 2.5 && Math.abs(f) < .6) { c.lost = (c.lost || 0) + dt; if (c.lost > 2.5 && !(c.backN > c.lost)) { c.back = 1.3; c.backS = -Math.sign(c.steer || 1); c.backN = c.lost + 2.5; } } else if (f > 3) { c.lost = Math.max(0, (c.lost || 0) - dt); if (!c.lost) c.backN = 0; }
    c.thr = clamp((want - f) * .6, -1, 1); if (want < .4 && f < .6) { c.thr = 0; c.vx *= .8; c.vz *= .8; } c.blocked = gap < 2.4 && f < .5 ? (c.blocked || 0) + dt : Math.max(0, (c.blocked || 0) - dt * 2);
    if (c.blocked > 3 && Math.random() < dt * .3) G.sfx('horn', dist2(c.x, c.z, G.cam.x, G.cam.z), .5); if (c.flee > 0) c.flee -= dt; else c.flee = 0;
  }
  const _se = G.setEdge; G.setEdge = (c, A, B, t) => { c.prevStop = c.stopAt; _se(c, A, B, t); c.stopAt.d = c.dir; };
  const TYPES = ['sedan', 'sedan', 'hatch', 'hatch', 'taxi', 'taxi', 'truck', 'bus', 'sport', 'scooter', 'sedan'];
  G.spawnTraffic = (min, max) => { for (let k = 0; k < 14; k++) { const i = Math.floor(rnd(9)), j = Math.floor(rnd(9)), n = pick(G.neighbors(i, j)), t = rnd(15, 45), dx = n[0] - i, dz = n[1] - j, x = G.X(i) + dx * t - dz * lane, z = G.X(j) + dz * t + dx * lane, d = dist2(x, z, G.player.x, G.player.z); if (d < min || d > max || G.cars.some(c => dist2(c.x, c.z, x, z) < 11) || G.inView(x, z, 190)) continue;
      const c = G.spawnCar(pick(TYPES), x, z, Math.atan2(dx, dz), { driver: 'ai', cruise: rnd(9.5, 14) }); if (c.type === 'scooter') { c.color = pick(COLORS); c.rider = G.look(); } G.setEdge(c, [i, j], n, t + 5); c.vx = dx * 8; c.vz = dz * 8; return c; } };
  G.stepCars = dt => {
    const P = G.player; for (const c of [...G.cars]) { if (c.driver === 'ai' && !c.dead) drive(c, dt); else if (!c.driver) { c.thr = 0; c.steer = 0; c.hand = false; } else if (c.driver === 'cop' || c.driver === 'ram') G.stepCop(c, dt); physics(c, dt); hitStatic(c); }
    for (let i = 0; i < G.cars.length; i++) for (let j = i + 1; j < G.cars.length; j++) carPair(G.cars[i], G.cars[j]);
    // 사람과 부딪힘
    for (const c of G.cars) { const sp = G.speed(c), s = Math.sin(c.h), k = Math.cos(c.h), hw = c.T.W / 2 + .3, hl = c.T.L / 2 + .3; const each = (p, me) => { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6 || p.y > c.T.H) return; const f = dx * s + dz * k, l = dx * k - dz * s; if (Math.abs(f) > hl || Math.abs(l) > hw) return;
        if (sp > 4 && !(p.fall > .3) && !(p.safe > 0)) { G.knock(p, c.vx * .7, c.vz * .7); G.sfx('thud', dist2(p.x, p.z, G.cam.x, G.cam.z), .8); if (me) G.hurt(sp * 1.5); else if (c.driver === 'player') { G.crime(p.cop ? 1 : .6, p.x, p.z); G.say(p, pick(['아야!', '으악!', '운전 똑바로 해요!', '내 허리!'])); } return; }
        if (p.fall > .3) return; const pl = hw - Math.abs(l), pf = hl - Math.abs(f); if (pl < pf) { const q = pl * Math.sign(l || 1); p.x += k * q; p.z -= s * q; } else { const q = pf * Math.sign(f || 1); p.x += s * q; p.z += k * q; } };
      for (const p of G.peds) each(p, false); if (!P.car) each(P, true); }
  };
  // 화면에 보이는 자리인지 (건물 뒤는 안 보이는 것으로 친다). 보이는 곳에서는 차와 사람이 생기거나 사라지지 않게 한다
  G.inView = (x, z, far) => { if (G.boot) return false; const dx = x - G.cam.x, dz = z - G.cam.z, d = Math.hypot(dx, dz); return d < 16 || d < far && dx * Math.sin(G.yaw) + dz * Math.cos(G.yaw) > d * .4 && G.solids.sees(G.cam.x, G.cam.z, x, z); };
  // 플레이어 주변에만 차를 유지한다
  let tick = 0; G.population = dt => {
    tick -= dt; if (tick > 0) return; tick = .35; const P = G.player, q = G.opt.density; let n = 0;
    for (const c of [...G.cars]) { if (c === P.car || c.keep) continue; const d = dist2(c.x, c.z, P.x, P.z); if (c.driver === 'ai') { n++; if (d > 225 || (d > 190 || c.blocked > 14 || c.lost > 5) && !G.inView(c.x, c.z, 190)) { G.removeCar(c); n--; } } else if (!c.driver && d > 200) G.removeCar(c); }
    for (let k = 0; k < 3 && n < 28 * q; k++, n++) G.spawnTraffic(G.boot ? 20 : 95, G.boot ? 175 : 205);
    for (const s of G.parking) if (!s.used) { const d = dist2(s.x, s.z, P.x, P.z); if (d < 150 && (G.boot || d > 60)) { if (G.cars.some(c => dist2(c.x, c.z, s.x, s.z) < 6) || G.inView(s.x, s.z, 190)) continue; s.used = true; const c = G.spawnCar(pick(['sedan', 'hatch', 'hatch', 'sport', 'truck', 'sedan', 'scooter']), s.x, s.z, s.h, { spot: s }); if (c.type === 'scooter') c.color = pick(COLORS); } }
  };
})();
