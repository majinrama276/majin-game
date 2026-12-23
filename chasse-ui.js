// ---------- Hunter of Zitoun (plateau rond) ----------
Object.assign(VNAME, { chasse: 'Hunter of Zitoun' });
Object.assign(VDESC, { chasse: 'Parcours l’île ronde, lance les dés, réussis des défis, ouvre les coffres et réunis assez de Zitoun… avant que Haz, leur prédateur, ne te les vole ! De 1 à 6 chasseurs. Haz est un robot ou l’un de vous.' });
const CZG = window.MajinParty.CHASSE;
const CZ = {
  COL: ['#ff5d5d', '#3fa7ff', '#ffd23f', '#b46bff', '#ff8a3d', '#27d3c3', '#ff7ac8'],
  FILL: { chemin: '#f3dca4', porte: '#ffd25a', jardin: '#8fd14f', brigands: '#e0673f', boutique: '#58b7ea', monstre: '#8c6bd1', defi: '#ff9f2e', colisee: '#f4b860', mystere: '#ff7ac0', fontaine: '#6fe0ee', bar: '#e8894a', taniere: '#5b2a86', chateau: '#ffd25a' },
  LABEL: { porte: 'Village', colisee: 'Colisée', fontaine: 'Fontaine', bar: 'Bar-Ratin', taniere: 'Tanière', jardin: 'Jardin', brigands: 'Brigands', boutique: 'Boutique', monstre: 'Monstre', defi: 'Défi', mystere: 'Mystère' },
  // Une couleur et un numéro par route possible
  ROUTE: ['#ff2f55', '#1f6fff', '#a02cf0', '#ff7a00', '#00a88f', '#d6219c', '#5a6b00', '#7a4a1c'],
  GAIN: { chemin: 'Rien de spécial, juste de quoi avancer', porte: 'À l’abri de Haz', brigands: 'Danger : paie 2 ou bats-toi pour 4', boutique: 'Achète bouclier, bottes, potion ou piège', monstre: 'Combat : gagne jusqu’à 12, ou blessé', defi: 'Mini-jeu : gagne 5', colisee: 'Duel : gagne 4 ou plus', mystere: 'Surprise, bonne ou mauvaise', fontaine: 'À l’abri, soigne ou donne 1', bar: 'Parie 2 ou 5, ou bois un verre', taniere: 'Vole le butin de Haz s’il est sorti', chateau: 'Demande la protection du roi' },
  seen: {}, mini: {}, tip: -1,
};
const czZ = n => `${n} <svg class="czi" viewBox="-20 -22 40 44" aria-label="Zitoun"><use href="#cz-zit"/></svg>`;
const czTok = (v, i) => { const m = /^(\S+) /.exec(v.pl[i].n), a = m && !/[a-zà-ÿ0-9]/i.test(m[1]) ? m[1] : ''; return a || v.pl[i].n.replace(/^Robot /, '').slice(0, 1).toUpperCase(); };
const czCol = (v, i) => CZ.COL[i % CZ.COL.length];
const czMe = v => me < 0 ? null : me === v.hz ? 'h' : me;
const czName = (v, w) => w === 'h' ? (v.hz >= 0 ? `Haz (${v.pl[v.hz].n})` : 'Haz') : w === 'c' ? 'Le Champion' : v.pl[w].n;
const czFace = (v, w, cls = '') => w === 'h' ? `<svg class="czface haz ${cls}" viewBox="-46 -48 92 92"><use href="#cz-haz"/></svg>` : w === 'c' ? `<span class="czface champ ${cls}">🏛️</span>` : `<span class="czface ${cls}" style="--c:${czCol(v, w)}">${esc(czTok(v, w))}</span>`;

