// 시민, 주인공, 페인트 총
'use strict';
(() => {
  G.peds = []; const SKIN = ['#f3c9a5', '#e8b48c', '#d79b72', '#f7d8bd', '#b97b56'], HAIR = ['#2a211d', '#3b2a22', '#5a3d2a', '#1c1c20', '#8a8782', '#a5673a'], SH = ['#e4572e', '#2a9d8f', '#f2c14e', '#f6efe0', '#5e6f9e', '#6a4c93', '#e88aa0', '#7a9e5f', '#33566b', '#c98f7a'], PT = ['#33404d', '#4a4f58', '#6d5c55', '#7e8794', '#2d3a34', '#b9a98a'];
  G.look = () => { const l = Math.random() < .45; return { skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SH), pants: pick(PT), long: l, size: rnd(.92, 1.05), sleeve: Math.random() < .5 ? pick(SH) : null }; };
  const CORNER = [[-25, -25], [25, -25], [25, 25], [-25, 25]];
  const solidBlock = (c, r) => c >= 0 && r >= 0 && c < 8 && r < 8 && c !== 4;
  G.spawnPed = (min, max) => { for (let k = 0; k < 14; k++) { const c = pick([0, 1, 2, 3, 5, 6, 7]), r = Math.floor(rnd(8)), i = Math.floor(rnd(4)), t = rnd(1), [bx, bz] = G.blockCenter(c, r), a = CORNER[i], b = CORNER[(i + 1) % 4], x = bx + lerp(a[0], b[0], t), z = bz + lerp(a[1], b[1], t), d = dist2(x, z, G.player.x, G.player.z); if (d < min || d > max || max < 1e6 && G.inView(x, z, 97)) continue;
    const p = { ...G.look(), x, z, y: .15, h: 0, vx: 0, vz: 0, vy: 0, sp: 0, phase: rnd(6), fall: 0, down: 0, c, r, i: (i + 1) % 4, turn: 1, walk: rnd(1.2, 1.9), flee: 0 }; G.peds.push(p); return p; } };
  G.knock = (p, vx, vz) => { if (p.safe > 0) return; p.down = p === G.player ? 1.5 : rnd(2.5, 4); p.vx = clamp(vx, -16, 16); p.vz = clamp(vz, -16, 16); p.vy = 4 + Math.min(4, Math.hypot(vx, vz) * .25); p.y += .1; p.h = Math.atan2(-vx, -vz); };
  G.scare = (p, x, z) => { if (p.cop || p.fall > .2) return; if (!p.flee && Math.random() < .3) G.say(p, pick(['꺅!', '도망쳐!', '으아아!', '여기 이상해요!'])); p.flee = rnd(4, 8); p.fx = x; p.fz = z; };
  const near = [];
  G.collideMan = p => { G.solids.query(p.x - .5, p.z - .5, p.x + .5, p.z + .5, near); let fl = G.ground(p.x, p.z); for (const o of near) { if (o.h < 90 && p.y >= o.h - .35) { fl = Math.max(fl, o.h); continue; } const qx = clamp(p.x, o.x0, o.x1), qz = clamp(p.z, o.z0, o.z1); let dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz); if (d >= .36) continue; if (d < 1e-4) { const a = [p.x - o.x0, o.x1 - p.x, p.z - o.z0, o.z1 - p.z], m = a.indexOf(Math.min(...a)); p.x += [-1, 1, 0, 0][m] * (a[m] + .36); p.z += [0, 0, -1, 1][m] * (a[m] + .36); } else { p.x += dx / d * (.36 - d); p.z += dz / d * (.36 - d); } } p.x = clamp(p.x, -302.5, 302.5); p.z = clamp(p.z, -302.5, 302.5); return fl; };
  // 넘어짐, 중력, 이동을 함께 처리
  G.moveMan = (p, tx, tz, dt) => {
    p.safe = Math.max(0, (p.safe || 0) - dt); const fl0 = p.floor === undefined ? .15 : p.floor;
    if (p.down > 0) { p.down -= dt; p.fall = Math.min(1, p.fall + dt * 6); if (p.y <= fl0 + .02) { p.vx = damp(p.vx, 0, 4, dt); p.vz = damp(p.vz, 0, 4, dt); } p.pose = 'down'; if (p.down <= 0) p.safe = 1; }
    else { p.fall = Math.max(0, p.fall - dt * 3); p.pose = p.y > fl0 + .15 ? 'air' : p.idlePose || null; const k = p.y > fl0 + .1 ? 3 : 12; p.vx = damp(p.vx, p.fall > .2 ? 0 : tx, k, dt); p.vz = damp(p.vz, p.fall > .2 ? 0 : tz, k, dt); }
    p.x += p.vx * dt; p.z += p.vz * dt; const fl = p.floor = G.collideMan(p); p.vy -= 20 * dt; p.y += p.vy * dt; if (p.y <= fl) { if (fl - p.y > .02 && p.vy > -4 && fl - p.y < .4) p.y = damp(p.y, fl, 25, dt); else p.y = fl; if (p.y > fl - .01) p.y = fl; p.vy = 0; p.air = false; } else if (p.y > fl + .1) p.air = true;
    p.sp = p.down > 0 ? 0 : Math.hypot(p.vx, p.vz); p.phase += p.sp * dt * (p.sp > 4 ? 1.75 : 2.5);
  };
  const face = (p, tx, tz, dt, k = 9) => { if (tx || tz) p.h += angDiff(p.h, Math.atan2(tx, tz)) * (1 - Math.exp(-k * dt)); }; G.face = face;
  G.stepPeds = dt => {
    for (const p of [...G.peds]) {
      if (p.cop) { G.stepOfficer(p, dt); continue; } let tx = 0, tz = 0;
      if (p.flee > 0) { p.flee -= dt; const dx = p.x - p.fx, dz = p.z - p.fz, d = Math.hypot(dx, dz) || 1; tx = dx / d * 5.6; tz = dz / d * 5.6; if (p.flee <= 0) { p.flee = 0; p.c = clamp(Math.floor(p.x / 72) + 4, 0, 7); if (p.c === 4) p.c = p.x < 36 ? 3 : 5; p.r = clamp(Math.floor(p.z / 72) + 4, 0, 7); const [bx, bz] = G.blockCenter(p.c, p.r); let b = 1e9; CORNER.forEach((q, i) => { const e = dist2(p.x, p.z, bx + q[0], bz + q[1]); if (e < b) { b = e; p.i = i; } }); p.cross = false; } }
      else { const [bx, bz] = G.blockCenter(p.c, p.r), q = CORNER[p.i], gx = bx + q[0], gz = bz + q[1], dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
        if (p.wait) { const [nc, nr, ni, ax] = p.wait; if (G.signal(ax, G.time) === 'g' && (G.time + (ax === 'x' ? 10 : 0)) % 20 < 3) { p.c = nc; p.r = nr; p.i = ni; p.wait = null; p.cross = true; } }
        else if (d < .8) { p.cross = false; if (Math.random() < .35) { const sx = Math.sign(q[0]), sz = Math.sign(q[1]), o = Math.random() < .5 ? [p.c + sx, p.r, CORNER.findIndex(e => e[0] === -q[0] && e[1] === q[1]), 'x'] : [p.c, p.r + sz, CORNER.findIndex(e => e[0] === q[0] && e[1] === -q[1]), 'z']; if (solidBlock(o[0], o[1])) p.wait = o; } if (!p.wait) { if (Math.random() < .15) p.turn *= -1; p.i = (p.i + p.turn + 4) % 4; } }
        else { const v = p.cross ? 2.9 : p.walk; tx = dx / d * v; tz = dz / d * v; if (!p.cross) { G.solids.query(p.x + tx * .5 - .4, p.z + tz * .5 - .4, p.x + tx * .5 + .4, p.z + tz * .5 + .4, near); if (near.length) { const s = p.side || (p.side = pick([-1, 1])); const ox = tx; tx = tx * .4 - tz * s; tz = tz * .4 + ox * s; } p.stuck = p.sp < .3 ? (p.stuck || 0) + dt : 0; if (p.stuck > 1.5) { p.side *= -1; p.stuck = 0; } } } }
      if (!(p.down > 0)) face(p, tx, tz, dt); G.moveMan(p, tx, tz, dt);
      if (G.overWater(p.x, p.z) && p.y < -.8) { p.dead = true; }
    }
    for (let i = G.peds.length - 1; i >= 0; i--) { const p = G.peds[i]; if (p.dead || (!p.cop && dist2(p.x, p.z, G.player.x, G.player.z) > 125)) G.peds.splice(i, 1); }
    let n = G.peds.length; const w = 44 * G.opt.density; for (let k = 0; k < 3 && n < w; k++, n++) G.spawnPed(G.boot ? 8 : 55, 115);
  };

  // ---------- 주인공 ----------
  const P = G.player = { x: 0, y: .15, z: 0, h: 0, vx: 0, vz: 0, vy: 0, sp: 0, phase: 0, fall: 0, down: 0, hp: 100, tank: 30, shirt: '#f2c14e', sleeve: '#f2c14e', pants: '#33404d', skin: '#f0c39c', hair: '#2a211d', helmet: '#2fb8ac', bag: true, gun: true, car: null, me: true, stamina: 1 };
  G.hurt = d => { if (G.over || G.talking || G.invul > 0) return; P.hp -= d; P.hurtT = G.time; G.ui.flash('#e4572e'); if (P.hp <= 0) { P.hp = 0; G.faint(); } };
  G.enterCar = c => {
    if (c.dead) return; if (c.driver === 'ai' || c.driver === 'ram') { const s = Math.sin(c.h), k = Math.cos(c.h), p = G.spawnPed(0, 1e9) || {}; Object.assign(p, c.rider || {}, { x: c.x + k * (c.T.W / 2 + 1), z: c.z - s * (c.T.W / 2 + 1), y: .1 }); G.scare(p, c.x, c.z); G.say(p, pick(['내 차 돌려줘요!', '도둑이야!', '거기 서요!', '아직 할부 남았는데!'])); G.crime(1, c.x, c.z); c.rider = null; }
    if (c.type === 'police') G.crime(1.5, c.x, c.z);
    P.car = c; c.driver = 'player'; c.siren = false; c.hand = false; c.spot && (c.spot.used = false); c.spot = null; P.down = 0; P.fall = 0; G.camIdle = 9; G.sfx('door', 0); G.ui.carName(c.T.name + (c.type === 'scooter' && c.mine ? ' · 한누리 전용' : '')); G.radioOn(true);
  };
  G.leaveCar = force => { const c = P.car; if (!c) return; const s = Math.sin(c.h), k = Math.cos(c.h); let ok = false; for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const x = c.x + k * a * (c.T.W / 2 + .7) + s * b * (c.T.L / 2 + .8), z = c.z - s * a * (c.T.W / 2 + .7) + k * b * (c.T.L / 2 + .8); G.solids.query(x - .36, z - .36, x + .36, z + .36, near); if (!near.length && !G.overWater(x, z)) { P.x = x; P.z = z; ok = true; break; } } if (!ok) { P.x = c.x; P.z = c.z; }
    P.y = Math.max(.15, c.y); P.h = c.h; P.vx = c.vx * .6; P.vz = c.vz * .6; P.vy = 0; if (!force && G.speed(c) > 9) G.knock(P, c.vx * .8, c.vz * .8); c.driver = null; c.thr = 0; c.steer = 0; c.hand = false; c.boost = 1; P.car = null; G.sfx('door', 0); G.radioOn(false); };
  G.nearestCar = () => { let b = null, bd = 3.2; for (const c of G.cars) { if (c.dead || c.type === 'police' && c.stay) continue; const s = Math.sin(c.h), k = Math.cos(c.h), dx = P.x - c.x, dz = P.z - c.z, f = Math.max(0, Math.abs(dx * s + dz * k) - c.T.L / 2), l = Math.max(0, Math.abs(dx * k - dz * s) - c.T.W / 2), d = Math.hypot(f, l); if (d < bd && G.speed(c) < 9) { bd = d; b = c; } } return b; };

  // ---------- 페인트 총 ----------
  const shots = [], COL = ['#ff5f7e', '#3ddbd0', '#ffd23f', '#9b6bff', '#7be35f', '#ff8a3c']; let cd = 0;
  G.shoot = () => {
    if (cd > 0 || P.down > 0 || G.over) return; if (P.tank < 1) { G.sfx('empty', 0); cd = .3; return; } cd = .14; P.tank--; P.refill = .9; const c = pick(COL), f = G.camDir, car = P.car; let ox = P.x, oy = P.y + 1.35, oz = P.z;
    if (car) { ox = car.x; oy = car.y + car.T.H + .35; oz = car.z; } else { P.aimT = .8; ox += -Math.cos(G.yaw) * .28; oz += Math.sin(G.yaw) * .28; }
    // 화면 가운데가 가리키는 곳을 향해 발사
    const e = 70, ax = G.cam.x, ay = G.cam.y, az = G.cam.z; let t = G.solids.ray(ax + f.x * 3, ay + f.y * 3, az + f.z * 3, ax + f.x * e, ay + f.y * e, az + f.z * e) * (e - 3) + 3; if (f.y < -.01) t = Math.min(t, -ay / f.y); t = Math.max(t, dist2(ax, az, ox, oz) + 4);
    const dx = ax + f.x * t - ox, dy = ay + f.y * t - oy, dz = az + f.z * t - oz, d = Math.hypot(dx, dy, dz), v = 52; shots.push({ x: ox, y: oy, z: oz, vx: dx / d * v + (car ? car.vx : 0), vy: dy / d * v + 4.5 * d / v, vz: dz / d * v + (car ? car.vz : 0), c, t: 0, own: car }); G.sfx('paint', 0);
    for (const p of G.peds) if (dist2(p.x, p.z, P.x, P.z) < 14 && Math.random() < .25) G.scare(p, P.x, P.z);
  };
  function hitShot(s, x, y, z) {
    for (const p of G.peds) if (!(p.fall > .5) && Math.abs(p.x - x) < .6 && Math.abs(p.z - z) < .6 && y > p.y && y < p.y + 1.95) { p.shirt = s.c; if (Math.random() < .5) p.hair = s.c; G.burst(x, y, z, 9, { c: s.c, speed: 4, up: 4, g: 14, r: .09, life: .7 }); G.sfx('splat', dist2(x, z, G.cam.x, G.cam.z)); if (p.cop) { G.knock(p, s.vx * .06, s.vz * .06); G.say(p, pick(['미끄러워!', '제복이!', '지원 바람!'])); G.crime(.6, x, z); } else { G.say(p, pick(['내 새 옷!', '이게 무슨 색이야?', '세탁비 줘요!', '어, 예쁜데?'])); G.scare(p, P.x, P.z); G.crime(.2, x, z); } return true; }
    for (const c of G.cars) { if (c === s.own || Math.abs(c.x - x) + Math.abs(c.z - z) > 12) continue; const sn = Math.sin(c.h), k = Math.cos(c.h), dx = x - c.x, dz = z - c.z, f = dx * sn + dz * k, l = dx * k - dz * sn, T = c.T; if (Math.abs(f) > T.L / 2 || Math.abs(l) > T.W / 2 || y > c.y + T.H || y < c.y) continue;
      const a = [T.L / 2 - Math.abs(f), T.W / 2 - Math.abs(l), c.y + T.H - y], m = a.indexOf(Math.min(...a)), o = new THREE.Object3D(); if (m === 0) { o.position.set(l, y - c.y, Math.sign(f) * (T.L / 2 + .06)); o.rotation.y = f > 0 ? 0 : Math.PI; } else if (m === 1) { o.position.set(Math.sign(l) * (T.W / 2 + .05), y - c.y, f); o.rotation.y = l > 0 ? Math.PI / 2 : -Math.PI / 2; } else { o.position.set(l, T.H + .05, f); o.rotation.x = -Math.PI / 2; } o.scale.setScalar(rnd(.8, 1.3)); o.updateMatrix(); if (!T.bike) { c.splats.push({ m: o.matrix.clone(), c: s.c }); if (c.splats.length > 14) c.splats.shift(); }
      G.burst(x, y, z, 8, { c: s.c, speed: 4, up: 4, g: 14, r: .09, life: .7 }); G.sfx('splat', dist2(x, z, G.cam.x, G.cam.z)); c.paint = (c.paint || 0) + 1;
      if (G.mission && G.mission.onPaint) G.mission.onPaint(c); if (c.driver === 'cop' || c.driver === 'ram') { if (c.driver === 'cop') G.crime(.3, x, z); if (c.paint % 4 === 0) { c.stun = 5; G.say(c, '앞이 안 보여!'); } } else if (c.driver === 'ai') { c.flee = 5; if (Math.random() < .4) G.say(c, pick(['세차한 지 하루 됐는데!', '누구야!'])); G.crime(.12, x, z); } return true; }
    return false;
  }
  G.stepShots = dt => { cd -= dt; for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt; let done = s.t > 3; const n = 3, h = dt / n; for (let k = 0; k < n && !done; k++) { s.vy -= 9 * h; const x = s.x + s.vx * h, y = s.y + s.vy * h, z = s.z + s.vz * h; if (hitShot(s, x, y, z)) { done = true; break; } const t = G.solids.ray(s.x, s.y, s.z, x, y, z), g = G.ground(x, z); if (t < 1) { const px = lerp(s.x, x, t), py = lerp(s.y, y, t), pz = lerp(s.z, z, t); G.solids.query(px - .2, pz - .2, px + .2, pz + .2, near); let nx = 0, ny = 0, nz = 0, b = .35; for (const o of near) { if (o.soft) continue; for (const [e, a, bb, cc] of [[Math.abs(px - o.x0), -1, 0, 0], [Math.abs(px - o.x1), 1, 0, 0], [Math.abs(pz - o.z0), 0, 0, -1], [Math.abs(pz - o.z1), 0, 0, 1], [Math.abs(py - o.h), 0, 1, 0]]) if (e < b) { b = e; nx = a; ny = bb; nz = cc; } } if (nx || ny || nz) G.splatAt(px + nx * .04, py, pz + nz * .04, nx, ny, nz, s.c, rnd(1.2, 2)); G.burst(px, py, pz, 6, { c: s.c, speed: 3, up: 3, g: 14, r: .08, life: .6 }); G.sfx('splat', dist2(px, pz, G.cam.x, G.cam.z)); done = true; } else if (y < g) { if (g > -1) G.splatAt(x, g + .02, z, 0, 1, 0, s.c, rnd(1.3, 2.2)); G.burst(x, g + .1, z, 6, { c: g > -1 ? s.c : '#dff4f7', speed: 3, up: 4, g: 14, r: .08, life: .6 }); G.sfx('splat', dist2(x, z, G.cam.x, G.cam.z)); done = true; } s.x = x; s.y = y; s.z = z; } if (done) shots.splice(i, 1); } };
  G.drawShots = () => { for (const s of shots) G.putAt(G.pFire, s.x, s.y, s.z, s.t * 9, .13, .13, .13, s.c); };

  // ---------- 조작 ----------
  G.stepPlayer = dt => {
    const K = G.keys, c = P.car; P.refill = Math.max(0, (P.refill || 0) - dt); if (!P.refill) P.tank = Math.min(30, P.tank + dt * 14); if (P.hp > 0 && P.hp < 60 && G.time - (P.hurtT || 0) > 6) P.hp = Math.min(60, P.hp + dt * 5); P.aimT = Math.max(0, (P.aimT || 0) - dt); G.invul = Math.max(0, (G.invul || 0) - dt);
    if (c) { const f = c.f || 0; const free = !G.over && !G.talking; c.thr = free ? (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) : 0; const t = free ? (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) : 0; c.steer = damp(c.steer, t, t ? 7 : 11, dt); c.hand = !free || !!K.Space; c.boost = free && (K.ShiftLeft || K.ShiftRight) && c.nit > 0 && c.thr > 0 ? 1.45 : 1; if (c.nit === undefined) c.nit = 1; if (c.boost > 1) { c.nit = Math.max(0, c.nit - dt * .3); if (Math.random() < dt * 40) G.puff(c.x - Math.sin(c.h) * c.T.L / 2, .4, c.z - Math.cos(c.h) * c.T.L / 2, { c: pick(['#3ddbd0', '#c8fffb']), r: .16, life: .3, fire: true, vx: -c.vx * .1, vz: -c.vz * .1 }); } else c.nit = Math.min(1, c.nit + dt * .09); P.x = c.x; P.z = c.z; P.y = c.y; P.h = c.h; void f; }
    else { let fx = 0, fz = 0; if (!G.over && !G.talking && !(P.down > 0)) { const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), s = Math.sin(G.yaw), k = Math.cos(G.yaw); fx = s * f - k * r; fz = k * f + s * r; const l = Math.hypot(fx, fz) || 1, v = K.ShiftLeft || K.ShiftRight ? 8.6 : 5; fx = fx / l * v; fz = fz / l * v; if (K.Space && !P.air && !P.jumped) { P.vy = 7.6; P.y += .05; P.jumped = true; G.sfx('jump', 0); } if (!K.Space) P.jumped = false; }
      const aim = P.aimT > 0 || G.mouse.right; P.aim = aim && !(P.down > 0); P.aimPitch = Math.asin(clamp(G.camDir.y, -1, 1)) + .08; if (!(P.down > 0)) { if (aim) face(P, Math.sin(G.yaw), Math.cos(G.yaw), dt, 18); else face(P, fx, fz, dt, 12); } if (G.talking && G.talking.at) face(P, G.talking.at.x - P.x, G.talking.at.z - P.z, dt); G.moveMan(P, fx, fz, dt);
      if (G.overWater(P.x, P.z) && P.y < -.9 && !G.over) { G.burst(P.x, -.8, P.z, 22, { c: ['#dff4f7', '#8fd3df'], speed: 4, up: 8, g: 14, r: .15, life: 1 }); G.sfx('splash', 0); P.x = P.x < 36 ? 9.5 : 62.5; P.y = .3; P.vx = P.vz = P.vy = 0; G.hurt(10); G.toast('풍덩! 강가로 헤엄쳐 나왔어요'); } }
    if (G.mouse.left && !G.talking) G.shoot();
  };
})();
