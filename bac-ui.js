// ---------- Petit Bac ----------
Object.assign(VNAME, { bac: 'Petit Bac' });
Object.assign(VDESC, { bac: 'Une lettre tombe : trouve un mot pour chaque catégorie avant la fin du temps. Le premier qui a tout rempli peut crier « Stop ! ». Seul avec des robots ou jusqu’à 12 en ligne.' });
const BCATS = { prenom: 'Prénom', pays: 'Pays', ville: 'Ville', animal: 'Animal', fruit: 'Fruit ou légume', metier: 'Métier', objet: 'Objet', sport: 'Sport ou loisir', plat: 'Plat ou aliment', corps: 'Partie du corps', vetement: 'Vêtement', marque: 'Marque', celeb: 'Personne célèbre', film: 'Film ou série', couleur: 'Couleur', nature: 'Dans la nature' };
const BDEF = ['prenom', 'pays', 'ville', 'animal', 'fruit', 'metier'];
let bacTimer = 0, bacDirty = false;
const bNorm = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const bacStart = (w, L) => { const n = bNorm(String(w || '').toLowerCase().replace(/^(le|la|les|un|une|des|du)\s+/i, '').replace(/^l[’']\s*/, '')); return n.length >= 2 && n[0] === L.toLowerCase(); };
function bacRead() { return [...document.querySelectorAll('#bform input[data-bk]')].map(i => clean(i.value, 30)); }
function bacSave(now) {
  clearTimeout(bacTimer); bacDirty = true;
  const go = () => { bacDirty = false; if (V && V.game === 'bac' && V.ph === 'write' && me >= 0) send({ a: 'save', w: bacRead() }); };
  if (now) go(); else bacTimer = setTimeout(go, 350);
}
function bacStatus(v) {
  const done = bacRead().filter(w => bacStart(w, v.L)).length, all = v.cats.length;
  const stop = $('#bstop'); if (stop) stop.disabled = done < all || v.stopBy >= 0;
  const st = $('#bstat');
  if (st) st.innerHTML = (v.stopBy >= 0 ? `<p class="bstopmsg">STOP ! ${esc(v.pl[v.stopBy].n)} a tout rempli.</p>` : '') +
    `<div class="pchips">${v.pl.map((q, i) => `<span class="pchip ${i === me ? 'mine' : ''}">${esc(q.n)} <b>${v.fill[i]} / ${all}</b></span>`).join('')}</div>`;
  document.querySelectorAll('#bform input[data-bk]').forEach(i => i.classList.toggle('good', bacStart(i.value, v.L)));
}
PARTY_UI.bac = {
  solo: true, soloLabel: 'Jouer avec des robots',
  cfgHTML: () => `<div class="grid2">${roundsField('l-brounds', 'Nombre de lettres (manches)', [3, 5, 10], 26)}
    <div class="row"><label for="l-btime">Temps par lettre</label><select id="l-btime"><option value="60">1 min</option><option value="90">1 min 30</option><option value="120">2 min</option><option value="180">3 min</option></select></div>
    <div class="row"><label for="l-bbots">Robots</label><select id="l-bbots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option></select></div></div>
    <fieldset class="bcats"><legend>Catégories (3 à 10)</legend>${Object.entries(BCATS).map(([k, n]) => `<label class="chk"><input type="checkbox" data-bc="${k}"> ${n}</label>`).join('')}</fieldset>
    <label class="chk"><input type="checkbox" id="l-bhard"> Lettres difficiles aussi (K, Q, W, X, Y, Z…)</label>`,
  fillCfg: c => {
    fillRounds('l-brounds', c.rounds || 5, [3, 5, 10]); $('#l-btime').value = c.time || 90; $('#l-bbots').value = c.bots || 'auto'; $('#l-bhard').checked = !!c.hard;
    const cats = c.cats || BDEF; document.querySelectorAll('[data-bc]').forEach(i => { i.checked = cats.includes(i.dataset.bc); });
  },
  readCfg: () => {
    let cats = [...document.querySelectorAll('[data-bc]:checked')].map(i => i.dataset.bc).slice(0, 10);
    if (cats.length < 3) cats = BDEF.slice();
    return { rounds: readRounds('l-brounds', 26, 5), time: +$('#l-btime').value, bots: $('#l-bbots').value, hard: $('#l-bhard').checked, cats };
  },
  cfgText: c => `${c.rounds} lettres, ${c.time} s : ${(c.cats || BDEF).map(k => BCATS[k]).join(', ')}.`,
  rules: `<p>Une lettre est tirée au sort. Pour chaque catégorie, écris un mot qui commence par cette lettre.</p>
    <ul><li>Le premier qui a rempli <b>toutes</b> les cases peut appuyer sur <b>« Stop ! »</b> : les autres n’ont plus que 5 secondes.</li>
    <li>Ensuite, tout le monde voit les réponses. Touche une réponse qui ne te paraît pas valable : si la majorité des autres joueurs la refuse, elle ne compte pas.</li>
    <li>Réponse valable et unique : <b>10 points</b>. Même réponse qu’un autre joueur : <b>5 points</b>. Vide ou refusée : 0.</li>
    <li>Les articles (le, la, l’, un…) ne comptent pas : « le Lion » commence par L.</li></ul>`,
  title: v => {
    if (v.ph === 'over') { const w = v.rank[0]; return ['Fin de la partie !', v.pl.length > 1 ? `${v.pl[w].n} gagne avec ${v.pts[w]} points` : `Ton score : ${v.pts[0]} points`]; }
    if (v.ph === 'write') return [`Lettre ${v.round} / ${v.rounds} : ${v.L}`, v.stopBy >= 0 ? `STOP ! Plus que quelques secondes…` : 'Remplis chaque case avec un mot qui commence par ' + v.L + '.'];
    if (v.ph === 'vote') return [`Lettre ${v.L} : vérification`, me >= 0 ? 'Touche les réponses qui ne sont pas valables, puis « C’est bon ».' : 'Les joueurs vérifient les réponses…'];
    return [`Lettre ${v.L} : résultats`, 'Lettre suivante dans quelques secondes…'];
  },
  keepMain: v => v.ph === 'write' && me >= 0 && !!document.getElementById('bform') && $('#bform').dataset.r === String(v.round),
  main: v => {
    if (v.ph === 'over') return `<ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.pts[i]} pts</em></li>`).join('')}</ol>`;
    const letter = `<div class="bletter" aria-label="Lettre ${v.L}">${v.L}</div>`;
    if (v.ph === 'write') {
      if (me < 0) return `<div class="bsheet">${letter}<div id="bstat"></div></div>`;
      return `<div class="bsheet">${letter}<form id="bform" data-r="${v.round}" autocomplete="off">${v.cats.map((c, k) =>
        `<label class="brow"><span>${esc(c)}</span><input data-bk="${k}" maxlength="30" value="${esc(v.mine[k] || '')}" placeholder="${v.L}…" autocapitalize="words" spellcheck="false"></label>`).join('')}
        <button class="go bstop" id="bstop" type="button" disabled>Stop !</button></form><div id="bstat"></div></div>`;
    }
    // Vérification et résultats : un tableau par catégorie
    const show = v.ph === 'show', mine = new Set(v.myRej || []);
    const tables = v.cats.map((c, k) => `<div class="bcat"><h4>${esc(c)}</h4><ul>${v.pl.map((q, i) => {
      const w = v.ans[i][k], ok = v.ok[i][k], r = v.rej[i][k], can = !show && me >= 0 && i !== me && w && v.ready.indexOf(me) < 0;
      const pts = show ? `<em class="bpts p${v.res[i][k]}">${v.res[i][k] ? '+' + v.res[i][k] : '0'}</em>` : (r ? `<em class="brej">✗ ${r}</em>` : '');
      return `<li class="${ok ? '' : 'ko'} ${mine.has(i + ':' + k) ? 'mine' : ''}"><span class="bn">${esc(q.n)}</span>${can ? `<button class="bw" data-pp="br" data-bi="${i}" data-bk="${k}" title="Toucher pour refuser ou accepter">${esc(w)}</button>` : `<span class="bw">${w ? esc(w) : '—'}</span>`}${pts}</li>`;
    }).join('')}</ul></div>`).join('');
    const gain = show ? `<div class="pchips">${v.pl.map((q, i) => `<span class="pchip ${i === me ? 'mine' : ''}">${esc(q.n)} <b>+${v.gain[i]}</b> · ${v.pts[i]}</span>`).join('')}</div>` : '';
    const ready = !show && me >= 0 ? (v.ready.includes(me) ? '<p class="mhint">C’est noté. On attend les autres…</p>' : '<button class="go" id="bready">C’est bon pour moi</button>') : '';
    return `<div class="bsheet">${letter}${gain}<div class="bgrid">${tables}</div>${ready}</div>`;
  },
  after: v => {
    if (v.ph !== 'write') return;
    if (!$('#bform') && me >= 0) return;
    if (!v.fill) return;
    bacStatus(v);
  },
  tick: (v, l) => { if (v.ph === 'write' && bacDirty && l != null && l < 1200) bacSave(true); },
  click: t => {
    if (t.id === 'bstop' && !t.disabled) { t.disabled = true; clearTimeout(bacTimer); bacDirty = false; return send({ a: 'stop', w: bacRead() }); }
    if (t.id === 'bready') { t.disabled = true; return send({ a: 'ready' }); }
    if (t.dataset.pp === 'br') send({ a: 'rej', i: +t.dataset.bi, k: +t.dataset.bk });
  },
  submit: f => { if (f.id === 'bform') bacSave(true); },
};
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('#bform input[data-bk]') && V && V.game === 'bac') { bacSave(); bacStatus(V); } });
document.addEventListener('keydown', e => {
  // Entrée : passer à la case suivante
  if (e.key === 'Enter' && e.target.matches && e.target.matches('#bform input[data-bk]')) {
    e.preventDefault(); const n = document.querySelector(`#bform input[data-bk="${+e.target.dataset.bk + 1}"]`);
    bacSave(true); if (n) n.focus(); else e.target.blur();
  }
});
