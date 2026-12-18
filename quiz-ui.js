// ---------- Quiz culture G ----------
Object.assign(VNAME, { quiz: 'Quiz culture G' });
Object.assign(VDESC, { quiz: '10 questions de culture générale : choix multiple, images à deviner et réponses à écrire. Plus tu réponds vite, plus tu gagnes ; une erreur coûte 5 points. Seul ou jusqu’à 12 en ligne.' });
const QFMT = { mix: 'Mélange', qcm: 'Choix multiple', photo: 'Photos', txt: 'Réponse écrite' };
const QCATS = { all: 'Tout', geo: 'Géographie', hist: 'Histoire', sci: 'Sciences', sport: 'Sport', cine: 'Cinéma, séries, jeux', art: 'Arts et musique', nat: 'Nature et animaux', div: 'Divers', foot: 'Football uniquement', poke: 'Pokémon uniquement', manga: 'Mangas et animés' };
PARTY_UI.quiz = {
  solo: true,
  cfgHTML: () => `<div class="grid2">${roundsField('l-qnq', 'Nombre de questions', [5, 10, 15, 20], 30)}<div class="row"><label for="l-qtime">Temps par question</label><select id="l-qtime"><option value="15">15 s</option><option value="20">20 s</option><option value="30">30 s</option></select></div>
    <div class="row"><label for="l-qfmt">Type de questions</label><select id="l-qfmt">${Object.entries(QFMT).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
    <div class="row"><label for="l-qlvl">Difficulté</label><select id="l-qlvl">${[['1', 'Débutant'], ['2', 'Intermédiaire'], ['3', 'Expert'], ['mix', 'Mélange']].map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
    <div class="row"><label for="l-qcat">Thème</label><select id="l-qcat">${Object.entries(QCATS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div></div>`,
  fillCfg: c => { $('#l-qtime').value = c.time || 20; $('#l-qcat').value = c.cat || 'all'; $('#l-qfmt').value = c.fmt || 'mix'; $('#l-qlvl').value = c.lvl || 'mix'; fillRounds('l-qnq', c.nq || 10, [5, 10, 15, 20]); },
  readCfg: () => ({ time: +$('#l-qtime').value, cat: $('#l-qcat').value, fmt: $('#l-qfmt').value, lvl: $('#l-qlvl').value, nq: readRounds('l-qnq', 30, 10) }),
  cfgText: c => `${c.nq || 10} questions, ${QFMT[c.fmt] || 'Mélange'}, niveau ${({ 1: 'débutant', 2: 'intermédiaire', 3: 'expert' })[c.lvl] || 'mélangé'}, ${c.time} s par question, thème : ${QCATS[c.cat] || 'Tout'}.`,
  rules: `<p>10 questions de culture générale. Trois types de questions : <b>choix multiple</b>, <b>photos</b> (qui est-ce ? quel monument ? quel animal ? quel drapeau ?) et <b>réponse écrite</b> (les petites fautes d’orthographe sont acceptées). Les photos se jouent avec 4 choix en Débutant, en réponse écrite en Expert, et un peu des deux sinon.</p>
    <ul><li>Seul : bonne réponse = <b>de 5 à 10 points</b>, plus tu réponds vite, plus tu gagnes.</li><li>À plusieurs : c'est la <b>course</b> ! Parmi les bonnes réponses, le premier gagne <b>+10</b>, le dernier <b>+7</b>, et les autres entre les deux, même à une seconde d'écart.</li><li>Le maximum est 10 fois le nombre de questions (100 pour 10 questions).</li>
    <li>Mauvaise réponse : <b>−5 points</b>. Ton score peut passer dans le négatif ! Si tu n’es pas sûr, tu peux ne rien répondre (0 point).</li>
    <li>Une seule réponse par question. Les réponses écrites ont 10 secondes de plus.</li>
    <li>Les photos viennent de Wikipédia et Wikimedia Commons (images libres). L’auteur et la licence sont affichés sous chaque photo.</li>
    <li>À plusieurs, le podium rapporte des points au classement général : 3, 2 et 1.</li></ul>`,
  title: v => {
    if (v.ph === 'over') { const w = v.rank[0]; return ['Fin du quiz !', v.pl.length > 1 ? `${v.pl[w].n} gagne avec ${v.pts[w]} / ${v.total * 10}` : `Ton score : ${v.pts[0]} / ${v.total * 10}`]; }
    if (v.ph === 'load') return ['Quiz culture G', 'Préparation des questions…'];
    return [`Question ${v.q} / ${v.total}`, v.cat];
  },
  main: v => {
    const COL = ['qa', 'qb', 'qc', 'qd'], L = ['A', 'B', 'C', 'D'];
    if (v.ph === 'over') {
      return `<div class="qbig">${me >= 0 ? `${v.pts[me]} <small>/ ${v.total * 10}</small>` : ''}</div><ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.pts[i]} / ${v.total * 10}</em></li>`).join('')}</ol>`;
    }
    if (v.ph === 'load') return '<div class="qcard"><p>Préparation des questions et des photos…</p></div>';
    const rev = v.ph === 'rev', mine = v.my ? v.my.ans : null;
    const gainTxt = g => g == null ? '' : g > 0 ? `+${g}` : `${g}`;
    let body = '';
    if (v.qt === 'txt' || v.qt === 'photo') {
      if (rev) {
        body = `<div class="qanswer">Réponse : <b>${esc(v.good)}</b></div>`;
      } else if (mine != null || me < 0) body = `<p class="qres">${me < 0 ? '' : `Réponse envoyée : « ${esc(mine)} »`}</p>`;
      else body = `<form id="qtxtform" class="inrow"><input id="qtxtin" maxlength="40" autocomplete="off" placeholder="Écris ta réponse (validée toute seule si elle est bonne)" autocapitalize="words" spellcheck="false" enterkeyhint="send" aria-label="Ta réponse"><button class="go">Valider</button></form>`;
    } else {
      const who = k => rev && v.picks ? Object.keys(v.picks).filter(i => v.picks[i] === k).map(i => `${esc(v.pl[i].n)} ${gainTxt(v.gain[i])}`).join(', ') : '';
      body = `<div class="qopts">${v.opts.map((o, k) => {
        const cls = [COL[k], mine === k ? 'pick' : '', rev && k === v.k ? 'good' : '', rev && mine === k && k !== v.k ? 'bad' : ''].join(' ');
        return `<button class="qopt ${cls}" data-qk="${k}" ${mine != null || rev || me < 0 ? 'disabled' : ''}><span class="ql">${L[k]}</span><span>${esc(o)}</span>${who(k) ? `<small>${who(k)}</small>` : ''}</button>`;
      }).join('')}</div>`;
    }
    if (rev && v.note) body += `<p class="qnote">💡 ${esc(v.note)}</p>`;
    if (rev && v.pl.length > 1) {
      // Les réponses de chacun, pour rigoler des mauvaises
      const txt = v.qt === 'txt' || v.qt === 'photo';
      const rows = v.pl.map((p, i) => {
        const a = v.picks[i], g = v.gain[i];
        if (a == null) { const d = txt && v.drafts && v.drafts[i]; return `<li class="${d ? 'ko' : 'none'}"><span>${esc(p.n)}</span><em>${d ? `« ${esc(d)} » <small>(pas validé)</small>` : 'pas de réponse'}</em><b>0</b></li>`; }
        return `<li class="${g > 0 ? 'ok' : 'ko'}"><span>${esc(p.n)}</span><em>${esc(txt ? a : v.opts[a])}</em><b>${gainTxt(g)}</b></li>`;
      }).sort((x, y) => (x.includes('class="ok"') ? 1 : 0) - (y.includes('class="ok"') ? 1 : 0)).join('');
      body += `<p class="qalltitle">Les réponses de chacun</p><ul class="qtxt">${rows}</ul>`;
    }
    const answered = v.pl.filter(p => p.ans).length;
    const myGain = rev && v.gain ? v.gain[me] : null;
    const rki = v.multi && v.order ? v.order.indexOf(me) : -1, rk = rki >= 0 ? ` · ${rki === 0 ? '1er' : (rki + 1) + 'e'} à trouver${v.order.length > 1 ? ' sur ' + v.order.length : ''}` : '';
    const res = rev && v.qt !== 'txt' ? (mine == null ? '<p class="qres">Pas de réponse : 0 point</p>' : myGain > 0 ? `<p class="qres ok">Bonne réponse ! +${myGain}${rk}</p>` : '<p class="qres ko">Raté… −5</p>') :
      rev ? (mine == null ? '' : myGain > 0 ? `<p class="qres ok">Bonne réponse ! +${myGain}${rk}</p>` : '<p class="qres ko">Raté… −5</p>') :
      v.pl.length > 1 ? `<p class="mhint">${answered} / ${v.pl.length} ont répondu</p>` : '';
    const sc = me >= 0 ? `<div class="qscore ${v.pts[me] < 0 ? 'neg' : ''}"><span>Ton score</span><b>${v.pts[me]} / ${v.total * 10}</b><i style="width:${Math.max(0, Math.min(100, v.pts[me] / v.total * 10))}%"></i></div>` : '';
    const tag = { qcm: 'Choix multiple', pq: 'Photo · choix multiple', txt: 'Réponse écrite', photo: 'Photo · réponse écrite' }[v.qt];
    return `${sc}<div class="qcard"><small class="qtag">${tag}</small>${v.photo ? `<figure class="qphoto"><img src="${esc(v.photo.src)}" alt="Photo de la question" referrerpolicy="no-referrer"><figcaption><a href="${esc(v.photo.page)}" target="_blank" rel="noopener">${esc(v.photo.credit)}</a></figcaption></figure>` : ''}<p>${esc(v.question)}</p></div>${body}${res}<div class="qbar"><i id="qbar"></i><em id="qbonus">⚡ +10</em></div>`;
  },
  tick: (v, l) => {
    const b = document.getElementById('qbar'), r = v.ph === 'q' && l != null ? Math.min(1, l / v.dur) : 0;
    if (b) { b.style.width = r * 100 + '%'; b.classList.toggle('bonus', r >= 0.6); }
    const t = document.getElementById('qbonus'); if (t) t.textContent = v.multi ? (r > 0 ? '⚡ Le 1er à trouver gagne +10' : '') : r >= 0.6 ? '⚡ +10 si tu réponds maintenant' : r > 0 ? `+${5 + Math.round(5 * r / 0.6)}` : '';
  },
  after: v => {
    const i = document.getElementById('qtxtin'), ae = document.activeElement;
    if (i && !pState.qf && !(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && ae !== i)) { pState.qf = 1; i.focus({ preventScroll: true }); }
  },
  submit: f => { if (f.id === 'qtxtform') { const w = clean($('#qtxtin').value.trim(), 40); if (w) send({ a: 'txt', w }); } },
  click: t => { if (t.dataset.qk != null && !t.disabled) { send({ a: 'ans', k: +t.dataset.qk }); document.querySelectorAll('.qopt').forEach(b => { b.disabled = true; }); t.classList.add('pick'); } },
};

// Réponse écrite : envoyée en douce pendant la frappe, validée dès qu'elle est bonne
let qTry = 0;
document.addEventListener('input', e => {
  if (e.target.id !== 'qtxtin' || !V || V.game !== 'quiz') return;
  clearTimeout(qTry);
  const w = clean(e.target.value.trim(), 40);
  if (w.length >= 2) qTry = setTimeout(() => send({ a: 'try', w }), 220);
});