// Dessins des lieux (dans un carré de -24 à 24)
const CZI = {
  porte: '<path d="M-20 18V-6L-11-15l9 9V18Z" fill="#c9793b"/><path d="M2 18V-10L11-19l9 9V18Z" fill="#e2965a"/><path d="M-24-4L-11-18 2-4M-2-8L11-22 24-8" fill="none" stroke="#7a2e1c" stroke-width="5" stroke-linejoin="round"/><path d="M-15 18V6h8V18M7 18V4h8V18" fill="#5a2c14"/>',
  jardin: '<path d="M-3 20C-2 8-4 4-8-2l5 3 2-9 3 9 6-5C4 4 4 10 5 20Z" fill="#7a4a22"/><ellipse cx="-9" cy="-7" rx="13" ry="10" fill="#3f8a34"/><ellipse cx="9" cy="-9" rx="13" ry="11" fill="#4fa23f"/><ellipse cx="0" cy="-15" rx="12" ry="8" fill="#66bb4d"/><g fill="#27471a"><ellipse cx="-12" cy="-6" rx="2.6" ry="3.6"/><ellipse cx="-3" cy="-11" rx="2.6" ry="3.6"/><ellipse cx="8" cy="-14" rx="2.6" ry="3.6"/><ellipse cx="13" cy="-5" rx="2.6" ry="3.6"/></g>',
  brigands: '<path d="M-17-19L15 15M17-19L-15 15" stroke="#f4f1e6" stroke-width="6" stroke-linecap="round"/><path d="M8 18l10-10M-8 18l-10-10" stroke="#4a2412" stroke-width="5" stroke-linecap="round"/><path d="M-15-3Q0-12 15-3Q13 9 0 5Q-13 9-15-3Z" fill="#26150f"/><circle cx="-6" cy="-1" r="2.8" fill="#fff"/><circle cx="6" cy="-1" r="2.8" fill="#fff"/>',
  boutique: '<path d="M-17-4H17V19H-17Z" fill="#fff3d6"/><path d="M-21-18H21L24-3H-24Z" fill="#e63f4f"/><path d="M-12-18h8l-1 15h-9ZM4-18h8l3 15h-9Z" fill="#fff"/><path d="M-12 4h11v9h-11Z" fill="#7fc9f2" stroke="#7a4a22" stroke-width="2"/><path d="M4 4h9V19H4Z" fill="#7a4a22"/>',
  monstre: '<path d="M-22 19Q-22-19 0-20Q22-19 22 19Z" fill="#54467a"/><path d="M-14 19Q-14-9 0-10Q14-9 14 19Z" fill="#150f26"/><ellipse cx="-5" cy="4" rx="3.4" ry="4.4" fill="#ffe14d"/><ellipse cx="6" cy="4" rx="3.4" ry="4.4" fill="#ffe14d"/><path d="M-4 5v2M5 5v2" stroke="#150f26" stroke-width="2"/><path d="M-7 13l3 4 3-4 3 4 3-4 3 4" fill="none" stroke="#fff" stroke-width="2"/>',
  defi: '<circle r="19" fill="#fff"/><circle r="14" fill="#e63f4f"/><circle r="9" fill="#fff"/><circle r="4.5" fill="#e63f4f"/><path d="M1-1L19-19" stroke="#4a2412" stroke-width="3.5"/><path d="M14-21l1 6 6 1" fill="none" stroke="#2f78c4" stroke-width="4"/>',
  colisee: '<path d="M-23-12Q0-24 23-12V16Q0 23-23 16Z" fill="#e9cf9c"/><path d="M-23-12Q0-24 23-12Q0-3-23-12Z" fill="#a87b45"/><g fill="#7a5128"><path d="M-19 14V5a3 3 0 0 1 6 0V15ZM-10 16V7a3 3 0 0 1 6 0V17ZM4 17V7a3 3 0 0 1 6 0V16ZM13 15V5a3 3 0 0 1 6 0V14Z"/></g>',
  mystere: '<text y="15" text-anchor="middle" font-size="42" font-weight="900" fill="#fff" stroke="#8d1c60" stroke-width="5" paint-order="stroke" font-family="Alfa Slab One,Georgia,serif">?</text>',
  fontaine: '<path d="M-20 8H20Q17 20 0 20Q-17 20-20 8Z" fill="#dfe8f0"/><ellipse cy="8" rx="20" ry="5" fill="#2f9fd0"/><path d="M-3 8V-8H3V8Z" fill="#c3d0dd"/><ellipse cy="-8" rx="10" ry="3" fill="#dfe8f0"/><path d="M0-9Q-3-22-13-11M0-9Q3-22 13-11M0-9V-21" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  bar: '<path d="M-14-10H9V19H-14Z" fill="#ffc53d"/><path d="M9-3h6q5 0 5 6t-5 6H9" fill="none" stroke="#fff" stroke-width="4"/><path d="M-17-10q-1-8 7-7 4-7 10-2 9-2 9 9Z" fill="#fff"/><path d="M-8-3V12M-1-3V12" stroke="#e59a12" stroke-width="3"/>',
  taniere: '<path d="M-23 19Q-20-20 0-21Q20-20 23 19Z" fill="#2b1145"/><path d="M-15 19Q-15-10 0-11Q15-10 15 19Z" fill="#0c0416"/><path d="M-13-1l4 8 4-9 5 9 5-9 4 9 4-8" fill="#fff"/><path d="M-9 19l3-6 3 6 3-6 3 6 3-6 3 6" fill="#fff"/>',
};
// Zitoun, Haz et le roi Majin, dessinés une seule fois et réutilisés partout
const CZ_DEFS = `<defs>
<radialGradient id="cz-gz" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#d3ec62"/><stop offset=".55" stop-color="#83b32a"/><stop offset="1" stop-color="#4a7414"/></radialGradient>
<radialGradient id="cz-gh" cx=".4" cy=".25" r=".9"><stop offset="0" stop-color="#8f4fd0"/><stop offset=".6" stop-color="#4a1d7c"/><stop offset="1" stop-color="#22093f"/></radialGradient>
<radialGradient id="cz-gi" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#b8d96a"/><stop offset=".7" stop-color="#7fb547"/><stop offset="1" stop-color="#5b9236"/></radialGradient>
<g id="cz-zit"><path d="M2-15Q8-23 16-19Q12-11 2-13Z" fill="#4c9a35"/><path d="M0-12Q0-17 3-19" stroke="#6b4a22" stroke-width="2.5" fill="none"/><ellipse cy="3" rx="13" ry="16" fill="url(#cz-gz)" stroke="#35540d" stroke-width="2"/><ellipse cx="-5" cy="-4" rx="3" ry="5" fill="#fff" opacity=".55" transform="rotate(20 -5 -4)"/><circle cx="-4" cy="3" r="2" fill="#1d2b08"/><circle cx="5" cy="3" r="2" fill="#1d2b08"/><path d="M-3 9Q1 13 5 9" stroke="#1d2b08" stroke-width="2" fill="none" stroke-linecap="round"/></g>
<g id="cz-haz"><path d="M-22-22Q-36-32-31-46Q-16-41-11-29ZM22-22Q36-32 31-46Q16-41 11-29Z" fill="#f2dfb8" stroke="#1a0630" stroke-width="3"/><path d="M-37 36Q-43-29 0-31Q43-29 37 36L27 29 18 39 9 30 0 40-9 30-18 39-27 29Z" fill="url(#cz-gh)" stroke="#1a0630" stroke-width="3.5" stroke-linejoin="round"/><path d="M-26-10L-6-2Q-8 10-18 8Q-26 5-26-10ZM26-10L6-2Q8 10 18 8Q26 5 26-10Z" fill="#ffe14d"/><ellipse cx="-14" cy="2" rx="2.6" ry="5" fill="#1a0630"/><ellipse cx="14" cy="2" rx="2.6" ry="5" fill="#1a0630"/><path d="M-22 13Q0 20 22 13Q19 31 0 31Q-19 31-22 13Z" fill="#1a0630"/><path d="M-18 15l4 7 4-6 5 7 5-7 5 7 5-7 4 6 4-7Q0 19-18 15Z" fill="#fff"/><path d="M-6 30Q0 21 6 30Z" fill="#ff5a6e"/></g>
<g id="cz-castle"><path d="M-62 48V-14H-40V48ZM40 48V-14H62V48Z" fill="#e7d6b6"/><path d="M-40 48V-2H40V48Z" fill="#f6ead0"/><path d="M-19 48V-42H19V48Z" fill="#fff6e0"/><path d="M-67-12L-51-46-35-12ZM35-12L51-46 67-12ZM-25-40L0-84 25-40Z" fill="var(--kc,#e2a52a)" stroke="#6b4310" stroke-width="2.5" stroke-linejoin="round"/><path d="M-40-2h9v-7h9v7h3M19-2h3v-7h9v7h9" fill="#f6ead0" stroke="#c4a878" stroke-width="2"/><path d="M-12 48V26a12 12 0 0 1 24 0V48Z" fill="#6b3a16"/><path d="M0 14V48" stroke="#3d1f08" stroke-width="2"/><path d="M-55 8v13M-47 8v13M47 8v13M55 8v13M-29 14v12M29 14v12M0-24v14" stroke="#5a7fb0" stroke-width="6" stroke-linecap="round"/><path d="M0-84V-104L22-97 0-90" fill="var(--kc,#e2a52a)" stroke="#6b4310" stroke-width="2.5"/></g>
<g id="cz-chest"><path d="M-17-4Q-17-17 0-17Q17-17 17-4Z" fill="#c67a2c" stroke="#4a2408" stroke-width="2.5"/><path d="M-17-4H17V14H-17Z" fill="#a35c1c" stroke="#4a2408" stroke-width="2.5"/><path d="M-10-15V14M10-15V14" stroke="#ffd25a" stroke-width="4"/><rect x="-5" y="-8" width="10" height="11" rx="2" fill="#ffd25a" stroke="#4a2408" stroke-width="2"/></g></defs>`;

