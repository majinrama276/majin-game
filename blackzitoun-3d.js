// ---------- Black Zitoun en 3D : une terrasse au bord de la mer, la nuit, et des Zitoun autour de la table ----------
C3.defs.blackzitoun = C => {
  const { T, G, M, Kit, glow } = C, scene = new T.Scene(), TAU = Math.PI * 2, CZ0 = -1.7;
  scene.background = C.tex(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); [[0, '#0a1036'], [.45, '#27306e'], [.7, '#6b4a8c'], [.85, '#d9788a'], [1, '#ffb27a']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  scene.fog = new T.Fog('#2b2f66', 26, 70);
  const OLV = { 1: '#d8dba0', 5: '#9db33c', 10: '#33273a', 25: '#8a3f6b', 50: '#dba032', 100: '#2b86a3' }, SKIN = ['#9ab536', '#c9d873', '#8a3f6b', '#dba032', '#3f93ad', '#6f8a2a', '#c4694f'];
  const bk = C.back('zit', (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f6f8b'; x.fillRect(10, 10, w - 20, h - 20); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const a = 10 + i * 30 + 15, b = 10 + j * 29.3 + 14; x.save(); x.translate(a, b); x.rotate(Math.PI / 4); x.fillStyle = (i + j) % 2 ? '#d9a441' : '#e8dfc8'; x.fillRect(-7, -7, 14, 14); x.restore(); } x.fillStyle = '#143f50'; x.beginPath(); x.ellipse(w / 2, h / 2, 62, 74, 0, 0, 7); x.fill(); x.strokeStyle = '#e8dfc8'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#17111c'; x.beginPath(); x.ellipse(w / 2, h / 2, 34, 45, .3, 0, 7); x.fill(); x.fillStyle = '#c8402f'; x.beginPath(); x.ellipse(w / 2 + 12, h / 2 - 34, 9, 7, .3, 0, 7); x.fill(); x.fillStyle = '#ffffff66'; x.beginPath(); x.ellipse(w / 2 - 12, h / 2 - 14, 8, 15, .4, 0, 7); x.fill(); });
  const face = c => c ? C.playing(c.slice(0, -1), c.slice(-1)) : null;

  // ----- La terrasse -----
  const zel = C.tex(256, 256, (x, w) => { x.fillStyle = '#d8c39a'; x.fillRect(0, 0, w, w); const s = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r * .62 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); }; s(128, 128, 104, '#1f6f8b'); s(128, 128, 62, '#e8dfc8'); s(128, 128, 36, '#d9a441'); [[0, 0], [w, 0], [0, w], [w, w]].forEach(p => { s(...p, 62, '#6d7d24'); s(...p, 30, '#e8dfc8'); }); });
  zel.wrapS = zel.wrapT = T.RepeatWrapping; zel.repeat.set(26, 16); const floor = new T.Mesh(new T.PlaneGeometry(34, 21), new T.MeshStandardMaterial({ map: zel, roughness: .55, color: '#6d6590' })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.2, 1.5); floor.receiveShadow = true; scene.add(floor);
  const b = new Kit(), g = new Kit();
  // Muret, arches blanches et mer au loin
  b.add(G.box(34, .9, .5), '#f3ead8', 0, -1.75, -9, { jit: .04 }); b.add(G.box(34.4, .14, .7), '#1f6f8b', 0, -1.25, -9);
  const arch = (x, z, s) => b.at(x, -2.2, z, 0, s, q => { [-1.5, 1.5].forEach(k => { q.add(G.box(.62, 3.6, .62), '#fff6e6', k, 1.8, 0); q.add(G.box(.86, .22, .86), '#1f6f8b', k, 3.6, 0); }); q.add(G.tor(1.5, .32, Math.PI, 26), '#fff6e6', 0, 3.7, 0); q.add(G.box(3.8, .3, .7), '#fff6e6', 0, 5.4, 0); q.add(G.box(4.1, .16, .9), '#1f6f8b', 0, 5.62, 0); });
  arch(-7.6, -8.4, 1.05); arch(7.6, -8.4, 1.05);
  const sea = new T.Mesh(new T.PlaneGeometry(120, 50, 1, 1), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float t;float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float y=(p.y+25.)/50.;vec3 c=mix(vec3(.05,.10,.30),vec3(.55,.33,.50),smoothstep(.3,1.,y));float w=n(vec2(p.x*.8,p.y*3.+t*.8));float m=smoothstep(3.6+y*2.,0.,abs(p.x-3.-w*1.4));c+=vec3(1.,.86,.62)*m*smoothstep(.5,.75,w)*.9;c+=smoothstep(.8,.95,n(vec2(p.x*1.6+t*.3,p.y*5.)))*.10;gl_FragColor=vec4(c,1.);}` })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -3.6, -35); scene.add(sea);
  const moon = new T.Mesh(new T.CircleGeometry(2.3, 40), new T.MeshBasicMaterial({ color: '#fff3cf', fog: false, toneMapped: false })); moon.position.set(5, 7.2, -52); scene.add(moon); const mg = glow('#ffe2a8', 17, 5, 7.2, -51.5, .55); mg.material.fog = false; scene.add(mg);
  // Village blanc sur la colline
  const vb = new Kit(); vb.add(G.sph(9, 20), '#2c2a55', -24, -6, -44, { s: [1.7, .8, .6] }); vb.add(G.sph(8, 20), '#2c2a55', 27, -6.6, -46, { s: [1.6, .8, .6] });
  for (let i = 0; i < 15; i++) { const s = i < 9 ? -1 : 1, x = s < 0 ? -31 + i * 1.8 : 20 + (i - 9) * 2.3, y = -1.5 + ((i * 7) % 5) * .7, w = 1.3 + (i % 3) * .4; vb.add(G.box(w, 1.5, 1), '#cfc2e6', x, y, -38.5); if (i % 3 === 0) vb.add(G.sph(w * .42), '#3f7fd0', x, y + .8, -38.5); g.add(G.box(.26, .4, .05), '#ffd67a', x - .25, y, -37.95); }
  // Oliviers en pot, lanternes et guirlande
  const olivier = (x, z, s) => b.at(x, -2.2, z, 0, s, q => { q.add(G.cyl(.62, .42, .95, 14), '#b9623a', 0, .48, 0); q.add(G.tor(.62, .07), '#d47d4d', 0, .95, 0, { rx: Math.PI / 2 }); q.add(G.cyl(.1, .17, 1.5, 8), '#6b5138', .05, 1.6, 0, { rz: -.08 }); [[0, 2.8, 0, .85], [.55, 2.5, .2, .6], [-.55, 2.6, -.1, .62], [.1, 3.3, -.1, .55]].forEach(([a, c, d, r]) => q.add(G.ico(r, 2), '#7f9455', a, c, d, { jit: .35, flat: 1 })); for (let i = 0; i < 12; i++) { const a = i * 2.4; q.add(G.sph(.075, 8), i % 3 ? '#2b2030' : '#b8cc3a', Math.cos(a) * .85, 2.35 + (i % 4) * .28, Math.sin(a) * .6 + .25); } });
  olivier(-5.4, -7.2, 1); olivier(5.4, -7.2, 1); olivier(-8.4, -3, 1.15); olivier(8.4, -3, 1.15);
  [[-3.4, -8.9], [3.4, -8.9], [-1.1, -8.9], [1.1, -8.9]].forEach(([x, z], i) => { b.add(G.cyl(.18, .22, .1, 8), '#6b4a22', x, -1.13, z); g.add(G.cyl(.13, .13, .36, 8), ['#ffc45a', '#ff8f5a', '#7fe0ff', '#ffc45a'][i], x, -.9, z); b.add(G.cone(.22, .24, 8), '#6b4a22', x, -.6, z); scene.add(glow(['#ffb84a', '#ff7a3a', '#5dc8ff', '#ffb84a'][i], 1.9, x, -.85, z + .2, .6)); });
  const bulbs = []; for (let i = 0; i < 19; i++) { const u = i / 18, x = -7.6 + 15.2 * u, y = 3.7 - Math.sin(u * Math.PI) * 1.5, s = glow('#ffd58a', .8, x, y, -8.2, .9); bulbs.push(s); scene.add(s); }
  const st = []; for (let i = 0; i < 170; i++) st.push((Math.random() - .5) * 110, 5 + Math.random() * 30, -58); const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(st, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ color: '#fff', size: .16, fog: false, transparent: true, opacity: .8 })));
  scene.add(b.mesh(M.lit), vb.mesh(M.lit, false), g.mesh(M.glow, false));
  scene.add(new T.HemisphereLight('#cfd6ff', '#7a5a3a', 1.5));
  const lamp = new T.SpotLight('#ffdfae', 230, 28, .72, .75, 1.7); lamp.position.set(-1.6, 10, 3.6); lamp.target.position.set(0, 0, 0); lamp.castShadow = true; lamp.shadow.mapSize.setScalar(C.mobile ? 1024 : 2048); lamp.shadow.bias = -.0006; lamp.shadow.radius = 5; scene.add(lamp, lamp.target);
  const mo = new T.DirectionalLight('#8fa8ff', .9); mo.position.set(6, 8, -12); scene.add(mo); const fr = new T.DirectionalLight('#ffd2a8', .9); fr.position.set(2, 4, 12); scene.add(fr);

  // ----- La table en demi-lune -----
  const felt = C.tex(1024, 1024, (x, w, h) => { const q = x.createRadialGradient(512, 300, 60, 512, 420, 760); q.addColorStop(0, '#6b7d33'); q.addColorStop(1, '#3b4a1a'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#f0c96a'; x.globalAlpha = .75; x.font = '400 40px "Alfa Slab One",Georgia,serif'; x.fillText('BLACK ZITOUN PAIE 3 POUR 2', 512, 452); x.font = '400 25px "Alfa Slab One",Georgia,serif'; x.fillText('La banque tire jusqu’à 17', 512, 492); x.strokeStyle = '#f0c96a'; x.lineWidth = 4; x.beginPath(); x.ellipse(512, 60, 330, 470, 0, .35, Math.PI - .35); x.stroke(); });
  const tables = {};
  function table(rx, rz) {
    const s = new T.Shape(), N = 48; s.moveTo(-rx, .55); for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI; s.lineTo(Math.cos(a) * rx, Math.sin(a) * rz); } s.lineTo(rx, .55); s.closePath();
    const q = new T.ShapeGeometry(s, 30), p = q.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / (2 * rx) + .5, 1 - (.55 - p.getY(i)) / (rz + .55)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.rotateX(-Math.PI / 2);
    const o = new T.Group(), top = new T.Mesh(q, new T.MeshStandardMaterial({ map: felt, roughness: .9 })); top.receiveShadow = true; o.add(top);
    const pts = [new T.Vector3(-rx, 0, -.55)]; for (let i = 0; i <= N; i++) { const a = Math.PI - i / N * Math.PI; pts.push(new T.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz)); } pts.push(new T.Vector3(rx, 0, -.55)); const path = new T.CatmullRomCurve3(pts), k = new Kit();
    k.add(new T.TubeGeometry(path, 90, .2, 10), '#8a5c2e'); k.add(new T.TubeGeometry(path, 90, .05, 6), '#f0c96a', 0, .19, 0); k.add(G.box(rx * 2 + .3, .34, .34), '#8a5c2e', 0, -.02, -.62); k.add(G.box(rx * 2 + .2, .06, .1), '#f0c96a', 0, .17, -.62);
    const e = new T.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false }); k.add(e, '#5e3a1a', 0, -.45, 0, { rx: -Math.PI / 2 }); k.add(G.cyl(.7, 1.1, 1.8, 14), '#4b2f14', 0, -1.3, rz * .3); o.add(k.mesh(M.lit)); o.position.z = CZ0; return o;
  }

  // ----- Les Zitoun joueurs et la banque -----
  function olive(col, bank, k) {
    const q = new Kit(), l = new Kit(), dk = new T.Color(col).multiplyScalar(.72).getStyle(), bd = new Kit();
    q.add(G.sph(.72, 26), col, 0, .12, 0, { s: [1, 1.16, .96] }); q.add(G.sph(.16), '#d23c2c', 0, .93, 0, { s: [1, .5, 1] }); q.add(G.tor(.15, .035), dk, 0, .94, 0, { rx: Math.PI / 2 });
    q.add(G.sph(.18), '#ffffff', -.34, .56, .34, { s: [.55, 1, .3], rz: -.5, rx: -.5 });
    [-1, 1].forEach(s => { q.add(G.sph(.17), '#ffffff', s * .23, .24, .58, { s: [1, 1.12, .6] }); q.add(G.sph(.085), '#1a0d14', s * .2, .24, .67); q.add(G.sph(.028, 6), '#ffffff', s * .2 + .035, .28, .75); l.add(G.sph(.185), dk, s * .23, .24, .58, { s: [1, 1.1, .62] }); if (!bank) q.add(G.sph(.09), '#ff8f7a', s * .43, .02, .52, { s: [1, .7, .5] }); });
    if (bank) { [-1, 1].forEach(s => { q.add(G.sph(.17), '#0c070e', s * .16, -.04, .68, { s: [1.3, .6, .55], rz: s * .35 }); q.add(G.cone(.07, .24, 8), '#0c070e', s * .39, .03, .62, { rz: -s * 1.1 }); }); q.add(G.cyl(.735, .74, .1, 28), '#1d7a4a', 0, .52, 0, { s: [.93, 1, .9] }); q.add(G.cyl(.62, .62, .035, 26), '#35c878', 0, .5, .42, { s: [1, 1, .75], rx: .18 }); }
    else { q.add(G.tor(.13, .03, Math.PI), '#4a1420', 0, .02, .69, { rz: Math.PI }); [[-.5, .16], [.35, .13]].forEach(([r, x]) => q.add(G.sph(.27), '#6f8f35', x * (r < 0 ? -1.6 : 1.8), 1.08, 0, { s: [1, .22, .42], rz: r })); q.add(G.cyl(.03, .04, .24, 6), '#6b5138', 0, 1.06, 0);
      if (k % 4 === 1) { [-1, 1].forEach(s => q.add(G.cyl(.2, .2, .05, 18), '#14121c', s * .23, .25, .7, { rx: Math.PI / 2 })); q.add(G.box(.2, .04, .04), '#ffcf4a', 0, .29, .73); } if (k % 4 === 2) q.add(G.tor(.7, .06), '#ff5a5a', 0, .48, 0, { rx: Math.PI / 2, s: [.93, .9, 1] }); if (k % 4 === 3) { [-1, 1].forEach(s => q.add(G.cone(.13, .24, 10), '#ff7ac0', s * .13, -.36, .62, { rz: s * 1.57, s: [1, 1, .5] })); } }
    bd.add(G.cyl(.3, .4, .5, 16), bank ? '#ffffff' : dk, 0, -.12, 0); [-1, 1].forEach(s => { bd.add(G.cap(.1, .5), dk, s * .72, .38, .3, { rx: -.95, rz: -s * .2 }); bd.add(G.sph(.15), '#fff6e8', s * .66, .3, .68); }); if (bank) [-1, 1].forEach(s => bd.add(G.cone(.17, .3, 10), '#d23c2c', s * .15, .02, .62, { rz: s * 1.57, s: [1, 1, .6] }));
    const h = new T.Group(); h.add(q.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .32 }))); const lids = l.mesh(M.lit, false); lids.visible = false; h.add(lids);
    const a = C.actor(bd.mesh(M.lit), h, .75, bk); a.lids = lids; const halo = new T.Mesh(new T.RingGeometry(.82, 1.03, 40), new T.MeshBasicMaterial({ color: '#ffd86a', transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = .5; halo.visible = false; a.add(halo); a.halo = halo; return a;
  }
  const bank = olive('#2a1f30', true, 0); bank.position.set(0, -.2, CZ0 - 1.35); bank.scale.setScalar(1.12); scene.add(bank);
  const shoe = new Kit(); shoe.add(G.box(.95, .5, 1.3), '#3a1a10', 0, .25, 0, { rx: .12 }); shoe.add(G.box(.8, .1, .5), '#fffaf0', 0, .16, .62, { rx: .5 }); shoe.add(G.box(1, .06, 1.35), '#f0c96a', 0, .52, -.04, { rx: .12 }); const sabot = shoe.mesh(M.lit); scene.add(sabot);

  // ----- Les Zitoun mises et les bols -----
  const zk = new Kit(); zk.add(G.sph(.15, 14), '#ffffff', 0, 0, 0, { s: [1.18, .92, .95] }); const zGeo = zk.geo(), zM = new T.MeshStandardMaterial({ roughness: .25 }), NZ = 260, zits = new T.InstancedMesh(zGeo, zM, NZ), pim = new T.InstancedMesh(G.sph(.045, 8), new T.MeshStandardMaterial({ color: '#d23c2c', roughness: .4 }), NZ); [zits, pim].forEach(m => { m.frustumCulled = false; m.count = 0; scene.add(m); }); zits.castShadow = true;
  const bowlG = G.lathe('bol', [[0, .02], [.3, .02], [.52, .3], [.48, .3], [.27, .07], [0, .07]], 24), bowls = new T.InstancedMesh(bowlG, new T.MeshStandardMaterial({ color: '#3f93ad', roughness: .35 }), 8); bowls.frustumCulled = false; bowls.castShadow = bowls.receiveShadow = true; scene.add(bowls);
  const pile = n => { const o = []; let r = n; for (const x of BZ.VALS) while (r >= x && o.length < 6) { o.push(x); r -= x; } return o; };

  const deck = new C.Deck(scene, bk); let v = null, S = {}, who = {}, sig = '', rx = 4.4, rz = 4.3, tall = false, tkey = '', lastBet = [], paid = 0, over = '', round = -1;
  const SHOE = () => ({ p: [tall ? 1.4 : 2.25, .35, CZ0 + .4], r: [Math.PI / 2, 0, .4], s: .9 });
  function layout() {
    tall = C.info.W ? C.info.W / Math.max(1, C.info.H) < .85 : C.mobile; rx = tall ? 2.65 : 6.3; rz = tall ? 6.3 : 4.3; const k = tall ? 'm' : 'pc';
    if (tkey !== k) { if (tables[tkey]) scene.remove(tables[tkey]); tkey = k; scene.add(tables[k] || (tables[k] = table(rx, rz))); sabot.position.set(tall ? 1.45 : 2.35, 0, CZ0 - .02); sabot.rotation.y = -.35; sabot.scale.setScalar(tall ? .5 : .68); }
    const n = v.pl.length, L = Array.from({ length: n }, (_, k) => ((me >= 0 ? me : n - 1) + 1 + k) % n).filter(i => i !== me), nl = Math.ceil(L.length / 2), out = {}, off = m => m === 1 ? [tall ? 62 : 52] : m === 2 ? (tall ? [50, 80] : [42, 72]) : tall ? [46, 67, 87] : [38, 61, 84];
    L.forEach((i, k) => { const left = k < nl, m = left ? nl : L.length - nl, o = off(m)[left ? k : m - 1 - (k - nl)], a = (90 + (left ? 1 : -1) * o) * Math.PI / 180; out[i] = { a, x: Math.cos(a) * (rx + .8), z: CZ0 + Math.sin(a) * (rz + .7), cx: Math.cos(a) * rx * (tall ? .54 : .66), cz: CZ0 + Math.sin(a) * rz * (tall ? .8 : .72) + (tall ? .1 : 0), bx: Math.cos(a) * rx * .88, bz: CZ0 + Math.sin(a) * rz * .88 + .25, s: tall ? .64 : .86 }; });
    if (me >= 0) out[me] = { me: 1, a: Math.PI / 2, x: 0, z: CZ0 + rz + 1, cx: 0, cz: CZ0 + rz * (tall ? .74 : .7), bx: tall ? -1.1 : -2.2, bz: CZ0 + rz * (tall ? .56 : .8), s: tall ? 1.2 : 1.36 }; S = out;
  }
  // Place d'une carte : main k sur n, carte j sur m
  function spot(i, k, n, j, m) { const s = S[i], c = n > 1 ? s.s * (s.me ? .78 : .74) : s.s, st = Math.min(.44, 1.5 / Math.max(1, m)) * c, gap = n > 1 ? (k - (n - 1) / 2) * c * (s.me ? 1.62 : 1.35) : 0; return C.up(s.cx + gap + (j - (m - 1) / 2) * st, .035 + j * .03 + k * .001, s.cz + j * .012, -(j - (m - 1) / 2) * .035, c); }
  function sync(w, fresh) {
    v = w; layout(); const end = v.ph === 'over', best = end && v.rank ? v.rank[0].i : -1, now = v.round + ':' + v.ph; if (round !== v.round) round = v.round;
    const s2 = v.pl.map(q => q.n).join('|'); if (sig !== s2) { sig = s2; for (const i in who) scene.remove(who[i]); who = {}; v.pl.forEach((q, i) => { who[i] = olive(SKIN[i % SKIN.length], false, i); scene.add(who[i]); }); }
    const act = v.ph === 'play' ? v.turn : -1;
    v.pl.forEach((q, i) => {
      const r = who[i], s = S[i], star = i === best; r.visible = !s.me || star; if (star) { r.position.set(0, .1, .3); r.rotation.y = 0; r.scale.setScalar(1.3); } else { r.position.set(s.x, -.2, s.z); r.rotation.y = Math.atan2(-s.x * .8, (tall ? 4 : 2.2) - s.z); r.scale.setScalar(tall ? .86 : .92); }
      const h = v.hands[i] || [], d = v.delta && v.delta[i]; r.mood = star ? 'win' : end ? '' : act === i ? 'on' : v.ph === 'pay' && h.length ? (d > 0 ? 'win' : d < 0 ? 'fear' : '') : !v.stack[i] && !v.bet[i] && !h.length ? 'ko' : ''; r.halo.visible = !star && act === i; r.look = 0;
    });
    bank.mood = v.ph === 'bank' ? 'on' : v.ph === 'pay' && v.bank.t > 21 ? 'fear' : ''; const a = S[act]; bank.look = a ? Math.max(-.8, Math.min(.8, Math.atan2(a.x, a.z - bank.position.z))) : 0; bank.halo.visible = v.ph === 'bank';
    // Cartes
    const inn = v.pl.map((p, i) => i).filter(i => v.hands[i].length), n = inn.length + 1, still = fresh || BZ.mute; deck.begin();
    if (!end) { inn.forEach((i, o) => v.hands[i].forEach((h, k, L) => h.c.forEach((c, j) => deck.put(`${v.round}.${i}.${k}.${j}`, face(c), spot(i, k, L.length, j, h.c.length), { from: k && j === 0 ? spot(i, k - 1, L.length, 1, 2) : SHOE(), still, delay: v.ph === 'deal' ? (j * n + o) * 170 : 0, arc: .8 }))));
      const m = v.bank.c.length, bs = tall ? .92 : 1.12; v.bank.c.forEach((c, j) => { const x = (j - (m - 1) / 2) * bs * Math.min(1.08, (tall ? (n > 4 ? 1.9 : 2.6) : 4.6) / m / bs), q = c ? C.up(x, .04 + j * .012, CZ0 + .85, 0, bs) : C.down(x, .04 + j * .012, CZ0 + .85, 0, bs); deck.put(`${v.round}.b.${j}`, face(c), q, { from: SHOE(), still, delay: v.ph === 'deal' ? (j * n + n - 1) * 170 : 0, arc: .9 }); }); }
    deck.end({ p: [tall ? -1.9 : -3.4, .2, CZ0 + .3], r: [Math.PI / 2, 0, 1], s: .6 });
    olives(end);
    // Gains et pertes : les Zitoun roulent sur la table
    const from = i => [S[i].bx, .3, S[i].bz], BK = [0, .4, CZ0 + .1];
    if (!fresh && v.ph === 'bet') v.bet.forEach((x, i) => { if (x && !lastBet[i]) throwZ([S[i].x * .9, .9, S[i].me ? S[i].z - .6 : S[i].z * .95], from(i), x); });
    if (!fresh && v.ph === 'pay' && paid !== v.round) { v.delta.forEach((d, i) => { if (d > 0) throwZ(BK, from(i), d, 500); else if (d < 0) throwZ(from(i), BK, -d, 300); if (v.hands[i].some(h => h.res === 'bj')) C.wait(300, () => C.puff(scene, S[i].cx, .6, S[i].cz, ['#ffd86a', '#d9f07a', '#fff'], 26, 1.2)); }); }
    if (v.ph === 'pay') paid = v.round; lastBet = v.bet.slice();
    if (end && best >= 0 && over !== 'x') { over = 'x'; [0, 600, 1300, 2100].forEach(t => C.wait(t, () => C.puff(scene, 0, 2.6, .4, ['#d9f07a', '#ffd23f', '#5dc8ff', '#ff7ac0'], 20, 1.4))); } if (!end) over = '';
  }
  function throwZ(a, b, n, delay = 0) { if (reduce) return; pile(n).concat(n >= 10 ? [10, 5] : []).slice(0, 7).forEach((x, k) => C.wait(delay + k * 80, () => { const m = new T.Mesh(zGeo, new T.MeshStandardMaterial({ color: OLV[x], roughness: .25 })); m.castShadow = true; scene.add(m); C.set(m, { p: a, r: [0, k, 0], s: 1.2 }); C.to(m, { p: [b[0] + (k % 3 - 1) * .14, b[1], b[2] + (k % 2) * .12], r: [3, k * 2, 2], s: 1.1 }, 650, 0, 1.3, () => scene.remove(m)); })); }
  function olives(end) {
    const o = new T.Object3D(), c = new T.Color(); let n = 0, q = 0; const add = (x, y, z, col, r, s = 1.15) => { if (n >= NZ) return; o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); zits.setMatrixAt(n, o.matrix); zits.setColorAt(n, c.set(col)); o.translateX(.17 * s); o.updateMatrix(); pim.setMatrixAt(n, o.matrix); n++; };
    if (!end) v.pl.forEach((p, i) => { const s = S[i], big = s.me ? (tall ? .9 : 1.25) : tall ? .74 : .95, tx = s.me ? 0 : (s.x < 0 ? .1 : -.1);
      // Mise posée devant les cartes
      const bets = v.hands[i].length ? v.hands[i].map(h => h.bet) : [v.bet[i] || 0]; bets.forEach((x, k) => pile(x).forEach((z, j) => add(s.bx + (j % 3 - 1) * .3 * big + k * .55, .14 * big + (j > 2 ? .22 * big : 0), s.bz + (j > 2 ? .08 : 0) + k * .3, OLV[z], j * 1.3 + i, 1.15 * big)));
      // Bol : plus il est plein, plus le joueur est riche
      if (!v.stack[i]) return; const bx = s.me ? (tall ? 1.35 : 2.5) : s.bx + tx, bz = s.me ? CZ0 + rz * (tall ? .74 : .72) : s.bz - (tall ? .75 : .85), w = Math.min(16, Math.max(1, Math.round(v.stack[i] / v.cfg.start * 8))); o.position.set(bx, .02, bz); o.rotation.set(0, 0, 0); o.scale.setScalar(big); o.updateMatrix(); bowls.setMatrixAt(q++, o.matrix);
      for (let j = 0; j < w; j++) { const L = j < 6 ? 0 : j < 12 ? 1 : 2, a = j * 1.05 + L, r = [.27, .2, .08][L]; add(bx + Math.cos(a) * r * big, (.24 + L * .16) * big, bz + Math.sin(a) * r * big, SKIN[i % SKIN.length], a, .85 * big); } });
    zits.count = pim.count = n; bowls.count = q; [zits, pim, bowls].forEach(m => { m.instanceMatrix.needsUpdate = true; }); if (zits.instanceColor) zits.instanceColor.needsUpdate = true;
  }
  return {
    scene, sync, dock: '.bzdock,.c3panel', top: m => m ? 44 : 40,
    cam: () => {
      if (v.ph === 'over') return { fov: 30, look: [0, 1.4, .3], dir: [0, .2, 1], fit: [[-1.7, 0, .4], [1.7, 0, .4], [0, 3.1, .4], [0, -.1, .8]] };
      const f = [[-1, 0, CZ0 + rz + .1], [1, 0, CZ0 + rz + .1], [0, 1.95, CZ0 - 1.3]]; if (!tall) f.push([-4, 0, 1.6], [4, 0, 1.6]); else f.push([-2.5, 0, 2.2], [2.5, 0, 2.2]);
      for (const i in S) if (!S[i].me) f.push([S[i].x + Math.sign(S[i].x) * (tall ? .3 : .75), 1.2, S[i].z]); return { fov: 32, look: [0, .1, CZ0 + rz * .42], dir: [0, tall ? 1.3 : .86, 1], fit: f };
    },
    anchors: () => { const A = { bank: [0, 1.95, CZ0 - 1.35] }; if (v.ph === 'over') return {}; v.pl.forEach((q, i) => { const s = S[i]; if (!s.me) A['s' + i] = [s.x, 1.72, s.z]; else A['s' + i] = [0, 0, s.cz + s.s * .78 + .1]; v.hands[i].forEach((h, k, L) => { const p = spot(i, k, L.length, 0, 1); A['h' + i + '.' + k] = s.me && L.length < 2 ? (tall ? [s.cx, .05, s.cz + .55] : [s.cx - p.s * .8 - Math.max(0, h.c.length - 2) * p.s * .22, .05, s.cz]) : [p.p[0], .05, s.cz + p.s * (s.me ? -.74 : .74)]; }); }); return A; },
    tick: (t, dt) => {
      const w = C.info.W / Math.max(1, C.info.H) < .85; if (tall !== w && C.info.W) sync(v, true);
      for (const i in who) { const r = who[i]; if (!r.visible) continue; C.moveActor(r, t, dt); if (r.halo.visible) r.halo.scale.setScalar(1 + Math.sin(t * 5) * .09); } C.moveActor(bank, t, dt);
      if (reduce) return; sea.material.uniforms.t.value = t; bulbs.forEach((s, i) => { s.material.opacity = .7 + Math.sin(t * 2 + i * 1.7) * .25; });
    },
  };
};
c3Party('blackzitoun', (v, main2) => {
  if (v.ph === 'over' && v.rank) return `<div class="c3ui bz3"><div class="c3panel c3keep">${main2(v)}</div></div>`;
  BZ.mute = BZ.round !== v.round && v.ph !== 'bet' && v.ph !== 'deal';
  if (BZ.round !== v.round) { BZ.round = v.round; BZ.seen.clear(); }
  const read = h => h.c.map(c => { const r = c.slice(0, -1); return (FACE[r] || r) + { H: '♥', D: '♦', S: '♠', C: '♣' }[c.slice(-1)]; }).join(' ');
  const tags = v.pl.map((q, i) => {
    const bet = v.bet[i], out = !v.stack[i] && !bet && !v.hands[i].length, turn = v.ph === 'play' && v.turn === i;
    const say = v.ph === 'bet' ? (out ? 'à sec' : bet === null ? (q.on ? 'réfléchit…' : 'absent') : `<i>mise </i>${bet}`) : v.hands[i].length ? `<i>mise </i>${v.hands[i].reduce((s, h) => s + h.bet, 0)}` : out ? 'à sec' : 'passe';
    const hands = v.ph === 'deal' ? '' : v.hands[i].map((h, k) => `<div class="c3hand ${turn && v.hi === k ? 'on' : ''} ${h.t > 21 ? 'bust' : ''} ${i === me ? 'mine' : ''} ${i === me && v.hands[i].length < 2 ? 'solo' : ''}" data-c3="h${i}.${k}" aria-label="${read(h)}">${h.res === 'bj' ? '' : `<b>${bzTot(h)}</b>`}${h.res ? `<em class="bzres ${h.res}">${BZ_RES[h.res]}${h.gain ? ' ' + bzN(h.gain) : ''}</em>` : ''}</div>`).join('');
    return `<div class="${i === me ? 'c3chip mine' : 'c3tag'} ${turn ? 'turn' : ''} ${out ? 'dead' : ''}" data-c3="s${i}"><b>${esc(q.n)}</b><small>🫒 ${v.stack[i]} · ${say}${v.debt[i] ? ` · doit ${v.debt[i]}` : ''}</small></div>${hands}`;
  }).join('');
  const bk = v.bank, tot = v.ph === 'deal' || !bk.c.length ? '' : `<div class="c3hand bank ${v.ph === 'bank' ? 'on' : ''} ${bk.t > 21 ? 'bust' : ''}" data-c3="bank"><small>Banque</small><b>${bk.bj ? 'Black Zitoun' : bk.t > 21 ? `${bk.t} · elle saute !` : bk.shown ? bk.t : `${bk.t} + ?`}</b></div>`;
  return `<div class="c3ui bz3">${tags}${tot}</div>${me >= 0 ? `<div class="bzdock">${bzDock(v)}</div>` : ''}`;
});
