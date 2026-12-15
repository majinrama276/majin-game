// =====================================================================
// Moon : affichage du jeu de loups-garous
// =====================================================================
const MROLES = {
  tueur: { n: 'Tueur', d: 'Chaque nuit, avec les autres Tueurs, choisis une victime. Le jour, fais-toi passer pour un habitant.' },
  habitant: { n: 'Habitant', d: 'Aucun pouvoir. Débats, observe et vote pour démasquer les Tueurs.' },
  oeil: { n: 'L’Œil', d: 'Chaque nuit, découvre si un joueur est un Tueur ou non.' },
  mage: { n: 'Mage', d: 'Deux potions, une fois chacune : la vie sauve la victime des Tueurs, la mort élimine un joueur.' },
  policier: { n: 'Policier', d: 'Quand tu meurs, tu tires sur un joueur de ton choix et tu l’emportes.' },
  valentin: { n: 'Valentin', d: 'La première nuit, désigne deux amoureux. Si l’un meurt, l’autre meurt de chagrin.' },
  garcon: { n: 'Petit garçon', d: 'La nuit, tu espionnes les Tueurs : tu lis leur chat et vois leurs choix, sans savoir qui ils sont.' },
  echangeur: { n: 'Échangeur', d: 'La première nuit, tu peux échanger ta carte avec celle d’un joueur. Il devient Habitant.' },
};
const C1 = '#f3e9c6';
const EMBLEM = {
  tueur: `<path d="M100 140 L112 200 L100 214 L88 200 Z" fill="#c9d2ff" stroke="${C1}" stroke-width="2"/><rect x="80" y="212" width="40" height="8" rx="3" fill="#3a3346" stroke="${C1}" stroke-width="2"/><rect x="95" y="220" width="10" height="20" rx="3" fill="#5a1a2e" stroke="${C1}" stroke-width="2"/><path d="M100 150 V200" stroke="#7a86b8" stroke-width="2"/><circle cx="120" cy="170" r="4" fill="#ff4d5e"/><circle cx="126" cy="184" r="3" fill="#ff4d5e"/>`,
  habitant: `<path d="M64 186 L100 150 L136 186 Z" fill="#7a3b2a" stroke="${C1}" stroke-width="3"/><rect x="72" y="186" width="56" height="44" fill="#2f2a3a" stroke="${C1}" stroke-width="3"/><rect x="92" y="204" width="16" height="26" fill="#f2c14e"/><rect x="78" y="194" width="10" height="10" fill="#f2c14e"/>`,
  oeil: `<path d="M52 192 Q100 146 148 192 Q100 238 52 192 Z" fill="#1d2a52" stroke="${C1}" stroke-width="3"/><circle cx="100" cy="192" r="19" fill="#8fd3ff"/><circle cx="100" cy="192" r="8" fill="#0b1430"/><circle cx="94" cy="186" r="3" fill="#fff"/><path d="M100 140 v-12 M68 150 l-8 -9 M132 150 l8 -9" stroke="${C1}" stroke-width="3" stroke-linecap="round"/>`,
  mage: `<path d="M100 132 L130 196 H70 Z" fill="#3b2a6b" stroke="${C1}" stroke-width="3"/><path d="M62 196 H138" stroke="${C1}" stroke-width="4" stroke-linecap="round"/><path d="M96 160 l4 -8 l4 8 l8 1 l-6 6 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -6 Z" fill="#ffd25a"/><circle cx="80" cy="222" r="12" fill="#7be0a0" stroke="${C1}" stroke-width="2"/><circle cx="120" cy="222" r="12" fill="#b33a5a" stroke="${C1}" stroke-width="2"/><rect x="76" y="204" width="8" height="8" fill="${C1}"/><rect x="116" y="204" width="8" height="8" fill="${C1}"/>`,
  policier: `<path d="M100 144 l12 22 l24 4 l-17 17 l4 24 l-23 -11 l-23 11 l4 -24 l-17 -17 l24 -4 Z" fill="#f2c14e" stroke="${C1}" stroke-width="3"/><circle cx="100" cy="186" r="12" fill="#2b4a7a" stroke="${C1}" stroke-width="2"/><path d="M80 232 H120" stroke="${C1}" stroke-width="3" stroke-linecap="round"/>`,
  valentin: `<path d="M100 236 C60 206 56 172 78 162 C90 157 98 164 100 172 C102 164 110 157 122 162 C144 172 140 206 100 236 Z" fill="#d7263d" stroke="${C1}" stroke-width="3"/><path d="M56 150 L140 214" stroke="${C1}" stroke-width="3"/><path d="M140 214 l-12 -2 l6 -8 Z" fill="${C1}"/><path d="M56 150 l4 12 M56 150 l12 2" stroke="${C1}" stroke-width="3"/>`,
  garcon: `<circle cx="100" cy="170" r="22" fill="#e7c9a0" stroke="${C1}" stroke-width="3"/><path d="M78 164 Q100 136 122 164 Z" fill="#7a3b2a"/><circle cx="92" cy="172" r="3" fill="#0b1430"/><circle cx="108" cy="172" r="3" fill="#0b1430"/><path d="M70 236 Q100 196 130 236 Z" fill="#2b4a7a" stroke="${C1}" stroke-width="3"/><path d="M120 196 h22 v14 h-22 Z" fill="#0d1330" stroke="${C1}" stroke-width="2"/><circle cx="131" cy="203" r="4" fill="#8fd3ff"/>`,
  echangeur: `<rect x="58" y="150" width="40" height="58" rx="6" fill="#24386b" stroke="${C1}" stroke-width="3" transform="rotate(-12 78 179)"/><rect x="102" y="160" width="40" height="58" rx="6" fill="#5a2a40" stroke="${C1}" stroke-width="3" transform="rotate(12 122 189)"/><path d="M72 230 Q100 250 128 230" fill="none" stroke="#ffd25a" stroke-width="4"/><path d="M128 230 l-12 0 l8 -9 Z M72 230 l12 0 l-8 -9 Z" fill="#ffd25a"/>`,
};
// Carte d'un rôle : forêt sous la pleine lune, emblème et nom
function moonCard(role, cls = '') {
  const r = MROLES[role];
  const name = r ? r.n : 'Moon';
  const wolf = role === 'tueur';
  return `<svg class="mcard ${cls}" viewBox="0 0 200 300" role="img" aria-label="Carte ${esc(name)}">
    <defs><linearGradient id="sky-${role}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wolf ? '#2a0f24' : '#0b1430'}"/><stop offset="1" stop-color="${wolf ? '#5a1a2e' : '#24386b'}"/></linearGradient>
    <radialGradient id="glow-${role}"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs>
    <rect width="200" height="300" rx="16" fill="url(#sky-${role})"/>
    <circle cx="100" cy="78" r="58" fill="url(#glow-${role})"/>
    <circle cx="100" cy="78" r="34" fill="#f3e9c6"/><circle cx="90" cy="70" r="6" fill="#e2d5a8"/><circle cx="110" cy="88" r="4" fill="#e2d5a8"/>
    <path d="M0 150 L18 112 L36 150 Z M26 150 L46 100 L66 150 Z M134 150 L154 104 L174 150 Z M160 150 L182 116 L200 150 Z" fill="#0f2a22" opacity=".85"/>
    <path d="M0 162 L14 128 L28 162 Z M150 162 L170 122 L190 162 Z M176 162 L192 134 L208 162 Z" fill="#0a1f19"/>
    ${r ? EMBLEM[role] : '<text x="100" y="205" text-anchor="middle" font-family="Alfa Slab One,Georgia,serif" font-size="34" fill="#f3e9c6">Moon</text>'}
    <rect x="16" y="250" width="168" height="36" rx="10" fill="${wolf ? '#d7263d' : '#f3e9c6'}"/>
    <text x="100" y="275" text-anchor="middle" font-family="Alfa Slab One,Georgia,serif" font-size="22" font-weight="700" fill="${wolf ? '#fff' : '#0b1430'}">${esc(name)}</text>
    <rect x="3" y="3" width="194" height="294" rx="14" fill="none" stroke="#f3e9c6" stroke-opacity=".5" stroke-width="2"/>
  </svg>`;
}

