// 개발용 무작위 플레이: 아무 키나 누르며 돌아다니고, 이상한 상태가 생기면 기록한다
window.MONKEY = (() => {
  const P = G.player, M = { done: false, bugs: {}, stats: {} }, dt = 1 / 60, q = [];
  const bug = (k, info) => { const b = M.bugs[k] || (M.bugs[k] = { n: 0, first: info }); b.n++; };
  const inWall = (x, y, z, m) => G.solids.query(x - .01, z - .01, x + .01, z + .01, q).find(o => !o.soft && y < o.h - .5 && x > o.x0 + m && x < o.x1 - m && z > o.z0 + m && z < o.z1 - m);
  const where = () => `${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} ${P.car ? P.car.type : '걷기'} 미션${G.mission ? G.mission.i + 1 + '.' + G.mission.step : '-'} t${G.time | 0}`;
  M.run = async secs => {
    if (G.state !== 'play') G.play(); G.manual = true; G.quiet = true; G.state = 'play';
    const keys = ['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space', 'ShiftLeft']; let slice = performance.now(), water = 0, wall = 0, over = 0, still = 0, maxCars = 0, maxPeds = 0, types = Object.keys(G.VT);
    window.addEventListener('error', e => bug('error ' + e.message, where()));
    for (let i = 0; i < secs * 60; i++) {
      if (i % 25 === 0) { G.keys = {}; for (let k = 0; k < 3; k++) G.keys[pick(keys)] = Math.random() < .75; G.yaw += rnd(-.6, .6); G.pitch = rnd(-.7, .3); G.mouse.left = Math.random() < .2; G.mouse.right = Math.random() < .1; }
      if (Math.random() < .012) G.pressed.KeyE = true; if (Math.random() < .004) G.pressed.KeyR = true; if (Math.random() < .004) G.pressed.KeyH = true;
      if (i % 1500 === 700 && !G.over) { // 다른 곳, 다른 탈것, 다른 상황으로
        if (P.car) G.leaveCar(true); const [n, m] = [Math.floor(rnd(9)), Math.floor(rnd(9))]; P.x = G.X(n) - 3; P.z = G.X(m) + 3; P.y = .1; P.vx = P.vz = P.vy = 0; const r = Math.random();
        if (r < .5) { const c = G.spawnCar(pick(types), P.x, P.z, rnd(6)); G.enterCar(c); if (Math.random() < .3) c.hp = 8; }
        if (Math.random() < .35) G.setWanted(1 + Math.floor(rnd(5)));
        if (!G.mission && Math.random() < .5) { G.setWanted(0); G.save.done = Math.floor(rnd(6)); G.startMission(G.save.done); }
      }
      if (G.talking && i % 40 === 0) G.pressed.Enter = true;
      try { G.step(dt); if (i % 6 === 0) { G.render(1 / 10); G.ui.step(1 / 10); } } catch (e) { bug('예외 ' + e.message + ' ' + (e.stack || '').split('\n')[1], where()); if (M.bugs && Object.keys(M.bugs).length > 25) break; }
      if (![P.x, P.y, P.z, P.vx, P.vz, P.h, P.hp, G.yaw, G.cam.x, G.save.money].every(isFinite)) { bug('NaN 주인공', where()); break; }
      water = !P.car && G.overWater(P.x, P.z) && P.y < -.5 ? water + 1 : 0; if (water === 60) bug('물속에 갇힘', where());
      wall = !P.car && inWall(P.x, P.y, P.z, .1) ? wall + 1 : 0; if (wall === 20) bug('주인공이 벽 속', where());
      if (P.car && G.overWater(P.x, P.z) && i % 60 === 0) bug('차가 물 위', where());
      if (P.car && inWall(P.car.x, .5, P.car.z, .3) && i % 60 === 0) bug('차가 벽 속', where());
      if (P.car && !G.cars.includes(P.car)) bug('타고 있는 차가 사라짐', where());
      if (P.car && P.car.driver !== 'player') bug('탄 차의 운전자 표시가 틀림', where());
      if (P.y > 100 || P.y < -4) bug('높이 이상', where());
      over = G.over ? over + 1 : 0; if (over === 300) bug('기절 화면에서 안 풀림', where());
      if (G.save.money < 0) bug('돈이 음수', where());
      if (i % 60 === 0) {
        maxCars = Math.max(maxCars, G.cars.length); maxPeds = Math.max(maxPeds, G.peds.length);
        for (const c of G.cars) { if (!isFinite(c.x + c.z + c.h + c.vx + c.w)) bug('NaN 차 ' + c.type, where()); if (G.speed(c) > 75) bug('차 속도 이상 ' + c.type, G.speed(c) | 0); if (c !== P.car && G.overWater(c.x, c.z)) bug('다른 차가 물 위 ' + c.type, `${c.x | 0},${c.z | 0} ${c.driver}`); if (c !== P.car && inWall(c.x, .5, c.z, .3)) bug('다른 차가 벽 속', `${c.type} ${c.x | 0},${c.z | 0} ${c.driver}`); }
        if (G.peds.filter(p => p.cop && !p.dead).length > 8) bug('경찰이 너무 많음', where());
        const own = G.cars.filter(c => c.driver === 'player'); if (own.length > 1) bug('운전 중인 차가 둘', own.map(c => c.type).join());
        const lost = G.peds.filter(p => !p.cop && inWall(p.x, p.y, p.z, .1)).length; if (lost) bug('시민이 벽 속', lost);
      }
      if (performance.now() - slice > 40) { M.stats.t = i / 60 | 0; await new Promise(r => setTimeout(r)); slice = performance.now(); }
    }
    M.stats = { t: secs, maxCars, maxPeds, wanted: G.wanted.level, mission: G.mission && G.mission.def.title, done: G.save.done }; M.done = true;
  };
  return M;
})();
