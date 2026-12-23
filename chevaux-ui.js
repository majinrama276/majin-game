// ---------- Cavalcade (course de chevaux sur plateau) ----------
Object.assign(VNAME, { chevaux: 'Cavalcade' });
Object.assign(VDESC, { chevaux: 'La course des écuries : lance le dé, sors tes chevaux avec un 6, renvoie ceux des autres à l’écurie et rentre tous les tiens au couloir d’arrivée. 2 à 4 joueurs, robots possibles.' });
const CV = (() => {
  const T = [[0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[10,5],
    [10,6],[9,6],[8,6],[7,6],[6,6],[6,7],[6,8],[6,9],[6,10],[5,10],[4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5]];
  const HOME = [[[1,5],[2,5],[3,5],[4,5]], [[5,1],[5,2],[5,3],[5,4]], [[9,5],[8,5],[7,5],[6,5]], [[5,9],[5,8],[5,7],[5,6]]];
  const STABLE = [[[0.5,0.5],[1.5,0.5],[0.5,1.5],[1.5,1.5]], [[8.5,0.5],[9.5,0.5],[8.5,1.5],[9.5,1.5]], [[8.5,8.5],[9.5,8.5],[8.5,9.5],[9.5,9.5]], [[0.5,8.5],[1.5,8.5],[0.5,9.5],[1.5,9.5]]];
  const NAMES = ['Rouge', 'Bleu', 'Jaune', 'Vert'], HEX = ['#d63a3a', '#2f6fd1', '#e8b520', '#2f9a4c'], DARK = ['#8c1f1f', '#1b4590', '#9c7510', '#1b6431'];
  // Position d'un cheval sur la grille : écurie, tour du plateau ou couloir d'arrivée
  const at = (c, k, pos) => pos < 0 ? STABLE[c][k].map(x => x + 0.5) : pos < 40 ? T[(c * 10 + pos) % 40] : HOME[c][pos - 40];
  return { T, HOME, STABLE, NAMES, HEX, DARK, at };
})();
let cvLastRoll = 0, cvLastMove = -1;
const cvXY = (c, k, pos) => { const [x, y] = pos < 0 ? CV.STABLE[c][k].map(z => z + 0.5) : CV.at(c, k, pos), o = pos < 0 ? 0.5 : 0; return [(x - o) * 40 + 20, (y - o) * 40 + 20]; };
// Le cheval galope case par case jusqu'à sa nouvelle place
function cvAnimMove(v) {
  const L = v.last, c = v.col[L.p], g = document.querySelector(`.cvh[data-hp="${L.p}-${L.k}"]`);
  if (!g || !g.animate) return;
  const path = L.from < 0 ? [cvXY(c, L.k, -1), cvXY(c, L.k, 0)] : [];
  if (L.from >= 0) for (let s = L.from; s <= L.to; s++) path.push(cvXY(c, L.k, s));
  const per = Math.max(110, Math.min(220, 1300 / path.length));
  const frames = [];
  path.forEach(([x, y], i) => {
    frames.push({ transform: `translate(${x}px,${y}px) scale(1)`, offset: i / (path.length - 1 || 1) });
    if (i < path.length - 1) { const [x2, y2] = path[i + 1]; frames.push({ transform: `translate(${(x + x2) / 2}px,${(y + y2) / 2 - 12}px) scale(1.18)`, offset: (i + 0.5) / (path.length - 1) }); }
  });
  g.animate(frames, { duration: per * (path.length - 1 || 1), easing: 'linear' });
  if (L.cap) {
    const [o, k] = L.cap, gv = document.querySelector(`.cvh[data-hp="${o}-${k}"]`);
    if (gv && gv.animate) {
      const [x0, y0] = cvXY(v.col[L.p], L.k, L.to), [x1, y1] = cvXY(v.col[o], k, -1), d = per * (path.length - 1);
      gv.animate([{ transform: `translate(${x0}px,${y0}px)`, opacity: 1 }, { transform: `translate(${x0}px,${y0}px)`, opacity: 1, offset: 0.55 }, { transform: `translate(${(x0 + x1) / 2}px,${(y0 + y1) / 2 - 60}px) rotate(360deg) scale(1.4)`, offset: 0.8 }, { transform: `translate(${x1}px,${y1}px) rotate(720deg)`, opacity: 1 }], { duration: d + 900, easing: 'ease-in-out' });
      setTimeout(() => cvPop(x0, y0, '💥'), d);
    }
  }
}
function cvPop(x, y, emo) {
  const svg = document.querySelector('.cvboard'); if (!svg) return;
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', x); t.setAttribute('y', y + 8); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '30'); t.setAttribute('class', 'cvpop'); t.textContent = emo;
  svg.appendChild(t); setTimeout(() => t.remove(), 900);
}
const SHOE = 'M-6 -7 C-9 -1 -8 6 -3 8 L-1 5 C-4 4 -5 -1 -3 -5 Z M6 -7 C9 -1 8 6 3 8 L1 5 C4 4 5 -1 3 -5 Z';
function cvDie(n) {
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n] || [];
  return `<svg viewBox="-30 -30 60 60" class="cvdie-s" aria-label="Dé : ${n || 'pas encore lancé'}"><rect x="-26" y="-26" width="52" height="52" rx="11" fill="#fffaf0" stroke="#5a3a1e" stroke-width="3"/>${P.map(([x, y]) => `<circle cx="${x * 13}" cy="${y * 13}" r="5.2" fill="#3a2412"/>`).join('')}${n ? '' : '<text y="7" text-anchor="middle" font-size="20" font-weight="900" fill="#5a3a1e">?</text>'}</svg>`;
}
function cvCapture(v, m) {
  if (m.to >= 40) return false;
  const r = (v.col[me] * 10 + m.to) % 40;
  return v.h.some((hs, o) => o !== me && hs.some(q => q >= 0 && q < 40 && (v.col[o] * 10 + q) % 40 === r));
}
function cvBoard(v) {
  const S = 40, cell = (x, y) => [x * S + S / 2, y * S + S / 2];
  let g = '';
  // Écuries (coins)
  [[0, 0], [8, 0], [8, 8], [0, 8]].forEach(([x, y], c) => {
    const used = v.col.indexOf(c) >= 0;
    g += `<rect x="${x * S + 4}" y="${y * S + 4}" width="${3 * S - 8}" height="${3 * S - 8}" rx="18" fill="${used ? CV.HEX[c] : '#cdbb94'}" opacity="${used ? 0.9 : 0.35}"/>`;
    g += `<rect x="${x * S + 12}" y="${y * S + 12}" width="${3 * S - 24}" height="${3 * S - 24}" rx="12" fill="#f8efd8" opacity=".55"/>`;
  });
  // Cases du tour
  CV.T.forEach(([x, y], i) => {
    const [cx, cy] = cell(x, y), st = i % 10 === 0 ? i / 10 : -1;
    g += `<circle cx="${cx}" cy="${cy}" r="16" fill="${st >= 0 ? CV.HEX[st] : '#fffaf0'}" stroke="#6b4a2a" stroke-width="2.2"/>`;
    if (st >= 0) g += `<path d="M${cx - 6} ${cy} l12 0 m-5 -5 l5 5 l-5 5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" transform="rotate(${[0, 90, 180, 270][st]} ${cx} ${cy})"/>`;
  });
  // Couloirs d'arrivée et centre
  CV.HOME.forEach((cells, c) => cells.forEach(([x, y]) => { const [cx, cy] = cell(x, y); g += `<circle cx="${cx}" cy="${cy}" r="16" fill="${CV.HEX[c]}" opacity=".45" stroke="${CV.DARK[c]}" stroke-width="2.2"/>`; }));
  const [mx, my] = cell(5, 5);
  g += `<circle cx="${mx}" cy="${my}" r="17" fill="#6b4a2a"/><path d="${SHOE}" transform="translate(${mx} ${my}) scale(1.5)" fill="#f2c14e"/>`;
  // Dernier coup
  if (v.last && v.last.to >= 0) { const [x, y] = CV.at(v.col[v.last.p], v.last.k, v.last.to); const [cx, cy] = cell(x, y); g += `<circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 4" class="cvlast"/>`; }
  // Cases d'arrivée possibles
  const mine = v.turn === me ? v.moves : [];
  mine.forEach(m => { const [x, y] = CV.at(v.col[me], m.k, m.to); const [cx, cy] = cell(x, y); g += `<circle cx="${cx}" cy="${cy}" r="13" fill="${CV.HEX[v.col[me]]}" opacity=".55" class="cvtarget" data-pp="cv" data-hk="${m.k}" role="button" aria-label="Aller ici"/>`; });
  // Chevaux
  v.h.forEach((hs, p) => hs.forEach((pos, k) => {
    const c = v.col[p], [x, y] = pos < 0 ? CV.STABLE[c][k].map(z => z + 0.5) : CV.at(c, k, pos), [cx, cy] = cell(x - (pos < 0 ? 0.5 : 0), y - (pos < 0 ? 0.5 : 0));
    const can = mine.some(m => m.k === k) && p === me;
    g += `<g data-hp="${p}-${k}" class="cvh ${can ? 'can' : ''} ${v.turn === p && v.ph !== 'over' ? 'turn' : ''}" ${can ? `data-pp="cv" data-hk="${k}" role="button" tabindex="0" aria-label="Cheval ${k + 1}"` : ''} transform="translate(${cx} ${cy})">
      ${can ? '<circle r="19" fill="none" stroke="#fff" stroke-width="3" class="cvring"/>' : ''}
      <circle r="14" fill="${CV.HEX[c]}" stroke="${CV.DARK[c]}" stroke-width="3"/><circle r="10" fill="none" stroke="#ffffff55" stroke-width="1.5"/><path d="${SHOE}" fill="#fff"/></g>`;
  }));
  return `<svg class="cvboard" viewBox="0 0 440 440" role="img" aria-label="Plateau de Cavalcade"><rect x="0" y="0" width="440" height="440" rx="26" fill="#e9d9ae"/><rect x="5" y="5" width="430" height="430" rx="22" fill="none" stroke="#8a6338" stroke-width="4"/>${g}</svg>`;
}
// Les morceaux de l'écran : joueurs, plateau, panneau du dé, fin du plateau, classement
function cvHTML(v) {
  const chips = v.pl.map((q, i) => `<span class="pchip cvchip ${v.turn === i && v.ph !== 'over' ? 'on' : ''} ${i === me ? 'mine' : ''}"><i style="background:${CV.HEX[v.col[i]]}"></i>${esc(q.n)} <b>${v.h[i].filter(x => x >= 40).length}/${v.h[i].length}</b></span>`).join('');
  if (v.ph === 'over') return [`<div class="pchips">${chips}</div>`, `<div class="cvwrap">${cvBoard(v)}`, '', `</div>`, `<ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${CV.NAMES[v.col[i]]}</em></li>`).join('')}</ol>`];
  const myRoll = v.turn === me && v.ph === 'roll';
  const dieBox = `<div class="cvside"><button class="cvdie ${myRoll ? 'go-roll' : ''}" id="cvroll" ${myRoll ? '' : 'disabled'} aria-label="Lancer le dé">${cvDie(v.ph === 'roll' ? 0 : v.die)}</button>
    ${myRoll ? '<button class="go" id="cvroll2">Lancer le dé</button>' : v.turn === me && v.ph === 'move' ? (v.auto ? `<p class="cvhint">Un seul coup possible : ton cheval part tout seul…</p>` : `<p class="cvhint">Choisis ton coup :</p><div class="cvmoves">${v.moves.map(m => { const from = v.h[me][m.k]; const cap = cvCapture(v, m); return `<button class="go alt" data-hk="${m.k}">${from < 0 ? '🐴 Sortir un cheval' : m.to >= 40 ? `🏁 Cheval ${m.k + 1} : couloir d’arrivée` : `Cheval ${m.k + 1} : +${v.die}`}${cap ? ' · 💥 capture !' : ''}</button>`; }).join('')}</div>`) : `<p class="cvhint">${esc(v.pl[v.turn].n)} joue…</p>`}
    ${v.six && v.ph === 'roll' && v.turn === me ? '<p class="cvsix">🎲 6 : tu rejoues !</p>' : ''}</div>`;
  return [`<div class="pchips">${chips}</div>`, `<div class="cvwrap">${cvBoard(v)}`, dieBox, '</div>', ''];
}
PARTY_UI.chevaux = {
  solo: true, soloLabel: 'Jouer contre des robots',
  cfgHTML: () => `${roundsField('l-sets', 'Nombre de manches', [1, 3, 5, 10], 20)}<div class="grid2"><div class="row"><label for="l-cvbots">Robots</label><select id="l-cvbots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option></select></div>
    <div class="row"><label for="l-cvh">Chevaux par écurie</label><select id="l-cvh"><option value="4">4 (partie complète)</option><option value="2">2 (partie rapide)</option></select></div>
    <div class="row"><label for="l-cvt">Temps par tour</label><select id="l-cvt"><option value="10">10 s</option><option value="20">20 s</option><option value="30">30 s</option></select></div></div>`,
  fillCfg: c => { fillRounds('l-sets', c.sets || 1, [1, 3, 5, 10]); $('#l-cvbots').value = c.bots || 'auto'; $('#l-cvh').value = c.horses || 4; $('#l-cvt').value = c.time || 20; },
  readCfg: () => ({ sets: readRounds('l-sets', 20, 1), bots: $('#l-cvbots').value, horses: +$('#l-cvh').value, time: +$('#l-cvt').value }),
  cfgText: c => `${c.horses} chevaux par écurie, robots : ${c.bots === 'auto' ? 'automatique (3 si tu es seul)' : c.bots}.`,
  rules: `<p>Chaque joueur a une écurie de chevaux de sa couleur. Le premier à rentrer tous ses chevaux dans son couloir d’arrivée gagne.</p>
    <ul><li>Lance le dé à ton tour. Il faut un <b>6</b> pour sortir un cheval de l’écurie sur sa case de départ (la flèche de ta couleur).</li>
    <li>Les chevaux tournent autour du plateau dans le sens de la flèche, puis entrent dans le <b>couloir d’arrivée</b> de leur couleur (4 cases). Il faut le compte exact pour y avancer.</li>
    <li>Si tu termines sur un cheval adverse, il <b>retourne à son écurie</b> ! Deux de tes chevaux ne peuvent pas être sur la même case.</li>
    <li>Un 6 fait <b>rejouer</b> (deux fois de suite au maximum).</li>
    <li>Touche un cheval qui brille pour le déplacer. Les petits ronds montrent où il arrivera.</li></ul>`,
  title: v => {
    if (v.ph === 'over') return ['Fin de la course !', `${v.pl[v.winner].n} (écurie ${CV.NAMES[v.col[v.winner]]}) gagne !`];
    const who = v.turn === me ? 'À toi' : `Au tour de ${v.pl[v.turn].n}`;
    const what = v.ph === 'roll' ? (v.turn === me ? ' : lance le dé.' : '…') : v.ph === 'move' ? (v.turn === me ? (v.auto ? ` : tu as fait ${v.die}, ton cheval part tout seul.` : ` : tu as fait ${v.die}, choisis ton coup.`) : ` (dé : ${v.die})`) : ` : ${v.die}, pas de coup possible.`;
    return ['Cavalcade · écurie ' + CV.NAMES[v.col[v.turn]], who + what];
  },
  // Vue 3D : l'écran reste en place, seuls les joueurs et le panneau du dé sont redessinés
  keepMain: v => !!window.THREE && vue3D('chevaux') && C3.frame(v),
  main: v => cvHTML(v).join(''),
  after: v => {
    if (v.last && v.last.id !== cvLastMove) { const first = cvLastMove < 0; cvLastMove = v.last.id; if (!first && !reduce) { if (C3.on) C3.move(v); else cvAnimMove(v); } }
    if (!v.last) cvLastMove = 0;
    if (v.rollId !== cvLastRoll) { cvLastRoll = v.rollId; const d = document.querySelector('.cvdie'); if (d && v.die) { d.classList.remove('rolled'); void d.offsetWidth; d.classList.add('rolled'); C3.roll(v); } }
  },
  click: t => {
    if (t.id === 'cvroll' || t.id === 'cvroll2') { send({ a: 'roll' }); t.disabled = true; return; }
    if (t.dataset.hk != null) send({ a: 'move', k: +t.dataset.hk });
  },
};
