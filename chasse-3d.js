// ---------- Hunter of Zitoun : l'île en 3D (three.js, chargé seulement quand on ouvre ce jeu) ----------
// Sans WebGL, ou si la bibliothèque ne se charge pas, le plateau dessiné en 2D prend le relais.
const CZ3 = (() => {
  const K = 0.02; // unités du plateau (0 à 1000) vers le monde 3D
  let T = null, state = 'off', R, scene, cam, wrap = null, canvas, sun, W = 0, H = 0, raf = 0, last = 0, clock = 0, slow = 0, mobile = false;
  let view = null, api = {}, toks = {}, zits, chests, flags, arrows, routes, targets, traps, gardens, sea, flies, dice = [], puffs = [], flash = 0, shake = 0, hazLight, crystal, kingRing;
  const focus = { x: 0, z: 0, k: 1 }, now3 = { x: 0, z: 0, k: 1, yaw: 0 }; let hot = 0, ov = 0, seenAt = 0; let yaw = 0, zoom = 1, holdUntil = 0;
  const pos = i => i === CZG.CASTLE ? [0, 2.15] : [(CZG.NODES[i].x - 500) * K, (CZG.NODES[i].y - 500) * K];

  // Assemble plein de formes colorées en un seul objet (rapide, même sur téléphone)
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.m = [new T.Matrix4()]; }
    at(x, y, z, ry, s, fn) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s, s, s)); this.m.push(this.m[this.m.length - 1].clone().multiply(m)); fn(this); this.m.pop(); }
    add(g, col, x = 0, y = 0, z = 0, o = {}) {
      const s = o.s || [1, 1, 1], m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(...(typeof s === 'number' ? [s, s, s] : s)));
      m.premultiply(this.m[this.m.length - 1]);
      let q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); if (!o.smooth) { q.deleteAttribute('normal'); q.computeVertexNormals(); }
      const a = q.attributes.position.array, b = q.attributes.normal.array, c = new T.Color(col), j = o.jit || 0;
      for (let i = 0; i < a.length; i++) { this.p.push(a[i]); this.n.push(b[i]); }
      for (let i = 0; i < a.length / 3; i += 3) { const d = 1 + (Math.random() - .5) * j; for (let k = 0; k < 3; k++) this.c.push(c.r * d, c.g * d, c.b * d); }
      return this;
    }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return g; }
    mesh(mat, shadow = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
  }
  let G = null, M = null;
  const shapes = () => { const c = {}; const memo = (k, f) => c[k] || (c[k] = f()); return {
    box: (w, h, d) => memo('b' + [w, h, d], () => new T.BoxGeometry(w, h, d)), cyl: (a, b, h, s = 12) => memo('c' + [a, b, h, s], () => new T.CylinderGeometry(a, b, h, s)),
    cone: (r, h, s = 12) => memo('k' + [r, h, s], () => new T.ConeGeometry(r, h, s)), sph: (r, s = 14) => memo('s' + [r, s], () => new T.SphereGeometry(r, s, Math.round(s * .7))),
    ico: (r, d = 0) => memo('i' + [r, d], () => new T.IcosahedronGeometry(r, d)), tor: (r, t, a = Math.PI * 2, s = 22) => memo('t' + [r, t, a, s], () => new T.TorusGeometry(r, t, 8, s, a)) }; };

  // ----- Textures dessinées -----
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  let glowTex;
  function glow(col, s, x, y, z, o = .8) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); return m; }
  function label(txt, big) {
    const f = big ? 60 : 46, c = document.createElement('canvas').getContext('2d'); c.font = `900 ${f}px Nunito,system-ui,sans-serif`; const w = Math.ceil(c.measureText(txt).width) + 52, h = f + 34;
    const t = tex(w, h, x => { x.font = `900 ${f}px Nunito,system-ui,sans-serif`; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2); x.fillStyle = big ? '#4a1c08ee' : '#1d0d38e6'; x.fill(); x.lineWidth = 5; x.strokeStyle = big ? '#ffd25a' : '#ffe9b0'; x.stroke(); x.fillStyle = big ? '#ffe27a' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })), k = (big ? .0088 : .0074) * (mobile ? 1.4 : 1); s.scale.set(w * k, h * k, 1); s.renderOrder = 20; return s;
  }
  function badge(txt, col, size = 1, fg = '#fff') {
    const t = tex(128, 128, x => { x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = fg; x.font = '900 66px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 70); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(size, size, 1); s.renderOrder = 22; return s;
  }

  // ----- Décor -----
  const tree = (b, x, z, s, c = '#3f8f3a') => b.at(x, 0, z, Math.random() * 6, s, b => { b.add(G.cyl(.07, .12, .5, 6), '#7a4a26', 0, .25, 0); b.add(G.ico(.36, 1), c, 0, .72, 0, { jit: .25, s: [1, .9, 1] }); b.add(G.ico(.26, 1), '#5fb04a', .2, .95, .08, { jit: .25 }); b.add(G.ico(.22, 1), '#347a35', -.22, .86, -.06, { jit: .25 }); });
  const palm = (b, x, z, s) => b.at(x, 0, z, Math.random() * 6, s, b => { for (let i = 0; i < 6; i++) b.add(G.cyl(.06, .08, .24, 6), i % 2 ? '#9a6b3a' : '#85592d', i * i * .012, .1 + i * .2, 0, { rz: -.08 * i }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; b.add(G.cone(.13, .85, 4), i % 2 ? '#3fa556' : '#2f8d4a', .33 + Math.cos(a) * .36, 1.22, Math.sin(a) * .36, { ry: -a, rz: -1.95, s: [1, 1, .4] }); } b.add(G.sph(.08, 6), '#6b3f1d', .36, 1.12, .08); });
  const rock = (b, x, z, s, c = '#8d8798') => b.at(x, 0, z, Math.random() * 6, s, b => { b.add(G.ico(.35), c, 0, .15, 0, { jit: .3, s: [1.2, .8, 1] }); b.add(G.ico(.2), '#aaa4b4', .32, .08, .12, { jit: .3 }); });
  const roof = (b, w, h, c, y, x = 0, z = 0) => b.add(G.cone(w * .72, h, 4), c, x, y + h / 2, z, { ry: Math.PI / 4 });
  const win = (g, x, y, z, w = .13, h = .18) => g.add(G.box(w, h, .03), '#ffd67a', x, y, z);
  const flag = (b, x, y, z, c, h = .7) => { b.add(G.cyl(.02, .02, h, 5), '#5a3a1c', x, y + h / 2, z); b.add(G.box(.34, .2, .02), c, x + .18, y + h - .12, z); };
  // b : formes éclairées ; g : parties lumineuses
  const BUILD = {
    porte(b, g) { [[-.55, 0, .62, '#e4593a'], [.5, .1, .55, '#d9793a']].forEach(([x, z, h, c]) => { b.add(G.box(.66, h, .6), '#f7e3bb', x, h / 2, z); roof(b, .95, .5, c, h, x, z); b.add(G.box(.16, .28, .04), '#6b3a16', x, .14, z + .31); win(g, x - .2, .4, z + .31, .12, .13); win(g, x + .2, .4, z + .31, .12, .13); b.add(G.box(.12, .35, .12), '#a8674a', x + .22, h + .35, z - .1); }); flag(b, 0, 0, .1, '#ffd25a', 1.35); },
    jardin(b) { [[-.5, 0, .95], [.45, -.15, 1.1], [0, .28, .8]].forEach(([x, z, s]) => { tree(b, x, z, s, '#6fa53a'); for (let i = 0; i < 7; i++) { const a = i * 2.4; b.add(G.sph(.06, 7), '#c5e84a', x + Math.cos(a) * .36 * s, (.62 + (i % 3) * .13) * s, z + Math.sin(a) * .36 * s, { smooth: 1, s: [1, 1.3, 1] }); } }); for (let i = -4; i <= 4; i++) b.add(G.box(.07, .26, .05), '#fff3d6', i * .22, .13, .62); b.add(G.box(1.9, .05, .04), '#fff3d6', 0, .18, .62); },
    brigands(b, g) { b.add(G.cone(.62, 1.05, 6), '#a62b2b', -.15, .52, -.1, { jit: .15 }); b.add(G.cone(.24, .6, 3), '#1c0d14', -.12, .3, .36, { ry: Math.PI / 6 }); flag(b, -.15, .95, -.1, '#1a1222', .5); b.add(G.box(.28, .28, .28), '#a36a32', .58, .14, -.1, { ry: .4 }); b.add(G.box(.22, .22, .22), '#bb7f40', .56, .39, -.1, { ry: .9 }); for (let i = 0; i < 3; i++) b.add(G.cyl(.04, .04, .4, 5), '#5a3418', .5, .05, .42, { rz: 1.4, ry: i * 1.05 }); g.add(G.cone(.13, .34, 6), '#ff9a2e', .5, .2, .42); g.add(G.cone(.07, .22, 6), '#ffe27a', .5, .17, .47); },
    boutique(b, g) { b.add(G.box(1.15, .8, .6), '#ffeccb', 0, .4, -.15); b.add(G.box(1.25, .1, .7), '#2c6fae', 0, .85, -.15); for (let i = 0; i < 7; i++) b.add(G.box(.19, .05, .52), i % 2 ? '#fff' : '#ef3f52', (i - 3) * .19, .68, .34, { rx: .45 }); b.add(G.box(1.1, .3, .2), '#a8692f', 0, .15, .36); ['#ff5d5d', '#5dc8ff', '#c5e84a', '#ffd23f'].forEach((c, i) => b.add(G.sph(.08, 8), c, -.36 + i * .24, .37, .38, { smooth: 1 })); g.add(G.box(.5, .22, .03), '#ffe27a', 0, 1.02, .1); b.add(G.box(.62, .32, .05), '#7a3b14', 0, 1.02, .07); },
    monstre(b, g) { [[0, .42, -.2, .72], [-.52, .28, 0, .48], [.52, .3, 0, .5], [0, .85, -.25, .45]].forEach(([x, y, z, r]) => b.add(G.ico(r, 1), '#6a5b8f', x, y, z, { jit: .3 })); b.add(G.sph(.38, 12), '#120a22', 0, .34, .24, { s: [1, 1, .7] }); g.add(G.sph(.07, 8), '#ff5a3c', -.13, .42, .5); g.add(G.sph(.07, 8), '#ff5a3c', .13, .42, .5); for (let i = -2; i <= 2; i++) b.add(G.cone(.05, .15, 4), '#fff6dd', i * .12, .62 - Math.abs(i) * .04, .47, { rx: Math.PI }); b.add(G.cyl(.03, .03, .3, 5), '#f5ead0', .55, .05, .5, { rz: 1.5, ry: .5 }); },
    defi(b) { b.add(G.cyl(.04, .05, 1, 5), '#7a4a22', -.25, .45, -.1, { rz: -.2 }); b.add(G.cyl(.04, .05, 1, 5), '#7a4a22', .25, .45, -.1, { rz: .2 }); [[.5, '#fff', 0], [.38, '#ef3f52', .02], [.25, '#fff', .04], [.12, '#ffd23f', .06]].forEach(([r, c, z]) => b.add(G.cyl(r, r, .08, 20), c, 0, .78, z, { rx: Math.PI / 2 - .12 })); b.add(G.cyl(.018, .018, .6, 5), '#4a2c12', .1, .86, .32, { rx: 1.3 }); b.add(G.box(.14, .02, .14), '#3fa7ff', .1, .95, .6, { rx: -.3 }); flag(b, -.62, 0, 0, '#ff9f2e'); flag(b, .55, 0, 0, '#ff9f2e'); },
    colisee(b, g) { b.add(G.cyl(.95, 1, .1, 24), '#d9b67c', 0, .05, 0); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, two = Math.sin(a) < .35; for (let f = 0; f < (two ? 2 : 1); f++) { b.add(G.box(.11, .42, .15), '#f3d9a4', Math.cos(a) * .86, .3 + f * .5, Math.sin(a) * .86, { ry: -a }); b.add(G.box(.13, .1, .34), '#e0bc80', Math.cos(a) * .86, .55 + f * .5, Math.sin(a) * .86, { ry: -a }); } } b.add(G.cyl(.62, .62, .06, 20), '#f7e6b8', 0, .1, 0); g.add(G.cone(.07, .2, 6), '#ff9a2e', -.3, .24, .2); g.add(G.cone(.07, .2, 6), '#ff9a2e', .3, .24, .2); },
    mystere(b) { for (let i = 0; i < 6; i++) rock(b, Math.cos(i * 1.05) * .5, Math.sin(i * 1.05) * .5, .5, '#7a4f9a'); },
    fontaine(b, g) { b.add(G.cyl(.78, .85, .26, 18), '#e9eef6', 0, .13, 0); g.add(G.cyl(.68, .68, .03, 18), '#58d6f5', 0, .27, 0); b.add(G.cyl(.09, .14, .6, 8), '#d5dde9', 0, .5, 0); b.add(G.cyl(.36, .14, .14, 14), '#e9eef6', 0, .82, 0); g.add(G.cyl(.3, .3, .03, 14), '#8df0ff', 0, .9, 0); for (let i = 0; i < 6; i++) g.add(G.sph(.05, 6), '#c9fbff', Math.cos(i * 1.05) * .42, .62, Math.sin(i * 1.05) * .42, { s: [1, 2.8, 1] }); },
    bar(b, g) { b.add(G.box(1.05, .7, .7), '#8a4f28', 0, .35, -.12); b.add(G.box(1.12, .06, .76), '#5e3315', 0, .72, -.12); roof(b, 1.35, .6, '#3b7f7a', .74, 0, -.12); b.add(G.box(.22, .42, .04), '#3d1f0c', 0, .21, .25); win(g, -.33, .38, .25, .2, .2); win(g, .33, .38, .25, .2, .2); b.add(G.cyl(.18, .18, .34, 10), '#a8692f', .72, .17, .15); b.add(G.cyl(.19, .19, .05, 10), '#4a4a55', .72, .17, .15); g.add(G.cyl(.13, .11, .28, 10), '#ffc53d', -.62, 1.02, .2); b.add(G.sph(.14, 8), '#fff', -.62, 1.18, .2, { s: [1, .5, 1] }); b.add(G.cyl(.03, .03, .95, 5), '#5e3315', -.62, .45, .2); },
    taniere(b, g) { [[0, .5, -.2, .8], [-.62, .32, -.05, .5], [.62, .32, -.05, .5]].forEach(([x, y, z, r]) => b.add(G.ico(r, 1), '#45246b', x, y, z, { jit: .3 })); b.add(G.sph(.46, 12), '#0b0316', 0, .38, .28, { s: [1, 1, .65] }); g.add(G.sph(.1, 8), '#ffe14d', -.2, .78, .52, { s: [1.3, .8, .5] }); g.add(G.sph(.1, 8), '#ffe14d', .2, .78, .52, { s: [1.3, .8, .5] }); for (let i = -3; i <= 3; i++) b.add(G.cone(.06, .22, 4), '#fff', i * .12, .58 - i * i * .012, .56, { rx: Math.PI }); [-1, 1].forEach(s => b.add(G.cone(.16, .75, 7), '#f2dfb8', s * .55, 1.2, -.2, { rz: -s * .45 })); },
  };
  function castle(b, g) {
    b.add(G.cyl(1.75, 1.95, .3, 8), '#b9a58c', 0, .15, 0, { jit: .12 });
    b.add(G.box(1.9, .95, 1.5), '#f4e4c4', 0, .75, -.1, { jit: .06 }); b.add(G.box(.95, 1.7, .9), '#fff0d2', 0, 1.35, -.2, { jit: .06 });
    [[-1.05, .65], [1.05, .65], [-1.05, -.85], [1.05, -.85]].forEach(([x, z]) => { b.add(G.cyl(.34, .4, 1.6, 10), '#ead6b0', x, 1.05, z, { jit: .08 }); b.add(G.cyl(.42, .36, .16, 10), '#fff0d2', x, 1.9, z); win(g, x, 1.35, z + .36, .12, .26); });
    for (let i = -3; i <= 3; i++) b.add(G.box(.16, .16, .12), '#fff0d2', i * .27, 1.3, .62);
    b.add(G.box(.52, .72, .1), '#6b3a16', 0, .6, .67); b.add(G.cyl(.26, .26, .1, 14), '#6b3a16', 0, .95, .67, { rx: Math.PI / 2 }); b.add(G.box(.62, .1, .5), '#c9b08a', 0, .28, .95);
    win(g, -.22, 1.75, .27, .15, .3); win(g, .22, 1.75, .27, .15, .3); win(g, -.62, .85, .66, .15, .26); win(g, .62, .85, .66, .15, .26);
  }
  function castleRoofs(b) { [[-1.05, .65], [1.05, .65], [-1.05, -.85], [1.05, -.85]].forEach(([x, z]) => { b.add(G.cone(.5, .85, 10), '#fff', x, 2.4, z); b.add(G.box(.3, .17, .02), '#fff', x + .16, 3, z); }); b.add(G.cone(.82, 1.15, 4), '#fff', 0, 2.77, -.2, { ry: Math.PI / 4 }); b.add(G.box(.5, .28, .02), '#fff', .26, 3.62, -.2); }

  // ----- Personnages -----
  function hunter(col, tag) {
    const g = new T.Group(), b = new Kit(), dark = new T.Color(col).multiplyScalar(.55).getStyle();
    b.add(G.cyl(.09, .1, .24, 8), '#4a2f1a', -.12, .12, 0); b.add(G.cyl(.09, .1, .24, 8), '#4a2f1a', .12, .12, 0);
    b.add(G.cyl(.2, .32, .5, 14), col, 0, .45, 0, { smooth: 1 }); b.add(G.cyl(.31, .33, .07, 14), '#ffd25a', 0, .29, 0); b.add(G.cone(.36, .62, 12), dark, 0, .47, -.09, { s: [1, 1, .8] });
    b.add(G.sph(.27, 18), '#ffd9b0', 0, .88, 0, { smooth: 1 }); b.add(G.sph(.045, 8), '#22130a', -.1, .9, .25); b.add(G.sph(.045, 8), '#22130a', .1, .9, .25); b.add(G.sph(.05, 8), '#ff9f8a', -.17, .82, .21); b.add(G.sph(.05, 8), '#ff9f8a', .17, .82, .21);
    b.add(G.cyl(.46, .46, .05, 20), col, 0, 1.03, 0, { smooth: 0 }); b.add(G.cyl(.22, .28, .24, 16), col, 0, 1.16, 0); b.add(G.cyl(.285, .285, .06, 16), '#fff3d6', 0, 1.08, 0); b.add(G.cone(.05, .3, 5), '#fff', .24, 1.28, 0, { rz: -.4 });
    b.add(G.sph(.08, 8), '#ffd9b0', -.32, .48, .08); b.add(G.sph(.08, 8), '#ffd9b0', .32, .48, .08); b.add(G.cyl(.025, .025, .8, 5), '#8a5a2b', .36, .5, .1); b.add(G.cone(.07, .16, 4), '#dfe8f0', .36, .96, .1); b.add(G.sph(.17, 10), '#7ea82c', 0, .52, -.32, { smooth: 1, s: [1, 1.2, .8] });
    const m = b.mesh(M.lit), body = new T.Group(); body.add(m); g.add(body); g.body = body;
    const s = badge(tag, col, mobile ? 1.05 : .74); s.position.y = 2.35; g.add(s); g.tag = s;
    const c = new Kit(); c.add(G.cyl(.2, .17, .12, 8), '#ffd25a', 0, 1.4, 0); for (let i = 0; i < 5; i++) c.add(G.cone(.05, .16, 4), '#ffd25a', Math.cos(i * 1.257) * .18, 1.52, Math.sin(i * 1.257) * .18); g.crown = c.mesh(M.gold); body.add(g.crown);
    const st = new Kit(); for (let i = 0; i < 4; i++) st.add(G.ico(.07), '#ffe14d', Math.cos(i * 1.57) * .4, 0, Math.sin(i * 1.57) * .4); g.stars = st.mesh(M.glow, false); g.stars.position.y = 1.85; g.add(g.stars);
    const aura = new T.Mesh(new T.RingGeometry(.5, .66, 32), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false })); aura.rotation.x = -Math.PI / 2; aura.position.y = .17; g.add(aura); g.aura = aura;
    return g;
  }
  function haz() {
    const g = new T.Group(), b = new Kit(), l = new Kit();
    b.add(G.ico(.62, 2), '#5a2399', 0, .78, 0, { jit: .35, s: [1.05, 1.1, .92] });
    for (let i = 0; i < 46; i++) { const a = i * 2.4, y = 1 - i / 46 * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)); if (Math.sin(a) * r > .5 && y > -.4) continue; b.add(G.cone(.12, .34, 4), i % 3 ? '#4a1a86' : '#7a3fc4', Math.cos(a) * r * .62, .78 + y * .62, Math.sin(a) * r * .54, { rz: -Math.cos(a) * r * 1.5, rx: Math.sin(a) * r * 1.5 + (y < 0 ? .7 : 0) }); }
    [-1, 1].forEach(s => { b.add(G.cone(.15, .42, 8), '#f2dfb8', s * .4, 1.42, 0, { rz: -s * .55 }); b.add(G.cone(.09, .36, 8), '#fff6dd', s * .58, 1.68, 0, { rz: -s * .05 }); b.add(G.sph(.17, 8), '#4a1a86', s * .72, .6, .22, { s: [.9, 1.4, .9] }); for (let i = -1; i < 2; i++) b.add(G.cone(.045, .18, 4), '#fff', s * .74 + i * .08, .36, .32, { rx: Math.PI }); b.add(G.sph(.2, 8), '#3b1270', s * .28, .14, .1, { s: [1, .7, 1.4] }); l.add(G.sph(.17, 12), '#ffe14d', s * .22, .98, .47, { s: [1.1, .85, .6], rz: s * .35 }); b.add(G.sph(.065, 8), '#1a0630', s * .19, .97, .585); b.add(G.box(.34, .08, .1), '#2a0a52', s * .23, 1.14, .52, { rz: s * .45 }); });
    b.add(G.sph(.34, 14), '#1a0416', 0, .62, .36, { s: [1.1, .62, .75] }); for (let i = -3; i <= 3; i++) { b.add(G.cone(.052, .16, 4), '#fff', i * .1, .74 - i * i * .008, .585 - i * i * .013, { rx: Math.PI }); if (i % 2) b.add(G.cone(.045, .13, 4), '#fff', i * .1, .5 + i * i * .006, .56 - i * i * .013); } b.add(G.sph(.14, 8), '#ff5a7a', 0, .5, .54, { s: [1, .4, .8] });
    const body = new T.Group(); body.add(b.mesh(M.lit), l.mesh(M.glow, false)); g.add(body); g.body = body; body.scale.setScalar(1.18);
    g.add(glow('#a03cff', 3.6, 0, .7, -.1, .55)); hazLight = new T.PointLight('#b050ff', 9, 6, 1.6); hazLight.position.set(0, 1.4, .8); g.add(hazLight);
    const aura = new T.Mesh(new T.RingGeometry(.66, .84, 32), new T.MeshBasicMaterial({ color: '#c44dff', transparent: true, opacity: .8, depthWrite: false })); aura.rotation.x = -Math.PI / 2; aura.position.y = .17; g.add(aura); g.aura = aura;
    return g;
  }

  function build() {
    G = shapes(); glowTex = tex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffff99'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    M = { lit: new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), gold: new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35, emissive: '#6a4300', emissiveIntensity: .5 }), shiny: new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#ddffaa' }) };
    scene = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, 1, 160);
    scene.add(new T.HemisphereLight('#c9b6ff', '#7fa04a', 1.55));
    sun = new T.DirectionalLight('#ffdca0', 3.1); sun.position.set(-11, 17, 9); sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun);
    const rim = new T.DirectionalLight('#ff6fae', .9); rim.position.set(12, 6, -12); scene.add(rim);
    // La mer : dégradé, vagues et écume autour de l'île
    sea = new T.Mesh(new T.CircleGeometry(70, 48), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float t;
      float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(p),a=atan(p.y,p.x);float w=n(p*.9+vec2(t*.35,t*.2))+.5*n(p*2.1-vec2(t*.3,t*.4));
      vec3 c=mix(vec3(.16,.78,.80),vec3(.05,.36,.62),smoothstep(11.,16.,r));c=mix(c,vec3(.17,.10,.40),smoothstep(14.,30.,r+w*2.));c=mix(c,vec3(.93,.42,.45),smoothstep(6.,34.,p.y)*.55);
      float cr=abs(n(p*vec2(.7,1.6)+vec2(t*.25,-t*.35))-.5);c+=smoothstep(.035,0.,cr)*n(p*.5+t*.1)*vec3(.16,.2,.22);c+=smoothstep(1.3,1.45,n(p*3.+t*.6)+.5*n(p*7.-t*.8))*vec3(.8,.75,.6);
      float e=11.75+.22*sin(a*9.+t*.6)+.2*n(vec2(a*7.,t*.5));float f=smoothstep(.22,0.,abs(r-e-.25*sin(t*.9)))+.55*smoothstep(.12,0.,abs(r-e-.95-.3*sin(t*.9+1.)));c=mix(c,vec3(1.),clamp(f,0.,1.)*.85);
      gl_FragColor=vec4(c,1.);}` })); sea.rotation.x = -Math.PI / 2; sea.position.y = -.62; scene.add(sea);
    const b = new Kit(), g = new Kit();
    // L'île : plage, falaise, prairie en facettes
    b.add(G.cyl(11.15, 11.9, .5, 60), '#f4d99a', 0, -.5, 0, { jit: .06 }); b.add(G.cyl(10.72, 11.05, .45, 54), '#c08a50', 0, -.2, 0, { jit: .14 });
    const gr = (r0, r1, n, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, a2 = (i + 1) / n * 6.2832, q = new T.BufferGeometry(), P = (r, a) => [Math.cos(a) * r, .03, Math.sin(a) * r]; q.setAttribute('position', new T.Float32BufferAttribute([...P(r0, a), ...P(r1, a2), ...P(r1, a), ...P(r0, a), ...P(r0, a2), ...P(r1, a2)], 3)); q.setAttribute('normal', new T.Float32BufferAttribute(Array(18).fill(0), 3)); b.add(q, c, 0, 0, 0, { jit: .2 }); } };
    [[0, 2.4, 14, '#9ccb52'], [2.4, 4.7, 30, '#8cc34a'], [4.7, 6.6, 40, '#6fb043'], [6.6, 8.6, 54, '#7dbb47'], [8.6, 10.75, 64, '#8fc750']].forEach(x => gr(...x));
    b.add(new T.TorusGeometry(10.72, .12, 6, 60), '#a5d65c', 0, -.02, 0, { rx: Math.PI / 2, jit: .15 });
    // Les routes pavées
    const flat = (r0, r1, y, c) => b.add(new T.RingGeometry(r0, r1, 96), c, 0, y, 0, { rx: -Math.PI / 2, jit: .08 });
    [[8.64, .46], [4.72, .42]].forEach(([r, w]) => { flat(r - w - .08, r + w + .08, .05, '#8a5c30'); flat(r - w, r + w, .07, '#eccb8c'); });
    const N = CZG.NODES, W3 = i => [(N[i].x - 500) * K, (N[i].y - 500) * K];
    const road = (i, j) => { const [x, z] = W3(i), [x2, z2] = W3(j), L = Math.hypot(x2 - x, z2 - z), a = -Math.atan2(z2 - z, x2 - x); b.add(G.box(L, .02, .92), '#8a5c30', (x + x2) / 2, .055, (z + z2) / 2, { ry: a }); b.add(G.box(L, .02, .76), '#eccb8c', (x + x2) / 2, .075, (z + z2) / 2, { ry: a, jit: .05 }); };
    N.forEach((n, i) => n.to.forEach(j => { if (i >= 36 || j >= 36) road(i, j); }));
    N.forEach((n, i) => n.to.forEach(j => { const [x, z] = W3(i), [x2, z2] = W3(j); for (let k = 0; k < 9; k++) { const t = Math.random(), px = x + (x2 - x) * t + (Math.random() - .5) * .6, pz = z + (z2 - z) * t + (Math.random() - .5) * .6; b.add(G.cyl(.1, .11, .03, 6), Math.random() < .5 ? '#d9b271' : '#f7dfa8', px, .09, pz, { ry: k, s: [1 + Math.random() * .5, 1, 1] }); } }));
    // Les cases
    const pick = new T.Group(); api.pick = pick;
    N.forEach((n, i) => {
      const [x, z] = i === CZG.CASTLE ? [0, 0] : W3(i), big = n.k !== 'chemin';
      if (i !== CZG.CASTLE) { b.add(G.cyl(big ? .74 : .55, big ? .8 : .6, .16, 24), big ? '#fff4d4' : '#a87a45', x, .1, z); b.add(G.cyl(big ? .62 : .46, big ? .62 : .46, .05, 24), big ? CZ.FILL[n.k] : '#ffe9b8', x, .185, z); if (big) b.add(G.tor(.62, .045), '#ffd25a', x, .205, z, { rx: Math.PI / 2, smooth: 1 }); }
      const h = new T.Mesh(G.cyl(i === CZG.CASTLE ? 2 : .95, i === CZG.CASTLE ? 2 : .95, i === CZG.CASTLE ? 3 : .8, 8), new T.MeshBasicMaterial({ visible: false })); h.position.set(x, i === CZG.CASTLE ? 1.4 : .3, z); h.userData.n = i; pick.add(h);
      if (!BUILD[n.k]) return;
      // Le bâtiment se dresse derrière sa case, tourné vers la caméra
      const out = i < 24, a = Math.atan2(x, z), r = Math.hypot(x, z), a2 = i === CZG.LAIR ? a + .33 : a, r2 = out ? 10.02 : 6.02, bx = Math.sin(a2) * r2, bz = Math.cos(a2) * r2, s = n.k === 'colisee' ? .8 : out ? .82 : .72;
      b.at(bx, .04, bz, Math.max(-.6, Math.min(.6, -bx * .06)), s, q => { g.m.push(q.m[q.m.length - 1]); BUILD[n.k](q, g); g.m.pop(); });
      const hb = new T.Mesh(G.cyl(.8, .8, 1.6, 8), new T.MeshBasicMaterial({ visible: false })); hb.position.set(bx, .7, bz); hb.userData.n = i; pick.add(hb);
      const l = label(CZ.LABEL[n.k]); l.position.set(bx, n.k === 'colisee' ? 1.45 : n.k === 'taniere' ? 1.75 : 1.62, bz); scene.add(l);
      const gl = { brigands: ['#ff8a2e', .42, .5, .3], monstre: ['#ff4a2e', .35, .35, .2], taniere: ['#a03cff', .6, .4, .3], fontaine: ['#7feaff', .7, 0, 0], bar: ['#ffb03d', .45, 0, .4], colisee: ['#ff9a2e', .3, 0, 0], boutique: ['#ffe27a', .8, 0, .2] }[n.k];
      if (gl) scene.add(glow(gl[0], 1.9, bx + gl[2] * s, gl[1], bz + gl[3] * s, .5));
      if (n.k === 'mystere') { const c = new T.Mesh(new T.OctahedronGeometry(.42), new T.MeshStandardMaterial({ color: '#ff7ae0', emissive: '#c02aa0', emissiveIntensity: .9, roughness: .15, flatShading: true })); c.scale.y = 1.5; c.position.set(bx, .8, bz); c.castShadow = true; scene.add(c); (crystal = crystal || []).push(c); scene.add(glow('#ff6fe0', 2.6, bx, .8, bz, .6)); }
    });
    scene.add(pick); b.at(0, 0, 0, 0, .95, q => { g.m.push(q.m[q.m.length - 1]); castle(q, g); g.m.pop(); });
    const rf = new Kit(); rf.at(0, 0, 0, 0, .95, castleRoofs); flags = rf.mesh(new T.MeshStandardMaterial({ color: '#e2552a', roughness: .6 })); scene.add(flags); scene.add(glow('#ffcf6a', 6, 0, 1.3, .7, .35));
    const cl = label('Château de Majin', true); cl.position.set(0, 4.75, 0); scene.add(cl);
    kingRing = new T.Mesh(new T.RingGeometry(1.95, 2.12, 48), new T.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: .8, depthWrite: false })); kingRing.rotation.x = -Math.PI / 2; kingRing.position.y = .1; scene.add(kingRing);
    // Le roi Majin veille devant son château
    const kg = new Kit(); kg.add(G.cyl(.18, .36, .62, 14), '#c4283c', 0, .4, 0, { smooth: 1 }); kg.add(G.cyl(.37, .39, .1, 14), '#fff', 0, .1, 0); kg.add(G.sph(.25, 16), '#e9b98a', 0, .86, 0, { smooth: 1 }); kg.add(G.sph(.2, 10), '#3a2113', 0, .76, .09, { s: [1, .9, .9] }); kg.add(G.sph(.035, 6), '#1c0d05', -.09, .92, .23); kg.add(G.sph(.035, 6), '#1c0d05', .09, .92, .23); kg.add(G.cyl(.25, .22, .13, 10), '#ffd25a', 0, 1.1, 0); for (let i = 0; i < 6; i++) kg.add(G.cone(.055, .18, 4), '#ffd25a', Math.cos(i * 1.047) * .21, 1.22, Math.sin(i * 1.047) * .21); kg.add(G.cyl(.025, .025, .95, 6), '#ffd25a', .36, .5, .08); kg.add(G.sph(.08, 8), '#ff3b5c', .36, 1.02, .08);
    const king = kg.mesh(M.lit); king.position.set(0, 1.28, .5); king.scale.setScalar(.95); scene.add(king); api.king = king;
    // Végétation, lanternes, barques
    const clear = (x, z, d) => N.every((n, i) => { const [a, c] = i === CZG.CASTLE ? [0, 0] : W3(i); return Math.hypot(a - x, c - z) > d; });
    let k = 0; for (let t = 0; t < 1500 && k < 85; t++) { const a = Math.random() * 6.283, r = 2.9 + Math.random() * 5.2, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(r - 4.72) < .85 || Math.abs(r - 8.64) < .9 || Math.abs(Math.sin(a * 3)) * r / 3 < .75 || (r < 4.6 && Math.abs(Math.cos(a * 3)) * r / 3 < .55) || !clear(x, z, 1.05)) continue; if (r > 5 && r < 7.1 && Math.abs(Math.cos(a * 3)) * r / 3 < .95) continue; k++; const q = Math.random(); if (q < .55) tree(b, x, z, .55 + Math.random() * .4, ['#3f8f3a', '#2f8045', '#58a33c'][k % 3]); else if (q < .7) rock(b, x, z, .5 + Math.random() * .4); else for (let i = 0; i < 4; i++) { const fx = x + Math.random() * .5, fz = z + Math.random() * .5; b.add(G.cyl(.015, .015, .16, 4), '#3f8f3a', fx, .1, fz); b.add(G.ico(.07), ['#ff7ab8', '#ffe14d', '#fff', '#b98aff'][i], fx, .21, fz); } }
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 6.283; if (i % 3 === 1) palm(b, Math.sin(a) * 10.45, Math.cos(a) * 10.45, .8 + Math.random() * .3); if (i % 3 === 0) { const x = Math.sin(a) * 7.75, z = Math.cos(a) * 7.75; b.add(G.cyl(.03, .045, .7, 6), '#3a2a3f', x, .38, z); b.add(G.cone(.13, .1, 6), '#3a2a3f', x, .85, z); g.add(G.box(.13, .15, .13), '#ffd67a', x, .73, z); scene.add(glow('#ffbe55', 1.3, x, .74, z, .6)); } }
    [[13.5, 5, .7], [-14, -4, 2.4], [-13, 8, 1.2]].forEach(([x, z, a]) => b.at(x, -.6, z, a, 1.1, b => { b.add(G.cyl(.5, .3, .3, 8), '#9a5a2b', 0, .1, 0, { s: [2, 1, 1] }); b.add(G.cyl(.03, .03, 1.5, 5), '#5a3418', 0, .9, 0); b.add(G.cone(.6, 1.2, 3), '#fff3d6', .25, .95, 0, { s: [.8, 1, .1] }); }));
    scene.add(b.mesh(M.lit), g.mesh(M.glow, false));
    // Zitoun posés sur les routes
    const z = new Kit(); z.add(G.sph(.17, 16), '#9ed02a', 0, 0, 0, { smooth: 1, s: [1, 1.28, 1] }); z.add(G.sph(.026, 6), '#1d2b08', -.055, .02, .165); z.add(G.sph(.026, 6), '#1d2b08', .055, .02, .165); z.add(G.sph(.05, 8), '#f4ffd0', -.07, .11, .115); z.add(G.cone(.07, .22, 4), '#4cb535', .09, .27, 0, { rz: -.9, s: [1, 1, .4] }); z.add(G.cyl(.015, .015, .1, 5), '#6b4a22', 0, .25, 0);
    zits = new T.InstancedMesh(z.geo(), M.shiny, 90); zits.castShadow = true; zits.frustumCulled = false; zits.count = 0; scene.add(zits);
    const ar = new T.Shape(); [[.24, 0], [-.12, .24], [-.03, 0], [-.12, -.24]].forEach(([x, y], i) => i ? ar.lineTo(x, y) : ar.moveTo(x, y)); const ag = new T.ShapeGeometry(ar); ag.rotateX(-Math.PI / 2); arrows = new T.InstancedMesh(ag, new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }), 80); arrows.list = [];
    N.forEach((n, i) => n.to.forEach(j => { const A = W3(i), B = W3(j), t = i === CZG.CASTLE ? .7 : j === CZG.CASTLE ? .35 : .5; arrows.list.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, -Math.atan2(B[1] - A[1], B[0] - A[0])]); })); arrows.count = arrows.list.length; arrows.frustumCulled = false; scene.add(arrows);
    routes = new T.Group(); targets = new T.Group(); chests = new T.Group(); traps = new T.Group(); gardens = new T.Group(); scene.add(routes, targets, chests, traps, gardens);
    const fp = []; for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, r = Math.random() * 11; fp.push(Math.sin(a) * r, .5 + Math.random() * 2.6, Math.cos(a) * r); } const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); flies = new T.Points(fg, new T.PointsMaterial({ map: glowTex, color: '#ffe89a', size: .24, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); scene.add(flies);
    // Dés
    const D = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
    const face = n => new T.MeshStandardMaterial({ roughness: .35, map: tex(128, 128, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#e8c77a'; x.lineWidth = 10; x.strokeRect(0, 0, 128, 128); x.fillStyle = '#4c7a12'; D[n].forEach(([a, c]) => { x.beginPath(); x.arc(64 + a * 32, 64 + c * 32, 13, 0, 7); x.fill(); }); }), transparent: true });
    const mats = [3, 4, 1, 6, 2, 5].map(face); // +x -x +y -y +z -z
    for (let i = 0; i < 2; i++) { const d = new T.Mesh(G.box(1.25, 1.25, 1.25), mats); d.castShadow = true; d.visible = false; d.renderOrder = 5; scene.add(d); dice.push(d); }
  }
  const UP = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0] };

  // ----- Place des pions -----
  function spots(v) {
    const by = {}, out = {}; v.hunters.forEach(i => (by[v.pos[i]] = by[v.pos[i]] || []).push(i)); (by[v.hpos] = by[v.hpos] || []).push('h');
    for (const at in by) { const L = by[at], [x, z] = pos(+at); L.forEach((w, k) => { if (+at === CZG.CASTLE) { out[w] = [(k - (L.length - 1) / 2) * .85, 2.3]; return; } const a = k / L.length * 6.283 + .5, r = L.length > 1 ? (L.length > 3 ? .62 : .46) : 0; out[w] = [x + Math.sin(a) * r, z + Math.cos(a) * r]; }); }
    return out;
  }
  const empty = g => { while (g.children.length) { const c = g.children[0]; g.remove(c); if (c.userData.own) c.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== glowTex) o.material.map.dispose(); o.material.dispose(); } }); } };
  let sig = {};
  function sync(v) {
    view = v; if (state !== 'on') return;
    const S = spots(v), k = v.hunters.map(i => i + v.pl[i].n).join('|');
    if (sig.t !== k) { sig.t = k; for (const w in toks) scene.remove(toks[w]); toks = {}; v.hunters.forEach(i => { toks[i] = hunter(CZ.COL[i % CZ.COL.length], czTok(v, i)); }); toks.h = haz(); for (const w in toks) { const q = S[w]; toks[w].position.set(q[0], .2, q[1]); scene.add(toks[w]); } }
    for (const w in toks) { const t = toks[w]; t.goal = S[w]; if (w !== 'h') { t.crown.visible = v.king.k === 'joueur' && v.king.p === +w; t.stars.visible = v.hurt[w] > 0; t.hurt = v.hurt[w] > 0; } else t.sleep = v.hskip > 0; t.on = String(v.who) === w && v.ph !== 'over'; t.aura.visible = t.on; t.win = v.ph === 'over' && String(v.winner) === w; }
    const dk = v.drops.join() + v.chests; if (sig.d !== dk) { sig.d = dk; zits.list = []; v.drops.forEach((n, i) => { if (!n || v.chests.includes(i)) return; const [x, z] = pos(i); for (let j = 0; j < n; j++) { const a = j / n * 6.283, r = n > 1 ? .24 : 0; zits.list.push([x + Math.sin(a) * r, z + Math.cos(a) * r, i + j]); } }); zits.count = zits.list.length;
      empty(chests); v.chests.forEach(i => { const [x, z] = pos(i), c = new Kit(); c.add(G.box(.72, .36, .5), '#a35c1c', 0, .2, 0); c.add(G.cyl(.25, .25, .72, 10), '#c67a2c', 0, .38, 0, { rz: Math.PI / 2 }); [-.24, .24].forEach(q => c.add(G.box(.09, .52, .54), '#ffd25a', q, .3, 0)); c.add(G.box(.16, .18, .08), '#ffe27a', 0, .36, .27); const m = c.mesh(M.lit), o = new T.Group(); o.add(m, glow('#ffd25a', 2.2, 0, .5, 0, .7)); o.position.set(x, .2, z); o.i = i; chests.add(o); }); }
    const gk = JSON.stringify(v.garden); if (sig.g !== gk) { sig.g = gk; empty(gardens); for (const i in v.garden) { const [x, z] = pos(+i), s = badge(String(v.garden[i]), '#3f7a1c', mobile ? 1 : .7); s.userData.own = 1; s.position.set(x, .95, z); gardens.add(s); } }
    const tk = JSON.stringify(v.traps); if (sig.tr !== tk) { sig.tr = tk; empty(traps); v.traps.forEach(q => { const [x, z] = pos(q.at), c = new Kit(); c.add(G.tor(.34, .05), '#555566', 0, 0, 0, { rx: Math.PI / 2 }); for (let j = 0; j < 9; j++) c.add(G.cone(.05, .2, 4), '#c9cedd', Math.cos(j * .7) * .34, .1, Math.sin(j * .7) * .34); const m = c.mesh(M.lit); m.position.set(x, .25, z); traps.add(m); }); }
    const kc = v.king.k === 'haz' ? '#8a2fe0' : v.king.k === 'joueur' ? CZ.COL[v.king.p % CZ.COL.length] : '#e2552a'; flags.material.color.set(kc); kingRing.material.color.set(v.king.k === 'neutre' ? '#ffd25a' : kc);
    // Routes possibles : rubans lumineux numérotés
    const rt = czRoutes(v), rk = v.ph === 'move' ? v.rollId + ':' + rt.length + ':' + v.moves.length : ''; if (sig.r !== rk) {
      sig.r = rk; empty(routes); empty(targets);
      const from = pos(v.who === 'h' ? v.hpos : v.pos[v.who] ?? 0);
      rt.forEach((m, j) => { const pts = [from, ...m.path.map(pos)], w = .62 * (1 - j / (rt.length + 1)), kit = new Kit(), order = rt.length - j; for (let q = 0; q < pts.length - 1; q++) { const [x, z] = pts[q], [x2, z2] = pts[q + 1], L = Math.hypot(x2 - x, z2 - z); kit.add(G.box(1, .02, 1), '#fff', (x + x2) / 2, 0, (z + z2) / 2, { ry: -Math.atan2(z2 - z, x2 - x), s: [L + w * .5, 1, w] }); } const me3 = new T.Mesh(kit.geo(), new T.MeshBasicMaterial({ color: m.col, transparent: true, opacity: .92, toneMapped: false })); me3.position.y = .215 + (rt.length - order) * .012; me3.userData.own = 1; me3.k = m.k; routes.add(me3); }); hot = rt.length ? rt[0].k : 0;
      if (v.ph === 'move' && v.who === czMe(v)) v.moves.forEach(m => { const r = rt.find(q => q.to === m.to), prey = v.who === 'h' && czPrey(v, m.to) != null, c = r ? r.col : '#ffffff', [x, z] = pos(m.to), o = new T.Group(); const ring = new T.Mesh(new T.RingGeometry(.62, .86, 32), new T.MeshBasicMaterial({ color: prey ? '#ff2f55' : c, transparent: true, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .26; o.add(ring); if (r) { const s = badge(String(r.k), r.col, mobile ? 1.5 : 1.05); s.position.y = 1.5; o.add(s); o.b = s; o.k = r.k; const gl = glow(r.col, 2.8, 0, .4, 0, .6); o.add(gl); } o.position.set(x, 0, z); o.userData.own = 1; targets.add(o); });
    }
    if (v.ph === 'over') { const q = S[v.winner]; aim(q[0], q[1], .55, 9e9); } else if (v.ph === 'show' || v.ph === 'event') { const q = S[v.who]; if (q && clock > holdUntil) aim(q[0], q[1], .72); } else if (v.ph === 'roll' || v.ph === 'move' || v.ph === 'role') aim(0, 0, 1);
  }
  function aim(x, z, k, ms = 0) { focus.x = x * (1 - k) * 1.35; focus.z = z * (1 - k) * 1.35; focus.k = k; if (ms) holdUntil = clock + ms; }
  function walk(w) { const t = toks[w.w]; if (!t || state !== 'on') return; t.path = [w.from, ...w.path].map(pos); t.path[t.path.length - 1] = t.goal || t.path[t.path.length - 1]; t.path[0] = [t.position.x, t.position.z]; t.t0 = clock; const e = t.path[t.path.length - 1]; aim(e[0], e[1], .7); }
  function roll(v) { if (state !== 'on') return; dice.forEach((d, i) => { d.visible = i < v.length; if (!d.visible) return; d.t0 = clock; d.n = v[i]; d.off = v.length > 1 ? (i ? 1 : -1) : 0; d.spin = [8 + Math.random() * 5, 5 + Math.random() * 6, 6 + Math.random() * 5]; }); }
  function puff(x, y, z, cols, n = 14, sp = 1) { if (state !== 'on') return; for (let i = 0; i < n; i++) { const s = glow(cols[i % cols.length], .3 + Math.random() * .3, x, y, z, 1); s.v = [(Math.random() - .5) * 4 * sp, 2 + Math.random() * 3 * sp, (Math.random() - .5) * 4 * sp]; s.life = s.max = .7 + Math.random() * .5; scene.add(s); puffs.push(s); } }
  function burst(w, kind) { const t = toks[w]; if (!t) return; puff(t.position.x, 1, t.position.z, kind === 'up' ? ['#d9f07a', '#a5e02a', '#fff6b0'] : kind === 'win' ? ['#ff5d5d', '#ffd23f', '#5dc8ff', '#d9f07a', '#ff7ae0'] : ['#ff5a7a', '#c44dff'], kind === 'win' ? 60 : 14, kind === 'win' ? 1.6 : 1); }
  function attack(v) { const t = toks[v.hit.v]; if (!t || state !== 'on') return; aim(t.position.x, t.position.z, .42, 1900); shake = 1; flash = v.hit.block ? 0 : 1; puff(t.position.x, 1, t.position.z, v.hit.block ? ['#8df0ff', '#fff'] : ['#ff2f55', '#c44dff', '#ffe14d'], 34, 1.4); toks.h.bite = clock; }

  // ----- Boucle d'affichage -----
  function frame(ts) {
    raf = 0; if (!canvas.isConnected || $('#partyview').hidden || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    const real = last ? ts - last : 16, dt = Math.min(.05, real / 1000); last = ts; clock += Math.min(400, real);
    // Appareil trop lent : on allège l'image
    if (real > 45 && real < 400) { if (++slow === 50) { R.setPixelRatio(1); size(true); } if (slow === 130) { R.shadowMap.enabled = false; sun.castShadow = false; M.lit.needsUpdate = true; } } else if (slow > 0 && slow < 50) slow--;
    draw(dt);
  }
  function draw(dt) {
    const t = clock / 1000, o = new T.Object3D(), calm = reduce;
    sea.material.uniforms.t.value = calm ? 0 : t;
    zits.list && zits.list.forEach(([x, z, k], i) => { o.position.set(x, .5 + (calm ? 0 : Math.sin(t * 2.4 + k) * .06), z); o.rotation.set(0, calm ? 0 : Math.sin(t * 1.3 + k) * .6, 0); o.scale.setScalar(1.25); o.updateMatrix(); zits.setMatrixAt(i, o.matrix); }); zits.instanceMatrix.needsUpdate = true;
    arrows.list.forEach(([x, z, a], i) => { const f = calm ? 0 : ((t * .55 + i * .13) % 1 - .5) * .36; o.position.set(x + Math.cos(a) * f, .125, z - Math.sin(a) * f); o.rotation.set(0, a, 0); o.scale.setScalar(1); o.updateMatrix(); arrows.setMatrixAt(i, o.matrix); }); arrows.instanceMatrix.needsUpdate = true;
    chests.children.forEach(c => { c.rotation.y = Math.sin(t + c.i) * .25; c.position.y = .2 + Math.abs(Math.sin(t * 2 + c.i)) * .06; });
    (crystal || []).forEach((c, i) => { c.rotation.y = t * 1.2 + i; c.position.y = .85 + Math.sin(t * 1.6 + i) * .12; }); flies.rotation.y = t * .03; flies.material.opacity = .65 + Math.sin(t * 2) * .3; kingRing.material.opacity = .55 + Math.sin(t * 2.5) * .3; api.king.rotation.y = Math.sin(t * .7) * .35;
    targets.children.forEach((c, i) => { const h = c.k === hot, s = (h ? 1.18 : 1) + Math.sin(t * 5 + i) * .1, q = (mobile ? 1.5 : 1.05) * (h ? 1.35 : 1); c.children[0].scale.setScalar(s); if (c.b) { c.b.scale.set(q, q, 1); c.b.renderOrder = h ? 24 : 22; } if (c.b) c.b.position.y = 1.5 + Math.sin(t * 4 + i) * .1; }); routes.children.forEach((c, i) => { c.visible = routes.children.length < 4 || c.k === hot; c.material.opacity = .72 + Math.sin(t * 5 - i) * .22; });
    for (const w in toks) {
      const k = toks[w], b = k.body; let y = 0;
      if (k.path) { const per = 230, e = (clock - k.t0) / per, n = k.path.length - 1; if (e >= n) { k.position.set(k.path[n][0], .2, k.path[n][1]); k.path = null; puff(k.position.x, .3, k.position.z, ['#ffe9b8', '#fff'], 6, .5); } else { const i = Math.floor(e), f = e - i, [x, z] = k.path[i], [x2, z2] = k.path[i + 1]; k.position.x = x + (x2 - x) * f; k.position.z = z + (z2 - z) * f; y = Math.sin(f * Math.PI) * .55; const a = Math.atan2(x2 - x, z2 - z); let d = a - b.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); b.rotation.y += d * Math.min(1, dt * 14); } }
      else { if (k.goal) { k.position.x += (k.goal[0] - k.position.x) * Math.min(1, dt * 8); k.position.z += (k.goal[1] - k.position.z) * Math.min(1, dt * 8); } b.rotation.y += (0 - b.rotation.y) * Math.min(1, dt * 5); if (!calm && (k.on || k.win)) y = Math.abs(Math.sin(t * (k.win ? 7 : 4))) * (k.win ? .5 : .16); }
      const br = calm ? 1 : 1 + Math.sin(t * 3 + (w === 'h' ? 0 : +w)) * .025, base = w === 'h' ? 1.5 : 1.45; b.position.y = y; b.scale.set(base / Math.sqrt(br), base * br, base / Math.sqrt(br)); b.rotation.z = k.hurt ? Math.sin(t * 3) * .14 : k.sleep ? .5 : 0;
      if (k.stars && k.stars.visible) k.stars.rotation.y = t * 3; if (k.aura.visible) k.aura.scale.setScalar(1 + Math.sin(t * 5) * .1);
      if (w === 'h' && k.bite) { const q = (clock - k.bite) / 600; if (q < 1) b.scale.multiplyScalar(1 + Math.sin(q * Math.PI) * .55); else k.bite = 0; }
    }
    if (hazLight) hazLight.intensity = 8 + Math.sin(t * 6) * 2.5;
    dice.forEach((d, i) => { if (!d.visible) return; const e = (clock - d.t0) / 1000, f = Math.min(1, e / .95), g = 1 - Math.pow(1 - f, 3), u = UP[d.n]; d.position.set(d.off * .95 + (1 - g) * (i ? 5 : -5), 4.6 + Math.abs(Math.cos(f * Math.PI * 2.5)) * (1 - f) * 3, 3.4 - (1 - g) * 3); d.rotation.set(u[0] + d.spin[0] * (1 - g), d.off * -.12 + d.spin[1] * (1 - g), u[2] + d.spin[2] * (1 - g)); const out = Math.max(0, 1 - Math.max(0, e - 1.75) / .3); d.scale.setScalar(Math.max(.001, out) * (mobile ? 1.35 : 1)); if (!out) d.visible = false; });
    for (let i = puffs.length - 1; i >= 0; i--) { const s = puffs[i]; s.life -= dt; s.v[1] -= dt * 7; s.position.x += s.v[0] * dt; s.position.y += s.v[1] * dt; s.position.z += s.v[2] * dt; s.material.opacity = Math.max(0, s.life / s.max); if (s.life <= 0) { scene.remove(s); s.material.dispose(); puffs.splice(i, 1); } }
    // Caméra : vue d'ensemble pour choisir, plus près pour l'action
    const e = calm ? 1 : Math.min(1, dt * 3.2), k = Math.max(.35, focus.k * zoom); now3.x += (focus.x - now3.x) * e; now3.z += (focus.z - now3.z) * e; now3.k += (k - now3.k) * e; now3.yaw += (yaw - now3.yaw) * Math.min(1, dt * 8);
    if (clock - seenAt > 400) { seenAt = clock; fit(); }
    if (Math.abs(api.d2 - api.dist) + Math.abs(api.oy2 - api.oy) + Math.abs(api.ox2 - api.ox) > .05) { api.dist += (api.d2 - api.dist) * e; api.oy += (api.oy2 - api.oy) * e; api.ox += (api.ox2 - api.ox) * e; lens(); }
    const D = api.dist * now3.k, p = .93, a = now3.yaw, sh = calm ? 0 : shake * .35; shake = Math.max(0, shake - dt * 1.9);
    cam.position.set(now3.x + Math.sin(a) * Math.cos(p) * D + (Math.random() - .5) * sh, Math.sin(p) * D + (Math.random() - .5) * sh, now3.z + .35 + Math.cos(a) * Math.cos(p) * D); cam.lookAt(now3.x, 0, now3.z + .35);
    if (flash > 0) { flash = Math.max(0, flash - dt * 1.3); wrap.style.setProperty('--fl', flash.toFixed(2)); }
    R.render(scene, cam);
  }
  function size(force) {
    if (!wrap) return; const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h || (!force && w === W && h === H && api.dist)) return; W = w; H = h; R.setSize(w, h, false); cam.aspect = w / h;
    fit(); api.dist = api.d2; api.ox = api.ox2; api.oy = api.oy2; lens();
  }
  // Zone libre : à gauche du panneau et sous les joueurs sur ordinateur, au-dessus du panneau sur téléphone
  function fit() {
    const side = mobile ? 0 : ($('#czside') || {}).offsetWidth || 0, top = mobile ? 0 : ($('#czteam') || {}).offsetHeight || 0, pn = mobile && $('#czpanel'), low = pn ? Math.max(0, Math.min(H * .5, wrap.getBoundingClientRect().bottom - pn.getBoundingClientRect().top)) : 0;
    const fw = W - side, fh = H - top - low, th = Math.tan(cam.fov * Math.PI / 360);
    api.ox2 = side / 2; api.oy2 = (low - top) / 2; api.d2 = Math.max(11.4 / (th * (fw / H)), (mobile ? 8.6 : 9.7) / (th * (fh / H)));
  }
  function lens() { cam.setViewOffset(W, H, api.ox, api.oy, W, H); cam.updateProjectionMatrix(); }
  const kick = () => { if (state === 'on' && !raf) raf = requestAnimationFrame(frame); };
  function project(w) { const t = toks[w]; if (!t || state !== 'on') return null; const p = new T.Vector3(t.position.x, 2.1, t.position.z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }
  function touch() {
    let x0 = 0, y0 = 0, on = false, moved = 0;
    canvas.addEventListener('pointerdown', e => { on = true; x0 = e.clientX; y0 = e.clientY; moved = 0; });
    addEventListener('pointermove', e => { if (!on) return; const d = e.clientX - x0; moved = Math.max(moved, Math.abs(d), Math.abs(e.clientY - y0)); if (moved > 8) { yaw = Math.max(-1.1, Math.min(1.1, yaw - d * .005)); x0 = e.clientX; } });
    addEventListener('pointerup', () => { on = false; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.45, Math.min(1.1, zoom * (e.deltaY > 0 ? 1.08 : .93))); }, { passive: false });
    canvas.addEventListener('click', e => {
      if (moved > 8 || !view) return; const r = canvas.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
      const mine = view.ph === 'move' && view.who === czMe(view) ? view.moves.map(m => m.to) : [], b = targets.children.filter(c => c.b).map(c => c.b), hb = b.length ? ray.intersectObjects(b)[0] : null; let n = -1;
      if (hb) { const i = targets.children.findIndex(c => c.b === hb.object); n = view.moves[i].to; } else { const h = ray.intersectObjects(api.pick.children); const q = h.find(x => mine.includes(x.object.userData.n)) || h[0]; if (q) n = q.object.userData.n; }
      if (n < 0) return; if (mine.includes(n)) send({ a: 'move', to: n }); else { CZ.tip = n; czRender(view); }
    });
  }
  // Charge three.js à la demande puis installe la scène dans l'écran du jeu
  function mount(el, done) {
    wrap = el; mobile = document.documentElement.classList.contains('mobile');
    const place = () => { wrap.prepend(canvas); wrap.classList.add('on3d'); wrap.classList.remove('wait'); W = 0; size(true); sig.r = null; if (view) sync(view); last = 0; kick(); done && done(); };
    const fail = () => { state = 'ko'; wrap.classList.remove('wait'); done && done(); };
    if (state === 'on') return place(); if (state === 'ko') return fail(); if (state === 'load') return;
    state = 'load'; wrap.classList.add('wait');
    const s = document.createElement('script'); s.src = 'vendor/three.min.js';
    s.onerror = fail;
    s.onload = () => {
      try {
        T = window.THREE; canvas = document.createElement('canvas'); canvas.className = 'cz3d'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Plateau de Hunter of Zitoun en 3D');
        R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); state = 'ko'; if (wrap) { wrap.classList.remove('on3d'); canvas.remove(); } });
        build(); touch(); state = 'on'; new ResizeObserver(() => { size(); kick(); }).observe(wrap); document.addEventListener('visibilitychange', kick);
        if (canvas && $('#czwrap')) { wrap = $('#czwrap'); place(); }
      } catch (e) { console.warn('3D indisponible', e); fail(); }
    };
    document.head.appendChild(s);
  }
  // Route regardée : survolée sur ordinateur, première visible quand on fait défiler sur téléphone
  document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('.czmove'); if (b) hot = +b.dataset.k; });
  document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('.czmove'); if (b) hot = +b.dataset.k; });
  document.addEventListener('scroll', e => { const l = e.target; if (!l.classList || !l.classList.contains('czmoves') || !mobile) return; const x = l.getBoundingClientRect().left - 20, end = l.scrollLeft + l.clientWidth > l.scrollWidth - 4, all = [...l.children], b = end ? all[all.length - 1] : all.find(c => c.getBoundingClientRect().left >= x); if (b) hot = +b.dataset.k; }, true);
  return { mount, sync, walk, roll, burst, attack, project, kick, get on() { return state === 'on'; } };
})();
