// ---------- 8 Américain en 3D : une table dans le désert, au bord de la route ----------
// Classique : coucher de soleil. Extrême : la nuit, néon rouge et flammes.
J3.defs['8a'] = C => {
  const { T, G, M, Kit, glow } = C, scene = new T.Scene(), TAU = Math.PI * 2;
  const sky = L => C.tex(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); L.forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const MOOD = { classic: { sky: sky([[0, '#3b2a78'], [.3, '#a8437f'], [.5, '#f0745a'], [.62, '#ffb35c'], [1, '#ffd98a']]), fog: '#f09a6a', hemi: ['#ffd0a8', '#a0552e', 1.45], sun: ['#ffc88a', 2.3], sand: '#e0905a', lamp: 90 }, extreme: { sky: sky([[0, '#0a0620'], [.35, '#2a0f4a'], [.55, '#6d1746'], [.66, '#c8313a'], [1, '#ff7a3a']]), fog: '#4a1236', hemi: ['#b98aff', '#5a1f1a', 1.15], sun: ['#ff7a5a', 1.35], sand: '#8a4040', lamp: 190 } };
  const bk = C.back('8a', (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#a51d30'; x.fillRect(10, 10, w - 20, h - 20); x.strokeStyle = '#cf3a4c'; x.lineWidth = 8; for (let i = -h; i < w; i += 26) { x.beginPath(); x.moveTo(i, h - 10); x.lineTo(i + h, -10); x.stroke(); } x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h); x.fillStyle = '#7d1022'; x.beginPath(); x.arc(w / 2, h / 2, 56, 0, 7); x.fill(); x.strokeStyle = '#f2c14e'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#f2c14e'; x.font = '900 84px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('8', w / 2, h / 2 + 5); });
  const face = id => { const c = E.cardOf(id); return C.playing(c.r, c.s, c.r === 'JK' ? c.j || 'B' : ''); };

  // ----- Le désert -----
  const sandM = new T.MeshStandardMaterial({ roughness: .95 }), sand = new T.Mesh(new T.CircleGeometry(90, 48), sandM); sand.rotation.x = -Math.PI / 2; sand.position.y = -2.3; sand.receiveShadow = true; scene.add(sand);
  const b = new Kit(), g = new Kit(), far = new Kit();
  const mesa = (x, z, w, h) => { [[1, 0, '#b04a2c'], [.9, .34, '#c65f38'], [.82, .62, '#a8432a'], [.78, .84, '#d9784a']].forEach(([s, y, c], i) => far.add(G.cyl(w * s * .92, w * s, h * .3, 9), c, x, -2.4 + h * (y * .86 + .15), z, { jit: .12, flat: 1, ry: i * .3 + x })); };
  mesa(-19, -40, 6.5, 11); mesa(-31, -44, 8, 8); mesa(18, -42, 5, 13); mesa(29, -45, 9, 9); mesa(-9, -50, 3.4, 8); mesa(43, -46, 6, 14);
  // La route file vers l'horizon
  b.add(G.box(4.6, .04, 60), '#4a3f4c', 7.6, -2.28, -28, { ry: -.13 }); for (let i = 0; i < 16; i++) { const z = -2 - i * 3.4; b.add(G.box(.16, .05, 1.5), '#ffd23f', 7.6 - (z + 28) * .131, -2.25, z, { ry: -.13 }); }
  const cactus = (x, z, s) => b.at(x, -2.3, z, x, s, q => { q.add(G.cap(.34, 2.3), '#3f8a4a', 0, 1.4, 0); [[-1, 1.3, .8], [1, 1.75, .6]].forEach(([k, y, h]) => { q.add(G.cap(.2, .45), '#469654', k * .5, y, 0, { rz: Math.PI / 2 }); q.add(G.cap(.2, h), '#4fa25d', k * .82, y + h * .55, 0); }); q.add(G.sph(.13), '#ff5fae', 0, 2.95, 0); q.add(G.sph(.1), '#ffd23f', .82, 2.75, 0); });
  cactus(-9.4, -9, 1.25); cactus(-13, -14, 1.5); cactus(11.8, -10, 1.3); cactus(-6.7, -16, 1); cactus(15.5, -17, 1.6); 
  for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 9 + (i * 3.7) % 18, x = Math.cos(a) * r, z = -Math.abs(Math.sin(a)) * r - 2; if (Math.abs(x - 7.6 + (z + 28) * .131) < 3) continue; b.add(G.ico(.35 + (i % 4) * .14), i % 2 ? '#a8593a' : '#c47a4c', x, -2.2, z, { jit: .3, flat: 1, s: [1.4, .8, 1] }); }
  // Le petit restaurant au bord de la route
  b.at(-4.6, -2.3, -12.5, .16, 1.15, q => { q.add(G.box(7, 2.3, 3), '#f4ead8', 0, 1.2, 0); q.add(G.box(7.4, .35, 3.6), '#c4283c', 0, 2.5, 0); q.add(G.box(7.05, .4, 3.05), '#2f6fb0', 0, .25, 0); q.add(G.box(.9, 1.7, .06), '#7a2a22', 2.6, .95, 1.53); g.m.push(q.m[q.m.length - 1]); for (let i = 0; i < 4; i++) g.add(G.box(1.05, .95, .05), '#ffdf9a', -2.8 + i * 1.3, 1.35, 1.53); g.add(G.box(7.3, .06, .06), '#ff4d6d', 0, 2.72, 1.82); g.add(G.box(7.3, .06, .06), '#5de0ff', 0, 2.3, 1.82); g.m.pop(); });
  // La belle américaine
  b.at(4.7, -2.3, -9.6, -.42, 1.05, q => { const p = '#ff7fae'; q.add(G.box(4.4, .55, 1.7), p, 0, .68, 0); q.add(G.box(4.5, .13, 1.76), '#fff6ee', 0, .55, 0); q.add(G.box(1.7, .5, 1.45), '#bfe9f5', .15, 1.17, 0); q.add(G.box(1.8, .09, 1.55), '#fff6ee', .15, 1.45, 0); [-.78, .78].forEach(z => { q.add(G.cone(.2, 1.1, 4), p, 1.95, 1.05, z, { rz: -1.15 }); g.m.push(q.m[q.m.length - 1]); g.add(G.sph(.1), '#ff3347', 2.24, .88, z); g.add(G.sph(.14), '#fff3b8', -2.18, .78, z * .85); g.m.pop(); [-1.35, 1.35].forEach(x => { q.add(G.cyl(.4, .4, .26, 18), '#201a24', x, .4, z, { rx: Math.PI / 2 }); q.add(G.cyl(.22, .22, .28, 14), '#f4f0ea', x, .4, z, { rx: Math.PI / 2 }); }); }); });
  // Terrasse en bois sous la table
  b.add(G.cyl(6.9, 7.1, .22, 40), '#7a4526', 0, -2.2, 0); for (let i = 0; i < 19; i++) { const x = (i - 9) * .72, L = Math.sqrt(Math.max(0, 6.85 * 6.85 - x * x)) * 2; if (L > 1) b.add(G.box(.66, .06, L), i % 2 ? '#a5663a' : '#93582f', x, -2.07, 0, { jit: .12 }); }
  scene.add(b.mesh(M.lit), far.mesh(M.lit, false), g.mesh(M.glow, false));
  // L'enseigne
  const post = new Kit(); post.add(G.cyl(.13, .16, 7.4, 10), '#5a3a4a', -1.5, 1.2, 0); post.add(G.cyl(.13, .16, 7.4, 10), '#5a3a4a', 1.5, 1.2, 0); post.add(G.box(5.3, 2.5, .26), '#2a1030', 0, 3.55, .05); post.add(G.box(5.5, .14, .32), '#f2c14e', 0, 4.84, .05); post.add(G.box(5.5, .14, .32), '#f2c14e', 0, 2.26, .05);
  const signs = {}, sg = new T.Group(); sg.add(post.mesh(M.lit)); sg.position.set(.6, -1.3, -7.6); scene.add(sg);
  [['classic', [['8', '#ffb020', 210, 104, 134], ['AMÉRICAIN', '#ff4d6d', 66, 442, 96], ['CLASSIQUE', '#5de0ff', 56, 442, 186]]], ['extreme', [['8', '#ff2f3d', 210, 104, 134], ['AMÉRICAIN', '#ffb020', 66, 442, 96], ['EXTRÊME', '#ff2f3d', 64, 442, 188]]]].forEach(([k, p]) => { const n = C.neon(690, 264, p, .0076); n.position.set(0, 3.55, .22); sg.add(n); signs[k] = n; });
  const sunD = new T.Mesh(new T.CircleGeometry(6, 40), new T.MeshBasicMaterial({ color: '#ffe9a8', fog: false, toneMapped: false })); sunD.position.set(-7, 4.5, -72); scene.add(sunD); const sunG = glow('#ffb35c', 40, -7, 4.5, -71, .75); scene.add(sunG);
  const stp = []; for (let i = 0; i < 160; i++) stp.push((Math.random() - .5) * 130, 9 + Math.random() * 40, -75); const stg = new T.BufferGeometry(); stg.setAttribute('position', new T.Float32BufferAttribute(stp, 3)); const stars = new T.Points(stg, new T.PointsMaterial({ color: '#fff', size: .2, fog: false, transparent: true, opacity: .85 })); scene.add(stars);
  // Braseros (mode Extrême)
  const fires = []; [[-5.4, -4.6], [5.4, -4.6]].forEach(([x, z]) => { const k = new Kit(); k.add(G.cyl(.5, .38, 1.15, 12), '#4a3a44', 0, .55, 0); k.add(G.tor(.5, .06), '#8a5a4a', 0, 1.12, 0, { rx: Math.PI / 2 }); const o = new T.Group(); o.add(k.mesh(M.lit)); o.position.set(x, -2.1, z); for (let i = 0; i < 6; i++) { const s = glow(i % 2 ? '#ff7a1e' : '#ffd23f', 1.3, 0, 1.3, 0, .8); o.add(s); } scene.add(o); fires.push(o); });
  const bulbs = []; for (let i = 0; i < 17; i++) { const u = i / 16, s = glow(['#ffd58a', '#ff8a8a', '#9adcff'][i % 3], .72, -8 + 16 * u, 3.6 - Math.sin(u * Math.PI) * 1.2, -6.4, .85); bulbs.push(s); scene.add(s); }

  const hemi = new T.HemisphereLight('#fff', '#fff', 1); scene.add(hemi); const sun = new T.DirectionalLight('#fff', 1); sun.position.set(-7, 6, -9); scene.add(sun); const front = new T.DirectionalLight('#ffd9b8', 1.1); front.position.set(3, 6, 12); scene.add(front);
  const lamp = new T.SpotLight('#ffe6bd', 150, 26, .68, .75, 1.7); lamp.position.set(-1.4, 9.4, 3); lamp.castShadow = true; lamp.shadow.mapSize.setScalar(C.mobile ? 1024 : 2048); lamp.shadow.bias = -.0006; lamp.shadow.radius = 5; scene.add(lamp, lamp.target);

  // ----- La table : le tapis vert et l'or du jeu -----
  const table = new T.Group(), felt = C.tex(1024, 1024, (x, w) => { const q = x.createRadialGradient(512, 512, 60, 512, 512, 520); q.addColorStop(0, '#1b8a5c'); q.addColorStop(1, '#0a4a31'); x.fillStyle = q; x.fillRect(0, 0, w, w); x.strokeStyle = '#f2c14e'; x.globalAlpha = .7; x.lineWidth = 5; x.beginPath(); x.arc(512, 512, 438, 0, 7); x.stroke(); x.globalAlpha = .5; x.fillStyle = '#f2c14e'; x.font = '60px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.fillText('♥♠♦♣'[i % 4], 512 + Math.cos(a) * 474, 512 + Math.sin(a) * 474); } });
  const top = new T.Mesh(new T.CircleGeometry(4, 64), new T.MeshStandardMaterial({ map: felt, roughness: .9 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; table.add(top); const tb = new Kit(); tb.add(G.tor(4.1, .2, TAU, 72), '#6b3516', 0, -.03, 0, { rx: Math.PI / 2 }); tb.add(G.tor(3.93, .04, TAU, 72), '#f2c14e', 0, .1, 0, { rx: Math.PI / 2 }); tb.add(G.cyl(4.1, 3.5, .36, 56), '#4a2412', 0, -.28, 0); tb.add(G.cyl(.6, 1.2, 1.8, 16), '#3a1a0c', 0, -1.3, 0); table.add(tb.mesh(M.lit)); scene.add(table);

  // ----- Les cow-boys -----
  const COL = ['#d7263d', '#2f7fe0', '#f2a31e', '#8a4fd0', '#23a26d', '#ff6fa8', '#17a7b8', '#e8702a'], SKN = ['#f2c19c', '#c98a5e', '#8a5a3c', '#ffd8b8', '#a8704a', '#e0a67c'], HAIR = ['#3a2113', '#d99a3c', '#1c1418', '#b04a22', '#6b4226', '#e8dcc8'];
  function cowboy(i) {
    const c = COL[i % 8], sk = SKN[(i * 5 + 1) % 6], hr = HAIR[i % 6], dk = new T.Color(c).multiplyScalar(.55).getStyle(), q = new Kit(), h = new Kit(), l = new Kit();
    q.add(G.cap(.5, .5), c, 0, .35, 0, { s: [1, 1, .86] }); q.add(G.cap(.525, .4), '#6b3d20', 0, .3, -.06, { s: [1.02, 1, .84] }); q.add(G.tor(.5, .045), '#3a1f10', 0, .05, 0, { rx: Math.PI / 2, s: [1.04, .9, 1] }); q.add(G.box(.2, .15, .05), '#ffd25a', 0, .05, .48); q.add(G.cone(.4, .42, 4), dk, 0, .82, .2, { rx: Math.PI, s: [1, 1, .7] }); q.add(G.tor(.27, .09), dk, 0, 1, 0, { rx: Math.PI / 2 });
    q.add(G.ico(.11), '#ffd25a', -.28, .62, .38, { s: [1, 1, .4] }); [-1, 1].forEach(s => { q.add(G.cap(.14, .42), c, s * .5, .62, .22, { rx: -.95, rz: -s * .28 }); q.add(G.sph(.135), sk, s * .42, .6, .56); });
    h.add(G.sph(.45, 24), sk, 0, .12, 0, { s: [1, .98, .95] }); h.add(G.sph(.085), new T.Color(sk).multiplyScalar(.88).getStyle(), 0, .08, .45); [-1, 1].forEach(s => { h.add(G.sph(.1), sk, s * .45, .1, 0, { s: [.5, 1, .8] }); h.add(G.sph(.075), '#1c1014', s * .165, .19, .385, { s: [1, 1.25, .5] }); h.add(G.sph(.022, 6), '#ffffff', s * .165 + .025, .225, .422); h.add(G.box(.17, .035, .03), hr, s * .17, .33, .4, { rz: -s * .12 }); h.add(G.sph(.08), '#ff8f7a', s * .27, .02, .35, { s: [1, .7, .5] }); l.add(G.sph(.086), sk, s * .165, .19, .392, { s: [1, 1.2, .5] }); });
    h.add(G.sph(.462, 20), hr, 0, .17, -.05, { s: [1, .95, .94] }); // chevelure derrière la tête
    const t = i % 4; if (t === 0) [-1, 1].forEach(s => h.add(G.cap(.055, .15), hr, s * .1, -.06, .43, { rz: s * 1.15 })); if (t === 1) [-1, 1].forEach(s => { for (let k = 0; k < 4; k++) h.add(G.sph(.1 - k * .012), hr, s * .44, -.08 - k * .14, .08); h.add(G.sph(.06), c, s * .44, -.62, .08); }); if (t === 2) { h.add(G.box(.27, .16, .04), '#15121c', -.17, .19, .42); h.add(G.box(.27, .16, .04), '#15121c', .17, .19, .42); h.add(G.box(.12, .04, .03), '#15121c', 0, .22, .44); } if (t === 3) h.add(G.sph(.27), hr, 0, -.14, .26, { s: [1.15, .8, .7] }); else h.add(G.tor(.1, .02, Math.PI), '#7a2a22', 0, -.09, .415, { rz: Math.PI });
    const f = i % 3 === 1 ? '#f0e2c4' : i % 3 === 2 ? '#2a1c22' : '#9a5a2c'; h.add(G.cyl(.78, .78, .05, 30), f, 0, .42, 0, { s: [1, 1, .82] }); [-1, 1].forEach(s => h.add(G.cap(.07, .6), f, s * .73, .47, 0, { rx: Math.PI / 2 })); h.add(G.cyl(.32, .4, .42, 20), f, 0, .64, 0); h.add(G.sph(.32), f, 0, .84, 0, { s: [1, .4, .82] }); h.add(G.cyl(.41, .415, .1, 20), c, 0, .49, 0); h.add(G.ico(.07), '#ffd25a', 0, .5, .41, { s: [1, 1, .4] });
    const hg = new T.Group(); hg.add(h.mesh(M.lit)); const lids = l.mesh(M.lit, false); lids.visible = false; hg.add(lids);
    const a = C.actor(q.mesh(M.lit), hg, 1.32, bk); a.lids = lids; const halo = new T.Mesh(new T.RingGeometry(.74, .95, 40), new T.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = .5; halo.visible = false; a.add(halo); a.halo = halo; return a;
  }

  // ----- Le centre : pioche, défausse, signe en cours, sens du jeu -----
  const stock = new T.InstancedMesh(G.box(1, .024, 1.42), new T.MeshStandardMaterial({ color: '#f3e9d6', roughness: .7 }), 1); stock.castShadow = stock.receiveShadow = true; scene.add(stock); const lid = C.card(null, bk); scene.add(lid);
  const arrow = new T.Shape(); [[.26, 0], [-.1, .24], [0, 0], [-.1, -.24]].forEach(([x, y], i) => i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)); const ag = new T.ShapeGeometry(arrow); ag.rotateX(-Math.PI / 2); const NA = 14, arrows = new T.InstancedMesh(ag, new T.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide }), NA); arrows.frustumCulled = false; scene.add(arrows);
  const suitS = {}; const suitG = new T.Group(); scene.add(suitG);
  function suitMesh(s) {
    if (suitS[s]) return suitS[s]; const p = new T.Shape();
    const lobe = (x, y, r) => { const q = new T.Shape(); q.absarc(x, y, r, 0, TAU); return q; }, stem = () => { const q = new T.Shape(); q.moveTo(-.05, .1); q.quadraticCurveTo(-.05, -.35, -.26, -.5); q.lineTo(.26, -.5); q.quadraticCurveTo(.05, -.35, .05, .1); return q; };
    const heart = () => { p.moveTo(0, -.5); p.bezierCurveTo(-.2, -.25, -.55, -.05, -.55, .22); p.bezierCurveTo(-.55, .55, -.1, .58, 0, .26); p.bezierCurveTo(.1, .58, .55, .55, .55, .22); p.bezierCurveTo(.55, -.05, .2, -.25, 0, -.5); };
    let L; if (s === 'H') { heart(); L = [p]; } else if (s === 'D') { p.moveTo(0, .6); p.quadraticCurveTo(.16, .2, .43, 0); p.quadraticCurveTo(.16, -.2, 0, -.6); p.quadraticCurveTo(-.16, -.2, -.43, 0); p.quadraticCurveTo(-.16, .2, 0, .6); L = [p]; } else if (s === 'S') { p.moveTo(0, .58); p.bezierCurveTo(.2, .3, .55, .12, .55, -.14); p.bezierCurveTo(.55, -.44, .12, -.44, 0, -.16); p.bezierCurveTo(-.12, -.44, -.55, -.44, -.55, -.14); p.bezierCurveTo(-.55, .12, -.2, .3, 0, .58); L = [p, stem()]; } else L = [lobe(0, .3, .25), lobe(-.27, -.06, .25), lobe(.27, -.06, .25), lobe(0, .04, .16), stem()];
    const red = s === 'H' || s === 'D', m = new T.Mesh(new T.ExtrudeGeometry(L, { depth: .14, bevelEnabled: true, bevelSize: .035, bevelThickness: .04, bevelSegments: 3 }).translate(0, 0, -.07), new T.MeshStandardMaterial({ color: red ? '#f02a45' : '#221c2c', roughness: .25, metalness: .15, emissive: red ? '#a00d24' : '#1a1430', emissiveIntensity: .6 })), o = new T.Group(); m.castShadow = true;
    const disc = new T.Mesh(G.cyl(.86, .86, .1, 40), new T.MeshStandardMaterial({ color: '#fffaf0', roughness: .4, emissive: '#fffaf0', emissiveIntensity: .3 })); disc.rotation.x = Math.PI / 2; disc.position.z = -.14; const rim = new T.Mesh(G.tor(.88, .07), new T.MeshStandardMaterial({ color: '#f2c14e', metalness: .5, roughness: .3, emissive: '#6a430a' })); rim.position.z = -.1; o.add(m, disc, rim); return (suitS[s] = o);
  }

  const deck = new C.Deck(scene, bk); let v = null, S = {}, who = {}, sig = '', rx = 4, rz = 3, tall = false, prev = null, heap = [], ser = 0, suit = '', variant = '', dir = 1, spin = 0, order = [];
  const dk = () => ({ x: tall ? -1.35 : -1.75, s: tall ? 1.02 : 1.12 }), px = () => tall ? 0 : -.1, mine = () => ({ p: [0, 1.3, rz + 2.1], r: [-.45, 0, 0], s: 1.1 });
  const hand = i => !S[i] || S[i].me ? mine() : { p: [S[i].x * .84, .9, S[i].z * .84], r: [.2, Math.atan2(S[i].x, S[i].z), 0], s: .52 };
  function layout() {
    tall = C.info.W ? C.info.W / Math.max(1, C.info.H) < .85 : C.mobile; rx = tall ? 2.75 : 4.5; rz = tall ? 3.7 : 2.95; table.scale.set(rx / 4, 1, rz / 4);
    const A = C.ring(v.pl.length, me, tall ? 3.7 : 3.5); S = {}; for (const i in A) S[i] = { x: Math.cos(A[i]) * (rx + .8), z: Math.sin(A[i]) * (rz + .7), a: A[i] }; if (me >= 0) S[me] = { me: 1, x: 0, z: rz + 1, a: Math.PI / 2 };
  }
  function ambiance(k) {
    if (variant === k) return; variant = k; const q = MOOD[k] || MOOD.classic, ex = k === 'extreme'; scene.background = q.sky; scene.fog = new T.Fog(q.fog, 30, 95); hemi.color.set(q.hemi[0]); hemi.groundColor.set(q.hemi[1]); hemi.intensity = q.hemi[2]; sun.color.set(q.sun[0]); sun.intensity = q.sun[1]; sandM.color.set(q.sand); lamp.intensity = q.lamp; signs.classic.visible = !ex; signs.extreme.visible = ex; fires.forEach(f => { f.visible = ex; }); stars.visible = ex; sunD.visible = true; sunD.material.color.set(ex ? '#ff5a4a' : '#ffe9a8'); sunG.material.color.set(ex ? '#ff2f4d' : '#ffb35c');
  }
  function sync(w, fresh) {
    v = w; layout(); ambiance(v.va === 'extreme' ? 'extreme' : 'classic'); const n = v.pl.length, over = v.ph === 'over', act = over ? -1 : v.ph === 'play' ? v.t : v.cp != null ? v.cp : v.t, first = over && v.fin && v.fin.length ? v.fin[0] : -1;
    const s2 = v.pl.map(q => q.n).join('|') + me; if (sig !== s2) { sig = s2; for (const i in who) scene.remove(who[i]); who = {}; v.pl.forEach((q, i) => { who[i] = cowboy(i); scene.add(who[i]); }); prev = null; heap = []; }
    const cnt = v.pl.map(q => q.h.length), topId = v.top[v.top.length - 1], P = prev, newGame = !P || cnt.reduce((a, c, i) => a + Math.max(0, c - P.cnt[i]), 0) >= n * 3 && v.top.length < 2;
    v.pl.forEach((q, i) => {
      const r = who[i], s = S[i], star = i === first; r.visible = !s.me || star; if (star) { r.position.set(0, .05, .2); r.rotation.y = 0; r.scale.setScalar(1.2); } else { r.position.set(s.x, -.4, s.z); r.rotation.y = Math.atan2(-s.x, 3.4 - s.z); r.scale.setScalar(1); }
      const late = v.w && v.w.p === i && v.w.it.some(x => !x.said); r.mood = star ? 'win' : over ? '' : late ? 'fear' : i === act ? 'on' : q.o && q.pl === 1 ? 'win' : ''; r.halo.visible = !star && i === act;
      const t = act >= 0 && act !== i ? S[act] : null; r.look = t && !star ? Math.max(-.85, Math.min(.85, Math.atan2(Math.sin(Math.atan2(t.x - s.x, t.z - s.z) - r.rotation.y), Math.cos(Math.atan2(t.x - s.x, t.z - s.z) - r.rotation.y)))) : 0;
      const k = over ? 0 : cnt[i]; if (r.fanT !== k) { const grow = k > (r.fanT || 0) && !fresh && P; r.fanT = k; if (grow) C.wait(newGame ? 700 : 380, () => r.setFan(r.fanT)); else r.setFan(k); }
    });
    // Défausse : la carte vole depuis la main de celui qui vient de jouer
    if (newGame) heap = [];
    const known = new Set(heap.map(h => h.id)), add = v.top.filter((id, k) => !known.has(id) || (P && k === v.top.length - 1 && P.top !== id && heap.length && heap[heap.length - 1].id !== id && !P.tops.includes(id)));
    let from = P ? P.act : -1; if (P && add.length) { let best = 0; cnt.forEach((c, i) => { const d = P.cnt[i] - c; if (d > best) { best = d; from = i; } }); }
    add.forEach(id => { heap = heap.filter(h => h.id !== id); heap.push({ id, k: 'c' + id + ':' + (++ser), from, x: (Math.random() - .5) * .26, z: (Math.random() - .5) * .22, r: (Math.random() - .5) * .75, d: ser }); }); heap = heap.slice(-14);
    deck.begin(); if (!over) heap.forEach((h, j) => { const L = heap.length - 1, last = j === L, s = tall ? 1.16 : 1.3; h.p = C.up(px() + (last ? 0 : h.x), .03 + j * .024, last ? .08 : h.z, last ? -.04 : h.r, s); deck.put(h.k, face(h.id), h.p, { from: P && !newGame ? hand(h.from) : { p: [dk().x, .6, 0], r: [Math.PI / 2, 0, 0], s: 1.1 }, still: fresh, delay: Math.max(0, add.indexOf(h.id)) * 170, ms: 520, arc: 1.1 }); }); deck.end();
    // Cartes piochées, données, ou jeux qui tournent
    if (P && !fresh && !over) {
      const DK = C.down(dk().x, .6, 0, 0, 1), top = topId != null ? E.cardOf(topId) : null, rot = add.length && !newGame && top && top.r === '3' && top.s === 'H' && v.va === 'extreme';
      if (newGame) v.pl.forEach((q, i) => { for (let k = 0; k < Math.min(5, cnt[i]); k++) deck.fly(null, DK, hand(i), i * 60 + k * 130); });
      else if (rot) v.pl.forEach((q, i) => { if (q.o) return; let j = i; for (let k = 0; k < n; k++) { j = (j + 1) % n; if (!v.pl[j].o) break; } for (let k = 0; k < 3; k++) deck.fly(null, hand(i), hand(j), 500 + k * 90, 800, 1.5); });
      else { const lost = cnt.findIndex((c, i) => c < P.cnt[i]), give = !add.length && lost >= 0; cnt.forEach((c, i) => { const d = c - P.cnt[i]; for (let k = 0; k < Math.min(8, d); k++) deck.fly(null, give ? hand(lost) : DK, hand(i), k * 130 + (add.length ? 450 : 0)); }); }
      if (add.length && top && ['A', 'JK'].includes(top.r)) { C.wait(480, () => { C.quake(top.r === 'JK' ? 1 : .5); C.puff(scene, px(), .4, 0, top.r === 'JK' ? ['#ffd23f', '#ff2f4d', '#fff'] : ['#ff7a3a', '#ffd23f'], top.r === 'JK' ? 34 : 18, 1.1); }); }
    }
    // Pioche
    const h = Math.max(1, Math.min(60, v.dk || 0)), D = dk(), o = new T.Object3D(); stock.visible = lid.visible = v.dk > 0 && !over; o.position.set(D.x, h * .008, 0); o.scale.set(D.s, h * .016 / .024, D.s); o.updateMatrix(); stock.setMatrixAt(0, o.matrix); stock.instanceMatrix.needsUpdate = true; C.set(lid, C.down(D.x, h * .016 + .02, 0, 0, D.s)); S.dh = h * .016;
    // Signe en cours et sens du jeu
    if (suit !== v.s) { suit = v.s; suitG.clear(); suitG.add(suitMesh(v.s)); if (P && !fresh) C.puff(scene, tall ? 1.5 : 2.1, 1, -.2, v.s === 'H' || v.s === 'D' ? ['#ff4d6d', '#fff'] : ['#cfd6ff', '#ffd25a'], 10, .7); suitG.pop = 1; } suitG.visible = arrows.visible = !over; suitG.position.set(tall ? 1.45 : 1.9, tall ? .78 : .92, -.15); dir = v.dir;
    if (over && first >= 0 && !(P && P.over)) [0, 600, 1300, 2100].forEach(t => C.wait(t, () => C.puff(scene, 0, 2.6, .3, ['#d7263d', '#ffffff', '#3fa7ff', '#ffd23f'], 22, 1.5)));
    prev = { cnt, top: topId, tops: v.top.slice(), act, over };
    // Étiquettes : ce sont celles du jeu, accrochées aux personnages
    const base = me >= 0 ? me : n - 1; order = Array.from({ length: n }, (_, k) => (base + 1 + k) % n).filter(i => i !== me);
    document.querySelectorAll('#opps .opp').forEach((el, k) => { el.dataset.c3 = 's' + order[k]; el.classList.add('c3tag'); });
    [['#deck', 'deck'], ['#suit', 'suit'], ['#pend', 'pend'], ['#status', 'status']].forEach(([q, k]) => { $(q).dataset.c3 = k; });
    const H = [...$('#hand').children], m = (H.length - 1) / 2, st = Math.min(3.2, 26 / Math.max(1, H.length)); H.forEach((c, k) => { c.style.rotate = ((k - m) * st).toFixed(2) + 'deg'; c.style.translate = '0 ' + (Math.pow(Math.abs(k - m) * st, 2) * .1).toFixed(1) + 'px'; });
  }
  return {
    scene, sync, get dock() { return v && v.ph === 'over' ? '#overdlg .box' : '#me'; }, top: m => m ? 104 : 88,
    cam: () => {
      if (v.ph === 'over') return { fov: 32, look: [0, 1.5, 0], dir: [0, .24, 1], fit: [[-2.6, 0, .4], [2.6, 0, .4], [0, 3.5, .4], [0, -.2, .8]] };
      const f = [[-rx * .5, 0, rz + .2], [rx * .5, 0, rz + .2], [0, 1.9, -rz - .7]]; for (const i in S) if (S[i] && S[i].x != null && !S[i].me) f.push([S[i].x + Math.sign(S[i].x) * .6, 1.75, S[i].z]); return { fov: 34, look: [0, .35, -.1], dir: [0, tall ? .92 : .5, 1], fit: f };
    },
    anchors: () => { if (v.ph === 'over') return {}; const A = { deck: [dk().x, S.dh + .05, 0], suit: [suitG.position.x, -.02, tall ? .75 : .85], pend: [dk().x + (tall ? .1 : .2), 0, tall ? 1.95 : 1.8], status: [0, 0, rz * .8] }; v.pl.forEach((q, i) => { if (S[i] && !S[i].me) A['s' + i] = [S[i].x, 2.05, S[i].z]; }); return A; },
    tick: (t, dt) => {
      const w = C.info.W / Math.max(1, C.info.H) < .85; if (tall !== w && C.info.W) sync(v, true);
      for (const i in who) { const r = who[i]; if (!r.visible) continue; C.moveActor(r, t, dt); if (r.halo.visible) r.halo.scale.setScalar(1 + Math.sin(t * 5) * .09); }
      spin += dir * dt * (reduce ? 0 : .32); const o = new T.Object3D(), ax = rx * .74, az = rz * .76; for (let i = 0; i < NA; i++) { const a = i / NA * TAU + spin; o.position.set(Math.cos(a) * ax, .03, Math.sin(a) * az); o.rotation.set(0, Math.atan2(-Math.cos(a) * az * dir, -Math.sin(a) * ax * dir), 0); o.scale.setScalar(tall ? .62 : .8); o.updateMatrix(); arrows.setMatrixAt(i, o.matrix); } arrows.instanceMatrix.needsUpdate = true;
      suitG.pop = Math.max(0, (suitG.pop || 0) - dt * 1.6); suitG.scale.setScalar((tall ? .72 : .84) * (1 + Math.sin(suitG.pop * Math.PI) * .5)); suitG.rotation.set(-.42, reduce ? 0 : Math.sin(t * 1.1) * .35, 0);
      if (reduce) return; bulbs.forEach((s, i) => { s.material.opacity = .62 + Math.sin(t * 2 + i * 1.7) * .28; }); const nz = signs[variant === 'extreme' ? 'extreme' : 'classic']; nz.material.opacity = Math.sin(t * 1.3) > .985 ? .4 : 1;
      fires.forEach((f, k) => { if (f.visible) f.children.slice(1).forEach((s, i) => { const u = (t * 1.1 + i / 6 + k * .3) % 1; s.position.set(Math.sin(t * 5 + i * 2) * .12, 1.15 + u * 1.3, 0); s.scale.setScalar(1.5 * (1 - u * .75)); s.material.opacity = .85 * (1 - u); }); });
    },
  };
};
V3D.reg('8a', {
  sync: v => { if (J3.on('8a')) J3.show('8a', document.querySelector('main'), v); },
  stop: () => { if (J3.id === '8a') J3.hide(); document.querySelectorAll('main [data-c3]').forEach(e => { delete e.dataset.c3; e.classList.remove('c3tag'); ['left', 'top', 'visibility'].forEach(k => { e.style[k] = ''; }); }); document.querySelectorAll('#hand .card').forEach(c => { c.style.rotate = c.style.translate = ''; }); },
});
