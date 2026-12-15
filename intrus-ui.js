// ---------- L'Intrus ----------
Object.assign(VNAME, { intrus: 'L’Intrus' });
Object.assign(VDESC, { intrus: 'Chacun reçoit un mot secret… mais les Imposteurs ont un mot voisin, et le Fantôme n’en a pas. Donnez un indice chacun votre tour, puis votez pour éliminer l’intrus. De 3 à 12 joueurs, en ligne.' });
PARTY_UI.intrus = {
  cfgHTML: () => `${roundsField('l-sets', 'Nombre de manches', [1, 3, 5, 10], 20)}<div class="grid2"><div class="row"><label for="l-clue">Temps par indice</label><select id="l-clue"><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option><option value="60">1 min</option></select></div></div>
    <label class="chk"><input type="checkbox" id="l-fant"> Avec le Fantôme (dès 5 joueurs)</label>`,
  fillCfg: c => { fillRounds('l-sets', c.sets || 1, [1, 3, 5, 10]); $('#l-clue').value = c.clue || 30; $('#l-fant').checked = c.fant !== false; },
  readCfg: () => ({ sets: readRounds('l-sets', 20, 1), clue: +$('#l-clue').value, fant: $('#l-fant').checked }),
  cfgText: c => `Indice : ${c.clue} s${c.fant ? ', avec le Fantôme' : ''}.`,
  rules: `<p>Chaque joueur reçoit un mot secret. La plupart sont des <b>Civils</b> et ont le même mot. Les <b>Imposteurs</b> ont un mot proche (par exemple Chat / Chien), et ne savent pas qu’ils sont Imposteurs ! Le <b>Fantôme</b> n’a pas de mot du tout et doit bluffer.</p>
    <ul><li>À tour de rôle, chacun donne <b>un indice</b> sur son mot, sans le dire.</li>
    <li>Puis tout le monde <b>vote</b> pour éliminer un joueur. Son rôle est révélé.</li>
    <li>Si le Fantôme est éliminé, il peut gagner seul en devinant le mot des Civils.</li>
    <li>Les Civils gagnent quand tous les intrus sont éliminés. Les intrus gagnent s’il ne reste plus qu’un Civil.</li></ul>
    <p><b>Points</b> : victoire des Civils +2 par Civil ; victoire des intrus +10 par Imposteur, +6 au Fantôme s’il est en vie ; Fantôme qui trouve le mot +12.</p>
    <p>Imposteurs : 1 jusqu’à 6 joueurs, 2 de 7 à 9, 3 au-delà.</p>`,
  title: v => {
    const R = { civil: 'Civil', imp: 'Imposteur', fant: 'Fantôme' };
    if (v.ph === 'over') return [{ civil: 'Les Civils gagnent !', intrus: 'Les intrus gagnent !', fant: 'Le Fantôme gagne !' }[v.winner], `Mot des Civils : ${v.words.civil} · Mot des Imposteurs : ${v.words.imp}`];
    if (v.ph === 'clue') return [`Manche ${v.round} · Indices`, v.turn === me ? 'À toi : donne un indice sur ton mot.' : `${v.pl[v.turn].n} réfléchit à son indice…`];
    if (v.ph === 'vote') return [`Manche ${v.round} · Vote`, v.revote ? 'Égalité : on revote entre les ex aequo.' : 'Qui est l’intrus ? Touche un joueur pour voter.'];
    if (v.ph === 'guess') return ['Dernière chance', v.out === me ? 'Tu es démasqué ! Devine le mot des Civils pour gagner.' : `${v.pl[v.out].n} (Fantôme) tente de deviner le mot…`];
    return ['L’Intrus', ''];
  },
  main: v => {
    const R = { civil: 'Civil', imp: 'Imposteur', fant: 'Fantôme' };
    const my = v.my;
    let card = '';
    if (my) card = `<div class="wcard ${my.fant ? 'fant' : ''}"><small>${my.fant ? 'Tu es' : 'Ton mot secret'}</small><b>${esc(my.fant ? 'le Fantôme' : my.word)}</b><small>${my.fant ? 'Tu n’as pas de mot : écoute les autres et bluffe.' : 'Ne le dis jamais. Les Imposteurs ont un mot proche…'}</small></div>`;
    const canVote = i => v.ph === 'vote' && my && v.pl[me].a && my.vote == null && v.cands.includes(i) && i !== me;
    const players = pPlayers(v, { can: canVote, tags: i => {
      const q = v.pl[i], t = [];
      if (q.r) t.push(`<b class="tg ${q.r === 'civil' ? 'ok' : 'wf'}">${R[q.r]}</b>`);
      if (v.ph === 'clue' && v.turn === i) t.push('<b class="tg dy">✎ indice</b>');
      if (q.vt) t.push('<b class="tg">a voté</b>');
      return t;
    } });
    // Les indices de chaque manche
    const rows = v.clues.map((row, k) => `<div class="clrow"><span class="clr">M${k + 1}</span>${row.map(c => `<span class="clue ${c.w == null ? 'wait' : ''}"><i>${esc(v.pl[c.p].n)}</i> ${c.w == null ? '…' : esc(c.w)}</span>`).join('')}</div>`).join('');
    let act = '';
    if (v.ph === 'clue' && v.turn === me) act = `<form id="iclueform" class="inrow"><input id="iclue" maxlength="30" autocomplete="off" placeholder="Ton indice (un mot ou deux)" aria-label="Ton indice"><button class="go">Valider</button></form><p class="mhint" id="iwarn"></p>`;
    else if (v.ph === 'vote' && my && v.pl[me].a) act = my.vote != null ? `<p class="mhint">Tu as voté contre ${esc(v.pl[my.vote].n)}. Attends les autres…</p>` : `<button class="go" id="ivote" ${pState.sel != null ? '' : 'disabled'}>${pState.sel != null ? esc('Éliminer ' + v.pl[pState.sel].n) : 'Touche un joueur'}</button>`;
    else if (v.ph === 'guess' && v.out === me) act = `<form id="iguessform" class="inrow"><input id="iguess" maxlength="40" autocomplete="off" placeholder="Le mot des Civils" aria-label="Le mot des Civils"><button class="go">Deviner</button></form>`;
    return `${card}<div class="cltable">${rows}</div><div id="mplayers" class="pgrid">${players}</div><div class="pact">${act}</div>`;
  },
  keepMain: v => false,
  click: (t) => {
    if (t.dataset.pp != null) {
      const i = +t.dataset.pp;
      if (!t.classList.contains('can')) return;
      pState.sel = i; return renderParty();
    }
    if (t.id === 'ivote' && pState.sel != null) { send({ a: 'vote', id: pState.sel }); pState.sel = null; }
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
    if (f.id === 'iguessform') { const w = clean($('#iguess').value.trim(), 40); if (w) send({ a: 'guess', w }); }
  },
};
