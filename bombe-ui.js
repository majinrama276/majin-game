// ---------- Patate chaude ----------
Object.assign(VNAME, { bombe: 'Patate chaude' });
Object.assign(VDESC, { bombe: 'Une syllabe tombe : tape vite un mot qui la contient pour passer la patate au suivant. Si elle explose pendant ton tour, tu perds une vie. Le dernier survivant gagne. Seul avec des robots ou jusqu’à 12 en ligne.' });
let bTypeT = 0, bLastBoom = '', bShake = '';
function potatoSVG(heat, boom) {
  const glow = Math.round(40 + heat * 60), red = boom ? '#ff4b1f' : `hsl(${28 - heat * 22} 90% ${55 - heat * 8}%)`;
  if (boom) return `<svg viewBox="-60 -60 120 120" class="bpot boom" aria-label="La patate explose"><g fill="#ffb020">${[...Array(12)].map((_, k) => `<path d="M0 0 L${Math.cos(k * .52) * 56} ${Math.sin(k * .52) * 56} L${Math.cos(k * .52 + .2) * 30} ${Math.sin(k * .52 + .2) * 30} Z" />`).join('')}</g><circle r="22" fill="#ff4b1f"/><circle r="11" fill="#fff3b0"/></svg>`;
  return `<svg viewBox="-60 -60 120 120" class="bpot" style="--h:${heat.toFixed(2)}" aria-label="La patate chaude">
    <defs><radialGradient id="bpg" cx="40%" cy="35%"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".55" stop-color="${red}"/><stop offset="1" stop-color="#7a3410"/></radialGradient></defs>
    <ellipse cx="0" cy="10" rx="${glow / 1.6}" ry="${glow / 2.2}" fill="#ff7a1a" opacity=".25"/>
    <path d="M-34 8 C-38 -18 -12 -30 6 -26 C30 -22 40 -6 36 14 C32 34 6 38 -12 34 C-28 30 -32 22 -34 8 Z" fill="url(#bpg)" stroke="#5a2408" stroke-width="2.5"/>
    <g fill="#5a2408" opacity=".55"><circle cx="-14" cy="-8" r="2.4"/><circle cx="12" cy="4" r="2"/><circle cx="-4" cy="18" r="2.2"/><circle cx="20" cy="-12" r="1.8"/></g>
    <path d="M22 -22 Q30 -40 44 -42" fill="none" stroke="#3b2a1a" stroke-width="3" stroke-linecap="round"/>
    <g class="bspark" transform="translate(44 -42)"><circle r="5" fill="#fff3b0"/><path d="M0 -10V10M-10 0H10M-7 -7L7 7M-7 7L7 -7" stroke="#ffb020" stroke-width="2"/></g></svg>`;
}
function hearts(n, max) { return max > 5 ? `❤️×${n}` : [...Array(max)].map((_, k) => `<i class="${k < n ? '' : 'lost'}">❤</i>`).join(''); }
function bombeBoom() {
  if (settings.sound === false) return;
  try {
    const c = ambCtx(), t = c.currentTime + .02, src = c.createBufferSource(); src.buffer = noiseBuf(c);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(120, t + 1.1);
    const g = c.createGain(); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    src.connect(lp); lp.connect(g); g.connect(c.destination); src.start(t); src.stop(t + 1.4);
    tone(c, c.destination, { f: 90, f2: 35, t, d: .9, vol: .5, att: .005 });
  } catch (e) {}
  if (navigator.vibrate) try { navigator.vibrate([300, 60, 120]); } catch (e) {}
}
PARTY_UI.bombe = {
  solo: true, soloLabel: 'Jouer contre des robots',
  cfgHTML: () => `${roundsField('l-bsets', 'Nombre de manches', [1, 3, 5, 10], 20)}<div class="grid2">
    <div class="row"><label for="l-blives">Vies</label><select id="l-blives"><option value="1">Mort subite (1 vie)</option><option value="3">3 vies</option><option value="5">5 vies</option></select></div>
    <div class="row"><label for="l-blvl">Syllabes</label><select id="l-blvl"><option value="1">Faciles</option><option value="2">Moyennes</option><option value="3">Difficiles</option><option value="mix">Mélange</option></select></div>
    <div class="row"><label for="l-bfuse">Mèche</label><select id="l-bfuse"><option value="court">Courte (6 à 14 s)</option><option value="normal">Normale (10 à 24 s)</option><option value="long">Longue (16 à 34 s)</option></select></div>
    <div class="row"><label for="l-bbbots">Robots</label><select id="l-bbbots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option><option value="4">4 robots</option></select></div></div>`,
  fillCfg: c => { fillRounds('l-bsets', c.sets || 1, [1, 3, 5, 10]); $('#l-blives').value = c.lives || 3; $('#l-blvl').value = c.lvl || '1'; $('#l-bfuse').value = c.fuse || 'normal'; $('#l-bbbots').value = c.bots || 'auto'; },
  readCfg: () => ({ sets: readRounds('l-bsets', 20, 1), lives: +$('#l-blives').value, lvl: $('#l-blvl').value, fuse: $('#l-bfuse').value, bots: $('#l-bbbots').value }),
  cfgText: c => `${c.lives === 1 ? 'Mort subite' : c.lives + ' vies'}, syllabes ${({ 1: 'faciles', 2: 'moyennes', 3: 'difficiles', mix: 'mélangées' })[c.lvl] || 'faciles'}, mèche ${c.fuse || 'normale'}.`,
  rules: `<p>Une syllabe s’affiche sur la patate. Quand c’est ton tour, tape un mot français qui la <b>contient</b> (n’importe où dans le mot) et appuie sur Entrée.</p>
    <ul><li>Mot accepté : la patate passe au joueur suivant, avec une nouvelle syllabe.</li>
    <li>La mèche a une durée <b>secrète</b> : la patate peut exploser à tout moment. Si elle explose pendant ton tour, tu perds une vie.</li>
    <li>Un mot ne peut servir qu’une fois par partie. Les accents ne comptent pas.</li>
    <li>Mort subite (1 vie), 3 vies ou 5 vies : le dernier joueur encore en vie gagne.</li></ul>`,
  title: v => {
    if (v.ph === 'load') return ['Patate chaude', 'On allume le feu… (chargement du dictionnaire)'];
    if (v.ph === 'over') return ['Fin de la partie !', v.winner != null && v.pl[v.winner] ? `${v.pl[v.winner].n} survit à la patate chaude !` : ''];
    if (v.ph === 'boom') return ['BOUM !', `${v.pl[v.boom.p].n} ${v.lives[v.boom.p] > 0 ? 'perd une vie' : 'est éliminé'}.`];
    return [`Syllabe : ${v.syl.toUpperCase()}`, v.turn === me ? 'À toi ! Tape un mot qui contient la syllabe.' : `${v.pl[v.turn].n} a la patate…`];
  },
  keepMain: v => v.ph === 'play' && v.turn === me && !!document.getElementById('bwin') && $('#bwin').dataset.k === v.syl + '|' + v.potato,
  main: v => {
    if (v.ph === 'over' || v.ph === 'load') {
      if (v.ph === 'load') return `<div class="bfire"><div class="bcenter">${potatoSVG(0)}</div></div>`;
      return `<ol class="qrank">${(v.rank || []).map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.lives[i] > 0 ? '❤ ' + v.lives[i] : '💀'} · ${v.words[i]} mot${v.words[i] > 1 ? 's' : ''}</em></li>`).join('')}</ol>`;
    }
    const n = v.pl.length, boom = v.ph === 'boom';
    const holder = boom ? v.boom.p : v.turn;
    const seats = v.pl.map((q, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2, x = 50 + Math.cos(a) * 40, y = 50 + Math.sin(a) * 38;
      const dead = v.lives[i] <= 0, typing = i === v.turn && !boom && v.typing ? `<span class="btyping">${esc(v.typing)}</span>` : '';
      return `<div class="bseat ${i === holder ? 'hold' : ''} ${dead ? 'dead' : ''} ${i === me ? 'mine' : ''}" style="left:${x}%;top:${y}%"><span class="bav">${esc(q.n.replace(/^Robot /, '').slice(0, 2))}</span><b>${esc(q.n)}</b><span class="bhearts">${dead ? '💀' : hearts(v.lives[i], v.max)}</span>${typing}</div>`;
    }).join('');
    const ang = (holder / n) * 360;
    const last = v.last ? `<p class="blast ${v.last.ok ? 'ok' : 'ko'}">${esc(v.pl[v.last.p].n)} : « ${esc(v.last.w)} » ${v.last.ok ? '✔' : '✘ ' + esc(v.last.why)}</p>` : '';
    const ex = boom && v.boom.ex ? `<p class="blast">Il y avait par exemple : « ${esc(v.boom.ex)} »</p>` : '';
    const my = !boom && v.turn === me;
    const form = my ? `<form id="bwin" class="inrow" data-k="${esc(v.syl + '|' + v.potato)}" autocomplete="off"><input id="bwinput" maxlength="30" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Un mot avec « ${esc(v.syl.toUpperCase())} »" aria-label="Ton mot"><button class="go">Lancer</button><p id="bwhy" class="bwhy" aria-live="polite"></p></form>` : '';
    return `<div class="bfire ${boom ? 'shake' : ''}"><div class="bring">${seats}</div>
      <div class="bcenter"><div class="bpoint" style="transform:rotate(${ang}deg)"></div>${potatoSVG(v.heat || 0, boom)}${boom ? '' : `<div class="bsyl">${esc(v.syl.toUpperCase())}</div>`}</div></div>${last}${ex}${form}`;
  },
  after: v => {
    const i = document.getElementById('bwinput');
    if (i && document.activeElement !== i) i.focus({ preventScroll: true });
    const k = v.ph === 'boom' ? v.potato + '|' + v.boom.p : '';
    if (k && k !== bLastBoom) { bLastBoom = k; bombeBoom(); }
    if (v.last && !v.last.ok && v.last.p === me) {
      const key = v.last.w + v.last.why;
      const y = $('#bwhy'); if (y) y.textContent = `« ${v.last.w} » ${v.last.why}.`;
      if (key !== bShake) { bShake = key; const f = $('#bwin'); if (f) { f.classList.remove('bad'); void f.offsetWidth; f.classList.add('bad'); } if (typeof sfx === 'function') sfx('bad'); }
    }
  },
  submit: f => {
    if (f.id !== 'bwin') return;
    const i = $('#bwinput'), w = clean(i.value.trim(), 30);
    if (w) { send({ a: 'word', w }); i.value = ''; }
  },
};
document.addEventListener('input', e => {
  if (e.target.id !== 'bwinput' || !V || V.game !== 'bombe') return;
  clearTimeout(bTypeT); const w = e.target.value;
  bTypeT = setTimeout(() => send({ a: 'type', w }), 120);
});
