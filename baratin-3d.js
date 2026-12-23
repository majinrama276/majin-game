// ---------- Bar-Ratin en 3D : cabaret de rats, néons roses et verres mystère ----------
C3.defs.baratin = C => {
  const { T, G, M, Kit, glow } = C, scene = new T.Scene(), TAU = Math.PI * 2;
  scene.background = new T.Color('#12060f'); scene.fog = new T.Fog('#1a0714', 20, 46);
  const FUR = ['#8d8792', '#a57a55', '#6d6a78', '#c9bfb2', '#7d5a44', '#9aa0ad'];
  const bk = C.back('bar', (x, w, h) => { x.fillStyle = '#fff3c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#8a1160'; x.fillRect(9, 9, w - 18, h - 18); x.strokeStyle = '#c22d8d'; x.lineWidth = 7; for (let i = -h; i < w; i += 24) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); } x.fillStyle = '#8a1160'; x.beginPath(); x.arc(w / 2, h / 2, 58, 0, 7); x.fill(); x.strokeStyle = '#ffd56b'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#ffd56b'; x.beginPath(); x.ellipse(w / 2, h / 2 + 8, 26, 30, 0, 0, 7); x.arc(w / 2 - 25, h / 2 - 22, 15, 0, 7); x.arc(w / 2 + 25, h / 2 - 22, 15, 0, 7); x.fill(); });
  const face = k => { const c = BR.K[k]; return C.front('b' + k, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, k === 'G' ? '#f4fcff' : '#fffdf5'); g.addColorStop(1, k === 'G' ? '#bfe8ff' : '#f6e6c2'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = c.c; x.lineWidth = 20; x.strokeRect(10, 10, w - 20, h - 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '165px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillStyle = '#000'; x.fillText(c.e, w / 2, h * .42); x.fillStyle = '#2a1608'; x.font = '900 56px Nunito,system-ui,sans-serif'; x.fillText(c.n, w / 2, h * .82, w - 50); }); };

  // ----- Le cabaret -----
  const b = new Kit(), g = new Kit();
  for (let i = 0; i < 26; i++) b.add(G.box(1.18, .1, 34), i % 3 ? '#4a2413' : '#3b1b0e', (i - 12.5) * 1.2, -2.25, -2, { jit: .12 });
  b.add(G.box(34, 13, .4), '#4b1733', 0, 3.9, -9.4); for (let i = 0; i < 15; i++) b.add(G.box(.09, 13, .1), '#7a2450', (i - 7) * 2.2, 3.9, -9.16);
  b.add(G.box(34, 1.5, .3), '#371309', 0, -1.4, -9.15); b.add(G.box(34, .14, .4), '#c08a3e', 0, -.62, -9.1);
  // Le bar : comptoir, étagères et bouteilles
  b.add(G.box(13, 1.9, 1.1), '#6b3016', 0, -1.25, -6.3); b.add(G.box(13.5, .16, 1.5), '#a8602c', 0, -.24, -6.3, { jit: .1 }); b.add(G.cyl(.05, .05, 13.2, 8), '#ffcf6a', 0, -1.7, -5.62, { rz: Math.PI / 2 });
  for (let i = 0; i < 7; i++) b.add(G.box(1.5, 1.2, .06), '#8a4420', (i - 3) * 1.8, -1.2, -5.72);
  const BOT = ['#ff3fa4', '#ffb020', '#5dd6ff', '#8ee04a', '#c77dff', '#ff6b4a', '#fff0a8'], bl = new Kit();
  [[.2, 9], [1.45, 9]].forEach(([y, w], r) => { b.add(G.box(w + .6, .13, .75), '#8a4a22', 0, y, -8.75); g.add(G.box(w + .4, .035, .05), r ? '#ff7ac8' : '#ffd56b', 0, y - .09, -8.38); for (let i = 0; i < 20; i++) { const x = (i - 9.5) * w / 20, h = .42 + ((i * 7 + r * 3) % 5) * .08, c = BOT[(i * 3 + r) % 7], rr = .1 + (i % 3) * .025; bl.add(G.cyl(rr, rr, h, 10), c, x, y + .07 + h / 2, -8.72); bl.add(G.cyl(.035, rr, .14, 10), c, x, y + .14 + h, -8.72); bl.add(G.cyl(.04, .04, .12, 8), '#fff3d6', x, y + .26 + h, -8.72); b.add(G.box(rr * 1.5, .14, .02), '#fff3d6', x, y + .05 + h / 2, -8.72 + rr); } });
  const bottles = bl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .15, metalness: .2, emissive: '#ffffff', emissiveIntensity: .06 })); scene.add(bottles);
  // Rideaux, tonneaux, tabourets
  [-1, 1].forEach(s => { for (let i = 0; i < 9; i++) b.add(G.cyl(.38, .46, 11, 10), i % 2 ? '#a3154f' : '#820f40', s * (7.6 + i * .62), 3, -8.6 + (i % 2) * .2); b.add(G.tor(.52, .1), '#ffcf6a', s * 8, .4, -8.1, { ry: Math.PI / 2 });
    [[8.2, -4.4, 0], [9.6, -3.6, 0], [8.9, -4, 1.5]].forEach(([x, z, y]) => { b.add(G.lathe('ton', [[0, -.75], [.5, -.75], [.68, 0], [.5, .75], [0, .75]], 16), '#8a4d22', s * x, -1.45 + y, z, { jit: .1 }); [-.45, .45].forEach(q => b.add(G.tor(.6, .04), '#3a3038', s * x, -1.45 + y + q, z, { rx: Math.PI / 2 })); }); });
  scene.add(b.mesh(M.lit), g.mesh(M.glow, false));
  const sign = C.neon(1100, 300, [['BAR-RATIN', '#ff3fa4', 168, 550, 158]], .0092); sign.position.set(0, 3.45, -8.95); scene.add(sign);
  const rat = C.emoji('🐀', 1.5); rat.position.set(5.6, 3.5, -8.7); scene.add(rat);
  [['#ff3fa4', 11, 0, 4.4, -8.5, .5], ['#ffb060', 7, -4.6, 1.6, -8, .28], ['#ffb060', 7, 4.6, 1.6, -8, .28]].forEach(q => scene.add(glow(...q)));
  // Guirlande d'ampoules
  const bulbs = []; for (let i = 0; i < 15; i++) { const x = (i - 7) * 1.25, y = 4.3 + Math.pow((i - 7) / 7, 2) * 1.1, s = glow(['#ffd56b', '#ff7ac8', '#7fe0ff'][i % 3], .75, x, y, -6.4); bulbs.push(s); scene.add(s); }

  // ----- La table et la lampe -----
  const table = new T.Group(), tb = new Kit(); tb.add(G.cyl(3.1, 3.1, .16, 56), '#17694a', 0, -.08, 0); tb.add(G.tor(3.2, .17, TAU, 64), '#8a4a20', 0, -.03, 0, { rx: Math.PI / 2 }); tb.add(G.tor(2.98, .03, TAU, 64), '#ffcf6a', 0, .02, 0, { rx: Math.PI / 2 }); tb.add(G.tor(1.75, .018, TAU, 64), '#4fb98d', 0, .005, 0, { rx: Math.PI / 2 }); tb.add(G.cyl(3.2, 2.7, .3, 48), '#5e2d12', 0, -.3, 0); tb.add(G.cyl(.45, .9, 1.8, 16), '#4a220e', 0, -1.3, 0); table.add(tb.mesh(M.lit)); scene.add(table);
  scene.add(new T.HemisphereLight('#ffc2e4', '#4a2016', 1.25));
  const spot = new T.SpotLight('#ffe2b0', 190, 24, .62, .7, 1.7); spot.position.set(.6, 9.2, 2.6); spot.target.position.set(0, 0, 0); spot.castShadow = true; spot.shadow.mapSize.setScalar(C.mobile ? 1024 : 2048); spot.shadow.bias = -.0006; spot.shadow.radius = 5; scene.add(spot, spot.target);
  const pink = new T.PointLight('#ff3fa4', 60, 16, 1.6); pink.position.set(0, 3.6, -6.6); scene.add(pink);
  const fill = new T.DirectionalLight('#ffd9b8', 1.15); fill.position.set(-3, 5, 12); scene.add(fill);

  // ----- Les rats -----
  function hat(k, h) {
    const q = new Kit(), Y = .33;
    if (k === 0) { q.add(G.cyl(.46, .46, .05, 24), '#17131d', 0, Y, 0); q.add(G.cyl(.31, .28, .5, 20), '#1f1926', 0, Y + .26, 0); q.add(G.cyl(.295, .285, .1, 20), '#ff3fa4', 0, Y + .08, 0); }
    if (k === 1) { q.add(G.cyl(.66, .7, .05, 26), '#f2d58a', 0, Y, 0); q.add(G.sph(.32), '#f6dfa0', 0, Y + .04, 0); q.add(G.cyl(.335, .335, .09, 20), '#e0486b', 0, Y + .07, 0); }
    if (k === 2) { q.add(G.sph(.39), '#2f7fe0', 0, Y - .08, -.02, { s: [1, .85, 1] }); q.add(G.cyl(.3, .3, .04, 20), '#1c5cb0', 0, Y - .02, .36, { s: [1, 1, .9] }); q.add(G.sph(.05), '#fff', 0, Y + .26, 0); }
    if (k === 3) { q.add(G.cyl(.32, .34, .18, 20), '#20232e', 0, Y, 0); q.add(G.box(.92, .05, .92), '#262a38', 0, Y + .12, 0, { ry: .4 }); q.add(G.cyl(.015, .015, .32, 6), '#ffcf4a', .4, Y - .02, .18); q.add(G.sph(.05), '#ffcf4a', .4, Y - .2, .18); }
    if (k === 4) { q.add(G.cyl(.34, .3, .17, 18), '#ffcf3a', 0, Y + .04, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; q.add(G.cone(.08, .22, 6), '#ffcf3a', Math.cos(a) * .3, Y + .2, Math.sin(a) * .3); q.add(G.sph(.04, 8), i % 2 ? '#e63950' : '#3fa7ff', Math.cos(a) * .34, Y + .05, Math.sin(a) * .34); } }
    if (k === 5 || k === 6) { const c = k === 5 ? '#e0303f' : '#5f7440'; q.add(G.sph(.42), c, 0, Y - .1, 0, { s: [1, .82, 1.06] }); q.add(G.cyl(.48, .5, .05, 24), c, 0, Y - .05, 0); if (k === 5) { q.add(G.box(.22, .07, .03), '#fff', 0, Y + .06, .4, { rx: -.35 }); q.add(G.box(.07, .22, .03), '#fff', 0, Y + .06, .4, { rx: -.35 }); } }
    if (k === 7) { [-1, 1].forEach(s => q.add(G.cone(.2, .36, 12), '#ff5fae', s * .2, Y + .04, .06, { rz: s * 1.57, s: [1, 1, .55] })); q.add(G.sph(.09), '#ff8fc8', 0, Y + .04, .1); }
    h.add(q.mesh(M.lit));
  }
  function ratBody(fur, col, barman) {
    const q = new Kit(), d = new T.Color(col).multiplyScalar(.6).getStyle();
    q.add(G.cap(.5, .5), fur, 0, .35, 0, { s: [1, 1, .9] }); q.add(G.cap(.525, .42), col, 0, .3, -.03, { s: [1, 1, .9] }); q.add(G.sph(.36), barman ? '#ffffff' : '#fff1dc', 0, .5, .24, { s: [.8, 1.25, .7] });
    [-1, 1].forEach(s => { q.add(G.cap(.14, .42), col, s * .5, .62, .22, { rx: -.95, rz: -s * .28 }); q.add(G.sph(.13), '#f0b8a8', s * .42, .6, .56); q.add(G.cone(.13, .22, 10), '#ff3fa4', s * .1, .98, .42, { rz: s * 1.57, s: [1, 1, .6] }); });
    [.62, .42].forEach(y => q.add(G.sph(.035, 8), d, 0, y, .5));
    q.add(G.tor(.6, .055, 2.6), '#e8a898', -.2, .1, -.6, { rx: 1.4, rz: .6 }); return q.mesh(M.lit);
  }
  function ratHead(fur, h, k) {
    const q = new Kit(), l = new Kit(), dk = new T.Color(fur).multiplyScalar(.7).getStyle();
    q.add(G.sph(.42, 24), fur, 0, .08, 0, { s: [1, .94, .98] }); q.add(G.cone(.27, .52, 20), fur, 0, -.02, .46, { rx: Math.PI / 2 }); q.add(G.sph(.2), '#efe3d8', 0, -.1, .42, { s: [1, .7, 1.2] }); q.add(G.sph(.095), '#ff7fa0', 0, .02, .74);
    q.add(G.box(.13, .15, .03), '#fffdf2', 0, -.24, .56); q.add(G.box(.008, .15, .034), '#b8a890', 0, -.24, .561);
    [-1, 1].forEach(s => { q.add(G.sph(.27), dk, s * .4, .38, -.06, { s: [1, 1, .32] }); q.add(G.sph(.2), '#ffa3b5', s * .405, .38, .015, { s: [1, 1, .24] }); q.add(G.sph(.115), '#ffffff', s * .165, .17, .33); q.add(G.sph(.062), '#1a0d14', s * .15, .17, .425); q.add(G.sph(.02, 6), '#ffffff', s * .15 + .03, .2, .482); l.add(G.sph(.122), dk, s * .165, .17, .335);
      [-.06, 0, .06].forEach(y => q.add(G.cyl(.006, .006, .44, 4), '#f5ece4', s * .3, -.05 + y, .56, { rz: Math.PI / 2 + s * y * 3, ry: s * .3 })); });
    const o = q.mesh(M.lit), z = new T.Group(); z.add(o); const lids = l.mesh(M.lit, false); lids.visible = false; z.add(lids); z.lids = lids; hat(k, z); return z;
  }
  function makeRat(i, lk) { const hd = ratHead(FUR[i % FUR.length], null, lk.h), a = C.actor(ratBody(FUR[i % FUR.length], BR.COLS[lk.c]), hd, 1.32, bk); a.lids = hd.lids; const halo = new T.Mesh(new T.RingGeometry(.72, .92, 40), new T.MeshBasicMaterial({ color: '#ffd56b', transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = .02; halo.visible = false; a.add(halo); a.halo = halo; return a; }
  const barman = C.actor(ratBody('#5d5a68', '#231a2c', true), ratHead('#5d5a68', null, 0), 1.32, bk); barman.position.set(-4.7, -.75, -7.2); barman.scale.setScalar(1.25); scene.add(barman);
  const shk = new Kit(); shk.add(G.cyl(.16, .2, .42, 16), '#dfe6ee', 0, 0, 0); shk.add(G.cyl(.09, .16, .16, 16), '#b9c2cc', 0, .29, 0); const shaker = shk.mesh(M.gold); shaker.material = new T.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .25, emissive: '#444a55' }); barman.body.add(shaker); shaker.position.set(.42, .85, .72);

  // ----- Le cocktail du jour, au milieu de la table -----
  const cock = new T.Group(), cup = new T.Mesh(G.lathe('mart', [[.02, .5], [.62, 1.12], [.6, 1.13], [0, .53]], 32), M.glass), foot = new Kit(); foot.add(G.cyl(.03, .03, .5, 8), '#e6f4ff', 0, .26, 0); foot.add(G.cyl(.32, .34, .03, 24), '#e6f4ff', 0, .02, 0);
  const liq = new T.Mesh(G.lathe('liq', [[0, .54], [.5, 1.03], [0, 1.03]], 32), new T.MeshStandardMaterial({ color: '#fff', roughness: .15, emissive: '#fff', emissiveIntensity: .35 })); cock.add(foot.mesh(M.shiny), liq, cup); const cg = glow('#fff', 2.6, 0, .95, 0, .45); cock.add(cg); cock.position.set(0, 0, -.85); cock.scale.setScalar(.95); scene.add(cock); let fruit = null, fruitK = '';

  // ----- Verres et jetons devant chacun -----
  const N = 48, gG = G.lathe('shot', [[.0, .02], [.085, .02], [.115, .3], [.105, .3], [.075, .05], [0, .05]], 14), glassI = new T.InstancedMesh(gG, new T.MeshStandardMaterial({ color: '#eafaff', transparent: true, opacity: .5, roughness: .08, metalness: .15, depthWrite: false }), N), liqI = new T.InstancedMesh(G.cyl(.092, .078, .17, 12), new T.MeshStandardMaterial({ color: '#ffa726', emissive: '#c25a00', emissiveIntensity: .5, roughness: .2 }), N), coinI = new T.InstancedMesh(G.cyl(.2, .2, .07, 20), new T.MeshStandardMaterial({ color: '#ffc93c', metalness: .5, roughness: .3, emissive: '#7a4a05' }), N);
  [glassI, liqI, coinI].forEach(m => { m.frustumCulled = false; m.count = 0; scene.add(m); }); liqI.castShadow = coinI.castShadow = coinI.receiveShadow = true;
  const hero = new T.Group(); hero.add(new T.Mesh(gG, glassI.material), new T.Mesh(G.cyl(.092, .078, .17, 12), liqI.material)); hero.children[1].position.y = .14; hero.visible = false; scene.add(hero);

  const deck = new C.Deck(scene, bk), rats = {}; let v = null, S = {}, sig = '', rx = 3.1, rz = 3.1, seen = { deal: -1, play: -1, call: -1, shot: -1, over: '' }, heap = [], heapDeal = -1, heroP = '';
  const spots = (v, mine, tall) => { rx = tall ? 2.5 : 3.1; rz = tall ? 3.7 : 2.75; table.scale.set(rx / 3.1, 1, rz / 3.1); const A = C.ring(v.pl.length, mine, tall ? 3.55 : 3.45), out = {}; for (const i in A) { const c = Math.cos(A[i]), s = Math.sin(A[i]); out[i] = { x: c * (rx + .85), z: s * (rz + .75), a: A[i] }; } if (mine >= 0) out[mine] = { x: 0, z: rz + 1.1, a: Math.PI / 2, me: 1 }; return out; };
  const mineHand = j => ({ p: [(j - 1) * .6, 1.5, rz + 2.2], r: [-.5, 0, 0], s: 1 }), hand = i => S[i].me ? mineHand(1) : { p: [S[i].x * .8, .95, S[i].z * .8], r: [.2, Math.atan2(S[i].x, S[i].z), 0], s: .52 };
  function layout() {
    const tall = C.info.W ? C.info.W / Math.max(1, C.info.H) < .85 : C.mobile, k = tall + '|' + me + '|' + v.pl.length + '|' + v.ph.replace(/^(?!look|over).*/, '');
    S = spots(v, me, tall); S.tall = tall; S.k = k;
  }
  function sync(w, fresh) {
    v = w; layout(); const look = v.ph === 'look', over = v.ph === 'over', star = look ? me : over ? v.winner : -1;
    const s2 = v.pl.map((q, i) => { const l = (v.look && v.look[i]) || { h: 0, c: 0 }; return l.h + ',' + l.c; }).join('|');
    if (sig !== s2) { sig = s2; for (const i in rats) scene.remove(rats[i]); v.pl.forEach((q, i) => { rats[i] = makeRat(i, (v.look && v.look[i]) || { h: 0, c: 0 }); scene.add(rats[i]); }); }
    const rev = v.reveal, who = v.shot ? v.shot.p : rev ? (rev.loser != null ? rev.loser : rev.who) : v.turn;
    v.pl.forEach((q, i) => {
      const r = rats[i], s = S[i], up = i === star; r.visible = !s.me || up;
      if (up) { r.position.set(0, .02, .35); r.rotation.y = 0; r.scale.setScalar(1.15); } else { r.position.set(s.x, -.42, s.z); r.rotation.y = Math.atan2(-s.x, 3.2 - s.z); r.scale.setScalar(1); }
      const dead = v.alive && !v.alive[i] && !look; r.mood = up ? (over ? 'win' : '') : dead ? 'ko' : over ? '' : v.ph === 'shot' && v.shot.p === i ? 'drink' : rev && v.ph === 'reveal' ? (rev.by === i ? 'angry' : rev.who === i ? 'fear' : '') : v.ph === 'play' && v.turn === i ? 'on' : '';
      r.halo.visible = !up && !dead && (r.mood === 'on' || r.mood === 'drink'); if (r.halo.visible) r.halo.position.y = .46;
      const t = who != null && who !== i && S[who] ? S[who] : null; r.look = t && !up ? Math.max(-.9, Math.min(.9, wrap(Math.atan2(t.x - s.x, t.z - s.z) - r.rotation.y))) : 0;
      const n = dead || look || over || !v.counts ? 0 : v.counts[i] || 0; if (r.fanT !== n) { const grow = n > r.n && !fresh; r.fanT = n; if (grow) C.wait(420, () => r.setFan(r.fanT)); else r.setFan(n); }
      if (up) r.setFan(0);
    });
    // Cocktail du jour
    const K = BR.K[v.cocktail]; cock.visible = !!K && !look && !over; if (K && fruitK !== v.cocktail) { fruitK = v.cocktail; if (fruit) cock.remove(fruit); fruit = C.emoji(K.e, .78); cock.add(fruit); liq.material.color.set(K.c); liq.material.emissive.set(K.c); cg.material.color.set(K.c); }
    // Distribution : les cartes partent du milieu vers chaque joueur
    if (heapDeal !== v.dealId) { heapDeal = v.dealId; heap = []; }
    if (seen.deal !== v.dealId) { if (seen.deal >= 0 && !look && !fresh) v.pl.forEach((q, i) => { if (v.alive[i]) for (let k = 0; k < 5; k++) deck.fly(null, C.down(0, .4, .5), hand(i), i * 70 + k * 120); }); seen.deal = v.dealId; }
    // Pile de cartes posées face cachée, puis retournées quand on crie « Baratin ! »
    if (v.pile && !look && !over) { const k = v.dealId + '.' + v.playId; const old = heap.find(h => h.k === k); if (old) old.n = v.pile.n; else heap.push({ k, p: v.pile.p, n: v.pile.n, r: heap.length * 1.37 }); }
    deck.begin();
    if (!look && !over) heap.slice(-5).forEach((h, q, L) => { const top = q === L.length - 1 && v.pile; for (let j = 0; j < h.n; j++) {
      const from = h.p === me ? mineHand(j) : hand(h.p), still = fresh;
      if (top && rev) { const m = h.n; deck.put(h.k + '.' + j, face(rev.cards[j]), { p: [(j - (m - 1) / 2) * 1.32, .95, .95], r: [-.52, 0, 0], s: 1.18 }, { from, still, ms: 520, delay: j * 180, arc: 1.1 }); }
      else deck.put(h.k + '.' + j, null, C.down((top ? (j - (h.n - 1) / 2) * .62 : Math.cos(h.r) * .2 + j * .1), .03 + (q * 3 + j) * .026, 1 + (top ? 0 : Math.sin(h.r) * .16), top ? (j - (h.n - 1) / 2) * -.16 : h.r), { from, still, delay: j * 110 });
    } });
    deck.end(C.down(0, -.6, -2, 0, .4));
    halos(rev && !look && !over ? rev.cards : [], v.cocktail);
    // Verres ou jetons
    glasses(look || over);
    if (v.callId !== seen.call) { if (seen.call >= 0 && rev && !fresh) { C.quake(1); const s = S[rev.by]; if (s && !s.me) C.puff(scene, s.x, 1.6, s.z, ['#ff3fa4', '#ffd56b'], 14); } seen.call = v.callId; }
    // Le verre mystère
    const sh = v.shot && v.cfg.mode === 'verre' && (v.ph === 'shot' || v.ph === 'shotres') ? v.shot : null, hp = sh ? sh.p + ':' + v.callId : ''; hero.visible = !!sh;
    if (sh && heroP !== hp) { heroP = hp; const s = S[sh.p]; if (s.me) { C.set(hero, { p: [0, .1, rz - .5], s: 1.6 }); C.to(hero, { p: [0, 1.1, rz - .1], r: [.5, 0, 0], s: 3 }, 900, 0, .3); } else { const a = Math.atan2(3.2 - s.z, -s.x); C.set(hero, { p: [s.x * .75, .1, s.z * .75], s: 1.6 }); C.to(hero, { p: [s.x + Math.cos(a) * .75, .98, s.z + Math.sin(a) * .75], r: [-.5, 0, 0], s: 1.9 }, 900, 0, .4); } } else if (!sh) heroP = '';
    if (v.shotId !== seen.shot) { if (seen.shot >= 0 && v.shot && v.ph === 'shotres' && !fresh) { const s = S[v.shot.p], q = s.me ? [0, 1.2, rz - .2] : [s.x, 1.3, s.z]; C.puff(scene, ...q, v.shot.bad ? ['#8aff5a', '#b05cff', '#4a1a6a'] : ['#8fe6ff', '#ffffff', '#5dc8ff'], v.shot.bad ? 34 : 18, v.shot.bad ? 1.3 : .9, v.shot.bad ? -1 : 7); if (v.shot.bad) C.quake(.8); } seen.shot = v.shotId; }
    if (over && seen.over !== v.dealId + ':' + v.winner) { seen.over = v.dealId + ':' + v.winner; [0, 600, 1300, 2200].forEach(t => C.wait(t, () => C.puff(scene, 0, 2.4, .4, ['#ff3fa4', '#ffd23f', '#5dc8ff', '#8aff5a'], 20, 1.4))); }
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Lueur verte ou rouge derrière les cartes retournées
  const hl = [0, 1, 2].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1.3, 1.82), new T.MeshBasicMaterial({ transparent: true, opacity: .95, depthWrite: false })); m.visible = false; scene.add(m); return m; });
  function halos(cards, want) { hl.forEach((m, j) => { const k = cards[j]; m.visible = false; if (!k) return; const n = cards.length, x = (j - (n - 1) / 2) * 1.32; m.position.set(x, .925, .93); m.rotation.x = -.52; m.material.color.set(k === want || k === 'G' ? '#3dff8a' : '#ff2f4d'); const id = v.callId; C.wait(560 + j * 180, () => { if (v.callId === id && v.reveal) m.visible = true; }); }); }
  function glasses(off) {
    const o = new T.Object3D(); let a = 0, l = 0, c = 0;
    if (!off) v.pl.forEach((q, i) => { if (!v.alive[i]) return; const s = S[i], d = s.a, px = Math.cos(d) * rx * .8, pz = Math.sin(d) * rz * .8, tx = -Math.sin(d), tz = Math.cos(d), big = s.me ? 1.35 : 1.15;
      if (v.cfg.mode === 'verre') for (let k = 0; k < 6 && a < N; k++) { const full = k < v.tray[i], t = (k - 2.5) * .29 * (s.me ? 1.2 : 1); o.position.set(px + tx * t, full ? .01 : .01 + .3 * big, pz + tz * t); o.rotation.set(full ? 0 : Math.PI, 0, 0); o.scale.setScalar(big); o.updateMatrix(); glassI.setMatrixAt(a++, o.matrix); if (full) { o.position.y = .01 + .14 * big; o.updateMatrix(); liqI.setMatrixAt(l++, o.matrix); } }
      else for (let k = 0; k < v.lives[i] && c < N; k++) { o.position.set(px + tx * ((k % 2) * .5 - .25), .05 + (k >> 1) * .09, pz + tz * ((k % 2) * .5 - .25)); o.rotation.set(0, 0, 0); o.scale.setScalar(1.15); o.updateMatrix(); coinI.setMatrixAt(c++, o.matrix); } });
    glassI.count = a; liqI.count = l; coinI.count = c; [glassI, liqI, coinI].forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
  let lastK = '';
  return {
    scene, sync, dock: '.brdock,.c3panel', top: m => m ? 58 : 50,
    cam: asp => {
      if (v.ph === 'look' || v.ph === 'over') return { fov: 30, look: [0, 1.25, .3], dir: [0, .22, 1], fit: [[-1.5, 0, .4], [1.5, 0, .4], [0, 2.75, .4], [0, -.2, .8]] };
      const f = [[-rx * .55, 0, rz + .15], [rx * .55, 0, rz + .15]]; for (const i in S) if (S[i] && S[i].x != null && !S[i].me) f.push([S[i].x - .5, 1.85, S[i].z], [S[i].x + .5, 1.85, S[i].z], [S[i].x, 0, S[i].z]); return { fov: 34, look: [0, .45, -.2], dir: [0, S.tall ? .82 : .56, 1], fit: f };
    },
    anchors: () => { const A = { c: [0, 1.62, -.85], cock: [-1.15, .1, -.75], verdict: [0, 1.95, .95], me: [0, 0, rz * .8 + .42] }; if (v.ph !== 'over') v.pl.forEach((q, i) => { if (!S[i].me) A['s' + i] = [S[i].x, v.alive[i] ? 1.78 : 1.05, S[i].z]; }); return A; },
    tick: (t, dt) => {
      const tall = C.info.W / Math.max(1, C.info.H) < .85; if (S.tall !== tall && C.info.W) sync(v, true);
      for (const i in rats) { const r = rats[i]; if (!r.visible) continue; C.moveActor(r, t, dt); if (r.halo.visible) r.halo.scale.setScalar(1 + Math.sin(t * 5) * .09); }
      if (!reduce) { C.moveActor(barman, t, dt); shaker.rotation.z = Math.sin(t * 13) * .35 * (Math.sin(t * .8) > 0 ? 1 : 0); sign.material.opacity = Math.sin(t * 1.7) > .985 ? .35 : .92 + Math.sin(t * 30) * .03; bulbs.forEach((s, i) => { s.material.opacity = .55 + Math.sin(t * 2.4 + i * 2.1) * .35; }); if (fruit) { fruit.position.set(0, 1.5 + Math.sin(t * 2) * .07, 0); } cg.material.opacity = .4 + Math.sin(t * 2) * .12; if (hero.visible && v.ph === 'shot') hero.rotation.z = Math.sin(t * 30) * .05; }
      else if (fruit) fruit.position.y = 1.5;
    },
  };
};
c3Party('baratin', (v, main2) => {
  const html = main2(v);
  if (v.ph === 'look') return `<div class="c3ui br3">${v.pl.map((q, i) => i === me ? '' : `<div class="c3tag ${v.rd[i] || q.b ? 'ok' : ''}" data-c3="s${i}"><b>${esc(q.n)}</b><small>${v.rd[i] || q.b ? '✓ prêt' : 'choisit…'}</small></div>`).join('')}<div class="c3panel c3keep">${html}</div></div>`;
  if (v.ph === 'over' && v.rank) return `<div class="c3ui br3"><div class="c3panel c3keep">${html}</div></div>`;
  const K = BR.K[v.cocktail] || BR.K.L, rev = v.reveal, glass = v.cfg.mode === 'verre';
  const life = i => glass ? `🥃 ${v.tray[i]}` : `🪙 ${Math.max(0, v.lives[i])}`;
  const tags = v.pl.map((q, i) => {
    if (i === me) return '';
    const dead = !v.alive[i], st = [i === v.turn && v.ph === 'play' ? 'turn' : '', dead ? 'dead' : '', rev && v.ph === 'reveal' && rev.by === i ? 'accuser' : '', rev && rev.loser === i ? 'loser' : ''].join(' ');
    return `<div class="c3tag ${st}" data-c3="s${i}"><b>${esc(q.n)}</b><small>${dead ? '💫 KO' : `🂠 ${v.counts[i] || 0} · ${life(i)}`}</small></div>`;
  }).join('');
  let mid = rev ? '' : `<div class="c3chip" data-c3="cock" style="--kc:${K.c}"><small>Cocktail du jour</small><b>${K.e} ${K.n}</b></div>`;
  if (v.pile && !rev) mid += `<div class="c3say" data-c3="${v.pile.p === me ? 'c' : 's' + v.pile.p}">« ${v.pile.n} ${K.e} ! »</div>`;
  if (rev && v.ph === 'reveal') mid += `<div class="c3verdict ${rev.lie ? 'lie' : 'truth'}" data-c3="verdict">${rev.lie ? '🤥 Baratin démasqué !' : '😇 C’était vrai !'}</div>`;
  if (v.shot && glass) mid += v.ph === 'shotres' ? `<div class="c3verdict ${v.shot.bad ? 'lie' : 'truth'}" data-c3="verdict">${v.shot.bad ? '☠️ Tord-Boyaux !' : '💧 De l’eau !'}</div>` : `<div class="c3verdict" data-c3="verdict">1 chance sur ${v.tray[v.shot.p]}…</div>`;
  const mine = me >= 0 && v.alive[me] ? `<div class="c3chip mine" data-c3="me">${glass ? `Tes verres : ${v.tray[me]}` : `Tes jetons : ${v.lives[me]}`}</div>` : '';
  return `<div class="c3ui br3">${tags}${mid}${mine}${html.slice(html.indexOf('<div class="brdock'))}</div>`;
});
