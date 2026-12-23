// ---------- Plateaux en 3D : outils communs à Kingdom et à Cavalcade (three.js, chargé seulement à l'ouverture) ----------
// Sans WebGL, ou si la bibliothèque ne se charge pas, le plateau en 2D reste affiché.
const P3 = (() => {
  let T = null, R = null, canvas = null, state = 'off', W = 0, H = 0, raf = 0, last = 0, clock = 0, slow = 0, mobile = false, wrap = null, cur = null, glowTex = null;
  let G = null, M = null, puffs = [], shake = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Assemble plein de formes colorées en un seul objet (rapide, même sur téléphone)
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.m = [new T.Matrix4()]; }
    at(x, y, z, ry, s, fn) {
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s, s, s));
      this.m.push(this.m[this.m.length - 1].clone().multiply(m)); fn(this); this.m.pop(); return this;
    }
    add(g, col, x = 0, y = 0, z = 0, o = {}) {
      const s = o.s || [1, 1, 1], m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(...(typeof s === 'number' ? [s, s, s] : s)));
      m.premultiply(this.m[this.m.length - 1]);
      const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); if (!o.smooth) { q.deleteAttribute('normal'); q.computeVertexNormals(); }
      const a = q.attributes.position.array, b = q.attributes.normal.array, c = new T.Color(col), j = o.jit || 0;
      for (let i = 0; i < a.length; i++) { this.p.push(a[i]); this.n.push(b[i]); }
      for (let i = 0; i < a.length / 3; i += 3) { const d = 1 + (Math.random() - .5) * j; for (let k = 0; k < 3; k++) this.c.push(c.r * d, c.g * d, c.b * d); }
      return this;
    }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return g; }
    mesh(mat, shadow = true) { const m = new T.Mesh(this.geo(), mat || M.lit); m.castShadow = m.receiveShadow = shadow; m.userData.own = 1; return m; }
  }
  const shapes = () => { const c = {}, memo = (k, f) => c[k] || (c[k] = f()); return {
    box: (w, h, d) => memo('b' + [w, h, d], () => new T.BoxGeometry(w, h, d)), cyl: (a, b, h, s = 12) => memo('c' + [a, b, h, s], () => new T.CylinderGeometry(a, b, h, s)),
    cone: (r, h, s = 12) => memo('k' + [r, h, s], () => new T.ConeGeometry(r, h, s)), sph: (r, s = 14) => memo('s' + [r, s], () => new T.SphereGeometry(r, s, Math.round(s * .7))),
    ico: (r, d = 0) => memo('i' + [r, d], () => new T.IcosahedronGeometry(r, d)), tor: (r, t, a = Math.PI * 2, s = 22) => memo('t' + [r, t, a, s], () => new T.TorusGeometry(r, t, 8, s, a)) }; };

  // ----- Textures dessinées -----
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  function glow(col, s, x, y, z, o = .8) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); m.userData.own = 1; return m; }
  function badge(txt, col, size = 1, fg = '#fff') {
    const t = tex(128, 128, x => { x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = fg; x.font = '900 64px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 70); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(size, size, 1); s.renderOrder = 22; s.userData.own = 1; return s;
  }
  function label(txt, col, size = .0075) {
    const f = 46, c = document.createElement('canvas').getContext('2d'); c.font = `900 ${f}px Nunito,system-ui,sans-serif`; const w = Math.ceil(c.measureText(txt).width) + 52, h = f + 34;
    const t = tex(w, h, x => { x.font = `900 ${f}px Nunito,system-ui,sans-serif`; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2); x.fillStyle = '#1d120cf0'; x.fill(); x.lineWidth = 6; x.strokeStyle = col; x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w * size, h * size, 1); s.renderOrder = 23; s.userData.own = 1; return s;
  }
  // Vide un groupe et rend la mémoire de la carte graphique
  function free(o) { o.traverse(q => { if (!q.userData.own) return; if (q.geometry && !q.isSprite) q.geometry.dispose(); const m = q.material; if (m && !Object.values(M).includes(m)) { if (m.map && m.map !== glowTex) m.map.dispose(); m.dispose(); } }); }
  const empty = g => { while (g.children.length) { const c = g.children[0]; g.remove(c); free(c); } };

  // ----- Petits décors partagés -----
  const tree = (b, x, z, s, c = '#3f8f3a', y = 0) => b.at(x, y, z, Math.random() * 6, s, b => { b.add(G.cyl(.07, .12, .5, 6), '#7a4a26', 0, .25, 0); b.add(G.ico(.36, 1), c, 0, .72, 0, { jit: .25, s: [1, .9, 1] }); b.add(G.ico(.26, 1), '#6bb04a', .2, .95, .08, { jit: .25 }); b.add(G.ico(.22, 1), '#347a35', -.22, .86, -.06, { jit: .25 }); });
  const pine = (b, x, z, s, c = '#2f6d45', y = 0) => b.at(x, y, z, Math.random() * 6, s, b => { b.add(G.cyl(.06, .09, .3, 6), '#6b4022', 0, .15, 0); b.add(G.cone(.4, .6, 7), c, 0, .55, 0, { jit: .2 }); b.add(G.cone(.31, .52, 7), '#3b8050', 0, .87, 0, { jit: .2 }); b.add(G.cone(.2, .42, 7), '#4a9460', 0, 1.18, 0, { jit: .2 }); });
  const rock = (b, x, z, s, c = '#8d8798') => b.at(x, 0, z, Math.random() * 6, s, b => { b.add(G.ico(.35), c, 0, .15, 0, { jit: .3, s: [1.2, .8, 1] }); b.add(G.ico(.2), '#aaa4b4', .32, .08, .12, { jit: .3 }); });
  const flowers = (b, x, z) => { for (let i = 0; i < 4; i++) { const fx = x + rnd(-.3, .3), fz = z + rnd(-.3, .3); b.add(G.cyl(.015, .015, .16, 4), '#3f8f3a', fx, .1, fz); b.add(G.ico(.07), ['#ff7ab8', '#ffe14d', '#fff', '#b98aff'][i], fx, .21, fz); } };
  const lamp = (b, g, x, z, s = 1, y = 0) => { b.at(x, y, z, 0, s, b => { b.add(G.cyl(.03, .05, .8, 6), '#3a2a2f', 0, .4, 0); b.add(G.cone(.14, .12, 6), '#3a2a2f', 0, .97, 0); }); g.add(G.box(.14, .17, .14), '#ffd67a', x, y + .84 * s, z, { s }); return glow('#ffbe55', 1.4 * s, x, y + .85 * s, z, .55); };
  const roof = (b, w, d, h, c, y, x = 0, z = 0) => { const q = new T.CylinderGeometry(.0001, .7071, 1, 4, 1); q.rotateY(Math.PI / 4); b.add(q, c, x, y + h / 2, z, { s: [w, h, d], jit: .08 }); q.dispose(); };
  // Toit à deux pans
  const gable = (b, w, d, h, c, y, x = 0, z = 0, ry = 0) => { const q = new T.CylinderGeometry(1, 1, 1, 3, 1); q.rotateX(Math.PI / 2); q.rotateZ(Math.PI); const s = new T.Matrix4().makeScale(w / 1.732, h / 1.5, d); q.applyMatrix4(s); q.computeBoundingBox(); const lo = q.boundingBox.min.y, up = Math.abs(q.boundingBox.max.y - lo - h) < .01; b.add(q, c, x, y - (up ? lo : 0), z, { ry, jit: .08 }); q.dispose(); };

  // Un cheval : corps d'un côté, pattes de l'autre pour qu'il galope
  function horse(col, dark, o = {}) {
    const g = new T.Group(), body = new T.Group(), b = new Kit(), hoof = o.hoof || '#2b1a12', sock = o.sock || '#fff3dc';
    b.add(G.sph(.3, 14), col, 0, .74, -.04, { smooth: 1, s: [.82, .88, 1.5] }); b.add(G.sph(.27, 12), col, 0, .77, .26, { smooth: 1, s: [.82, .98, .9] }); b.add(G.sph(.27, 12), col, 0, .76, -.32, { smooth: 1, s: [.86, .98, .9] });
    b.add(G.cyl(.12, .2, .52, 10), col, 0, 1.06, .47, { smooth: 1, rx: .58 }); b.add(G.sph(.145, 12), col, 0, 1.31, .65, { smooth: 1, s: [.85, .95, 1.1] }); b.add(G.cyl(.075, .115, .3, 10), col, 0, 1.23, .82, { smooth: 1, rx: 1.95 }); b.add(G.sph(.085, 10), sock, 0, 1.17, .95, { smooth: 1, s: [1, .85, .9] });
    b.add(G.box(.035, .24, .02), '#fff', 0, 1.345, .795, { rx: -.42 });
    [-1, 1].forEach(s => { b.add(G.cone(.045, .15, 5), col, s * .075, 1.47, .58, { rz: -s * .15 }); b.add(G.sph(.028, 8), '#1c0f08', s * .115, 1.345, .74); b.add(G.sph(.011, 6), '#fff', s * .137, 1.355, .752); });
    for (let i = 0; i < 6; i++) b.add(G.ico(.085), dark, 0, 1.44 - i * .105, .5 - i * .055, { s: [.6, 1.05, .95], jit: .2 }); b.add(G.ico(.07), dark, 0, 1.48, .66, { s: [.7, .7, 1.1] });
    const tail = new T.Group(), tk = new Kit(); tk.add(G.cone(.095, .62, 7), dark, 0, -.27, -.05, { rx: Math.PI + .16, jit: .15 }); tk.add(G.sph(.075, 8), dark, 0, 0, 0); tail.add(tk.mesh()); tail.position.set(0, .88, -.6); tail.rotation.x = .35; body.add(tail);
    b.add(G.box(.52, .045, .42), o.cloth || '#fff6e0', 0, .985, -.03, { s: [.72, 1, 1] }); [-1, 1].forEach(s => { b.add(G.box(.03, .3, .42), o.cloth || '#fff6e0', s * .235, .84, -.03, { rz: s * .1 }); b.add(G.box(.034, .05, .42), '#ffd25a', s * .25, .7, -.03, { rz: s * .1 }); }); b.add(G.sph(.15, 10), '#7a4423', 0, 1.0, -.03, { s: [.95, .45, 1.15] });
    b.add(G.tor(.105, .016, Math.PI * 2, 14), '#5a2f16', 0, 1.24, .8, { rx: .4 });
    body.add(b.mesh()); g.add(body); g.body = body; g.tail = tail;
    g.legs = [[-1, .33], [1, .33], [-1, -.36], [1, -.36]].map(([s, z], i) => { const k = new Kit(); k.add(G.cyl(.085, .06, .34, 8), col, 0, -.15, 0, { smooth: 1 }); k.add(G.cyl(.055, .05, .26, 8), i % 3 ? col : sock, 0, -.42, 0, { smooth: 1 }); k.add(G.cyl(.06, .075, .1, 8), hoof, 0, -.58, .012); const m = k.mesh(); m.position.set(s * .15, .64, z); body.add(m); return m; });
    // f : phase de la foulée, a : amplitude
    g.gait = (f, a) => { g.legs.forEach((m, i) => { m.rotation.x = Math.sin(f + (i < 2 ? i * .5 : Math.PI + i * .5)) * a; }); g.tail.rotation.x = .35 + a * .7; g.tail.rotation.z = Math.sin(f * .5) * (.12 + a * .2); };
    return g;
  }

  // ----- Dés -----
  const PIP = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
  const UP = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0] };
  function die(size, ink) {
    const face = n => new T.MeshStandardMaterial({ roughness: .3, map: tex(128, 128, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#e8c77a'; x.lineWidth = 10; x.strokeRect(0, 0, 128, 128); x.fillStyle = ink; PIP[n].forEach(([a, c]) => { x.beginPath(); x.arc(64 + a * 32, 64 + c * 32, 13, 0, 7); x.fill(); }); }) });
    const d = new T.Mesh(new T.BoxGeometry(size, size, size), [3, 4, 1, 6, 2, 5].map(face)); d.castShadow = true; d.visible = false; return d;
  }
  // Orientation du dé : la bonne face vers le haut, tournée d'un angle « yaw »
  const setUp = (d, n, yaw, sx = 0, sy = 0, sz = 0) => { const u = UP[n] || UP[1]; d.quaternion.setFromEuler(new T.Euler(0, yaw + sy, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(u[0] + sx, 0, u[2] + sz))); };

  function puff(x, y, z, cols, n = 14, sp = 1, size = 1) { if (!cur || state !== 'on' || reduce) return; for (let i = 0; i < n; i++) { const s = glow(cols[i % cols.length], rnd(.3, .6) * size, x, y, z, 1); s.v = [rnd(-2, 2) * sp, rnd(2, 5) * sp, rnd(-2, 2) * sp]; s.life = s.max = rnd(.7, 1.2); s.w = cur; cur.scene.add(s); puffs.push(s); } }

  // ----- Lumières et ciel d'un monde -----
  function lights(scene, o) {
    scene.add(new T.HemisphereLight(o.sky, o.ground, o.hemi));
    const sun = new T.DirectionalLight(o.sun, o.power); sun.position.set(...o.from); sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -o.r, right: o.r, top: o.r, bottom: -o.r, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun);
    const rim = new T.DirectionalLight(o.rim, o.rimPower || .8); rim.position.set(12, 6, -12); scene.add(rim); return sun;
  }

  // ----- Caméra : le plateau entier tient toujours dans la zone libre de l'écran -----
  function camera(w) {
    Object.assign(w, { cam: new T.PerspectiveCamera(w.fov || 30, 1, 1, 200), focus: { x: 0, z: 0, k: 1 }, at: { x: 0, z: 0, k: 1, yaw: 0 }, yaw: 0, zoom: 1, pan: [0, 0], fitted: null, fitAt: 0 });
  }
  function solve(w) {
    const box = wrap.getBoundingClientRect(), [l, r, t, b] = w.insets(W, H, box), fw = Math.max(80, W - l - r), fh = Math.max(80, H - t - b), v = new T.Vector3(); w.cam.aspect = W / H; w.cam.clearViewOffset(); w.cam.updateProjectionMatrix();
    const span = d => { place(w, 0, 0, d, 0); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of w.bounds()) { v.set(...p).project(w.cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return [x0, x1, y0, y1]; };
    let lo = 10, hi = 140; for (let i = 0; i < 16; i++) { const d = (lo + hi) / 2, [x0, x1, y0, y1] = span(d); if ((x1 - x0) / 2 * W <= fw && (y1 - y0) / 2 * H <= fh) hi = d; else lo = d; }
    const [x0, x1, y0, y1] = span(hi); return { d: hi, ox: ((x0 + x1) / 2 + 1) / 2 * W - (l + fw / 2), oy: (1 - (y0 + y1) / 2) / 2 * H - (t + fh / 2) };
  }
  function place(w, x, z, d, yaw, jx = 0, jy = 0) { const p = w.pitch; w.cam.position.set(x + Math.sin(yaw) * Math.cos(p) * d + jx, Math.sin(p) * d + jy, z + Math.cos(yaw) * Math.cos(p) * d); w.cam.lookAt(x, 0, z); w.cam.updateMatrixWorld(); }
  function eye(dt) {
    const w = cur, e = reduce ? 1 : Math.min(1, dt * 2.8), k = Math.max(.24, Math.min(1.15, w.focus.k * w.zoom)), s = Math.min(1, Math.max(0, (1 - k) * 1.7)), n = w.at;
    const gx = w.focus.x * s + w.pan[0], gz = w.focus.z * s + w.pan[1]; n.x += (gx - n.x) * e; n.z += (gz - n.z) * e; n.k += (k - n.k) * e; n.yaw += (w.yaw - n.yaw) * Math.min(1, dt * 8);
    if (!w.fitted || clock - w.fitAt > 500) { w.fitAt = clock; const f = solve(w); if (!w.fitted) w.fitted = { ...f }; w.want = f; }
    const f = w.fitted; for (const q of ['d', 'ox', 'oy']) f[q] += (w.want[q] - f[q]) * e;
    w.cam.setViewOffset(W, H, f.ox, f.oy, W, H); w.cam.updateProjectionMatrix();
    const sh = reduce ? 0 : shake * .3; shake = Math.max(0, shake - dt * 1.9); place(w, n.x, n.z, f.d * n.k, n.yaw, rnd(-.5, .5) * sh, rnd(-.5, .5) * sh);
  }

  // ----- Boucle d'affichage -----
  function frame(ts) {
    raf = 0; if (!cur || !canvas.isConnected || $('#partyview').hidden || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    const real = last ? ts - last : 16; last = ts; clock += Math.min(400, real);
    // Appareil trop lent : on allège l'image
    if (real > 45 && real < 400) { if (++slow === 50) { R.setPixelRatio(1); size(true); } if (slow === 130) { R.shadowMap.enabled = false; M.lit.needsUpdate = true; } } else if (slow > 0 && slow < 50) slow--;
    draw(Math.min(.05, real / 1000));
  }
  function draw(dt) {
    size(); if (!W) return; cur.tick(dt, clock / 1000);
    for (let i = puffs.length - 1; i >= 0; i--) { const s = puffs[i]; s.life -= dt; s.v[1] -= dt * 7; s.position.x += s.v[0] * dt; s.position.y += s.v[1] * dt; s.position.z += s.v[2] * dt; s.material.opacity = Math.max(0, s.life / s.max); if (s.life <= 0) { s.w.scene.remove(s); s.material.dispose(); puffs.splice(i, 1); } }
    eye(dt); R.render(cur.scene, cur.cam);
  }
  function size(force) { if (!wrap) return; const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h || (!force && w === W && h === H)) return; W = w; H = h; R.setSize(w, h, false); if (cur) cur.fitted = null; }
  const kick = () => { if (state === 'on' && cur && !raf) raf = requestAnimationFrame(frame); };

  // ----- Doigts et souris : tourner, zoomer, se déplacer, toucher une case -----
  function touch() {
    const pts = new Map(); let moved = 0, gap = 0;
    const ray = e => { const r = canvas.getBoundingClientRect(), q = new T.Raycaster(); q.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cur.cam); return q; };
    const near = () => cur.at.k < .8, spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    canvas.addEventListener('pointerdown', e => { if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { gap = spread(); moved = 99; } });
    addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p || !cur) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) { if (pts.size === 1) { if (near()) { const u = cur.fitted.d * cur.at.k / H * .58, m = cur.reach || 8; cur.pan[0] = Math.max(-m, Math.min(m, cur.pan[0] - dx * u)); cur.pan[1] = Math.max(-m, Math.min(m, cur.pan[1] - dy * u * 1.2)); } else cur.yaw = Math.max(-.8, Math.min(.8, cur.yaw - dx * .004)); } p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const g = spread(); if (gap) setZoom(cur.zoom * gap / g); gap = g; } }
    });
    const up = e => { pts.delete(e.pointerId); gap = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (cur) setZoom(cur.zoom * (e.deltaY > 0 ? 1.08 : .93)); }, { passive: false });
    canvas.addEventListener('click', e => { if (moved <= 8 && cur && cur.fitted) cur.tap(ray(e)); });
    canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !pts.size && cur && cur.fitted && cur.hover) cur.hover(ray(e), e); });
    canvas.addEventListener('pointerleave', () => { if (cur && cur.hover) cur.hover(null); });
  }
  function setZoom(z) { cur.zoom = Math.max(.35, Math.min(1.1, z)); if (cur.zoom * cur.focus.k > .9) cur.pan = [0, 0]; canvas.style.touchAction = cur.zoom < .8 ? 'none' : 'pan-y'; }

  // Position à l'écran d'un point du monde (pour les pièces qui volent, les messages…)
  function project(x, y, z) { if (state !== 'on' || !cur || !cur.fitted) return null; const p = new T.Vector3(x, y, z).project(cur.cam), r = canvas.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }

  // Première utilisation : écran 3D commun aux deux plateaux
  function init(THREE) {
    T = THREE; canvas = document.createElement('canvas'); canvas.className = 'p3canvas'; canvas.setAttribute('role', 'img');
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); state = 'ko'; const g = cur && cur.id; canvas.remove(); cur = null; if (g) V3D.fail(g, 'écran 3D perdu'); });
    G = shapes(); glowTex = tex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffff99'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    M = { lit: new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), gold: new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35, emissive: '#6a4300', emissiveIntensity: .45 }) };
    touch(); document.addEventListener('visibilitychange', kick); addEventListener('resize', kick); state = 'on';
  }
  // Installe un monde dans l'écran du jeu (une erreur remonte à V3D, qui revient à la vue d'origine)
  function show(el, world, THREE) {
    mobile = document.documentElement.classList.contains('mobile');
    if (state === 'ko') throw new Error('3D indisponible'); if (state === 'off') init(THREE);
    if (!world.scene) { const sc = new T.Scene(); world.scene = sc; try { camera(world); world.build(); } catch (e) { world.scene = null; throw e; } }
    if (canvas.parentElement !== el || cur !== world) { wrap = el; el.prepend(canvas); cur = world; world.fitted = null; canvas.setAttribute('aria-label', world.name); size(true); last = 0; }
    kick();
  }
  function hide(world) { if (cur !== world) return; canvas.remove(); cur = null; wrap = null; puffs.forEach(s => { s.w.scene.remove(s); s.material.dispose(); }); puffs = []; }
  return { show, hide, kick, puff, project, setZoom, Kit, tex, glow, badge, label, empty, free, die, setUp, horse, lights, rnd, deco: { tree, pine, rock, flowers, lamp, roof, gable }, quake: () => { shake = 1; }, step: ms => { clock += ms; draw(ms / 1000); },
    get T() { return T; }, get G() { return G; }, get M() { return M; }, get now() { return clock; }, get mobile() { return mobile; }, is: w => state === 'on' && cur === w };
})();
