// ---------- L'Intrus ----------
Object.assign(VNAME, { intrus: 'L’Intrus' });
Object.assign(VDESC, { intrus: 'Chacun reçoit un mot secret… mais les Imposteurs ont un mot voisin, et Mister White n’en a pas. Donnez un indice chacun votre tour, puis votez pour éliminer l’intrus. De 3 à 12 joueurs, en ligne.' });
let iBluffOpen = false, iLastTurn = '';
const ITH = () => (window.MajinParty && window.MajinParty.INTRUS_THEMES) || {};
PARTY_UI.intrus = {
  cfgHTML: () => `${roundsField('l-sets', 'Nombre de manches', [1, 3, 5, 10], 20)}<div class="grid2"><div class="row"><label for="l-iimp">Nombre d’Imposteurs</label><select id="l-iimp"><option value="0">Automatique</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></div><div class="row"><label for="l-clue">Temps par indice</label><select id="l-clue"><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option><option value="60">1 min</option></select></div></div>
    <label class="chk"><input type="checkbox" id="l-fant"> Avec Mister White (dès 5 joueurs)</label>
    <label class="chk"><input type="checkbox" id="l-know"> L’Imposteur sait qu’il est l’Imposteur</label>
    <label class="chk"><input type="checkbox" id="l-choice"> Après chaque tour : choisir entre voter ou refaire un tour d’indices</label>
    <div class="row"><label>Thèmes des mots (un ou plusieurs)</label><div class="ithemes" id="l-ithemes">${Object.entries(ITH()).map(([k, t]) => `<label class="ichip"><input type="checkbox" value="${k}" checked> ${t.n} <small>${t.p.length}</small></label>`).join('')}</div>
    <div class="inrow"><button type="button" class="go alt" id="l-ithall">Tout cocher</button><button type="button" class="go alt" id="l-ithnone">Tout décocher</button></div></div>`,
  fillCfg: c => { fillRounds('l-sets', c.sets || 1, [1, 3, 5, 10]); $('#l-clue').value = c.clue || 30; $('#l-fant').checked = c.fant !== false; $('#l-know').checked = !!c.know; $('#l-choice').checked = c.choice !== false; $('#l-iimp').value = c.imp || 0; const th = c.themes && c.themes.length ? c.themes : Object.keys(ITH()); document.querySelectorAll('#l-ithemes input').forEach(i => { i.checked = th.includes(i.value); }); },
  readCfg: () => ({ sets: readRounds('l-sets', 20, 1), clue: +$('#l-clue').value, fant: $('#l-fant').checked, know: $('#l-know').checked, choice: $('#l-choice').checked, imp: +$('#l-iimp').value, themes: [...document.querySelectorAll('#l-ithemes input:checked')].map(i => i.value) }),
  cfgText: c => `${c.imp ? c.imp + ' Imposteur' + (c.imp > 1 ? 's' : '') + ', i' : 'I'}ndice : ${c.clue} s${c.fant ? ', avec Mister White' : ''}${c.know ? ', l’Imposteur se sait Imposteur' : ''}${c.choice !== false ? ', vote ou tour de plus au choix' : ''}. Thèmes : ${c.themes && c.themes.length < Object.keys(ITH()).length ? c.themes.map(k => (ITH()[k] || {}).n).filter(Boolean).join(', ') : 'tous'}.`,
  rules: `<p>Chaque joueur reçoit un mot secret. La plupart sont des <b>Civils</b> et ont le même mot. Les <b>Imposteurs</b> ont un mot proche (par exemple Chat / Chien). Selon l’option choisie, ils savent ou non qu’ils sont Imposteurs. <b>Mister White</b> n’a pas de mot du tout et doit bluffer.</p>
    <ul><li>À tour de rôle, chacun donne <b>un indice</b> sur son mot, sans le dire.</li>
    <li>Après le tour, si l’option est active, chacun choisit : <b>voter maintenant</b> ou <b>refaire un tour d’indices</b> (2 tours de plus maximum d’affilée).</li>
    <li>Puis tout le monde <b>vote</b> pour éliminer un joueur. Son rôle est révélé.</li>
    <li><b>Mister White</b> gagne seul s’il devine le mot des Civils : quand il est éliminé, ou à tout moment avec le bouton « Je tente le mot » (une seule fois, et s’il se trompe, il est éliminé).</li>
    <li>Les Civils gagnent quand tous les intrus sont éliminés. Les intrus gagnent s’il ne reste plus qu’un Civil.</li></ul>
    <p><b>Points</b> : victoire des Civils +2 par Civil ; victoire des intrus +10 par Imposteur, +6 à Mister White s’il est en vie ; Mister White qui trouve le mot +12.</p>
    <p>Imposteurs : au choix de l’hôte, ou automatique (1 jusqu’à 6 joueurs, 2 de 7 à 9, 3 au-delà). Il reste toujours plus de Civils que d’intrus.</p>`,
  title: v => {
    const R = { civil: 'Civil', imp: 'Imposteur', fant: 'Mister White' };
    if (v.ph === 'over') return [{ civil: 'Les Civils gagnent !', intrus: 'Les intrus gagnent !', fant: 'Mister White gagne !' }[v.winner], `Mot des Civils : ${v.words.civil} · Mot des Imposteurs : ${v.words.imp}`];
    if (v.ph === 'clue') return [`Manche ${v.round} · Indices${v.theme ? ' · ' + v.theme : ''}`, v.turn === me ? '🎤 C’est à ton tour ! Donne un indice sur ton mot.' : `🎤 C’est au tour de ${v.pl[v.turn].n}…`];
    if (v.ph === 'vote') return [`Manche ${v.round} · Vote`, v.revote ? 'Égalité : on revote entre les ex aequo.' : 'Qui est l’intrus ? Touche un joueur pour voter.'];
    if (v.ph === 'choice') return [`Manche ${v.round} · On vote ?`, 'Voter maintenant, ou refaire un tour d’indices pour réfléchir ?'];
    if (v.ph === 'guess') return ['Dernière chance', v.out === me ? 'Tu es démasqué ! Devine le mot des Civils pour gagner.' : `${v.pl[v.out].n} (Mister White) tente de deviner le mot…`];
    return ['L’Intrus', ''];
  },
  main: v => {
    const R = { civil: 'Civil', imp: 'Imposteur', fant: 'Mister White' };
    const my = v.my;
    let card = '';
    if (my) card = `<div class="wcard ${my.fant ? 'fant' : my.imp ? 'imp' : ''}"><small>${my.fant ? 'Tu es' : my.imp ? 'Tu es l’Imposteur ! Ton mot' : 'Ton mot secret'}</small><b>${esc(my.fant ? 'Mister White' : my.word)}</b><small>${my.fant ? 'Tu n’as pas de mot : écoute les autres, bluffe, et tente de deviner le mot des Civils.' : my.imp ? 'Les autres ont un mot proche : fonds-toi dans la masse !' : 'Ne le dis jamais. Les Imposteurs ont un mot proche…'}</small></div>`;
    const canVote = i => v.ph === 'vote' && my && v.pl[me].a && my.vote == null && v.cands.includes(i) && i !== me;
    // Les indices sont affichés directement sur la carte de chaque joueur : on voit qui a dit quoi, tour par tour
    const extra = i => {
      const mine = v.clues.map((row, k) => { const c = row.find(x => x.p === i); return c ? { k, w: c.w } : null; }).filter(Boolean);
      if (!mine.length) return '';
      return `<span class="iclues">${mine.map(c => `<span class="icl ${c.w == null ? 'wait' : ''} ${c.k === v.clues.length - 1 ? 'last' : ''}"><small>Tour ${c.k + 1}</small>${c.w == null ? (v.ph === 'clue' && v.turn === i ? '✎ réfléchit…' : '…') : esc(c.w)}</span>`).join('')}</span>`;
    };
    const players = pPlayers(v, { can: canVote, extra, tags: i => {
      const q = v.pl[i], t = [];
      if (q.r) t.push(`<b class="tg ${q.r === 'civil' ? 'ok' : 'wf'}">${R[q.r]}</b>`);
      if (v.ph === 'clue' && v.turn === i) t.push('<b class="tg dy">✎ indice</b>');
      if (q.vt) t.push(`<b class="tg">${v.ph === 'choice' ? 'a choisi' : 'a voté'}</b>`);
      return t;
    } });
    // Les indices de chaque manche
    const rows = v.clues.length ? `<p class="mhint ihint">Les indices de chacun sont écrits sur sa carte, tour par tour.${v.ph === 'vote' ? ' Touche la carte du joueur que tu soupçonnes.' : ''}</p>` : '';
    let act = '';
    if (v.ph === 'clue' && v.turn === me) act = '';
    else if (v.ph === 'vote' && my && v.pl[me].a) act = my.vote != null ? `<p class="mhint">Tu as voté contre ${esc(v.pl[my.vote].n)}. Attends les autres…</p>` : `<button class="go" id="ivote" ${pState.sel != null ? '' : 'disabled'}>${pState.sel != null ? esc('Éliminer ' + v.pl[pState.sel].n) : 'Touche un joueur'}</button>`;
    else if (v.ph === 'choice' && my && v.pl[me].a) act = my.wish ? `<p class="mhint">Tu as choisi : ${my.wish === 'vote' ? 'voter' : 'un tour de plus'}. (${v.wishes.vote} pour voter, ${v.wishes.more} pour un tour de plus)</p>` : `<div class="inrow"><button class="go" id="iwvote">🗳️ Voter maintenant</button><button class="go alt" id="iwmore">🔁 Encore un tour d’indices</button></div><p class="mhint">${v.wishes.vote} pour voter, ${v.wishes.more} pour un tour de plus. Égalité = on vote.</p>`;
    else if (v.ph === 'guess' && v.out === me) act = `<form id="iguessform" class="inrow"><input id="iguess" maxlength="40" autocomplete="off" placeholder="Le mot des Civils" aria-label="Le mot des Civils"><button class="go">Deviner</button></form>`;
    if (my && my.fant && v.pl[me].a && !v.tried && ['clue', 'choice', 'vote'].includes(v.ph)) act += iBluffOpen ? `<div class="ibluff"><form id="ibluffform" class="inrow"><input id="ibluff" maxlength="40" autocomplete="off" placeholder="Le mot des Civils" aria-label="Le mot des Civils"><button class="go">Tenter</button><button type="button" class="go alt" id="ibluffx">Annuler</button></form><p class="mhint">Une seule chance : si tu te trompes, tu es éliminé.</p></div>` : `<div class="ibluff"><button class="go alt" id="ibluffbtn">🎯 Je tente le mot des Civils</button></div>`;
    // Bandeau du tour : à mon tour, la case pour écrire l'indice est DANS le bandeau (impossible de la rater)
    const banner = v.ph === 'clue' ? (v.turn === me
      ? `<div class="iturnban me"><div class="iturnt"><span class="imic">🎤</span><b>C’est à toi !</b> Écris ton indice ici 👇</div><form id="iclueform" class="inrow iclueform"><input id="iclue" maxlength="30" autocomplete="off" placeholder="Ton indice (un mot ou deux)…" aria-label="Ton indice"><button class="go">Valider ✓</button></form><p class="mhint" id="iwarn"></p></div>`
      : `<div class="iturnban"><span class="imic">🎤</span>C’est au tour de <b>${esc(v.pl[v.turn].n)}</b> de donner un indice…</div>`) : '';
    // Le fil des indices du tour en cours : qui a dit quoi, dans l'ordre, le dernier en évidence
    const cur = v.clues.length ? v.clues[v.clues.length - 1].filter(x => x.w != null) : [];
    const feed = cur.length && ['clue', 'choice', 'vote'].includes(v.ph) ? `<div class="ifeed"><span class="ifeedt">Indices du tour ${v.clues.length}</span>${cur.map((x, k) => `<span class="ifc ${k === cur.length - 1 ? 'last' : ''}"><small>${esc(v.pl[x.p].n)}</small>« ${esc(x.w)} »</span>`).join('')}</div>` : '';
    return `${card}${banner}${feed}${rows}<div id="mplayers" class="pgrid intgrid">${players}</div><div class="pact">${act}</div>`;
  },
  keepMain: v => false,
  after: v => {
    document.querySelectorAll('#mplayers .ptile-turn').forEach(e => e.classList.remove('ptile-turn'));
    if (v.ph === 'clue' && v.turn >= 0) { const el = document.querySelector(`#mplayers [data-pp="${v.turn}"]`); if (el) el.classList.add('ptile-turn'); }
    const k = v.ph === 'clue' ? v.round + ':' + v.turn + ':' + (v.clues.length) : '';
    if (k && k !== iLastTurn) {
      iLastTurn = k;
      if (v.turn === me) {
        if (typeof sfx === 'function') sfx('turn');
        if (navigator.vibrate) try { navigator.vibrate([80, 40, 80]); } catch (e) {}
        if (!reduce) { const b = document.createElement('div'); b.className = 'iyourturn'; b.textContent = 'C’est à votre tour !'; document.body.appendChild(b); setTimeout(() => b.remove(), 1800); }
        const i = document.getElementById('iclue'); if (i) i.focus({ preventScroll: true });
      }
    }
  },
  click: (t) => {
    if (t.dataset.pp != null) {
      const i = +t.dataset.pp;
      if (!t.classList.contains('can')) return;
      pState.sel = i; return renderParty();
    }
    if (t.id === 'ivote' && pState.sel != null) { send({ a: 'vote', id: pState.sel }); pState.sel = null; }
    if (t.id === 'ibluffbtn' || t.id === 'ibluffx') { iBluffOpen = t.id === 'ibluffbtn'; renderParty(); if (iBluffOpen) $('#ibluff').focus(); return; }
    if (t.id === 'iwvote') send({ a: 'wish', w: 'vote' });
    if (t.id === 'iwmore') send({ a: 'wish', w: 'more' });
  },
  submit: f => {
    if (f.id === 'iclueform') {
      const w = clean($('#iclue').value.trim(), 30);
      if (!w) return;
      const mine = V.my && V.my.word;
      const n = x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
      if (mine && n(w) === n(mine)) { $('#iwarn').textContent = 'Tu ne peux pas donner ton mot lui-même !'; return; }
      send({ a: 'clue', w });
    }
    if (f.id === 'ibluffform') { const w = clean($('#ibluff').value.trim(), 40); if (w) { iBluffOpen = false; send({ a: 'bluff', w }); } }
    if (f.id === 'iguessform') { const w = clean($('#iguess').value.trim(), 40); if (w) send({ a: 'guess', w }); }
  },
};

document.addEventListener('click', e => {
  const t = e.target.closest('#l-ithall,#l-ithnone'); if (!t) return;
  const all = [...document.querySelectorAll('#l-ithemes input')];
  all.forEach(i => { i.checked = t.id === 'l-ithall'; });
  if (t.id === 'l-ithnone' && all[0]) all[0].checked = true; // au moins un thème
  if (all[0]) all[0].dispatchEvent(new Event('change', { bubbles: true }));
});
