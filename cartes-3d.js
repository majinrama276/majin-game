// ---------- Jeux de cartes en 3D : base commune (Bar-Ratin, Black Zitoun, 8 Américain) ----------
// Seul le décor change : les règles, les boutons et les réglages restent ceux de la version 2D.
// Sans WebGL, ou si la bibliothèque ne se charge pas, la version 2D reste affichée.
const J3 = (() => {
  let T = null, state = 'off', R, cam, canvas, raf = 0, last = 0, clock = 0, slow = 0, mobile = false, glowTex, G, M;
  let cur = null, curId = '', host = null, view = null, W = 0, H = 0, lastSize = 0, base = [0, 0];
  const defs = {}, live = {}, ins = { t: 0, b: 0, l: 0 }, insNow = { t: 0, b: 0, l: 0, d: 0 }, mouse = { x: 0, y: 0, a: 0, b: 0, yaw: 0, y2: 0 };
  let tweens = [], bits = [], shake = 0, later = [];

  // ----- Formes colorées assemblées en un seul objet -----
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.m = [new T.Matrix4()]; }
    at(x, y, z, ry, s, fn) { this.m.push(this.m[this.m.length - 1].clone().multiply(mat(x, y, z, 0, ry || 0, 0, [s, s, s]))); fn(this); this.m.pop(); return this; }
    add(g, col, x = 0, y = 0, z = 0, o = {}) {
      const s = o.s || 1, m = mat(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, typeof s === 'number' ? [s, s, s] : s).premultiply(this.m[this.m.length - 1]);
      const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); if (o.flat) { q.deleteAttribute('normal'); q.computeVertexNormals(); }
      const a = q.attributes.position.array, b = q.attributes.normal.array, c = new T.Color(col), j = o.jit || 0;
      for (let i = 0; i < a.length; i++) { this.p.push(a[i]); this.n.push(b[i]); }
      for (let i = 0; i < a.length / 3; i += 3) { const d = 1 + (Math.random() - .5) * j; for (let k = 0; k < 3; k++) this.c.push(c.r * d, c.g * d, c.b * d); }
      return this;
    }
    geo() { const g = new T.BufferGeometry(), f = (n, a) => g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); f('position', this.p); f('normal', this.n); f('color', this.c); return g; }
    mesh(m, shadow = true) { const o = new T.Mesh(this.geo(), m || M.lit); o.castShadow = o.receiveShadow = shadow; return o; }
  }
  function mat(x, y, z, rx, ry, rz, s) { return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(...s)); }
  function shapes() {
    const c = {}, memo = (k, f) => c[k] || (c[k] = f());
    return {
      box: (w, h, d) => memo('b' + [w, h, d], () => new T.BoxGeometry(w, h, d)), cyl: (a, b, h, s = 16) => memo('c' + [a, b, h, s], () => new T.CylinderGeometry(a, b, h, s)),
      cone: (r, h, s = 14) => memo('k' + [r, h, s], () => new T.ConeGeometry(r, h, s)), sph: (r, s = 18) => memo('s' + [r, s], () => new T.SphereGeometry(r, s, Math.round(s * .7))),
      ico: (r, d = 0) => memo('i' + [r, d], () => new T.IcosahedronGeometry(r, d)), tor: (r, t, a = Math.PI * 2, s = 28) => memo('t' + [r, t, a, s], () => new T.TorusGeometry(r, t, 8, s, a)),
      cap: (r, h) => memo('p' + [r, h], () => new T.CapsuleGeometry(r, h, 6, 14)), lathe: (k, pts, s = 20) => memo('l' + k, () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), s)),
    };
  }

  // ----- Textures dessinées -----
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  function glow(col, s, x, y, z, o = .8) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); return m; }
  // Enseigne au néon : [texte, couleur, taille, x, y] sur un panneau transparent
  function neon(w, h, parts, scale) {
    const t = tex(w, h, x => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; parts.forEach(([s, c, f, px, py]) => { x.font = `400 ${f}px "Alfa Slab One",Georgia,serif`; x.shadowColor = c; x.strokeStyle = c; [60, 34, 16].forEach(b => { x.shadowBlur = b; x.lineWidth = f * .1; x.strokeText(s, px, py); }); x.shadowBlur = 8; x.lineWidth = f * .035; x.strokeStyle = '#fff'; x.strokeText(s, px, py); x.globalAlpha = .28; x.fillStyle = c; x.fillText(s, px, py); x.globalAlpha = 1; }); });
    return new T.Mesh(new T.PlaneGeometry(w * scale, h * scale), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
  }
  const emo = {};
  function emoji(e, s) { const t = emo[e] || (emo[e] = tex(128, 128, x => { x.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); })); const m = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); m.scale.set(s, s, 1); return m; }

  // ----- Cartes : une épaisseur, un recto dessiné, un dos -----
  const CW = 1, CH = 1.42, fronts = {}, backs = {};
  let cardGeo;
  function buildCard() {
    const s = new T.Shape(), w = CW / 2, h = CH / 2, r = .1;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const e = new T.ExtrudeGeometry(s, { depth: .024, bevelEnabled: false, curveSegments: 5 }); e.translate(0, 0, -.012);
    const p = e.attributes.position, n = e.attributes.normal, F = [], B = [], E = [];
    for (let i = 0; i < p.count; i += 3) (n.getZ(i) > .5 ? F : n.getZ(i) < -.5 ? B : E).push(i, i + 1, i + 2);
    const all = [...F, ...B, ...E], g = new T.BufferGeometry(), P = [], N = [], U = [];
    all.forEach((i, k) => { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const back = k >= F.length && k < F.length + B.length, u = p.getX(i) / CW + .5; U.push(back ? 1 - u : u, p.getY(i) / CH + .5); });
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    g.addGroup(0, F.length, 0); g.addGroup(F.length, B.length, 1); g.addGroup(F.length + B.length, E.length, 2); return g;
  }
  const paper = t => new T.MeshStandardMaterial({ map: t, color: '#8a8a8a', roughness: .6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .66, toneMapped: false });
  const front = (k, draw) => fronts[k] || (fronts[k] = paper(tex(300, 426, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 300, 426); draw(x, 300, 426); })));
  const back = (k, draw) => backs[k] || (backs[k] = paper(tex(200, 284, draw)));
  // Carte à jouer : gros chiffre et gros signe, lisibles de loin
  function playing(rank, suit, joker) {
    return front('j' + rank + suit + (joker || ''), x => {
      const red = suit === 'H' || suit === 'D' || joker === 'R', col = red ? '#d01f35' : '#17141c', f = { A: 'A', J: 'V', Q: 'D', K: 'R' }[rank] || rank, sy = { H: '♥', D: '♦', S: '♠', C: '♣' }[suit];
      x.fillStyle = col; x.textBaseline = 'middle'; x.strokeStyle = col + '44'; x.lineWidth = 4; x.beginPath(); x.roundRect(12, 12, 276, 402, 20); x.stroke();
      if (rank === 'JK') { const g = x.createLinearGradient(0, 0, 300, 426); g.addColorStop(0, '#fff6d8'); g.addColorStop(1, '#ffd35e'); x.fillStyle = g; x.beginPath(); x.roundRect(12, 12, 276, 402, 20); x.fill(); x.fillStyle = col; x.textAlign = 'center'; x.font = '900 190px Georgia,serif'; x.fillText('★', 150, 205); x.font = '900 58px Nunito,system-ui,sans-serif'; x.fillText('JOKER', 150, 62); x.fillText('+4', 150, 362); return; }
      x.textAlign = 'center';
      const corner = () => { x.font = `900 ${f === '10' ? 92 : 104}px Nunito,system-ui,sans-serif`; x.fillText(f, f === '10' ? 66 : 58, 68); x.font = '70px Georgia,serif'; x.fillText(sy, 58, 146); };
      corner(); x.save(); x.translate(300, 426); x.rotate(Math.PI); corner(); x.restore();
      if ('JQK'.includes(rank)) { x.globalAlpha = .14; x.beginPath(); x.arc(150, 213, 92, 0, 7); x.fill(); x.globalAlpha = 1; x.font = '110px Georgia,serif'; x.fillText(sy, 150, 240); x.fillStyle = '#e0a526'; x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.moveTo(104, 172); x.lineTo(98, 118); x.lineTo(127, 146); x.lineTo(150, 104); x.lineTo(173, 146); x.lineTo(202, 118); x.lineTo(196, 172); x.closePath(); x.fill(); x.stroke(); }
      else { x.font = '190px Georgia,serif'; x.fillText(sy, 158, 222); }
    });
  }
  function card(f, b) { const m = new T.Mesh(cardGeo, [f || b, b, M.edge]); m.castShadow = true; m.receiveShadow = true; return m; }

  // ----- Déplacements -----
  const up = (x, y, z, rz = 0, s = 1, tilt = 0) => ({ p: [x, y, z], r: [-Math.PI / 2 + tilt, 0, rz], s });
  const down = (x, y, z, rz = 0, s = 1) => ({ p: [x, y, z], r: [Math.PI / 2, 0, rz], s });
  const quat = r => new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2], 'YXZ'));
  function set(o, q) { o.position.set(...q.p); o.quaternion.copy(quat(q.r || [0, 0, 0])); o.scale.setScalar(q.s || 1); }
  function to(o, q, ms = 480, delay = 0, arc = .6, done) {
    tweens = tweens.filter(t => t.o !== o);
    if (reduce) { set(o, q); if (done) done(); return; }
    tweens.push({ o, p1: new T.Vector3(...q.p), q1: quat(q.r || [0, 0, 0]), s1: q.s || 1, t0: clock + delay, ms, arc, done });
  }
  const wait = (ms, fn) => tweens.push({ t0: clock + (reduce ? 0 : ms), ms: 1, done: fn, w: 1 });
  function stepTweens() {
    const L = tweens; tweens = [];
    const keep = L.filter(t => {
      if (clock < t.t0) return true; if (t.w) { t.done(); return false; }
      if (!t.p0) { t.p0 = t.o.position.clone(); t.q0 = t.o.quaternion.clone(); t.s0 = t.o.scale.x; }
      const k = Math.min(1, (clock - t.t0) / t.ms), e = 1 - Math.pow(1 - k, 3);
      t.o.position.lerpVectors(t.p0, t.p1, e); t.o.position.y += Math.sin(k * Math.PI) * t.arc; t.o.quaternion.slerpQuaternions(t.q0, t.q1, e); t.o.scale.setScalar(t.s0 + (t.s1 - t.s0) * e);
      if (k >= 1) { if (t.done) t.done(); return false; } return true;
    });
    tweens = keep.concat(tweens);
  }
  // Cartes posées sur la table, retrouvées par leur nom d'un affichage à l'autre
  class Deck {
    constructor(sc, bk) { this.sc = sc; this.bk = bk; this.m = new Map(); this.used = new Set(); }
    begin() { this.used.clear(); }
    put(k, face, pose, o = {}) {
      this.used.add(k); let c = this.m.get(k); const sig = JSON.stringify(pose);
      if (!c) { c = card(face, this.bk); this.m.set(k, c); this.sc.add(c); if (o.from && !o.still) { set(c, o.from); to(c, pose, o.ms || 480, o.delay || 0, o.arc == null ? .9 : o.arc); } else set(c, pose); }
      else { if (face && c.material[0] !== face) c.material = [face, this.bk, M.edge]; if (c.sig !== sig) to(c, pose, o.ms || 480, o.delay || 0, o.arc == null ? .5 : o.arc); }
      c.sig = sig; return c;
    }
    // Ce qui n'est plus sur la table s'en va (vers un tas, ou disparaît)
    end(sink) { for (const [k, c] of [...this.m]) if (!this.used.has(k)) { this.m.delete(k); if (sink) to(c, sink, 420, Math.random() * 120, .5, () => this.sc.remove(c)); else { tweens = tweens.filter(t => t.o !== c); this.sc.remove(c); } } }
    fly(face, a, b, delay = 0, ms = 430, arc = 1) { if (reduce) return; const c = card(face, this.bk); c.visible = false; this.sc.add(c); wait(delay, () => { c.visible = true; set(c, a); to(c, b, ms, 0, arc, () => this.sc.remove(c)); }); }
  }
  function puff(sc, x, y, z, cols, n = 14, sp = 1, grav = 7) { if (reduce) return; for (let i = 0; i < n; i++) { const s = glow(cols[i % cols.length], .3 + Math.random() * .3, x, y, z, 1); s.v = [(Math.random() - .5) * 4 * sp, (1.5 + Math.random() * 3) * sp, (Math.random() - .5) * 4 * sp]; s.g = grav; s.life = s.max = .7 + Math.random() * .6; sc.add(s); bits.push(s); } }

  // ----- Places autour de la table : moi devant, les autres en arc de cercle au fond -----
  function ring(n, mine, maxSpan = 3.7) {
    const b = mine >= 0 ? mine : n - 1, L = Array.from({ length: n }, (_, k) => (b + 1 + k) % n).filter(i => i !== mine), m = L.length, step = m > 1 ? Math.min(.95, maxSpan / (m - 1)) : 0, out = {};
    L.forEach((i, k) => { out[i] = Math.PI * 1.5 + (k - (m - 1) / 2) * step; }); return out;
  }
  // Personnage : corps, tête, éventail de cartes ; chaque jeu dessine le sien
  function actor(body, head, headY, bk) {
    const g = new T.Group(), b = new T.Group(), h = new T.Group(), f = new T.Group(); b.add(body); h.add(head); h.position.y = headY; b.add(h); b.add(f); g.add(b);
    f.position.set(0, .62, .62); f.rotation.x = -.22;
    Object.assign(g, { body: b, head: h, fan: f, n: 0, mood: '', seed: Math.random() * 9, look: 0 });
    g.setFan = n => { n = Math.min(n, 10); if (n === g.n && f.children.length === n) return; g.n = n; while (f.children.length > n) f.remove(f.children[f.children.length - 1]); while (f.children.length < n) { const c = card(null, bk); c.scale.setScalar(.52); f.add(c); } f.children.forEach((c, i) => { const a = (i - (n - 1) / 2) * Math.min(.2, 1.1 / Math.max(1, n)); c.position.set(Math.sin(a) * 1.3, Math.cos(a) * 1.3 - 1.3, i * -.016); c.rotation.set(0, Math.PI, a); }); };
    return g;
  }
  function moveActor(g, t, dt) {
    const calm = reduce, s = g.seed, e = Math.min(1, dt * 6), k = g.mood; let y = 0, rz = 0, rx = 0, hy = g.look;
    if (k === 'ko') { rx = -1.05; y = -.75; } else if (!calm) {
      if (k === 'on') y = Math.abs(Math.sin(t * 4 + s)) * .13; if (k === 'win') { y = Math.abs(Math.sin(t * 7)) * .45; rz = Math.sin(t * 7) * .14; hy = Math.sin(t * 3.5) * .5; }
      if (k === 'fear') rz = Math.sin(t * 38) * .035; if (k === 'angry') { rz = Math.sin(t * 16) * .06; y = Math.abs(Math.sin(t * 9)) * .12; } if (k === 'drink') rx = -.22 + Math.sin(t * 2.4) * .06;
      hy += Math.sin(t * .6 + s * 3) * .1;
    }
    const b = g.body; b.position.y += (y - b.position.y) * (k === 'ko' ? e : 1); b.rotation.x += (rx - b.rotation.x) * e; b.rotation.z += (rz - b.rotation.z) * Math.min(1, dt * 14); g.head.rotation.y += (hy - g.head.rotation.y) * e;
    if (!calm && k !== 'ko') { const br = 1 + Math.sin(t * 2.2 + s) * .012; b.scale.set(1 / br, br, 1 / br); }
    if (g.lids) g.lids.visible = k === 'ko' || (!calm && (t * .27 + s) % 1 < .035);
  }

  // ----- Étiquettes de la page accrochées à un point de la scène -----
  const v3 = () => new T.Vector3();
  function project(p) { const q = v3().set(p[0], p[1], p[2]).project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; }
  function tags() {
    if (!cur || !host) return; const A = cur.anchors(); const boxes = [];
    host.querySelectorAll('[data-c3]').forEach(el => {
      const p = A[el.dataset.c3]; if (!p) { el.style.visibility = 'hidden'; return; }
      const [x, y] = project(p), w = el.offsetWidth / 2, x2 = el.dataset.free != null ? x : Math.max(w + 4, Math.min(W - w - 4, x));
      boxes.push({ el, x: x2, y, w, h: el.offsetHeight });
    });
    // Deux noms ne se recouvrent jamais : celui du fond remonte
    const L = boxes.filter(b => b.el.classList.contains('c3tag')).sort((a, b) => b.y - a.y);
    L.forEach((b, i) => { for (let k = 0; k < i; k++) { const o = L[k]; if (Math.abs(o.x - b.x) < o.w + b.w + 2 && b.y > o.y - o.h - 2 && b.y - b.h < o.y) b.y = o.y - o.h - 3; } b.y = Math.max(b.h + 2 + (cur.tagTop ? cur.tagTop() : 0), b.y); });
    boxes.forEach(b => { b.el.style.left = (b.x + base[0]).toFixed(1) + 'px'; b.el.style.top = (b.y + base[1]).toFixed(1) + 'px'; b.el.style.visibility = ''; });
  }

  // ----- Caméra : tout ce qui compte tient entre le haut de l'écran et les boutons du bas -----
  const shown = () => canvas && canvas.isConnected && canvas.offsetParent !== null && !document.hidden;
  function aim(force) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; R.setSize(W, H, false); force = true; mobile = document.documentElement.classList.contains('mobile'); }
    const r = canvas.getBoundingClientRect(), d = document.querySelector(cur.dock || '.none'), hr = (canvas.offsetParent || host).getBoundingClientRect(); base = [r.left - hr.left, r.top - hr.top];
    ins.b = d && d.offsetParent ? Math.max(0, Math.min(H * .62, r.bottom - d.getBoundingClientRect().top)) : 0; ins.t = cur.top ? cur.top(mobile) : 56; ins.l = 0;
    if (force) { insNow.t = ins.t; insNow.b = ins.b; insNow.d = 0; }
  }
  function place(dt, force) {
    const e = force || reduce ? 1 : Math.min(1, dt * 5); insNow.t += (ins.t - insNow.t) * e; insNow.b += (ins.b - insNow.b) * e;
    const sh = Math.max(80, H - insNow.t - insNow.b), q = cur.cam(W / sh), look = v3().set(...q.look), dir = v3().set(...q.dir).normalize(), pts = q.fit.map(p => v3().set(...p));
    cam.fov = q.fov || 32; cam.aspect = W / sh; cam.setViewOffset(W, sh, 0, -insNow.t, W, H); cam.updateProjectionMatrix();
    // Distance la plus courte qui montre tous les points
    const th = Math.tan(cam.fov * Math.PI / 360), z = dir, x = v3().crossVectors(v3().set(0, 1, 0), z).normalize(), y = v3().crossVectors(z, x); let D = 1;
    pts.forEach(p => { const v = p.clone().sub(look), a = Math.abs(v.dot(x)) / (th * cam.aspect * .97), b = Math.abs(v.dot(y)) / (th * .97); D = Math.max(D, v.dot(z) + Math.max(a, b)); });
    insNow.d = !insNow.d || force ? D : insNow.d + (D - insNow.d) * e;
    mouse.a += (mouse.x - mouse.a) * Math.min(1, dt * 3); mouse.b += (mouse.y - mouse.b) * Math.min(1, dt * 3); mouse.y2 += (mouse.yaw - mouse.y2) * Math.min(1, dt * 8);
    const yaw = reduce ? mouse.y2 : mouse.a * .09 + mouse.y2 + Math.sin(clock / 5200) * .012, pit = reduce ? 0 : mouse.b * .035, pos = dir.clone().applyAxisAngle(x, pit).applyAxisAngle(v3().set(0, 1, 0), yaw).multiplyScalar(insNow.d).add(look), s = reduce ? 0 : shake * .3; shake = Math.max(0, shake - dt * 1.8);
    cam.position.set(pos.x + (Math.random() - .5) * s, pos.y + (Math.random() - .5) * s, pos.z); cam.lookAt(look); cam.updateMatrixWorld();
  }
  function frame(ts) {
    raf = 0; if (!cur || !shown()) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    const real = last ? ts - last : 16, dt = Math.min(.05, real / 1000); last = ts; clock += Math.min(400, real);
    // Appareil trop lent : on allège l'image
    if (real > 45 && real < 400) { if (++slow === 50) { R.setPixelRatio(1); R.setSize(W, H, false); } if (slow === 130) { cur.scene.traverse(o => { if (o.isLight) o.castShadow = false; }); } } else if (slow > 0 && slow < 50) slow--;
    draw(dt);
  }
  function draw(dt, force) {
    if (force || clock - lastSize > 250) { lastSize = clock; aim(force); } if (!W) return;
    stepTweens();
    for (let i = bits.length - 1; i >= 0; i--) { const s = bits[i]; s.life -= dt; s.v[1] -= dt * s.g; s.position.x += s.v[0] * dt; s.position.y += s.v[1] * dt; s.position.z += s.v[2] * dt; s.material.opacity = Math.max(0, s.life / s.max); if (s.life <= 0) { s.parent && s.parent.remove(s); s.material.dispose(); bits.splice(i, 1); } }
    cur.tick(clock / 1000, dt); place(dt, force); tags(); R.render(cur.scene, cam);
  }
  const kick = () => { if (state === 'on' && cur && !raf) raf = requestAnimationFrame(frame); };

  // ----- Chargement et affichage -----
  const want = id => state !== 'ko' && vue3D(id);
  function load() {
    if (state !== 'off') return; state = 'load';
    const fail = e => { state = 'ko'; Object.keys(defs).forEach(g => V3D.fail(g, g === curId || !curId ? e : null)); };
    const go = () => {
      try {
        T = window.THREE; canvas = document.createElement('canvas'); canvas.className = 'c3d'; canvas.setAttribute('aria-hidden', 'true'); mobile = document.documentElement.classList.contains('mobile');
        R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('contexte perdu'); });
        cam = new T.PerspectiveCamera(32, 1, .5, 160); G = shapes(); cardGeo = buildCard();
        glowTex = tex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffff99'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
        M = { lit: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), shiny: new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .1 }), gold: new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .45, emissive: '#5a3a08' }), glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), edge: new T.MeshStandardMaterial({ color: '#efe6d2', roughness: .6 }), glass: new T.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: .3, roughness: .05, metalness: .2, depthWrite: false, side: T.DoubleSide }) };
        Object.assign(api, { T, G, M }); state = 'on'; again(); later.splice(0).forEach(f => f());
      } catch (e) { fail(e); }
    };
    // Les enseignes sont dessinées avec les polices du site : on les attend un court instant
    const fonts = () => { const f = document.fonts; Promise.race([f ? Promise.all([f.load('40px "Alfa Slab One"', 'BAR 8'), f.load('900 40px Nunito', 'A8')]).catch(() => 0) : 0, new Promise(r => setTimeout(r, 1200))]).then(go); };
    V3D.load(fonts, () => fail('bibliothèque absente'));
  }
  // Pour ce qui a besoin de la 3D hors d'une partie (portraits des joueurs)
  function ready(fn) { if (state === 'on') return fn(); later.push(fn); load(); }
  // Vrai si ce jeu doit s'afficher en 3D maintenant (lance le chargement la première fois)
  function on(id) { if (!want(id)) return false; if (state === 'off') load(); if (state !== 'on') return false; if (!live[id]) { try { live[id] = defs[id](api); } catch (e) { setTimeout(() => V3D.fail(id, e)); return false; } } return true; }
  function show(id, el, v) {
    if (canvas.parentElement !== el) el.prepend(canvas);
    host = el; view = v; const fresh = curId !== id || !shown() || !W; if (curId !== id) { tweens.forEach(t => { if (t.done && !t.w) t.done(); }); tweens = []; }
    cur = live[id]; curId = id; document.documentElement.classList.add('c3on'); canvas.dataset.g = id;
    cur.sync(v, fresh);
    if (fresh) { W = 0; last = 0; } if (shown()) { if (fresh) draw(.016, true); else { aim(); tags(); } } kick();
  }
  function hide() { if (canvas) canvas.remove(); cur = null; curId = ''; W = 0; document.documentElement.classList.remove('c3on'); }
  // Redessine l'écran en cours (bibliothèque prête, panne, ou bascule 3D / version classique)
  function again() {
    if (!V) return; if (!V.game) { render(); return; }
    if (V.game === 'moon') { renderMoon(); return; }
    if (V.game === 'baratin' || V.game === 'blackzitoun') { pLastKey = ''; renderParty(); }
  }
  document.addEventListener('visibilitychange', kick); addEventListener('resize', () => { if (cur && shown()) { aim(true); kick(); } });
  document.addEventListener('pointermove', e => { if (!cur || !canvas) return; const r = canvas.getBoundingClientRect(); if (e.pointerType === 'mouse') { mouse.x = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); mouse.y = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)); } if (mouse.drag != null) { mouse.yaw = Math.max(-.6, Math.min(.6, mouse.yaw - (e.clientX - mouse.drag) * .004)); mouse.drag = e.clientX; } });
  document.addEventListener('pointerdown', e => { if (cur && host && host.contains(e.target) && !e.target.closest('button,input,a,select,.c3keep')) mouse.drag = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { mouse.drag = null; mouse.yaw = 0; }));
  const api = { on, show, hide, load, ready, want, kick, defs, Kit, tex, glow, neon, emoji, card, front, back, playing, Deck, up, down, set, to, wait, puff, ring, actor, moveActor, project, CW, CH,
    quake: n => { shake = n; }, pick: (x, y) => cur && cur.at ? cur.at(x, y) : -1, get id() { return curId; }, get mobile() { return mobile; }, get clock() { return clock; }, get state() { return state; }, get info() { return { W, H, ins: insNow, calls: R && R.info.render.calls, tris: R && R.info.render.triangles }; } };
  return api;
})();
// Branche un jeu de soirée : même jeu, mêmes boutons, seul l'écran change
function c3Party(id, main3) {
  const ui = PARTY_UI[id], main2 = ui.main;
  ui.main = v => J3.on(id) ? main3(v, main2) : main2(v);
  V3D.reg(id, { sync: v => { if (J3.on(id)) J3.show(id, $('#pstage'), v); }, stop: () => { if (J3.id === id) J3.hide(); } });
}
