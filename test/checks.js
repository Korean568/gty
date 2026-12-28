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
  C.run = async names => { for (const n of names) try { await C[n](); } catch (e) { C.out[n] = 'ERR ' + e.stack; } C.done = true; };
  return C;
})();
