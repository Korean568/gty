// 개발용 자동 플레이: 주소 뒤에 ?auto=0,1 을 붙이면 해당 미션을 끝까지 돌려 본다
window.AUTO = (() => {
  const P = G.player, dt = 1 / 60, A = { st: 0, rev: 0, out: [], done: false };
  A.begin = () => { if (G.state !== 'play') G.play(); G.manual = true; G.quiet = true; G.state = 'play'; };
  // 목표까지 도로를 따라 직접 운전 (사람보다 조금 서툰 정도)
  A.steer = (tx, tz, top = 18) => {
    const c = P.car, K = G.keys, f = c.f || 0;
    if (!A.goal || dist2(A.goal[0], A.goal[1], tx, tz) > 30 || A.car !== c || A.replan) {
      A.goal = [tx, tz]; A.car = c; A.replan = false;
      const N = G.route(G.nearNode(c.x, c.z), G.nearNode(tx, tz)).map(n => [G.X(n[0]), G.X(n[1])]);
      if (N.length > 1 && dist2(c.x, c.z, ...N[1]) < 76) N.shift();
      if (N.length > 1 && dist2(tx, tz, ...N[N.length - 2]) < 76) N.pop();
      A.path = dist2(c.x, c.z, tx, tz) < 34 ? [] : N;
    }
    while (A.path.length && dist2(c.x, c.z, ...A.path[0]) < 9) { A.from = A.path.shift(); }
    let gx = tx, gz = tz; const last = !A.path.length;
    if (!last) {
      [gx, gz] = A.path[0]; const ex = gx - c.x, ez = gz - c.z, l = Math.hypot(ex, ez);
      // 오른쪽 차로 위의 조금 앞을 바라본다
      if (Math.abs(ex) > Math.abs(ez)) { gz += Math.sign(ex) * 3; gx = c.x + Math.sign(ex) * Math.min(l, 16); } else { gx -= Math.sign(ez) * 3; gz = c.z + Math.sign(ez) * Math.min(l, 16); }
    }
    const a = angDiff(c.h, Math.atan2(gx - c.x, gz - c.z)), d = last ? dist2(c.x, c.z, tx, tz) : dist2(c.x, c.z, ...A.path[0]);
    let want = last ? 3 + d * .5 : Math.min(top, 6 + d * .3); const gap = G.gapAhead(c, 22);
    if (gap < 22) want = Math.min(want, gap < 2 ? 0 : Math.max(2, gap * .7)); if (Math.abs(a) > .5) want = Math.min(want, 6);
    if (A.rev > 0) { A.rev--; K.KeyS = true; K.KeyA = a < 0; K.KeyD = a > 0; if (!A.rev) A.replan = true; return; }
    A.st = Math.abs(f) < 1 ? A.st + 1 : 0; if (A.st > 150) { A.st = 0; A.rev = 70; }
    K.KeyW = f < want; K.KeyS = f > want + 3; K.KeyA = a > .05; K.KeyD = a < -.05;
  };
  // 경찰 추격: 도로를 달리며 도망칠 때 순찰차가 따라붙는지 본다
  A.chase = async (level, secs = 60) => {
    A.begin(); G.over = 0; if (P.car) G.leaveCar(true); const c = G.myScooter(G.HOME.x, G.HOME.z, 0); c.god = true; P.x = c.x; P.z = c.z; G.enterCar(c); G.setWanted(level); const goals = [[7, 1], [1, 7], [7, 7], [0, 0]]; let g = 0, seen = 0, near = 0, max = 0, stuck = 0, n = 0, slice = performance.now(), caught = 0; const cc = G.caught; G.caught = () => { caught++; };
    for (let i = 0; i < secs * 60; i++) { G.keys = {}; G.invul = 1; G.wanted.heat = G.wanted.level = level; const [x, z] = goals[g].map(G.X); if (dist2(P.x, P.z, x, z) < 14) g = (g + 1) % 4; A.steer(x, z); G.step(dt); const C = G.cars.filter(q => q.driver === 'cop'); n++; max = Math.max(max, C.length); seen += G.wanted.seen; near += C.some(q => dist2(q.x, q.z, P.x, P.z) < 25); stuck += C.length ? C.filter(q => G.speed(q) < 1).length / C.length : 0; if (performance.now() - slice > 40) { await new Promise(r => setTimeout(r)); slice = performance.now(); } }
    G.caught = cc; G.keys = {}; return { level, max, seen: +(seen / n).toFixed(2), near25: +(near / n).toFixed(2), stopped: +(stuck / n).toFixed(2), caught };
  };
  A.mission = async (i, limit = 400) => {
    A.begin(); G.save.done = i; const log = [], a = G.MISSIONS[i].at; let t = 0, step = -2, fail = '', slice = performance.now();
    if (P.car) G.leaveCar(true); G.setWanted(0); P.hp = 100; P.x = a.x + 1; P.z = a.z + 1; P.y = .2; P.down = P.fall = 0; G.pressed.KeyE = true; G.step(dt);
    if (!G.mission) return { i: i + 1, ok: false, why: G.prompt };
    const hits = [], dc = G.damageCar; G.damageCar = (c, d, p) => { if (c === P.car && d > 2) hits.push(`${t | 0}s ${c.x | 0},${c.z | 0} -${d.toFixed(0)}`); dc(c, d, p); }; const ff = G.failMission; G.failMission = w => { fail = w; ff(w); };
    while (t < limit && G.mission) {
      const m = G.mission, s = m.def.steps[m.step], T = s.target; G.invul = 1; G.keys = {};
      if (m.step !== step) { step = m.step; log.push(`${step}@${t | 0}${m.time > 0 ? '(' + (m.time | 0) + ')' : ''}`); }
      if (G.talking) { if (Math.floor(t * 60) % 20 === 0) G.pressed.KeyE = true; }
      else if (!P.car) { const c = T && T.car && G.cars.find(c => c.x === T.x && c.z === T.z && !c.driver) || G.cars.find(c => c.mine && !c.dead) || G.cars.filter(c => !c.driver && !c.dead && !c.fire).sort((x, y) => dist2(x.x, x.z, P.x, P.z) - dist2(y.x, y.z, P.x, P.z))[0]; if (c) { P.x = c.x; P.z = c.z; G.enterCar(c); } }
      else if (T) {
        A.steer(T.x, T.z); const v = m.van;
        if (v && m.onPaint && m.n < 6 && dist2(P.x, P.z, v.x, v.z) < 40 && Math.floor(t * 60) % 30 === 0) { G.cam.set(P.x, 4, P.z); G.camDir.set(v.x - P.x, -2.4, v.z - P.z).normalize(); G.shoot(); }
      }
      else { const E = [[1, 1], [0, 6], [3, 8], [2, 3]], e = E[A.e = A.e || 0].map(G.X); A.steer(e[0], e[1], 26); if (dist2(P.x, P.z, ...e) < 14) A.e = (A.e + 1) % 4; const q = G.cars.filter(q => q.driver === 'cop' && !q.stun && dist2(q.x, q.z, P.x, P.z) < 28)[0]; if (q && Math.floor(t * 60) % 27 === 0) { G.cam.set(P.x, 4, P.z); G.camDir.set(q.x - P.x, -2.6, q.z - P.z).normalize(); G.shoot(); } }
      G.step(dt); t += dt;
      if (performance.now() - slice > 40) { await new Promise(r => setTimeout(r)); slice = performance.now(); }
    }
    G.keys = {}; G.failMission = ff; G.damageCar = dc;
    return { i: i + 1, ok: G.save.done === i + 1, t: t | 0, fail, stuck: G.mission ? G.mission.step : '', steps: log.join(' '), hits: hits.slice(0, 14).join(' | '), at: `${P.x | 0},${P.z | 0}` };
  };
  const q = new URLSearchParams(location.search).get('auto');
  if (q) (async () => { for (const i of q.split(',')) { try { A.out.push(i[0] === 'c' ? await A.chase(+i[1]) : await A.mission(+i)); } catch (e) { A.out.push(i + ' ' + e.stack); } } A.done = true; })();
  return A;
})();
