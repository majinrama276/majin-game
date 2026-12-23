// ---------- Moon en 3D : le village dans la forêt, autour du feu ----------
// SECRET : la scène ne lit que ce que tout le monde sait (qui vit, le moment, le Roi, l'acteur annoncé, le gagnant).
// La nuit, tous les villageois dorment exactement pareil, le mien compris. Les rôles ne servent qu'une fois la partie finie.
// Les étiquettes recopient les vignettes de la vue 2D, sans mon propre rôle tant que ma carte est cachée.
const M3NIGHT = ph => ph === 'setup' || ph === 'night' || ph === 'mage';
J3.defs.moon = C => {
  const { T, G, M, Kit, glow } = C, scene = new T.Scene(), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), col = c => new T.Color(c);
  scene.fog = new T.Fog('#16234f', 26, 90);

  // ----- Les ambiances : on glisse doucement de l'une à l'autre -----
  const mood = (top, low, fog, sky, ground, hemi, key, power, fire, win, star, night, moon = '#fff3cf') => ({ top: col(top), low: col(low), fog: col(fog), sky: col(sky), ground: col(ground), hemi, key: col(key), power, fire, win, star, night, moon: col(moon) });
  const MOODS = {
    night: mood('#070d2b', '#33509c', '#1b2b60', '#8ea6ff', '#1c2440', 1.15, '#a9c0ff', 1.5, 90, 1, 1, 1),
    day: mood('#2f86d8', '#ffe2ae', '#c3dcea', '#dcefff', '#6d8a4a', 1.75, '#fff0cf', 2.7, 12, .22, 0, 0),
    royal: mood('#7d4fb0', '#ffcf6b', '#eebb7c', '#ffe6b8', '#7a6a3c', 1.65, '#ffd98a', 2.9, 22, .55, .1, 0),
    vote: mood('#4a1f4f', '#ff8a4a', '#c0644a', '#ffc7a6', '#5a3a30', 1.4, '#ffa877', 2.5, 60, .8, .25, 0),
    blood: mood('#14030f', '#8a1c2c', '#3d0f20', '#ff9aa0', '#2a1018', 1.2, '#ff9d8e', 1.7, 90, 1, 1, 1, '#ff6a4d'),
  };
  const now = mood('#000', '#000', '#000', '#000', '#000', 1, '#000', 1, 1, 1, 1, 1); let want = MOODS.night, snap = true;
  const moodOf = v => v.ph === 'over' ? (v.winner === 'tueurs' || v.winner === 'traitre' || v.winner === 'personne' ? 'blood' : v.winner === 'village' ? 'day' : 'royal') : M3NIGHT(v.ph) ? 'night' : v.ph === 'vote' || v.ph === 'trap' ? 'vote' : ['elect', 'duel', 'succ'].includes(v.ph) ? 'royal' : 'day';

  // ----- Le ciel : dégradé, étoiles, lune, soleil, nuages -----
  const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: now.top }, b: { value: now.low } }, vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-.02, .42, h)), 1.);\n#include <colorspace_fragment>\n}' });
  const sky = new T.Mesh(new T.SphereGeometry(120, 24, 16), skyM); sky.renderOrder = -10; scene.add(sky);
  const sp = []; for (let i = 0; i < 420; i++) { const a = rnd(-1.5, 1.5), h = rnd(.05, .9); sp.push(Math.sin(a) * 105 * Math.cos(h), Math.sin(h) * 105, -Math.cos(a) * 105 * Math.cos(h)); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); const stars = new T.Points(sg, new T.PointsMaterial({ color: '#fff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); scene.add(stars);
  const moonT = C.tex(512, 512, x => { const q = x.createRadialGradient(215, 200, 30, 256, 256, 250); q.addColorStop(0, '#fffdf2'); q.addColorStop(.7, '#f6e9c0'); q.addColorStop(1, '#d9c48c'); x.fillStyle = q; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.fillStyle = '#cdb87f'; [[170, 160, 46], [320, 130, 28], [350, 280, 58], [200, 330, 38], [120, 260, 20], [270, 230, 18], [290, 400, 26], [400, 190, 16], [215, 90, 15]].forEach(([a, b, r]) => { x.globalAlpha = .55; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.globalAlpha = .35; x.fillStyle = '#fffbe8'; x.beginPath(); x.arc(a + r * .16, b + r * .16, r * .8, 0, 7); x.fill(); x.fillStyle = '#cdb87f'; }); });
  const orb = new T.Group(), moonD = new T.Mesh(new T.CircleGeometry(8.5, 56), new T.MeshBasicMaterial({ map: moonT, transparent: true, fog: false, toneMapped: false })), moonG = glow('#cfdcff', 48, 0, 0, -.5, .6); orb.add(moonG, moonD); scene.add(orb);
  const sun = new T.Group(), sunD = new T.Mesh(new T.CircleGeometry(4.6, 40), new T.MeshBasicMaterial({ color: '#fff2b8', fog: false, toneMapped: false })), sunG = glow('#ffc46b', 44, 0, 0, -.5, .8); sun.add(sunG, sunD); scene.add(sun);
  const clouds = []; const cm = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8, fog: false, depthWrite: false });
  for (let i = 0; i < 7; i++) { const k = new Kit(); for (let j = 0; j < 5; j++) k.add(G.sph(1.5, 12), '#fff', (j - 2) * 1.7, rnd(-.2, .5), 0, { s: [1.3, .5 + (2 - Math.abs(j - 2)) * .16, .3] }); const m = new T.Mesh(k.geo(), cm); m.position.set((i - 3) * 20 + rnd(-4, 4), rnd(14, 26), -76); m.scale.setScalar(rnd(.8, 1.5)); clouds.push(m); scene.add(m); }

  // ----- Le village -----
  const b = new Kit(), far = new Kit(), win = new Kit();
  const prism = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  const pine = (k, x, y, z, s, c) => k.at(x, y, z, rnd(0, 6), s, k => { k.add(G.cyl(.16, .24, 1, 7), '#4a2f1c', 0, .5, 0); [[1.25, 1.9, 1.7], [1, 1.7, 2.75], [.7, 1.5, 3.75]].forEach(([r, h, q], i) => k.add(G.cone(r, h, 8), col(c).multiplyScalar(1 + i * .16).getStyle(), 0, q, 0, { jit: .2, flat: 1 })); });
  b.add(G.cyl(60, 60, .4, 64), '#5f8a45', 0, -.2, -14);
  b.add(G.cyl(7.2, 7.6, .06, 80), '#a88a62', 0, .02, 1.6, { s: [1.5, 1, .8], jit: .08 }); for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 7; b.add(G.cyl(.26, .3, .05, 7), ['#c0a37a', '#97805f', '#b59670'][i % 3], Math.cos(a) * r * 1.5, .055, 1.6 + Math.sin(a) * r * .8, { s: [rnd(.7, 1.4), 1, rnd(.7, 1.2)], jit: .1 }); }
  // Une maison à colombages : murs clairs, poutres, toit pentu, fenêtres qui s'allument la nuit
  function house(x, z, ry, s, wall, roof, tall) {
    const w = 4.2, d = 3.6, h = tall ? 4.4 : 2.9, R = prism(w + 1.1, 2.9, d + .9), F = prism(w - .05, 2.35, d);
    const all = (k, win) => k.at(x, 0, z, ry, s, k => {
      if (win) { const Z = d / 2 + .06, pane = (a, c) => { k.add(G.box(.62, .72, .04), '#ffc65c', a, c, Z); }; [-1.3, 1.3].forEach(a => { pane(a, 1.75); if (tall) pane(a, 3.4); }); if (tall) pane(0, 3.4); k.add(G.cyl(.3, .3, .04, 16), '#ffc65c', 0, h + .85, Z, { rx: Math.PI / 2 }); return; }
      k.add(G.box(w + .2, .5, d + .2), '#7d7786', 0, .25, 0, { jit: .15 }); k.add(G.box(w, h, d), wall, 0, h / 2 + .1, 0); k.add(F, wall, 0, h + .1, 0); k.add(R, roof, 0, h + .02, -.02, { jit: .16 });
      const bm = '#5a3520', Z = d / 2 + .03; [-w / 2 + .1, -.62, .62, w / 2 - .1].forEach(a => k.add(G.box(.18, h, .1), bm, a, h / 2 + .1, Z)); [h + .05, 1.2].forEach(y => { if (y > 2) k.add(G.box(w, .2, .12), bm, 0, y, Z); }); if (tall) k.add(G.box(w, .18, .12), bm, 0, 2.6, Z);
      [-1, 1].forEach(q => { k.add(G.box(.14, 1.25, .08), bm, q * 1.3, .9, Z, { rz: q * .8 }); k.add(G.box(.14, 2.9, .1), bm, q * .95, h + 1.02, Z, { rz: q * .84, s: [1, .72, 1] }); });
      k.add(G.box(.95, 1.75, .1), '#6b3d1f', 0, .95, Z + .02); k.add(G.sph(.06, 8), '#ffd25a', .3, .95, Z + .1); k.add(G.box(1.3, .14, .5), '#8b8494', 0, .08, Z + .2);
      [-1.3, 1.3].forEach(a => { [-1, 1].forEach(q => k.add(G.box(.26, .8, .07), roof, a + q * .47, 1.75, Z + .02)); k.add(G.box(1, .16, .24), '#6b3d1f', a, 1.28, Z + .1); for (let i = 0; i < 4; i++) k.add(G.ico(.1), ['#ff6f7d', '#ffd25a', '#fff', '#b98aff'][i], a + (i - 1.5) * .22, 1.42, Z + .12); });
      k.add(G.box(.55, 1.7, .55), '#8d6a5c', 1.25, h + 2.1, -.5, { jit: .15 }); k.add(G.box(.7, .16, .7), '#6d5148', 1.25, h + 2.95, -.5);
    });
    all(b); all(win, 1); const c = Math.cos(ry), q = Math.sin(ry), sx = 1.25 * s, sz = -.5 * s; return [x + sx * c + sz * q, (h + 3.1) * s, z - sx * q + sz * c];
  }
  const smokes = [house(-16.5, -12, .62, 1.25, '#f1dfbd', '#a5452f'), house(-9.8, -15.5, .3, 1.3, '#ead0a4', '#7b3f5a', 1), house(11.4, -15, -.36, 1.25, '#f3e4c6', '#40658f', 1), house(18, -11, -.7, 1.25, '#e8d2ac', '#9c5a2b'), house(-21.5, -5, .95, 1.15, '#efdcb8', '#4d7a56'), house(23, -4, -1, 1.15, '#f1dfbd', '#8a3a48')];
  // Le beffroi et sa cloche, au fond de la place
  b.at(4.6, 0, -19, -.12, 1.15, k => { k.add(G.box(3.4, 7.4, 3.4), '#b9ae9e', 0, 3.7, 0, { jit: .1 }); [0, 1, 2, 3, 4, 5].forEach(i => [-1, 1].forEach(s => k.add(G.box(.6, .5, .2), '#9b9184', s * 1.5, .8 + i * 1.2, 1.68))); k.add(G.box(3.9, .35, 3.9), '#7a4a2a', 0, 7.5, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, q]) => k.add(G.box(.35, 1.9, .35), '#7a4a2a', p * 1.55, 8.5, q * 1.55)); k.add(G.box(3.9, .25, 3.9), '#7a4a2a', 0, 9.5, 0); k.add(G.cone(3.1, 3.6, 4), '#4a4f7d', 0, 11.4, 0, { ry: Math.PI / 4, jit: .12, flat: 1 }); k.add(G.sph(.2), '#ffd25a', 0, 13.3, 0); k.add(G.cyl(.95, .95, .14, 28), '#f7ecd0', 0, 5.7, 1.72, { rx: Math.PI / 2 }); k.add(G.tor(.95, .1), '#7a4a2a', 0, 5.7, 1.78); k.add(G.box(.09, .62, .06), '#2a1a12', 0, 5.95, 1.84); k.add(G.box(.09, .46, .06), '#2a1a12', .17, 5.62, 1.84, { rz: 1.1 }); k.add(G.box(1.2, 2.1, .1), '#5a3520', 0, 1.05, 1.72); });
  const bell = new T.Group(), bk = new Kit(); bk.add(G.lathe('cloche', [[0, -.9], [.55, -1.05], [.62, -1.05], [.4, -.8], [.32, -.25], [.2, 0], [0, 0]], 20), '#e0a83a', 0, 0, 0); bk.add(G.sph(.14), '#7a4a12', 0, -1.1, 0); bell.add(bk.mesh(M.gold)); bell.position.set(4.6, 10.75, -19); scene.add(bell);
  // Le puits, les lanternes, la charrette, les barrières et la forêt
  b.at(-8.6, 0, -6.6, .4, 1.15, k => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; [.25, .7].forEach((y, r) => k.add(G.box(.5, .42, .32), r ? '#a29bab' : '#89828f', Math.sin(a + r * .26) * .95, y, Math.cos(a + r * .26) * .95, { ry: a + r * .26, jit: .16 })); } k.add(G.cyl(.85, .85, .05, 20), '#17324f', 0, .62, 0); [-1, 1].forEach(s => k.add(G.box(.16, 2.3, .16), '#6b4022', s * 1.02, 1.5, 0)); k.add(prism(1.9, .85, 2.7), '#8a3f2e', 0, 2.55, 0, { ry: Math.PI / 2, jit: .15 }); k.add(G.cyl(.09, .09, 2, 8), '#5a3520', 0, 2.2, 0, { rz: Math.PI / 2 }); k.add(G.cyl(.2, .15, .34, 12), '#a8733c', 0, 1.45, 0); k.add(G.cyl(.015, .015, .6, 4), '#d9c49a', 0, 1.9, 0); });
  b.at(8.8, 0, -6.4, -.5, 1.1, k => { k.add(G.box(2.6, .16, 1.5), '#8a5a30', 0, .85, 0); [-1, 1].forEach(s => { k.add(G.box(2.6, .5, .1), '#7a4a26', 0, 1.15, s * .72); k.add(G.tor(.58, .09), '#5a3520', .5, .6, s * .9); [0, 1, 2].forEach(i => k.add(G.box(.07, 1.1, .07), '#6b4022', .5, .6, s * .9, { rz: i * 1.05 })); k.add(G.box(1.6, .1, .1), '#7a4a26', -2, .7, s * .5, { rz: .16 }); }); for (let i = 0; i < 10; i++) k.add(G.ico(.38, 1), '#e2be5a', rnd(-1, 1), 1.2 + rnd(0, .4), rnd(-.5, .5), { jit: .25 }); k.add(G.sph(.36), '#e5752a', .2, 1.75, .3, { s: [1.1, .85, 1.1] }); });
  const lampG = []; [[-6.3, -8.2], [6.3, -8.2], [-12.2, -4.6], [12.2, -4.6]].forEach(([x, z]) => { b.at(x, 0, z, 0, 1, k => { k.add(G.cyl(.07, .11, 3.1, 8), '#2d2a38', 0, 1.55, 0); k.add(G.cone(.36, .32, 6), '#2d2a38', 0, 3.75, 0); k.add(G.box(.42, .07, .42), '#2d2a38', 0, 3.1, 0); }); win.add(G.box(.3, .46, .3), '#ffcf70', x, 3.36, z); const g = glow('#ffb84d', 3.2, x, 3.4, z, .7); lampG.push(g); scene.add(g); });
  for (let i = 0; i < 26; i++) { const a = -1.75 + i / 25 * 3.5, r = rnd(24, 29), x = Math.sin(a) * r * 1.12, z = -Math.cos(a) * r + 2, gap = Math.abs(x / (z - 15) - .1) < .15; pine(b, x, 0, z, gap ? rnd(.6, .85) : rnd(1.4, 2.1), ['#2b6147', '#235540', '#34704c'][i % 3]); }
  for (let i = 0; i < 46; i++) { const a = -1.5 + i / 45 * 3, x = Math.sin(a) * rnd(36, 44), z = -Math.cos(a) * rnd(36, 44); pine(far, x, -.5, z, Math.abs(x / (z - 15) - .1) < .15 ? rnd(.8, 1.2) : rnd(2, 3.1), '#1f4a42'); }
  [[-30, -58, 30, 13], [4, -66, 40, 15], [34, -56, 28, 12]].forEach(([x, z, r, h]) => far.add(G.sph(1, 26), '#37617a', x, -3, z, { s: [r, h, 12] }));
  for (let i = 0; i < 60; i++) { const x = rnd(-22, 22), z = rnd(-10, 7); if (Math.abs(x) < 11.5 && z > -7) continue; if (i % 3) b.add(G.ico(.12), ['#ff7aa8', '#ffe14d', '#ffffff', '#b98aff'][i % 4], x, .16, z); else b.add(G.ico(.5, 1), '#4c7f3b', x, .2, z, { s: [1.3, .8, 1], jit: .25 }); }
  scene.add(b.mesh(M.lit), far.mesh(M.lit, false)); const winM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); scene.add(new T.Mesh(win.geo(), winM));
  const puffs = smokes.slice(0, 4).flatMap((p, i) => [0, 1, 2].map(j => { const s = new T.Sprite(new T.SpriteMaterial({ map: moonG.material.map, color: '#dfe6ff', transparent: true, opacity: 0, depthWrite: false })); s.u = { p, o: j / 3 + i * .17 }; scene.add(s); return s; }));
  // Des yeux jaunes clignent au hasard dans la forêt : du décor, sans rapport avec les joueurs
  const eyes = []; for (let i = 0; i < 7; i++) { const k = new Kit(); [-1, 1].forEach(s => k.add(G.sph(.13, 8), '#ffe25a', s * .22, 0, 0, { s: [1, 1.2, .5] })); const m = k.mesh(M.glow, false); m.position.set((i - 3) * 6.4 + rnd(-1, 1), rnd(1.2, 3), i % 2 ? -21.5 : -20); if (Math.abs(m.position.x) < 4) m.position.x += 5; m.u = rnd(0, 9); eyes.push(m); scene.add(m); }
  // Chauves-souris la nuit, oiseaux le jour
  const fly = []; for (let i = 0; i < 6; i++) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#101226', side: T.DoubleSide, fog: false }), s = new T.Shape(); s.moveTo(0, .12); s.quadraticCurveTo(.5, .5, 1.1, .1); s.quadraticCurveTo(.8, .1, .7, -.14); s.quadraticCurveTo(.5, .02, .36, -.16); s.quadraticCurveTo(.2, 0, 0, -.12); const q = new T.ShapeGeometry(s); [-1, 1].forEach(k => { const w = new T.Mesh(q, m); w.scale.x = k; g.add(w); }); g.u = rnd(0, 60); g.scale.setScalar(.75); fly.push(g); scene.add(g); }

  // ----- Le feu de camp, devant tout le monde -----
  const fire = new T.Group(), fk = new Kit(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; fk.add(G.ico(.24), i % 2 ? '#8b8494' : '#6f6979', Math.cos(a) * .92, .1, Math.sin(a) * .92, { jit: .25, flat: 1 }); } for (let i = 0; i < 5; i++) fk.add(G.cyl(.11, .13, 1.4, 8), '#5d3820', 0, .28, 0, { rz: 1.05, ry: i / 5 * TAU }); fire.add(fk.mesh(M.lit));
  const flames = []; for (let i = 0; i < 9; i++) { const s = glow(['#ff6a1a', '#ffb02a', '#ffe27a'][i % 3], 1.1, 0, .6, 0, .8); s.u = i / 9; flames.push(s); fire.add(s); } fire.add(glow('#ff7a2a', 5, 0, .7, 0, .35)); const halo = fire.children[fire.children.length - 1]; scene.add(fire);
  const fireL = new T.PointLight('#ff9a4a', 60, 26, 1.5); scene.add(fireL);
  const hemi = new T.HemisphereLight('#fff', '#fff', 1); scene.add(hemi);
  const key = new T.DirectionalLight('#fff', 1); key.position.set(-9, 15, 9); key.castShadow = true; key.shadow.mapSize.setScalar(C.mobile ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 50 }); key.shadow.bias = -.0006; key.shadow.normalBias = .04; scene.add(key, key.target);
  const rim = new T.DirectionalLight('#bcd0ff', 1.5); rim.position.set(6, 9, -14); scene.add(rim);

  // ----- Les villageois : l'allure ne dépend que de la place autour du feu -----
  const COL = ['#c9414b', '#3f76c4', '#4f9a55', '#d9962e', '#8658b5', '#2f9c9c', '#d46a95', '#7d8b3a', '#c56a30'], SKN = ['#f2c19c', '#c98a5e', '#8a5a3c', '#ffd8b8', '#a8704a', '#e0a67c'], HAIR = ['#3a2113', '#d99a3c', '#1c1418', '#b04a22', '#6b4226', '#d9d4cc'];
  function villager(i) {
    const c = COL[(i * 4) % 9], c2 = COL[(i * 4 + 5) % 9], sk = SKN[(i * 5 + 1) % 6], hr = HAIR[(i * 7 + 2) % 6], dk = col(c).multiplyScalar(.6).getStyle(), robe = i % 3 === 1, q = new Kit(), h = new Kit(), ht = new Kit(), l = new Kit(), bl = new Kit(), nc = new Kit();
    // Corps
    if (robe) { q.add(G.lathe('robe', [[0, -.75], [.7, -.75], [.6, -.2], [.42, .3], [.47, .62], [.3, .98], [0, 1]], 22), c, 0, 0, 0); q.add(G.box(.52, .85, .06), '#f6ead2', 0, -.12, .55, { rx: -.2 }); q.add(G.tor(.45, .05), '#f6ead2', 0, .28, 0, { rx: Math.PI / 2 }); }
    else { q.add(G.lathe('tun', [[0, -.35], [.58, -.35], [.5, .1], [.5, .55], [.32, .97], [0, 1]], 22), c, 0, 0, 0, { s: [1, 1, .88] }); q.add(G.tor(.5, .055), '#4a2c18', 0, .1, 0, { rx: Math.PI / 2, s: [1.03, .92, 1] }); q.add(G.box(.2, .16, .06), '#ffd25a', 0, .1, .47); [-1, 1].forEach(s => { q.add(G.cyl(.18, .17, .55, 10), '#4d3b34', s * .24, -.45, 0); q.add(G.cap(.17, .16), '#33211a', s * .24, -.64, .1, { rx: Math.PI / 2 }); }); if (i % 2) q.add(G.lathe('gil', [[.6, -.3], [.53, .1], [.53, .55], [.36, .95]], 22), '#6b4326', 0, 0, -.06, { s: [1, 1, .88] }); }
    q.add(G.tor(.27, .09), i % 4 === 2 ? c2 : dk, 0, .98, 0, { rx: Math.PI / 2 }); if (i % 4 === 2) q.add(G.box(.18, .5, .07), c2, .16, .72, .4, { rx: -.16, rz: .1 });
    [-1, 1].forEach(s => { q.add(G.cap(.13, .5), robe ? c : c, s * .53, .5, .08, { rx: -.35, rz: s * .26 }); q.add(G.sph(.125), sk, s * .62, .16, .22); });
    // Tête : grands yeux, nez rond, joues roses
    h.add(G.sph(.45, 24), sk, 0, .12, 0, { s: [1, .98, .95] }); h.add(G.sph(.08), col(sk).multiplyScalar(.88).getStyle(), 0, .08, .45);
    [-1, 1].forEach(s => { h.add(G.sph(.1), sk, s * .45, .1, 0, { s: [.5, 1, .8] }); h.add(G.sph(.08), '#1c1014', s * .165, .19, .385, { s: [1, 1.25, .5] }); h.add(G.sph(.024, 6), '#ffffff', s * .165 + .025, .23, .425); h.add(G.box(.16, .035, .03), hr, s * .17, .35, .39, { rz: -s * .1 }); h.add(G.sph(.08), '#ff8f7a', s * .27, .02, .35, { s: [1, .7, .5] }); l.add(G.sph(.095), sk, s * .165, .19, .39, { s: [1, 1.2, .55] }); l.add(G.tor(.07, .014, Math.PI, 10), '#3a2018', s * .165, .19, .44, { rz: Math.PI }); });
    h.add(G.sph(.465, 20), hr, 0, .18, -.06, { s: [1, .95, .94] });
    if (robe) { if (i % 2) [-1, 1].forEach(s => { for (let k = 0; k < 4; k++) h.add(G.sph(.105 - k * .012), hr, s * .43, -.08 - k * .14, .06); h.add(G.sph(.06), c2, s * .43, -.62, .06); }); else h.add(G.sph(.24), hr, 0, .52, -.22); h.add(G.tor(.09, .02, Math.PI), '#a33a3a', 0, -.09, .41, { rz: Math.PI }); }
    else if (i % 4 === 0) h.add(G.sph(.28), hr, 0, -.16, .24, { s: [1.15, .95, .7] }); else if (i % 4 === 2) { [-1, 1].forEach(s => h.add(G.cap(.055, .15), hr, s * .1, -.05, .43, { rz: s * 1.15 })); } else h.add(G.tor(.1, .02, Math.PI), '#7a2a22', 0, -.09, .415, { rz: Math.PI });
    // Couvre-chef de jour
    const t = i % 6; if (t === 0) { ht.add(G.cyl(.74, .78, .05, 26), '#e6c56c', 0, .42, 0); ht.add(G.cyl(.3, .42, .34, 18), '#e6c56c', 0, .59, 0); ht.add(G.cyl(.42, .43, .09, 18), c, 0, .48, 0); } else if (t === 1) { ht.add(G.sph(.49, 20), '#fff6e6', 0, .23, -.08, { s: [1.02, .95, .92] }); ht.add(G.tor(.45, .07), '#fff6e6', 0, .24, .02, { rx: .15, s: [1, 1.05, 1] }); } else if (t === 2) { ht.add(G.sph(.48, 18), c2, 0, .34, -.02, { s: [1.05, .62, 1.05] }); ht.add(G.tor(.45, .06), col(c2).multiplyScalar(.7).getStyle(), 0, .33, 0, { rx: Math.PI / 2 }); ht.add(G.cone(.05, .5, 6), '#fff', .4, .62, -.05, { rz: -.45 }); } else if (t === 3) { ht.add(G.cone(.46, .85, 18), c2, 0, .75, -.06, { rx: -.14 }); ht.add(G.cyl(.62, .64, .06, 22), c2, 0, .38, 0); } else if (t === 4) { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; ht.add(G.ico(.1, 1), ['#ff7aa8', '#ffe14d', '#fff'][k % 3], Math.sin(a) * .43, .42, Math.cos(a) * .41); } } else { ht.add(G.sph(.5, 18), c2, 0, .22, -.09, { s: [1.03, 1.02, .95] }); ht.add(G.box(.3, .3, .14), c2, 0, -.32, .32, { rz: Math.PI / 4 }); }
    // Pour la nuit : la même couverture et le même bonnet pour tous
    bl.add(G.lathe('couv', [[0, -.36], [.98, -.36], [.82, 0], [.68, .5], [.52, .86], [.3, .98]], 24), '#5d74ad', 0, 0, 0); [.62, .2].forEach((y, k) => bl.add(G.tor(k ? .775 : .645, .035), '#c9d5f5', 0, y, 0, { rx: Math.PI / 2 }));
    nc.add(G.tor(.43, .09), '#f3f6ff', 0, .36, 0, { rx: Math.PI / 2 }); nc.add(G.cone(.42, .6, 16), '#8fa5dc', 0, .68, 0); nc.add(G.cone(.2, .5, 12), '#8fa5dc', .2, .98, 0, { rz: -1.35 }); nc.add(G.sph(.12), '#f3f6ff', .46, .98, 0);
    const hg = new T.Group(), lids = l.mesh(M.lit, false), hat = ht.mesh(M.lit), cap = nc.mesh(M.lit), cover = bl.mesh(M.lit); hg.add(h.mesh(M.lit), lids, hat, cap);
    const a = C.actor(q.mesh(M.lit), hg, 1.32, null); a.body.add(cover); a.scale.setScalar(.98); Object.assign(a, { lids, hat, cap, cover, down: 0 }); return a;
  }
  const CROWN = new Kit(); CROWN.add(G.cyl(.4, .37, .2, 20), '#ffcf3a', 0, 0, 0); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; CROWN.add(G.cone(.11, .3, 6), '#ffcf3a', Math.sin(a) * .36, .22, Math.cos(a) * .36); CROWN.add(G.sph(.055, 8), ['#ff3a5a', '#4ab8ff'][k % 2], Math.sin(a) * .4, .02, Math.cos(a) * .4); } const crown = new T.Group(); crown.add(CROWN.mesh(M.gold)); const crownG = glow('#ffd25a', 1.9, 0, .1, 0, .55); crown.add(crownG); crown.visible = false;
  function grave(i) { const g = new T.Group(), k = new Kit(); k.add(G.box(1.25, .2, .75), '#6d6877', 0, .1, 0, { jit: .1 }); k.add(G.box(.95, 1, .28), '#9b95a6', 0, .65, -.1, { jit: .06 }); k.add(G.cyl(.475, .475, .28, 24), '#9b95a6', 0, 1.15, -.1, { rx: Math.PI / 2 }); k.add(G.tor(.2, .055, 4.2, 20), '#5a5566', 0, 1, .05, { rz: 1.05 }); k.add(G.sph(.7, 14), '#5b7a42', 0, .02, .55, { s: [.85, .28, .8], jit: .2 }); [-1, 1].forEach(s => { k.add(G.cyl(.07, .07, .28, 8), '#fff3d6', s * .48, .33, .22); }); for (let j = 0; j < 5; j++) k.add(G.ico(.1), ['#fff', '#ff8fb0', '#ffe14d'][(i + j) % 3], (j - 2) * .19, .27, .55); g.add(k.mesh(M.lit)); [-1, 1].forEach(s => g.add(glow('#ffc05a', .8, s * .48, .58, .22, .85))); const w = glow('#bcd6ff', 1.5, 0, 1.7, 0, 0); g.add(w); g.wisp = w; return g; }

  // ----- Les places : même ordre de lecture que la liste de la vue 2D (de gauche à droite, rang par rang) -----
  let v = null, S = [], sig = '', folk = [], graves = [], rings = [], zz = [], ter = null, rows = 1, halfW = 5, lastPh = '', deadSeen = null, cheer = 0, kSwing = 0;
  const ringG = new T.RingGeometry(.78, 1, 44);
  function layout() {
    const n = v.pl.length, tall = C.info.W ? C.info.W / Math.max(1, C.info.H) < .95 : C.mobile, per = tall ? (n <= 6 ? 3 : n <= 12 ? 4 : 5) : n <= 7 ? 7 : Math.ceil(n / 2), nr = Math.ceil(n / per), gap = tall ? 2.05 : Math.max(2.15, Math.min(2.9, 20 / per)), step = tall ? (nr > 3 ? 2.3 : 2.1) : 2.35, key = n + '|' + per;
    if (key === sig) return; sig = key; rows = nr; S = []; S.tall = tall; S.step = step; let i = 0; halfW = 0;
    const cnt = Array.from({ length: nr }, (_, r) => Math.floor(n / nr) + (r < n % nr ? 1 : 0));
    cnt.forEach((c, r) => { const back = nr - 1 - r; for (let k = 0; k < c; k++, i++) { const x = (k - (c - 1) / 2) * gap + (nr > 1 ? (back % 2 ? -1 : 1) * gap * (tall ? .14 : .22) : 0), u = x / 9; S[i] = { x, y: back * step, z: -1.4 - back * 1.9 + (back ? 0 : u * u * 2.6), ry: Math.atan2(-x * .55, 8) }; halfW = Math.max(halfW, Math.abs(x) + .95); } });
    if (ter) { scene.remove(ter); ter.geometry.dispose(); } const k = new Kit();
    for (let q = nr - 1; q > 0; q--) { const y = q * step, w = halfW * 2 + 1.6, z = -1.4 - q * 1.9; k.add(G.box(1, 1, 1), '#8d7a62', 0, y / 2 - .04, z - .35, { s: [w, y, 2.7] }); k.add(G.box(1, 1, 1), '#6f9c4d', 0, y - .05, z - .35, { s: [w + .3, .14, 2.9], jit: .1 }); for (let j = 0; j < w / .9 - 1; j++) k.add(G.box(.8, .36, .14), j % 2 ? '#a8957a' : '#9a876c', (j + .9) * .9 - w / 2, y - .42 - (j * 7 % 5) * .36, z + 1, { jit: .15 }); }
    ter = k.mesh(M.lit); scene.add(ter);
    fire.position.set(0, 0, 2.1); fireL.position.set(0, 2.8, 4);
    folk.forEach((f, j) => { if (S[j]) place(j); });
  }
  function place(j) { const s = S[j]; folk[j].position.set(s.x, s.y + .75, s.z); folk[j].rotation.y = s.ry; graves[j].position.set(s.x, s.y, s.z); graves[j].rotation.y = s.ry * .7; rings[j].position.set(s.x, s.y + .09, s.z); }
  function cast(n) {
    if (folk.length === n) return; [...folk, ...graves, ...rings, ...zz].forEach(o => scene.remove(o)); folk = []; graves = []; rings = []; zz = [];
    for (let i = 0; i < n; i++) { const f = villager(i), g = grave(i), r = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })), z = C.emoji('💤', .7); r.rotation.x = -Math.PI / 2; r.visible = g.visible = false; folk.push(f); graves.push(g); rings.push(r); zz.push(z); scene.add(f, g, r, z); }
  }
  const evil = new Map(); // yeux rouges des Tueurs, créés seulement à la fin de la partie
  function sync(w, fresh) {
    v = w; const n = v.pl.length, over = v.ph === 'over', night = M3NIGHT(v.ph);
    if (folk.length !== n) { sig = ''; deadSeen = null; cast(n); fresh = true; } layout(); if (fresh) S.forEach((s, j) => place(j));
    want = MOODS[moodOf(v)]; if (fresh) snap = true;
    const wins = q => over && ({ village: !MWOLF(q.r), tueurs: MWOLF(q.r), amoureux: !!q.a, elu: q.r === 'elu', traitre: q.r === 'traitre', hypno: q.r === 'hypno' }[v.winner] || false);
    const off = new Set(); if (v.cands && ['elect', 'duel', 'vote'].includes(v.ph)) v.pl.forEach((q, i) => { if (q.a && !v.cands.includes(i)) off.add(i); });
    const dead = v.pl.map(q => !q.a && !q.gone), acting = i => (v.ph === 'trap' || v.ph === 'succ') && v.actor === i;
    crown.visible = false;
    v.pl.forEach((q, i) => {
      const f = folk[i], win = wins(q) && !q.gone, up = !q.gone && (q.a || acting(i) || (win && ['elu', 'traitre', 'hypno'].includes(v.winner)));
      f.visible = up; f.sleep = night && up; graves[i].visible = !q.gone && !up; zz[i].visible = night && up;
      f.mood = win && up ? 'win' : acting(i) ? 'angry' : '';
      f.look = 0;
      // Le visage et les accessoires ne changent qu'avec le moment de la partie, de la même façon pour tous
      f.hat.visible = !night && !(v.doyen === i); f.cap.visible = f.cover.visible = night;
      if (v.doyen === i && up) { f.head.add(crown); crown.position.set(0, night ? 1.12 : .56, 0); crown.scale.setScalar(night ? .55 : 1); crown.visible = true; }
      const bad = over && up && MWOLF(q.r); let e = evil.get(i); if (bad && !e) { e = new T.Group(); [-1, 1].forEach(s => { const m = new T.Mesh(G.sph(.085, 12), new T.MeshBasicMaterial({ color: '#ff1f30', toneMapped: false })); m.position.set(s * .165, .19, .4); m.scale.set(1, 1.2, .55); e.add(m, glow('#ff2030', .5, s * .165, .19, .52, .8)); }); evil.set(i, e); } if (e) { if (bad) f.head.add(e); else { e.removeFromParent(); evil.delete(i); } }
      if (deadSeen && dead[i] && !deadSeen[i] && !fresh && graves[i].visible) { const s = S[i], g = graves[i]; C.set(g, { p: [s.x, s.y - 1.7, s.z], r: [0, s.ry * .7, 0] }); C.to(g, { p: [s.x, s.y, s.z], r: [0, s.ry * .7, 0] }, 1100, 500, 0); C.wait(500, () => { C.puff(scene, s.x, s.y + .5, s.z, ['#dfe6ff', '#8f9ad0', '#fff'], 22, .9, 1.5); C.quake(.6); }); kSwing = 5; }
    });
    // Étiquettes de la 2D : « can » = je peux le choisir, « sel » = je l'ai choisi
    document.querySelectorAll('#m3tags [data-mp]').forEach(el => { const i = +el.dataset.mp, r = rings[i]; if (!r) return; const sel = el.classList.contains('sel'), can = el.classList.contains('can'), mine = i === v.me; r.visible = !!(folk[i].visible && (sel || can || mine || (v.cands && v.ph !== 'over' && v.cands.length < v.pl.filter(q => q.a).length && !off.has(i) && !night))); r.sel = sel; r.material.color.set(sel ? '#ffd23f' : can ? '#ffffff' : mine ? '#8fd0ff' : '#ffd23f'); r.op = sel ? 1 : can ? .6 : .85; });
    if (lastPh && lastPh !== v.ph && !fresh) { if (!night && M3NIGHT(lastPh)) kSwing = 4; if (over && v.winner !== 'personne') { const cs = want === MOODS.blood ? ['#ff2f3d', '#ff8a4a', '#8a1c2c'] : ['#ffd23f', '#ff7ab8', '#5dc8ff', '#8aff9a']; [0, 600, 1300, 2100].forEach((t, j) => C.wait(t, () => C.puff(scene, (j - 1.5) * 3, 4.5, 0, cs, 26, 1.7))); } }
    deadSeen = dead; lastPh = v.ph;
  }
  const L = (a, b, k) => a + (b - a) * k;
  function blend(dt) {
    const k = snap || reduce ? 1 : Math.min(1, dt * 1.5); snap = false; for (const q of ['top', 'low', 'fog', 'sky', 'ground', 'key', 'moon']) now[q].lerp(want[q], k); for (const q of ['hemi', 'power', 'fire', 'win', 'star', 'night']) now[q] = L(now[q], want[q], k);
    scene.fog.color.copy(now.fog); hemi.color.copy(now.sky); hemi.groundColor.copy(now.ground); hemi.intensity = now.hemi; key.color.copy(now.key); key.intensity = now.power; stars.material.opacity = now.star; stars.visible = now.star > .02; winM.color.setScalar(.3 + .8 * now.win); lampG.forEach(g => { g.material.opacity = .75 * now.win; });
    moonD.material.color.copy(now.moon); moonG.material.color.copy(now.moon).lerp(col('#a9c0ff'), .35); const q = 1 - now.night, my = S.tall ? 18 : 20; orb.position.set(S.tall ? -7 : -11, my - q * 44, -88); sun.position.set(S.tall ? -8 : -11, my - 3 - (1 - q) * 40, -90); orb.visible = now.night > .03; sun.visible = now.night < .97; cm.opacity = .12 + .7 * q; rim.intensity = 1 + now.night * .8;
  }
  return {
    scene, sync, dock: '.mcardwrap', tagTop: () => { const e = $('#mbanner'); return e.hidden ? 0 : e.offsetHeight + 8; }, top: m => { const e = $('#mbanner'); return e.hidden ? 26 : e.offsetHeight + (m ? 14 : 22); },
    cam: () => {
      const w = S.tall ? Math.max(3.1, halfW) : Math.max(6.6, halfW), top = (rows - 1) * S.step, zb = -1.4 - (rows - 1) * 1.9;
      return S.tall ? { fov: 38, look: [0, top * .5 + 1.6, -1], dir: [0, .26, 1], fit: [[-w, 0, -1.2], [w, 0, -1.2], [0, top + 4.2, zb], [0, 0, 2.4]] } : { fov: 40, look: [0, top * .5 + 2.3, -1], dir: [0, .17, 1], fit: [[-w, 0, -.6], [w, 0, -.6], [0, top + 4.5, zb], [0, 0, 2.5]] };
    },
    anchors: () => { const A = {}; v.pl.forEach((q, i) => { const s = S[i], up = folk[i].visible; A['s' + i] = [s.x, s.y + (up ? (M3NIGHT(v.ph) ? 2.72 : 3.05) : 1.75), s.z]; }); return A; },
    // Joueur le plus proche du doigt (coordonnées dans le décor), ou -1
    at: (x, y) => { let best = -1, d0 = 1e9; v.pl.forEach((q, i) => { if (q.gone) return; const s = S[i], [a, c] = C.project([s.x, s.y + 1.2, s.z]), [, h] = C.project([s.x, s.y + 2.9, s.z]), r = Math.abs(c - h) || 40, d = Math.hypot((x - a) * 1.5, y - c); if (d < r * 1.25 && d < d0) { d0 = d; best = i; } }); return best; },
    tick: (t, dt) => {
      const tall = C.info.W / Math.max(1, C.info.H) < .95; if (S.tall !== tall && C.info.W) { sig = ''; sync(v, true); }
      blend(dt);
      folk.forEach((f, i) => {
        if (!f.visible) return; C.moveActor(f, t, dt);
        const e = reduce ? 1 : Math.min(1, dt * 3); f.down += ((f.sleep ? 1 : 0) - f.down) * e; const s = S[i]; f.position.y = s.y + .75 - f.down * .42;
        f.head.rotation.x = f.down * .3; f.head.rotation.z = f.down * .16; if (f.sleep) { f.lids.visible = true; if (!reduce) f.body.scale.y = 1 + Math.sin(t * 1.5 + i * 1.7) * .022; }
        if (zz[i].visible) { const u = reduce ? .4 : (t * .32 + i * .37) % 1; zz[i].position.set(s.x + .62 + u * .25, s.y + 1.75 + u * .8, s.z + .5); zz[i].material.opacity = Math.sin(u * Math.PI) * .95; }
      });
      rings.forEach(r => { if (r.visible) { r.material.opacity = r.op * (r.sel || reduce ? 1 : .75 + Math.sin(t * 3.5) * .25); r.scale.setScalar(r.sel && !reduce ? 1.06 + Math.sin(t * 5) * .08 : 1); } });
      graves.forEach((g, i) => { if (g.visible) { g.wisp.material.opacity = now.night * (.4 + Math.sin(t * 1.3 + i) * .2); g.wisp.position.set(Math.sin(t * .7 + i) * .3, 1.75 + Math.sin(t * 1.1 + i * 2) * .18, .1); } });
      const F = reduce ? 1 : .88 + Math.sin(t * 11) * .07 + Math.sin(t * 17.3) * .05; fireL.intensity = now.fire * F; halo.material.opacity = (.16 + now.night * .26) * F;
      flames.forEach((s, i) => { const u = reduce ? s.u : (t * .85 + s.u) % 1, a = i * 2.4; s.position.set(Math.cos(a + t) * .26 * (1 - u), .3 + u * 1.35, Math.sin(a + t) * .26 * (1 - u)); s.scale.setScalar((1 - u) * 1.35 + .15); s.material.opacity = (1 - u) * .9; });
      kSwing = Math.max(0, kSwing - dt); bell.rotation.z = reduce ? 0 : Math.sin(t * 5) * .5 * Math.min(1, kSwing / 2);
      if (reduce) return;
      puffs.forEach(s => { const u = (t * .09 + s.u.o) % 1, [x, y, z] = s.u.p; s.position.set(x + u * 1.6, y + u * 4.4, z); s.scale.setScalar(.9 + u * 2.8); s.material.opacity = Math.sin(Math.min(1, u * 1.4) * Math.PI) * .3; });
      eyes.forEach(m => { const u = (t * .11 + m.u) % 1; m.visible = now.night > .6 && u < .42; m.scale.y = (t * .9 + m.u * 3) % 1 < .06 ? .1 : 1; });
      fly.forEach((g, i) => { const u = ((t * (1.4 + i * .12) + g.u * 2) % 74) - 37; g.position.set(i % 2 ? u : -u, (S.tall ? 17 : 12) + i * 1.1 + Math.sin(t * 1.1 + i) * 1.2, -46 - i); g.children.forEach((w, k) => { w.rotation.y = (k ? 1 : -1) * Math.sin(t * (now.night > .5 ? 13 : 7) + i) * .85; }); });
      clouds.forEach((c, i) => { c.position.x += dt * (.25 + i * .04); if (c.position.x > 72) c.position.x = -72; });
    },
  };
};
// L'écran : le décor passe derrière la carte et les boutons de la vue 2D, qui restent les mêmes
(() => {
  const box = () => document.querySelector('#moonview .mleft');
  let html = '';
  function tags() {
    let el = $('#m3tags'); if (!el) { el = document.createElement('div'); el.id = 'm3tags'; box().appendChild(el); html = ''; }
    const s = [...document.querySelectorAll('#mplayers .mp')].map(m => {
      const i = m.dataset.mp, g = q => { const e = m.querySelector(q); return e ? e.outerHTML : ''; }, name = m.querySelector('.mn').innerHTML, t = [...m.querySelectorAll('.tags .tg')].filter(x => !(+i === me && V.ph !== 'over' && V.pl[me].a && !mShow && V.my && MROLES[V.my.role] && x.textContent === MROLES[V.my.role].n)).map(x => x.outerHTML).join(''), av = m.querySelector('.av').textContent, emo = /[^\p{L}\p{N}?]/u.test(av);
      return `<button type="button" class="c3tag m3tag ${m.className.replace(/\bmp\b/, '')}" data-mp="${i}" data-c3="s${i}" ${m.classList.contains('can') ? '' : 'tabindex="-1"'}>${g('.mdone')}${g('.mvotes')}<b>${m.classList.contains('dead') ? '🕯️ ' : emo ? esc(av) + ' ' : ''}${name.replace(/^Robot /, '<i>Robot </i>')}</b>${t ? `<span class="tags">${t}</span>` : ''}</button>`;
    }).join('');
    if (s !== html) { const f = document.activeElement, k = f && el.contains(f) ? f.dataset.mp : null; el.innerHTML = html = s; if (k != null) { const q = el.querySelector(`[data-mp="${k}"]`); if (q) q.focus({ preventScroll: true }); } }
  }
  const on = yes => { $('#moonview').classList.toggle('m3', yes); $('#moonview').classList.toggle('m3many', yes && !!V && V.pl.length > 12); if (!yes) { const el = $('#m3tags'); if (el) el.remove(); html = ''; } };
  V3D.reg('moon', {
    sync: v => { if (!J3.on('moon')) return on(false); on(true); tags(); J3.show('moon', box(), v); },
    stop: () => { on(false); if (J3.id === 'moon') J3.hide(); },
  });
  // Toucher un villageois revient à toucher son étiquette
  let down = null;
  box().addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  box().addEventListener('click', e => {
    if (J3.id !== 'moon' || !e.target.classList.contains('c3d') || (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9)) return;
    const r = e.target.getBoundingClientRect(), i = J3.pick(e.clientX - r.left, e.clientY - r.top), b = i >= 0 && document.querySelector(`#m3tags [data-mp="${i}"]`); if (b) b.click();
  });
})();
