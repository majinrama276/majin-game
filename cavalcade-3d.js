// ---------- Cavalcade en 3D : l'hippodrome. Seul l'affichage change : les règles et le panneau du dé sont ceux de chevaux-ui.js ----------
const C3 = (() => {
  const S = 1.6, { tree, pine, flowers, lamp, gable } = P3.deco;
  let T, G, horses = {}, targets, last, die, pick, crowd, cup, bunt = [], clouds = [], view = null, holdUntil = 0, sig = {};
  const w3 = (x, y) => [(x - 5) * S, (y - 5) * S];
  const cell = (c, k, pos) => pos < 0 ? w3(...CV.STABLE[c][k]) : w3(...CV.at(c, k, pos));
  const high = pos => pos >= 40 ? .3 + (pos - 40) * .13 : pos < 0 ? .14 : .2;
  const HAIR = ['#5c1010', '#123063', '#7a5608', '#0f4222'];

  function build() {
    T = P3.T; G = P3.G; const s = this.scene, M = P3.M, { rnd } = P3, b = new P3.Kit(), g = new P3.Kit(), HEX = CV.HEX, DARK = CV.DARK;
    s.background = new T.Color('#9ad6f0'); s.fog = new T.Fog('#b9e2ee', 45, 100);
    P3.lights(s, { sky: '#e4f4ff', ground: '#8fae5a', hemi: 1.45, sun: '#fff0cc', power: 3, from: [-10, 19, 9], r: 15, rim: '#ffd0a0', rimPower: .6 });
    // Pelouse tondue en bandes, piste de sable ovale tout autour
    b.add(new T.CircleGeometry(95, 64), '#7dbb4c', 0, -.32, 0, { rx: -Math.PI / 2 });
    const ring = (r0, r1, y, c) => b.add(new T.RingGeometry(r0, r1, 72), c, 0, y, 0, { rx: -Math.PI / 2, s: [1.14, 1, 1] }); ring(12.4, 15.4, -.3, '#dcb27a'); ring(13.1, 13.2, -.295, '#f0d2a2'); ring(14.5, 14.6, -.295, '#f0d2a2');
    for (let i = 0; i < 96; i++) { const a = i / 96 * 6.283; [12.35, 15.45].forEach(r => { const x = Math.sin(a) * r * 1.14, z = Math.cos(a) * r; b.add(G.cyl(.035, .035, .5, 5), '#fff', x, -.05, z); b.add(G.box(.92, .06, .04), '#fff', x, .2, z, { ry: a, s: [r / 13.2, 1, 1] }); }); }
    const E = 5.72 * S; b.add(G.box(2 * E + .5, .34, 2 * E + .5), '#8a5a30', 0, -.18, 0); b.add(G.box(2 * E + .2, .1, 2 * E + .2), '#e8c88e', 0, .0, 0);
    for (let i = 0; i < 11; i++) b.add(G.box(S, .06, 2 * E), i % 2 ? '#8cc957' : '#7ebc4b', (i - 5) * S, .03, 0);
    // Barrières blanches autour du plateau
    for (let k = 0; k <= 11; k++) { const p = (k - 5.5) * S * 1.03; [[p, -E], [p, E], [-E, p], [E, p]].forEach(([x, z]) => { b.add(G.cyl(.05, .05, .5, 6), '#fff', x, .26, z); b.add(G.sph(.07, 7), '#ff5a4a', x, .53, z); }); } [[0, -E, 0], [0, E, 0], [-E, 0, 1], [E, 0, 1]].forEach(([x, z, v]) => [.2, .4].forEach(y => b.add(G.box(1, .05, .05), '#fff', x, y, z, { s: [2 * E, 1, 1], ry: v ? Math.PI / 2 : 0 })));
    // La piste : sable entre les cases, puis les cases
    CV.T.forEach(([x, y], i) => { const [a, c] = w3(x, y), [a2, c2] = w3(...CV.T[(i + 1) % 40]), v = Math.abs(c2 - c) > .1; b.add(G.box(1, .06, 1), '#f3dcae', (a + a2) / 2, .085, (c + c2) / 2, { s: v ? [1.36, 1, S + 1.36] : [S + 1.36, 1, 1.36] }); });
    CV.T.forEach(([x, y], i) => { const [a, c] = w3(x, y), st = i % 10 === 0 ? i / 10 : -1; b.add(G.cyl(.6, .66, .1, 28), st >= 0 ? DARK[st] : '#b98850', a, .13, c); b.add(G.cyl(.54, .54, .03, 28), st >= 0 ? HEX[st] : '#fffaf0', a, .19, c);
      if (st >= 0) { const an = [0, -Math.PI / 2, Math.PI, Math.PI / 2][st]; b.at(a, .21, c, an, 1, b => { b.add(G.box(.4, .02, .13), '#fff', -.1, 0, 0); b.add(G.cone(.22, .02, 3), '#fff', .2, 0, 0, { ry: Math.PI / 2 }); }); }
      else { b.add(G.tor(.13, .032, 4.4, 14), '#d9b98a', a, .2, c, { rx: Math.PI / 2, ry: 0, rz: -.63 }); } });
    // Couloirs d'arrivée : des marches de couleur qui montent vers la coupe
    CV.HOME.forEach((L, c) => L.forEach(([x, y], k) => { const [a, z] = w3(x, y), h = .16 + k * .13; b.add(G.box(1.42, h, 1.42), DARK[c], a, h / 2 + .05, z); b.add(G.box(1.28, .04, 1.28), HEX[c], a, h + .07, z); b.add(G.cyl(.46, .46, .02, 24), '#fff', a, h + .1, z); b.add(G.cyl(.39, .39, .025, 24), HEX[c], a, h + .105, z); }));
    b.add(G.cyl(.78, .86, .74, 8), '#7a4a22', 0, .38, 0); b.add(G.cyl(.86, .8, .1, 8), '#ffd25a', 0, .78, 0);
    const ck = new P3.Kit(); ck.add(G.cyl(.34, .4, .14, 16), '#6b3a16', 0, .07, 0); ck.add(G.cyl(.07, .16, .34, 12), '#ffd23f', 0, .3, 0); ck.add(G.cyl(.46, .16, .6, 20), '#ffd23f', 0, .76, 0, { smooth: 1 }); ck.add(G.tor(.45, .045), '#fff0a0', 0, 1.06, 0, { rx: Math.PI / 2 }); [-1, 1].forEach(q => ck.add(G.tor(.2, .04, 6.28, 16), '#ffc21f', q * .46, .82, 0)); ck.add(G.tor(.15, .045, 4.3, 14), '#c0392b', 0, .8, .36, { rz: -.58, rx: -.2 }); cup = ck.mesh(M.gold); cup.position.y = .82; cup.scale.setScalar(.78); s.add(cup, P3.glow('#ffd25a', 3.4, 0, 1.6, 0, .4));
    // Les 4 écuries : cour clôturée, boxes et grange à la couleur de chacun
    [[1, 1], [9, 1], [9, 9], [1, 9]].forEach(([x, y], c) => {
      const [a, z] = w3(x, y), out = a < 0 ? -1 : 1; b.add(G.box(4.3, .05, 4.3), HEX[c], a, .075, z); b.add(G.box(4.05, .05, 4.05), '#ead2a0', a, .09, z, { jit: .04 }); for (let i = 0; i < 26; i++) b.add(G.box(rnd(.15, .35), .012, .04), '#e8c25a', a + rnd(-1.9, 1.9), .125, z + rnd(-1.9, 1.9), { ry: rnd(0, 3) });
      CV.STABLE[c].forEach(([X, Y]) => { const [h, q] = w3(X, Y); b.add(G.cyl(.62, .62, .03, 26), HEX[c], h, .12, q); b.add(G.cyl(.53, .53, .035, 26), '#fff3d2', h, .122, q); });
      // Grange à l'extérieur du plateau, ouverte vers la cour
      const bx = a + out * 4.0; b.at(bx, -.3, z, -out * Math.PI / 2, 1, b => { g.m.push(b.m[b.m.length - 1]); b.add(G.box(3.7, 1.35, 1.7), '#fff4e0', 0, .67, 0, { jit: .03 }); b.add(G.box(3.74, .16, 1.74), HEX[c], 0, .1, 0); gable(b, 2.35, 4.05, 1.0, HEX[c], 1.35, 0, 0, Math.PI / 2); [-1.15, 0, 1.15].forEach(k => { b.add(G.box(.82, 1, .06), DARK[c], k, .5, .84); b.add(G.box(.68, .86, .06), '#2b170c', k, .46, .86); b.add(G.box(.76, .42, .06), '#a8692f', k, .22, .9); b.add(G.box(.84, .06, .03), '#fff', k, .22, .94, { rz: .5 }); b.add(G.sph(.12, 7), '#e8c25a', k + .18, .46, .9); }); g.add(G.cyl(.2, .2, .04, 16), '#ffe9a0', 0, 1.65, 1.0, { rx: Math.PI / 2 }); g.m.pop(); });
      b.add(G.cyl(.04, .04, 2.6, 6), '#fff', a + out * 2.2, 1.3, z - 2.1); [[.5, 2.35]].forEach(([w, y]) => { const f = new P3.Kit(); f.add(G.box(w * 1.9, .55, .03), HEX[c], w * .95, 0, 0); f.add(G.tor(.13, .04, 4.3, 12), '#fff', w * .95, .02, .02, { rz: -.58 }); const m = f.mesh(); m.position.set(a + out * 2.2, y, z - 2.1); s.add(m); bunt.push(m); });
      for (let i = 0; i < 3; i++) { b.add(G.cyl(.28, .28, .4, 12), '#e6bd55', a + out * 2.75, .02, z + 1.2 + i * .34 - .3, { rx: Math.PI / 2, jit: .15 }); }
    });
    // Tribunes du fond, pleines de monde
    const heads = [], COLR = ['#ff5d5d', '#3fa7ff', '#ffd23f', '#2fb86a', '#ff8a3d', '#c08aff', '#fff', '#ff7ac8'];
    [[0, -18.6, 0, 9], [-11.6, -17.2, .3, 5], [11.6, -17.2, -.3, 5]].forEach(([x, z, r, n]) => b.at(x, -.3, z, r, 1, b => { const W = n * 1.15; for (let q = 0; q < 5; q++) { b.add(G.box(1, 1, 1), q % 2 ? '#f0e6d8' : '#dccbb4', 0, .3 + q * .28, -q * .75, { s: [W, .6 + q * .56, .75] }); const m = b.m[b.m.length - 1]; for (let k = 0; k < W / .5 - 1; k++) if (Math.random() < .86) heads.push([new T.Vector3(-W / 2 + .5 + k * .5 + rnd(-.08, .08), .62 + q * .56, -q * .75).applyMatrix4(m), COLR[Math.floor(rnd(0, 8))], rnd(0, 6.28)]); }
      b.add(G.box(1, .1, 1), '#d8433f', 0, 4.7, -1.9, { s: [W + .6, 1, 4.2], rx: .1 }); for (let k = 0; k < n; k++) b.add(G.box(.57, .02, 4.1), '#fff', -W / 2 + .3 + k * W / (n - .5), 4.76, -1.9, { rx: .1 }); [-1, 1].forEach(q => [.2, -3.6].forEach(Z => b.add(G.cyl(.08, .08, 4.9, 7), '#fff', q * W / 2, 2.4, Z))); }));
    const hk = new P3.Kit(); hk.add(G.cyl(.13, .19, .34, 8), '#fff', 0, .1, 0); hk.add(G.sph(.14, 9), '#ffd9b0', 0, .4, 0); crowd = new T.InstancedMesh(hk.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), heads.length); crowd.list = heads; crowd.frustumCulled = false; heads.forEach((h, i) => crowd.setColorAt(i, new T.Color(h[1]))); s.add(crowd);
    // Portique CAVALCADE
    const bt = P3.tex(1024, 170, x => { const gr = x.createLinearGradient(0, 0, 0, 170); gr.addColorStop(0, '#b3261e'); gr.addColorStop(1, '#7d1310'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 170); x.strokeStyle = '#ffd25a'; x.lineWidth = 12; x.strokeRect(6, 6, 1012, 158); x.font = "400 108px 'Alfa Slab One',Georgia,serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe9a8'; x.fillText('CAVALCADE', 512, 90); });
    const ban = new T.Mesh(new T.PlaneGeometry(7.6, 1.26), new T.MeshBasicMaterial({ map: bt, toneMapped: false })); ban.position.set(0, 2.35, -E - 1.15); ban.rotation.x = -.35; s.add(ban); [-3.95, 3.95].forEach(x => { b.add(G.cyl(.14, .18, 3.4, 10), '#fff', x, 1.4, -E - 1.25); for (let k = 0; k < 4; k++) b.add(G.cyl(.165, .175, .3, 10), '#d8433f', x, .35 + k * .75, -E - 1.25); b.add(G.sph(.24, 12), '#ffd25a', x, 3.2, -E - 1.25); });
    // Fanions
    const line = (x0, z0, x1, z1, y) => { const n = 13; for (let i = 0; i <= n; i++) { const f = i / n, sag = Math.sin(f * Math.PI) * .7; b.add(G.cone(.17, .36, 3), COLR[i % 6], x0 + (x1 - x0) * f, y - sag - .18, z0 + (z1 - z0) * f, { rx: Math.PI, s: [1, 1, .15] }); } }; line(-3.95, -E - 1.25, -E, -E - .6, 3.2); line(3.95, -E - 1.25, E, -E - .6, 3.2);
    // Arbres, haies, fleurs, lampadaires
    for (let i = 0; i < 130; i++) { const a = rnd(0, 6.283), r = rnd(17.5, 38), x = Math.sin(a) * r * 1.14, z = Math.cos(a) * r; if (z < -14 && Math.abs(x) < 17) continue; (i % 3 ? tree : pine)(b, x, z, rnd(1.1, 2.1), undefined, -.32); }
    for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283), x = Math.sin(a) * 13.4, z = Math.cos(a) * 11.4; if (Math.abs(x) > 12.8 || Math.max(Math.abs(x), Math.abs(z)) < E + .8 || (Math.abs(x) > E && Math.abs(z) > 3.4 && Math.abs(z) < 9)) continue; flowers(b, x, z); }
    [[-2.9, -2.9], [2.9, -2.9], [2.9, 2.9], [-2.9, 2.9]].forEach(([x, z]) => { b.add(G.cyl(.5, .56, .28, 12), '#fff', x, .2, z); b.add(G.ico(.46, 1), '#3f8f3a', x, .48, z, { jit: .2 }); for (let i = 0; i < 9; i++) b.add(G.ico(.09), COLR[i % 8], x + Math.sin(i * 2.4) * .36, .66 + (i % 3) * .1, z + Math.cos(i * 2.4) * .36); });
    for (let i = 0; i < 5; i++) { const c = new T.Group(), k = new P3.Kit(); [[0, 0, 1], [.9, -.1, .7], [-.9, -.12, .75], [.3, .3, .7]].forEach(([x, y, r]) => k.add(G.sph(r, 12), '#fff', x, y, 0, { smooth: 1, s: [1.2, .7, .8] })); const m = k.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: .9 }), false); m.position.set(rnd(-26, 26), rnd(3, 6), rnd(-32, -24)); s.add(m); clouds.push(m); }
    s.add(b.mesh(), g.mesh(M.glow, false));
    pick = new T.Group(); targets = new T.Group(); s.add(pick, targets);
    last = new T.Mesh(new T.RingGeometry(.66, .78, 32), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .9, depthWrite: false })); last.rotation.x = -Math.PI / 2; last.visible = false; s.add(last);
    die = P3.die(1.35, '#5a2f12'); s.add(die);
  }

  // ----- Mise à jour depuis l'état du jeu -----
  const key = (p, k) => p + '-' + k;
  // Au repos, le cheval regarde la case suivante (face à nous dans son écurie)
  const face = (c, k, pos) => { if (pos < 0) return CV.STABLE[c][k][0] < 5 ? .55 : -.55; if (pos >= 43) return 0; const [x, z] = cell(c, k, pos), [x2, z2] = cell(c, k, pos + 1); return Math.atan2(x2 - x, z2 - z); };
  function sync(v) {
    view = v;
    const hs = JSON.stringify([v.col, v.h.map(h => h.length), v.pl.map(p => p.n)]);
    if (sig.h !== hs) { sig.h = hs; for (const k in horses) { C3W.scene.remove(horses[k]); P3.free(horses[k]); } horses = {}; P3.empty(pick);
      v.h.forEach((L, p) => L.forEach((pos, k) => { const c = v.col[p], g = P3.horse(CV.HEX[c], HAIR[c], {}), n = P3.badge(String(k + 1), CV.DARK[c], P3.mobile ? .85 : .6); n.position.y = 2.05; g.add(n); g.num = n;
        const r = new T.Mesh(new T.RingGeometry(.6, .8, 32), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.y = .04; r.userData.own = 1; g.add(r); g.ring = r;
        const h = new T.Mesh(new T.CylinderGeometry(.7, .7, 1.7, 8), new T.MeshBasicMaterial({ visible: false })); h.userData.own = 1; h.userData.k = key(p, k); pick.add(h); g.hit = h; const [x, z] = cell(c, k, pos); g.position.set(x, high(pos), z); g.rotation.y = face(c, k, pos); g.seed = p * 2.1 + k; C3W.scene.add(g); horses[key(p, k)] = g; })); }
    const mine = v.turn === me && v.ph === 'move' ? v.moves : [];
    v.h.forEach((L, p) => L.forEach((pos, k) => { const g = horses[key(p, k)], c = v.col[p]; g.goal = cell(c, k, pos); g.y0 = high(pos); g.dir = face(c, k, pos); g.can = p === me && mine.some(m => m.k === k); g.on = v.turn === p && v.ph !== 'over'; g.win = v.ph === 'over' && v.winner === p; g.home = pos >= 40; }));
    const mk = JSON.stringify(mine) + v.turn; if (sig.m !== mk) { sig.m = mk; P3.empty(targets); mine.forEach(m => { const c = v.col[me], [x, z] = cell(c, m.k, m.to), o = new T.Group(), cap = cvCapture(v, m), col = cap ? '#ff2f55' : '#ffe14d'; const r = new T.Mesh(new T.RingGeometry(.5, .74, 32), new T.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.y = .06; r.userData.own = 1; o.add(r); const a = new T.Mesh(new T.ConeGeometry(.24, .5, 4), new T.MeshBasicMaterial({ color: col, toneMapped: false })); a.rotation.x = Math.PI; a.position.y = cap ? 2.7 : 1.3; a.y0 = a.position.y; a.userData.own = 1; o.add(a); o.arrow = a; o.ring = r; o.add(P3.glow(col, 2.4, 0, .3, 0, .5)); const h = new T.Mesh(new T.CylinderGeometry(.75, .75, 1, 8), new T.MeshBasicMaterial({ visible: false })); h.position.y = .4; h.userData = { own: 1, hk: m.k }; o.add(h); o.hit = h; o.position.set(x, high(m.to), z); targets.add(o); }); }
    last.visible = !!(v.last && v.last.to >= 0); if (last.visible) { const [x, z] = cell(v.col[v.last.p], v.last.k, v.last.to); last.position.set(x, high(v.last.to) + .03, z); }
    if (v.ph === 'over') { const L = CV.HOME[v.col[v.winner]][2], [x, z] = w3(...L); aim(x, z, .5); if (sig.o !== v.winner) { sig.o = v.winner; if (!reduce) [0, 800, 1700, 2600].forEach(t => setTimeout(() => on() && P3.puff(x, 2, z, ['#ff5d5d', '#ffd23f', '#5dc8ff', '#7ae05a', '#ff7ae0'], 60, 1.9, 1.2), t)); } } else { sig.o = null; if (P3.now >= holdUntil) aim(0, 0, 1); }
  }
  const aim = (x, z, k) => { const f = C3W.focus; if (f.k !== k || f.x !== x) C3W.pan = [0, 0]; f.x = x; f.z = z; f.k = k; };
  // Le cheval galope case par case (même rythme que la vue d'origine), et renvoie l'adversaire à l'écurie
  function move(v) {
    const L = v.last, c = v.col[L.p], g = horses[key(L.p, L.k)]; if (!g) return;
    const P = L.from < 0 ? [-1, 0] : []; if (L.from >= 0) for (let q = L.from; q <= L.to; q++) P.push(q);
    g.path = P.map(q => [...cell(c, L.k, q), high(q)]); g.per = L.from < 0 ? 700 : Math.max(170, Math.min(260, 1500 / P.length)); g.t0 = P3.now; const dur = g.per * (P.length - 1 || 1), [x, z] = cell(c, L.k, L.to); holdUntil = P3.now + dur + (L.cap ? 1500 : 350); if (L.cap) aim(x, z, .8);
    if (L.to >= 40) g.party = P3.now + dur;
    if (L.cap) { const q = horses[key(...L.cap)]; if (q) { q.fly = { t0: P3.now + dur, from: [x, high(L.to), z], to: [...cell(v.col[L.cap[0]], L.cap[1], -1), high(-1)] }; q.position.set(x, high(L.to), z); } }
  }
  function roll(v) { if (!on()) return; die.visible = true; die.n = v.die; die.t0 = P3.now; die.sp = [P3.rnd(9, 14), P3.rnd(6, 11), P3.rnd(8, 14)]; }

  function tick(dt, t) {
    if (holdUntil && P3.now > holdUntil) { holdUntil = 0; if (view) sync(view); }
    const now = P3.now, calm = reduce, o = new T.Object3D(), wild = view && view.ph === 'over' ? 3 : now < holdUntil ? 1.8 : 1;
    cup.rotation.y = calm ? 0 : t * .6; bunt.forEach((m, i) => { m.rotation.y = calm ? 0 : Math.sin(t * 2.3 + i) * .35; }); clouds.forEach((m, i) => { if (!calm) m.position.x = ((m.position.x + 30 + dt * (.25 + i * .06)) % 60) - 30; });
    crowd.list.forEach(([p, , r], i) => { o.position.set(p.x, p.y + (calm ? 0 : Math.max(0, Math.sin(t * 3 * Math.min(2, wild) + r)) * .1 * wild), p.z); o.updateMatrix(); crowd.setMatrixAt(i, o.matrix); }); crowd.instanceMatrix.needsUpdate = true;
    targets.children.forEach((q, i) => { q.ring.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 6 + i) * .12); q.arrow.position.y = q.arrow.y0 + (calm ? 0 : Math.sin(t * 5 + i) * .15); q.arrow.rotation.y = t * 2; }); if (last.visible) last.material.opacity = .55 + Math.sin(t * 3) * .3;
    for (const k in horses) {
      const g = horses[k]; let y = 0, amp = 0, pitch = 0, to = g.dir;
      if (g.fly) { const e = (now - g.fly.t0) / 1100, f = Math.max(0, Math.min(1, e)), a = g.fly.from, b = g.fly.to; g.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * 5, a[2] + (b[2] - a[2]) * f); if (e > 0 && !g.fly.hit) { g.fly.hit = 1; P3.puff(a[0], 1, a[2], ['#ff4d6d', '#ffd23f', '#fff', '#e8c88e'], 40, 1.5); P3.quake(); } pitch = f * 6.283; amp = f > 0 && f < 1 ? 1 : 0; if (e >= 1) { g.fly = null; P3.puff(b[0], .3, b[2], ['#e8c25a', '#fff3d2'], 14, .8); } }
      else if (g.path) { const e = (now - g.t0) / g.per, n = g.path.length - 1; if (e >= n) { const q = g.path[n]; g.position.set(q[0], q[2], q[1]); g.path = null; P3.puff(q[0], .3, q[1], ['#f3dcae', '#fff'], 9, .6); } else { const i = Math.floor(e), f = e - i, [x, z, h] = g.path[i], [x2, z2, h2] = g.path[i + 1]; g.position.set(x + (x2 - x) * f, h + (h2 - h) * f, z + (z2 - z) * f); y = Math.sin(f * Math.PI) * .42; pitch = -Math.cos(f * Math.PI) * .2; amp = .85; to = Math.atan2(x2 - x, z2 - z); if (!calm && Math.random() < dt * 14) P3.puff(g.position.x, .25, g.position.z, ['#f3dcae'], 1, .35, .9); } }
      else { const m = Math.min(1, dt * 7); g.position.x += (g.goal[0] - g.position.x) * m; g.position.z += (g.goal[1] - g.position.z) * m; g.position.y += (g.y0 - g.position.y) * m; if (g.party && now > g.party) { P3.puff(g.position.x, 1.4, g.position.z, ['#ffd23f', '#fff', '#7ae05a'], 26, 1.2); g.party = 0; } if (!calm) { if (g.win) { y = Math.abs(Math.sin(t * 5 + g.seed)) * .55; amp = .5; } else if (g.can) { y = Math.abs(Math.sin(t * 4.5 + g.seed)) * .22; amp = .25; } } }
      let d = to - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 12); g.gait(calm ? 0 : t * (g.path ? 21 : 9) + g.seed, calm ? 0 : amp); g.body.position.y = y; g.body.rotation.x = pitch + (calm || g.path || g.fly ? 0 : Math.sin(t * 1.4 + g.seed) * .018);
      const s = g.can ? 1.12 : 1; g.body.scale.setScalar(s); g.ring.visible = !!g.can; if (g.can) g.ring.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 5) * .1); g.num.visible = !!g.can; g.num.position.y = 1.95 + y; g.hit.position.set(g.position.x, g.position.y + .8, g.position.z); g.hit.updateMatrixWorld();
    }
    if (die.visible) { const f = calm ? 1 : Math.min(1, (now - die.t0) / 850), h = 1 - Math.pow(1 - f, 3), q = 1 - h, z = Math.max(0, 1 - Math.max(0, now - die.t0 - 1700) / 300); die.position.set(q * 7, 3.7 + Math.abs(Math.cos(f * Math.PI * 2.5)) * (1 - f) * 2.6, 3.4 + q * 3); P3.setUp(die, die.n, .3, die.sp[0] * q, die.sp[1] * q, die.sp[2] * q); die.scale.setScalar(Math.max(.001, z)); if (!z) die.visible = false; }
  }
  const over = ray => { const h = ray.intersectObjects([...targets.children.map(o => o.hit), ...pick.children]); for (const q of h) { const u = q.object.userData; if (u.hk != null) return u.hk; const g = horses[u.k]; if (g && g.can) return +u.k.split('-')[1]; } return -1; };
  const tap = ray => { const k = over(ray); if (k >= 0) PARTY_UI.chevaux.click({ id: '', dataset: { hk: String(k) } }); };
  const hover = ray => { const c = $('#cv3stage .p3canvas'); if (c) c.style.cursor = ray && over(ray) >= 0 ? 'pointer' : 'grab'; };
  const C3W = {
    id: 'chevaux', name: 'Plateau de Cavalcade en 3D', pitch: .9, fov: 28, reach: 8, build, tick, tap, hover,
    bounds: () => { const e = 5.72 * S, w = P3.mobile ? e + .1 : e + 1.6; return [[-w, 0, -e], [w, 0, -e], [-w, 0, e], [w, 0, e], [0, P3.mobile ? 2.9 : 3.2, -e - 1.2]]; },
    insets: () => P3.mobile ? [4, 4, 6, 6] : [8, (($('#cv3side') || {}).offsetWidth || 0) + 24, ($('#cv3top') || {}).offsetHeight + 10 || 60, 12],
  };
  const on = () => P3.is(C3W);
  // L'écran de la vue 3D, posé une seule fois
  function frame(v) {
    if (!$('#cv3root')) { $('#pmain').innerHTML = '<div id="cv3root"><div id="cv3top"></div><div id="cv3stage"></div><div id="cv3side"></div></div>'; $('#pmain').dataset.g = 'chevaux'; }
    const [chips, , side, , rank] = cvHTML(v); pMorph($('#cv3top'), chips); pMorph($('#cv3side'), side + rank); return true;
  }
  V3D.reg('chevaux', {
    sync(v, THREE) { const el = $('#cv3stage'); if (!el) return; const first = !on(); P3.show(el, C3W, THREE); if (first) { holdUntil = 0; for (const k in horses) horses[k].path = horses[k].fly = null; } sync(v); },
    stop() { P3.hide(C3W); },
  });
  return { frame, move: v => { if (on()) move(v); }, roll, get on() { return on(); } };
})();
