// 개발용 상황별 점검: 브라우저 콘솔에서 CHECKS.reach() 처럼 하나씩 부른다
window.CHECKS = (() => {
  const P = G.player, C = { out: {}, done: false }, dt = 1 / 60;
  const begin = () => { if (G.state !== 'play') G.play(); G.manual = true; G.quiet = true; G.state = 'play'; };
  const steps = async (secs, each) => { let s = performance.now(); for (let i = 0; i < secs * 60; i++) { each && each(i); G.step(dt); if (performance.now() - s > 40) { await new Promise(r => setTimeout(r)); s = performance.now(); } } };
  // 사람 몸통 크기로 도시 전체를 걸어서 갈 수 있는 곳을 칠해 본다
  C.reach = async () => {
    begin(); const S = .25, N = Math.ceil(606 / S), seen = new Uint8Array(N * N), q = [], R = .37, id = (x, z) => Math.floor((x + 303) / S) * N + Math.floor((z + 303) / S), list = [];
    const block = new Uint8Array(N * N);
    for (const a of G.solids.map.values()) for (const o of a) { if (o.done || o.off || o.h <= .55) continue; o.done = 1; for (let i = Math.max(0, Math.floor((o.x0 - R + 303) / S)); i <= Math.min(N - 1, Math.floor((o.x1 + R + 303) / S)); i++) for (let j = Math.max(0, Math.floor((o.z0 - R + 303) / S)); j <= Math.min(N - 1, Math.floor((o.z1 + R + 303) / S)); j++) { const x = (i + .5) * S - 303, z = (j + .5) * S - 303, dx = x - clamp(x, o.x0, o.x1), dz = z - clamp(z, o.z0, o.z1); if (dx * dx + dz * dz < R * R) block[i * N + j] = 1; } }
    q.push(id(G.X(3), G.X(3))); seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), i = Math.floor(c / N), j = c % N; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = i + a, l = j + b; if (k < 0 || l < 0 || k >= N || l >= N) continue; const n = k * N + l; if (!seen[n] && !block[n]) { seen[n] = 1; q.push(n); } } }
    const near = (x, z, r) => { for (let a = -r; a <= r; a += S) for (let b = -r; b <= r; b += S) if (a * a + b * b <= r * r && Math.abs(x + a) < 302 && Math.abs(z + b) < 302 && seen[id(x + a, z + b)]) return true; return false; };
    G.fish.forEach((f, i) => { if (!near(f.x, f.z, 1.6)) list.push(`붕어빵 ${i}: ${f.x.toFixed(0)},${f.z.toFixed(0)} ${G.areaName(f.x, f.z)}`); });
    G.MISSIONS.forEach((m, i) => { if (!near(m.at.x, m.at.z, 3)) list.push('인물 ' + (i + 1)); m.steps.forEach((s, k) => { let t; try { t = s.target; } catch (e) { return; } if (t && !t.car && !near(t.x, t.z, 4)) list.push(`미션 ${i + 1}.${k}`); }); });
    for (const s of G.spots()) if (!near(s.x, s.z, 2)) list.push('가게 ' + s.k);
    C.out.reach = { unreachable: list, fish: G.fish.length };
  };
  // 부딪혀서 길을 벗어난 차가 벽에 계속 박혀 있는지
  C.traffic = async () => {
    begin(); G.noCrime = true; P.x = G.X(3) - 25; P.z = G.X(3) - 25; await steps(5); const hit = [];
    for (const c of G.cars) if (c.driver === 'ai' && dist2(c.x, c.z, P.x, P.z) < 130 && hit.length < 10) { const a = c.h + (hit.length % 2 ? 1.5 : -1.5); c.vx = Math.sin(a) * 17; c.vz = Math.cos(a) * 17; c.w = hit.length % 2 ? 3 : -3; c.hit = 1.3; hit.push({ c, still: 0 }); }
    await steps(50, i => { P.x = G.X(3) - 25; P.z = G.X(3) - 25; P.hp = 100; if (i % 60 === 0) for (const h of hit) h.still = G.speed(h.c) < .5 && !h.c.gone ? h.still + 1 : 0; });
    C.out.traffic = { pushed: hit.length, stuckOver25s: hit.filter(h => h.still > 25 && !h.c.gone).map(h => `${h.c.type} ${h.c.x | 0},${h.c.z | 0} ${h.still}s`), allStill: G.cars.filter(c => c.driver === 'ai' && G.speed(c) < .5).length, ai: G.cars.filter(c => c.driver === 'ai').length }; G.noCrime = false;
  };
  // 대화 중에 붙잡히거나 다치는지 (이때는 움직일 수 없다)
  C.talk = async () => {
    begin(); G.setWanted(0); if (P.car) G.leaveCar(true); const a = G.MISSIONS[0].at; P.x = a.x + 1; P.z = a.z; P.hp = 100; G.save.done = 0; G.startMission(0); G.setWanted(2);
    const c = G.spawnCar('police', P.x - 5, P.z - 9, 0, { driver: 'cop', siren: true }); let caught = false; const f = G.caught; G.caught = () => { caught = true; }; await steps(14); C.out.talk = { talking: !!G.talking, caughtWhileTalking: caught, hp: P.hp | 0 }; G.caught = f; G.failMission('점검'); G.setWanted(0); G.removeCar(c);
  };
  // 불붙은 스쿠터로 미션을 시작하면
  C.fire = async () => {
    begin(); const s = G.myScooter(G.HOME.x, G.HOME.z, 0); s.hp = 0; s.fire = 3; const a = G.MISSIONS[0].at; P.x = a.x + 1; P.z = a.z + 8; P.hp = 100; G.save.done = 0; G.startMission(0); while (G.talking) G.advance(); await steps(6); C.out.fire = { missionAlive: !!G.mission, scooterDead: !!s.dead }; if (G.mission) G.failMission('점검');
  };
  const fresh = () => { begin(); if (G.mission) G.failMission('점검'); G.over = 0; G.setWanted(0); if (P.car) G.leaveCar(true); P.hp = 100; P.down = P.fall = 0; P.vx = P.vz = P.vy = 0; P.y = .2; G.keys = {}; };
  // 모든 효과음과 라디오를 실제로 울려 본다 (소리는 0으로)
  C.audio = async () => {
    fresh(); G.quiet = false; const v = { ...G.vol }, bad = []; G.vol.fx = G.vol.music = 0; G.initAudio(); G.applyVol();
    for (const k of ['boom', 'crash', 'clang', 'thud', 'paint', 'splat', 'empty', 'door', 'jump', 'splash', 'horn', 'alert', 'good', 'coin', 'start', 'win', 'fail', 'tick', 'talk']) for (const d of [0, 40, 89.9, 200]) try { G.sfx(k, d); } catch (e) { bad.push(k + ' ' + e.message); }
    const c = G.spawnCar('sedan', G.X(3) - 3, G.X(5), 0); G.enterCar(c); for (let s = 0; s < 4; s++) { for (let i = 0; i < 25; i++) { try { G.stepAudio(); } catch (e) { bad.push('방송 ' + s + ' ' + e.message); break; } await new Promise(r => setTimeout(r, 40)); } G.radioNext(); }
    Object.assign(G.vol, v); G.applyVol(); G.quiet = true; G.leaveCar(true); C.out.audio = bad.length ? bad.slice(0, 6) : 'ok';
  };
  C.shops = async () => {
    fresh(); const o = {}; G.save.money = 50000; const c = G.spawnCar('sedan', G.wash.x, G.wash.z - 14, 0); P.x = c.x; P.z = c.z; G.enterCar(c); c.hp = 20; c.fire = 3; G.setWanted(2); G.wanted.seen = false;
    await steps(5, () => { G.keys.KeyW = G.speed(c) < 5 && c.z < G.wash.z + 12; }); o.wash = { hp: c.hp | 0, fire: c.fire, wanted: G.wanted.level, money: G.save.money, passed: c.z > G.wash.z }; G.keys = {};
    fresh(); G.save.money = 10000; P.hp = 40; const f = G.spots().filter(s => s.k === '밥'); for (const s of f) { P.x = s.x; P.z = s.z; P.hp = 40; G.step(dt); G.pressed.KeyE = true; G.step(dt); (o.food = o.food || []).push([P.hp | 0, G.save.money, !!P.car]); if (P.car) G.leaveCar(true); }
    G.save.money = 100; P.hp = 40; G.step(dt); G.pressed.KeyE = true; G.step(dt); o.poor = [P.hp | 0, G.save.money, !!P.car]; C.out.shops = o;
  };
  // 이야기를 다 끝낸 상태에서도 화면이 도는지
  C.finished = async () => { fresh(); const d = G.save.done, f = G.save.fish; G.save.done = 6; G.save.fish = [...Array(20).keys()]; await steps(3, i => { if (i % 10 === 0) { G.render(1 / 60); G.ui.step(1 / 60); G.ui.drawBig(); } }); C.out.finished = document.getElementById('goalbox').hidden ? 'ok' : '목표가 남아 있음'; G.save.done = d; G.save.fish = f; };
  // 보이는 곳에서 갑자기 생기거나 사라지는 차와 사람
  C.pop = async () => {
    fresh(); P.x = G.X(3) - 5; P.z = G.X(7); const o = { carIn: 0, carOut: 0, pedIn: 0, pedOut: 0, near: 999, cars120: 0, peds80: 0, n: 0 }; const vis = (q, far) => { const dx = q.x - G.cam.x, dz = q.z - G.cam.z, d = Math.hypot(dx, dz); return d < far && (dx * G.camDir.x + dz * G.camDir.z) > d * .6 && G.solids.sees(G.cam.x, G.cam.z, q.x, q.z) ? d : 0; }; let A = new Set(G.cars), B = new Set(G.peds);
    await steps(45, i => { G.yaw = Math.PI; G.camIdle = 0; G.pitch = -.1; P.vz = 0; P.z -= 7 / 60; if (P.z < G.X(1)) P.z = G.X(7); if (i % 3) return; G.render(1 / 20); const a = new Set(G.cars), b = new Set(G.peds); if (i > 30) { for (const c of a) if (!A.has(c)) { const d = vis(c, 185); if (d) { o.carIn++; o.near = Math.min(o.near, d | 0); } } for (const c of A) if (!a.has(c) && vis(c, 150)) o.carOut++; for (const p of b) if (!B.has(p) && vis(p, 90)) o.pedIn++; for (const p of B) if (!b.has(p) && vis(p, 90)) o.pedOut++; } A = a; B = b; if (i > 600) { o.n++; o.cars120 += G.cars.filter(c => c.driver === 'ai' && dist2(c.x, c.z, P.x, P.z) < 120).length; o.peds80 += G.peds.filter(p => dist2(p.x, p.z, P.x, P.z) < 80).length; } });
    o.cars120 = +(o.cars120 / o.n).toFixed(1); o.peds80 = +(o.peds80 / o.n).toFixed(1); C.out.pop = o;
  };
  // 쓰러지거나 붙잡힌 직후 3초 동안 E를 누르면
  C.over = async () => {
    fresh(); const o = {}, d = G.save.done, money = G.save.money; G.save.done = 0; G.invul = 0; const a = G.MISSIONS[0].at; P.x = a.x + 1; P.z = a.z; G.faint(); await steps(.5); G.pressed.KeyE = true; G.step(dt); o.missionWhileDown = !!G.mission; await steps(4); o.after = { mission: !!G.mission, talking: !!G.talking, over: G.over }; fresh();
    const c = G.spawnCar('sedan', P.x + 2, P.z, 0); G.caught(); await steps(.3); G.pressed.KeyE = true; G.step(dt); o.carWhileCaught = !!P.car; await steps(4); o.inCarAfter = !!P.car; fresh();
    const f = G.spots().find(s => s.k === '밥'); G.save.money = 9000; P.x = f.x; P.z = f.z; P.hp = 0; G.faint(); await steps(.3); G.pressed.KeyE = true; G.step(dt); o.ateWhileDown = P.hp > 50; await steps(4); G.removeCar(c); G.save.done = d; G.save.money = money; fresh(); C.out.over = o;
  };
  // 순찰차를 빼앗거나 터뜨린 뒤 내려 있던 경찰이 남는지
  C.officer = async () => {
    const o = {}; for (const how of ['steal', 'gone']) { fresh(); P.x = G.X(3) - 25; P.z = G.X(3) - 25; for (const p of G.peds) if (p.cop) p.dead = true; G.setWanted(2); const c = G.spawnCar('police', G.X(3) - 3, G.X(3) - 25, 0, { driver: 'cop', siren: true, stuckT: 0 }), k = G.caught; G.caught = () => {}; for (let i = 0; i < 40 && !c.officer; i++) { P.x = c.x - 9; P.z = c.z; await steps(.25); } o[how + 'Out'] = !!c.officer; if (how === 'steal') { P.x = c.x + 2; P.z = c.z; G.enterCar(c); } else G.removeCar(c); await steps(1); G.setWanted(0); await steps(8); o[how] = G.peds.filter(p => p.cop).length; G.caught = k; if (P.car) G.leaveCar(true); G.removeCar(c); } C.out.officer = o; fresh();
  };
  // 도시 여러 곳을 한 장에 모아 본다
  C.tour = (list, hour = 14) => {
    fresh(); G.hour = hour; const W = 420, H = 270, cv = document.createElement('canvas'); cv.width = W * 3; cv.height = H * Math.ceil(list.length / 3); cv.id = 'tour'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:99'; const g = cv.getContext('2d'); document.getElementById('tour')?.remove();
    const cam = G.camera, old = cam.aspect; cam.aspect = W / H; list.forEach(([name, x, y, z, tx, ty, tz], i) => { P.x = tx; P.z = tz; G.boot = true; for (let k = 0; k < 6; k++) G.population(1); G.boot = false; for (let k = 0; k < 20; k++) G.step(dt); G.frames = 0; const look = cam.lookAt; cam.lookAt = function () { cam.position.set(x, y, z); look.call(cam, tx, ty, tz); }; G.render(1 / 60); G.frames = 3; G.render(1 / 60); cam.lookAt = look; const c = document.getElementById('c'), k = Math.min(c.width / W, c.height / H); g.drawImage(c, 0, 0, c.width, c.height, (i % 3) * W, Math.floor(i / 3) * H, W, H); g.fillStyle = '#000a'; g.fillRect((i % 3) * W, Math.floor(i / 3) * H, 150, 22); g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.fillText(name, (i % 3) * W + 6, Math.floor(i / 3) * H + 16); });
    cam.aspect = old; document.body.append(cv); return list.length;
  };
  C.run = async names => { for (const n of names) try { await C[n](); } catch (e) { C.out[n] = 'ERR ' + e.stack; } C.done = true; };
  return C;
})();
