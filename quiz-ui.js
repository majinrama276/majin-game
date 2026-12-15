// ---------- Quiz culture G ----------
Object.assign(VNAME, { quiz: 'Quiz culture G' });
Object.assign(VDESC, { quiz: '10 questions de culture générale, 10 points par bonne réponse : vise le 100 / 100 ! Seul ou jusqu’à 12 en ligne, tout le monde répond en même temps.' });
const QCATS = { all: 'Tout', geo: 'Géographie', hist: 'Histoire', sci: 'Sciences', sport: 'Sport', cine: 'Cinéma, séries, jeux', art: 'Arts et musique', nat: 'Nature et animaux', div: 'Divers' };
PARTY_UI.quiz = {
  solo: true,
  cfgHTML: () => `<div class="grid2"><div class="row"><label for="l-qtime">Temps par question</label><select id="l-qtime"><option value="10">10 s</option><option value="15">15 s</option><option value="20">20 s</option></select></div>
    <div class="row"><label for="l-qcat">Thème</label><select id="l-qcat">${Object.entries(QCATS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div></div>`,
  fillCfg: c => { $('#l-qtime').value = c.time || 15; $('#l-qcat').value = c.cat || 'all'; },
  readCfg: () => ({ time: +$('#l-qtime').value, cat: $('#l-qcat').value }),
  cfgText: c => `${c.time} s par question, thème : ${QCATS[c.cat] || 'Tout'}.`,
  rules: `<p>10 questions de culture générale à choix multiple. Chaque bonne réponse rapporte <b>10 points</b> : le maximum est <b>100 / 100</b>.</p>
    <ul><li>Tout le monde répond en même temps, avant la fin du chrono.</li><li>Une seule réponse par question, impossible de changer d’avis.</li>
    <li>À égalité, le plus rapide passe devant.</li><li>À plusieurs, le podium rapporte des points au classement général : 3, 2 et 1.</li></ul>`,
  title: v => {
    if (v.ph === 'over') { const w = v.rank[0]; return ['Fin du quiz !', v.pl.length > 1 ? `${v.pl[w].n} gagne avec ${v.pts[w]} / 100` : `Ton score : ${v.pts[0]} / 100`]; }
    return [`Question ${v.q} / ${v.total}`, v.cat];
  },
  main: v => {
    const COL = ['qa', 'qb', 'qc', 'qd'], L = ['A', 'B', 'C', 'D'];
    if (v.ph === 'over') {
      return `<div class="qbig">${me >= 0 ? `${v.pts[me]} <small>/ 100</small>` : ''}</div><ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.pts[i]} / 100</em></li>`).join('')}</ol>`;
    }
    const rev = v.ph === 'rev', mine = v.my ? v.my.ans : null;
    const who = k => rev && v.picks ? Object.keys(v.picks).filter(i => v.picks[i] === k).map(i => esc(v.pl[i].n)).join(', ') : '';
    const opts = v.opts.map((o, k) => {
      const cls = [COL[k], mine === k ? 'pick' : '', rev && k === v.k ? 'good' : '', rev && mine === k && k !== v.k ? 'bad' : ''].join(' ');
      return `<button class="qopt ${cls}" data-qk="${k}" ${mine != null || rev || me < 0 ? 'disabled' : ''}><span class="ql">${L[k]}</span><span>${esc(o)}</span>${who(k) ? `<small>${who(k)}</small>` : ''}</button>`;
    }).join('');
    const answered = v.pl.filter(p => p.ans).length;
    const res = rev ? (mine == null ? '<p class="qres">Temps écoulé !</p>' : mine === v.k ? '<p class="qres ok">Bonne réponse ! +10</p>' : '<p class="qres ko">Raté…</p>') : v.pl.length > 1 ? `<p class="mhint">${answered} / ${v.pl.length} ont répondu</p>` : '';
    const sc = me >= 0 ? `<div class="qscore"><span>Ton score</span><b>${v.pts[me]} / 100</b><i style="width:${v.pts[me]}%"></i></div>` : '';
    return `${sc}<div class="qcard"><p>${esc(v.question)}</p></div><div class="qopts">${opts}</div>${res}<div class="qbar"><i id="qbar"></i></div>`;
  },
  tick: (v, l) => { const b = document.getElementById('qbar'); if (b) b.style.width = v.ph === 'q' && l != null ? Math.min(100, l / ((v.cfg.time || 15) * 10)) + '%' : '0%'; },
  click: t => { if (t.dataset.qk != null && !t.disabled) { send({ a: 'ans', k: +t.dataset.qk }); document.querySelectorAll('.qopt').forEach(b => { b.disabled = true; }); t.classList.add('pick'); } },
};
