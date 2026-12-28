// 경보 단계, 추격, 체포
'use strict';
(() => {
  const W = G.wanted = { heat: 0, level: 0, unseen: 0, seen: false, lx: 0, lz: 0, grab: 0, cd: 0 }, P = G.player, COUNT = [0, 1, 2, 3, 5, 6];
  G.crime = (n, x, z) => { if (G.over || G.noCrime) return; const b = W.level; W.heat = Math.min(5, W.heat + n); const l = W.heat >= .95 ? Math.min(5, Math.floor(W.heat + .05)) : 0; if (l > b) { W.level = l; G.toast('경보 ' + l + '단계! 순찰차가 출동했어요', 'bad'); G.sfx('alert', 0); } if (W.level) { W.unseen = 0; W.lx = P.x; W.lz = P.z; } void x; void z; };
  G.setWanted = l => { W.heat = l; W.level = l; W.unseen = 0; W.lx = P.x; W.lz = P.z; if (!l) { W.grab = 0; for (const c of [...G.cars]) if (c.driver === 'cop') standDown(c); } };
  function standDown(c) { c.siren = false; c.driver = 'ai'; c.cruise = 11; c.hand = false; c.stay = false; c.prevStop = null; const n = G.nearNode(c.x, c.z), m = pick(G.neighbors(...n)); G.setEdge(c, n, m, 13); if (c.officer) { c.officer.dead = true; c.officer = null; } }
  G.stepPolice = dt => {
    const cops = G.cars.filter(c => c.driver === 'cop'); W.seen = false;
    if (W.level > 0) {
      for (const c of cops) if (!c.stun && !c.dead && dist2(c.x, c.z, P.x, P.z) < 50 && G.solids.sees(c.x, c.z, P.x, P.z)) W.seen = true; for (const o of G.peds) if (o.cop && dist2(o.x, o.z, P.x, P.z) < 40 && G.solids.sees(o.x, o.z, P.x, P.z)) W.seen = true;
      if (W.seen) { W.unseen = 0; W.lx = P.x; W.lz = P.z; } else { W.unseen += dt; if (W.unseen > 7) { W.level--; W.heat = W.level; W.unseen = 3; if (!W.level) { G.setWanted(0); G.toast('추격을 따돌렸어요!', 'good'); G.sfx('good', 0); if (G.mission && G.mission.onLost) G.mission.onLost(); } } }
      W.cd -= dt; if (W.level && cops.length < COUNT[W.level] && W.cd <= 0) { W.cd = 2.2; for (let k = 0; k < 24; k++) { const i = Math.floor(rnd(9)), j = Math.floor(rnd(9)), x = G.X(i), z = G.X(j), d = dist2(x, z, W.lx, W.lz); if (d < 70 || d > 150 || G.cars.some(c => dist2(c.x, c.z, x, z) < 10) || G.inView(x, z, 190)) continue; G.spawnCar('police', x, z, Math.atan2(W.lx - x, W.lz - z), { driver: 'cop', siren: true, stuckT: 0 }); break; } }
    } else W.heat = Math.max(0, W.heat - dt * .03);
    for (const c of cops) if (dist2(c.x, c.z, P.x, P.z) > 230) { if (c.officer) c.officer.dead = true; G.removeCar(c); }
    // 체포 게이지
    let g = -.5; if (W.level > 0 && !G.over && !G.talking) { // 대화 중에는 움직일 수 없으니 붙잡지 않는다
      if (P.car) { if (G.speed(P.car) < 2.5) for (const c of cops) if (!c.stun && !c.dead && dist2(c.x, c.z, P.x, P.z) < 7) g = Math.max(g, .22); } else for (const o of G.peds) if (o.cop && !(o.fall > .2) && dist2(o.x, o.z, P.x, P.z) < 1.7 && Math.abs(o.y - P.y) < 1.5) g = Math.max(g, .75); }
    W.grab = clamp(W.grab + g * dt, 0, 1); if (W.grab >= 1) { W.grab = 0; G.caught(); }
  };
  // 추격 운전: 보이면 바로 쫓고, 안 보이면 도로를 따라간다
  G.stepCop = (c, dt) => {
    if (c.dead) return; const ram = c.driver === 'ram', tx = ram ? P.x : W.lx, tz = ram ? P.z : W.lz, d = dist2(c.x, c.z, tx, tz), f = c.f || 0; c.hand = false;
    if (!ram && c.officer) { c.stay = true; c.thr = 0; c.steer = 0; c.hand = true; return; } c.stay = false;
    if (!ram && !P.car && d < 13 && !c.stun && W.level > 0 && dist2(c.x, c.z, P.x, P.z) < 15) { c.thr = f > 1 ? -1 : 0; c.steer = 0; c.hand = true; if (G.speed(c) < 2) { const s = Math.sin(c.h), k = Math.cos(c.h), p = { ...G.look(), x: c.x + k * 1.6, z: c.z - s * 1.6, y: .1, h: c.h, vx: 0, vz: 0, vy: 0, sp: 0, phase: 0, fall: 0, down: 0, cop: c, shirt: '#2f6f8c', sleeve: '#2f6f8c', pants: '#22303c', cap: '#22303c', long: false }; G.peds.push(p); c.officer = p; if (Math.random() < .6) G.say(p, pick(['거기 서세요!', '잠깐 얘기 좀 하시죠!', '도망가지 마세요!'])); } return; }
    if (c.rev > 0) { c.rev -= dt; c.thr = -1; c.steer = c.revS; return; }
    let gx = tx, gz = tz, want = ram ? 27 : Math.min(c.T.max, 22 + W.level * 4); const lead = P.car && d > 10 ? .45 : 0;
    if (d < 75 && G.solids.sees(c.x, c.z, tx, tz) && !(c.x < 12 !== tx < 12 && !G.onBridge(c.z))) { gx += P.vx * 0 + (P.car ? P.car.vx * lead : 0); gz += P.car ? P.car.vz * lead : 0; }
    else {
      // 목적지 교차로가 바뀌거나 시간이 지났을 때만 길을 다시 정한다 (자꾸 바꾸면 제자리에서 돈다)
      c.rt = (c.rt || 0) - dt; const end = G.nearNode(tx, tz), key = end[0] * 9 + end[1];
      if (!c.route || c.rkey !== key && c.rt < 2 || c.rt <= 0) {
        c.rt = 3; c.rkey = key; const r = c.route = G.route(G.nearNode(c.x, c.z), end);
        const X = n => G.X(n[0]), Z = n => G.X(n[1]);
        if (r.length > 1 && dist2(c.x, c.z, X(r[1]), Z(r[1])) < 76) r.shift();
        if (r.length > 1 && dist2(tx, tz, X(r[r.length - 2]), Z(r[r.length - 2])) < 76) r.pop();
      }
      while (c.route.length && dist2(c.x, c.z, G.X(c.route[0][0]), G.X(c.route[0][1])) < 11) c.route.shift();
      if (c.route.length) {
        const n = c.route[0], ex = G.X(n[0]) - c.x, ez = G.X(n[1]) - c.z, l = Math.hypot(ex, ez), turn = c.route.length > 1 ? Math.abs(angDiff(Math.atan2(ex, ez), Math.atan2(G.X(c.route[1][0]) - G.X(n[0]), G.X(c.route[1][1]) - G.X(n[1])))) > .6 : true;
        // 도로 중앙선 근처를 따라 조금 앞을 본다
        if (Math.abs(ex) > Math.abs(ez)) { gx = c.x + Math.sign(ex) * Math.min(l, 18); gz = G.X(n[1]) + Math.sign(ex) * 1.5; } else { gz = c.z + Math.sign(ez) * Math.min(l, 18); gx = G.X(n[0]) - Math.sign(ez) * 1.5; }
        if (turn) want = Math.min(want, 10 + Math.max(0, l - 10) * .55);
      }
    }
    const a = G.follow(c, gx, gz); if (Math.abs(a) > .7) want = Math.min(want, 11); if (Math.abs(a) > 1.6 && Math.abs(f) > 9) c.hand = true; if (!ram && d < 9 && P.car && G.speed(P.car) < 3) want = 1; if (!ram && d < 20 && P.car) want = Math.min(want, G.speed(P.car) + 2 + W.level * 1.5);
    const gap = G.gapAhead(c, 16); if (gap < 9 && dist2(c.x, c.z, P.x, P.z) > gap + 7) { want = Math.min(want, 9); c.steer = clamp(c.steer + (c.id % 2 ? .6 : -.6), -1, 1); }
    c.thr = clamp((want - f) * .5, -1, 1); c.stuckT = Math.abs(f) < 1.2 && want > 4 ? (c.stuckT || 0) + dt : 0; if (c.stuckT > 1.3) { c.stuckT = 0; c.route = null; c.rev = rnd(.9, 1.5); c.revS = -Math.sign(a || 1); }
  };
  G.stepOfficer = (p, dt) => {
    const c = p.cop, d = dist2(p.x, p.z, P.x, P.z); let tx = 0, tz = 0; const back = P.car || d > 38 || !W.level; p.backT = back ? (p.backT || 0) + dt : 0; const gx = back ? c.x : P.x, gz = back ? c.z : P.z, e = dist2(p.x, p.z, gx, gz); if (c.gone || c.dead || c.driver === 'player') { c.officer = null; if (d > 50 || !W.level) p.dead = true; if (back) { G.moveMan(p, 0, 0, dt); return; } }
    if (back && (e < 3.2 || p.backT > 4)) { p.dead = true; c.officer = null; return; } if (e > (back ? 1 : 1.1) && !(p.down > 0)) { const v = 6.4 + W.level * .25; tx = (gx - p.x) / e * v; tz = (gz - p.z) / e * v; if (p.sp < 1.2) { p.st = (p.st || 0) + dt; if (p.st > .5) { const s = p.sd || 1, o = tx; tx = -tz * s; tz = o * s; if (p.st > 1.6) { p.st = 0; p.sd = -s; } } } else p.st = Math.max(0, (p.st || 0) - dt * .5); }
    if (!(p.down > 0)) G.face(p, gx - p.x, gz - p.z, dt); G.moveMan(p, tx, tz, dt);
  };
})();
