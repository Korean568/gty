// 이야기 미션, 황금 붕어빵, 가게
'use strict';
(() => {
  const P = G.player, W = G.wanted;
  const side = (c, r, s, k = 0, o = 32.2) => { const [x, z] = G.blockCenter(c, r); return [{ x: x + k, z: z + o }, { x: x + o, z: z + k }, { x: x + k, z: z - o }, { x: x - o, z: z + k }][s]; };
  const man = (c, r, s, k = 5) => side(c, r, s, k, 26.4);
  const WHO = {
    bong: { name: '봉자 이모', shirt: '#e4572e', sleeve: '#f6efe0', pants: '#6d5c55', skin: '#f3c9a5', hair: '#5a3d2a', long: true }, dol: { name: '차돌', shirt: '#2a9d8f', sleeve: null, pants: '#33404d', skin: '#d79b72', hair: '#1c1c20', cap: '#ee6c4d' },
    moka: { name: '모카', shirt: '#f6efe0', sleeve: '#f6efe0', pants: '#7e5a4a', skin: '#e8b48c', hair: '#a5673a', cap: '#ffffff' }, duck: { name: '오리 선장', shirt: '#33566b', sleeve: '#33566b', pants: '#22303c', skin: '#e8b48c', hair: '#8a8782', cap: '#f2c14e' }
  };
  const talk = (...lines) => ({ enter() { G.talk(lines, G.mission.def.at); }, tick: () => !G.talking });
  const go = (p, text, o = {}) => ({ text, target: p, enter(m) { if (o.time) m.time = o.time; o.enter && o.enter(m); }, tick(m) { const near = dist2(P.x, P.z, p.x, p.z) < (o.r || 5), slow = !P.car || G.speed(P.car) < (o.v || 9); if (o.veh && (!P.car || P.car !== m[o.veh])) { m.hint = '타고 온 차가 필요해요'; return near && !P.car ? false : false; } m.hint = null; if (near && slow) { G.sfx('good', 0); G.burst(p.x, 1, p.z, 16, { c: ['#ffd23f', '#3ddbd0', '#ff5f7e'], speed: 5, up: 7, g: 12, r: .12, life: 1 }); o.done && o.done(m); return true; } } });
  const ride = (key, text) => ({ text, get target() { const c = G.mission[key]; return c ? { x: c.x, z: c.z, car: true } : null; }, tick: m => P.car === m[key] });
  const car = (m, key, type, x, z, h, o) => { for (const c of [...G.cars]) if (c !== P.car && dist2(c.x, c.z, x, z) < 7) G.removeCar(c); m[key] = G.spawnCar(type, x, z, h, { keep: true, ...o }); m.cars.push(m[key]); return m[key]; };
  G.myScooter = (x, z, h) => { let c = G.cars.find(c => c.mine && !c.dead); if (!c || dist2(c.x, c.z, x, z) > 60) { if (c && c !== P.car) G.removeCar(c); if (P.car !== c || !c) { for (const o of [...G.cars]) if (!o.mine && o !== P.car && dist2(o.x, o.z, x, z) < 4) G.removeCar(o); c = G.spawnCar('scooter', x, z, h, { mine: true, keep: true, color: '#3ddbd0' }); } } c.hp = c.T.hp; c.fire = 0; return c; };
  const HOME = side(3, 2, 3, -3, 30.2); G.HOME = HOME;

  G.MISSIONS = [
    { title: '떡볶이가 식기 전에', who: 'bong', at: man(3, 2, 3), pay: 30000, steps: [
      talk(['봉자 이모', '누리야, 마침 잘 왔다! 주문이 세 집이나 밀렸어.'], ['한누리', '맡겨 주세요. 제 스쿠터가 가람시에서 제일 빨라요.'], ['봉자 이모', '빠른 것보다 안 식는 게 중요해. 얼른 다녀와!']),
      Object.assign(ride('bike', '청록색 배달 스쿠터에 타세요 (E)'), { enter(m) { m.bike = G.myScooter(HOME.x, HOME.z, 0); } }),
      go(side(1, 3, 1), '배달 1/3 · 솔고개 집', { veh: 'bike', time: 130 }), go(side(0, 4, 0), '배달 2/3 · 은하마을 아파트', { veh: 'bike' }), go(side(2, 5, 0), '배달 3/3 · 달맞이거리 가게', { veh: 'bike' }),
      { ...go(side(3, 2, 3, 5), '봉자 이모에게 돌아가세요'), enter(m) { m.time = 0; } },
      talk(['봉자 이모', '다들 뜨끈하다고 난리더라! 자, 배달비.'], ['봉자 이모', '그런데 요즘 시장 간판이 하나둘 없어져. 이상하지 않니?'])] },
    { title: '사라진 간판', who: 'bong', at: man(3, 2, 3), pay: 50000, steps: [
      talk(['봉자 이모', '누리야! 저 트럭이 우리 가게 간판을 떼어 갔어!'], ['한누리', '페인트 총으로 앞유리를 덮어 버릴게요.'], ['봉자 이모', '차 탄 채로도 쏠 수 있지? 여섯 번만 맞혀!']),
      { text: '도망가는 트럭에 페인트를 맞히세요 (0/6)', get target() { const c = G.mission.van; return c && { x: c.x, z: c.z, car: true }; }, enter(m) { G.noCrime = true; m.n = 0; m.time = 170; G.myScooter(HOME.x, HOME.z, 0); const c = car(m, 'van', 'truck', G.X(3) + 3.2, G.X(2) - 32, Math.PI, { driver: 'ai', cruise: 13, fleeV: 14.5, color: '#4a4f58', god: true }); G.setEdge(c, [3, 2], [3, 1], 36); m.def.steps[1].text = '도망가는 트럭에 페인트를 맞히세요 (0/6)'; m.onPaint = q => { if (q === c) { m.n++; m.def.steps[1].text = `도망가는 트럭에 페인트를 맞히세요 (${Math.min(6, m.n)}/6)`; } }; }, tick(m) { const c = m.van; c.flee = 1; if (dist2(c.x, c.z, P.x, P.z) > 260) return '트럭을 놓쳤어요'; if (m.n >= 6 || P.car === c) { if (P.car !== c) c.driver = null; c.hand = true; m.time = 0; G.noCrime = false; const p = G.spawnPed(0, 1e9); if (p) { Object.assign(p, { x: c.x + Math.cos(c.h) * 2, z: c.z - Math.sin(c.h) * 2 }); G.scare(p, c.x, c.z); G.say(p, '번쩍그룹이 시킨 거예요!'); } return true; } } },
      { text: '멈춘 트럭에서 간판을 꺼내세요', get target() { const c = G.mission.van; return { x: c.x, z: c.z, car: true }; }, tick(m) { if (dist2(m.van.x, m.van.z, P.x, P.z) < 5.5 && (!P.car || G.speed(P.car) < 3)) { G.sfx('good', 0); G.toast('간판을 되찾았어요', 'good'); return true; } } },
      go(side(3, 2, 3, 5), '간판을 봉자 이모에게 가져다주세요'), talk(['봉자 이모', '우리 간판! 번쩍그룹이 시장을 밀고 주차장을 지으려나 봐.'], ['봉자 이모', '정비소 차돌이를 찾아가 봐. 빠른 차가 필요할 거야.'])] },
    { title: '차돌의 시험 주행', who: 'dol', at: man(2, 6, 0), pay: 70000, steps: [
      talk(['차돌', '봉자 이모한테 들었어. 내가 고친 차가 있는데, 시험 주행 좀 해 줄래?'], ['차돌', '다리 두 개를 건너서 섬을 한 바퀴! Shift를 누르면 터보야.']),
      Object.assign(ride('fast', '차돌이 고친 차에 타세요 (E)'), { enter(m) { const p = side(2, 6, 0, 0, 29.5); car(m, 'fast', 'sport', p.x, p.z, Math.PI / 2, { color: '#ffd23f' }); } }),
      ...[[4, 7], [5, 7], [8, 7], [8, 4], [5, 4], [5, 1], [4, 1], [1, 1], [1, 7]].map((n, i, a) => go({ x: G.X(n[0]), z: G.X(n[1]) }, `체크포인트 ${i + 1}/${a.length}`, { veh: 'fast', r: 11, v: 99, time: i ? 0 : 165 })),
      { ...go(side(2, 6, 0, 4), '정비소로 돌아가세요'), enter(m) { m.time = 0; } }, talk(['차돌', '완벽해! 이 차는 이제 네가 필요할 때 써.'], ['차돌', '참, 강 건너 빵집 모카가 배달할 사람을 찾던데.'])], after() { G.save.fast = true; } },
    { title: '흔들리면 안 되는 케이크', who: 'moka', at: man(5, 3, 3), pay: 80000, steps: [
      talk(['모카', '병원에 있는 친구 생일이에요. 삼 단 케이크를 꼭 전해 주세요!'], ['모카', '부딪히면 무너져요. 케이크 상태를 잘 봐 주세요.']),
      Object.assign(ride('van', '모카의 트럭에 타세요 (E)'), { enter(m) { const p = side(5, 3, 3, -4, 29.5); car(m, 'van', 'truck', p.x, p.z, 0, { color: '#e88aa0' }); m.cake = 100; } }),
      { ...go(side(2, 2, 0), '가람병원까지 조심히 배달하세요', { veh: 'van', time: 120, enter(m) { m.onDamage = d => { m.cake -= d * 2.6; G.toast('케이크가 흔들렸어요!', 'bad'); }; } }), bar: m => ['케이크', m.cake / 100], check: m => m.cake <= 0 && '케이크가 무너졌어요' },
      talk(['한누리', '배달 왔습니다! 촛불도 그대로예요.'], ['한누리', '어, 봉자 이모 전화네. 번쩍그룹 서류를 찾았다고?'])] },
    { title: '번쩍그룹의 비밀 서류', who: 'bong', at: man(3, 2, 3), pay: 100000, steps: [
      talk(['봉자 이모', '유리마루 번쩍그룹 건물 앞에 가짜 계약서가 있대.'], ['한누리', '제가 몰래 가져올게요.'], ['봉자 이모', '경보가 울리면 골목으로 숨어. 안 보이면 못 쫓아와!']),
      go(side(5, 0, 0), '번쩍그룹 건물 앞에서 서류를 챙기세요', { box: 1, done() { G.setWanted(2); G.toast('경보가 울렸어요!', 'bad'); G.sfx('alert', 0); } }),
      { text: '추격을 따돌리세요 (숨거나 도색하기)', tick: () => W.level === 0 }, go(side(3, 2, 3, 5), '서류를 봉자 이모에게 전하세요'),
      talk(['봉자 이모', '역시 계약서가 가짜였어! 내일이면 다 밝혀질 거야.'], ['봉자 이모', '빼앗긴 간판은 부두 창고에 있대. 오리 선장을 만나 봐.'])] },
    { title: '간판이 돌아오는 밤', who: 'duck', at: man(1, 6, 1), pay: 200000, steps: [
      talk(['오리 선장', '번쩍그룹이 간판을 배에 실으려 하네. 세 곳에 숨겨 뒀어.'], ['한누리', '전부 찾아서 시장에 다시 걸게요.'], ['오리 선장', '검은 차들이 방해할 거야. 조심하게!']),
      ...[[1, 7, 3], [0, 6, 2], [2, 7, 0]].map(([c, r, s], i) => go(side(c, r, s), `간판 상자 ${i + 1}/3 찾기`, { time: i ? 0 : 230, box: 1, done(m) { if (i < 2) { const n = G.nearNode(P.x + 70, P.z - 70); car(m, 'r' + i, 'sedan', G.X(n[0]), G.X(n[1]), 0, { driver: 'ram', color: '#1d2023' }); G.toast('번쩍그룹 차가 나타났어요!', 'bad'); } } })),
      go(side(3, 2, 3, 5), '간판을 싣고 별빛시장으로 달리세요'), { enter(m) { m.time = 0; for (const c of m.cars) if (c.driver === 'ram') { c.driver = 'ai'; c.cruise = 11; G.setEdge(c, G.nearNode(c.x, c.z), pick(G.neighbors(...G.nearNode(c.x, c.z))), 13); } }, tick: () => true },
      talk(['봉자 이모', '간판이 전부 돌아왔어! 시장이 다시 반짝이네.'], ['한누리', '이모, 저 배고파요. 떡볶이 하나만요.'], ['봉자 이모', '하나가 뭐야, 평생 공짜지!'])], after() { G.ending(); } }
  ];

  // ---------- 진행 ----------
  G.startMission = i => { const def = G.MISSIONS[i]; G.mission = { i, def, step: -1, time: 0, cars: [] }; G.ui.banner(def.title, '미션 ' + (i + 1)); G.sfx('start', 0); next(); };
  function next() { const m = G.mission; m.step++; const s = m.def.steps[m.step]; if (!s) return finish(); s.enter && s.enter(m); }
  function clean(m) { G.noCrime = false; for (const c of m.cars) { c.keep = false; c.god = false; if (c.driver === 'ram') { c.driver = null; } } G.talking = null; }
  function finish() { const m = G.mission; G.mission = null; clean(m); G.save.done = Math.max(G.save.done, m.i + 1); G.money(m.def.pay); G.ui.banner('미션 성공', m.def.title + ' · +' + won(m.def.pay)); G.sfx('win', 0); m.def.after && m.def.after(); G.store(); }
  G.failMission = why => { const m = G.mission; if (!m) return; G.mission = null; clean(m); G.ui.banner('다시 해 봐요', why); G.sfx('fail', 0); };
  G.target = () => { const m = G.mission; if (m) { const s = m.def.steps[m.step]; return s && s.target; } const n = G.MISSIONS[G.save.done]; return n ? { ...n.at, giver: true } : null; };

  // 붕어빵 위치: 건물과 겹치지 않는 곳만 고른다
  G.placeFish = () => { const R = G.seeded(77), out = [], q = []; while (out.length < 20) { const c = [0, 1, 2, 3, 5, 6, 7][Math.floor(R() * 7)], r = Math.floor(R() * 8), [x, z] = G.blockCenter(c, r), px = x + (R() - .5) * 46, pz = z + (R() - .5) * 46; G.solids.query(px - 1, pz - 1, px + 1, pz + 1, q); if (q.length || out.some(f => dist2(f.x, f.z, px, pz) < 55)) { if (R() < .998) continue; } if (!q.length) out.push({ x: px, z: pz }); } G.fish = out; };
  const FOOD = [side(3, 1, 3, -8, 26), side(5, 4, 1, -8, 26)];
  G.spots = () => [{ ...G.wash, k: '세', c: '#3ddbd0' }, ...FOOD.map(f => ({ ...f, k: '밥', c: '#ffa94d' }))]; let washCd = 0;
  G.stepMission = dt => {
    const m = G.mission; washCd -= dt; G.prompt = null; if (G.over) return; // 쓰러지거나 붙잡힌 동안에는 대화도 가게도 안 된다
    if (m) { const s = m.def.steps[m.step]; if (m.time > 0 && !G.talking) { m.time -= dt; if (m.time <= 0) return G.failMission('시간이 다 됐어요'); if (m.time < 10 && Math.floor(m.time) !== m.lt) { m.lt = Math.floor(m.time); G.sfx('tick', 0); } }
      for (const c of m.cars) if (c.dead && c.driver !== 'ram' && !/^r\d/.test(Object.keys(m).find(k => m[k] === c) || '')) return G.failMission('차가 망가졌어요'); if (m.bike && m.bike.dead) return G.failMission('스쿠터가 망가졌어요'); const bad = s.check && s.check(m); if (bad) return G.failMission(bad); const r = s.tick(m, dt); if (typeof r === 'string') return G.failMission(r); if (r) next(); }
    else { const i = G.save.done, d = G.MISSIONS[i]; if (d && P.car && dist2(P.x, P.z, d.at.x, d.at.z) < 9 && G.speed(P.car) < 4) G.prompt = `[E] 차에서 내려 ${WHO[d.who].name}와 이야기하세요`; if (d && dist2(P.x, P.z, d.at.x, d.at.z) < 3.4 && !P.car) { if (W.level) G.prompt = '먼저 추격을 따돌리세요'; else { G.prompt = `[E] ${WHO[d.who].name}와 이야기하기`; if (G.pressed.KeyE) { G.pressed.KeyE = false; G.startMission(i); } } } }
    if (!P.car && !G.talking) for (const f of FOOD) if (dist2(P.x, P.z, f.x, f.z) < 2.6) { G.prompt = P.hp >= 100 ? '모락모락 어묵 가게 · 지금은 배불러요' : '[E] 어묵 먹고 체력 채우기 · 3,000원'; if (G.pressed.KeyE && P.hp < 100) { G.pressed.KeyE = false; if (G.save.money >= 3000) { G.money(-3000); P.hp = 100; G.sfx('good', 0); G.toast('뜨끈하다! 체력이 가득 찼어요', 'good'); } else G.toast('돈이 모자라요', 'bad'); } }
    if (P.car && washCd <= 0 && Math.abs(P.x - G.wash.x) < 3.5 && Math.abs(P.z - G.wash.z) < 5) { const c = P.car, need = c.hp < c.T.hp || c.splats.length || W.level; if (need) { washCd = 6; if (G.save.money < 8000) G.toast('도색하려면 8,000원이 필요해요', 'bad'); else { G.money(-8000); c.hp = c.T.hp; c.fire = 0; c.splats = []; c.paint = 0; if (c.type !== 'police' && c.type !== 'taxi') c.color = pick(['#ff5f7e', '#3ddbd0', '#ffd23f', '#9b6bff', '#7be35f', '#f4efe6', '#ff8a3c']); G.burst(c.x, 1.5, c.z, 30, { c: ['#dff4f7', '#8fd3df', c.color], speed: 5, up: 6, g: 9, r: .18, life: 1.2 }); G.sfx('splash', 0); if (W.level && !W.seen) { G.setWanted(0); G.toast('새 색으로 칠했어요. 추격이 끝났어요!', 'good'); if (G.mission && G.mission.onLost) G.mission.onLost(); } else G.toast(W.level ? '수리 완료! 경찰이 보고 있어서 추격은 계속돼요' : '새 차처럼 반짝여요', 'good'); } } }
    G.fish.forEach((f, i) => { if (!G.save.fish.includes(i) && dist2(P.x, P.z, f.x, f.z) < 1.8 && P.y < 3) { G.save.fish.push(i); G.money(5000); G.burst(f.x, 1.2, f.z, 20, { c: ['#ffd23f', '#ffb03a'], speed: 5, up: 7, g: 11, r: .12, life: 1 }); G.sfx('coin', 0); G.toast(`황금 붕어빵 ${G.save.fish.length}/20`, 'good'); if (G.save.fish.length === 20) { G.money(300000); G.ui.banner('붕어빵 박사', '20개를 모두 찾았어요 · +300,000원'); } G.store(); } });
  };
  G.drawMission = () => {
    const t = G.target(), bob = Math.sin(G.time * 3) * .12, m = G.mission;
    if (t) { const y = G.ground(t.x, t.z), big = m && m.def.steps[m.step].text && /체크/.test(m.def.steps[m.step].text); if (!t.car && !t.giver) { const r = big ? 9 : 3 + Math.sin(G.time * 4) * .15; G.putAt(G.pRing, t.x, y, t.z, 0, r, big ? 4 : 1.6, r, '#ffd23f'); if (m && /상자/.test(m.def.steps[m.step].text || '')) G.putAt(G.pBox, t.x, y, t.z, G.time, 2, 2, 2, '#ffffff'); } G.putAt(G.pArrow, t.x, y + (t.giver ? 2.3 : 3.1) + bob, t.z, G.time * 2, 1, 1, 1, t.giver ? '#ff5f7e' : '#ffd23f'); }
    const n = G.MISSIONS[m ? m.i : G.save.done]; if (n && dist2(n.at.x, n.at.z, P.x, P.z) < 120) { const w = WHO[n.who], d = dist2(n.at.x, n.at.z, P.x, P.z); G.drawPerson({ ...w, sleeve: w.sleeve || null, x: n.at.x, y: .15, z: n.at.z, h: d < 14 ? Math.atan2(P.x - n.at.x, P.z - n.at.z) : n.h || 0, phase: 1, pose: d > 4 && d < 25 ? 'wave' : null }); }
    G.fish.forEach((f, i) => { if (!G.save.fish.includes(i)) G.putAt(G.pFish, f.x, 1.25 + bob, f.z, G.time * 1.8 + i, 1, 1, 1); }); for (const f of FOOD) G.putAt(G.pRing, f.x, .15, f.z, 0, 1.2, .7, 1.2, '#ffa94d'); G.putAt(G.pRing, G.wash.x, .18, G.wash.z, 0, 2.6, .7, 2.6, '#3ddbd0');
  };
})();
