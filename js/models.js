// 차량과 사람 모양, 그리고 한꺼번에 그리는 장치
'use strict';
(() => {
  const DK = '#23272b', GL = '#2c4450', CR = '#e9e2cf', LAMP = '#fff3cf', TAIL = '#e2382e';
  const wh = (x, f, b) => [[-x, f], [x, f], [-x, b], [x, b]];
  // m 질량, pow 가속, max 최고 속도(m/s), grip 접지력, c0 회전력
  G.VT = {
    sedan: { name: '가람 누비', L: 4.5, W: 1.86, H: 1.45, m: 1, pow: 10, max: 34, grip: 7.5, c0: .2, hp: 100, wr: .34, wheels: wh(.82, 1.4, -1.35) },
    hatch: { name: '콩알', L: 3.6, W: 1.7, H: 1.55, m: .8, pow: 10, max: 31, grip: 8.5, c0: .24, hp: 85, wr: .31, wheels: wh(.74, 1.12, -1.12) },
    sport: { name: '제비 GT', L: 4.4, W: 1.95, H: 1.2, m: 1, pow: 17, max: 48, grip: 8.5, c0: .21, hp: 90, wr: .36, wheels: wh(.86, 1.38, -1.32) },
    taxi: { name: '귤 택시', L: 4.5, W: 1.86, H: 1.6, m: 1, pow: 11, max: 36, grip: 8, c0: .21, hp: 100, wr: .34, wheels: wh(.82, 1.4, -1.35) },
    police: { name: '가람 순찰차', L: 4.6, W: 1.9, H: 1.6, m: 1.25, pow: 14, max: 42, grip: 8.5, c0: .22, hp: 160, wr: .35, wheels: wh(.84, 1.42, -1.37) },
    truck: { name: '든든 트럭', L: 5.6, W: 2.05, H: 2.6, m: 2, pow: 8, max: 27, grip: 6.5, c0: .17, hp: 150, wr: .4, wheels: wh(.86, 1.85, -1.6) },
    bus: { name: '마을버스', L: 9, W: 2.4, H: 2.95, m: 4, pow: 6, max: 24, grip: 7, c0: .13, hp: 260, wr: .46, wheels: wh(1.02, 2.9, -2.7) },
    scooter: { name: '배달 스쿠터', L: 1.9, W: .7, H: 1.1, m: .35, pow: 12, max: 30, grip: 10, c0: .3, hp: 70, wr: .26, wheels: [[0, .68], [0, -.62]], bike: true }
  };
  const lights = (g, y, zf, zb, x) => { for (const s of [-1, 1]) { g.box(s * x, y, zf, .36, .16, .06, LAMP); g.box(s * x, y + .03, zb, .34, .15, .06, TAIL); } return g; };
  function carBody(o) {
    const { L, W } = o, f = L / 2, P = new Geo, D = new Geo, T = new Geo, w = W;
    P.frustum(0, .3, o.belt - .16, w - .06, -f + .06, f - .06, w, -f, f, '#fff').frustum(0, o.belt - .16, o.belt, w, -f, f, w - .16, -f + .1, f - o.nose, '#fff');
    const [a, b, c, d] = o.cab; D.frustum(0, o.belt, o.roof, w - .22, a, b, w - .5, c, d, GL); P.frustum(0, o.roof, o.roof + .07, w - .46, c - .04, d + .04, w - .62, c + .08, d - .08, '#fff');
    const m = (c + d) / 2 - .1; P.frustum(0, o.belt, o.roof, w - .2, m - .06, m + .06, w - .48, m - .05, m + .05, '#fff');
    D.box(0, .36, f - .02, w - .08, .2, .12, DK).box(0, .36, -f + .02, w - .08, .2, .12, DK).box(0, .55, f, w * .42, .14, .05, DK).box(0, .55, -f - .01, .5, .14, .05, '#f4f4ef').box(0, .24, 0, w - .3, .16, L - .5, DK);
    for (const s of [-1, 1]) { P.box(s * (w / 2 + .06), o.belt + .08, b - .25, .2, .14, .12, '#fff'); for (const q of o.wheels) if (q[0] * s > 0) D.box(s * (w / 2 - .02), .36, q[1], .06, .62, .86, DK); D.box(s * (w / 2), o.belt - .28, m - .1, .02, .03, .2, CR); }
    lights(T, o.lampY || .6, f, -f, w / 2 - .28); return { P, D, T };
  }
  const shape = {
    sedan: o => carBody({ ...o, belt: .86, nose: .25, roof: 1.36, cab: [-1.6, .95, -1.05, .25] }),
    hatch: o => carBody({ ...o, belt: .86, nose: .3, roof: 1.46, cab: [-1.65, .95, -1.4, .35] }),
    sport: o => { const g = carBody({ ...o, belt: .72, nose: .7, roof: 1.12, cab: [-1.5, .75, -.85, 0], lampY: .52 }); g.P.box(0, 1.02, -2, 1.7, .06, .34, '#fff'); g.D.box(-.6, .86, -2, .08, .3, .1, DK).box(.6, .86, -2, .08, .3, .1, DK).box(0, .75, 1.35, .5, .04, 1, DK); return g; },
    taxi: o => { const g = shape.sedan(o); g.T.box(0, 1.56, -.4, .6, .22, .3, '#ffd98a'); g.D.box(0, .62, 0, 1.9, .16, 3.4, CR); return g; },
    police: o => { const g = shape.sedan(o); g.D.box(0, .66, 0, 1.94, .2, 4, '#1f7a8c').box(0, .5, 0, 1.94, .06, 4, '#f2c14e').box(0, 1.47, -.4, 1.3, .08, .34, DK); return g; },
    truck: o => { const P = new Geo, D = new Geo, T = new Geo; P.frustum(0, .4, 1.15, 1.95, .95, 2.75, 1.95, .95, 2.75, '#fff').frustum(0, 1.95, 2.05, 1.75, 1, 2.35, 1.6, 1.05, 2.25, '#fff'); D.frustum(0, 1.15, 1.95, 1.9, .98, 2.72, 1.75, 1, 2.35, GL).box(0, .45, 2.78, 1.95, .25, .1, DK).box(0, .5, -.9, 1.7, .25, 3.7, DK);
      D.box(0, 1.65, -.98, 2.05, 2, 3.56, '#f6efe0').box(0, 1.5, -.98, 2.08, .35, 3.58, '#ee6c4d').box(0, 1.65, -2.78, 1.8, 1.8, .04, '#dcd3c0'); lights(T, .75, 2.79, -2.8, .72); return { P, D, T }; },
    bus: o => { const P = new Geo, D = new Geo, T = new Geo; P.frustum(0, .4, 1.35, 2.4, -4.5, 4.5, 2.4, -4.5, 4.5, '#fff').frustum(0, 2.5, 2.95, 2.36, -4.45, 4.4, 2.1, -4.3, 4.2, '#fff'); D.frustum(0, 1.35, 2.5, 2.36, -4.46, 4.46, 2.32, -4.42, 4.38, GL).box(0, .42, 0, 2.3, .25, 8.8, DK).box(0, 1.05, 0, 2.43, .18, 9.03, CR); for (let k = -3; k <= 3; k += 1.5) P.box(0, 1.92, k, 2.37, 1.2, .12, '#fff');
      T.box(0, 2.66, 4.4, 1.5, .24, .08, '#ffc85a'); lights(T, .75, 4.51, -4.51, .85); return { P, D, T }; },
    scooter: () => { const P = new Geo, D = new Geo, T = new Geo; P.frustum(0, .3, .7, .34, -.75, -.1, .3, -.8, -.05, '#fff').box(0, .3, .12, .34, .08, .7, '#fff').frustum(0, .3, .95, .38, .38, .5, .26, .28, .4, '#fff').box(0, .5, .68, .16, .06, .5, '#fff'); D.box(0, .76, -.38, .3, .1, .72, DK).cyl(0, .85, .38, .04, .5, '#999', 6, .04, -.2).box(0, 1.05, .32, .7, .05, .06, DK).box(-.3, 1.05, .3, .12, .07, .08, '#111').box(.3, 1.05, .3, .12, .07, .08, '#111').box(0, 1.08, -.88, .5, .46, .46, '#ee6c4d').box(0, 1.2, -.88, .52, .08, .48, CR);
      T.box(0, .88, .5, .18, .14, .06, LAMP).box(0, .6, -.82, .2, .08, .05, TAIL); return { P, D, T }; }
  };

  const O = new THREE.Object3D(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), A = new THREE.Matrix4(), C = new THREE.Color(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(1, 1, 1);
  const cache = {}; const colOf = h => cache[h] || (cache[h] = new THREE.Color(h));
  // 매 프레임 필요한 만큼만 채워서 그리는 묶음
  class Pool {
    constructor(geo, mat, cap, shadow, colored = true) { const m = this.m = new THREE.InstancedMesh(geo, mat, cap); m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = !!shadow; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (colored) m.setColorAt(0, C.set('#fff')); this.cap = cap; this.n = 0; G.scene.add(m); }
    put(mat, color) { if (this.n >= this.cap) return; this.m.setMatrixAt(this.n, mat); if (color !== undefined) this.m.setColorAt(this.n, color.isColor ? color : colOf(color)); this.n++; }
    end() { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; this.n = 0; }
  }
  G.Pool = Pool;
  const pools = []; const mk = (...a) => { const p = new Pool(...a); pools.push(p); return p; };

  G.initModels = () => {
    const lam = new THREE.MeshLambertMaterial({ vertexColors: true }), paint = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#555' }), glow = new THREE.MeshBasicMaterial({ vertexColors: true }), flat = new THREE.MeshBasicMaterial();
    G.carPools = {};
    for (const k in G.VT) { const s = shape[k](G.VT[k]); G.carPools[k] = [mk(s.P.build(), paint, 60, true), mk(s.D.build(), paint, 60, true), mk(s.T.build(), glow, 60)]; }
    G.pWheel = mk(new Geo().cyl(0, 0, 0, 1, .7, '#1d2023', 9, 1, 0, Math.PI / 2).cyl(0, 0, 0, .55, .74, '#c9ccce', 6, .55, 0, Math.PI / 2).build(), lam, 420, false);
    G.pSiren = mk(new THREE.BoxGeometry(.6, .16, .28), flat, 40);
    // 사람
    const face = new Geo().add(new THREE.SphereGeometry(.17, 10, 8), '#fff', 0, 0, 0, 0, 0, 0, 1, 1.12, 1).box(-.06, .02, .165, .035, .05, .02, '#1b1b1b').box(.06, .02, .165, .035, .05, .02, '#1b1b1b').box(0, -.03, .175, .035, .05, .03, '#e8d8d0').build();
    const B = G.body = {
      torso: mk(new Geo().frustum(0, 0, .58, .34, -.11, .11, .46, -.13, .13, '#fff').frustum(0, .58, .66, .4, -.11, .11, .16, -.06, .06, '#fff').build(), lam, 90, true),
      head: mk(face, lam, 90, true), hair: mk(new Geo().add(new THREE.SphereGeometry(.19, 9, 6, 0, 6.3, 0, 1.7), '#fff', 0, .035, -.02, -.25).build(), lam, 90, true), hair2: mk(new Geo().add(new THREE.SphereGeometry(.195, 9, 6, 0, 6.3, 0, 1.7), '#fff', 0, .035, -.02, -.25).box(0, -.13, -.11, .3, .3, .13, '#fff').build(), lam, 90, true),
      uarm: mk(new Geo().frustum(0, -.3, .03, .1, -.05, .05, .13, -.065, .065, '#fff').build(), lam, 180, true), larm: mk(new Geo().frustum(0, -.27, 0, .085, -.045, .045, .095, -.05, .05, '#fff').ball(0, -.31, 0, .055, '#fff', 0).build(), lam, 180, true),
      uleg: mk(new Geo().frustum(0, -.45, .02, .14, -.075, .075, .17, -.09, .09, '#fff').build(), lam, 180, true), lleg: mk(new Geo().frustum(0, -.42, 0, .11, -.06, .06, .135, -.072, .072, '#fff').box(0, -.44, .05, .13, .1, .28, '#4a3f3a').build(), lam, 180, true),
      cap: mk(new Geo().cyl(0, .13, 0, .2, .1, '#fff', 10, .21).box(0, .09, .2, .28, .03, .16, '#333').build(), lam, 30, true), helmet: mk(new Geo().add(new THREE.SphereGeometry(.225, 12, 8, 0, 6.3, 0, 1.75), '#fff', 0, .02, -.01, -.2).box(0, .14, .2, .3, .05, .1, '#333').build(), lam, 10, true),
      bag: mk(new Geo().box(0, .3, -.28, .44, .46, .3, '#ee6c4d').box(0, .42, -.28, .46, .08, .32, '#f6efe0').build(), lam, 10, true), gun: mk(new Geo().box(0, -.34, .16, .07, .09, .42, '#f6efe0').cyl(0, -.24, .1, .075, .2, '#3ddbd0', 8, .075, Math.PI / 2).box(0, -.4, .03, .05, .13, .07, '#33566b').build(), lam, 10, true)
    };
    G.pBlob = mk(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ emissive: '#222' }), 420); G.pFire = mk(new THREE.IcosahedronGeometry(1, 0), flat, 160);
    const splat = G.canvas(64, 64, g => { g.fillStyle = '#fff'; const r = G.seeded(4); g.beginPath(); g.arc(32, 32, 16, 0, 7); g.fill(); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, d = 13 + r() * 14, s = 3 + r() * 4; g.beginPath(); g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, s, 0, 7); g.fill(); } });
    G.pSplat = mk(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: splat, alphaTest: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, emissive: '#1a1a1a' }), 420);
    G.pSkid = mk(new THREE.PlaneGeometry(.24, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#22252a', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 500, false, false);
    G.pRing = mk(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false, fog: false }), 30);
    G.pFish = mk(new Geo().ball(0, 0, 0, .34, '#e0983c', 1, .7).frustum(-.42, -.06, .06, .1, -.05, .05, .1, -.05, .05, '#c77f2c').add(new THREE.ConeGeometry(.24, .34, 4), '#d18a30', -.46, 0, 0, 0, 0, -Math.PI / 2, 1, 1, .4).ball(.18, .06, .26, .05, '#3a2010', 0).build(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6b3a08' }), 24, true, false);
    G.pBox = mk(new Geo().box(0, .25, 0, .5, .5, .5, '#ee6c4d').box(0, .32, 0, .52, .1, .52, '#f6efe0').build(), lam, 12, true);
    G.pArrow = mk(new Geo().cyl(0, .35, 0, .02, .7, '#fff', 4, .4).build(), flat, 6);
  };

  G.drawCar = c => {
    const T = G.VT[c.type], P = G.carPools[c.type]; O.position.set(c.x, c.y, c.z); O.rotation.set(c.pitch || 0, c.h, c.roll || 0, 'YXZ'); O.scale.setScalar(1); O.updateMatrix(); M.copy(O.matrix);
    P[0].put(M, c.dead ? '#2a2725' : c.color); P[1].put(M, c.dead ? '#3a3633' : '#ffffff'); P[2].put(M, c.dead ? '#222' : '#ffffff');
    const wob = c.wheelRot || 0;
    for (const w of T.wheels) { E.set(wob, w[1] > 0 ? (c.wheelTurn || 0) : 0, 0, 'YXZ'); A.compose(V1.set(w[0], T.wr, w[1]), Q.setFromEuler(E), V2.set(T.bike ? .14 : T.wr * .8, T.wr, T.wr)); G.pWheel.put(M2.multiplyMatrices(M, A), '#ffffff'); }
    if (c.type === 'police' && !c.dead) for (const s of [-1, 1]) { const on = c.siren && (Math.floor(G.time * 7) % 2 ? s > 0 : s < 0); A.makeTranslation(s * .33, 1.58, -.4); G.pSiren.put(M2.multiplyMatrices(M, A), s > 0 ? (on ? '#ff5a3c' : '#6b2a22') : (on ? '#4fb8ff' : '#22415c')); }
    if (c.splats) for (const s of c.splats) { A.copy(s.m); G.pSplat.put(M2.multiplyMatrices(M, A), s.c); }
  };
  // 사람 한 명: 관절 각도를 정해서 부위별로 놓는다
  const base = new THREE.Matrix4(), J = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  const joint = (parent, x, y, z, rx, rz, out) => { A.compose(V1.set(x, y, z), Q.setFromEuler(E.set(rx, 0, rz, 'XYZ')), one); return out.multiplyMatrices(parent, A); };
  G.drawPerson = p => {
    const B = G.body, s = p.sp || 0, run = clamp(s / 7, 0, 1), a = clamp(s / 2.2, 0, 1) * (.42 + run * .5), ph = p.phase || 0, sn = Math.sin(ph), cs = Math.cos(ph);
    let lL = sn * a, lR = -sn * a, kL = Math.max(0, cs) * a * 1.3, kR = Math.max(0, -cs) * a * 1.3, aL = -sn * a * .9, aR = sn * a * .9, eL = -.25 - run * 1.1, eR = eL, lean = run * .16, zA = .07, y = Math.abs(cs) * a * .05, hy = 0;
    if (s < .2) { const b = Math.sin(G.time * 2 + ph) * .02; aL = b; aR = -b; }
    if (p.pose === 'air') { lL = -.6; lR = .35; kL = .9; kR = .6; aL = aR = -.5; zA = .8; }
    if (p.pose === 'ride') { lL = lR = -1.35; kL = kR = 1.45; aL = aR = -1.1; eL = eR = -.25; lean = .12; zA = .12; }
    if (p.pose === 'wave') { aR = -2.7 + Math.sin(G.time * 6) * .3; eR = -.3; }
    if (p.aim) { aR = -Math.PI / 2 - (p.aimPitch || 0); eR = 0; aL = aR * .85; eL = -.35; }
    if (p.pose === 'down') { aL = -2.6; aR = -2.3; zA = .5; lL = .2; lR = -.15; kL = .3; }
    O.position.set(p.x, p.y + y, p.z); O.rotation.set(-(p.fall || 0) * 1.5, p.h, p.lean || 0, 'YXZ'); O.scale.setScalar(p.size || 1); O.updateMatrix(); base.copy(O.matrix); if (p.fall) base.multiply(A.makeTranslation(0, .12 * p.fall, 0));
    const T = joint(base, 0, .9 + hy, 0, lean, 0, new THREE.Matrix4()); B.torso.put(T, p.shirt);
    const H = joint(T, 0, .82, .01, -lean * .6, 0, J); B.head.put(H, p.skin); if (p.helmet) B.helmet.put(H, p.helmet); else (p.long ? B.hair2 : B.hair).put(H, p.hair); if (p.cap) B.cap.put(H, p.cap); if (p.bag) B.bag.put(T, '#ffffff');
    for (const e of [-1, 1]) { // 모델은 +z를 보므로 화면상 오른손은 -x
      const R = e < 0; joint(T, e * .285, .56, 0, (R ? aR : aL) - lean, e * zA, M); B.uarm.put(M, p.shirt); joint(M, 0, -.29, 0, R ? eR : eL, 0, M2); B.larm.put(M2, p.sleeve || p.skin); if (R && p.gun) B.gun.put(joint(M2, 0, 0, 0, Math.PI / 2, 0, M), '#ffffff');
      joint(base, e * .1, .92, 0, R ? lR : lL, 0, M); B.uleg.put(M, p.pants); joint(M, 0, -.44, 0, R ? kR : kL, 0, M2); B.lleg.put(M2, p.pants);
    }
  };

  // ---------- 효과 ----------
  const parts = [], splats = [], skids = [];
  G.puff = (x, y, z, o) => { if (parts.length > 460) parts.shift(); parts.push({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, t: 0, life: o.life || 1, r: o.r || .2, grow: o.grow || 0, c: o.c || '#fff', fire: o.fire }); };
  G.burst = (x, y, z, n, o) => { for (let i = 0; i < n; i++) { const s = o.speed || 4, a = rnd(6.283); G.puff(x, y, z, { ...o, vx: Math.cos(a) * rnd(s), vz: Math.sin(a) * rnd(s), vy: rnd(o.up || s), c: Array.isArray(o.c) ? pick(o.c) : o.c, r: (o.r || .15) * rnd(.6, 1.3), life: (o.life || .8) * rnd(.6, 1.2) }); } };
  G.splatAt = (x, y, z, nx, ny, nz, c, s = 1.6) => { O.position.set(x + nx * .03, y + ny * .03, z + nz * .03); O.up.set(0, Math.abs(ny) > .9 ? 0 : 1, Math.abs(ny) > .9 ? 1 : 0); O.lookAt(x + nx * 2, y + ny * 2, z + nz * 2); O.rotateZ(rnd(6.28)); O.scale.setScalar(s); O.updateMatrix(); splats.push({ m: O.matrix.clone(), c }); if (splats.length > 160) splats.shift(); };
  G.skid = (x, z, h) => { O.position.set(x, G.ground(x, z) + .03, z); O.rotation.set(0, h, 0); O.scale.setScalar(1); O.updateMatrix(); skids.push(O.matrix.clone()); if (skids.length > 480) skids.shift(); };
  G.stepFx = dt => { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g && p.y < .06) { p.y = .06; p.vy *= -.3; p.vx *= .6; p.vz *= .6; } } };
  G.drawFx = () => {
    for (const p of parts) { const k = p.t / p.life, r = p.r * (1 + p.grow * k) * (k > .6 ? (1 - k) / .4 : 1); O.position.set(p.x, p.y, p.z); O.rotation.set(p.t * 3, p.t * 2, 0); O.scale.setScalar(r); O.updateMatrix(); (p.fire ? G.pFire : G.pBlob).put(O.matrix, p.c); }
    for (const s of splats) G.pSplat.put(s.m, s.c); for (const m of skids) G.pSkid.put(m);
  };
  G.putAt = (pool, x, y, z, ry, sx, sy, sz, c) => { O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.set(sx, sy, sz); O.updateMatrix(); pool.put(O.matrix, c); };
  G.flushPools = () => { for (const p of pools) p.end(); };
})();