function czBoard() {
  const N = CZG.NODES, P = (r, a) => [500 + r * Math.sin(a * Math.PI / 180), 500 - r * Math.cos(a * Math.PI / 180)];
  let g = '';
  // La mer et l'île
  g += '<circle cx="500" cy="500" r="497" fill="#1f8fb3"/><circle cx="500" cy="500" r="497" fill="none" stroke="#0b4e6b" stroke-width="6"/><circle cx="500" cy="500" r="489" fill="none" stroke="#8fe3ef" stroke-width="3" stroke-dasharray="26 16" opacity=".6"/>';
  g += '<circle cx="500" cy="500" r="482" fill="#f2dda0"/><circle cx="500" cy="500" r="472" fill="url(#cz-gi)"/>';
  g += '<circle cx="500" cy="500" r="334" fill="#5b9a3a" opacity=".45"/><circle cx="500" cy="500" r="182" fill="#a9cf62" opacity=".55"/>';
  // Rivière décorative, dunes, arbres et rochers dans les zones libres
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="17" rx="15" ry="4" fill="#0003"/><path d="M-3 16V2H3V16Z" fill="#7a4a22"/><ellipse cx="-7" cy="-3" rx="10" ry="9" fill="#2f7a35"/><ellipse cx="7" cy="-4" rx="10" ry="10" fill="#3c9142"/><ellipse cy="-11" rx="9" ry="8" fill="#52a94f"/></g>`;
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="17" rx="12" ry="3" fill="#0003"/><path d="M-2 17Q3 4-1-8" stroke="#8a5a2b" stroke-width="5" fill="none"/><path d="M-1-8Q-16-18-20-4Q-10-10-1-8Q-8-24 6-22Q0-16-1-8Q12-22 20-8Q8-12-1-8Q14-6 13 6Q6-4-1-8" fill="#2f9150"/></g>`;
  const rock = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 12L-10-9 1-14 14-4 19 12Z" fill="#8b8794"/><path d="M-10-9L1-14 4 2-6 12H-18Z" fill="#b4b0bd"/></g>`;
  [[334, 14], [334, 25], [330, 37], [336, 46], [334, 76], [331, 100], [334, 135], [336, 163], [333, 196], [330, 224], [335, 256], [333, 284], [331, 316], [335, 342]].forEach(([r, a], i) => { const [x, y] = P(r + (i % 3 - 1) * 22, a); g += (i % 4 === 3 ? rock : i % 4 === 1 ? palm : tree)(x, y, 1.25 + (i % 3) * 0.22); });
  [[345, 90], [348, 210], [345, 330]].forEach(([r, a]) => { const [x, y] = P(r, a); g += `<ellipse cx="${x}" cy="${y}" rx="44" ry="25" fill="#3fb3d3" stroke="#e7d798" stroke-width="5"/><path d="M${x - 20} ${y}q8-6 16 0t16 0" stroke="#d6f6fb" stroke-width="3" fill="none"/>`; });
  // Chemins
  const line = (a, b) => `M${N[a].x} ${N[a].y}L${N[b].x} ${N[b].y}`;
  let roads = 'M500 68A432 432 0 1 1 499.9 68M500 264A236 236 0 1 1 499.9 264';
  N.forEach((n, i) => n.to.forEach(j => { if (i >= 36 || j >= 36) roads += line(i, j); }));
  g += `<path d="${roads}" fill="none" stroke="#8a5f2c" stroke-width="32" stroke-linecap="round"/><path d="${roads}" fill="none" stroke="#e5c583" stroke-width="24" stroke-linecap="round"/>`;
  // Flèches : le sens de marche des chasseurs
  N.forEach((n, i) => n.to.forEach(j => {
    const a = N[i], b = N[j], big = i === CZG.CASTLE ? 0.62 : j === CZG.CASTLE ? 0.4 : 0.5, x = a.x + (b.x - a.x) * big, y = a.y + (b.y - a.y) * big, r = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    g += `<g transform="translate(${x} ${y}) rotate(${r})"><path class="czarrow" d="M-8-10L7 0-8 10-4 0Z" fill="#fff" stroke="#6b3a10" stroke-width="3.5" stroke-linejoin="round"/></g>`;
  }));
  // Le sens de marche, écrit sur l'eau tout autour de l'île
  [15, 105, 195, 285].forEach(a => { const [x, y] = P(486, a + 32); g += `<path d="M${P(486, a)}A486 486 0 0 1 ${P(486, a + 31)}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/><path d="M-12-13L12 0-12 13Z" fill="#fff" transform="translate(${x} ${y}) rotate(${a + 32})"/>`; });
  g += '<g id="czroutes"></g>';
  // Cases
  N.forEach((n, i) => {
    if (i === CZG.CASTLE) return;
    const big = n.k !== 'chemin', r = big ? 39 : 30;
    g += `<g class="cznode" data-pp="n" data-czn="${i}" transform="translate(${n.x} ${n.y})"><circle cy="4" r="${r}" fill="#3a260c" opacity=".45"/><circle r="${r}" fill="${CZ.FILL[n.k]}" stroke="${big ? '#fff8e2' : '#b98d46'}" stroke-width="${big ? 5 : 3.5}"/>${big ? `<g transform="scale(1.12)">${CZI[n.k]}</g>` : ''}</g>`;
  });
  g += `<g class="cznode" data-pp="n" data-czn="${CZG.CASTLE}" transform="translate(500 500)"><circle cy="5" r="98" fill="#3a260c" opacity=".4"/><circle r="98" fill="#ffe9b0" stroke="#fff8e2" stroke-width="7"/><circle r="88" fill="none" id="czkring" stroke="#e2a52a" stroke-width="6"/><g transform="translate(0 12) scale(.98)" id="czcastle"><use href="#cz-castle"/></g></g>`;
  // Noms des grands lieux
  N.forEach(n => { const l = CZ.LABEL[n.k]; if (l) g += `<text class="czlab" x="${n.x}" y="${n.y + 57}">${l}</text>`; });
  g += '<text class="czlab big" x="500" y="586">Château de Majin</text>';
  return `<svg class="czboard" viewBox="0 0 1000 1000" role="img" aria-label="Plateau de Hunter of Zitoun">${g}<g id="czdrops"></g><g id="cztargets"></g><g id="cztoks"></g><g id="czfxs"></g></svg>`;
}
function czDie(n, on) {
  const D = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][n] || [];
  return `<svg viewBox="-30 -30 60 60" class="czdie ${on || ''}" aria-label="Dé ${n || ''}"><rect x="-26" y="-26" width="52" height="52" rx="13" fill="#fffdf3" stroke="#4a2c0e" stroke-width="3"/>${D.map(([x, y]) => `<circle cx="${x * 13}" cy="${y * 13}" r="5.4" fill="#4c7a12"/>`).join('')}${n ? '' : '<text y="9" text-anchor="middle" font-size="26" font-weight="900" fill="#4c7a12">?</text>'}</svg>`;
}
// Place d'un pion : décalé s'il y a du monde sur la case
function czSpots(v) {
  const by = {}, out = {};
  v.hunters.forEach(i => (by[v.pos[i]] = by[v.pos[i]] || []).push(i)); (by[v.hpos] = by[v.hpos] || []).push('h');
  for (const at in by) {
    const n = CZG.NODES[at], L = by[at], c = +at === CZG.CASTLE;
    L.forEach((w, k) => { const a = -Math.PI / 2 + k / L.length * Math.PI * 2, r = L.length > 1 ? (c ? 62 : 26) : 0; out[w] = [n.x + Math.cos(a) * r, n.y + (c && L.length === 1 ? 40 : 0) + Math.sin(a) * r - 8]; });
  }
  return out;
}
function czDraw(v) {
  CZ3.sync(v); if (CZ3.on) return;
  const N = CZG.NODES;
  let d = '';
  v.drops.forEach((n, i) => { if (n && !v.chests.includes(i)) d += `<g transform="translate(${N[i].x} ${N[i].y})" class="czdrop">${(n === 1 ? [[0, 0]] : n === 2 ? [[-9, 3], [9, -3]] : [[-11, 5], [11, 5], [0, -9]]).map(([x, y]) => `<use href="#cz-zit" transform="translate(${x} ${y}) scale(.78)"/>`).join('')}</g>`; });
  v.chests.forEach(i => { d += `<g transform="translate(${N[i].x} ${N[i].y}) scale(1.35)"><g class="czchest"><use href="#cz-chest"/></g></g>`; });
  for (const i in v.garden) d += `<g transform="translate(${N[i].x + 27} ${N[i].y - 27})"><circle r="17" fill="#2d5a1a" stroke="#fff" stroke-width="3"/><text class="czcount" y="7">${v.garden[i]}</text></g>`;
  v.traps.forEach(t => { d += `<text x="${N[t.at].x + 26}" y="${N[t.at].y + 32}" font-size="30" text-anchor="middle">🪤</text>`; });
  pMorph($('#czdrops'), ''); $('#czdrops').innerHTML = d;
  // Cases où je peux aller
  const mine = v.ph === 'move' && v.who === czMe(v) ? v.moves : [];
  const rts = czRoutes(v), from = N[v.who === 'h' ? v.hpos : v.pos[v.who]];
  $('#czroutes').innerHTML = rts.slice().sort((a, b) => b.n - a.n).map(m => `<path class="czroute" d="M${from.x} ${from.y}${m.path.map(i => `L${N[i].x} ${N[i].y}`).join('')}" stroke="${m.col}" stroke-width="${10 + 26 * (1 - rts.filter(o => o.n > m.n || (o.n === m.n && o.k < m.k)).length / Math.max(1, rts.length))}"/>`).join('');
  $('#cztargets').innerHTML = mine.map(m => { const n = N[m.to], c = m.to === CZG.CASTLE, prey = v.who === 'h' && czPrey(v, m.to); return `<circle class="cztarget ${prey ? 'prey' : ''}" data-pp="go" data-czgo="${m.to}" cx="${n.x}" cy="${n.y}" r="${c ? 98 : 42}" role="button" aria-label="Aller : ${CZG.PLACES[n.k].n}"/>`; }).join('') + rts.map(m => { const n = N[m.to], c = m.to === CZG.CASTLE; return `<g class="czbadge" data-pp="go" data-czgo="${m.to}" transform="translate(${n.x - (c ? 70 : 30)} ${n.y - (c ? 70 : 32)})"><circle r="23" fill="${m.col}" stroke="#fff" stroke-width="5"/><text y="9">${m.k}</text></g>`; }).join('');
  // Pions
  const S = czSpots(v), box = $('#cztoks'), want = [...v.hunters.map(String), 'h'];
  if (box.dataset.k !== want.join() + v.pl.map(p => p.n)) {
    box.dataset.k = want.join() + v.pl.map(p => p.n);
    box.innerHTML = want.map(w => w === 'h' ? '<g class="cztok haz" data-czt="h"><ellipse cy="34" rx="34" ry="9" fill="#0006"/><g class="bob"><use href="#cz-haz"/></g></g>'
      : `<g class="cztok" data-czt="${w}"><ellipse cy="29" rx="22" ry="7" fill="#0005"/><g class="bob"><path d="M-17 28Q-20 2 0 0Q20 2 17 28Z" fill="${czCol(v, +w)}" stroke="#fff" stroke-width="3.5"/><circle cy="-10" r="21" fill="${czCol(v, +w)}" stroke="#fff" stroke-width="4"/><circle cy="-10" r="15" fill="#fff8e8"/><text y="-2" text-anchor="middle" font-size="${/[A-Z]/.test(czTok(v, +w)) ? 21 : 20}" font-weight="900" fill="#2a1a08">${esc(czTok(v, +w))}</text></g><text class="hurt" x="19" y="-22" font-size="24">🤕</text><g class="crown"><path d="M-13-31L-15-46-6-39 0-49 6-39 15-46 13-31Z" fill="#ffd25a" stroke="#7a4a08" stroke-width="2.5"/></g></g>`).join('');
  }
  for (const w of want) {
    const g = box.querySelector(`[data-czt="${w}"]`), [x, y] = S[w === 'h' ? 'h' : +w];
    g.style.transform = `translate(${x}px,${y}px)`; g.dataset.x = x; g.dataset.y = y;
    g.classList.toggle('turn', String(v.who) === w && v.ph !== 'over');
    if (w !== 'h') { g.classList.toggle('hurt', v.hurt[+w] > 0); g.classList.toggle('ally', v.king.k === 'joueur' && v.king.p === +w); } else g.classList.toggle('sleep', v.hskip > 0);
  }
  const act = box.querySelector(`[data-czt="${v.who}"]`); if (act && act !== box.lastElementChild) box.appendChild(act);
  const kc = v.king.k === 'haz' ? '#8a3fd0' : v.king.k === 'joueur' ? czCol(v, v.king.p) : '#e2a52a';
  $('#czcastle').style.setProperty('--kc', kc); $('#czkring').setAttribute('stroke', kc);
}
const czPrey = (v, at) => ['porte', 'fontaine', 'chateau'].includes(CZG.NODES[at].k) ? null : v.hunters.find(i => v.pos[i] === at && !v.hurt[i] && !(v.king.k === 'joueur' && v.king.p === i));
// Routes numérotées : toutes celles d'un chasseur ; pour Haz, celles qui mènent à une proie ou au roi
function czRoutes(v) {
  if (v.ph !== 'move' || v.who !== czMe(v)) return [];
  const L = v.who === 'h' ? v.moves.filter(m => czPrey(v, m.to) != null || m.to === CZG.CASTLE) : v.moves.slice();
  return L.sort((a, b) => a.n - b.n || a.to - b.to).map((m, i) => ({ ...m, k: i + 1, col: CZ.ROUTE[i % CZ.ROUTE.length] }));
}
// Vers où part la route, en mots et avec une flèche
function czWay(v, m) {
  const N = CZG.NODES, a = N[v.who === 'h' ? v.hpos : v.pos[v.who]], b = N[m.to], r = Math.round(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI);
  const R = n => Math.hypot(n.x - 500, n.y - 500), d = R(b) - R(a), t = m.to === CZG.CASTLE ? 'au centre' : d < -60 ? 'vers le centre' : d > 60 ? 'vers le bord' : 'tout droit';
  return { r, t };
}
const czNum = m => `<span class="cznum" style="background:${m.col}">${m.k}</span>`;
const czArr = r => `<svg class="czway" viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-11-4H1V-11L12 0 1 11V4H-11Z" transform="rotate(${r})" fill="#3d5f10"/></svg>`;
const czIco = k => k === 'chateau' ? '<svg class="czico" viewBox="-75 -108 150 160"><use href="#cz-castle"/></svg>' : `<svg class="czico" viewBox="-26 -26 52 52"><circle r="25" fill="${CZ.FILL[k]}"/>${CZI[k] ? `<g transform="scale(.8)">${CZI[k]}</g>` : '<use href="#cz-zit" transform="scale(.9)"/>'}</svg>`;
function czWalk(v) {
  const w = v.walk;
  if (CZ3.on) { CZ3.walk(w); w.path.forEach((_, i) => setTimeout(() => czSfx(w.w === 'h' ? 'paw' : 'step'), i * 230)); return; }
  const g = document.querySelector(`[data-czt="${w.w}"]`); if (!g || !g.animate || reduce) return;
  const N = CZG.NODES, pts = [w.from, ...w.path].map(i => [N[i].x, N[i].y - 8]); pts[pts.length - 1] = [+g.dataset.x, +g.dataset.y];
  const fr = []; pts.forEach(([x, y], i) => { fr.push({ transform: `translate(${x}px,${y}px)`, offset: i / (pts.length - 1) }); if (i < pts.length - 1) { const [a, b] = pts[i + 1]; fr.push({ transform: `translate(${(x + a) / 2}px,${(y + b) / 2 - 24}px) scale(1.12)`, offset: (i + .5) / (pts.length - 1) }); } });
  g.animate(fr, { duration: w.path.length * 230, easing: 'linear' });
  w.path.forEach((_, i) => setTimeout(() => czSfx(w.w === 'h' ? 'paw' : 'step'), i * 230));
}
// Gain ou perte qui s'envole au-dessus d'un personnage
function czGain(v, S, w, txt, cls) {
  const p = CZ3.on ? CZ3.project(w) : null; if (!CZ3.on) return czFloat(S[w][0], S[w][1] - 40, txt, cls); if (!p) return;
  const d = document.createElement('div'); d.className = 'czpop ' + cls; d.innerHTML = `<b>${txt}</b><svg viewBox="-20 -22 40 44"><use href="#cz-zit"/></svg>`; d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px';
  $('#czwrap').appendChild(d); setTimeout(() => d.remove(), 1800);
  if (!reduce) CZ3.burst(w, cls);
}
function czFloat(x, y, html, cls) {
  const L = $('#czfxs'); if (!L) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', `translate(${x} ${y})`); g.innerHTML = `<text class="czfloat ${cls}" text-anchor="middle">${html}</text>`;
  L.appendChild(g); setTimeout(() => g.remove(), 1700);
}
function czBig(html, cls) {
  const w = $('#czwrap'); if (!w || reduce) return;
  const b = document.createElement('div'); b.className = 'czbig ' + (cls || ''); b.innerHTML = html; w.appendChild(b); setTimeout(() => b.remove(), 2200);
}
function czSfx(k) {
  if (settings.sound === false) return;
  try {
    const c = ambCtx(), t = c.currentTime + .02, o = c.destination, T = (f, f2, at, d, type, vol) => tone(c, o, { f, f2, t: t + at, d, type, vol });
    if (k === 'step') T(520, 380, 0, .07, 'triangle', .05);
    if (k === 'paw') T(110, 60, 0, .12, 'triangle', .12);
    if (k === 'dice') for (let i = 0; i < 6; i++) T(700 + Math.random() * 500, 300, i * .06, .05, 'square', .025);
    if (k === 'gain') [660, 880, 1175].forEach((f, i) => T(f, 0, i * .07, .13, 'triangle', .06));
    if (k === 'loss') [330, 247, 185].forEach((f, i) => T(f, 0, i * .1, .16, 'triangle', .07));
    if (k === 'haz') { T(140, 45, 0, .9, 'sawtooth', .12); T(95, 38, .08, 1, 'square', .05); }
    if (k === 'king') [392, 523, 659, 784].forEach((f, i) => T(f, 0, i * .13, .28, 'triangle', .06));
    if (k === 'beep0' || k === 'beep1' || k === 'beep2' || k === 'beep3') T([392, 494, 587, 740][+k[4]], 0, 0, .28, 'sine', .08);
    if (k === 'clash') { T(1900, 700, 0, .18, 'square', .04); T(2600, 900, .03, .2, 'triangle', .05); }
    if (k === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0, i * .12, .3, 'triangle', .07));
  } catch (e) {}
}

