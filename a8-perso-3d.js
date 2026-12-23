// ---------- 8 Américain : choisir son personnage (visage, chapeau, tenue, accessoire) ----------
// Un personnage = 8 petits nombres : [perso, peau, cheveux, chapeau, couleur du chapeau, tenue, couleur de la tenue, accessoire].
// Il est gardé sur l'appareil (settings.look8), envoyé au salon (message « look ») et revient dans la vue de la partie (pl[i].lk).
const A8P = (() => {
  const SKIN = ['#f2c19c', '#ffd8b8', '#e0a67c', '#c98a5e', '#a8704a', '#8a5a3c', '#5f3b28', '#f7e3d4'];
  const HAIR = ['#3a2113', '#d99a3c', '#1c1418', '#b04a22', '#6b4226', '#ece4d8', '#e8508f', '#3f7fe0'];
  const HATC = ['#9a5a2c', '#f0e2c4', '#2a1c22', '#d7263d', '#2f7fe0', '#23a26d', '#8a4fd0', '#ff8fbc', '#e8b030', '#fbf6ee'];
  const SUIT = ['#d7263d', '#2f7fe0', '#f2a31e', '#8a4fd0', '#23a26d', '#ff6fa8', '#17a7b8', '#e8702a', '#2b2533', '#f4ecdc'];
  // [nom, dessin complet proposé] : les 9 premiers sont des humains (peau et cheveux au choix)
  const WHO = [
    ['Le cow-boy', [0, 0, 0, 0, 0, 0, 0, 0]], ['La cow-girl', [1, 1, 1, 0, 1, 5, 5, 0]], ['Le shérif', [2, 3, 2, 0, 2, 1, 1, 1]], ['La bandite', [3, 2, 2, 0, 2, 0, 3, 2]],
    ['Le chercheur d’or', [4, 0, 5, 7, 8, 4, 1, 4]], ['La chanteuse', [5, 5, 2, 8, 3, 7, 0, 0]], ['Le mariachi', [6, 3, 2, 1, 1, 2, 7, 0]], ['Le rocker', [7, 1, 2, 9, 0, 6, 9, 1]], ['Le gamin', [8, 1, 3, 4, 4, 4, 2, 0]],
    ['Le squelette', [9, 0, 0, 2, 2, 3, 3, 5]], ['Le robot', [10, 0, 0, 0, 3, 0, 6, 0]], ['Le Zitoun', [11, 0, 0, 6, 8, 3, 4, 0]], ['Le cactus', [12, 0, 0, 1, 3, 2, 2, 0]], ['Le coyote', [13, 0, 0, 0, 0, 6, 0, 3]], ['Le taureau', [14, 0, 0, 3, 2, 3, 8, 6]], ['L’extraterrestre', [15, 0, 0, 0, 6, 1, 3, 0]],
  ];
  const HAT = ['Cow-boy', 'Sombrero', 'Haut-de-forme', 'Melon', 'Casquette', 'Bandana', 'Couronne', 'Mineur', 'Fleur et plume', 'Tête nue'];
  const DRESS = ['Gilet de cuir', 'Étoile de shérif', 'Poncho', 'Costume', 'Salopette', 'Veste à franges', 'Blouson de rocker', 'Robe de saloon'];
  const EXTRA = ['Rien', 'Lunettes noires', 'Foulard', 'Cache-œil', 'Brin de paille', 'Rose', 'Monocle', 'Lunettes étoiles'];
  const MAX = [WHO.length, SKIN.length, HAIR.length, HAT.length, HATC.length, DRESS.length, SUIT.length, EXTRA.length], human = p => p < 9;
  const norm = L => Array.isArray(L) && L.length === 8 ? L.map((x, i) => (Math.abs(Math.round(+x)) || 0) % MAX[i]) : null;
  // Chacun son personnage : ceux qui n'ont rien choisi (et les robots) en reçoivent un que personne n'a pris
  function looks(pl) {
    const out = pl.map(p => norm(p.lk)), used = new Set(out.filter(Boolean).map(l => l[0]));
    pl.forEach((p, i) => { if (out[i]) return; let k = 7; for (const c of String(p.n)) k = (k * 31 + c.charCodeAt(0)) % 9973; k %= WHO.length; while (used.has(k) && used.size < WHO.length) k = (k + 1) % WHO.length; used.add(k); out[i] = WHO[k][1].slice(); });
    return out;
  }
  const mine = () => norm(settings.look8);

  // ----- Le personnage en 3D : corps, tête, chapeau (mêmes proportions pour tous) -----
  function build(L, bk) {
    const C = J3, T = C.T, G = C.G, M = C.M, TAU = Math.PI * 2, [p, k, hc, t, tc, o, oc, a] = L;
    const dim = (c, n) => new T.Color(c).multiplyScalar(n).getStyle(), c = SUIT[oc], dk = dim(c, .55), hr = HAIR[hc], u = HATC[tc], gold = '#ffd25a';
    const sk = human(p) ? SKIN[k] : { 9: '#f3ecd9', 10: '#aebccb', 11: '#8fae3a', 12: '#4fa25d', 13: '#c98544', 14: '#7a4a30', 15: '#8fd8a0' }[p];
    const q = new C.Kit(), h = new C.Kit(), l = new C.Kit(), g = new C.Kit(), both = f => [-1, 1].forEach(f), dome = r => new T.SphereGeometry(r, 26, 12, 0, TAU, 0, Math.PI / 2);
    const star = (r, d = .05) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const n = i / 10 * TAU + Math.PI / 2, m = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(n) * m, Math.sin(n) * m); } return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };

    // Gilet ouvert devant : une coque dont on retire le milieu ; bord de chapeau relevé sur les côtés
    const vest = (r, h2, gap) => { const e = new T.CapsuleGeometry(r, h2, 10, 40).toNonIndexed(), P = e.attributes.position, N = e.attributes.normal, A = [], B = []; for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, most = Math.max(...[0, 1, 2].map(n => Math.abs(P.getX(i + n)))), z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3; if (z > 0 && most <= gap + .001) continue; for (let j = i; j < i + 3; j++) { const X = P.getX(j); A.push(z > 0 && Math.abs(X) < gap ? Math.sign(x) * gap : X, P.getY(j), P.getZ(j)); B.push(N.getX(j), N.getY(j), N.getZ(j)); } } const z = new T.BufferGeometry(); z.setAttribute('position', new T.Float32BufferAttribute(A, 3)); z.setAttribute('normal', new T.Float32BufferAttribute(B, 3)); return z; };
    const brim = () => { const e = new T.LatheGeometry([[.3, 0], [.5, 0], [.64, 0], [.78, 0], [.81, .025], [.78, .05], [.64, .05], [.5, .05], [.3, .05]].map(x => new T.Vector2(...x)), 44), P = e.attributes.position; for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)); P.setY(i, P.getY(i) + Math.pow(Math.max(0, x - .4) / .4, 2) * .24); P.setX(i, P.getX(i) * (x > .6 ? 1 - (x - .6) * .3 : 1)); } e.computeVertexNormals(); return e; };

    // ----- Tenue -----
    const shirt = o === 1 ? '#f4ecdc' : o === 3 ? dk : o === 4 ? '#f4ecdc' : o === 6 ? '#211c28' : c, sleeve = o === 1 ? '#f4ecdc' : o === 4 ? '#f4ecdc' : shirt;
    q.add(G.cap(.5, .5), shirt, 0, .35, 0, { s: [1, 1, .86] });
    if (o !== 7) both(s => q.add(G.cap(.14, .42), sleeve, s * .5, .62, .22, { rx: -.95, rz: -s * .28 })); else both(s => { q.add(G.cap(.1, .42), sk, s * .5, .6, .24, { rx: -.95, rz: -s * .28 }); q.add(G.sph(.2), c, s * .5, .8, .02, { s: [1, .85, 1] }); q.add(G.tor(.14, .035), '#fff6ee', s * .52, .7, .1, { rx: .7 }); });
    both(s => q.add(G.sph(.135), p === 10 ? '#6d7b8c' : sk, s * .42, .6, .56));
    const belt = col => { q.add(G.tor(.5, .045), col, 0, .05, 0, { rx: Math.PI / 2, s: [1.04, .9, 1] }); q.add(G.box(.2, .15, .05), gold, 0, .05, .48); };
    const scarf = col => { q.add(G.cone(.4, .42, 4), col, 0, .82, .2, { rx: Math.PI, s: [1, 1, .7] }); q.add(G.tor(.27, .09), col, 0, 1, 0, { rx: Math.PI / 2 }); };
    if (o === 0) { q.add(vest(.525, .46, .17), '#6b3d20', 0, .35, 0, { s: [1.02, 1, .89] }); belt('#3a1f10'); scarf(dk); both(s => { q.add(G.box(.17, .03, .03), '#c98a4a', s * .33, .5, .385, { ry: s * .62 }); q.add(G.sph(.03, 8), gold, s * .19, .36, .455); q.add(G.sph(.03, 8), gold, s * .19, .56, .455); }); }
    if (o === 1) { q.add(vest(.525, .46, .17), c, 0, .35, 0, { s: [1.02, 1, .89] }); belt('#2a1a14'); q.add(G.tor(.27, .07), '#fff', 0, 1, 0, { rx: Math.PI / 2 }); both(s => q.add(G.box(.05, .34, .03), '#1a1418', s * .06, .72, .44, { rz: s * .14, rx: -.2 })); q.add(star(.19), gold, -.3, .6, .39, { ry: -.35, rx: -.15 }); q.add(G.sph(.05), '#fff3c0', -.32, .6, .45); }
    if (o === 2) { const y = [[.05, '#fff6e4'], [.17, dk], [.29, gold], [.41, '#fff6e4']]; q.add(G.lathe('pon', [[.86, -.02], [.84, .05], [.6, .5], [.36, .88], [.2, 1]], 32), c, 0, 0, 0, { s: [1, 1, .84] }); y.forEach(([v, z]) => q.add(G.tor(.86 - v * .53, .032, TAU, 40), z, 0, v, 0, { rx: Math.PI / 2, s: [1, .84, 1] })); for (let i = 0; i < 26; i++) { const n = i / 26 * TAU; q.add(G.cone(.035, .16, 5), i % 2 ? '#fff6e4' : dk, Math.cos(n) * .86, -.08, Math.sin(n) * .72, { rx: Math.PI }); } q.add(G.tor(.24, .07), dk, 0, 1, 0, { rx: Math.PI / 2 }); }
    if (o === 3) { q.add(G.cone(.27, .8, 20), '#fffaf0', 0, .62, .29, { rx: Math.PI, s: [1, 1, .55] }); both(s => { q.add(G.box(.15, .5, .05), c, s * .2, .68, .42, { rz: s * .3, rx: -.18 }); q.add(G.cone(.09, .2, 12), c, s * .12, .93, .37, { rz: s * Math.PI / 2 }); }); q.add(G.sph(.055), '#fff', 0, .93, .39); [.2, .38].forEach(y => q.add(G.sph(.035), gold, 0, y, .46)); q.add(G.cone(.07, .14, 4), '#fff', -.3, .68, .4, { rx: Math.PI }); }
    if (o === 4) { q.add(G.cap(.515, .22), c, 0, .13, 0, { s: [1.01, 1, .87] }); q.add(G.box(.56, .42, .1), c, 0, .56, .4, { rx: -.1 }); q.add(G.box(.26, .16, .04), dk, 0, .52, .46, { rx: -.1 }); both(s => { q.add(G.box(.1, .5, .05), c, s * .24, .86, .27, { rx: -.75, rz: s * .08 }); q.add(G.sph(.045), gold, s * .22, .72, .44); }); for (let i = 0; i < 3; i++) q.add(G.tor(.5 - i * .045, .018), '#d7263d', 0, .6 + i * .13, 0, { rx: Math.PI / 2, s: [1.01, .87, 1] }); }
    if (o === 5) { const f = '#fff0d8'; belt('#3a1f10'); for (let i = 0; i < 30; i++) { const n = i / 30 * TAU; q.add(G.cone(.028, .26, 5), i % 2 ? f : dim(f, .86), Math.cos(n) * .52, .46, Math.sin(n) * .455, { rx: Math.PI }); } q.add(G.tor(.51, .026, TAU, 36), f, 0, .6, 0, { rx: Math.PI / 2, s: [1.02, .88, 1] }); both(s => { for (let i = 0; i < 6; i++) q.add(G.cone(.026, .2, 5), f, s * (.56 - i * .02), .66 - i * .035, -.02 + i * .1, { rx: Math.PI }); }); scarf('#fff0d8'); q.add(star(.08), gold, 0, .74, .42); }
    if (o === 6) { q.add(G.cone(.24, .9, 20), c, 0, .55, .3, { rx: Math.PI, s: [1, 1, .55] }); both(s => { q.add(G.box(.17, .36, .05), '#332c3d', s * .23, .78, .37, { rz: s * .42, rx: -.3 }); q.add(G.box(.24, .2, .05), '#332c3d', s * .2, 1.02, .16, { ry: s * .7, rz: s * .25 }); for (let i = 0; i < 4; i++) q.add(G.cone(.035, .09, 6), '#dfe6f2', s * (.36 + i * .06), .93 - i * .06, .04, { rz: -s * .5 }); }); for (let i = 0; i < 7; i++) q.add(G.box(.05, .025, .03), '#dfe6f2', .16 - i * .006, .02 + i * .07, .43); belt('#0f0c14'); }
    if (o === 7) { q.add(G.lathe('rob', [[.86, -.3], [.8, -.1], [.56, .12], [.46, .3]], 32), c, 0, 0, 0, { s: [1, 1, .88] }); for (let i = 0; i < 22; i++) { const n = i / 22 * TAU; q.add(G.sph(.1, 10), i % 2 ? '#fff6ee' : '#1c1420', Math.cos(n) * .84, -.24, Math.sin(n) * .73, { s: [1, .7, 1] }); } q.add(G.tor(.47, .05), '#1c1420', 0, .27, 0, { rx: Math.PI / 2, s: [1.02, .88, 1] }); q.add(G.sph(.42), sk, 0, .8, .02, { s: [.98, .5, .84] }); q.add(G.tor(.43, .055, TAU, 30), '#fff6ee', 0, .72, .01, { rx: Math.PI / 2, s: [1.04, .88, 1] }); q.add(G.tor(.25, .03), gold, 0, .99, .01, { rx: Math.PI / 2 + .2 }); q.add(G.ico(.06), '#ff3b5c', 0, .93, .27); }

    // ----- Tête et visage -----
    const eyes = (r = .075, y = .19, x = .165, z = .385) => both(s => { h.add(G.sph(r), '#1c1014', s * x, y, z, { s: [1, 1.25, .5] }); h.add(G.sph(r * .3, 6), '#ffffff', s * x + r * .33, y + r * .46, z + r * .5); l.add(G.sph(r * 1.15), sk, s * x, y, z + .007, { s: [1, 1.2, .5] }); });
    const brows = (col, w = .17) => both(s => h.add(G.box(w, .035, .03), col, s * .17, .33, .4, { rz: -s * .12 })), cheeks = both.bind(null, s => h.add(G.sph(.08), '#ff8f7a', s * .27, .02, .35, { s: [1, .7, .5] }));
    const smile = (col = '#7a2a22', y = -.09, z = .415) => h.add(G.tor(.1, .02, Math.PI), col, 0, y, z, { rz: Math.PI }), ears = both.bind(null, s => h.add(G.sph(.1), sk, s * .45, .1, 0, { s: [.5, 1, .8] })), nude = t === 9 || t === 8;
    if (human(p)) {
      h.add(G.sph(.45, 24), sk, 0, .12, 0, { s: [1, .98, .95] }); h.add(G.sph(.085), dim(sk, .88), 0, .08, .45); ears(); eyes(); cheeks(); brows(hr);
      h.add(G.sph(.462, 20), hr, 0, .17, -.05, { s: [1, .95, .94] }); h.add(G.sph(.47, 20), hr, 0, .36, -.06, { s: [1, .66, .96] });
      const girl = p === 1 || p === 3 || p === 5; if (girl) { both(s => { for (let i = 0; i < 3; i++) h.add(G.box(.05, .016, .02), '#1c1014', s * (.21 + i * .022), .245 - i * .028, .405 - i * .008, { rz: s * (.8 - i * .3) }); }); h.add(G.sph(.062), '#d3264a', 0, -.1, .405, { s: [1.35, .6, .5] }); }
      if (p === 0) { both(s => { h.add(G.cap(.06, .16), hr, s * .1, -.05, .43, { rz: s * 1.15 }); h.add(G.sph(.045), hr, s * .22, -.07, .4); }); }
      if (p === 1) both(s => { for (let i = 0; i < 5; i++) h.add(G.sph(.105 - i * .01), hr, s * .45, -.06 - i * .13, .1); h.add(G.sph(.065), c, s * .45, -.66, .1); h.add(G.cone(.06, .14, 8), hr, s * .45, -.75, .1, { rx: Math.PI }); });
      if (p === 2) { h.add(G.sph(.29), hr, 0, -.13, .24, { s: [1.2, .82, .75] }); both(s => { h.add(G.cap(.05, .14), hr, s * .09, -.03, .45, { rz: s * 1.3 }); h.add(G.cap(.07, .2), hr, s * .4, -.02, .12); }); h.add(G.box(.13, .03, .03), '#7a2a22', 0, -.1, .47); }
      if (p === 3) { h.add(G.cap(.4, .6), hr, 0, -.2, -.2, { s: [1.12, 1, .55] }); both(s => h.add(G.cap(.1, .55), hr, s * .43, -.18, .1, { rz: s * .06 })); h.add(G.sph(.02, 6), '#3a1a16', .2, -.05, .41); }
      if (p === 4) { h.add(G.cone(.34, .95, 14), hr, 0, -.42, .27, { rx: Math.PI, s: [1, 1, .62] }); h.add(G.sph(.27), hr, 0, -.1, .26, { s: [1.25, .75, .72] }); both(s => { h.add(G.cap(.06, .2), hr, s * .13, -.02, .45, { rz: s * 1.2 }); h.add(G.sph(.12), hr, s * .43, .05, .06); h.add(G.box(.2, .06, .05), hr, s * .17, .34, .41, { rz: -s * .2 }); }); }
      if (p === 5) { for (let i = 0; i < 46; i++) { const n = i * 2.4, y = -.12 + (i / 46) * .92, r = .5 * Math.sqrt(Math.max(.06, 1 - Math.pow((y - .3) / .56, 2))) + .02, x = Math.cos(n) * r * 1.12, z = Math.sin(n) * r - .1; if (z > .16 && y < .46) continue; h.add(G.sph(.17, 10), hr, x, nude || y < .4 ? y : .38, z, { jit: .1 }); } both(s => h.add(G.tor(.07, .02), gold, s * .47, -.1, .12)); }
      if (p === 6) { both(s => { h.add(G.cap(.032, .17), hr, s * .1, -.04, .435, { rz: s * 1.35 }); h.add(G.cap(.028, .07), hr, s * .22, .01, .4, { rz: -s * .5 }); }); h.add(G.cone(.07, .16, 8), hr, 0, -.27, .36, { rx: Math.PI - .2 }); smile(); }
      if (p === 7) { both(s => h.add(G.box(.09, .3, .16), hr, s * .43, .08, .1)); if (nude) { h.add(G.sph(.3), hr, 0, .6, .2, { s: [1.15, .75, 1.1] }); h.add(G.sph(.24), hr, 0, .72, .3, { s: [1.2, .7, 1] }); h.add(G.sph(.36), hr, 0, .5, -.1); } h.add(G.box(.16, .025, .03), '#7a2a22', .03, -.11, .415, { rz: .16 }); }
      if (p === 8) { smile('#7a2a22', -.07); h.add(G.box(.07, .05, .03), '#ffffff', 0, -.14, .42); both(s => [[.22, .06], [.28, .1], [.31, .03]].forEach(([x, y]) => h.add(G.sph(.017, 6), '#c4623a', s * x, y, .39 - (x - .22) * .6))); if (nude) for (let i = 0; i < 9; i++) h.add(G.cone(.09, .26, 6), hr, Math.cos(i * 2.4) * .2, .66, Math.sin(i * 2.4) * .2, { rz: -Math.cos(i * 2.4) * .7, rx: Math.sin(i * 2.4) * .7 }); }
    }
    if (p === 9) { h.add(G.sph(.45, 24), sk, 0, .17, 0, { s: [1, .96, .95] }); h.add(G.box(.46, .26, .4), sk, 0, -.2, .12); both(s => { h.add(G.sph(.125), '#1a1220', s * .17, .17, .36, { s: [1, 1.15, .6] }); g.add(G.sph(.035, 8), '#ffd23f', s * .17, .17, .435); h.add(G.sph(.1), sk, s * .3, -.02, .32); }); h.add(G.cone(.055, .11, 3), '#1a1220', 0, .0, .43); h.add(G.box(.4, .025, .03), '#1a1220', 0, -.19, .325); for (let i = -2; i < 3; i++) h.add(G.box(.018, .13, .03), '#1a1220', i * .075, -.19, .325); }
    if (p === 10) { h.add(G.box(.82, .74, .72), sk, 0, .1, 0); h.add(G.box(.7, .42, .06), '#232a3a', 0, .17, .35); h.add(G.box(.86, .06, .76), '#7c8a9b', 0, -.2, 0); both(s => { g.add(G.sph(.1), '#5de0ff', s * .17, .2, .375, { s: [1, 1.1, .5] }); h.add(G.cyl(.11, .11, .12, 14), '#e8b030', s * .46, .1, 0, { rz: Math.PI / 2 }); h.add(G.sph(.035, 8), '#5c6878', s * .34, -.13, .36); l.add(G.box(.26, .24, .04), '#232a3a', s * .17, .2, .41); }); for (let i = -2; i < 3; i++) g.add(G.box(.06, .05, .03), i % 2 ? '#ffb020' : '#ff5a4a', i * .085, .0, .375); if (nude) { h.add(G.cyl(.025, .025, .3, 8), '#7c8a9b', 0, .6, 0); g.add(G.sph(.08), '#ff4d6d', 0, .78, 0); } h.add(G.cyl(.18, .2, .3, 14), '#5c6878', 0, -.32, 0); }
    if (p === 11) { h.add(G.sph(.47, 26), sk, 0, .12, 0, { s: [.98, 1.12, .95] }); h.add(G.sph(.1), '#c4dc6a', -.24, .4, .28, { s: [1, 1.3, .5] }); eyes(.095); cheeks(); h.add(G.sph(.11), '#7a2230', 0, -.12, .41, { s: [1.2, .8, .4] }); h.add(G.sph(.06), '#ff7a8a', 0, -.16, .435, { s: [1.2, .6, .4] }); if (nude) { h.add(G.cyl(.03, .04, .22, 8), '#6b4a22', 0, .72, 0); both(s => h.add(G.sph(.17), '#4f8a2e', s * .18, .78, 0, { s: [1.2, .3, .6], rz: s * .5 })); } }
    if (p === 12) { h.add(G.cap(.42, .22), sk, 0, .12, 0, { s: [1.04, 1, .98] }); for (let i = 0; i < 12; i++) { const n = i / 12 * TAU; if (Math.sin(n) < .8) h.add(G.cap(.045, .5), '#6fc07c', Math.cos(n) * .43, .1, Math.sin(n) * .4); } for (let i = 0; i < 34; i++) { const n = i * 2.4, y = -.2 + (i / 34) * .55; if (Math.sin(n) > .62) continue; h.add(G.cone(.014, .12, 4), '#fff6dc', Math.cos(n) * .5, y, Math.sin(n) * .47, { rz: -Math.PI / 2 * Math.cos(n), rx: Math.PI / 2 * Math.sin(n) }); } eyes(.08); cheeks(); smile('#1f4a28'); both(s => { h.add(G.cap(.1, .16), sk, s * .54, .02, 0, { rz: Math.PI / 2 }); h.add(G.cap(.095, .2), '#5cb06a', s * .66, .16, 0); }); if (nude) { for (let i = 0; i < 6; i++) h.add(G.sph(.1), '#ff5fae', Math.cos(i / 6 * TAU) * .12, .7, Math.sin(i / 6 * TAU) * .12); h.add(G.sph(.08), gold, 0, .74, 0); } }
    if (p === 13) { const w = '#f6dfb8'; h.add(G.sph(.45, 24), sk, 0, .12, 0, { s: [1, .98, .95] }); both(s => { h.add(G.cone(.2, .5, 4), sk, s * .46, .38, -.04, { rz: -s * .75, s: [1, 1, .5] }); h.add(G.cone(.12, .34, 4), '#5a3018', s * .47, .38, .03, { rz: -s * .75, s: [1, 1, .5] }); h.add(G.cone(.16, .3, 6), w, s * .38, -.08, .16, { rz: s * 2.1 }); }); h.add(G.sph(.24), w, 0, -.04, .36, { s: [1, .8, 1.35] }); h.add(G.sph(.2), sk, 0, .06, .4, { s: [.85, .6, 1.5] }); h.add(G.sph(.085), '#1c1014', 0, .08, .7); eyes(.075, .24, .18, .37); brows('#5a3018'); both(s => h.add(G.cone(.03, .09, 6), '#ffffff', s * .1, -.2, .56, { rx: Math.PI })); h.add(G.box(.22, .025, .1), '#5a2018', 0, -.15, .6); }
    if (p === 14) { h.add(G.sph(.46, 24), sk, 0, .12, 0, { s: [1, 1, .95] }); h.add(G.sph(.27), '#e2ab86', 0, -.1, .32, { s: [1.2, .8, .95] }); both(s => { h.add(G.sph(.05), '#5a2a1c', s * .11, -.06, .56); h.add(G.cap(.1, .22), '#f4e8cf', s * .55, .26, 0, { rz: -s * 1.3 }); h.add(G.cone(.1, .36, 10), '#fffaf0', s * .74, .48, 0, { rz: -s * .15 }); h.add(G.sph(.12), sk, s * .5, .06, 0, { s: [1.5, .6, .6], rz: -s * .3 }); }); h.add(G.tor(.09, .025), gold, 0, -.16, .57); eyes(.075, .22, .17, .39); brows('#2a140c', .2); h.add(G.sph(.2), '#4a2818', 0, .42, .24, { s: [1.2, .7, .8] }); }
    if (p === 15) { h.add(G.sph(.47, 26), sk, 0, .18, 0, { s: [1.06, 1, .95] }); h.add(G.sph(.3), sk, 0, -.12, .06, { s: [.95, 1, .95] }); both(s => { h.add(G.sph(.17), '#0f0d18', s * .2, .14, .34, { s: [.8, 1.2, .55], rz: s * .45 }); h.add(G.sph(.04, 8), '#ffffff', s * .2 + .05, .23, .43); l.add(G.sph(.185), sk, s * .2, .14, .345, { s: [.8, 1.2, .55], rz: s * .45 }); }); smile('#2f6a48', -.16, .33); if (nude) both(s => { h.add(G.cyl(.02, .025, .34, 6), sk, s * .18, .74, 0, { rz: -s * .4 }); g.add(G.sph(.07), '#b6ff6a', s * .26, .92, 0); }); }

    // ----- Chapeau -----
    const band = (r, y, col = c) => h.add(G.cyl(r, r + .005, .1, 24), col, 0, y, 0);
    if (t === 0) { h.add(brim(), u, 0, .4, 0, { s: [1.06, 1, .84] }); h.add(G.cyl(.32, .42, .42, 20), u, 0, .64, 0); h.add(G.sph(.32), u, 0, .84, 0, { s: [1, .4, .82] }); band(.425, .49); h.add(G.ico(.07), gold, 0, .5, .42, { s: [1, 1, .4] }); }
    if (t === 1) { h.add(G.cyl(1.02, .9, .07, 36), u, 0, .44, 0, { s: [1, 1, .88] }); h.add(G.tor(1.02, .085, TAU, 40), c, 0, .5, 0, { rx: Math.PI / 2, s: [1, .88, 1] }); h.add(G.cyl(.2, .43, .6, 20), u, 0, .74, 0); h.add(G.sph(.2), u, 0, 1.03, 0, { s: [1, .7, 1] }); band(.425, .52, dim(c, .7)); for (let i = 0; i < 16; i++) { const n = i / 16 * TAU; h.add(G.sph(.045, 8), i % 2 ? gold : '#fff6e4', Math.cos(n) * .74, .485, Math.sin(n) * .65); } for (let i = 0; i < 8; i++) { const n = i / 8 * TAU; h.add(G.ico(.045), gold, Math.cos(n) * .34, .74, Math.sin(n) * .34); } }
    if (t === 2) { h.add(G.cyl(.64, .64, .05, 30), u, 0, .42, 0, { s: [1, 1, .9] }); h.add(G.cyl(.44, .4, .74, 26), u, 0, .8, 0); h.add(G.cyl(.415, .415, .14, 26), c, 0, .53, 0); both(s => h.add(G.box(.13, .02, .19), '#fffaf0', .3 + s * .02, .56, .3, { rz: 1.2, ry: .75 + s * .1 })); }
    if (t === 3) { h.add(G.cyl(.62, .6, .05, 30), u, 0, .42, 0, { s: [1, 1, .9] }); h.add(G.tor(.6, .035, TAU, 34), u, 0, .45, 0, { rx: Math.PI / 2, s: [1, .9, 1] }); h.add(dome(.45), u, 0, .46, 0, { s: [1, .95, .98] }); h.add(G.cyl(.455, .46, .11, 26), c, 0, .5, 0); }
    if (t === 4) { h.add(dome(.5), u, 0, .3, -.03, { s: [1, .95, 1] }); h.add(G.cyl(.36, .36, .045, 26), c, 0, .33, .46, { s: [1.05, 1, .95], rx: .12 }); h.add(G.sph(.05), c, 0, .78, -.03); h.add(star(.12, .03), '#fffaf0', 0, .53, .4, { rx: -.5 }); }
    if (t === 5) { h.add(dome(.495), u, 0, .28, -.02, { s: [1, .92, 1] }); h.add(G.tor(.485, .045, TAU, 30), dim(u, .75), 0, .31, -.02, { rx: Math.PI / 2 }); for (let i = 0; i < 14; i++) { const n = i * 2.4, y = .3 + i / 14 * .36, r = Math.sqrt(Math.max(.01, .25 - Math.pow((y - .28) / .92, 2))); h.add(G.sph(.035, 8), '#fffaf0', Math.cos(n) * r, y + .02, Math.sin(n) * r - .02); } both(s => h.add(G.cone(.1, .34, 5), u, .3 + s * .08, .2, -.48, { rz: s * .5 })); h.add(G.sph(.08), u, .3, .33, -.4); }
    if (t === 6) { h.add(G.cyl(.43, .4, .2, 28), gold, 0, .52, 0); for (let i = 0; i < 9; i++) { const n = i / 9 * TAU + Math.PI / 2; h.add(G.cone(.12, .3, 4), gold, Math.cos(n) * .37, .74, Math.sin(n) * .37); h.add(G.sph(.045), u, Math.cos(n) * .37, .9, Math.sin(n) * .37); h.add(G.ico(.055), i % 2 ? '#fffaf0' : u, Math.cos(n) * .425, .52, Math.sin(n) * .425); } h.add(dome(.36), dim(u, .8), 0, .54, 0, { s: [1, .8, 1] }); }
    if (t === 7) { h.add(G.cyl(.6, .6, .05, 30), u, 0, .4, .03, { s: [1, 1, 1.02] }); h.add(dome(.48), u, 0, .42, 0, { s: [1, .92, 1] }); h.add(G.box(.12, .06, .9), dim(u, .8), 0, .85, 0, { s: [1, 1, .55] }); h.add(G.cyl(.15, .17, .14, 18), '#6b7380', 0, .63, .44, { rx: Math.PI / 2 - .2 }); g.add(G.cyl(.12, .12, .03, 18), '#fff6c0', 0, .645, .515, { rx: Math.PI / 2 - .2 }); }
    if (t === 8) { h.add(G.tor(.47, .035, TAU, 30), dim(u, .8), 0, .4, -.03, { rx: Math.PI / 2 - .12 }); for (let i = 0; i < 6; i++) h.add(G.sph(.11), u, .36 + Math.cos(i / 6 * TAU) * .12, .5 + Math.sin(i / 6 * TAU) * .12, .24, { s: [1, 1, .5] }); h.add(G.sph(.08), gold, .37, .5, .3); h.add(G.sph(.2), '#fffaf0', .44, .82, .02, { s: [.55, 1.9, .25], rz: -.35 }); h.add(G.sph(.17), c, .3, .84, -.02, { s: [.5, 1.9, .25], rz: -.05 }); }

    // ----- Accessoire -----
    const ez = p === 10 ? .44 : .43, ey = p === 13 || p === 14 ? .23 : .19, mz = p === 13 ? .66 : p === 14 ? .58 : p === 4 || p === 2 ? .5 : .43, my = p === 13 ? -.13 : -.1;
    if (a === 1 || a === 7) { const f = a === 1 ? '#15121c' : '#ff4d8d'; both(s => { if (a === 1) { h.add(G.box(.28, .17, .04), f, s * .175, ey, ez, { rz: s * .05 }); g.add(G.box(.09, .022, .01), '#9fb2d8', s * .175 - .05, ey + .045, ez + .026, { rz: .6 }); } else { h.add(star(.2, .04), f, s * .19, ey, ez); h.add(star(.13, .05), '#3a1030', s * .19, ey, ez); } h.add(G.box(.03, .035, .46), f, s * .44, ey + .04, .2); }); h.add(G.box(.12, .04, .03), f, 0, ey + .03, ez + .005); }
    if (a === 2) { const f = ['#d7263d', '#2f7fe0'].includes(c) ? '#fffaf0' : '#d7263d', b = f === '#fffaf0' ? '#d7263d' : '#fffaf0'; h.add(G.sph(.485, 24), f, 0, -.12, .03, { s: [1, .52, p === 2 || p === 4 ? 1.14 : 1] }); if (p === 13 || p === 14 || p === 9 || p === 10) h.add(p === 10 ? G.box(.88, .3, .8) : G.sph(.33), f, 0, -.1, p === 10 ? 0 : .3, p === 10 ? {} : { s: [1, .75, p === 13 ? 1.4 : 1.05] }); h.add(G.cone(.4, .5, 4), f, 0, -.38, p === 4 ? .36 : .28, { rx: Math.PI, s: [1, 1, .6] }); for (let i = 0; i < 9; i++) { const n = .5 + i / 8 * (Math.PI - 1), y = i % 2 ? -.06 : -.16; h.add(G.sph(.03, 8), b, Math.cos(n) * .485, y, .03 + Math.sin(n) * .485 * (p === 2 || p === 4 ? 1.14 : 1)); } both(s => h.add(G.cone(.09, .3, 5), f, s * .1, -.16, -.5, { rz: s * .5 })); }
    if (a === 3) { h.add(G.cyl(.13, .13, .04, 20), '#15121c', .17, ey, ez, { rx: Math.PI / 2 }); h.add(G.tor(.475, .02, TAU, 34), '#15121c', 0, .22, 0, { rx: Math.PI / 2, ry: -.32 }); }
    if (a === 4) { h.add(G.cyl(.014, .014, .5, 6), '#f0cf62', .2, my + .03, mz + .12, { rz: -1.05, rx: .5 }); h.add(G.cone(.045, .18, 6), '#ffe08a', .44, my + .17, mz + .24, { rz: -1.05, rx: .5 }); }
    if (a === 5) { h.add(G.cyl(.015, .015, .44, 6), '#3f8a3a', .06, my, mz + .02, { rz: Math.PI / 2 }); h.add(G.sph(.045), '#4fa24a', -.08, my + .04, mz + .02, { s: [1.5, .4, .8], rz: .5 }); h.add(G.sph(.09), '#e0203f', .3, my, mz + .02); for (let i = 0; i < 5; i++) h.add(G.sph(.055), i % 2 ? '#ff4d62' : '#c4142f', .32 + Math.cos(i / 5 * TAU) * .05, my + Math.sin(i / 5 * TAU) * .07, mz + .04); }
    if (a === 6) { h.add(G.tor(.125, .022), gold, .17, ey, ez + .02); h.add(G.cyl(.008, .008, .5, 5), gold, .31, ey - .28, ez - .02, { rz: .12 }); }

    const own = [], add = (kit, m, sh) => { const z = kit.mesh(m, sh); own.push(z.geometry); return z; }, hg = new T.Group(), body = add(q, M.lit); hg.add(add(h, M.lit));
    let lids = null; if (l.p.length) { lids = add(l, M.lit, false); lids.visible = false; hg.add(lids); } if (g.p.length) hg.add(add(g, M.glow, false));
    const A = C.actor(body, hg, 1.32, bk); A.lids = lids; A.free = () => own.forEach(x => x.dispose()); return A;
  }

  // ----- Petites photos et aperçu : un second dessin 3D, indépendant de la table de jeu -----
  let S = null, dead = false, queue = [], busy = 0; const asked = {};
  const ok = () => !dead && !TB && J3.state !== 'ko' && V3D.can('8a'), key = L => L.join('-');
  function studio() {
    if (S) return S; const T = J3.T, cv = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.2; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; close(); buttons(); });
    const sc = new T.Scene(), hemi = new T.HemisphereLight('#fff1dc', '#a0562e', 1.7), key1 = new T.DirectionalLight('#ffe6c4', 2.4), rim = new T.DirectionalLight('#ff8fb8', 1.6); key1.position.set(3, 5, 7); rim.position.set(-5, 4, -5); sc.add(hemi, key1, rim);
    const k = new J3.Kit(), G = J3.G; k.add(G.cyl(1.25, 1.35, .22, 40), '#7a4526', 0, -.42, 0); k.add(G.tor(1.27, .05, Math.PI * 2, 48), '#f2c14e', 0, -.31, 0, { rx: Math.PI / 2 }); for (let i = -4; i < 5; i++) k.add(G.box(.26, .03, 2 * Math.sqrt(Math.max(.05, 1.48 - i * i * .073))), i % 2 ? '#a5663a' : '#93582f', i * .27, -.3, 0); const ped = k.mesh(J3.M.lit, false); sc.add(ped);
    return (S = { T, cv, R, sc, ped, cam: new T.PerspectiveCamera(26, 1, .1, 60) });
  }
  function frame(w, h, y, d, tilt) { const { R, cam } = S; if (S.w !== w || S.h !== h) { S.w = w; S.h = h; R.setPixelRatio(1); R.setSize(w, h, false); } cam.aspect = w / h; cam.position.set(0, y + d * tilt, d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); R.render(S.sc, cam); }
  function photo({ L, k, full }) {
    const s = studio(), a = build(L, null), keep = s.sc.children.filter(o => o.isGroup); keep.forEach(o => { o.visible = false; }); s.ped.visible = false; a.rotation.y = -.32; s.sc.add(a);
    if (full) frame(200, 200, .98, 6.4, .06); else frame(200, 200, 1.52, 4.5, .06); const c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(s.cv, 0, 0); s.sc.remove(a); a.free(); keep.forEach(o => { o.visible = true; }); s.ped.visible = true;
    c.toBlob(b => { if (!b) return; const u = URL.createObjectURL(b), e = document.head.querySelector('#a8photos') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'a8photos' })); e.sheet.insertRule(`.a8k${k}{background-image:url(${u})!important}`, e.sheet.cssRules.length); });
  }
  function work() { busy = 0; const L = queue.shift(); if (!L) return; try { photo(L); } catch (e) { console.warn('personnages', e); dead = true; queue = []; close(); buttons(); return; } if (queue.length) busy = setTimeout(work, 12); }
  // Portrait dans la page : l'image arrive dès qu'elle est prête (chaque personnage n'est photographié qu'une fois)
  function face(L, cls = '', full) {
    if (!L || !ok()) return ''; const k = key(L) + (full ? 'b' : '');
    if (!asked[k]) { asked[k] = 1; queue.push({ L: L.slice(), k, full }); J3.ready(() => { if (!busy) busy = setTimeout(work, 12); }); }
    return `<i class="a8p a8k${k} ${cls}" aria-hidden="true"></i>`;
  }

  // ----- Écran « Mon personnage » -----
  let dlg = null, look = null, tab = 0, act = null, raf = 0, last = 0, t0 = 0, yaw = 0, drag = null, joy = 0, back = null;
  const TABS = ['Personnage', 'Visage', 'Chapeau', 'Tenue', 'Accessoire'];
  function make() {
    dlg = document.createElement('div'); dlg.className = 'dlg'; dlg.id = 'a8dlg'; dlg.hidden = true; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Mon personnage');
    dlg.innerHTML = `<div class="a8box" tabindex="-1"><div class="a8view"><canvas></canvas><b id="a8name"></b><button class="a8dice" type="button">🎲 Au hasard</button></div><div class="a8side"><h2>Mon personnage</h2><div class="a8tabs" role="tablist">${TABS.map((n, i) => `<button type="button" role="tab" data-a8tab="${i}">${n}</button>`).join('')}</div><div class="a8opts"></div><div class="a8foot"><button type="button" class="a8no">Annuler</button><button type="button" class="a8ok">C’est moi !</button></div></div></div>`;
    document.body.append(dlg); const v = dlg.querySelector('.a8view');
    v.addEventListener('pointerdown', e => { if (!e.target.closest('button')) { drag = e.clientX; v.setPointerCapture(e.pointerId); } }); v.addEventListener('pointermove', e => { if (drag != null) { yaw += (e.clientX - drag) * .012; drag = e.clientX; } }); ['pointerup', 'pointercancel'].forEach(n => v.addEventListener(n, () => { drag = null; }));
    dlg.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a8tab) { tab = +b.dataset.a8tab; options(true); }
      else if (b.dataset.a8who) { look = WHO[+b.dataset.a8who][1].slice(); change(); }
      else if (b.dataset.a8set) { const [i, x] = b.dataset.a8set.split(':').map(Number); if (look[i] === x) return; look[i] = x; change(); }
      else if (b.matches('.a8dice')) { look = MAX.map(m => Math.floor(Math.random() * m)); change(); }
      else if (b.matches('.a8no')) close(); else if (b.matches('.a8ok')) save();
    });
    dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Tab') { const L = [...dlg.querySelectorAll('button')], a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
  }
  function options(top) {
    const box = dlg.querySelector('.a8opts'), y = box.scrollTop, w = (i, x) => { const L = look.slice(); L[i] = x; return L; };
    const pics = (i, names) => `<div class="a8grid">${names.map((n, x) => `<button type="button" data-a8set="${i}:${x}" class="${look[i] === x ? 'on' : ''}" aria-pressed="${look[i] === x}">${face(w(i, x), '', i === 5)}<span>${n}</span></button>`).join('')}</div>`;
    const dots = (t, i, cols) => `<h3>${t}</h3><div class="a8dots">${cols.map((c, x) => `<button type="button" data-a8set="${i}:${x}" class="${look[i] === x ? 'on' : ''}" style="--c:${c}" aria-label="${t} ${x + 1}" aria-pressed="${look[i] === x}"></button>`).join('')}</div>`;
    queue.splice(0).forEach(q => { delete asked[q.k]; }); // les images d'un onglet quitté n'attendent plus
    box.innerHTML = [
      () => `<div class="a8grid">${WHO.map((q, i) => `<button type="button" data-a8who="${i}" class="${look[0] === i ? 'on' : ''}" aria-pressed="${look[0] === i}">${face(q[1])}<span>${q[0]}</span></button>`).join('')}</div>`,
      () => (human(look[0]) ? dots('Couleur de peau', 1, SKIN) + dots('Couleur des cheveux', 2, HAIR) : `<p>${WHO[look[0]][0]} garde sa couleur naturelle. Prends un personnage humain pour choisir la peau et les cheveux.</p>`),
      () => (look[3] === 9 ? '' : dots('Couleur du chapeau', 4, HATC)) + pics(3, HAT), () => dots('Couleur de la tenue', 6, SUIT) + pics(5, DRESS), () => pics(7, EXTRA),
    ][tab]();
    box.scrollTop = top ? 0 : y; dlg.querySelectorAll('[data-a8tab]').forEach((b, i) => { b.classList.toggle('on', i === tab); b.setAttribute('aria-selected', i === tab); }); dlg.querySelector('#a8name').textContent = WHO[look[0]][0];
  }
  function change() { const f = document.activeElement, q = f && ['a8set', 'a8who'].map(k => f.dataset[k] && `[data-${k}="${f.dataset[k]}"]`).find(Boolean); options(); if (q) { const e = dlg.querySelector(q); if (e) e.focus({ preventScroll: true }); } dress(); joy = 1; sfx('play'); }
  function dress() { if (J3.state !== 'on') return; const s = studio(); if (act) { s.sc.remove(act); act.free(); } act = build(look, null); act.seed = 1; s.sc.add(act); }
  function loop(ts) {
    raf = 0; if (!dlg || dlg.hidden || dead) return; raf = requestAnimationFrame(loop); if (!act) return; const dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts; t0 += dt; joy = Math.max(0, joy - dt * 1.3);
    if (drag == null) yaw += (0 - yaw) * Math.min(1, dt * .8); act.mood = joy > 0 ? 'win' : ''; J3.moveActor(act, t0, dt); act.rotation.y = yaw + (reduce ? -.25 : Math.sin(t0 * .7) * .45 + (joy > 0 ? (1 - Math.pow(1 - joy, 2)) * Math.PI * 2 : 0));
    const c = dlg.querySelector('.a8view canvas'), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    frame(w, h, 1.08, Math.max(8.3, 6.3 * h / w), .1); const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(S.cv, 0, 0);
  }
  function open() {
    if (!ok()) return toast('Le choix du personnage a besoin de la 3D, qui ne marche pas sur cet appareil.');
    if (!dlg) make(); back = document.activeElement; const i = V && !V.game && me >= 0 && V.pl[me] ? looks(V.pl)[me] : null; look = (mine() || i || WHO[0][1]).slice(); tab = 0; yaw = 0; joy = 0; last = 0; dlg.hidden = false; options(true); dlg.firstChild.focus({ preventScroll: true });
    J3.ready(() => { if (dlg.hidden) return; try { dress(); } catch (e) { console.warn('personnages', e); dead = true; close(); buttons(); return; } if (!raf) raf = requestAnimationFrame(loop); });
  }
  function close() { if (!dlg || dlg.hidden) return; dlg.hidden = true; cancelAnimationFrame(raf); raf = 0; if (act && S) { S.sc.remove(act); act.free(); act = null; } if (back && back.isConnected) back.focus({ preventScroll: true }); }
  function save() { settings.look8 = look.slice(); saveSettings(); close(); tell(); buttons(); if (V && !V.game) { if (mode === 'solo' && V.pl[me]) V.pl[me].lk = mine(); render(); } toast(`Tu joues avec ${WHO[look[0]][0].replace(/^Le /, 'le ').replace(/^La /, 'la ').replace(/^L’/, 'l’')} !`); }
  // Le salon garde mon personnage et le montre aux autres
  function tell() { if (mode === 'net' && mine()) wsSend({ t: 'look', look: mine() }); }

  // ----- Boutons « Mon personnage » : menu du jeu, réglages, salon, fin de partie -----
  const SPOTS = [['#modedesc', () => curGame === '8a'], ['#setuptitle', () => true], ['#lobmode', () => !!lastLobby && !lastLobby.game], ['#rank', () => true]];
  function buttons() {
    SPOTS.forEach(([s, when]) => {
      const at = $(s); let b = at.nextElementSibling; if (!b || !b.classList.contains('a8me')) { b = document.createElement('button'); b.type = 'button'; b.className = 'a8me'; at.after(b); }
      b.hidden = !(ok() && when()); const box = b.closest('.dlg'); if (b.hidden || (box && box.hidden)) return;
      const L = mine(), h = (L ? face(L) : '<i class="a8p a8none">🤠</i>') + `<span><b>Mon personnage</b><small>${L ? WHO[L[0]][0] : 'Choisis ton visage, ton chapeau, ta tenue'}</small></span><em>${L ? 'Changer' : 'Choisir'}</em>`; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('.a8me,#mepic')) open(); });
  return { WHO, looks, build, face, open, close, tell, buttons, mine, ok, key, get dlg() { return dlg; } };
})();
