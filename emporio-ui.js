// ---------- Emporio (jeu de plateau : devenez l'empereur de la ville) ----------
Object.assign(VNAME, { emporio: 'Emporio' });
Object.assign(VDESC, { emporio: 'Devenez l’empereur de la ville ! Achetez des rues et donnez-leur le nom que vous voulez, bâtissez villas et palais, tissez votre réseau de gares, port et aéroport… Destins, Oubliettes du H et Trésor collectif. 2 à 6 joueurs, robots possibles, durée limitée.' });
const EM = (() => {
  const R = window.MajinParty && MajinParty.games.emporio;
  const B = R ? R.BOARD : [], Q = R ? R.Q : [], K = R ? R.K : {};
  const COL = ['#e04848', '#2f74d8', '#2f9a4c', '#e6a417', '#9b4fc4', '#13a3ad'];
  const ICON = { start: '🏛️', destin: '🔮', tax: '📜', jail: '⛓️', guet: '🚨', pot: '💰', rail: '🚆', port: '⚓', tele: '📡', air: '✈️' };
  const KIND = { rail: 'Gare', port: 'Port', tele: 'Télécommunications', air: 'Aéroport' };
  return { B, Q, K, COL, ICON, KIND, sel: -1, draft: '', ren: '', ren_i: -1, anim: 0, flash: 0, card: 0, pos: null };
})();
const emNorm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const emA = d => d * Math.PI / 180;
const emAng = i => 90 + i * 10;
const emPt = (r, a) => [+(r * Math.cos(emA(a))).toFixed(1), +(r * Math.sin(emA(a))).toFixed(1)];
const emMoney = n => `${Math.round(n).toLocaleString('fr-FR')} écus`;
const emShort = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
function emSector(r1, r2, a1, a2) {
  const [x1, y1] = emPt(r2, a1), [x2, y2] = emPt(r2, a2), [x3, y3] = emPt(r1, a2), [x4, y4] = emPt(r1, a1);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`;
}
// Position d'un pion : juste à l'intérieur de l'anneau, devant sa case
function emPawnXY(i, k, n) {
  const a = emAng(i), row = Math.floor(k / 2), side = n > 1 ? (k % 2 ? 1 : -1) : 0;
  const [x, y] = emPt(268 - row * 34, a), t = emA(a + 90);
  return [x + side * 15 * Math.cos(t), y + side * 15 * Math.sin(t)];
}
function emDie(n, x) {
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n] || [];
  return `<g class="emdie" transform="translate(${x} 40)"><rect x="-34" y="-34" width="68" height="68" rx="14" fill="#fffaf0" stroke="#b8860b" stroke-width="4"/>${P.map(([a, b]) => `<circle cx="${a * 16}" cy="${b * 16}" r="6.5" fill="#3b1d4a"/>`).join('')}${n ? '' : '<text y="11" text-anchor="middle" font-size="32" font-weight="900" fill="#b8860b">?</text>'}</g>`;
}
function emBoard(v) {
  const B = EM.B;
  let g = '';
  B.forEach((c, i) => {
    const a = emAng(i), cell = v.cells[i], own = cell ? cell[0] : -1, sel = EM.sel === i, offer = v.offer === i && v.ph === 'buy';
    const street = c.t === 'street', infra = c.t === 'infra';
    g += `<g class="emcase ${sel ? 'sel' : ''} ${offer ? 'offer' : ''}" data-pp="em" data-ci="${i}" role="button" tabindex="0" aria-label="${esc(cell ? cell[2] : c.n)}">`;
    g += `<path d="${emSector(300, 492, a - 4.8, a + 4.8)}" class="emtile ${c.t}" />`;
    if (own >= 0) g += `<path d="${emSector(300, 450, a - 4.8, a + 4.8)}" fill="${EM.COL[own]}" opacity=".22"/>`;
    if (street) g += `<path d="${emSector(452, 492, a - 4.8, a + 4.8)}" fill="${EM.Q[c.q].c}"/>`;
    if (infra) g += `<path d="${emSector(452, 492, a - 4.8, a + 4.8)}" fill="#4a5a75"/>`;
    // Texte dans le sens du rayon, jamais à l'envers
    const flip = a % 360 > 90 && a % 360 < 270, rot = flip ? a + 180 : a, [tx, ty] = emPt(375, a);
    if (street || infra) {
      const name = cell[2];
      g += `<g transform="translate(${tx} ${ty}) rotate(${rot})"><text class="emname" text-anchor="middle" y="-4" font-size="${name.length > 15 ? 14 : 16}">${esc(emShort(name, 19))}</text>
        <text class="emprice" text-anchor="middle" y="16" font-size="13">${own >= 0 ? 'loyer ' + cell[3] : c.p + ' écus'}</text></g>`;
      if (infra) { const [ix, iy] = emPt(472, a); g += `<text x="${ix}" y="${iy + 8}" text-anchor="middle" font-size="22">${EM.ICON[c.k]}</text>`; }
      if (street && cell[1]) { const [bx, by] = emPt(472, a); g += `<text class="embuild" x="${bx}" y="${by + 7}" text-anchor="middle" font-size="${cell[1] === 4 ? 26 : 18}" transform="rotate(${a - 90} ${bx} ${by})">${cell[1] === 4 ? '♛' : '■'.repeat(cell[1])}</text>`; }
      if (own >= 0) { const [ox, oy] = emPt(318, a); g += `<circle cx="${ox}" cy="${oy}" r="10" fill="${EM.COL[own]}" stroke="#fff" stroke-width="3"/>`; }
    } else {
      const [ix, iy] = emPt(440, a);
      g += `<text x="${ix}" y="${iy + 13}" text-anchor="middle" font-size="36">${EM.ICON[c.t]}</text>`;
      g += `<g transform="translate(${emPt(352, a).join(' ')}) rotate(${rot})"><text class="emname sp" text-anchor="middle" y="5" font-size="${c.n.length > 15 ? 12 : 16}">${esc(c.n)}</text></g>`;
    }
    g += '</g>';
  });
  // Pions
  const by = {};
  v.ps.forEach((p, i) => { if (!p.out) (by[p.pos] = by[p.pos] || []).push(i); });
  let pawns = '';
  v.ps.forEach((p, i) => {
    if (p.out) return;
    const list = by[p.pos], [x, y] = emPawnXY(p.pos, list.indexOf(i), list.length);
    pawns += `<g class="empawn ${v.turn === i && v.ph !== 'over' ? 'on' : ''}" data-p="${i}" transform="translate(${x} ${y})"><circle r="19" fill="${EM.COL[i]}" stroke="#fff" stroke-width="4"/><text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#fff">${esc((v.pl[i].n || '?').replace(/^Robot /, '').slice(0, 1).toUpperCase())}</text>${p.j ? '<text y="-20" text-anchor="middle" font-size="18">⛓️</text>' : ''}</g>`;
  });
  const center = `<circle r="292" fill="url(#emmarble)" stroke="#c9a227" stroke-width="6"/><circle r="270" fill="none" stroke="#c9a22766" stroke-width="2" stroke-dasharray="3 9"/>
    <path d="M-60 -205 l20 -40 l20 25 l20 -45 l20 45 l20 -25 l20 40 z" fill="#e0b52e" stroke="#8a6a12" stroke-width="4" stroke-linejoin="round"/>
    <text y="-140" text-anchor="middle" class="emtitle">EMPORIO</text>
    <text y="-108" text-anchor="middle" class="emtag">Devenez l’empereur de la ville</text>
    <g transform="translate(0 -60)"><rect x="-120" y="-24" width="240" height="44" rx="22" fill="#3b1d4a"/><text y="6" text-anchor="middle" class="empot">💰 Trésor : ${v.pot} écus</text></g>
    ${emDie(v.dice[0], -42)}${emDie(v.dice[1], 42)}`;
  return `<svg class="emboard" viewBox="-500 -500 1000 1000" role="img" aria-label="Plateau d’Emporio">
    <defs><radialGradient id="emmarble" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#fffdf6"/><stop offset=".7" stop-color="#f1e6cf"/><stop offset="1" stop-color="#dccaa3"/></radialGradient></defs>
    <circle r="498" fill="#2b1238"/>${g}${center}${pawns}</svg>`;
}
// Fiche d'une case : propriétaire, loyers, actions
function emCard(v, i) {
  const c = EM.B[i], cell = v.cells[i];
  if (!c) return '';
  const desc = {
    start: `Chaque passage rapporte ${EM.K.SALARY} écus.`,
    destin: 'Pioche un Destin : bonus, pénalité, voyage, rencontre ou contrat…',
    tax: c.k === 'fixed' ? `Payer ${c.a} écus au Trésor collectif.` : 'Payer 10 % de sa fortune (entre 50 et 300 écus) au Trésor collectif.',
    jail: `Pour sortir : payer ${EM.K.BAIL} écus, montrer un laissez-passer ou faire un double (3 essais, puis caution obligatoire). Sinon, simple visite.`,
    guet: 'Le Guet t’envoie directement aux Oubliettes du H, sans passer par la Porte de la Cité.',
    pot: `Toutes les taxes et amendes s’y accumulent. Qui s’arrête ici rafle tout : ${v.pot} écus en ce moment !`,
  }[c.t];
  if (!cell) return `<div class="emfiche"><h4>${EM.ICON[c.t]} ${esc(c.n)}</h4><p>${desc}</p></div>`;
  const [o, l, n, r] = cell, mine = o === me && me >= 0, myTurn = v.turn === me && ['roll', 'manage'].includes(v.ph);
  let h = `<div class="emfiche" style="--qc:${c.t === 'street' ? EM.Q[c.q].c : '#4a5a75'}"><h4>${c.t === 'infra' ? EM.ICON[c.k] + ' ' : ''}${esc(n)}</h4>`;
  h += `<p class="emq">${c.t === 'street' ? EM.Q[c.q].n : 'Infrastructure · ' + EM.KIND[c.k]}${n !== c.n ? ` · <i>nom d’origine : ${esc(c.n)}</i>` : ''}</p>`;
  h += `<p>${o >= 0 ? `Propriétaire : <b style="color:${EM.COL[o]}">${esc(v.pl[o].n)}</b> · loyer actuel <b>${r} écus</b>` : `À vendre : <b>${c.p} écus</b>`}</p>`;
  if (c.t === 'street') {
    const base = Math.round(c.p / 10), X = EM.K.LEVEL_X, lv = ['Terrain nu', '1 villa', '2 villas', '3 villas', 'Palais'];
    h += `<table class="emrent">${lv.map((t, k) => `<tr class="${o >= 0 && l === k ? 'on' : ''}"><td>${t}</td><td>${base * X[k]}${k ? ` <small>(${Math.round(base * X[k] * 1.5)})</small>` : ` <small>(${base * 2})</small>`}</td></tr>`).join('')}</table>
      <p class="emsmall">Entre parenthèses : avec tout le quartier. Construction : ${EM.Q[c.q].b} écus. Le palais exige tout le quartier.</p>`;
  } else {
    h += `<p class="emsmall">Loyer selon le nombre d’infrastructures possédées : ${EM.K.NET_RENT.slice(1).join(' / ')}. Les deux gares : +50 %. Port + aéroport : +50 %. La Tour des Ondes ajoute +25 % aux autres. S’arrêter sur sa propre infrastructure permet de voyager vers une autre (et l’aéroport vers la Porte de la Cité).</p>`;
  }
  if (mine) {
    const btns = [];
    if (v.canB && v.canB[i]) btns.push(`<button class="go" data-em="build" data-i="${i}">${v.ps[me].fr ? 'Construire (gratuit)' : `Construire ${l === 3 ? 'le palais' : 'une villa'} · ${EM.Q[c.q].b}`}</button>`);
    if (myTurn) btns.push(`<button class="go alt" data-em="sell" data-i="${i}">${l ? `Vendre ${l === 4 ? 'le palais' : 'une villa'} (+${EM.Q[c.q].b / 2})` : `Revendre (+${c.p / 2})`}</button>`);
    if (btns.length) h += `<div class="embtns">${btns.join('')}</div>`;
    if (c.t === 'street' && !(v.naming && v.naming.i === i)) h += `<form class="emren" data-i="${i}"><input id="emren-in" maxlength="28" placeholder="Nouveau nom" aria-label="Nouveau nom de la rue" value="${EM.ren_i === i ? esc(EM.ren) : ''}"><button class="go alt">Renommer · ${EM.K.RENAME}</button></form>`;
  }
  return h + '</div>';
}
function emAction(v) {
  const p = v.pl[v.turn], who = esc(p ? p.n : ''), mine = v.turn === me && me >= 0, ps = v.ps[v.turn];
  if (v.ph === 'over') {
    return `<div class="emact over"><p class="emcrown">♛</p><h3>${esc(v.pl[v.winner].n)} devient l’Empereur de la ville !</h3>
      <ol class="emrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><i style="background:${EM.COL[i]}"></i><span>${esc(v.pl[i].n)}</span><em>${v.fort[i] < 0 ? 'ruiné' : emMoney(v.fort[i])}</em></li>`).join('')}</ol></div>`;
  }
  if (v.ph === 'name') {
    const nm = v.naming, c = v.cells[nm.i];
    if (nm.p !== me) return `<div class="emact"><p class="emwait">✍️ <b>${esc(v.pl[nm.p].n)}</b> choisit le nom de sa nouvelle rue…</p></div>`;
    return `<div class="emact naming"><h3>✍️ Baptise ta rue !</h3><p>Tu viens d’acheter « ${esc(c[2])} ». Donne-lui le nom que tu veux : tout le monde le verra. Tu as 1 min 30 au maximum, tu peux valider tout de suite.</p>
      <form id="emnameform"><input id="emname" maxlength="28" placeholder="Ex. : Rue des Copains" autocomplete="off" aria-label="Nom de ta rue" value="${esc(EM.draft)}"><p class="emerr" id="emerr"></p>
      <div class="embtns"><button class="go">Valider ce nom</button><button type="button" class="go alt" data-em="keep">Garder « ${esc(emShort(c[2], 22))} »</button></div></form></div>`;
  }
  if (!mine) {
    const what = { roll: ps.j ? 'est aux Oubliettes du H et tente sa chance…' : 'va lancer les dés…', buy: `réfléchit à l’achat de « ${esc(v.offer != null ? v.cells[v.offer][2] : '')} »…`, travel: 'choisit s’il emprunte son réseau…', manage: 'termine son tour…' }[v.ph] || 'joue…';
    return `<div class="emact"><p class="emwait"><i style="background:${EM.COL[v.turn]}"></i><b>${who}</b> ${what}</p>${me < 0 ? '<p class="emsmall">Tu regardes la partie.</p>' : ''}</div>`;
  }
  if (v.ph === 'roll') {
    if (ps.j) return `<div class="emact"><h3>⛓️ Tu es aux Oubliettes du H</h3><p>Essai ${ps.j} sur 3. Fais un double pour sortir gratuitement, ou paie la caution.</p>
      <div class="embtns"><button class="go big" data-em="roll">Tenter un double</button><button class="go alt" data-em="bail" ${ps.c < EM.K.BAIL ? 'disabled' : ''}>Payer ${EM.K.BAIL} écus</button>${ps.k ? `<button class="go alt" data-em="card">Laissez-passer (${ps.k})</button>` : ''}</div></div>`;
    return `<div class="emact"><h3>🎲 À toi de jouer</h3><div class="embtns"><button class="go big" data-em="roll">Lancer les dés</button></div><p class="emsmall">Tu peux aussi construire avant de lancer : touche une de tes rues.</p></div>`;
  }
  if (v.ph === 'buy') {
    const c = EM.B[v.offer], cell = v.cells[v.offer];
    return `<div class="emact"><h3>${c.t === 'street' ? '🏠' : EM.ICON[c.k]} « ${esc(cell[2])} » est à vendre</h3><p>Prix : <b>${c.p} écus</b> · tu as ${emMoney(ps.c)}.${c.t === 'street' ? ' Si tu l’achètes, tu pourras la rebaptiser !' : ''}</p>
      <div class="embtns"><button class="go big" data-em="buy">Acheter</button><button class="go alt" data-em="pass">Ne pas acheter</button></div></div>`;
  }
  if (v.ph === 'travel') {
    return `<div class="emact"><h3>🚆 Ton réseau t’attend</h3><p>Tu es sur ta propre infrastructure : tu peux voyager gratuitement (en passant la Porte de la Cité, tu touches ${EM.K.SALARY} écus).</p>
      <div class="embtns">${(v.travel || []).map(i => `<button class="go" data-em="travel" data-i="${i}">${i === 0 ? '🏛️ ' + esc(EM.B[0].n) : EM.ICON[EM.B[i].k] + ' ' + esc(v.cells[i][2])}</button>`).join('')}<button class="go alt" data-em="stay">Rester ici</button></div></div>`;
  }
  if (v.ph === 'manage') {
    return `<div class="emact"><div class="embtns"><button class="go big" data-em="end">${v.again ? '🎲 Relancer (double)' : 'Terminer mon tour'}</button></div><p class="emsmall">Touche une de tes rues pour construire, vendre ou la renommer.</p></div>`;
  }
  return '<div class="emact"></div>';
}
function emPlayers(v) {
  return `<ul class="emplayers">${v.pl.map((q, i) => {
    const p = v.ps[i];
    return `<li class="${v.turn === i && v.ph !== 'over' ? 'on' : ''} ${i === me ? 'mine' : ''} ${p.out ? 'out' : ''}"><i style="background:${EM.COL[i]}"></i><span>${esc(q.n)}${p.j ? ' ⛓️' : ''}${p.k ? ' 🎫' : ''}${p.fr ? ' 🏗️' : ''}</span><b>${p.out ? 'ruiné' : emMoney(p.c)}</b><small>${p.out ? '' : 'fortune ' + v.fort[i]}</small></li>`;
  }).join('')}</ul>`;
}
function emMine(v) {
  if (me < 0) return '';
  const list = v.cells.map((c, i) => c && c[0] === me ? i : -1).filter(i => i >= 0);
  if (!list.length) return '<p class="emsmall">Tu n’as encore aucune propriété.</p>';
  return `<div class="emmine">${list.map(i => { const c = EM.B[i]; return `<button class="emchip ${EM.sel === i ? 'sel' : ''}" data-em="sel" data-i="${i}" style="--qc:${c.t === 'street' ? EM.Q[c.q].c : '#4a5a75'}">${c.t === 'infra' ? EM.ICON[c.k] + ' ' : ''}${esc(emShort(v.cells[i][2], 22))}${v.cells[i][1] ? ' ' + (v.cells[i][1] === 4 ? '♛' : '■'.repeat(v.cells[i][1])) : ''}</button>`; }).join('')}</div>`;
}
function emLimit(v) {
  if (v.lim.k === 'r') return `Tour ${Math.min(v.round, v.lim.n)} / ${v.lim.n}`;
  if (v.lim.k === 'm') { const m = Math.ceil(v.lim.ms / 60000); return v.lim.ms > 0 ? `Encore ${m} min` : 'Dernier tour de table'; }
  return `Tour ${v.round}`;
}
PARTY_UI.emporio = {
  solo: true, soloLabel: 'Jouer contre des robots',
  cfgHTML: () => `<div class="grid2"><div class="row"><label for="l-embots">Robots</label><select id="l-embots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option><option value="4">4 robots</option><option value="5">5 robots</option></select></div>
    <div class="row"><label for="l-emlim">Durée de la partie</label><select id="l-emlim"><option value="m30">30 minutes</option><option value="m45">45 minutes</option><option value="m60">1 heure</option><option value="r15">15 tours</option><option value="r25">25 tours</option><option value="r40">40 tours</option><option value="none">Jusqu’à la ruine (80 tours max)</option></select></div>
    <div class="row"><label for="l-emt">Temps pour jouer</label><select id="l-emt"><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option><option value="60">1 min</option></select></div></div>`,
  fillCfg: c => { $('#l-embots').value = c.bots || 'auto'; $('#l-emlim').value = c.limit || 'm45'; $('#l-emt').value = c.time || 30; },
  readCfg: () => ({ bots: $('#l-embots').value, limit: $('#l-emlim').value, time: +$('#l-emt').value }),
  cfgText: c => `Durée : ${{ m30: '30 min', m45: '45 min', m60: '1 h', r15: '15 tours', r25: '25 tours', r40: '40 tours', none: 'sans limite' }[c.limit] || '45 min'}, robots : ${c.bots === 'auto' ? 'automatique (3 si tu es seul)' : c.bots}.`,
  rules: `<p><b>Devenez l’empereur de la ville !</b> Chacun commence avec 1 500 écus. À la fin du temps (ou quand tous les autres sont ruinés), la plus grande <b>fortune</b> gagne : écus + valeur des propriétés + constructions.</p>
    <ul><li>Lance les deux dés et avance autour de la ville. Passer la <b>Porte de la Cité</b> rapporte 200 écus. Un double fait rejouer ; trois doubles de suite mènent aux Oubliettes.</li>
    <li><b>22 rues</b> en 6 quartiers. Quand tu achètes une rue, tu la <b>baptises</b> : tu as 1 min 30 au maximum (tu peux valider tout de suite). Le nom doit être unique dans la partie ; sinon un nom par défaut est gardé. Plus tard, tu peux la renommer pour 50 écus.</li>
    <li>Les autres paient un <b>loyer</b> en s’arrêtant chez toi. Construis jusqu’à 3 <b>villas</b> sur tes rues ; le <b>palais</b> demande tout le quartier. Tout le quartier double le loyer d’une rue nue (+50 % avec constructions).</li>
    <li><b>Infrastructures</b> (2 gares, port, aéroport, Tour des Ondes) : plus tu en as, plus le loyer monte. Bonus de réseau : les deux gares, ou le port avec l’aéroport, rapportent +50 % ; la Tour des Ondes ajoute +25 % aux autres. S’arrêter sur la sienne permet de voyager vers une autre.</li>
    <li><b>Destins</b> : bonus, pénalités, voyages, rencontres et contrats.</li>
    <li><b>Les Oubliettes du H</b> : pour sortir, paie 50 écus, montre un laissez-passer ou fais un double (3 essais).</li>
    <li><b>Trésor collectif</b> : taxes, amendes et frais de renommage s’y accumulent. Qui s’arrête sur sa case rafle tout !</li>
    <li>Si tu ne peux pas payer, tes constructions puis tes rues sont revendues à moitié prix. Sans rien à vendre, c’est la ruine.</li></ul>`,
  title: v => {
    if (v.ph === 'over') return ['Fin de la partie', `${v.pl[v.winner].n} devient l’Empereur de la ville !`];
    const who = v.turn === me ? 'À toi' : `Au tour de ${v.pl[v.turn].n}`;
    return ['Emporio · ' + emLimit(v), v.ph === 'name' ? `${v.naming.p === me ? 'Tu baptises' : v.pl[v.naming.p].n + ' baptise'} une rue…` : who];
  },
  main: v => {
    if (EM.sel < 0 || !EM.B[EM.sel]) EM.sel = v.ps[me >= 0 ? me : v.turn].pos;
    if (v.ph === 'buy' && EM.lastOffer !== v.offer) { EM.lastOffer = v.offer; EM.sel = v.offer; }
    if (v.ph !== 'buy') EM.lastOffer = null;
    const card = v.card && v.ph !== 'over' ? `<div class="emdestin k-${v.card.k}" data-id="${v.card.id}"><b>🔮 Destin</b><p>${esc(v.card.t)}</p></div>` : '';
    const fl = v.flash && v.flash.id !== EM.flashSeen ? `<div class="emflash k-${v.flash.k}">${esc(v.flash.t)}</div>` : '';
    return `<div class="emwrap"><div class="emact-a">${emAction(v)}</div>
      <div class="emboardbox">${emBoard(v)}${card}${fl}</div>
      <div class="eminfo"><div class="empanel"><h3>Joueurs</h3>${emPlayers(v)}</div>
      <div class="empanel"><h3>Case choisie</h3>${emCard(v, EM.sel)}</div>
      <div class="empanel"><h3>Mes propriétés</h3>${emMine(v)}</div></div></div>`;
  },
  after: v => {
    // Animation du pion qui avance case par case
    const m = v.moved;
    if (m && m.id !== EM.anim) {
      const first = EM.anim === 0; EM.anim = m.id;
      const el = document.querySelector(`.empawn[data-p="${m.p}"]`);
      if (el && !first && !reduce && !m.jump && m.n !== 0) {
        const steps = [], dir = m.n > 0 ? 1 : -1;
        for (let k = 1; k <= Math.abs(m.n); k++) steps.push(((m.from + dir * k) % 36 + 36) % 36);
        const end = el.getAttribute('transform');
        let k = 0;
        const go = () => {
          const live = document.querySelector(`.empawn[data-p="${m.p}"]`);
          if (!live || EM.anim !== m.id) return;
          if (k >= steps.length - 1) { live.setAttribute('transform', live === el ? end : live.getAttribute('transform')); return; }
          const [x, y] = emPawnXY(steps[k], 0, 1); live.setAttribute('transform', `translate(${x} ${y})`); k++;
          sfx('tick'); setTimeout(go, 130);
        };
        const [x0, y0] = emPawnXY(m.from, 0, 1); el.setAttribute('transform', `translate(${x0} ${y0})`);
        setTimeout(go, 60);
      }
    }
    if (v.flash && v.flash.id !== EM.flashSeen) {
      const f = v.flash; EM.flashSeen = f.id;
      if (f.k === 'gold' || f.k === 'name') sfx('ok'); else if (f.k === 'bad') sfx('bad');
      clearTimeout(EM.flashT); EM.flashT = setTimeout(() => { const e = document.querySelector('.emflash'); if (e) e.remove(); }, 2600);
    }
    if (v.card && v.card.id !== EM.cardSeen) { EM.cardSeen = v.card.id; sfx('turn'); }
    if (v.ph === 'name' && v.naming && v.naming.p === me && EM.namingFor !== v.naming.i) {
      EM.namingFor = v.naming.i; EM.draft = '';
      setTimeout(() => { const i = document.getElementById('emname'); if (i) i.focus(); }, 50);
    }
    if (v.ph !== 'name') EM.namingFor = -1;
  },
  click: t => {
    if (t.dataset.pp === 'em' && t.dataset.ci != null) { EM.sel = +t.dataset.ci; return renderParty(); }
    const a = t.dataset.em;
    if (!a) return;
    if (a === 'sel') { EM.sel = +t.dataset.i; return renderParty(); }
    if (['build', 'sell', 'travel'].includes(a)) return send({ a, i: +t.dataset.i });
    if (a === 'keep') { EM.draft = ''; return send({ a: 'keep' }); }
    t.disabled = true;
    send({ a });
  },
  submit: f => {
    const taken = (n, except) => V.cells.some((c, i) => c && i !== except && emNorm(c[2]) === emNorm(n));
    if (f.id === 'emnameform') {
      const n = $('#emname').value.trim().replace(/\s+/g, ' ');
      const err = n.length < 2 ? 'Au moins 2 caractères.' : taken(n, V.naming && V.naming.i) ? 'Ce nom est déjà pris dans la partie.' : '';
      if (err) { $('#emerr').textContent = err; return; }
      EM.draft = ''; return send({ a: 'name', n });
    }
    if (f.classList.contains('emren')) {
      const i = +f.dataset.i, n = $('#emren-in').value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) return;
      if (taken(n, i)) { $('#psub').textContent = 'Ce nom est déjà pris dans la partie.'; return; }
      EM.ren = ''; EM.ren_i = -1;
      return send({ a: 'rename', i, n });
    }
  },
};
// Garde ce qui est tapé même si l'écran se redessine
document.addEventListener('input', e => {
  if (e.target.id === 'emname') { EM.draft = e.target.value; const er = $('#emerr'); if (er) er.textContent = ''; }
  if (e.target.id === 'emren-in') { EM.ren = e.target.value; EM.ren_i = +e.target.closest('form').dataset.i; }
});
