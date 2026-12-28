// 가람시: 땅, 건물, 가로 소품, 하늘
'use strict';
(() => {
  // V 주택가  S 상가  M 시장  T 고층  O 등대탑  P 공원  A 아파트  K 학교  D 부두  H 병원  C 경찰서  W 정비소
  const MAP = ['VVSS~TTS', 'VPSM~TOT', 'AVHS~TPT', 'AVSS~SCV', 'AAPS~MKV', 'AASV~SVV', 'DDWS~SPA', 'DDDS~SAA'];
  const NAMES = { V: '솔고개', S: '달맞이거리', M: '별빛시장', T: '유리마루', O: '등대탑 광장', P: '솔숲공원', A: '은하마을', K: '가람학교', D: '가람부두', H: '가람병원', C: '가람경찰서', W: '차돌 정비소' };
  G.blockAt = (x, z) => { const c = Math.floor(x / 72) + 4, r = Math.floor(z / 72) + 4; return (MAP[r] || '')[c] || null; };
  G.areaName = (x, z) => { const b = G.blockAt(x, z); return b === '~' ? (x > 12 && x < 60 ? '가람강' : '강변길') : b ? (b === 'S' && x > 0 ? '새벽로' : NAMES[b]) : '해안도로'; };
  G.MAP = MAP;
  G.blockCenter = (c, r) => [G.X(c) + 36, G.X(r) + 36];
  G.findBlock = (ch, n = 0) => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (MAP[r][c] === ch && n-- === 0) return [c, r]; };

  const SHOPS = ['반짝분식', '구름세탁소', '달빛책방', '고래약국', '콩콩커피', '새벽빵집', '도토리국수', '파도노래방', '느티나무한의원', '별무리안경', '해달치과', '토마토김밥', '오르골음악학원', '바람자전거', '은하문구', '솔방울미용실', '두근두근치킨', '무지개꽃집', '초록부동산', '너구리게임방', '참새방앗간', '모락모락만두', '단비우산', '번쩍전자', '물결목욕탕', '감자튀김집', '조약돌카페', '봄날사진관', '동그라미피자', '부엉이독서실', '햇살과일', '나무늘보침구', '101동', '102동', '103동', '104동', '가람병원', '경찰서', '차돌 정비소', '세차 · 도색', '가람학교', '별빛시장', '번쩍그룹', '가람부두', '1번 창고', '2번 창고', '3번 창고', '등대탑'];
  const SIGNCOL = [['#e4572e', '#fff6e0'], ['#1f7a8c', '#fff'], ['#f2c14e', '#3a2618'], ['#3d5a45', '#f7f0d8'], ['#6a4c93', '#fff'], ['#fdf6e3', '#c0392b'], ['#22384f', '#ffd98a'], ['#e88aa0', '#fff']];

  // ---------- 그림 재질 ----------
  function facade(kind) {
    const lit = G.seeded(kind.length * 77 + 5);
    const draw = night => (g, w, h) => {
      const c = w / 4, f = h / 4;
      g.fillStyle = night ? '#000' : kind === 'glass' ? '#dfe9ee' : '#fff'; g.fillRect(0, 0, w, h);
      if (!night && kind === 'brick') for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(90,50,30,.13)'; g.fillRect(0, y, w, 1); for (let x = (y / 8 % 2) * 8; x < w; x += 16) g.fillRect(x, y, 1, 8); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const on = lit() < (kind === 'glass' ? .4 : .45), warm = lit() < .75 ? '#ffd48a' : '#cfe6ff';
        let r = kind === 'glass' ? [3, 5, c - 6, f - 14] : kind === 'apt' ? [5, 12, c - 10, f - 24] : [14, 14, c - 28, f - 30];
        const x = i * c + r[0], y = j * f + r[1];
        if (night) { if (on) { g.fillStyle = warm; g.fillRect(x, y, r[2], r[3]); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + r[3] * .6, r[2] * .5, r[3] * .4); } continue; }
        const gr = g.createLinearGradient(x, y, x + r[2], y + r[3]);
        if (kind === 'glass') { gr.addColorStop(0, '#6fa3b8'); gr.addColorStop(1, '#3d6a80'); } else { gr.addColorStop(0, '#6c8796'); gr.addColorStop(1, '#3c4f5c'); }
        g.fillStyle = gr; g.fillRect(x, y, r[2], r[3]);
        g.fillStyle = 'rgba(255,255,255,.75)'; if (kind !== 'glass') g.fillRect(x + r[2] / 2 - 1, y, 2, r[3]);
        if (kind === 'apt') { g.fillStyle = '#d8d8d2'; g.fillRect(x - 3, y + r[3] - 6, r[2] + 6, 8); }
        if (kind === 'brick') { g.fillStyle = '#e8e2d6'; g.fillRect(x - 3, y + r[3], r[2] + 6, 4); }
      }
    };
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: G.canvas(256, 256, draw(false), true), emissive: 0xffffff, emissiveIntensity: 0 });
    const s = lit; for (let i = 0; i < 64; i++) s();
    m.emissiveMap = G.canvas(256, 256, draw(true), true); return m;
  }
  function shopfront() {
    const draw = night => (g, w, h) => {
      g.fillStyle = night ? '#000' : '#cfc6b8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const x = i * w / 4; g.fillStyle = night ? ['#ffcf87', '#ffe9bf', '#bfe8ff', '#ffc0a0'][i] : ['#4b6470', '#5b6d62', '#54606e', '#6d5c55'][i];
        g.fillRect(x + 6, 22, w / 4 - 12, h - 30);
        g.fillStyle = night ? '#6b4a22' : '#2b3338'; g.fillRect(x + w / 4 - 44, 40, 3, h - 48);
        for (let s = 0; s < 2; s++) { const y = 70 + s * 26; g.fillStyle = night ? 'rgba(70,35,10,.6)' : '#c9b394'; g.fillRect(x + 11, y, 62, 3); for (let k = 0; k < 6; k++) { g.fillStyle = night ? 'rgba(90,40,10,.45)' : ['#d8a24a', '#c8553d', '#84a98c', '#e9d8a6'][(k + i + s) % 4]; g.beginPath(); g.arc(x + 17 + k * 10, y - 5, 4 + (k + i) % 2, 0, 7); g.fill(); } }
        if (!night) { g.fillStyle = ['#c8553d', '#2a9d8f', '#e9b44c', '#5e6f9e'][i]; g.fillRect(x + 2, 4, w / 4 - 4, 16); g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 8; k += 2) g.fillRect(x + 2 + k * 15, 4, 15, 16); }
      }
    };
    return new THREE.MeshLambertMaterial({ vertexColors: true, map: G.canvas(512, 128, draw(false), true), emissiveMap: G.canvas(512, 128, draw(true), true), emissive: 0xffffff, emissiveIntensity: 0 });
  }
  function signs() {
    const t = G.canvas(1024, 1024, (g, w, h) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      SHOPS.forEach((s, i) => {
        const x = (i % 4) * 256, y = Math.floor(i / 4) * 80, k = i >= 32 && i < 36 ? ['#f4f1ea', '#33566b'] : SIGNCOL[(i * 5 + (i >> 3)) % 8];
        g.fillStyle = k[0]; g.fillRect(x, y, 256, 80); g.strokeStyle = k[1]; g.lineWidth = 3; g.strokeRect(6, y + 6, 0, 0); g.strokeRect(x + 7, y + 7, 242, 66);
        g.fillStyle = k[1]; let f = 46; g.font = `900 ${f}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`;
        while (g.measureText(s).width > 222) g.font = `900 ${f -= 2}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`;
        g.fillText(s, x + 128, y + 43);
      });
    });
    return new THREE.MeshLambertMaterial({ vertexColors: true, map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .1 });
  }

  G.buildCity = scene => {
    const R = G.seeded(20261228), rr = (a, b) => a + R() * (b - a), rp = a => a[Math.floor(R() * a.length)];
    const X = G.X, sol = G.solids;
    const B = { brick: new Geo, glass: new Geo, apt: new Geo, shop: new Geo, sign: new Geo, solid: new Geo, ground: new Geo, mark: new Geo };
    const mats = G.cityMats = {
      brick: facade('brick'), glass: facade('glass'), apt: facade('apt'), shop: shopfront(), sign: signs(),
      solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
      ground: new THREE.MeshLambertMaterial({ vertexColors: true, map: G.canvas(256, 256, (g, w, h) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 5000; i++) { const v = 200 + R() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(R() * w, R() * h, 2, 2); }
      }, true) }),
      mark: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    };

    // ---------- 땅과 물 ----------
    const slab = (x0, z0, x1, z1, y, col, k = 12) => { B.ground.flat(x0, z0, x1, z1, y, col, k); };
    const ASPHALT = '#565b63', WALK = '#b9b2a4', STONE = '#8d8779';
    slab(-304, -304, 12, 304, 0, ASPHALT); slab(60, -304, 304, 304, 0, ASPHALT);
    for (const [x0, x1] of [[-304, 12], [60, 304]]) B.solid.frustum((x0 + x1) / 2, -4, -.01, x1 - x0, -304, 304, x1 - x0, -304, 304, STONE, true);
    const curb = (x0, z0, x1, z1, col = WALK) => { slab(x0, z0, x1, z1, .15, col, 6); B.solid.frustum((x0 + x1) / 2, 0, .145, x1 - x0, z0, z1, x1 - x0, z0, z1, '#cfc9bc', true); };
    curb(-304, -304, -296, 304); curb(296, -304, 304, 304);
    for (const z of [-304, 296]) { curb(-296, z, 12, z + 8); curb(60, z, 296, z + 8); }
    const rail = (x0, z0, x1, z1) => {
      const L = Math.max(x1 - x0, z1 - z0), nx = x1 - x0 > z1 - z0;
      B.solid.box((x0 + x1) / 2, 1.05, (z0 + z1) / 2, nx ? L : .12, .1, nx ? .12 : L, '#e9e2cf'); B.solid.box((x0 + x1) / 2, .6, (z0 + z1) / 2, nx ? L : .08, .08, nx ? .08 : L, '#e9e2cf');
      for (let a = 0; a <= L; a += 4) B.solid.box(nx ? x0 + a : x0, .6, nx ? z0 : z0 + a, .16, 1.1, .16, '#3f7c85');
      sol.add(x0 - .2, z0 - .2, x1 + .2, z1 + .2, 99, true);
    };
    rail(-303, -303, -303, 303); rail(303, -303, 303, 303);
    for (const z of [-303, 303]) { rail(-303, z, 11.7, z); rail(60.3, z, 303, z); }
    let z0 = -304; // 강변 산책로와 다리
    for (const z1 of [...G.BRIDGES.map(X), 1e9]) {
      const a = z0, b = Math.min(304, z1 - 8);
      curb(8, a, 12, b); curb(60, a, 64, b);
      const ra = a === -304 ? a : a + 2, rb = z1 > 1e8 ? b : b - 2;
      rail(11.7, ra, 11.7, rb); rail(60.3, ra, 60.3, rb);
      if (z1 < 1e8) {
        slab(12, z1 - 8, 60, z1 + 8, 0, ASPHALT); curb(12, z1 - 10, 60, z1 - 8); curb(12, z1 + 8, 60, z1 + 10);
        rail(12, z1 - 9.8, 60, z1 - 9.8); rail(12, z1 + 9.8, 60, z1 + 9.8);
        B.solid.box(36, -.5, z1, 48, .9, 20.4, '#7d776a');
        for (const px of [24, 48]) B.solid.box(px, -2, z1, 2.4, 3, 16, STONE);
        for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { // 물결 모양 다리 난간
          const x = 14 + k * 4, y = 1.2 + 4.6 * Math.abs(Math.sin((k + .5) / 12 * Math.PI * 2)), y2 = 1.2 + 4.6 * Math.abs(Math.sin((k + 1.5) / 12 * Math.PI * 2));
          B.solid.quad([x, y - .5, z1 + s * 9.9], [x + 4, y2 - .5, z1 + s * 9.9], [x + 4, y2, z1 + s * 9.9], [x, y, z1 + s * 9.9], '#ee6c4d');
          B.solid.quad([x + 4, y2 - .5, z1 + s * 9.9], [x, y - .5, z1 + s * 9.9], [x, y, z1 + s * 9.9], [x + 4, y2, z1 + s * 9.9], '#ee6c4d');
          B.solid.box(x, y / 2, z1 + s * 9.9, .1, y, .1, '#f4d9c6');
        }
      }
      z0 = z1 + 8;
    }

    // ---------- 차선, 횡단보도 ----------
    const Y = .02, white = '#e9e6dc', yellow = '#e8b23a', parking = G.parking = [];
    const mark = (ax, cx, cz, along0, along1, off, w, col) => ax === 'z'
      ? B.mark.flat(cx + off - w / 2, cz + along0, cx + off + w / 2, cz + along1, Y, col)
      : B.mark.flat(cx + along0, cz + off - w / 2, cx + along1, cz + off + w / 2, Y, col);
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) for (const [di, dj, ax] of [[0, 1, 'z'], [1, 0, 'x']]) {
      if (!G.hasEdge(i, j, i + di, j + dj)) continue;
      const cx = X(i), cz = X(j);
      mark(ax, cx, cz, 13, 59, -.16, .11, yellow); mark(ax, cx, cz, 13, 59, .16, .11, yellow);
      for (const s of [-1, 1]) for (let a = 14; a < 58; a += 5.6) mark(ax, cx, cz, a, a + .12, s * 6.6, 2.2, '#a7a59c');
      for (const [a, st] of [[9.2, 12.4], [59.8, 59.2]]) for (let k = -7; k <= 7; k += 1.25) mark(ax, cx, cz, a, a + 3, k, .65, white);
      mark(ax, cx, cz, 58.6, 59, ax === 'z' ? -3.3 : 3.3, 5.4, white); mark(ax, cx, cz, 13, 13.4, ax === 'z' ? 3.3 : -3.3, 5.4, white);
      if (!(ax === 'x' && i === 4)) for (const s of [-1, 1]) for (let a = 17; a < 56; a += 5.6) if (R() < .24)
        parking.push(ax === 'z' ? { x: cx + s * 6.5, z: cz + a, h: s < 0 ? 0 : Math.PI } : { x: cx + a, z: cz + s * 6.5, h: s > 0 ? Math.PI / 2 : -Math.PI / 2 });
    }

    // ---------- 건물 도구 ----------
    const walls = (g, x0, z0, x1, z1, y0, y1, tint, tw, th) => {
      const a = Math.floor(R() * 4) / 4, b = Math.floor(R() * 4) / 4, W = Math.max(1, Math.round((x1 - x0) / tw)) / 4, D = Math.max(1, Math.round((z1 - z0) / tw)) / 4, H = Math.max(1, Math.round((y1 - y0) / th)) / 4;
      const uv = u => [a, b, a + u, b, a + u, b + H, a, b + H];
      g.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tint, uv(W)); g.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tint, uv(W));
      g.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tint, uv(D)); g.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tint, uv(D));
    };
    const shopWalls = (x0, z0, x1, z1, y0, y1) => {
      const k = Math.floor(R() * 4) / 4, n = L => Math.max(1, Math.round(L / 4.5)) / 4, uv = u => [k, 0, k + u, 0, k + u, 1, k, 1], W = n(x1 - x0), D = n(z1 - z0), g = B.shop, t = '#fff';
      g.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], t, uv(W)); g.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], t, uv(W));
      g.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], t, uv(D)); g.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], t, uv(D));
    };
    // side: 0=+z 1=+x 2=-z 3=-x 방향을 바라보는 간판
    const sign = (id, x, y, z, w, h, side) => {
      const u = (id % 4) / 4, v = 1 - (Math.floor(id / 4) * 80 + 80) / 1024, uv = [u, v, u + .25, v, u + .25, v + 80 / 1024, u, v + 80 / 1024];
      const [rx, rz] = [[1, 0], [0, -1], [-1, 0], [0, 1]][side], [nx, nz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][side];
      const X0 = x - rx * w / 2 + nx * .22, Z0 = z - rz * w / 2 + nz * .22, X1 = x + rx * w / 2 + nx * .22, Z1 = z + rz * w / 2 + nz * .22;
      B.solid.box(x + nx * .1, y, z + nz * .1, rx ? w + .2 : .2, h + .2, rx ? .2 : w + .2, '#3a3f45');
      B.sign.quad([X0, y - h / 2, Z0], [X1, y - h / 2, Z1], [X1, y + h / 2, Z1], [X0, y + h / 2, Z0], '#fff', uv);
    };
    const roof = (x0, z0, x1, z1, y, col) => {
      B.solid.flat(x0, z0, x1, z1, y, col); const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = '#d9d2c3';
      B.solid.box(cx, y + .3, z0 + .12, w, .8, .24, c); B.solid.box(cx, y + .3, z1 - .12, w, .8, .24, c); B.solid.box(x0 + .12, y + .3, cz, .24, .8, d, c); B.solid.box(x1 - .12, y + .3, cz, .24, .8, d, c);
    };
    const tank = (x, y, z) => { const c = rp(['#f0b429', '#3a86c8', '#f0b429']); B.solid.cyl(x, y + 1.3, z, 1, 1.7, c, 10); B.solid.cyl(x, y + 2.3, z, 1, .4, c, 10, .4); B.solid.box(x, y + .25, z, 1.6, .5, 1.6, '#777'); };
    const ROOFS = ['#3f8f6b', '#3f8f6b', '#4b9a78', '#8a8d90', '#a9694f'];
    const TINT = ['#d9a58a', '#e7d3b1', '#c98f7a', '#dfe0d8', '#b9c7c0', '#e8c9a0', '#cbb8a9', '#f0e2c8'];
    const lowrise = (x, z, w, d, floors, shop, sides) => {
      const x0 = x - w / 2, x1 = x + w / 2, a = z - d / 2, b = z + d / 2, base = shop ? 4.2 : .15, h = base + floors * 3.3;
      if (shop) { shopWalls(x0, a, x1, b, .15, 4.2); B.solid.box(x, 4.2, z, w + .5, .25, d + .5, '#8b8378'); }
      walls(R() < .65 ? B.brick : B.apt, x0, a, x1, b, base, h, rp(TINT), 3.4, 3.3); roof(x0, a, x1, b, h, rp(ROOFS));
      if (R() < .6) tank(x + rr(-w / 4, w / 4), h, z + rr(-d / 4, d / 4)); if (R() < .5) B.solid.box(x + w / 4, h + 1.2, z - d / 4, 3, 2.4, 3, '#cdbfa9');
      if (shop) for (const s of sides) {
        const px = x + [0, w / 2, 0, -w / 2][s], pz = z + [d / 2, 0, -d / 2, 0][s];
        sign(Math.floor(R() * 32), px, 5.2, pz, Math.min(w, 9.5), 1.7, s);
        if (R() < .5 && floors > 1) sign(Math.floor(R() * 32), px + (s % 2 ? 0 : rr(-2, 2)), 8.6, pz + (s % 2 ? rr(-2, 2) : 0), 6, 1.2, s);
      }
      sol.add(x0, a, x1, b, h);
    };

    // ---------- 소품 (같은 모양은 한 번에 그림) ----------
    const P = { tree: [], pine: [], lamp: [], bench: [], bin: [], vend: [], cone: [], planter: [] };
    const put = (k, x, z, ry = 0, s = 1) => P[k].push({ x, z, ry, s, y: G.ground(x, z) });
    const container = (x, y, z, along) => { const c = rp(['#d1495b', '#2e86ab', '#edae49', '#3d9970', '#8d5a97', '#e07a5f']); const w = along ? 12 : 2.6, d = along ? 2.6 : 12; B.solid.box(x, y + 1.35, z, w, 2.65, d, c);
      for (let k = -5; k <= 5; k += 1) B.solid.box(x + (along ? k : 0), y + 1.35, z + (along ? 0 : k), along ? .3 : 2.7, 2.5, along ? 2.7 : .3, c); };

    // ---------- 구역 채우기 ----------
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const t = MAP[r][c]; if (t === '~') continue;
      const [cx, cz] = G.blockCenter(c, r);
      curb(cx - 28, cz - 28, cx + 28, cz + 28);
      const lot = col => B.ground.flat(cx - 24, cz - 24, cx + 24, cz + 24, .17, col, 6);
      if (t === 'S') {
        lot('#a39d92');
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          if (!i && !j) continue; const s = []; if (j === 1) s.push(0); if (i === 1) s.push(1); if (j === -1) s.push(2); if (i === -1) s.push(3);
          lowrise(cx + i * 16, cz + j * 16, rr(13.5, 15.4), rr(13.5, 15.4), 1 + Math.floor(R() * 5), true, s);
        }
        put('tree', cx - 3, cz + 2); put('vend', cx + 4, cz - 4);
      } else if (t === 'V') {
        lot('#9caf88');
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          if (R() < .12) { put('pine', cx + i * 16, cz + j * 16, 0, 1.2); continue; }
          lowrise(cx + i * 16.3, cz + j * 16.3, rr(9, 11.5), rr(9, 11.5), 2 + Math.floor(R() * 3), false, []);
        }
        for (const [a, b] of [[-8, -8], [8, 8], [-8, 8], [8, -8]]) if (R() < .7) put(R() < .5 ? 'pine' : 'tree', cx + a, cz + b, 0, .8);
      } else if (t === 'A') {
        lot('#8fa37e'); B.ground.flat(cx - 24, cz - 5, cx + 24, cz + 5, .185, '#6b6f76', 6);
        for (const s of [-1, 1]) {
          const h = 3 * (11 + Math.floor(R() * 7)) + .15, z = cz + s * 14.5, tint = rp(['#f3ead9', '#e9eef0', '#f5e3d3']), band = rp(['#e07a5f', '#3d8c95', '#7a9e5f', '#d8973c']);
          walls(B.apt, cx - 21, z - 5.5, cx + 21, z + 5.5, .15, h, tint, 3.5, 3); roof(cx - 21, z - 5.5, cx + 21, z + 5.5, h, '#8a8d90');
          for (const e of [-1, 1]) { B.solid.box(cx + e * 21.1, h / 2, z, .5, h, 4, band); sign(32 + Math.floor(R() * 4), cx + e * 21.35, h - 5, z, 7, 2.6, e > 0 ? 1 : 3); }
          for (const e of [-10, 10]) B.solid.box(cx + e, h + 1.6, z, 5, 3.2, 5, tint);
          sol.add(cx - 21.3, z - 5.5, cx + 21.3, z + 5.5, h);
        }
        for (let k = -20; k <= 20; k += 8) put('tree', cx + k, cz - 6.5, 0, .7);
      } else if (t === 'T') {
        lot('#c2bfb6'); const w = rr(15, 20), h = rr(48, 96), tint = rp(['#bfe3ee', '#d7e6e0', '#f0dcc6', '#c9d2ef', '#bfe8d8']);
        shopWalls(cx - 22, cz - 20, cx + 22, cz + 20, .15, 5); B.solid.box(cx, 5.1, cz, 45, .5, 41, '#e6e0d3'); sol.add(cx - 22, cz - 20, cx + 22, cz + 20, 5.3);
        walls(B.glass, cx - w, cz - 14, cx + w, cz + 14, 5.3, h * .62, tint, 3.6, 3.6); B.solid.box(cx, h * .62, cz, w * 2 + .6, .6, 28.6, '#e6e0d3'); sol.add(cx - w, cz - 14, cx + w, cz + 14, h * .62);
        walls(B.glass, cx - w * .7, cz - 10, cx + w * .7, cz + 10, h * .62, h, tint, 3.6, 3.6); B.solid.frustum(cx, h, h + 5, w * 1.4, cz - 10, cz + 10, w * .5, cz - 3, cz + 3, rp(['#3d8c95', '#ee6c4d', '#e6e0d3'])); B.solid.cyl(cx, h + 9, cz, .25, 9, '#e6e0d3', 6);
        for (const s of [0, 2]) sign(c === 5 && r === 0 ? 42 : Math.floor(R() * 32), cx, 6.6, cz + (s ? -20 : 20), 12, 2.4, s);
        for (const s of [1, 3]) sign(Math.floor(R() * 32), cx + (s === 1 ? 22 : -22), 6.6, cz, 12, 2.4, s);
      } else if (t === 'O') {
        lot('#d8cdb6'); B.solid.cyl(cx, .5, cz, 12, .8, '#c9bda3', 20); B.solid.cyl(cx, 32, cz, 5.4, 64, '#f6efe0', 14, 2.8);
        for (let k = 0; k < 4; k++) B.solid.cyl(cx, 9 + k * 14, cz, 5.2 - k * .57, 4.5, '#ee6c4d', 14, 5 - k * .57);
        B.solid.cyl(cx, 65, cz, 4, 3, '#2d5d68', 14, 8.5); B.solid.cyl(cx, 68, cz, 8.5, 3, '#a7dbe0', 14, 7.6); B.solid.cyl(cx, 71.4, cz, 8.4, 3.8, '#ee6c4d', 14, .6); B.solid.cyl(cx, 76, cz, .2, 7, '#f6efe0', 6);
        sign(47, cx, 4, cz + 11.6, 8, 2.2, 0); sign(47, cx, 4, cz - 11.6, 8, 2.2, 2);
        sol.add(cx - 5, cz - 5, cx + 5, cz + 5, 70); sol.add(cx - 4, cz + 11.4, cx + 4, cz + 12, 5); sol.add(cx - 4, cz - 12, cx + 4, cz - 11.4, 5); G.tower = [cx, 68, cz];
        for (let a = 0; a < 12; a++) { const q = a / 12 * 6.283; put(a % 2 ? 'bench' : 'tree', cx + Math.cos(q) * 19, cz + Math.sin(q) * 19, -q - Math.PI / 2); }
      } else if (t === 'P') {
        lot('#7fae62'); B.ground.flat(cx - 24, cz - 1.5, cx + 24, cz + 1.5, .185, '#d8c79d', 6); B.ground.flat(cx - 1.5, cz - 24, cx + 1.5, cz + 24, .185, '#d8c79d', 6);
        B.solid.cyl(cx + 12, .17, cz + 12, 7.6, .12, '#cfc4a8', 18); B.solid.cyl(cx + 12, .2, cz + 12, 6.8, .14, '#58b4c4', 18);
        const px = cx - 12, pz = cz - 12; B.solid.cyl(px, .4, pz, 4.4, .6, '#b9a98a', 6); for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283; B.solid.cyl(px + Math.cos(q) * 3.6, 2.2, pz + Math.sin(q) * 3.6, .18, 3.4, '#a63d2f', 6); }
        B.solid.cyl(px, 4.9, pz, 5.6, 2, '#33566b', 6, .5); B.solid.ball(px, 6, pz, .4, '#f2c14e'); sol.add(px - 3.4, pz - 3.4, px + 3.4, pz + 3.4, .7);
        for (let k = 0; k < 26; k++) { const x = cx + rr(-22, 22), z = cz + rr(-22, 22); if (Math.abs(x - cx) < 3 || Math.abs(z - cz) < 3 || dist2(x, z, cx + 12, cz + 12) < 9 || dist2(x, z, px, pz) < 7) continue; put(R() < .5 ? 'tree' : 'pine', x, z, 0, rr(.9, 1.5)); }
        for (const s of [-1, 1]) { put('bench', cx + s * 8, cz + 2.4, Math.PI); put('bench', cx + s * 16, cz - 2.4, 0); }
      } else if (t === 'M') {
        lot('#c9a77c');
        for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
          const x = cx + i * 9, z = cz + j * 14, col = rp(['#e4572e', '#2a9d8f', '#f2c14e', '#6a4c93', '#e88aa0']);
          B.solid.box(x, .75, z, 5, 1.2, 2.6, '#8a5a3c'); for (let k = 0; k < 5; k++) B.solid.box(x - 2 + k, 1.5, z, .8, .35, 1.8, rp(['#d1495b', '#edae49', '#7bb661', '#f4e8c1', '#e07a5f']));
          for (const e of [-2.6, 2.6]) for (const f of [-1.7, 1.7]) B.solid.box(x + e, 1.6, z + f, .12, 3, .12, '#6d6a66');
          for (let k = 0; k < 6; k++) { const a = x - 3 + k, q = k % 2 ? '#fff4de' : col; B.solid.quad([a, 2.8, z + 2.3], [a + 1, 2.8, z + 2.3], [a + 1, 3.6, z], [a, 3.6, z], q); B.solid.quad([a + 1, 2.8, z - 2.3], [a, 2.8, z - 2.3], [a, 3.6, z], [a + 1, 3.6, z], q); }
          sol.add(x - 2.6, z - 1.5, x + 2.6, z + 1.5, 1.6);
        }
        for (const s of [0, 2]) { const z = cz + (s ? -25 : 25); for (const e of [-7, 7]) { B.solid.cyl(cx + e, 3, z, .35, 6, '#a63d2f', 8); sol.add(cx + e - .4, z - .4, cx + e + .4, z + .4, 6); } B.solid.box(cx, 6, z, 15.5, .5, .8, '#33566b'); sign(41, cx, 7.5, z, 10, 2.6, s); sign(41, cx, 7.5, z, 10, 2.6, s ? 0 : 2); }
      } else if (t === 'K') {
        lot('#d9c08c'); shopWalls(cx - 21, cz - 22, cx + 21, cz - 11, .15, 4); walls(B.brick, cx - 21, cz - 22, cx + 21, cz - 11, 4, 14, '#e8b48f', 3.5, 3.4); roof(cx - 21, cz - 22, cx + 21, cz - 11, 14, '#3f8f6b'); sign(40, cx, 12, cz - 11, 11, 2.8, 0); sol.add(cx - 21, cz - 22, cx + 21, cz - 11, 14);
        for (const e of [-1, 1]) { for (const f of [-3, 3]) B.solid.box(cx + e * 19, 1.3, cz + 7 + f, .15, 2.4, .15, '#fff'); B.solid.box(cx + e * 19, 2.5, cz + 7, .15, .15, 6.1, '#fff'); }
        for (let k = -20; k <= 20; k += 8) put('tree', cx + k, cz + 22);
      } else if (t === 'D') {
        lot('#9a9890'); const wh = (c * 2 + r) % 2 === 0;
        if (wh) { const col = rp(['#b5533c', '#4a7c86', '#c08a3e']); B.solid.box(cx - 8, 4.6, cz, 30, 9, 36, col); for (let k = -17; k < 18; k += 2) B.solid.box(cx - 8, 4.6, cz + k, 30.3, 9, .3, '#5d5a55');
          B.solid.quad([cx - 24, 9, cz + 19], [cx + 8, 9, cz + 19], [cx + 8, 13, cz], [cx - 24, 13, cz], '#77736b'); B.solid.quad([cx + 8, 9, cz - 19], [cx - 24, 9, cz - 19], [cx - 24, 13, cz], [cx + 8, 13, cz], '#77736b'); B.solid.quad([cx + 7, 9, cz + 18], [cx + 7, 9, cz - 18], [cx + 7, 13, cz], [cx + 7, 13, cz], col); B.solid.quad([cx - 23, 9, cz - 18], [cx - 23, 9, cz + 18], [cx - 23, 13, cz], [cx - 23, 13, cz], col);
          sign(44 + Math.floor(R() * 3), cx + 7.2, 6.5, cz, 9, 3, 1); sol.add(cx - 23, cz - 18, cx + 7, cz + 18, 9); for (let k = 0; k < 3; k++) { const z = cz - 14 + k * 13; container(cx + 17, .15, z, false); sol.add(cx + 15.7, z - 6, cx + 18.3, z + 6, 2.8); }
        } else for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { if (R() < .15) continue; const x = cx - 16 + i * 16, z = cz - 18 + j * 12, n = 1 + Math.floor(R() * 3); for (let k = 0; k < n; k++) container(x, .15 + k * 2.75, z, true); sol.add(x - 6, z - 1.35, x + 6, z + 1.35, .15 + n * 2.75); }
      } else if (t === 'H' || t === 'C') {
        const hos = t === 'H', col = hos ? '#f6f4ee' : '#dbe5ef', a = hos ? '#2a9d8f' : '#2f5fa8'; lot('#bcb9b0');
        const h = hos ? 24 : 14; shopWalls(cx - 19, cz - 20, cx + 19, cz + 4, .15, 4.2); walls(B.apt, cx - 19, cz - 20, cx + 19, cz + 4, 4.2, h, col, 3.5, 3.3); roof(cx - 19, cz - 20, cx + 19, cz + 4, h, '#9aa3a8'); B.solid.box(cx, 4.3, cz - 8, 39, .7, 25, a); sign(hos ? 36 : 37, cx, h - 2.5, cz + 4, 12, 3.4, 0); sol.add(cx - 19, cz - 20, cx + 19, cz + 4, h);
        if (hos) { B.solid.box(cx + 14, h - 4, cz + 4.3, 1.4, 5, .4, a); B.solid.box(cx + 14, h - 4, cz + 4.3, 5, 1.4, .4, a); } else B.solid.cyl(cx, h + 6, cz - 8, .2, 12, '#ddd', 6);
      } else if (t === 'W') {
        lot('#a7a49b'); shopWalls(cx - 22, cz - 21, cx + 2, cz - 7, .15, 4.6); B.solid.box(cx - 10, 5.4, cz - 14, 24.6, 1.8, 14.6, '#e4572e'); sign(38, cx - 10, 6.6, cz - 6.8, 12, 2.6, 0); sol.add(cx - 22, cz - 21, cx + 2, cz - 7, 6);
        const wx = cx + 15; for (const e of [-1, 1]) { B.solid.box(wx + e * 4, 2.4, cz, .8, 4.6, 16, '#2a9d8f'); sol.add(wx + e * 4 - .4, cz - 8, wx + e * 4 + .4, cz + 8, 5); for (let k = -6; k <= 6; k += 4) B.solid.cyl(wx + e * 3.1, 1.9, cz + k, .5, 3.2, k % 8 ? '#ee6c4d' : '#3a86c8', 8); }
        B.solid.box(wx, 4.9, cz, 9.4, .6, 16.6, '#f6efe0'); sign(39, wx, 6.2, cz + 8, 8, 2, 0); sign(39, wx, 6.2, cz - 8, 8, 2, 2); G.wash = { x: wx, z: cz };
        for (let k = 0; k < 4; k++) put('cone', cx - 18 + k * 5, cz + 4);
      }
      // 보도 위 가로등, 나무, 소품
      for (let s = 0; s < 4; s++) for (let k = -20; k <= 20; k += 10) {
        const o = 26.6, x = cx + [k, o, -k, -o][s], z = cz + [o, -k, -o, k][s], ry = [0, 1, 2, 3][s] * Math.PI / 2;
        if (k % 20 === 0 && k) put('lamp', x, z, ry); else if (k === 0) { if (R() < .75) put(rp(['bench', 'vend', 'planter', 'bin']), x, z, ry + Math.PI); } else if (t !== 'D' && R() < .85) put('tree', x, z, 0, rr(.75, 1.05)); else put('cone', x, z);
      }
    }
    for (let z = -290; z <= 290; z += 24) { if (!G.onBridge(z)) { put('lamp', 9.4, z, -Math.PI / 2); put('lamp', 62.6, z, Math.PI / 2); } put('lamp', -297.5, z, Math.PI / 2); put('lamp', 297.5, z, -Math.PI / 2); }

    // ---------- 소품 모양 ----------
    const shape = {
      tree: new Geo().cyl(0, 1.2, 0, .2, 2.4, '#7a5638', 6, .14).ball(0, 3.4, 0, 1.55, '#ffffff', 1, .9).ball(.7, 2.8, .4, 1.05, '#e4e4e4', 0).ball(-.6, 2.9, -.5, 1.1, '#d2d2d2', 0),
      pine: new Geo().cyl(0, .8, 0, .2, 1.6, '#6b4a30', 6).cyl(0, 2.4, 0, 1.6, 2.2, '#fff', 7, .5).cyl(0, 3.8, 0, 1.25, 2, '#eee', 7, .3).cyl(0, 5.1, 0, .85, 1.9, '#e0e0e0', 7, 0),
      lamp: new Geo().cyl(0, .3, 0, .22, .6, '#2d5d68', 8).cyl(0, 3, 0, .08, 6, '#2d5d68', 6).box(0, 5.95, .9, .12, .12, 1.9, '#2d5d68').box(0, 5.9, 1.8, .4, .16, .8, '#2d5d68'),
      bench: new Geo().box(0, .45, 0, 1.8, .1, .5, '#b97a4a').box(0, .85, -.24, 1.8, .45, .08, '#b97a4a').box(-.7, .22, 0, .1, .44, .45, '#444').box(.7, .22, 0, .1, .44, .45, '#444'),
      bin: new Geo().cyl(0, .5, 0, .33, 1, '#3d8c95', 8, .38).cyl(0, 1.03, 0, .4, .1, '#e9e2cf', 8),
      vend: new Geo().box(0, 1, 0, 1.1, 2, .8, '#e4572e').box(0, 1.35, .41, .9, .95, .04, '#e8f4f6').box(0, .55, .41, .8, .25, .04, '#333').box(-.25, 1.5, .44, .12, .3, .04, '#f2c14e').box(0, 1.5, .44, .12, .3, .04, '#3d9970').box(.25, 1.5, .44, .12, .3, .04, '#d1495b').box(-.12, 1.1, .44, .12, .3, .04, '#3a86c8').box(.13, 1.1, .44, .12, .3, .04, '#e88aa0'),
      cone: new Geo().box(0, .04, 0, .5, .08, .5, '#333').cyl(0, .4, 0, .18, .66, '#ee6c4d', 8, .04).cyl(0, .42, 0, .14, .16, '#fff', 8, .1),
      planter: new Geo().box(0, .3, 0, 1.6, .6, .7, '#a9694f').ball(-.4, .75, 0, .35, '#d1495b', 0).ball(.05, .8, .05, .35, '#f2c14e', 0).ball(.45, .75, 0, .33, '#e88aa0', 0).ball(0, .62, 0, .5, '#5d8f4a', 0, .5)
    };
    const O = new THREE.Object3D(), col = new THREE.Color(), propMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    G.props = []; const heads = new Geo().box(0, 5.79, 1.8, .34, .06, .7, '#fff').build();
    for (const k in P) {
      const L = P[k], src = shape[k].build(), chunks = {}, key = o => Math.floor((o.x + 36) / 144) + ',' + Math.floor((o.z + 36) / 144);
      for (const o of L) (chunks[key(o)] = chunks[key(o)] || []).push(o);
      for (const q in chunks) {
        const g = new THREE.BufferGeometry(), a = chunks[q]; for (const n in src.attributes) g.setAttribute(n, src.attributes[n]);
        const cx = a.reduce((s, o) => s + o.x, 0) / a.length, cz = a.reduce((s, o) => s + o.z, 0) / a.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 3, cz), Math.max(...a.map(o => dist2(o.x, o.z, cx, cz))) + 10);
        const m = new THREE.InstancedMesh(g, propMat, a.length); m.castShadow = k === 'tree' || k === 'pine' || k === 'lamp'; m.receiveShadow = false; a.forEach((o, i) => { o.im = m; o.i = i; }); scene.add(m);
      }
      if (k === 'lamp') { G.lampHeads = new THREE.InstancedMesh(heads, new THREE.MeshBasicMaterial({ color: '#ffe3a8' }), L.length); G.lampHeads.frustumCulled = false; scene.add(G.lampHeads);
        const tex = G.canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,140,.9)'); q.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
        G.lampGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), L.length); G.lampGlow.frustumCulled = false; G.lampGlow.renderOrder = 2; scene.add(G.lampGlow); }
      L.forEach((o, i) => {
        O.position.set(o.x, o.y, o.z); O.rotation.set(0, o.ry, 0); O.scale.setScalar(o.s); O.updateMatrix(); const im = o.im; im.setMatrixAt(o.i, O.matrix);
        if (k === 'tree') col.set(rp(['#6fa84f', '#86b552', '#5d9a4c', '#e2a03f', '#f2b6c6'])); else if (k === 'pine') col.set(rp(['#3f7d4e', '#4c8a55'])); else col.set('#fff'); im.setColorAt(o.i, col);
        if (k === 'lamp') { G.lampHeads.setMatrixAt(i, O.matrix); O.position.set(o.x + Math.sin(o.ry) * 1.8, .24, o.z + Math.cos(o.ry) * 1.8); O.updateMatrix(); G.lampGlow.setMatrixAt(i, O.matrix); }
        const e = { tree: .3, pine: .35, lamp: .2, bench: .6, bin: .35, vend: .55, cone: .22, planter: .6 }[k] * o.s, h = { tree: 3, pine: 4, lamp: 6, bench: .5, bin: 1.1, vend: 2, cone: .7, planter: .6 }[k];
        const so = sol.add(o.x - e, o.z - e, o.x + e, o.z + e, h, true); // soft: 카메라와 시야를 막지 않음
        if (k !== 'tree' && k !== 'pine') { so.prop = { kind: k, im, i: o.i, gi: i, x: o.x, y: o.y, z: o.z, ry: o.ry, s: o.s, solid: so }; }
      });
    }

    // ---------- 신호등 ----------
    const bulbs = {}; for (const a of 'xz') for (const c of 'ryg') bulbs[a + c] = new Geo();
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
      if (G.neighbors(i, j).length < 3) continue;
      for (const [dx, dz] of G.DIRS) { // (dx,dz) 방향으로 다가오는 차를 위한 신호
        if (!G.hasEdge(i, j, i - dx, j - dz)) continue;
        const rx = -dz, rz = dx, px = X(i) + rx * 8.7 - dx * 8.7, pz = X(j) + rz * 8.7 - dz * 8.7;
        B.solid.cyl(px, 2.6, pz, .1, 5.2, '#3a3f45', 6); B.solid.box(px - rx * 1.6, 5.1, pz - rz * 1.6, rx ? 3.4 : .1, .1, rz ? 3.4 : .1, '#3a3f45');
        const hx = px - rx * 3, hz = pz - rz * 3; B.solid.box(hx, 5.1, hz, rx ? 1.9 : .3, .65, rz ? 1.9 : .3, '#23272b');
        ['r', 'y', 'g'].forEach((c, k) => bulbs[(dx ? 'x' : 'z') + c].ball(hx + rx * (.6 - k * .6), 5.1, hz + rz * (.6 - k * .6), .21, '#fff', 1).p);
      }
    }
    G.bulbs = {}; for (const k in bulbs) { G.bulbs[k] = new THREE.Mesh(bulbs[k].build(), new THREE.MeshBasicMaterial()); scene.add(G.bulbs[k]); }

    for (const k in B) for (const g of B[k].split(72)) { const m = new THREE.Mesh(g, mats[k]); m.receiveShadow = true; m.castShadow = !['ground', 'mark', 'sign'].includes(k); scene.add(m); }

    // ---------- 바다, 먼 산, 구름, 하늘 ----------
    const wt = G.canvas(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,255,255' : '150,190,205'},.6)`; g.lineWidth = 1 + R() * 2; const x = R() * w, y = R() * h, l = 10 + R() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); } }, true); wt.repeat.set(90, 90);
    G.water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#3f9fb4', map: wt, shininess: 90, specular: '#88a' })); G.water.position.y = -1.35; scene.add(G.water);
    const hills = new Geo(); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, d = rr(620, 820), r = rr(70, 130); hills.add(new THREE.ConeGeometry(1, 1, 7), rp(['#5f8f63', '#6d9a66', '#577f6a']), Math.cos(a) * d, rr(10, 30), Math.sin(a) * d, 0, R() * 3, 0, r, rr(60, 130), r); }
    scene.add(new THREE.Mesh(hills.build(), mats.solid));
    const cl = new Geo(); for (let k = 0; k < 22; k++) { const x = rr(-700, 700), y = rr(150, 230), z = rr(-700, 700); for (let q = 0; q < 5; q++) cl.ball(x + q * 14 - 28 + rr(-4, 4), y + rr(-3, 4), z + rr(-8, 8), rr(9, 17), '#fff', 1, .55); }
    G.clouds = new THREE.Mesh(cl.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .85, emissive: '#fff', emissiveIntensity: .4 })); scene.add(G.clouds);
    G.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, night: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top,low,sun,sunCol; uniform float night; varying vec3 d;
        float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5); }
        void main(){ vec3 n=normalize(d); vec3 c=mix(low,top,pow(clamp(n.y,0.,1.),.55)); float s=max(dot(n,sun),0.);
          c+=sunCol*(pow(s,900.)*3.+pow(s,14.)*.35); vec3 q=n*150.; vec3 g=floor(q); float r=length(fract(q)-.5); c+=vec3(step(.996,h(g))*smoothstep(.34,.1,r))*night*night*step(.03,n.y);
          gl_FragColor=vec4(c,1.); #include <encodings_fragment>
        }`.replace('#include', '\n#include')
    })); G.sky.renderOrder = -1; scene.add(G.sky);
    const beam = new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    G.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 13, 170, 10, 1, true).translate(0, -85, 0).rotateX(-Math.PI / 2), beam); G.beam.position.set(...G.tower); scene.add(G.beam);
  };

  // ---------- 하루의 빛 ----------
  const KEY = [ // 시각, 하늘 위, 하늘 아래, 햇빛 색, 햇빛 세기, 주변광
    [0, '#0c1533', '#24345c', '#8fa8e0', .28, .5], [5, '#1c2a55', '#5b5f86', '#8fa8e0', .28, .5], [6.5, '#4f7fb5', '#f4b183', '#ffc58a', .75, .6], [9, '#3f8fd0', '#cfe8ee', '#fff1d6', 1.15, .72],
    [15, '#3a8ace', '#d5eaea', '#fff1d6', 1.15, .72], [17.6, '#4a79b8', '#f8c98d', '#ffc27a', 1.05, .66], [19, '#3a3f7c', '#ef8a6a', '#ff9a6a', .55, .55], [20.3, '#121c42', '#3a4272', '#8fa8e0', .28, .5], [24, '#0c1533', '#24345c', '#8fa8e0', .28, .5]];
  const a = new THREE.Color(), b = new THREE.Color();
  G.updateSky = (h, t) => {
    let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] <= h) i++; const p = KEY[i], q = KEY[i + 1], k = (h - p[0]) / (q[0] - p[0]), u = G.sky.material.uniforms, mix = (n, out) => out.copy(a.set(p[n])).lerp(b.set(q[n]), k);
    mix(1, u.top.value); mix(2, u.low.value); mix(3, G.sun.color); G.sun.intensity = lerp(p[4], q[4], k); G.hemi.intensity = lerp(p[5], q[5], k); G.scene.fog.color.copy(u.low.value);
    const night = G.night = clamp(h > 12 ? (h - 17.8) / 1.6 : (6.6 - h) / 1.2, 0, 1), day = h > 6 && h < 19.4, ang = day ? (h - 6) / 13.4 * Math.PI : ((h > 12 ? h - 19.4 : h + 4.6) / 10.6) * Math.PI;
    G.sunDir.set(Math.cos(ang) * .9, Math.max(.22, Math.sin(ang)), .45).normalize(); u.sun.value.copy(G.sunDir); u.sunCol.value.copy(G.sun.color).multiplyScalar(day ? 1 : .35); u.night.value = night;
    G.hemi.color.copy(u.top.value).lerp(a.set('#fff'), .55); G.hemi.groundColor.set('#8a7a6a');
    const M = G.cityMats; M.brick.emissiveIntensity = M.apt.emissiveIntensity = night * .85; M.glass.emissiveIntensity = night * .7; M.shop.emissiveIntensity = .1 + night * .9; M.sign.emissiveIntensity = .12 + night * .75;
    G.lampGlow.material.opacity = night * .5; G.lampGlow.visible = night > .02; G.lampHeads.material.color.set(night > .3 ? '#ffe3a8' : '#a9a79c');
    G.beam.material.opacity = night * .16; G.beam.visible = night > .02; G.beam.rotation.y = t * .5; G.clouds.material.emissive.copy(u.low.value); G.clouds.material.emissiveIntensity = .55; G.clouds.position.x = Math.sin(t * .004) * 120; G.water.material.map.offset.set(t * .004, t * .006);
    for (const ax of 'xz') { const s = G.signal(ax, t); for (const c of 'ryg') G.bulbs[ax + c].material.color.set(s === c ? { r: '#ff4b3e', y: '#ffc53a', g: '#4fe08a' }[c] : { r: '#4a1a18', y: '#4a3a14', g: '#163d28' }[c]); }
  };
})();