let mSel = -1, mShow = false, mTab = 'village', mLastPh = '';

let mPair = [];
function mTargets() {
  const v = V, i = me, p = v.pl[i];
  if (!p) return [];
  const alive = v.pl.map((q, j) => j).filter(j => v.pl[j].a);
  const role = v.my && v.my.role;
  if (v.ph === 'setup' && p.a && !v.my.done) {
    if (role === 'echangeur') return alive.filter(j => j !== i);
    if (role === 'valentin') return alive;
  }
  if (v.ph === 'night' && p.a) {
    if (role === 'tueur') return alive.filter(j => v.pl[j].r !== 'tueur');
    if (role === 'oeil' && v.my.pick < 0) return alive.filter(j => j !== i);
  }
  if (v.ph === 'mage' && role === 'mage' && p.a && v.my.death) return alive.filter(j => j !== i);
  if (v.ph === 'elect' && p.a && v.my.vote == null) return alive;
  if (v.ph === 'vote' && p.a && v.my.vote == null) return (v.cands || []).filter(j => j !== i);
  if ((v.ph === 'trap' || v.ph === 'succ') && v.actor === i) return alive.filter(j => j !== i);
  return [];
}
function mVerb() {
  const role = V.my && V.my.role;
  if (V.ph === 'setup') return role === 'echangeur' ? 'Échanger avec' : 'Lier';
  if (V.ph === 'night') return role === 'tueur' ? 'Tuer' : 'Observer';
  if (V.ph === 'mage') return 'Empoisonner';
  if (V.ph === 'elect') return 'Élire';
  if (V.ph === 'vote') return 'Voter contre';
  if (V.ph === 'trap') return 'Tirer sur';
  if (V.ph === 'succ') return 'Nommer Chef';
  return 'Choisir';
}
function mTitle() {
  const v = V, role = v.my && v.my.role, p = v.pl[me], dead = p && !p.a;
  if (v.ph === 'over') return [{ village: 'Le village gagne !', tueurs: 'Les Tueurs gagnent !', amoureux: 'Les amoureux gagnent !' }[v.winner] || 'Fin de la partie', 'Voici les rôles de chacun.'];
  if (v.ph === 'setup') {
    if (p && p.a && role === 'echangeur') return ['Nuit 1', v.my.done ? 'C’est fait. Attends la suite.' : 'Échange ta carte avec un joueur, ou garde-la.'];
    if (p && p.a && role === 'valentin') return ['Nuit 1', v.my.done ? 'Les amoureux sont liés.' : 'Choisis deux amoureux.'];
    return ['Nuit 1', 'Le village s’endort… Certains s’agitent dans l’ombre.'];
  }
  if (v.ph === 'night') {
    if (!p) return [`Nuit ${v.night}`, 'Le village dort.'];
    if (dead) return [`Nuit ${v.night}`, 'Tu es mort : observe en silence.'];
    if (role === 'tueur') return [`Nuit ${v.night}`, 'Choisis la victime avec les autres Tueurs.'];
    if (role === 'oeil') return [`Nuit ${v.night}`, v.my.pick >= 0 ? 'Vision reçue. Attends le jour.' : 'Choisis un joueur à observer.'];
    if (role === 'garcon') return [`Nuit ${v.night}`, 'Tu espionnes les Tueurs… sans te faire voir.'];
    return [`Nuit ${v.night}`, 'Le village dort… Ferme les yeux.'];
  }
  if (v.ph === 'mage') return [`Nuit ${v.night}`, role === 'mage' && p.a ? (v.my.victim >= 0 ? `Les Tueurs ont attaqué ${v.pl[v.my.victim].n}.` : 'Personne n’a été attaqué.') + ' Utilise tes potions ?' : 'La nuit s’achève…'];
  if (v.ph === 'elect') return [`Jour ${v.day}`, 'Élection du Chef : sa voix comptera double.'];
  if (v.ph === 'debate') return [`Jour ${v.day}`, 'Débat : qui sont les Tueurs ?'];
  if (v.ph === 'vote') return [`Jour ${v.day}`, v.revote ? 'Égalité : nouveau vote.' : 'Vote : qui le village élimine-t-il ?'];
  if (v.ph === 'trap') return [`Jour ${v.day}`, v.actor === me ? 'Tu es le Policier : tire sur quelqu’un.' : `${v.pl[v.actor].n} était le Policier…`];
  if (v.ph === 'succ') return [`Jour ${v.day}`, v.actor === me ? 'Choisis le nouveau Chef.' : `${v.pl[v.actor].n} choisit le nouveau Chef…`];
  return ['Moon', ''];
}

