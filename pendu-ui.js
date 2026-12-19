// ---------- Pendu ----------
Object.assign(VNAME, { pendu: 'Pendu' });
Object.assign(VDESC, { pendu: 'Chacun son tour, propose une lettre ou tente le mot entier. Chaque lettre trouvée rapporte des points, chaque erreur fait avancer le pendu. Seul ou jusqu’à 10 en ligne.' });
const PCATS = { tout: 'Tout', animaux: 'Animaux', pays: 'Pays', metiers: 'Métiers', objets: 'Objets', cuisine: 'Cuisine', sport: 'Sport' };
function penduSVG(err) {
  const parts = [
    '<path d="M20 190 H120" />', '<path d="M50 190 V20" />', '<path d="M50 20 H130" />', '<path d="M130 20 V45" />',
    '<circle cx="130" cy="62" r="17" />', '<path d="M130 79 V130" />', '<path d="M130 92 L108 115 M130 92 L152 115" />', '<path d="M130 130 L112 165 M130 130 L148 165" />',
  ];
  return `<svg class="pendu" viewBox="0 0 180 200" aria-label="Pendu : ${err} erreurs sur 8"><path d="M140 200 Q160 150 180 200 Z M0 200 Q15 160 30 200 Z" fill="#0f2a22"/><g fill="none" stroke="#f3e9c6" stroke-width="6" stroke-linecap="round">${parts.slice(0, err).join('')}</g>${err >= 8 ? '<path d="M122 58 l6 6 m0 -6 l-6 6 M132 58 l6 6 m0 -6 l-6 6" stroke="#ff4d5e" stroke-width="3"/>' : ''}</svg>`;
}
PARTY_UI.pendu = {
  solo: true,
  cfgHTML: () => `<div class="grid2">${roundsField('l-prounds', 'Nombre de mots (manches)', [3, 5, 10], 20)}
    <div class="row"><label for="l-pcat">Thème</label><select id="l-pcat">${Object.entries(PCATS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
    <div class="row"><label for="l-ptime">Temps par tour</label><select id="l-ptime"><option value="15">15 s</option><option value="20">20 s</option><option value="30">30 s</option></select></div></div>`,
  fillCfg: c => { fillRounds('l-prounds', c.rounds || 5, [3, 5, 10]); $('#l-pcat').value = c.cat || 'tout'; $('#l-ptime').value = c.time || 20; },
  readCfg: () => ({ rounds: readRounds('l-prounds', 20, 5), cat: $('#l-pcat').value, time: +$('#l-ptime').value }),
  cfgText: c => `${c.rounds} mots, thème : ${PCATS[c.cat] || 'Tout'}.`,
  rules: `<p>Un mot est caché. Chacun son tour, propose une lettre ou tente le mot entier.</p>
    <ul><li>Consonne présente : <b>+10 points par lettre</b> dans le mot, voyelle : <b>+5 par lettre</b>, et tu rejoues.</li><li>Lettre absente : <b>−5 points</b>, le pendu avance et c’est au suivant.</li>
    <li>Temps écoulé sans jouer : <b>−5</b> et c’est au suivant.</li>
    <li>Tu complètes le mot avec une lettre : <b>+20</b> de bonus.</li><li>Tu donnes le mot entier : <b>+20, plus 10 par lettre encore cachée</b>. Faux : <b>−15</b> et le pendu avance.</li>
    <li>8 erreurs et le pendu est complet : personne ne gagne de bonus pour ce mot.</li><li>Les points peuvent descendre sous zéro et bougent en direct pour tout le monde.</li></ul>`,
  title: v => {
    if (v.ph === 'over') { const w = v.rank[0]; return ['Fin de la partie !', v.pl.length > 1 ? `${v.pl[w].n} gagne avec ${v.pts[w]} points` : `Ton score : ${v.pts[0]} points`]; }
    if (v.ph === 'show') return [`Mot ${v.round} / ${v.rounds}`, v.solved != null ? `${v.pl[v.solved].n} a trouvé !` : 'Pendu !'];
    return [`Mot ${v.round} / ${v.rounds} · ${v.cat}`, v.turn === me ? 'À toi : choisis une lettre.' : `Au tour de ${v.pl[v.turn].n}…`];
  },
  main: v => {
    if (v.ph === 'over') return `<ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.pts[i]} pts</em></li>`).join('')}</ol>`;
    const my = v.turn === me && v.ph === 'play';
    const word = v.mask.split('').map(c => c === '_' ? '<span class="pl blank"></span>' : /[A-Z]/.test(c) ? `<span class="pl ${v.found.includes(c) ? '' : 'miss'}">${c}</span>` : `<span class="pl sep">${esc(c)}</span>`).join('');
    const kb = 'AZERTYUIOPQSDFGHJKLMWXCVBN'.split('').map(L => {
      const t = v.tried.includes(L), ok = t && v.found.includes(L);
      return `<button class="key ${t ? (ok ? 'ok' : 'ko') : ''}" data-pk="${L}" ${!my || t ? 'disabled' : ''}>${L}</button>`;
    }).join('');
    const L0 = v.last, fresh = L0 && L0.id !== pState.pdLast;
    if (L0) pState.pdLast = L0.id;
    const players = v.pl.map((q, i) => `<span class="pchip ${v.turn === i ? 'on' : ''} ${i === me ? 'mine' : ''}">${esc(q.n)} <b class="${fresh && L0.p === i ? 'pdup' : ''}">${v.pts[i]}</b>${fresh && L0.p === i ? `<i class="pdelta ${L0.d < 0 ? 'neg' : ''}">${L0.d > 0 ? '+' : ''}${L0.d}</i>` : ''}</span>`).join('');
    return `<div class="pchips">${players}</div><div class="pbox">${penduSVG(v.err)}<div><div class="pword">${word}</div><p class="mhint">${v.err} / ${v.maxErr} erreurs</p>${v.tried.length ? (() => { const L = v.tried[v.tried.length - 1], ok = v.found.includes(L); return `<p class="plast">Dernière lettre : <b class="${ok ? 'ok' : 'ko'}">${L}</b> ${ok ? '✓ dans le mot' : '✗ pas dans le mot'}</p>`; })() : ''}</div></div>
      <div class="kb">${kb}</div>${my ? `<form id="pwordform" class="inrow"><input id="pwordin" maxlength="30" autocomplete="off" placeholder="Je tente le mot entier…" aria-label="Le mot entier"><button class="go">Tenter</button></form>` : ''}`;
  },
  click: t => { if (t.dataset.pk && !t.disabled) { t.disabled = true; send({ a: 'letter', l: t.dataset.pk }); } },
  submit: f => { if (f.id === 'pwordform') { const w = clean($('#pwordin').value.trim(), 30); if (w) send({ a: 'word', w }); } },
};
// Clavier physique : taper une lettre quand c'est son tour
document.addEventListener('keydown', e => {
  if (!V || V.game !== 'pendu' || V.ph !== 'play' || V.turn !== me || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const L = e.key.toUpperCase();
  if (/^[A-Z]$/.test(L) && !V.tried.includes(L)) send({ a: 'letter', l: L });
});