// ---------- Panneau d'action ----------
const CZW = { epee: ['⚔️', 'Épée', 'bat le Filet'], filet: ['🕸️', 'Filet', 'bat le Bouclier'], bouclier: ['🛡️', 'Bouclier', 'bat l’Épée'] };
function czTeam(v) {
  const w = v.who, g = v.cfg.goal;
  const row = v.hunters.map(i => `<div class="czp ${w === i && v.ph !== 'over' ? 'on' : ''} ${i === me ? 'mine' : ''} ${v.pl[i].on ? '' : 'off'}" style="--c:${czCol(v, i)}">${czFace(v, i)}<div><b>${esc(v.pl[i].n)}</b><span class="czbar"><i style="width:${Math.min(100, v.z[i] / g * 100)}%"></i></span></div><strong>${v.z[i]}<small>/${g}</small></strong>${v.hurt[i] || v.items[i].length || (v.king.k === 'joueur' && v.king.p === i) ? `<em>${v.king.k === 'joueur' && v.king.p === i ? '👑' : ''}${v.hurt[i] ? '🤕' : ''}${v.items[i].map(k => CZG.ITEMS[k].e).join('')}</em>` : ''}</div>`).join('');
  return `<div class="czteam">${row}<div class="czp haz ${w === 'h' && v.ph !== 'over' ? 'on' : ''} ${me === v.hz && me >= 0 ? 'mine' : ''}">${czFace(v, 'h')}<div><b>${esc(czName(v, 'h'))}</b><span class="czbar"><i style="width:${Math.min(100, v.loot / v.hgoal * 100)}%"></i></span></div><strong>${v.loot}<small>/${v.hgoal}</small></strong>${v.hskip || v.king.k === 'haz' ? `<em>${v.king.k === 'haz' ? '👑' : ''}${v.hskip ? '💤' : ''}</em>` : ''}</div></div>`;
}
function czKing(v) {
  const k = v.king, t = k.k === 'neutre' ? 'Le roi Majin est <b>neutre</b>' : k.k === 'haz' ? 'Le roi Majin aide <b>Haz</b>' : `Le roi Majin protège <b>${esc(k.p === me ? 'toi' : v.pl[k.p].n)}</b>`;
  return `<p class="czking ${k.k}">👑 ${t}${k.left ? ` <small>(${k.left} tour${k.left > 1 ? 's' : ''})</small>` : ''}</p>`;
}
const czOpt = (attr, l, s, c, off, cls = '') => `<button class="czopt ${cls}" ${attr} ${off ? 'disabled' : ''}><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span>${c ? `<em>${czZ(c)}</em>` : ''}</button>`;
function czPanel(v) {
  const w = v.who, mineW = czMe(v), my = w === mineW && w != null, nm = w == null ? '' : esc(czName(v, w));
  const head = (ic, t, s, cls = '') => `<div class="czhead ${cls}">${ic}<div><h3>${t}</h3>${s ? `<p>${s}</p>` : ''}</div></div>`;
  if (v.ph === 'role') {
    const v0 = v.vote;
    return head(czFace(v, 'h'), 'Qui veut jouer Haz ?', 'Haz poursuit les autres, les blesse et vole leurs Zitoun. Un volontaire est tiré au sort.', 'bad')
      + (me < 0 ? '' : v0 == null ? `<div class="czopts">${czOpt('id="czyes"', '😈 Moi, je veux être Haz !', 'Vole assez de Zitoun pour gagner.')}${czOpt('id="czno"', '🫒 Je préfère chasser les Zitoun')}</div>` : `<p class="czwait">${v0 ? '😈 Tu es volontaire.' : '🫒 Tu veux être chasseur.'} On attend les autres…</p>`);
  }
  if (v.ph === 'over') return '';
  if (v.res && v.ph === 'show') return `<div class="czres ${v.res.mood}"><span>${v.res.icon}</span><h3>${esc(v.res.title)}</h3><p>${esc(v.res.text)}</p></div>`;
  if (v.duel) {
    const d = v.duel, side = (x, s) => `<div>${czFace(v, x, 'xl')}<b>${esc(czName(v, x))}</b><span class="czscore">${'★'.repeat(s)}${'☆'.repeat(Math.max(0, 2 - s))}</span></div>`;
    let h = `<div class="czduel">${side(d.a, d.sa)}<i>VS</i>${side(d.b, d.sb)}</div>`;
    if (v.ph === 'duelshow' && d.last) return h + `<div class="czclash"><span class="${d.last.win === 'a' ? 'w' : ''}">${CZW[d.last.x1][0]}</span><span class="${d.last.win === 'b' ? 'w' : ''}">${CZW[d.last.x2][0]}</span></div><p class="czwait">${d.last.win ? `${esc(czName(v, d.last.win === 'a' ? d.a : d.b))} gagne cette passe !` : 'Égalité ! On recommence.'}</p>`;
    const inn = mineW === d.a || mineW === d.b;
    if (inn && !d.mine) h += `<p class="czwait">Choisis ton arme en secret. Premier à 2 !</p><div class="czopts three">${Object.entries(CZW).map(([k, x]) => czOpt(`data-czarm="${k}"`, `<i>${x[0]}</i>${x[1]}`, x[2])).join('')}</div>`;
    else h += `<p class="czwait">${d.mine ? `Tu as choisi ${CZW[d.mine][0]} ${CZW[d.mine][1]}. On attend l’autre…` : 'Ils choisissent leur arme en secret…'}</p>`;
    return h;
  }
  if (v.ev && v.ph === 'event') {
    const e = v.ev;
    if (!my) return head(czFace(v, w), `${nm} : ${esc(e.title)}`, 'Réfléchit…');
    return head(`<span class="czbigic">${e.icon}</span>`, esc(e.title), esc(e.text)) + `<div class="czopts">${e.opts.map(o => czOpt(`data-czo="${o.id}"`, esc(o.l), esc(o.s || ''), o.c, o.off)).join('')}</div>`;
  }
  if (v.ph === 'roll') {
    if (!my) return head(czFace(v, w), `Au tour de ${nm}`, w === 'h' ? 'Il cherche une proie…' : v.hurt[w] ? 'Blessé : un seul dé.' : 'Lance les dés…');
    if (w === 'h') return head(czFace(v, 'h'), 'À toi, Haz !', 'Lance le dé, puis choisis ta case. Arrête-toi sur un chasseur pour le voler.', 'bad')
      + `<div class="czopts">${czOpt('id="czroll"', '🎲 Lancer le dé', v.king.k === 'haz' ? '+2 cases grâce au roi Majin' : 'Avance jusqu’à 6 cases, dans tous les sens', 0, 0, 'main')}${czOpt('id="czsprint"', '🔥 Sprint : 2 dés', v.sprint > 0 ? `Encore ${v.sprint} tour${v.sprint > 1 ? 's' : ''} de repos` : 'Puis 3 tours de repos', 0, v.sprint > 0)}</div>`;
    const it = [...new Set(v.items[me])], h = v.hurt[me];
    const use = it.map(k => { const x = CZG.ITEMS[k], n = v.items[me].filter(y => y === k).length; const off = k === 'bouclier' || (k === 'potion' && !h) || (k === 'piege' && v.traps.some(t => t.at === v.pos[me])); return `<button class="czitem ${pState.boots && k === 'bottes' ? 'on' : ''}" data-czi="${k}" ${off ? 'disabled' : ''} title="${esc(x.d)}"><i>${x.e}</i><b>${x.n}${n > 1 ? ' ×' + n : ''}</b><small>${k === 'bouclier' ? 'Prêt' : 'Utiliser'}</small></button>`; }).join('');
    return head(czFace(v, me), v.again ? 'Double : tu rejoues !' : 'À toi de jouer !', h ? `🤕 Blessé : un seul dé (encore ${h} tour${h > 1 ? 's' : ''}).` : 'Avance avec un dé, l’autre, ou les deux.')
      + `<div class="czopts">${czOpt('id="czroll"', h ? '🎲 Lancer le dé' : '🎲 Lancer les dés', '', 0, 0, 'main')}</div>`
      + (pState.boots ? `<p class="czwait">👢 Avancer de combien de cases ?</p><div class="czsix">${[1, 2, 3, 4, 5, 6].map(n => `<button data-czb="${n}">${n}</button>`).join('')}</div>` : '')
      + (use ? `<div class="czbag"><p>Ton sac</p>${use}</div>` : '');
  }
  const dice = v.dice ? `<div class="czdice">${v.dice.map(n => czDie(n)).join('')}</div>` : '';
  if (v.ph === 'move') {
    if (!my) return head(czFace(v, w), `${nm} choisit sa route`) + dice;
    if (w === 'h') { const pr = v.moves.filter(m => czPrey(v, m.to) != null); return head(czFace(v, 'h'), 'Où vas-tu ?', pr.length ? 'Des proies sont à ta portée !' : 'Personne à portée. Touche une case qui brille.', 'bad') + dice + `<div class="czopts">${czRoutes(v).filter(m => m.to !== CZG.CASTLE).map(m => { const i = czPrey(v, m.to); return czOpt(`data-czgo="${m.to}"`, `${czNum(m)} Attaquer ${esc(v.pl[i].n)}`, `Il a ${v.z[i]} Zitoun`, 0, 0, 'main'); }).join('')}${czRoutes(v).filter(m => m.to === CZG.CASTLE).map(m => czOpt(`data-czgo="${m.to}"`, czNum(m) + ' Château de Majin', 'Demander son alliance')).join('')}</div>`; }
    return head(czFace(v, me), 'Choisis ta route', 'Touche un numéro, ici ou sur le plateau.') + dice + `<div class="czmoves">${czRoutes(v).map(m => {
      const k = CZG.NODES[m.to].k, ch = v.chests.includes(m.to), w = czWay(v, m), g = v.garden[m.to], riv = v.hunters.find(i => i !== me && v.pos[i] === m.to && v.z[i] > 0);
      const what = ch ? 'Trésor… ou piège !' : g != null ? (g ? `Cueille ${g} Zitoun` : 'Déjà cueilli') : riv != null && !['porte', 'fontaine', 'chateau'].includes(k) ? `Prends 2 Zitoun à ${esc(v.pl[riv].n)}` : k === 'chemin' && m.z ? 'Ramasse les Zitoun en route' : CZ.GAIN[k];
      return `<button class="czmove" data-czgo="${m.to}" data-k="${m.k}">${czNum(m)}${ch ? '<svg class="czico" viewBox="-22 -22 44 44"><use href="#cz-chest"/></svg>' : czIco(k)}<span><b>${ch ? 'Coffre' : CZG.PLACES[k].n}</b><small>${what}</small><small class="w">${czArr(w.r)} ${w.t} · ${m.n} case${m.n > 1 ? 's' : ''}</small></span>${m.z ? `<em>${czZ('+' + m.z)}</em>` : ''}</button>`; }).join('')}</div>`;
  }
  if (v.ph === 'walk') return head(czFace(v, w), my ? 'En route !' : `${nm} avance…`) + dice;
  return '';
}
// ---------- Petites épreuves (animées dans le navigateur du joueur, vérifiées par l'hôte) ----------
const CZ_PADS = ['🫒', '👑', '🔥', '🌙'];
function czMini(v) {
  const m = v.mini, my = m.p === me, box = $('#czmini'), S = CZ.mini;
  if (S.id === m.id && box.innerHTML) return;
  clearTimeout(S.t); cancelAnimationFrame(S.raf); CZ.mini = { id: m.id, ready: false, seq: [] };
  const M = CZ.mini, later = (f, ms) => { M.t = setTimeout(() => { if (CZ.mini === M && V && V.mini && V.mini.id === m.id) f(); }, ms); };
  const T = { gobelets: ['Le bonneteau', 'Suis bien le gobelet qui cache le Zitoun.'], suite: ['La mémoire de Majin', 'Retiens l’ordre, puis refais-le.'], jauge: ['Le bon moment', 'Arrête l’aiguille dans la zone verte.'], enigme: ['L’énigme', 'Trouve la bonne réponse.'] }[m.k];
  const head = `<div class="czhead"><span class="czbigic">🎯</span><div><h3>${my ? T[0] : `${esc(v.pl[m.p].n)} : ${T[0]}`}</h3><p>${my ? T[1] + ' +5 Zitoun !' : 'Regarde bien, ce sera peut-être ton tour après.'}</p></div></div>`;
  if (m.k === 'enigme') { box.innerHTML = head + `<p class="czq">${esc(m.q)}</p><div class="czopts">${m.o.map((o, i) => czOpt(`data-czm="${i}"`, esc(o), '', 0, !my)).join('')}</div>`; return; }
  if (m.k === 'gobelets') {
    box.innerHTML = head + `<div class="czcups">${[0, 1, 2].map(i => `<button data-czcup="${i}" disabled style="left:${i * 33.33}%"><svg viewBox="-30 -36 60 72"><g class="z" transform="translate(0 20) scale(.8)">${i === m.start ? '<use href="#cz-zit"/>' : ''}</g><path class="cup" d="M-17-28H17L25 30H-25Z" fill="#c8553d" stroke="#5e1d10" stroke-width="3"/><path class="cup" d="M-19-14H19L21 0H-21Z" fill="#ffd25a"/></svg></button>`).join('')}</div>`;
    const cups = [...box.querySelectorAll('[data-czcup]')], at = [0, 1, 2]; cups[m.start].classList.add('show');
    let k = 0;
    const step = () => {
      if (k >= m.swaps.length) { cups.forEach((c, i) => { c.dataset.czm = at[i]; c.disabled = !my; }); if (my) box.querySelector('p').textContent = 'Où est le Zitoun ? Touche un gobelet.'; return; }
      const [a, b] = m.swaps[k++]; for (let i = 0; i < 3; i++) if (at[i] === a) at[i] = b; else if (at[i] === b) at[i] = a;
      cups.forEach((c, i) => { c.style.left = at[i] * 33.33 + '%'; }); czSfx('step'); later(step, 480);
    };
    later(() => { cups[m.start].classList.remove('show'); later(step, 450); }, 1300); return;
  }
  if (m.k === 'suite') {
    box.innerHTML = head + `<div class="czpads">${CZ_PADS.map((e, i) => `<button data-czpad="${i}" disabled>${e}</button>`).join('')}</div><p class="czwait" id="czdots">${'○ '.repeat(m.seq.length)}</p>`;
    const pads = [...box.querySelectorAll('[data-czpad]')]; let k = 0;
    const step = () => {
      pads.forEach(p => p.classList.remove('lit'));
      if (k >= m.seq.length) { M.ready = true; pads.forEach(p => { p.disabled = !my; }); if (my) box.querySelector('p').textContent = 'À toi : refais la suite !'; return; }
      const x = m.seq[k++]; later(() => { pads[x].classList.add('lit'); czSfx('beep' + x); later(step, 480); }, 200);
    };
    later(step, 900); return;
  }
  if (m.k === 'jauge') {
    box.innerHTML = head + `<div class="czgauge"><i style="left:${(m.c - m.w / 2) * 100}%;width:${m.w * 100}%"></i><b></b></div>${my ? `<div class="czopts">${czOpt('id="czstop"', '✋ Stop !', '', 0, 0, 'main')}</div>` : ''}`;
    const nd = box.querySelector('.czgauge b'), t0 = performance.now();
    const loop = t => { if (CZ.mini !== M || M.done) return; const p = ((t - t0) / 1050) % 2; M.x = Math.max(0, p < 1 ? p : 2 - p); nd.style.left = M.x * 100 + '%'; M.raf = requestAnimationFrame(loop); };
    M.raf = requestAnimationFrame(loop);
  }
}
function czRender(v) {
  czDraw(v);
  pMorph($('#czteam'), czTeam(v)); pMorph($('#czking'), czKing(v));
  const mini = v.ph === 'mini' && v.mini;
  $('#czmini').hidden = !mini; $('#czpanel').hidden = !!mini;
  if (mini) czMini(v); else { $('#czmini').innerHTML = ''; clearTimeout(CZ.mini.t); CZ.mini = {}; }
  let p = czPanel(v);
  if (v.ph === 'over' && v.rank) p = `<div class="czres ${v.winner === 'h' ? 'bad' : 'good'}"><span>${czFace(v, v.winner, 'xl')}</span><h3>${esc(czName(v, v.winner))} gagne !</h3><p>${v.winner === 'h' ? `Haz s’est régalé : ${v.loot} Zitoun volés.` : `${v.z[v.winner]} Zitoun réunis. Haz peut aller se rhabiller !`}</p></div><ol class="czrank">${v.rank.map((w, k) => `<li class="${w === czMe(v) ? 'mine' : ''}"><b>${k + 1}</b>${czFace(v, w)}<span>${esc(czName(v, w))}</span><em>${czZ(w === 'h' ? v.loot : v.z[w])}</em></li>`).join('')}</ol>`;
  pMorph($('#czpanel'), p); $('#czpanel').className = 'czcard' + (v.who === czMe(v) && v.who != null && ['roll', 'move', 'event'].includes(v.ph) ? ' my' : '') + (v.ph === 'move' ? ' move' : ''); $('#czroot').classList.toggle('fin', v.ph === 'over');
  pMorph($('#czinfo'), `<p>${CZ.tip >= 0 ? (() => { const x = CZG.PLACES[CZG.NODES[CZ.tip].k]; return `<b>${x.n}</b> · ${x.d}`; })() : 'Avance dans le sens des flèches. Touche un lieu pour savoir à quoi il sert.'}</p><button id="czlegbtn">${CZ.leg ? '✕ Fermer' : '🗺️ Tous les lieux'}</button>${CZ.leg ? `<ul class="czleg">${Object.keys(CZG.PLACES).map(k => `<li>${czIco(k)}<span><b>${CZG.PLACES[k].n}</b><small>${CZG.PLACES[k].d}</small></span></li>`).join('')}</ul>` : ''}`);
  czFx(v);
}
// Animations et sons : seulement sur ce qui vient de changer
function czFx(v) {
  const s = CZ.seen, first = s.code !== v.pl.map(p => p.n).join() + v.set.n;
  const nw = k => { const id = k === 'roll' ? v.rollId : v[k] ? v[k].id : 0, x = id && id !== s[k]; s[k] = id; return x && !first; };
  s.code = v.pl.map(p => p.n).join() + v.set.n;
  if (nw('roll')) { czSfx('dice'); if (v.dice && !reduce) CZ3.roll(v.dice); if (!reduce) document.querySelectorAll('.czdice .czdie').forEach((d, i) => d.animate && d.animate([{ transform: 'rotate(-540deg) scale(.3)' }, { transform: 'rotate(20deg) scale(1.2)', offset: .75 }, { transform: 'none' }], { duration: 550 + i * 130, easing: 'ease-out' })); }
  if (nw('walk')) {
    czWalk(v);
    // À l'arrivée, le nom du lieu s'affiche en grand
    const w = v.walk, k = CZG.NODES[w.path[w.path.length - 1]].k;
    if (w.w !== 'h' && k !== 'chemin' && v.ph === 'walk') setTimeout(() => { if (V && V.game === 'chasse' && V.walk && V.walk.id === w.id) czBig(`${czIco(k)}<b>${CZG.PLACES[k].n}</b>`, 'place'); }, w.path.length * 230);
  }
  const S = czSpots(v), old = s.z, ol = s.loot; s.z = v.z.slice(); s.loot = v.loot;
  let up = 0, down = 0;
  if (!first && old) v.hunters.forEach(i => { const d = v.z[i] - old[i]; if (!d) return; d > 0 ? up++ : down++; czGain(v, S, i, (d > 0 ? '+' : '−') + Math.abs(d), d > 0 ? 'up' : 'down'); });
  if (!first && ol != null && v.loot > ol) czGain(v, S, 'h', '+' + (v.loot - ol), 'haz');
  if (nw('hit')) {
    czSfx(v.hit.block ? 'clash' : 'haz'); const w = $('#czwrap'); if (!reduce) CZ3.attack(v);
    if (!reduce && !CZ3.on) { w.classList.remove('quake'); void w.offsetWidth; w.classList.add('quake'); }
    czBig(v.hit.block ? '🛡️ Bloqué !' : CZ3.on ? `<b>${v.hit.v === me ? 'Haz t’attrape !' : 'Haz attaque !'}</b>` : `<svg viewBox="-46 -48 92 92"><use href="#cz-haz"/></svg><b>${v.hit.v === me ? 'Haz t’attrape !' : 'Haz attaque !'}</b>`, v.hit.block ? 'good' : 'haz');
    if (v.hit.v === me && navigator.vibrate) try { navigator.vibrate([150, 60, 250]); } catch (e) {}
  } else if (up) czSfx('gain'); else if (down) czSfx('loss');
  const kk = v.king.id || 0; if (kk && kk !== s.king && !first) { czSfx('king'); czBig(v.king.k === 'haz' ? '👑 Majin aide Haz !' : v.king.k === 'neutre' ? '👑 Majin reste neutre' : `👑 Majin protège ${esc(v.pl[v.king.p].n)} !`, v.king.k === 'haz' ? 'haz' : 'good'); } s.king = kk;
  const cl = v.duel && v.duel.last ? v.duel.last.id : 0; if (cl && cl !== s.clash) czSfx('clash'); s.clash = cl;
  if (v.ph === 'over' && s.ph !== 'over' && s.ph && !first) { if (!reduce) [0, 700, 1500].forEach(t => setTimeout(() => CZ3.burst(v.winner, 'win'), t)); if (v.winner === czMe(v)) czSfx('win'); else if (v.winner === 'h') czSfx('haz'); }
  s.ph = v.ph;
}
PARTY_UI.chasse = {
  solo: true, soloLabel: 'Jouer avec des robots',
  cfgHTML: () => `${roundsField('l-czgoal', 'Zitoun à réunir pour gagner', [30, 50, 80], 100)}<div class="grid2">
    <div class="row"><label for="l-czhaz">Qui joue Haz ?</label><select id="l-czhaz"><option value="robot">Un robot</option><option value="joueur">Un joueur</option></select></div>
    <div class="row"><label for="l-czlv">Force de Haz</label><select id="l-czlv"><option value="doux">Petite faim (vole 3)</option><option value="normal">Affamé (vole 5)</option><option value="enrage">Enragé (vole 7)</option></select></div>
    <div class="row"><label for="l-czbots">Chasseurs robots</label><select id="l-czbots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option><option value="4">4 robots</option><option value="5">5 robots</option></select></div>
    <div class="row"><label for="l-cztime">Temps par choix</label><select id="l-cztime"><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option><option value="60">1 min</option></select></div></div>${roundsField('l-czsets', 'Nombre de manches', [1, 3, 5], 20)}`,
  fillCfg: c => { fillRounds('l-czgoal', c.goal || 50, [30, 50, 80]); fillRounds('l-czsets', c.sets || 1, [1, 3, 5]); $('#l-czhaz').value = c.haz || 'robot'; $('#l-czlv').value = c.level || 'normal'; $('#l-czbots').value = c.bots || 'auto'; $('#l-cztime').value = c.time || 30; },
  readCfg: () => ({ goal: readRounds('l-czgoal', 100, 50), sets: readRounds('l-czsets', 20, 1), haz: $('#l-czhaz').value, level: $('#l-czlv').value, bots: $('#l-czbots').value, time: +$('#l-cztime').value }),
  cfgText: c => `Premier à ${c.goal} Zitoun. Haz est joué par ${c.haz === 'joueur' ? 'un joueur' : 'un robot'}.`,
  rules: `<p>Sur l’île ronde, les Zitoun poussent partout. Réunis-en assez pour gagner… mais <b>Haz</b>, leur prédateur, te suit à la trace !</p>
    <h4>Ton tour</h4><ul><li>Lance <b>2 dés</b> et avance avec le premier, le deuxième ou les deux. Suis les flèches. Chaque route possible a un <b>numéro</b> et une couleur : le bouton te dit où elle mène et ce que tu gagnes.</li>
    <li>Tu ramasses tous les Zitoun sur ton passage. Un <b>double</b> fait rejouer. Chaque <b>tour complet</b> par le Village rapporte 3 Zitoun.</li>
    <li>Si tu t’arrêtes sur un autre chasseur, tu lui prends 2 Zitoun.</li></ul>
    <h4>Les lieux</h4><ul><li>🌿 <b>Jardins</b> : tu cueilles tout ce qui a poussé. 🧰 <b>Coffres</b> : ils changent de place, et certains mordent.</li>
    <li>🎯 <b>Défis</b> : bonneteau, mémoire, bon moment ou énigme, pour 5 Zitoun.</li>
    <li>🏛️ <b>Colisée</b> : duel contre le Champion, un rival ou Haz. L’Épée bat le Filet, le Filet bat le Bouclier, le Bouclier bat l’Épée.</li>
    <li>👺 <b>Grottes</b> : gobelin, araignée, ogre ou dragon. 🗡️ <b>Brigands</b> : paie ou bats-toi.</li>
    <li>🏪 <b>Boutique</b> : bouclier, bottes, potion, piège. 🐀 <b>Bar-Ratin</b> : parie ou bois un verre. ❓ <b>Mystère</b> : surprise !</li></ul>
    <h4>Le roi Majin</h4><ul><li>À son Château, demande son alliance. S’il te protège, Haz ne peut plus te toucher et tu gagnes 1 Zitoun par tour. Il peut aussi rester neutre, ou aider Haz !</li></ul>
    <h4>Haz</h4><ul><li>Il court dans tous les sens. S’il t’attrape, il te <b>vole</b> des Zitoun et te <b>blesse</b> 2 tours : tu n’as plus qu’un dé, mais il te laisse tranquille.</li>
    <li>Le Village, la Fontaine et le Château sont des abris. La Fontaine soigne.</li>
    <li>Haz est un robot ou un joueur, au choix dans le salon. <b>S’il vole assez de Zitoun, c’est lui qui gagne !</b> Reprends-lui son butin au Colisée ou dans sa Tanière.</li></ul>`,
  active: v => v.ph === 'duel' || v.ph === 'role' ? -1 : v.turn,
  myTurn: v => v.ph === 'role' ? v.vote == null : v.ph === 'duel' ? (czMe(v) === v.duel.a || czMe(v) === v.duel.b) && !v.duel.mine : ['roll', 'move', 'event', 'mini'].includes(v.ph) && v.who === czMe(v),
  title: v => {
    if (v.ph === 'role') return ['Hunter of Zitoun', 'Qui sera Haz ?'];
    if (v.ph === 'over') return ['Fin de la chasse !', `${czName(v, v.winner)} gagne !`];
    return [me === v.hz && me >= 0 ? `Tu es Haz : vole ${v.hgoal} Zitoun` : `Premier à ${v.cfg.goal} Zitoun`, `Tour ${v.round} · ${v.who === czMe(v) ? 'à toi' : 'au tour de ' + czName(v, v.who)}`];
  },
  // Le plateau reste en place : on ne redessine que ce qui bouge
  keepMain: () => { if (!$('#czroot')) { $('#pmain').innerHTML = `<div id="czroot"><svg class="czdefs" width="0" height="0" aria-hidden="true">${CZ_DEFS}</svg><div id="czteam"></div><div id="czwrap">${czBoard()}</div><div id="czside"><div id="czking"></div><div id="czpanel" class="czcard"></div><div id="czmini" class="czcard my" hidden></div><div id="czinfo"></div></div></div>`; $('#pmain').dataset.g = 'chasse'; CZ.seen = {}; CZ.mini = {}; CZ.tip = -1; CZ.leg = false; CZ3.mount($('#czwrap'), () => { if (V && V.game === 'chasse' && $('#czroot')) czRender(V); }); } CZ3.kick(); return true; },
  main: () => '',
  after: v => czRender(v),
  click: t => {
    const v = V, d = t.dataset;
    if (t.id === 'czyes' || t.id === 'czno') return send({ a: 'role', yes: t.id === 'czyes' });
    if (t.id === 'czroll') { t.disabled = true; return send({ a: 'roll' }); }
    if (t.id === 'czsprint') { t.disabled = true; return send({ a: 'roll', sprint: 1 }); }
    if (d.czgo != null) return send({ a: 'move', to: +d.czgo });
    if (d.czo != null) { t.disabled = true; return send({ a: 'opt', id: d.czo }); }
    if (d.czarm) return send({ a: 'arme', x: d.czarm });
    if (d.czb) { pState.boots = 0; return send({ a: 'item', k: 'bottes', n: +d.czb }); }
    if (d.czi === 'bottes') { pState.boots = !pState.boots; return czRender(v); }
    if (d.czi) return send({ a: 'item', k: d.czi });
    if (d.czm != null && v.mini) { if (CZ.mini.done) return; CZ.mini.done = 1; t.classList.add('picked'); return send({ a: 'mini', x: +d.czm }); }
    if (d.czpad != null && v.mini && CZ.mini.ready && !CZ.mini.done) {
      const M = CZ.mini; M.seq.push(+d.czpad); czSfx('beep' + d.czpad); t.classList.add('lit'); setTimeout(() => t.classList.remove('lit'), 180);
      $('#czdots').textContent = '● '.repeat(M.seq.length) + '○ '.repeat(v.mini.seq.length - M.seq.length);
      if (M.seq.length === v.mini.seq.length || +d.czpad !== v.mini.seq[M.seq.length - 1]) { M.done = 1; send({ a: 'mini', x: M.seq }); }
      return;
    }
    if (t.id === 'czstop' && v.mini && !CZ.mini.done) { CZ.mini.done = 1; t.disabled = true; return send({ a: 'mini', x: CZ.mini.x }); }
    if (t.id === 'czlegbtn') { CZ.leg = !CZ.leg; czRender(v); if (CZ.leg) $('#czinfo').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); return; }
    if (d.czn != null) { CZ.tip = +d.czn; return czRender(v); }
  },
};