function renderMoon() {
  const v = V;
  document.body.classList.add('moon');
  $('#moonview').hidden = false;
  $('#gamename').textContent = 'Moon';
  if (v.ph !== mLastPh) { mSel = -1; mPair = []; mLastPh = v.ph; }
  const p = v.pl[me], role = v.my && v.my.role;
  const [t1, t2] = mTitle();
  $('#mphase').textContent = t1; $('#msub').textContent = t2;
  $('#moonview').classList.toggle('day', ['elect', 'debate', 'vote', 'trap', 'succ'].includes(v.ph));
  // Ma carte
  $('#mycard').innerHTML = role && (mShow || v.ph === 'over') ? moonCard(role) : moonCard('', 'back');
  $('#mreveal').textContent = mShow ? 'Cacher ma carte' : 'Voir ma carte';
  $('#mreveal').hidden = !role || v.ph === 'over';
  $('#mrole').textContent = role && (mShow || v.ph === 'over') ? MROLES[role].d : (p ? 'Ta carte est cachée. Touche « Voir ma carte » à l’abri des regards.' : 'Tu regardes la partie : tu joueras à la prochaine manche.');
  const extra = [];
  if (p && !p.a) extra.push('Tu es mort.');
  if (role === 'mage') extra.push(`Potion de vie : ${v.my.life ? 'oui' : 'utilisée'} · Potion de mort : ${v.my.death ? 'oui' : 'utilisée'}`);
  if (me >= 0 && v.doyen === me) extra.push('Tu es le Chef (voix double).');
  if (v.my && v.my.note) extra.push(v.my.note);
  $('#mextra').textContent = extra.join(' ');
  // Joueurs
  const targets = mTargets();
  const seen = (v.my && v.my.seen) || {}, pack = (v.my && v.my.pack) || {};
  const packCount = {}; Object.values(pack).forEach(t => { if (t != null) packCount[t] = (packCount[t] || 0) + 1; });
  ((v.my && v.my.spy) || []).forEach(t => { packCount[t] = (packCount[t] || 0) + 1; });
  const tally = v.tally || {};
  $('#mplayers').innerHTML = v.pl.map((q, i) => {
    const tags = [];
    if (i === me) tags.push('<b class="tg me">toi</b>');
    if (v.doyen === i) tags.push('<b class="tg dy">★ Chef</b>');
    if (v.my && v.my.lover === i) tags.push('<b class="tg lv">♥ amoureux</b>');
    if (q.r && MROLES[q.r]) tags.push(`<b class="tg ${q.r === 'tueur' ? 'wf' : ''}">${MROLES[q.r].n}</b>`);
    if (seen[i] === 1 && q.a) tags.push('<b class="tg wf">Tueur !</b>');
    if (seen[i] === 0 && q.a) tags.push('<b class="tg ok">Innocent</b>');
    if (packCount[i]) tags.push(`<b class="tg wf">${packCount[i]} 🗡</b>`);
    if (tally[i]) tags.push(`<b class="tg vt">${tally[i]} voix</b>`);
    if (v.ph === 'debate' && q.a && q.rd) tags.push('<b class="tg ok">prêt</b>');
    if ((v.ph === 'vote' || v.ph === 'elect') && q.a && q.vt) tags.push('<b class="tg">a voté</b>');
    const can = targets.includes(i);
    return `<button class="mp ${q.a ? '' : 'dead'} ${can ? 'can' : ''} ${mSel === i || mPair.includes(i) ? 'sel' : ''}" data-mp="${i}" ${can ? '' : 'tabindex="-1"'}>
      <span class="av">${esc((q.n || '?').replace(/^Robot /, '').slice(0, 1).toUpperCase())}</span>
      <span class="mn">${esc(q.n)}</span><span class="tags">${tags.join('')}</span></button>`;
  }).join('');
  // Actions
  let act = '';
  if (v.ph === 'setup' && role === 'valentin' && targets.length) act = `<button class="go" id="mlove" ${mPair.length === 2 ? '' : 'disabled'}>${mPair.length === 2 ? esc(`Lier ${v.pl[mPair[0]].n} et ${v.pl[mPair[1]].n}`) : `Touche deux joueurs (${mPair.length}/2)`}</button>`;
  else if (v.ph === 'setup' && role === 'echangeur' && targets.length) act = `<div class="row2"><button class="go" id="mok" ${mSel >= 0 ? '' : 'disabled'}>${mSel >= 0 ? esc(`Échanger avec ${v.pl[mSel].n}`) : 'Touche un joueur'}</button><button class="go alt" id="mkeep">Garder ma carte</button></div>`;
  else if (v.ph === 'mage' && role === 'mage' && p.a) act = `${v.my.life && v.my.victim >= 0 ? `<label class="mchk"><input type="checkbox" id="mlife"> Potion de vie : sauver ${esc(v.pl[v.my.victim].n)}</label>` : ''}${v.my.death ? `<p class="mhint">Potion de mort : ${mSel >= 0 ? esc(`empoisonner ${v.pl[mSel].n}`) + ' (touche-le encore pour annuler)' : 'touche un joueur si tu veux l’empoisonner'}</p>` : ''}<button class="go" id="mmage">Valider</button>`;
  else if (targets.length) act = `<button class="go" id="mok" ${mSel >= 0 && targets.includes(mSel) ? '' : 'disabled'}>${mSel >= 0 ? esc(`${mVerb()} ${v.pl[mSel].n}`) : 'Touche un joueur'}</button>`;
  else if (v.ph === 'debate' && p && p.a) act = `<button class="go ${v.pl[me].rd ? 'alt' : ''}" id="mready">${v.pl[me].rd ? 'Prêt ✓ (annuler)' : 'Je suis prêt à voter'}</button>`;
  else if (v.ph === 'over' && v.set && v.set.next > 0) act = `<p class="pnext">Manche ${v.set.n + 1} / ${v.set.of} dans quelques secondes, avec de nouveaux rôles…</p>`;
  else if (v.ph === 'over') act = `<div class="row2">${isOwner ? '<button class="go" id="magain">Rejouer</button>' : '<p>En attente de l’hôte pour rejouer…</p>'}<button class="go alt" id="mmenu">Menu</button></div>`;
  $('#mactions').innerHTML = act;
  $('#mlog').innerHTML = v.log.map(l => `<li>${esc(l)}</li>`).join('');
  // Chat : onglets selon le rôle et l'état
  const tabs = [['village', 'Village']];
  if ((role === 'tueur' || (role === 'garcon' && p && p.a)) && v.ph !== 'over') tabs.push(['meute', role === 'garcon' ? 'Tueurs (espion)' : 'Tueurs']);
  if (p && !p.a && v.ph !== 'over') tabs.push(['morts', 'Morts']);
  if (!tabs.some(t => t[0] === mTab)) mTab = tabs[0][0];
  $('#mtabs').innerHTML = tabs.map(([k, n]) => `<button class="mtab ${k === mTab ? 'on' : ''}" data-mt="${k}">${n}</button>`).join('');
  renderMoonChat();
  renderMoonTime();
}
function renderMoonChat() {
  const box = $('#mchatlist');
  if (!box) return;
  const list = chatLog.filter(m => (m.ch || 'village') === mTab);
  box.innerHTML = list.map(m => `<li class="${m.mine ? 'mine' : ''}"><b>${esc(m.n)}</b> ${esc(m.t)}</li>`).join('') || '<li class="empty">Pas encore de message.</li>';
  box.scrollTop = box.scrollHeight;
  const p = V && V.pl[me];
  const spy = mTab === 'meute' && V && V.my && V.my.role === 'garcon';
  const mute = V && V.ph !== 'over' && ((mTab === 'village' && p && !p.a) || spy);
  $('#mchatin').disabled = !!mute;
  $('#mchatin').placeholder = spy ? 'Tu ne peux que lire, chut…' : mute ? 'Les morts ne parlent plus au village' : mTab === 'meute' ? 'Message secret aux Tueurs…' : 'Écris au village…';
}
function renderMoonTime() {
  const l = left();
  $('#mtimer').textContent = l == null ? '' : Math.ceil(l / 1000) + ' s';
  $('#mtimer').classList.toggle('hot', l != null && l < 10000);
}
function leaveMoonView() { document.body.classList.remove('moon'); $('#moonview').hidden = true; mShow = false; mLastPh = ''; }

