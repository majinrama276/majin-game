// ---------- Les Indics ----------
Object.assign(VNAME, { indics: 'Les Indics' });
Object.assign(VDESC, { indics: 'Deux réseaux d’indics s’affrontent, Vert contre Rouge. Ton chef donne un indice d’un seul mot et un nombre ; à toi de retrouver les bons mots sur la grille de 25… sans tomber sur la Taupe ! De 4 à 16 joueurs, en ligne.' });
const IN = { vert: 'Vert', rouge: 'Rouge' };
let iSeen = { hn: -1, clue: '', turn: '' };
const ILOGO = `<svg class="ilogo" viewBox="0 0 120 120" aria-hidden="true"><rect x="10" y="18" width="62" height="84" rx="10" fill="#2f9e6a" transform="rotate(-10 41 60)"/><rect x="44" y="18" width="62" height="84" rx="10" fill="#d7263d" transform="rotate(10 75 60)"/><circle cx="58" cy="56" r="24" fill="#fff6d8" stroke="#0b1430" stroke-width="7"/><path d="M75 73 L98 96" stroke="#0b1430" stroke-width="10" stroke-linecap="round"/><path d="M48 56 q10 -12 20 0" fill="none" stroke="#0b1430" stroke-width="4"/></svg>`;
const IICON = {
  vert: '<svg viewBox="0 0 40 40" class="ic"><path d="M20 4 C30 10 34 20 20 36 C6 20 10 10 20 4Z" fill="#fff" opacity=".9"/><path d="M20 10 V32" stroke="#2f9e6a" stroke-width="2"/></svg>',
  rouge: '<svg viewBox="0 0 40 40" class="ic"><path d="M20 4 C26 14 32 16 30 26 C28 34 12 36 10 26 C8 18 16 16 20 4Z" fill="#fff" opacity=".9"/><circle cx="20" cy="26" r="5" fill="#d7263d"/></svg>',
  passant: '<svg viewBox="0 0 40 40" class="ic"><circle cx="20" cy="12" r="6" fill="#fff" opacity=".85"/><path d="M10 36 Q20 16 30 36Z" fill="#fff" opacity=".85"/></svg>',
  taupe: '<svg viewBox="0 0 40 40" class="ic"><ellipse cx="20" cy="22" rx="13" ry="11" fill="#6b5a4a"/><circle cx="15" cy="20" r="2.5" fill="#fff"/><circle cx="25" cy="20" r="2.5" fill="#fff"/><path d="M13 14 l4 4 m0 -4 l-4 4 M23 14 l4 4 m0 -4 l-4 4" stroke="#ff4d5e" stroke-width="2"/><ellipse cx="20" cy="27" rx="4" ry="3" fill="#ff9aa8"/></svg>',
};
PARTY_UI.indics = {
  cfgHTML: () => `${roundsField('l-sets', 'Nombre de manches', [1, 3, 5, 10], 20)}<div class="grid2"><div class="row"><label for="l-itimer">Chrono par tour</label><select id="l-itimer"><option value="0">Sans</option><option value="60">1 min</option><option value="90">1 min 30</option><option value="120">2 min</option></select></div></div><p class="note">Les équipes et les chefs se choisissent au début de la partie.</p>`,
  fillCfg: c => { fillRounds('l-sets', c.sets || 1, [1, 3, 5, 10]); $('#l-itimer').value = c.timer || 0; },
  readCfg: () => ({ sets: readRounds('l-sets', 20, 1), timer: +$('#l-itimer').value }),
  cfgText: c => c.timer ? `Chrono : ${c.timer} s par tour.` : 'Sans chrono.',
  rules: `${ILOGO}<p>Deux réseaux, <b>Vert</b> et <b>Rouge</b>. Chaque réseau a un <b>chef</b> ; les autres sont des <b>agents</b>. Sur la table : 25 mots. Seuls les chefs voient la carte secrète : à qui appartient chaque mot.</p>
    <ul><li>Le réseau qui commence a <b>9 mots</b>, l’autre 8. Il y a aussi <b>7 passants</b> (neutres) et <b>1 Taupe</b>.</li>
    <li>À son tour, le chef donne un <b>indice</b> : un seul mot et un nombre. Exemple : « Mer 2 » pour BALEINE et VAGUE.</li>
    <li>Les agents discutent dans le chat, proposent des cartes, puis en retournent une. Ils ont droit au nombre + 1 essais.</li>
    <li>Mot de son réseau : on continue. Passant : fin du tour. Mot adverse : fin du tour, et c’est un point pour l’adversaire.</li>
    <li><b>La Taupe</b> : le réseau qui la retourne perd tout de suite !</li>
    <li>Le premier réseau qui retrouve tous ses mots gagne. On peut finir son tour après au moins un essai.</li>
    <li>L’indice ne peut pas ressembler à un mot de la grille. Nombre 0 : essais illimités.</li></ul>`,
  title: v => {
    if (v.ph === 'setup') return ['Les Indics', 'Formez les deux réseaux et choisissez un chef de chaque côté.'];
    if (v.ph === 'over') return [`Le réseau ${IN[v.winner]} gagne !`, v.why];
    const t = IN[v.turn], myTeam = me >= 0 ? v.team[me] : null, chef = myTeam && v.chef[myTeam] === me;
    if (v.ph === 'clue') return [`Tour du réseau ${t}`, chef && myTeam === v.turn ? 'À toi : donne un indice (un mot + un nombre).' : `Le chef ${t} réfléchit à son indice…`];
    return [`Tour du réseau ${t}`, myTeam === v.turn && !chef ? 'Touche une carte pour la proposer, touche-la encore pour la retourner.' : `Les agents ${t} cherchent…`];
  },
  main: v => {
    const myTeam = me >= 0 ? v.team[me] : null, chef = myTeam && v.chef[myTeam] === me;
    if (v.ph === 'setup') {
      const col = t => `<div class="iteam ${t}"><h4>Réseau ${IN[t]}</h4><ul>${v.pl.map((p, i) => v.team[i] === t ? `<li class="${v.here && !v.here[i] ? 'gone' : ''}">${esc(p.n)}${v.chef[t] === i ? ' <b class="tg dy">Chef</b>' : ''}${i === me ? ' <b class="tg me">toi</b>' : ''}</li>` : '').join('') || '<li class="empty">Personne</li>'}</ul>
        <button class="go" data-iteam="${t}" ${myTeam === t ? 'disabled' : ''}>Rejoindre ${IN[t]}</button>${myTeam === t ? `<button class="go alt" id="ichef">${v.chef[t] === me ? 'Ne plus être chef' : v.chef[t] >= 0 ? 'Prendre la place de chef' : 'Devenir chef'}</button>` : ''}</div>`;
      const none = v.pl.map((p, i) => v.team[i] ? '' : esc(p.n)).filter(Boolean);
      return `<div class="ihead">${ILOGO}<div><b>Les Indics</b><span>Vert contre Rouge</span></div></div><div class="iteams">${col('vert')}${col('rouge')}</div>
        ${none.length ? `<p class="mhint">Sans réseau : ${none.join(', ')}</p>` : ''}
        ${v.owner ? `<div class="row2"><button class="go alt" id="ishuffle">Équipes au hasard</button><button class="go" id="igo" ${v.ready ? '' : 'disabled'}>Commencer</button></div>${v.ready ? '' : '<p class="mhint">Il faut au moins 2 joueurs présents dans chaque réseau. Sans chef choisi, il sera tiré au sort.</p>'}` : '<p class="mhint">L’hôte lancera la partie quand les réseaux seront prêts.</p>'}`;
    }
    const solo = v.solo && myTeam && v.solo[myTeam];
    const can = v.ph === 'guess' && myTeam === v.turn && (!chef || solo);
    // Animations : nouvelle carte retournée, nouvel indice, changement de tour
    const newRev = iSeen.hn >= 0 && v.hn > iSeen.hn ? v.hn - iSeen.hn : 0;
    const lastW = newRev && v.hist.length ? v.hist[v.hist.length - 1].w : null;
    const clueKey = v.clue ? v.clue.t + v.clue.w + v.clue.n : '', newClue = clueKey && clueKey !== iSeen.clue;
    const newTurn = iSeen.turn && iSeen.turn !== v.turn + v.ph && v.ph === 'clue';
    const bkey = v.board.map(c => c.w).join('|'), dealNow = iSeen.board !== bkey;
    iSeen = { hn: v.hn, clue: clueKey, turn: v.turn + v.ph, board: bkey, me: iSeen.me };
    const pins = v.pins || {};
    const cards = v.board.map((c, i) => {
      const cls = ['icard', c.r ? 'rev ' + c.r : '', c.r && c.w === lastW ? 'flip' : '', 'd' + (i % 5), !c.r && c.k ? 'key ' + c.k : '', can && !c.r ? 'can' : '', pState.pin === i ? 'mine' : ''].join(' ');
      return `<button class="${cls}" data-ic="${i}" ${can && !c.r ? '' : 'tabindex="-1"'}>${c.r ? IICON[c.r] : ''}<span class="iw${c.w.length > 9 ? ' long' : ''}">${esc(c.w)}</span>${pins[i] ? `<span class="ipins">${pins[i].map(esc).join(', ')}</span>` : ''}${!c.r && c.k === 'taupe' ? '<span class="itag">TAUPE</span>' : ''}</button>`;
    }).join('');
    const bar = t => `<i class="ibar ${t}"><i style="width:${(v.remain[t] / (v.board.filter(c => c.k === t || c.r === t).length || 9)) * 100}%"></i></i>`;
    // Qui doit jouer, en clair : le chef qui cherche son indice, ou les agents qui retournent les cartes
    const chefN = v.chef[v.turn] >= 0 && v.pl[v.chef[v.turn]] ? esc(v.pl[v.chef[v.turn]].n) : 'le chef';
    const agents = v.pl.map((p, i) => v.team[i] === v.turn && i !== v.chef[v.turn] ? esc(p.n) : '').filter(Boolean).join(', ');
    const meNow = myTeam === v.turn && (v.ph === 'clue' ? chef : (!chef || solo));
    const who = v.ph === 'clue' ? (meNow ? '👉 <b>C’est à TOI</b> de donner l’indice !' : `🕵️ ${chefN} (chef) prépare l’indice…`)
      : (meNow ? '👉 <b>C’est à TOI</b> de retourner les cartes !' : `🔎 ${agents || 'les agents'} cherche${agents.includes(',') ? 'nt' : ''} les cartes…`);
    const banner = v.ph === 'over' ? '' : `<div class="iturn ${v.turn} ${newTurn ? 'pop' : ''} ${meNow ? 'menow' : ''}"><span class="idot"></span><span>Réseau <b>${IN[v.turn]}</b></span><span class="iwho">${who}</span></div>`;
    const score = `${banner}<div class="iscore ${newClue ? 'newclue' : ''}"><span class="v">Vert <b>${v.remain.vert}</b>${bar('vert')}</span><span class="clue">${v.clue ? `« ${esc(v.clue.w)} » <b>${v.clue.n === 0 ? '∞' : v.clue.n}</b>${v.ph === 'guess' ? ` <small>${v.left > 20 ? '' : v.left + ' essai' + (v.left > 1 ? 's' : '')}</small>` : ''}` : v.ph === 'over' ? 'Fin' : 'En attente de l’indice…'}</span><span class="r">Rouge <b>${v.remain.rouge}</b>${bar('rouge')}</span></div>`;
    let act = '';
    // Chef : la case de l'indice juste sous le bandeau, bien visible
    const cform = v.ph === 'clue' && chef && myTeam === v.turn ? `<form id="icform" class="icform ibig"><label for="icw">✍️ Ton indice (un seul mot)</label><input id="icw" maxlength="24" autocomplete="off" placeholder="Ex. : Mer" aria-label="Indice"><label for="icn">Nombre de mots</label><select id="icn" aria-label="Nombre">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<option value="${n}">${n === 0 ? '0 (∞)' : n}</option>`).join('')}</select><button class="go">Donner l’indice</button></form>` : '';
    if (can && v.guessed > 0) act = `<button class="go alt" id="istop">Terminer notre tour</button>`;
    const role = myTeam ? `<p class="irole ${myTeam}">Tu es ${chef ? 'chef' : 'agent'} du réseau ${IN[myTeam]}${chef ? ' : tu vois la carte secrète (cartes vertes, rouges, beiges et la Taupe noire).' : '.'}${chef && solo ? ' Tu es seul dans ton réseau : tu peux aussi retourner les cartes.' : ''}</p>` : '';
    return `${score}${cform}${role}<div class="igrid ${dealNow ? 'deal' : ''} ${chef ? 'chefv' : ''} ${v.ph === 'guess' ? 'guess ' + v.turn : ''}">${cards}</div><div class="pact">${act}</div>`;
  },
  myTurn: v => { if (me < 0 || !['clue', 'guess'].includes(v.ph)) return false; const t = v.team[me], chef = v.chef[t] === me, solo = v.solo && t && v.solo[t]; return t === v.turn && (v.ph === 'clue' ? chef : (!chef || solo)); },
  after: v => {
    if (!v || v.ph === 'setup' || v.ph === 'over' || me < 0) return;
    const myTeam = v.team[me], chef = v.chef[myTeam] === me, solo = v.solo && myTeam && v.solo[myTeam];
    const meNow = myTeam === v.turn && (v.ph === 'clue' ? chef : v.ph === 'guess' && (!chef || solo));
    const k = meNow ? v.turn + v.ph + ':' + v.hn : '';
    if (k && k !== iSeen.me && !(iSeen.me || '').startsWith(v.turn + v.ph)) {
      if (!reduce) { const b = document.createElement('div'); b.className = 'iyourturn'; b.textContent = v.ph === 'clue' ? 'À toi : donne l’indice !' : 'À toi de chercher !'; document.body.appendChild(b); setTimeout(() => b.remove(), 1700); }
      if (navigator.vibrate) try { navigator.vibrate([80, 40, 80]); } catch (e) {}
    }
    iSeen.me = k;
  },
  click: t => {
    if (t.dataset.iteam) return send({ a: 'team', t: t.dataset.iteam });
    if (t.id === 'ichef') return send({ a: 'chef' });
    if (t.id === 'ishuffle') return send({ a: 'shuffle' });
    if (t.id === 'igo') return send({ a: 'go' });
    if (t.id === 'istop') return send({ a: 'stop' });
    if (t.dataset.ic != null && t.classList.contains('can')) {
      const i = +t.dataset.ic;
      if (pState.pin === i) { pState.pin = null; return send({ a: 'reveal', i }); }
      pState.pin = i; send({ a: 'pin', i }); return renderParty();
    }
  },
  submit: f => { if (f.id === 'icform') { const w = clean($('#icw').value.trim(), 24); if (!w) return; if (/\s/.test(w)) { $('#psub').textContent = 'Un seul mot, sans espace !'; return; } send({ a: 'clue', w, n: +$('#icn').value }); } },
};
