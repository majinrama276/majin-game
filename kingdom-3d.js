// ---------- Kingdom en 3D : la cité fortifiée. Seul l'affichage change : le jeu, les fenêtres et les boutons sont ceux de emporio-ui.js ----------
const K3 = (() => {
  const U = 1.3, TOP = .3, { tree, pine, rock, flowers, lamp, roof, gable } = P3.deco;
  let T, G, tiles = [], pawns = [], dice = [], marks, tips, water, mill, king, flags, potPile = null, hazeT = 0, pick, sunL, ambient, picks = [], hoverI = -1, view = null, holdUntil = 0, deck, rested = 0;
  const cen = k => (k === 0 ? .8 : k === 11 ? 12.4 : k + 1.1) - 6.6;
  const at = i => { const [x, y] = emXY(i); return [cen(x) * U, cen(y) * U]; };
  const dim = i => { const s = emSide(i); return s === 'k' ? [1.6 * U, 1.6 * U] : s === 'b' || s === 't' ? [U, 1.6 * U] : [1.6 * U, U]; };
  const plain = i => { const c = EM.B[i]; return c.t === 'street'; };

  // ----- Dessus des cases -----
  const FACE3 = { destin: ['#4b2a86', '#efe3ff'], tax: ['#8a4a22', '#ffeedd'], resto: ['#a3561a', '#fff0dc'], shop: ['#b0366e', '#ffe6f2'], casino: ['#1c7a48', '#e2ffee'], castle: ['#5a35a0', '#f1e8ff'], start: ['#c08a1c', '#fff7dc'], jail: ['#4b4d63', '#eef0fa'], pot: ['#b98a12', '#fff8d6'], court: ['#a8323c', '#ffecec'], infra: ['#33507e', '#eef4ff'] };
  function lines(x, txt, w) { const out = []; let l = ''; for (const m of txt.split(' ')) { const t = l ? l + ' ' + m : m; if (x.measureText(t).width > w && l) { out.push(l); l = m; } else l = t; } out.push(l); return out; }
  function write(x, txt, cx, cy, w, h, col, max = 44) {
    let f = max, L; for (; f > 12; f -= 2) { x.font = `900 ${f}px Nunito,system-ui,sans-serif`; L = lines(x, txt, w); if (L.length * f * 1.04 <= h && L.every(l => x.measureText(l).width <= w)) break; }
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((l, k) => x.fillText(l, cx, cy + (k - (L.length - 1) / 2) * f * 1.04 + 2)); return f;
  }
  function paint(x, w, h, v, i) {
    const c = EM.B[i], s = emSide(i), cell = v.cells[i], own = cell && cell[0] >= 0 ? EM.COL[cell[0]] : null, st = c.t === 'street', [ink, bg] = st ? ['#2a1a10', '#fff6df'] : FACE3[c.t];
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg); g.addColorStop(1, st ? '#efdcb0' : bg); x.fillStyle = st ? g : ink; x.fillRect(0, 0, w, h);
    const name = cell ? cell[2] : c.n, sub = cell ? String(own ? cell[3] : c.p) : c.t === 'tax' ? emTaxText(c) : c.t === 'pot' ? emMoney(emPotOf(v)) : '';
    let bx = 0, by = 0, bw = w, bh = h;
    if (st) {
      const q = EM.Q[c.q].c, z = s === 'b' || s === 't' ? h * .25 : w * .22; x.fillStyle = q;
      if (s === 'b' || s === 't') { x.fillRect(0, 0, w, z); by = z; bh = h - z; } else if (s === 'l') { x.fillRect(w - z, 0, z, h); bw = w - z; } else { x.fillRect(0, 0, z, h); bx = z; bw = w - z; }
      x.fillStyle = '#0003'; if (s === 'b' || s === 't') x.fillRect(0, z - 5, w, 5); else x.fillRect(s === 'l' ? w - z : z - 5, 0, 5, h);
    } else { // le décor occupe le fond de la case, le nom est devant
      if (s === 'b' || s === 't') { by = h * .54; bh = h * .46; } else if (s === 'l') { bx = w * .42; bw = w * .58; } else if (s === 'r') { bw = w * .58; } else { by = h * .66; bh = h * .34; }
    }
    if (own) { x.lineWidth = 15; x.strokeStyle = own; x.strokeRect(7, 7, w - 14, h - 14); }
    const m = own ? 17 : 9, ph = sub ? (s === 'k' ? 40 : 38) : 0, col = st ? ink : '#fff';
    write(x, name, bx + bw / 2, by + (bh - ph) / 2 + (own && (s === 'l' || s === 'r') ? 6 : 2), bw - m * 2, bh - ph - (own ? 18 : 12), col, s === 'k' ? 44 : 38);
    if (sub) { const cy = by + bh - (own ? 35 : 25); x.font = '900 31px Nunito,system-ui,sans-serif'; const tw = x.measureText(sub).width + 26; x.fillStyle = own || (st ? '#6b2a1a' : '#0006'); x.beginPath(); x.roundRect(bx + bw / 2 - tw / 2, cy - 18, tw, 36, 18); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(sub, bx + bw / 2, cy + 2); }
  }

  // ----- Bâtiments des cases spéciales (environ 1 × 1, posés au fond de la case) -----
  const win = (g, x, y, z, w = .1, h = .14, ry = 0) => g.add(G.box(w, h, .03), '#ffd67a', x, y, z, { ry });
  const coin = (b, x, y, z, r = .09) => b.add(G.cyl(r, r, .035, 12), Math.random() < .5 ? '#ffd23f' : '#f2b51d', x, y, z, { ry: Math.random() * 3 });
  const BUILD = {
    start(b, g) { [-1, 1].forEach(s => { b.add(G.box(.5, 1.25, .5), '#efdcb4', s * .62, .62, 0, { jit: .05 }); b.add(G.box(.58, .1, .58), '#fff3d2', s * .62, 1.27, 0); for (let k = 0; k < 4; k++) b.add(G.box(.13, .15, .13), '#fff3d2', s * .62 + (k % 2 ? .2 : -.2), 1.39, k < 2 ? .2 : -.2); win(g, s * .62, .8, .26); b.add(G.cyl(.02, .02, .6, 5), '#5a3a1c', s * .62, 1.65, 0); b.add(G.box(.3, .2, .02), '#d63a3a', s * .62 + .16, 1.83, 0); }); b.add(G.box(.8, .34, .42), '#efdcb4', 0, 1.08, 0); b.add(G.tor(.36, .06, Math.PI, 14), '#c9a227', 0, .72, .22); b.add(G.box(1, .06, .5), '#c9a227', 0, 1.28, 0); g.add(G.box(.62, .8, .02), '#ffe9a0', 0, .4, -.06); for (let k = -2; k <= 2; k++) b.add(G.box(.03, .5, .04), '#5a3a1c', k * .13, .95, .1); },
    jail(b, g) { b.add(G.cyl(.62, .74, 1.3, 9), '#7d8097', 0, .65, 0, { jit: .16 }); b.add(G.cyl(.74, .64, .16, 9), '#9296ad', 0, 1.36, 0); for (let k = 0; k < 9; k++) b.add(G.box(.17, .18, .13), '#9296ad', Math.sin(k * .698) * .66, 1.52, Math.cos(k * .698) * .66, { ry: k * .698 }); b.add(G.box(.62, .72, .1), '#23242f', 0, .4, .62); g.add(G.box(.1, .06, .02), '#ff5a3c', -.1, .5, .68); g.add(G.box(.1, .06, .02), '#ff5a3c', .1, .5, .68); for (let k = -2; k <= 2; k++) b.add(G.cyl(.025, .025, .74, 5), '#c4c8da', k * .13, .4, .7); [-1, 1].forEach(s => { for (let k = 0; k < 5; k++) b.add(G.tor(.07, .022, 6.28, 8), '#b9bdd0', s * (.72 + k * .02), 1.1 - k * .16, .35, { ry: k % 2 ? 1.5 : 0 }); }); },
    pot(b) { b.add(G.box(1.3, .5, .8), '#8a4a1c', 0, .25, -.05); b.add(G.cyl(.4, .4, 1.3, 12), '#a35c24', 0, .78, -.42, { rz: Math.PI / 2, s: [1, 1, .55] }); [-.5, 0, .5].forEach(x => { b.add(G.box(.12, .54, .86), '#ffd25a', x, .26, -.05); b.add(G.box(.12, .44, .1), '#ffd25a', x, .8, -.2); }); b.add(G.box(.24, .26, .08), '#fff0a8', 0, .34, .39); },
    court(b, g) { b.add(G.box(1.6, .12, 1), '#efe6dc', 0, .06, 0); b.add(G.box(1.46, .12, .88), '#fff7ec', 0, .18, 0); for (let k = 0; k < 5; k++) b.add(G.cyl(.075, .085, .72, 9), '#fff7ec', (k - 2) * .31, .6, .34); b.add(G.box(1.3, .72, .5), '#d9b9ae', 0, .6, -.1); b.add(G.box(1.5, .1, .92), '#fff7ec', 0, 1.01, 0); gable(b, 1.55, .95, .42, '#b83a44', 1.05); g.add(G.box(.26, .5, .02), '#ffb08a', 0, .5, .16); b.add(G.cyl(.03, .03, .55, 6), '#ffd25a', 0, 1.7, .1); b.add(G.box(.74, .035, .035), '#ffd25a', 0, 1.95, .1, { rz: .12 }); [-1, 1].forEach(s => { b.add(G.cyl(.14, .06, .07, 10), '#ffd25a', s * .36, 1.72 + s * .045, .1); b.add(G.cyl(.008, .008, .2, 4), '#ffd25a', s * .36, 1.84 + s * .045, .1); }); },
    destin(b, g) { b.add(G.cyl(.32, .4, .16, 10), '#3a1f66', 0, .08, 0); b.add(G.cyl(.14, .24, .18, 10), '#ffd25a', 0, .24, 0); for (let k = 0; k < 4; k++) b.add(G.cone(.06, .2, 5), '#ffd25a', Math.cos(k * 1.57 + .8) * .22, .38, Math.sin(k * 1.57 + .8) * .22); g.add(G.sph(.3, 18), '#b57bff', 0, .62, 0, { smooth: 1 }); g.add(G.sph(.1, 8), '#fff', -.1, .74, .2); },
    tax(b) { b.add(G.box(.62, .34, .46), '#6b3a1a', 0, .17, -.05); b.add(G.box(.66, .06, .5), '#8a5226', 0, .37, -.05); for (let k = 0; k < 6; k++) coin(b, -.2, .42 + k * .036, -.05); for (let k = 0; k < 9; k++) coin(b, .04, .42 + k * .036, -.08); for (let k = 0; k < 4; k++) coin(b, .24, .42 + k * .036, .02); b.add(G.box(.34, .015, .24), '#fff6df', -.05, .405, .14, { ry: .2 }); b.add(G.cyl(.04, .04, .28, 8), '#fff6df', -.05, .43, .24, { rz: Math.PI / 2, ry: .2 }); },
    rail(b, g) { b.add(G.box(.62, .4, .42), '#8c2f2f', -.12, .46, 0); b.add(G.box(.7, .07, .5), '#ffd25a', -.12, .69, 0); b.add(G.box(.54, .06, .4), '#5c1f1f', -.12, .75, 0); win(g, -.25, .53, .22, .14, .16); win(g, .01, .53, .22, .14, .16); [[-.36, .2], [.14, .17]].forEach(([x, r]) => [-1, 1].forEach(s => { b.add(G.tor(r, .035, 6.28, 14), '#3a2414', x, r, s * .27); for (let k = 0; k < 3; k++) b.add(G.box(r * 1.9, .03, .025), '#8a5a2b', x, r, s * .27, { rz: k * 1.05 }); })); b.add(G.box(.2, .06, .3), '#8a5a2b', .3, .42, 0); b.add(G.cyl(.025, .025, .4, 5), '#8a5a2b', .4, .24, 0, { rz: 1.5 }); b.add(G.sph(.13, 8), '#a8693a', .62, .38, 0, { s: [1.4, .9, .8] }); b.add(G.cyl(.05, .07, .24, 6), '#a8693a', .77, .52, 0, { rz: -.6 }); b.add(G.sph(.07, 7), '#a8693a', .86, .62, 0, { s: [1.5, .9, .8] }); [[.52, .06], [.52, -.06], [.72, .06], [.72, -.06]].forEach(([x, z]) => b.add(G.cyl(.028, .024, .28, 5), '#7a4726', x, .14, z)); },
    port(b, g) { g.add(G.box(1.05, .05, .82), '#38b6e0', 0, .03, 0); b.add(G.cyl(.15, .22, .85, 10), '#fff4e2', -.3, .45, -.12); [.3, .62].forEach(y => b.add(G.cyl(.185, .2, .13, 10), '#d63a3a', -.3, y, -.12)); g.add(G.cyl(.11, .11, .14, 8), '#ffe27a', -.3, .95, -.12); b.add(G.cone(.18, .2, 10), '#d63a3a', -.3, 1.12, -.12); b.add(G.cyl(.2, .1, .16, 8), '#8a4f28', .22, .12, .12, { s: [1.5, 1, .8] }); b.add(G.cyl(.018, .018, .62, 5), '#5a3418', .22, .5, .12); b.add(G.cone(.24, .46, 3), '#fff', .3, .52, .12, { s: [.8, 1, .12] }); b.add(G.cone(.14, .34, 3), '#ffd25a', .08, .46, .12, { s: [.8, 1, .12] }); },
    air(b, g) { b.add(G.cyl(.3, .38, .62, 8), '#8b93b0', -.05, .31, -.05, { jit: .14 }); b.add(G.cyl(.42, .32, .1, 8), '#b6bdd6', -.05, .67, -.05); b.add(G.sph(.17, 9), '#b8772f', -.05, .9, 0, { s: [.95, 1, 1.3] }); b.add(G.sph(.12, 9), '#fff3da', -.05, 1.1, .16); b.add(G.cone(.05, .14, 5), '#ffb52e', -.05, 1.08, .31, { rx: 1.7 }); b.add(G.sph(.02, 5), '#1b1008', -.12, 1.13, .25); b.add(G.sph(.02, 5), '#1b1008', .02, 1.13, .25); [-1, 1].forEach(s => { for (let k = 0; k < 4; k++) b.add(G.box(.34 - k * .05, .035, .12), k % 2 ? '#f3d9a4' : '#d99a4a', -.05 + s * (.28 + k * .02), 1.12 - k * .06, -.02 - k * .07, { rz: s * .55, jit: .1 }); }); win(g, -.05, .34, .31, .12, .2); },
    resto(b, g) { b.add(G.box(.82, .5, .52), '#8a4f28', 0, .25, -.05, { jit: .06 }); gable(b, 1, .7, .36, '#c0592b', .5, 0, -.05); b.add(G.box(.18, .32, .03), '#3d1f0c', 0, .16, .22); win(g, -.26, .28, .22, .15, .15); win(g, .26, .28, .22, .15, .15); b.add(G.cyl(.12, .12, .24, 9), '#a8692f', .5, .12, .2); b.add(G.cyl(.125, .125, .035, 9), '#44444f', .5, .13, .2); g.add(G.cyl(.1, .085, .2, 9), '#ffc53d', -.52, .55, .2); b.add(G.sph(.1, 7), '#fff', -.52, .67, .2, { s: [1, .5, 1] }); b.add(G.cyl(.02, .02, .45, 5), '#5e3315', -.52, .22, .2); },
    shop(b, g) { b.add(G.box(.86, .5, .42), '#ffeccb', 0, .25, -.12); b.add(G.box(.94, .07, .5), '#8c2458', 0, .53, -.12); for (let k = 0; k < 7; k++) b.add(G.box(.135, .035, .34), k % 2 ? '#fff' : '#e8468c', (k - 3) * .135, .44, .2, { rx: .45 }); b.add(G.box(.8, .2, .15), '#a8692f', 0, .1, .22); ['#ff5d5d', '#5dc8ff', '#c08aff', '#ffd23f'].forEach((c, k) => b.add(G.cyl(.04, .06, .12, 7), c, -.27 + k * .18, .26, .23)); b.add(G.cyl(.21, .21, .06, 16), '#8c2458', 0, .78, -.08, { rx: 1.57 }); g.add(G.box(.05, .2, .02), '#ffe27a', -.08, .78, -.03); g.add(G.box(.05, .2, .02), '#ffe27a', .08, .78, -.03); g.add(G.box(.05, .15, .02), '#ffe27a', -.035, .8, -.03, { rz: .6 }); g.add(G.box(.05, .15, .02), '#ffe27a', .035, .8, -.03, { rz: -.6 }); },
    casino(b, g) { b.add(G.box(.96, .36, .5), '#7a1530', 0, .18, -.12); b.add(G.box(1.02, .06, .56), '#ffd25a', 0, .39, -.12); const C = ['#2fa35a', '#ffd23f', '#d63a3a', '#2f74d8', '#9b4fc4', '#ff9a3d', '#2fa35a', '#ffd23f', '#d63a3a', '#2f74d8']; for (let k = 0; k < 10; k++) { const a = k * .628; b.add(new T.CylinderGeometry(.42, .42, .07, 3, 1, false, a, .628), C[k], 0, .82, 0, { rx: Math.PI / 2 }); g.add(G.sph(.04, 6), k % 2 ? '#fff6c0' : '#ffd23f', Math.sin(a) * .46, .82 + Math.cos(a) * .46, .02); } b.add(G.tor(.43, .035), '#ffd25a', 0, .82, .03); b.add(G.sph(.08, 8), '#ffd25a', 0, .82, .06); win(g, -.28, .18, .14, .16, .18); win(g, .28, .18, .14, .16, .18); b.add(G.box(.18, .28, .03), '#2b0a14', 0, .14, .14); },
    castle(b, g) { b.add(G.box(.62, .42, .42), '#f4e4c4', 0, .21, -.05); b.add(G.box(.32, .7, .3), '#fff0d2', 0, .4, -.1); [[-.36, .16], [.36, .16], [-.36, -.26], [.36, -.26]].forEach(([x, z]) => { b.add(G.cyl(.12, .14, .62, 9), '#ead6b0', x, .31, z); b.add(G.cone(.17, .32, 9), '#7a45d6', x, .78, z); }); roof(b, .42, .4, .38, '#7a45d6', .75, 0, -.1); b.add(G.box(.16, .24, .03), '#6b3a16', 0, .12, .17); win(g, 0, .56, .06, .09, .13); win(g, -.36, .4, .29, .06, .1); win(g, .36, .4, .29, .06, .1); b.add(G.box(.2, .11, .015), '#ffd25a', .11, 1.2, -.1); b.add(G.cyl(.012, .012, .24, 4), '#5a3a1c', 0, 1.16, -.1); },
  };
  const GLOW3 = { destin: ['#a45cff', 1.7, .62], casino: ['#ffd25a', 1.7, .8], port: ['#ffe27a', 1, .95], jail: ['#ff5a3c', 1.1, .5], resto: ['#ffb03d', 1.1, .4], shop: ['#ff7ac0', 1.2, .7], castle: ['#b58aff', 1.4, .6], start: ['#ffd25a', 1.8, .5] };

  // ----- Villas et palais -----
  function villa(b, g, x, z, col, s = 1) { b.at(x, 0, z, 0, s, b => { g.m.push(b.m[b.m.length - 1]); b.add(G.box(.3, .24, .28), '#fff4df', 0, .12, 0); gable(b, .4, .36, .2, col, .24); b.add(G.box(.07, .13, .02), '#6b3a16', 0, .065, .145); win(g, -.095, .15, .145, .06, .07); win(g, .095, .15, .145, .06, .07); b.add(G.box(.05, .14, .05), '#a8674a', .1, .4, -.05); g.m.pop(); }); }
  function palace(b, g, x, z, col) { b.at(x, 0, z, 0, .92, b => { g.m.push(b.m[b.m.length - 1]); b.add(G.box(.7, .4, .36), '#fff4df', 0, .2, 0); b.add(G.box(.76, .05, .42), '#ffd25a', 0, .42, 0); b.add(G.box(.3, .3, .3), '#fff4df', 0, .57, 0); b.add(G.sph(.2, 14), '#ffd25a', 0, .73, 0, { smooth: 1 }); b.add(G.cone(.03, .2, 6), '#ffd25a', 0, 1, 0); [-1, 1].forEach(s => { b.add(G.cyl(.1, .11, .62, 9), '#fff4df', s * .36, .31, .08); b.add(G.cone(.15, .26, 9), col, s * .36, .75, .08); win(g, s * .17, .22, .19, .08, .14); }); b.add(G.box(.12, .2, .03), '#6b3a16', 0, .1, .185); g.m.pop(); }); }

  // ----- Les 12 pions sculptés, sur un socle de la couleur du joueur -----
  const FIG = [
    b => { b.add(G.cyl(.25, .22, .2, 14), '#ffd23f', 0, .14, 0); for (let k = 0; k < 6; k++) { const a = k * 1.047; b.add(G.cone(.075, .28, 5), '#ffd23f', Math.sin(a) * .21, .36, Math.cos(a) * .21); b.add(G.sph(.042, 7), ['#ff4d6d', '#4dc3ff', '#7ae05a'][k % 3], Math.sin(a) * .23, .52, Math.cos(a) * .23); b.add(G.sph(.035, 6), k % 2 ? '#ff4d6d' : '#4dc3ff', Math.sin(a + .5) * .245, .14, Math.cos(a + .5) * .245); } b.add(G.sph(.2, 12), '#b81f3a', 0, .24, 0, { s: [1, .9, 1] }); },
    b => { b.add(G.cyl(.34, .34, .04, 20), '#23202c', 0, .06, 0); b.add(G.cyl(.23, .2, .44, 18), '#2d2938', 0, .29, 0); b.add(G.cyl(.215, .21, .09, 18), '#d63a3a', 0, .14, 0); b.add(G.cyl(.22, .23, .02, 18), '#4a4458', 0, .51, 0); },
    b => { b.add(G.box(.3, .15, .62), '#e23b3b', 0, .2, 0); b.add(G.box(.26, .15, .3), '#bfeaff', 0, .34, -.03); b.add(G.box(.28, .03, .32), '#e23b3b', 0, .43, -.03); [[-.16, .19], [.16, .19], [-.16, -.19], [.16, -.19]].forEach(([x, z]) => { b.add(G.cyl(.09, .09, .07, 12), '#1f1d26', x, .1, z, { rz: Math.PI / 2 }); b.add(G.cyl(.045, .045, .08, 8), '#dfe4ee', x, .1, z, { rz: Math.PI / 2 }); }); [-.09, .09].forEach(x => b.add(G.sph(.04, 7), '#fff6b0', x, .22, .31)); b.add(G.box(.28, .04, .04), '#dfe4ee', 0, .13, .32); },
    null,
    b => { b.add(G.cyl(.17, .09, .16, 10), '#8a4f28', 0, .13, 0, { s: [1, 1, 1.9] }); b.add(G.cyl(.18, .18, .03, 10), '#c98a4a', 0, .22, 0, { s: [1, 1, 1.9] }); b.add(G.cyl(.018, .018, .7, 6), '#5a3418', 0, .56, 0); b.add(G.cone(.26, .52, 3), '#fff', .1, .56, .02, { s: [.75, 1, .12], ry: .5 }); b.add(G.cone(.18, .42, 3), '#ff6b4a', -.12, .5, .06, { s: [.75, 1, .12], ry: .5 }); b.add(G.box(.14, .08, .015), '#ffd23f', .07, .92, 0); },
    b => { b.add(G.sph(.17, 12), '#e8a33a', 0, .2, -.1, { smooth: 1, s: [1, 1, 1.35] }); for (let k = 0; k < 11; k++) { const a = k * .571; b.add(G.sph(.095, 7), k % 2 ? '#a8501c' : '#c4651f', Math.sin(a) * .175, .42 + Math.cos(a) * .175, .1); } b.add(G.sph(.17, 14), '#f2b84b', 0, .42, .16, { smooth: 1 }); b.add(G.sph(.085, 10), '#fff0cf', 0, .37, .3, { smooth: 1, s: [1.1, .8, .8] }); b.add(G.sph(.03, 6), '#3a1c0c', 0, .41, .37); [-.07, .07].forEach(x => b.add(G.sph(.022, 6), '#20120a', x, .47, .315)); [[-.1, .1], [.1, .1], [-.1, -.24], [.1, -.24]].forEach(([x, z]) => b.add(G.cyl(.05, .055, .16, 7), '#e8a33a', x, .1, z)); b.add(G.cyl(.02, .02, .3, 5), '#e8a33a', .06, .34, -.32, { rx: -.5 }); b.add(G.sph(.055, 7), '#a8501c', .06, .48, -.38); },
    b => { b.add(G.sph(.18, 12), '#3aa655', 0, .24, -.05, { smooth: 1, s: [1, 1.1, 1.3] }); b.add(G.sph(.13, 10), '#e8e08a', 0, .22, .08, { s: [.9, 1.1, .8] }); b.add(G.cyl(.07, .11, .28, 8), '#3aa655', 0, .46, .1, { rx: .3 }); b.add(G.sph(.12, 12), '#3aa655', 0, .62, .2, { smooth: 1, s: [1, .85, 1.35] }); [-1, 1].forEach(s => { b.add(G.cone(.03, .13, 5), '#fff3c4', s * .06, .74, .12, { rx: -.4 }); b.add(G.sph(.026, 6), '#1b1008', s * .08, .66, .28); b.add(G.cone(.24, .4, 3), '#e2552a', s * .28, .48, -.1, { rz: -s * 1.1, s: [.8, 1, .12] }); b.add(G.cyl(.05, .06, .14, 6), '#2f8d4a', s * .11, .09, .06); }); for (let k = 0; k < 5; k++) b.add(G.cone(.035, .1, 4), '#ffd23f', 0, .52 - k * .085, -.06 - k * .075, { rx: -.6 }); b.add(G.cone(.08, .42, 7), '#3aa655', .04, .15, -.4, { rx: -1.75 }); },
    b => { b.add(G.cyl(.3, .18, .13, 8), '#a5f3ff', 0, .52, 0, { jit: .3, s: [1, -1, 1] }); b.add(G.cyl(.19, .3, .13, 8), '#c9f8ff', 0, .52, 0, { jit: .35 }); b.add(G.cone(.3, .4, 8), '#5fd8f5', 0, .26, 0, { rx: Math.PI, jit: .45 }); b.add(G.cyl(.09, .13, .08, 8), '#ffd23f', 0, .07, 0); },
    b => { b.add(G.sph(.2, 14), '#c4641f', 0, .22, 0, { s: [1, .95, .4] }); b.add(G.sph(.15, 14), '#c4641f', 0, .42, 0, { s: [1, .9, .4] }); b.add(G.cyl(.06, .06, .03, 12), '#2a1408', 0, .33, .075, { rx: Math.PI / 2 }); b.add(G.box(.06, .42, .04), '#4a2612', 0, .7, .03); b.add(G.box(.1, .13, .045), '#2a1408', 0, .95, .03); [-1, 1].forEach(s => [0, 1].forEach(k => b.add(G.sph(.022, 5), '#ffd23f', s * .07, .92 + k * .06, .03))); [-1, 0, 1].forEach(k => b.add(G.box(.006, .72, .01), '#fff6dc', k * .016, .56, .085)); b.add(G.box(.12, .025, .03), '#2a1408', 0, .17, .08); },
    b => { b.add(G.cyl(.14, .13, .46, 14), '#f4f6fb', 0, .36, 0, { smooth: 1 }); b.add(G.cone(.145, .28, 14), '#e23b3b', 0, .73, 0); b.add(G.sph(.07, 10), '#4dc3ff', 0, .46, .1, { s: [1, 1, .6] }); b.add(G.tor(.07, .016), '#8a93a8', 0, .46, .125); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; b.add(G.box(.03, .26, .17), '#e23b3b', Math.sin(a) * .18, .2, Math.cos(a) * .18, { ry: a, rx: 0 }); } b.add(G.cone(.09, .16, 8), '#ff9a2e', 0, .06, 0, { rx: Math.PI }); },
    b => { b.add(G.sph(.16, 12), '#e8742a', 0, .22, -.08, { smooth: 1, s: [1, 1.05, 1.25] }); b.add(G.sph(.1, 10), '#fff3e2', 0, .22, .07, { s: [1, 1.2, .8] }); b.add(G.sph(.16, 12), '#e8742a', 0, .45, .1, { smooth: 1, s: [1.1, .9, 1] }); b.add(G.cone(.09, .2, 8), '#fff3e2', 0, .41, .27, { rx: Math.PI / 2 }); b.add(G.sph(.028, 6), '#20120a', 0, .42, .37); [-1, 1].forEach(s => { b.add(G.cone(.07, .18, 4), '#e8742a', s * .1, .63, .06, { rz: -s * .15 }); b.add(G.cone(.035, .1, 4), '#2a1408', s * .1, .63, .085, { rz: -s * .15 }); b.add(G.sph(.022, 6), '#20120a', s * .07, .49, .235); b.add(G.cyl(.04, .045, .14, 6), '#5a2a12', s * .08, .08, .06); }); b.add(G.sph(.11, 9), '#e8742a', .1, .3, -.32, { s: [.9, 1.7, 1], rx: -.5 }); b.add(G.sph(.075, 8), '#fff', .1, .47, -.4); },
    b => { for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785; [-1, 1].forEach(s => b.add(G.sph(.12, 10), k % 2 ? '#3fae4a' : '#4cc257', Math.sin(a) * .17 + Math.cos(a) * s * .055, .56 + Math.cos(a) * .17 - Math.sin(a) * s * .055, 0, { s: [1, 1, .4] })); } b.add(G.sph(.04, 6), '#d9f59a', 0, .56, .05); b.add(G.cyl(.022, .035, .42, 6), '#2f8d3a', 0, .23, 0, { rz: .1 }); b.add(G.ico(.1), '#5fb04a', .1, .1, .04); },
  ];
  function pawn(col, pi, name, mine) {
    const g = new T.Group(), body = new T.Group(), k = EM.PIONS.indexOf(pi), b = new P3.Kit(), dark = new T.Color(col).multiplyScalar(.6).getStyle();
    b.add(G.cyl(.3, .36, .14, 24), col, 0, .07, 0); b.add(G.tor(.32, .03), '#fff', 0, .135, 0, { rx: Math.PI / 2 }); b.add(G.cyl(.27, .27, .03, 24), dark, 0, .15, 0);
    if (FIG[k]) b.at(0, .16, 0, 0, 1, FIG[k]); body.add(b.mesh());
    if (k === 3) { const h = P3.horse('#a8622e', '#3b1f10', { cloth: col }); h.scale.setScalar(.5); h.position.y = .16; body.add(h); g.horse = h; }
    g.add(body); g.body = body;
    const ring = new T.Mesh(new T.RingGeometry(.4, .52, 32), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; ring.userData.own = 1; g.add(ring); g.ring = ring;
    const l = P3.label(emShort(name, 12), col, P3.mobile ? .0105 : .0062); l.position.y = 1.75; g.add(l); g.tag = l; g.k = k; g.scale.setScalar(1.12); return g;
  }

  // ----- La cité -----
  function build() {
    T = P3.T; G = P3.G; const s = this.scene, M = P3.M, E = 6.6 * U, IN = 5 * U, { rnd } = P3;
    s.background = new T.Color('#5d3f63'); s.fog = new T.Fog('#6d4866', 40, 95);
    sunL = P3.lights(s, { sky: '#ffd9c4', ground: '#6f7a4a', hemi: 1.45, sun: '#ffcf8f', power: 3.1, from: [-13, 17, 9], r: 13, rim: '#ff7aa8', rimPower: .9 }); ambient = s.children.find(o => o.isHemisphereLight);
    const b = new P3.Kit(), g = new P3.Kit();
    // Campagne autour de la cité
    const land = new T.CircleGeometry(90, 60, 0, Math.PI * 2); b.add(land, '#7f8f42', 0, -.55, 0, { rx: -Math.PI / 2 });
    for (let i = 0; i < 42; i++) { const a = rnd(0, 6.28), r = rnd(13, 34); b.add(G.cyl(rnd(1.4, 3.6), rnd(3.6, 4.2), .05, 11), ['#8a9a48', '#969f4c', '#6f8840', '#b79c50'][i % 4], Math.sin(a) * r, -.53 + i * .0006, Math.cos(a) * r); }
    // Les douves, puis la terrasse de pierre
    water = new T.Mesh(new T.PlaneGeometry(2 * E + 5.6, 2 * E + 5.6), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float t;float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float w=n(p*1.3+vec2(t*.3,t*.2));vec3 c=mix(vec3(.10,.42,.62),vec3(.20,.66,.76),w);c=mix(c,vec3(.98,.62,.45),smoothstep(-4.,14.,p.y)*.35);float cr=abs(n(p*vec2(1.2,2.4)+vec2(t*.3,-t*.35))-.5);c+=smoothstep(.04,0.,cr)*.28;
      float e=max(abs(p.x),abs(p.y));float a=${(E + 2.8).toFixed(2)}-e;c=mix(c,vec3(1.),smoothstep(.16+.05*sin(t*1.2),0.,abs(a-.12))*.7);gl_FragColor=vec4(c,1.);}` })); water.rotation.x = -Math.PI / 2; water.position.y = -.46; s.add(water);
    b.add(G.box(2 * E + .9, 1, 2 * E + .9), '#8f7a64', 0, -.45, 0, { jit: .05 });
    const wall = E + .35; [[0, -wall, 0, .62], [-wall, 0, 1, .5], [wall, 0, 1, .5], [0, wall, 0, .26]].forEach(([x, z, v, h]) => { b.add(G.box(1, 1, 1), '#cbb594', x, h / 2, z, { s: v ? [.42, h, 2 * E + .4] : [2 * E + .4, h, .42], jit: .04 }); for (let k = -13; k <= 13; k++) b.add(G.box(.32, .2, .46), '#e2cfae', v ? x : k * .64, h + .1, v ? k * .64 : z, { ry: v ? Math.PI / 2 : 0, jit: .1 }); });
    // Tours d'angle
    const tour = (x, z, h) => { b.add(G.cyl(.62, .76, h + 1, 12), '#d6c19c', x, h / 2 - .5, z, { jit: .1 }); b.add(G.cyl(.76, .64, .2, 12), '#ecdab8', x, h, z); b.add(G.cone(.82, 1, 12), '#b3402e', x, h + .58, z, { jit: .1 }); b.add(G.cyl(.02, .02, .5, 5), '#5a3a1c', x, h + 1.2, z); win(g, x, h * .6, z + .68, .14, .26); s.add(P3.glow('#ffbe55', 1.6, x, h * .6, z + .9, .35)); };
    tour(-wall, -wall, 1.7); tour(wall, -wall, 1.7); tour(-wall, wall, .8); tour(wall, wall, .8);
    // Cour intérieure : pelouse, pavés, allées
    b.add(G.box(IN * 2 - .1, .3, IN * 2 - .1), '#86b04e', 0, 0, 0); for (let i = 0; i < 90; i++) b.add(G.cyl(rnd(.3, .9), rnd(.3, .9), .01, 7), ['#8fbb55', '#79a446', '#9cc75e'][i % 3], rnd(-5.4, 5.4), .152 + i * .00012, rnd(-5.4, 5.4));
    const pave = (x, z, w, d) => { for (let i = -w / 2; i < w / 2 - .01; i += .42) for (let j = -d / 2; j < d / 2 - .01; j += .3) { const X = x + i + .21 + ((Math.round(j / .3) & 1) ? .1 : -.1), Z = z + j + .15; b.add(G.box(.38, .05, .26), ['#d8c09a', '#c9ae84', '#e4d0ac', '#bfa47c'][Math.floor(rnd(0, 4))], X, .175, Z, { ry: rnd(-.05, .05) }); } };
    pave(0, 1.9, 7.2, 5.6); pave(0, 5.55, 1.7, 1.7); pave(5, 1.9, 2.8, 1.2); pave(-5, 1.9, 2.8, 1.2);
    // Le grand château de Majin sur sa butte
    b.add(G.cyl(2.5, 3, .5, 14), '#7ea64a', 0, .35, -2.9, { jit: .14 }); b.add(G.cyl(2.25, 2.4, .25, 14), '#b9a58c', 0, .62, -2.9, { jit: .1 });
    const roofK = new P3.Kit();
    b.at(0, .72, -3, 0, 1.12, b => { g.m.push(b.m[b.m.length - 1]);
      b.add(G.box(1.9, .85, 1.4), '#f4e4c4', 0, .42, -.05, { jit: .05 }); b.add(G.box(.95, 1.4, .85), '#fff0d2', 0, .8, -.2, { jit: .05 }); [[-1.05, .6], [1.05, .6], [-1.05, -.75], [1.05, -.75]].forEach(([x, z]) => { b.add(G.cyl(.32, .38, 1.25, 10), '#ead6b0', x, .62, z, { jit: .08 }); b.add(G.cyl(.4, .34, .14, 10), '#fff0d2', x, 1.28, z); win(g, x, .85, z + .35, .12, .24); });
      for (let i = -3; i <= 3; i++) b.add(G.box(.16, .16, .12), '#fff0d2', i * .27, .92, .6); b.add(G.box(.5, .6, .1), '#6b3a16', 0, .3, .64); b.add(G.cyl(.25, .25, .1, 14), '#6b3a16', 0, .6, .64, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) b.add(G.box(1.1 - i * .06, .12, .3), i % 2 ? '#d9c4a0' : '#c9b08a', 0, -.06 - i * .13, .82 + i * .26); win(g, -.24, 1.15, .24, .14, .28); win(g, .24, 1.15, .24, .14, .28); win(g, -.6, .5, .66, .14, .24); win(g, .6, .5, .66, .14, .24); g.m.pop(); });
    roofK.at(0, .72, -3, 0, 1.12, b => { [[-1.05, .6], [1.05, .6], [-1.05, -.75], [1.05, -.75]].forEach(([x, z]) => { b.add(G.cone(.48, .75, 10), '#c23a2e', x, 1.72, z, { jit: .1 }); b.add(G.sph(.05, 6), '#ffd25a', x, 2.12, z); }); roof(b, 1.2, 1.1, .85, '#c23a2e', 1.5, 0, -.2); b.add(G.sph(.08, 8), '#ffd25a', 0, 2.38, -.2); }); s.add(roofK.mesh());
    flags = []; [[-1.05, .6], [1.05, .6], [0, -.2]].forEach(([x, z], i) => { const f = new P3.Kit(); f.add(G.box(.42, .24, .02), '#ffd25a', .22, 0, 0); const m = f.mesh(M.gold); const y = .72 + (i === 2 ? 2.85 : 2.42) * 1.12; m.position.set(x * 1.12, y, -3 + z * 1.12); s.add(m); flags.push(m); b.add(G.cyl(.018, .018, .6, 5), '#5a3a1c', x * 1.12, y - .16, -3 + z * 1.12); }); s.add(P3.glow('#ffcf6a', 6, 0, 1.6, -2, .32));
    // Le roi Majin
    const kg = new P3.Kit(); kg.add(G.cyl(.18, .36, .62, 14), '#c4283c', 0, .4, 0, { smooth: 1 }); kg.add(G.cyl(.37, .39, .1, 14), '#fff', 0, .1, 0); kg.add(G.sph(.25, 16), '#e9b98a', 0, .86, 0, { smooth: 1 }); kg.add(G.sph(.2, 10), '#3a2113', 0, .76, .09, { s: [1, .9, .9] }); kg.add(G.sph(.035, 6), '#1c0d05', -.09, .92, .23); kg.add(G.sph(.035, 6), '#1c0d05', .09, .92, .23); kg.add(G.cyl(.25, .22, .13, 10), '#ffd25a', 0, 1.1, 0); for (let i = 0; i < 6; i++) kg.add(G.cone(.055, .18, 4), '#ffd25a', Math.cos(i * 1.047) * .21, 1.22, Math.sin(i * 1.047) * .21); kg.add(G.cyl(.025, .025, .95, 6), '#ffd25a', .36, .5, .08); kg.add(G.sph(.08, 8), '#ff3b5c', .36, 1.02, .08); king = kg.mesh(); king.position.set(0, .82, -1.72); king.scale.setScalar(.82); s.add(king);
    // Village : maisons, moulin, puits, étals
    const house = (x, z, ry, c, sc = 1, w = '#f7e3bb') => { b.at(x, .15, z, ry, sc, b => { g.m.push(b.m[b.m.length - 1]); b.add(G.box(.85, .6, .7), w, 0, .3, 0, { jit: .05 }); b.add(G.box(.88, .06, .73), '#7a4a26', 0, .33, 0); [-.4, 0, .4].forEach(k => b.add(G.box(.06, .6, .72), '#7a4a26', k, .3, .005)); gable(b, 1.05, .86, .5, c, .6); b.add(G.box(.18, .32, .03), '#5a3418', .2, .16, .36); win(g, -.2, .3, .365, .16, .16); b.add(G.box(.12, .35, .12), '#a8674a', .25, .95, -.12); g.m.pop(); }); };
    [[-5.4, -5.2, .3, '#c0592b'], [-4.1, -5.5, 0, '#a8432e'], [-5.6, -3.7, .5, '#8c5a9a'], [-4.2, -3.9, .3, '#c9762e'], [-5.5, -2.1, .6, '#3d7c86'], [4.1, -5.5, 0, '#3d7c86'], [5.5, -5.2, -.3, '#c0592b'], [5.6, -3.6, -.5, '#a8432e'], [-5.4, 4.7, .5, '#c9762e'], [-5.5, 3.3, .6, '#a8432e'], [5.55, .1, -.6, '#8c5a9a']].forEach(a => house(...a, .92));
    b.at(4.15, .15, -3.3, -.3, 1.05, b => { b.add(G.cyl(.34, .52, 1.35, 9), '#fff0d2', 0, .67, 0, { jit: .06 }); b.add(G.cone(.46, .5, 9), '#a8432e', 0, 1.58, 0); b.add(G.box(.22, .38, .04), '#5a3418', 0, .2, .5); }); const mk = new P3.Kit(); for (let i = 0; i < 4; i++) { const a = i * 1.571; mk.add(G.box(.05, .95, .04), '#6b4022', Math.sin(a) * .48, Math.cos(a) * .48, 0, { rz: -a }); mk.add(G.box(.24, .72, .02), '#fff6e2', Math.sin(a) * .56 + Math.cos(a) * .13, Math.cos(a) * .56 - Math.sin(a) * .13, 0, { rz: -a }); } mk.add(G.sph(.09, 8), '#6b4022', 0, 0, .03); mill = mk.mesh(); mill.position.set(3.97, 1.62, -2.74); mill.rotation.y = -.3; s.add(mill);
    b.at(-4.75, .15, .55, 0, 1, b => { g.m.push(b.m[b.m.length - 1]); b.add(G.cyl(.68, .74, .26, 16), '#e9eef6', 0, .13, 0); g.add(G.cyl(.58, .58, .03, 16), '#58d6f5', 0, .26, 0); b.add(G.cyl(.08, .12, .55, 8), '#d5dde9', 0, .48, 0); b.add(G.cyl(.32, .12, .13, 12), '#e9eef6', 0, .78, 0); g.add(G.cyl(.27, .27, .03, 12), '#8df0ff', 0, .85, 0); for (let i = 0; i < 6; i++) g.add(G.sph(.045, 6), '#c9fbff', Math.cos(i * 1.05) * .38, .55, Math.sin(i * 1.05) * .38, { s: [1, 2.6, 1] }); g.m.pop(); });
    const stall = (x, z, ry, c) => b.at(x, .15, z, ry, .9, b => { b.add(G.box(.9, .3, .4), '#a8692f', 0, .15, 0); [[-.42, .2], [.42, .2], [-.42, -.2], [.42, -.2]].forEach(([X, Z]) => b.add(G.cyl(.025, .025, .85, 5), '#6b4022', X, .42, Z)); for (let i = 0; i < 6; i++) b.add(G.box(.17, .03, .62), i % 2 ? '#fff' : c, (i - 2.5) * .17, .88, 0, { rx: .22 }); ['#ff5d5d', '#ffd23f', '#7ae05a', '#ff9a3d', '#c08aff'].forEach((q, i) => b.add(G.sph(.075, 7), q, -.32 + i * .16, .36, .05)); }); stall(-4.5, 5.2, .35, '#d63a3a'); stall(4.7, 5.35, -.35, '#2f74d8'); stall(5.5, 3.9, -.9, '#2fa35a');
    // Paquet de cartes Destin
    const dk = new P3.Kit(); for (let i = 0; i < 9; i++) dk.add(G.box(.78, .035, 1.08), i === 8 ? '#5b2f9e' : i % 2 ? '#efe3ff' : '#4b2a86', rnd(-.02, .02), .02 + i * .036, 0, { ry: rnd(-.05, .05) }); dk.add(G.box(.62, .01, .92), '#8a5cd6', 0, .345, 0); dk.add(G.cyl(.2, .2, .012, 6), '#ffd25a', 0, .352, 0); deck = dk.mesh(); deck.position.set(-2.85, .2, 3.75); deck.rotation.y = .35; s.add(deck);
    // Verdure, lanternes
    [[-3.2, -5.6], [-2.4, -5.3], [2.5, -5.4], [3.1, -4.6], [-3.1, -4.4], [-3.9, -1.6], [4, -1.3], [5.3, -1.4], [-5.8, -.6], [-3.7, 5.7], [-2, 5.75], [2, 5.75], [3.5, 5.75], [-5.8, 2.2], [5.8, 2.7], [-3.4, -2.6], [3.3, -2.2], [5.9, 5.8], [-5.9, 5.9]].forEach(([x, z], i) => i % 3 === 2 ? pine(b, x, z, rnd(.75, .95), '#2f6d45', .1) : tree(b, x, z, rnd(.65, .95), ['#4f9a3a', '#3f8a45', '#d98a2e'][i % 3], .1));
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; flowers(b, Math.sin(a) * 2.75, -2.9 + Math.cos(a) * 2.6); }
    [[-3.75, -.7], [3.75, -.7], [-3.75, 4.55], [3.75, 4.55], [-1.2, 5.9], [1.2, 5.9]].forEach(([x, z]) => s.add(lamp(b, g, x, z, 1, .15)));
    // Forêts et hameaux derrière les douves
    for (let i = 0; i < 150; i++) { const a = rnd(0, 6.28), r = rnd(0, 1) ** 1.6 * 24 + 1, sx = Math.sin(a), cz = Math.cos(a), k = (E + 3.3) / Math.max(Math.abs(sx), Math.abs(cz)), x = sx * (k + r), z = cz * (k + r); (i % 2 ? pine : tree)(b, x, z, rnd(.9, 1.7), i % 5 === 1 ? '#c98a3a' : undefined, -.55); }
    [[-14, -9, .5], [-15.6, -7.4, .8], [14.5, -8, -.5], [15.8, -6, -.8], [-14.4, 4, .8], [14.6, 5, -.7], [6, -15, 0], [-5, -15.5, 0]].forEach(([x, z, r]) => b.at(x, -.7, z, 0, 1.5, () => house(0, 0, r, '#a8432e')));
    // Pont-levis devant la Porte de la Cité
    b.add(G.box(1.5, .12, 3.2), '#8a5a2b', E - 1, -.02, wall + 1.5, { jit: .1 }); for (let i = 0; i < 9; i++) b.add(G.box(1.5, .03, .28), i % 2 ? '#a06c36' : '#7a4c22', E - 1, .06, wall + .2 + i * .34);
    // Les 44 cases
    pick = new T.Group(); s.add(pick); marks = new T.Group(); tips = new T.Group(); s.add(marks, tips);
    EM.B.forEach((c, i) => {
      const [x, z] = at(i), [w, d] = dim(i), sd = emSide(i), st = c.t === 'street', tw = Math.round(w / U * 160), th = Math.round(d / U * 160);
      b.add(G.box(w - .07, TOP, d - .07), st ? '#f3e2ba' : FACE3[c.t][0], x, TOP / 2, z);
      const cv = document.createElement('canvas'); cv.width = tw; cv.height = th; const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
      const face = new T.Mesh(new T.PlaneGeometry(w - .1, d - .1), new T.MeshStandardMaterial({ map: tx, roughness: .85 })); face.rotation.x = -Math.PI / 2; face.position.set(x, TOP + .004, z); face.receiveShadow = true; s.add(face);
      const hit = new T.Mesh(new T.BoxGeometry(w, .7, d), new T.MeshBasicMaterial({ visible: false })); hit.position.set(x, .3, z); hit.userData.n = i; pick.add(hit);
      const town = new T.Group(); town.position.set(x, TOP, z); s.add(town); tiles.push({ x, z, w, d, sd, cv, tx, town, sig: '', lv: -1, t0: -9e9 });
      if (!st) { const f = BUILD[c.t === 'infra' ? c.k : c.t], big = sd === 'k', bx = sd === 'l' ? -w * .29 : sd === 'r' ? w * .29 : 0, bz = big ? -d * .16 : sd === 'b' || sd === 't' ? -d * .22 : -.02, sc = !big ? 1.02 : i < 12 ? .76 : 1.02; b.at(x + bx, TOP, z + bz, sd === 'l' ? .25 : sd === 'r' ? -.25 : 0, sc, q => { g.m.push(q.m[q.m.length - 1]); f(q, g); g.m.pop(); }); const gl = GLOW3[c.t === 'infra' ? c.k : c.t]; if (gl) s.add(P3.glow(gl[0], gl[1], x + bx, TOP + gl[2], z + bz + .25, .42)); }
    });
    s.add(b.mesh(), g.mesh(M.glow, false));
    // KINGDOM gravé sur la place
    const tt = P3.tex(1024, 220, x => { x.font = "900 150px Georgia,'Times New Roman',serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.strokeStyle = '#4a1f10'; x.lineJoin = 'round'; const t = 'KINGDOM'.split(''), w = 132; t.forEach((l, k) => { const X = 512 + (k - 3) * w; x.strokeText(l, X, 112); }); const gr = x.createLinearGradient(0, 40, 0, 180); gr.addColorStop(0, '#fff0a8'); gr.addColorStop(1, '#e8a81c'); x.fillStyle = gr; t.forEach((l, k) => x.fillText(l, 512 + (k - 3) * w, 112)); });
    const title = new T.Mesh(new T.PlaneGeometry(6, 1.29), new T.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false })); title.rotation.x = -Math.PI / 2; title.position.set(0, .215, .62); s.add(title);
    const pp = []; for (let i = 0; i < 70; i++) pp.push(rnd(-9, 9), rnd(.6, 3.6), rnd(-9, 9)); const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); this.flies = new T.Points(pg, new T.PointsMaterial({ map: P3.glow('#fff', 1, 0, 0, 0).material.map, color: '#ffe0a0', size: .2, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.add(this.flies);
    for (let i = 0; i < 2; i++) { const d = P3.die(.82, '#7a2a1a'); s.add(d); dice.push(d); }
  }

  // ----- Mise à jour depuis l'état du jeu -----
  const frameMat = {};
  function mark(i, col, kind) {
    const t = tiles[i], m = new T.Group(), k = `${col}`; const mt = frameMat[k] || (frameMat[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, toneMapped: false }));
    const bar = (x, z, w, d) => { const q = new T.Mesh(G.box(1, 1, 1), mt); q.scale.set(w, .05, d); q.position.set(x, TOP + .03, z); m.add(q); }, w = t.w - .04, d = t.d - .04, e = .09; bar(0, -d / 2, w + e, e); bar(0, d / 2, w + e, e); bar(-w / 2, 0, e, d); bar(w / 2, 0, e, d);
    if (kind === 'offer') { const a = new T.Mesh(G.cone(.24, .46, 4), mt); a.rotation.x = Math.PI; a.position.y = 2.1; m.add(a); m.arrow = a; m.add(P3.glow(col, 2.6, 0, .5, 0, .5)); }
    m.position.set(t.x, 0, t.z); marks.add(m);
  }
  function sign(i, txt, col, y) { const s = P3.badge(txt, col, P3.mobile ? .62 : .5); s.position.set(tiles[i].x, y, tiles[i].z); s.y0 = y; tips.add(s); }
  let sig = {};
  function sync(v) {
    view = v;
    // Cases
    v.cells.forEach((c, i) => {
      const t = tiles[i], o = c ? c[0] : -1, s = c ? c.join('|') : EM.B[i].t === 'pot' ? emPotOf(v) : '-';
      if (t.sig !== s) { t.sig = s; paint(t.cv.getContext('2d'), t.cv.width, t.cv.height, v, i); t.tx.needsUpdate = true; if (EM.B[i].t === 'pot') heap(emPotOf(v)); }
      if (!c) return; const lk = o + '/' + c[1]; if (t.lv === lk) return; const was = t.lv; t.lv = lk; P3.empty(t.town); if (o < 0) return;
      const b = new P3.Kit(), g = new P3.Kit(), col = EM.COL[o], n = c[1], side = t.sd === 'l' || t.sd === 'r', bx = t.sd === 'l' ? t.w * .39 : t.sd === 'r' ? -t.w * .39 : 0, bz = side ? 0 : -t.d * .375;
      if (n === 4) palace(b, g, bx, bz, col); else for (let k = 0; k < n; k++) { const q = (k - (n - 1) / 2) * .4; villa(b, g, bx + (side ? 0 : q), bz + (side ? q : 0), col); }
      // Le drapeau du propriétaire
      const fx = t.sd === 'l' ? -t.w * .42 : t.sd === 'r' ? t.w * .42 : t.w * .38, fz = t.sd === 't' ? -t.d * .43 : t.sd === 'b' ? t.d * .4 : -t.d * .38; b.add(G.cyl(.022, .028, .8, 6), '#5a3a1c', fx, .4, fz); b.add(G.sph(.04, 6), '#ffd25a', fx, .82, fz); b.add(G.box(.34, .22, .025), col, fx + (t.sd === 'r' || !side ? -.19 : .19), .67, fz);
      t.town.add(b.mesh()); if (n) t.town.add(g.mesh(P3.M.glow, false)); if (was !== -1) t.t0 = P3.now;
    });
    // Repères : case à vendre, choix d'une case, chantier possible, manifestation, sabotage
    const pk = !!emPicking(v), of = v.ph === 'buy' ? v.offer : v.ph === 'auction' && v.auc ? v.auc.i : -1, mk = JSON.stringify([pk, of, v.canB, v.manif, v.cells.map(c => c && c[4]), v.travel]);
    if (sig.m !== mk) {
      sig.m = mk; P3.empty(marks); P3.empty(tips);
      if (of >= 0 && of != null) mark(of, '#ffd23f', 'offer');
      if (pk) EM.B.forEach((c, i) => { if (i !== EM.K.JAIL && i !== 33) mark(i, '#7dfcff'); });
      (v.canB || []).forEach((k, i) => { if (k) sign(i, '🏗', '#c9762e', 1.35); });
      v.cells.forEach((c, i) => { if (c && c[4]) sign(i, '🔥', '#5a1a10', 1.2); }); if (v.manif != null && v.manif >= 0) { sign(v.manif, '📢', '#c2385f', 1.5); mark(v.manif, '#ff4d6d'); }
    }
    // Pions
    const ps = v.ps.map((p, i) => [p.out ? '' : p.pi, v.pl[i].n].join()).join('|'); if (sig.p !== ps) { sig.p = ps; pawns.forEach(p => { if (p) { K3W.scene.remove(p); P3.free(p); } }); pawns = v.ps.map((p, i) => { if (p.out || !p.pi) return null; const g = pawn(EM.COL[i], p.pi, v.pl[i].n); K3W.scene.add(g); const [x, z] = spot(v, i); g.position.set(x, TOP, z); return g; }); }
    pawns.forEach((g, i) => { if (!g) return; g.goal = spot(v, i); g.on = v.turn === i && v.ph !== 'over'; g.win = v.ph === 'over' && v.winner === i; g.jail = !!v.ps[i].j; });
    // Dés posés sur la place
    if (sig.r !== v.rollId) { sig.r = v.rollId; if (!rested || P3.now - rested > 1500) dice.forEach((d, k) => { d.n = v.dice[k] || (k ? 3 : 5); d.t0 = -9e9; d.visible = true; }); }
    // Ambiance selon l'évènement économique
    const e = v.event && EM.EVENTS[v.event.k]; ambient.color.set(!e ? '#ffd9c4' : e.good ? '#ffe9a8' : '#a9b4e8'); sunL.color.set(!e ? '#ffcf8f' : e.good ? '#ffd873' : '#c4b8ff');
    // Regard : le pion qui joue, la case en vente, sinon tout le plateau
    const port = EM.port, close = port && EM.zoom, tn = v.ps[v.turn]; let i = -1, k = 1;
    if (v.ph === 'over') { i = v.ps[v.winner].pos; k = .5; } else if (of != null && of >= 0) { i = of; k = port ? .55 : .9; } else if (tn && v.ph !== 'pick' && v.ph !== 'order') { i = tn.pos; k = close ? .42 : port && ['shop', 'resto', 'casino', 'castle', 'challenge', 'name', 'manage'].includes(v.ph) ? .6 : 1; }
    if (P3.now >= holdUntil) look(i, close ? Math.min(k, .42) : k);
  }
  function look(i, k) { const f = K3W.focus; if (f.i !== i || f.k !== k) K3W.pan = [0, 0]; f.i = i; f.k = k; if (i >= 0) { f.x = tiles[i].x; f.z = tiles[i].z; } else f.x = f.z = 0; }
  function heap(n) { if (potPile) { K3W.scene.remove(potPile); P3.free(potPile); } const b = new P3.Kit(), t = tiles[22], m = Math.min(70, 6 + Math.round(n / 14)); for (let k = 0; k < m; k++) { const r = Math.sqrt(k / 70) * .5; coin(b, Math.sin(k * 2.4) * r * 1.05, .52 + Math.max(0, .34 - r * .6) * Math.min(1, m / 40) + (k % 3) * .03, Math.cos(k * 2.4) * r * .55 + .02, .1); } potPile = b.mesh(P3.M.gold); potPile.position.set(t.x, TOP, t.z - t.d * .16); K3W.scene.add(potPile); }
  // Place d'un pion : devant le décor de la case, en éventail s'ils sont plusieurs
  function spot(v, i) {
    const pos = v.ps[i].pos, all = v.ps.map((p, j) => j).filter(j => !v.ps[j].out && v.ps[j].pi && v.ps[j].pos === pos), n = all.length, k = all.indexOf(i), t = tiles[pos], [bx, bz] = base(pos);
    if (n < 2) return [t.x + bx, t.z + bz]; const r = n > 2 ? .42 : .34, a = k / n * 6.283 + .6; return [t.x + bx + Math.sin(a) * r * (n > 3 ? 1.1 : 1), t.z + bz + Math.cos(a) * r];
  }
  const base = i => { const t = tiles[i]; return t.sd === 'k' ? [0, t.d * .26] : t.sd === 'l' ? [-t.w * .02, .1] : t.sd === 'r' ? [t.w * .02, .1] : [0, t.d * .14]; };

  // Appelé par l'animation du jeu : mêmes étapes, même rythme que les bruits de pas
  function walk(p, steps, delay, per, jump) { const g = pawns[p]; if (!g || !on()) return; g.path = [[g.position.x, g.position.z], ...steps.map(i => { const [x, z] = base(i); return [tiles[i].x + x, tiles[i].z + z]; })]; g.t0 = P3.now + delay; g.per = per; g.jump = jump; const e = steps[steps.length - 1], tot = delay + per * steps.length; holdUntil = P3.now + tot + 300; setTimeout(() => { if (on()) look(e, EM.port ? .5 : .92); }, delay); }
  function roll(v) { if (!on()) return; rested = P3.now; sig.r = v.rollId; dice.forEach((d, k) => { d.visible = true; d.n = v.dice[k] || 1; d.t0 = P3.now; d.sp = [P3.rnd(9, 15), P3.rnd(6, 12), P3.rnd(9, 15)]; d.yaw = P3.rnd(-.5, .5); d.off = P3.rnd(-.15, .15); }); if (P3.now > holdUntil) look(-1, 1); }
  const fxAt = (i, cols, n, sp) => { const t = tiles[i]; if (t && on()) P3.puff(t.x, 1, t.z, cols, n, sp); };
  function event(e) {
    if (!on()) return;
    if (e.k === 'own' && e.o >= 0) fxAt(e.i, [EM.COL[e.o], '#ffe27a', '#fff'], 22, 1.1);
    if (e.k === 'build') fxAt(e.i, e.l === 4 ? ['#ffd23f', '#fff6b0', '#ff9a3d'] : ['#e8d3a8', '#c9a87a', '#fff'], e.l === 4 ? 46 : 20, e.l === 4 ? 1.5 : 1);
    if (e.k === 'jail') { const g = pawns[e.p]; fxAt(EM.K.JAIL, ['#8a90b8', '#c44dff', '#fff'], 26, 1.2); P3.quake(); if (g) g.hurt = P3.now; }
    if (e.k === 'free' && pawns[e.p]) P3.puff(pawns[e.p].position.x, 1, pawns[e.p].position.z, ['#fff', '#b8f0ff'], 20, 1.2);
    if (e.k === 'caught') { P3.quake(); P3.puff(0, 2.4, -1.7, ['#ff4d6d', '#ffd23f'], 34, 1.4); } if (e.k === 'event') P3.puff(0, 3.4, -2.8, ['#ffd23f', '#c08aff', '#7dfcff'], 40, 1.8);
    if (e.k === 'pot') fxAt(22, ['#ffd23f', '#fff0a8'], 12, .9);
  }
  const card = cd => { if (!on()) return; if (cd.s === 'castle') P3.puff(0, 2.2, -1.6, ['#ffd23f', '#b58aff'], 24, 1.2); else P3.puff(deck.position.x, .8, deck.position.z, ['#b57bff', '#fff', '#ffd23f'], 26, 1.1); };
  const win3 = () => { if (view && view.winner != null) { const p = pawns[view.winner]; if (p && on()) P3.puff(p.position.x, 1.4, p.position.z, ['#ff5d5d', '#ffd23f', '#5dc8ff', '#7ae05a', '#ff7ae0'], 60, 1.8); } };

  function tick(dt, t) {
    if (holdUntil && P3.now > holdUntil) { holdUntil = 0; if (view) sync(view); }
    const now = P3.now, calm = reduce; water.material.uniforms.t.value = calm ? 0 : t; mill.rotation.z = calm ? .4 : t * .55; king.rotation.y = calm ? 0 : Math.sin(t * .7) * .35; flags.forEach((f, i) => { f.rotation.y = calm ? 0 : Math.sin(t * 2.6 + i) * .4; }); K3W.flies.rotation.y = calm ? 0 : t * .02; K3W.flies.material.opacity = .55 + Math.sin(t * 2) * .25;
    const pul = calm ? 1 : .62 + Math.sin(t * 5) * .34; for (const k in frameMat) frameMat[k].opacity = pul; marks.children.forEach(m => { if (m.arrow) { m.arrow.position.y = 2.1 + (calm ? 0 : Math.sin(t * 5) * .16); m.arrow.rotation.y = t * 1.5; } }); tips.children.forEach((s, i) => { s.position.y = s.y0 + (calm ? 0 : Math.sin(t * 3 + i) * .06); });
    // Les constructions tombent du ciel et rebondissent
    tiles.forEach(q => { const e = (now - q.t0) / 650; if (e < 1 && !calm) { const f = Math.max(0, e); q.town.position.y = TOP + (1 - f) * (1 - f) * 2.6; const s = 1 + Math.sin(f * Math.PI) * .22; q.town.scale.set(2 - s, s, 2 - s); } else if (q.town.position.y !== TOP) { q.town.position.y = TOP; q.town.scale.set(1, 1, 1); } });
    pawns.forEach((g, i) => {
      if (!g) return; let y = 0, run = 0;
      if (g.path) { const e = (now - g.t0) / g.per, n = g.path.length - 1; if (e >= n) { g.position.x = g.path[n][0]; g.position.z = g.path[n][1]; g.path = null; P3.puff(g.position.x, .5, g.position.z, ['#ffe9b8', '#fff'], 8, .5); } else if (e > 0) { const k = Math.floor(e), f = e - k, [x, z] = g.path[k], [x2, z2] = g.path[k + 1]; g.position.x = x + (x2 - x) * f; g.position.z = z + (z2 - z) * f; y = Math.sin(f * Math.PI) * (g.jump ? 3.2 : .5); run = 1; let d = Math.atan2(x2 - x, z2 - z) - g.body.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.body.rotation.y += d * Math.min(1, dt * 14); if (g.jump) g.body.rotation.y += f; } }
      else { if (g.goal) { g.position.x += (g.goal[0] - g.position.x) * Math.min(1, dt * 8); g.position.z += (g.goal[1] - g.position.z) * Math.min(1, dt * 8); } g.body.rotation.y += (.35 - g.body.rotation.y) * Math.min(1, dt * 4); if (!calm && (g.on || g.win)) y = Math.abs(Math.sin(t * (g.win ? 6 : 3.4))) * (g.win ? .5 : .14); }
      if (g.horse) g.horse.gait(t * 16, run * .8); g.body.position.y = y; const s = g.on || g.path ? 1.18 : 1; g.body.scale.setScalar(s); g.ring.visible = !!g.on; g.ring.scale.setScalar(1 + (calm ? 0 : Math.sin(t * 5) * .1)); g.tag.visible = g.on || g.win || !!g.path; g.tag.position.y = 1.5 + y; g.body.rotation.z = g.hurt && now - g.hurt < 700 ? Math.sin((now - g.hurt) / 40) * .25 : 0;
    });
    dice.forEach((d, k) => { if (!d.visible) return; const f = calm ? 1 : Math.min(1, (now - d.t0) / 950), h = 1 - Math.pow(1 - f, 3), q = 1 - h, sp = d.sp || [0, 0, 0]; d.position.set((k ? .85 : -.85) + q * (k ? 4.5 : -3.5), .62 + Math.abs(Math.cos(f * Math.PI * 2.5)) * (1 - f) * 2.8, 2.6 + (d.off || 0) * (k ? 1 : -1) + q * 3.5); P3.setUp(d, d.n, (d.yaw || (k ? -.3 : .25)) * h, sp[0] * q, sp[1] * q, sp[2] * q); });
  }

  // Infobulle : le nom et le prix de la case survolée
  const hitAt = ray => { const h = ray.intersectObjects(pick.children)[0]; return h ? h.object.userData.n : -1; };
  function hover(ray, e) {
    const i = ray ? hitAt(ray) : -1, root = $('#emroot'); let tip = $('#k3tip'); if (!root) return; const cv = root.querySelector('.p3canvas'); if (cv) cv.style.cursor = i >= 0 ? 'pointer' : 'grab';
    if (i < 0 || !view) { if (tip) tip.hidden = true; hoverI = -1; return; } if (!tip) { tip = document.createElement('div'); tip.id = 'k3tip'; root.appendChild(tip); }
    if (hoverI !== i || tip.hidden) { hoverI = i; const c = EM.B[i], q = view.cells[i]; tip.innerHTML = `<b ${c.t === 'street' ? `style="--qc:${EM.Q[c.q].c}"` : ''}>${esc(q ? q[2] : c.n)}</b><span>${q ? q[0] >= 0 ? `À ${emPName(view, q[0])} · loyer ${q[3]} écus` : `À vendre : ${c.p} écus` : c.t === 'pot' ? emMoney(emPotOf(view)) + ' écus à rafler' : 'Clique pour les détails'}</span>`; tip.hidden = false; }
    const r = root.getBoundingClientRect(); tip.style.left = Math.min(r.width - 230, e.clientX - r.left + 16) + 'px'; tip.style.top = (e.clientY - r.top + 18) + 'px';
  }
  function tap(ray) { const i = hitAt(ray); if (i >= 0) PARTY_UI.emporio.click({ dataset: { pp: 'em', ci: String(i) } }); }

  const EDGE = 6.6 * U + .6, K3W = {
    id: 'emporio', name: 'Plateau de Kingdom en 3D', pitch: 1.0, fov: 28, reach: 9, build, tick, tap, hover,
    bounds: () => { const e = EM.port ? 6.6 * U + .45 : EDGE, q = [[-e, 0, -e], [e, 0, -e], [-e, 0, e], [e, 0, e]]; if (!EM.port) q.push([-e, 2.2, -e], [e, 2.2, -e]); return q; },
    // Zone libre entre la colonne des joueurs et celle du panneau
    insets: (w, h, box) => { if (EM.port) return [2, 2, 4, 4]; const L = $('#emroot .emside.left'), P = $('#emroot .emcenter'), l = L && !EM.tab ? L.getBoundingClientRect().right - box.left : 0, r = P ? box.right - P.getBoundingClientRect().left : 0; return [Math.max(0, l) + 6, Math.max(0, r) + 8, EM.tab && L ? L.offsetHeight + 8 : 8, 10]; },
  };
  const on = () => P3.is(K3W);
  V3D.reg('emporio', {
    sync(v, THREE) {
      const root = $('#emroot'); if (!root) return; root.classList.add('on3d'); const first = !on(); P3.show(EM.port ? root.querySelector('.emboardwrap') : root, K3W, THREE);
      if (first) { holdUntil = 0; sig.m = null; } sync(v);
    },
    stop() { const r = $('#emroot'); if (r) r.classList.remove('on3d'); P3.hide(K3W); },
  });
  return { walk, roll, event, card, win: win3, get on() { return on(); },
    // Position à l'écran d'une case, pour les pièces et étincelles du jeu
    at: i => { const t = tiles[i]; return t && on() ? P3.project(t.x, .6, t.z) : null; }, bank: () => on() ? P3.project(0, 1.4, -2.4) : null, zoom: () => { if (on() && view) { holdUntil = 0; K3W.zoom = 1; sync(view); } }, pot: () => { if (on() && view) sync(view); } };
})();