$('#moonview').addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.mp != null) {
    const i = +t.dataset.mp;
    if (!mTargets().includes(i)) return;
    if (V.ph === 'setup' && V.my.role === 'valentin') { const k = mPair.indexOf(i); if (k >= 0) mPair.splice(k, 1); else { mPair.push(i); if (mPair.length > 2) mPair.shift(); } }
    else if (V.ph === 'mage') mSel = mSel === i ? -1 : i;
    else mSel = i;
    return renderMoon();
  }
  if (t.id === 'mlove' && mPair.length === 2) { send({ a: 'love', ids: mPair.slice() }); mPair = []; return; }
  if (t.id === 'mkeep') return send({ a: 'swap', id: -1 });
  if (t.id === 'mmage') { send({ a: 'mage', save: !!($('#mlife') && $('#mlife').checked), id: mSel }); mSel = -1; return; }
  if (t.id === 'mok' && mSel >= 0) { const ph = V.ph; send({ a: ph === 'vote' || ph === 'elect' ? 'vote' : ph === 'setup' ? 'swap' : 'target', id: mSel }); mSel = -1; return; }
  if (t.id === 'mready') return send({ a: 'ready', on: !V.pl[me].rd });
  if (t.id === 'mreveal') { mShow = !mShow; return renderMoon(); }
  if (t.dataset.mt) { mTab = t.dataset.mt; return renderMoon(); }
  if (t.id === 'magain') return wsSend({ t: 'start' });
  if (t.id === 'mmenu') { leaveRoom(); leaveMoonView(); V = null; return openHome(); }
});
$('#mchatform').addEventListener('submit', e => {
  e.preventDefault();
  const t = clean($('#mchatin').value.trim(), 160);
  if (!t) return;
  $('#mchatin').value = '';
  wsSend({ t: 'chat', text: t, ch: mTab });
});
