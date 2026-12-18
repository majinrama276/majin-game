// ---------- Memory ----------
Object.assign(VNAME, { memory: 'Memory' });
Object.assign(VDESC, { memory: 'Des cartes face cachée : retourne-en deux à chaque tour et retrouve les paires. Une paire rapporte des points et tu rejoues. Seul, contre des robots ou jusqu’à 8 en ligne.' });
const MTHEMES = { tout: 'Tout mélangé', animaux: 'Animaux', cuisine: 'Cuisine', sport: 'Sport et loisirs', voyage: 'Voyage et espace' };
let MM = { deal: '', lastId: null };
// Taille automatique : on cherche le nombre de colonnes qui donne les plus grandes cartes dans la place disponible
function memFit() {
  const g = document.getElementById('mgrid'); if (!g) return;
  const n = g.children.length; if (!n) return;
  const top = g.getBoundingClientRect().top + window.scrollY - window.scrollY;
  const W = Math.max(200, (g.parentElement ? g.parentElement.clientWidth : innerWidth) - 4);
  const H = Math.max(220, innerHeight - Math.max(0, top) - 16);
  const gap = W < 600 ? 5 : n > 40 ? 6 : 9;
  let best = { s: 0, c: 4 };
  for (let c = 2; c <= Math.min(n, 16); c++) {
    const r = Math.ceil(n / c), w = Math.min((W - gap * (c - 1)) / c, ((H - gap * (r - 1)) / r) * 0.75, 120);
    if (w > best.s + 0.5) best = { s: w, c };
  }
  const w = Math.max(28, Math.floor(best.s));
  g.style.setProperty('--cols', best.c); g.style.setProperty('--rows', Math.ceil(n / best.c));
  g.style.maxWidth = (w * best.c + gap * (best.c - 1)) + 'px'; g.style.gap = gap + 'px';
  g.style.setProperty('--mfs', Math.max(14, Math.round(w * 0.55)) + 'px');
}
addEventListener('resize', () => { if (typeof V !== 'undefined' && V && V.game === 'memory') memFit(); });
function memCols(n, port) {
  const c = { 12: 4, 16: 4, 20: 5, 24: 6, 30: 6, 36: 6, 48: 8, 60: 10, 72: 12, 96: 12 }[n] || 6;
  return port ? Math.min(c, n >= 30 ? 6 : 4) : c;
}
function memSfx(k) {
  if (settings.sound === false) return;
  try {
    const c = ambCtx(), t = c.currentTime + .01;
    if (k === 'flip') tone(c, c.destination, { f: 520, f2: 760, t, d: .09, vol: .08, att: .003 });
    else if (k === 'pair') [660, 880, 1320].forEach((f, j) => tone(c, c.destination, { f, t: t + j * .08, d: .25, vol: .08 }));
    else if (k === 'miss') tone(c, c.destination, { f: 260, f2: 190, t, d: .25, vol: .07 });
  } catch (e) {}
}
PARTY_UI.memory = {
  solo: true, soloLabel: 'Jouer seul (ou avec des robots)',
  cfgHTML: () => `${roundsField('l-memsets', 'Nombre de manches', [1, 3, 5], 10)}<div class="grid2">
    <div class="row"><label for="l-mpairs">Nombre de paires</label><select id="l-mpairs">${[6, 8, 10, 12, 15, 18, 24, 30, 36, 48].map(n => `<option value="${n}">${n} paires (${n * 2} cartes)</option>`).join('')}</select></div>
    <div class="row"><label for="l-mtheme">Thème des cartes</label><select id="l-mtheme">${Object.entries(MTHEMES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
    <div class="row"><label for="l-mtime">Temps par carte</label><select id="l-mtime"><option value="10">10 s</option><option value="15">15 s</option><option value="20">20 s</option><option value="30">30 s</option></select></div>
    <div class="row"><label for="l-memb">Robots</label><select id="l-memb"><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option></select></div>
    <div class="row"><label for="l-mlvl">Mémoire des robots</label><select id="l-mlvl"><option value="facile">Tête en l’air</option><option value="moyen">Normale</option><option value="fort">Éléphant</option></select></div></div>`,
  fillCfg: c => { fillRounds('l-memsets', c.sets || 1, [1, 3, 5]); $('#l-mpairs').value = c.pairs || 10; $('#l-mtheme').value = c.theme || 'tout'; $('#l-mtime').value = c.time || 15; $('#l-memb').value = c.bots || '0'; $('#l-mlvl').value = c.lvl || 'moyen'; },
  readCfg: () => ({ sets: readRounds('l-memsets', 10, 1), pairs: +$('#l-mpairs').value, theme: $('#l-mtheme').value, time: +$('#l-mtime').value, bots: $('#l-memb').value, lvl: $('#l-mlvl').value }),
  cfgText: c => `${c.pairs} paires, thème : ${MTHEMES[c.theme] || 'Tout'}${+c.bots ? `, ${c.bots} robot${c.bots > 1 ? 's' : ''}` : ''}.`,
  rules: `<p>Toutes les cartes sont face cachée. À ton tour, <b>retourne deux cartes</b>.</p>
    <ul><li>Même dessin : c’est une <b>paire</b> ! Tu gagnes <b>10 points</b> et tu rejoues.</li>
    <li>Tu enchaînes les paires dans le même tour : +5 de plus à chaque fois (10, 15, 20…).</li>
    <li>Pas pareil : les deux cartes se retournent et c’est au joueur suivant. Retiens bien où elles sont !</li>
    <li>Quand toutes les paires sont trouvées, le plus de points gagne (à égalité, le moins d’essais).</li></ul>
    <p>Seul : essaie de tout trouver avec le moins d’essais possible. Le nombre de paires se choisit avant la partie.</p>`,
  title: v => {
    if (v.ph === 'over') { const w = v.rank[0]; return ['Toutes les paires sont trouvées !', v.pl.length > 1 ? `${v.pl[w].n} gagne avec ${v.pts[w]} points` : `${v.pts[0]} points en ${v.tries[0]} essais`]; }
    const left = v.total - v.pairs.reduce((a, b) => a + b, 0);
    if (v.ph === 'show') return [`Encore ${left} paire${left > 1 ? 's' : ''}`, 'Raté ! Retiens bien ces deux cartes…'];
    return [`Encore ${left} paire${left > 1 ? 's' : ''}`, v.turn === me ? (v.open.length ? 'Retourne une deuxième carte.' : 'À toi : retourne une carte.') : `Au tour de ${v.pl[v.turn].n}…`];
  },
  keepMain: v => !!document.getElementById('mgrid') && MM.deal === v.deal && v.ph !== 'over',
  main: v => {
    MM.deal = v.deal;
    const port = document.documentElement.classList.contains('mobile'), n = v.cards.length;
    const cards = v.cards.map((s, i) => `<button class="memc" data-mc="${i}" aria-label="Carte ${i + 1}"><span class="mcin"><span class="mcback"></span><span class="mcface"></span></span></button>`).join('');
    const rank = v.ph === 'over' ? `<ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.pts[i]} pts · ${v.pairs[i]} paires · ${v.tries[i]} essais</em></li>`).join('')}</ol>` : '';
    return `${rank}<div id="mchips" class="mchips"></div><div id="mgrid" class="mgrid" style="--cols:${memCols(n, port)};--rows:${Math.ceil(n / memCols(n, port))}">${cards}</div>`;
  },
  after: v => {
    const g = $('#mgrid'); if (!g) return;
    memFit();
    g.querySelectorAll('.memc').forEach(el => {
      const i = +el.dataset.mc, s = v.cards[i], up = s != null, f = v.found[i];
      if (up) el.querySelector('.mcface').textContent = s;
      el.classList.toggle('up', up); el.classList.remove('wait');
      el.classList.toggle('done', f >= 0);
      el.style.setProperty('--pc', f >= 0 ? `hsl(${(f * 67 + 140) % 360} 70% 55%)` : 'transparent');
      el.classList.toggle('can', v.ph === 'play' && v.turn === me && !up);
      el.classList.toggle('miss', v.ph === 'show' && v.open.includes(i));
    });
    $('#mchips').innerHTML = v.pl.map((q, i) => `<span class="mchip ${v.turn === i ? 'on' : ''} ${i === me ? 'mine' : ''}" style="--pc:hsl(${(i * 67 + 140) % 360} 70% 55%)"><i></i>${esc(q.n)}<b>${v.pts[i]}</b><small>${v.pairs[i]} p.</small></span>`).join('');
    const L = v.last;
    if (L && L.id !== MM.lastId) { MM.lastId = L.id; memSfx(L.k === 'pair' ? 'pair' : 'miss'); if (L.k === 'pair') L.i.forEach(i => { const el = g.querySelector(`[data-mc="${i}"]`); if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }); }
    else if (v.open.length === 1 && MM.open !== v.open[0]) memSfx('flip');
    MM.open = v.open.length === 1 ? v.open[0] : null;
  },
  click: t => {
    if (t.dataset.mc == null || !t.classList.contains('can')) return;
    t.classList.add('wait'); t.classList.remove('can');
    send({ a: 'flip', i: +t.dataset.mc });
  },
};
