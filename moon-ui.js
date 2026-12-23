// =====================================================================
// Moon : affichage du jeu de loups-garous
// =====================================================================
const MROLES = {
  tueur: { n: 'Tueur', d: 'Chaque nuit, avec les autres Tueurs, choisis une victime. Le jour, fais-toi passer pour un habitant.' },
  habitant: { n: 'Habitant', d: 'Aucun pouvoir. Débats, observe et vote pour démasquer les Tueurs.' },
  oeil: { n: 'L’Œil', d: 'Une fois par nuit, regarde la carte de n’importe quel joueur et découvre son rôle exact. Le pouvoir revient la nuit suivante.' },
  mage: { n: 'Mage', d: 'Deux potions, une fois chacune : la vie sauve la victime des Tueurs, la mort élimine un joueur.' },
  policier: { n: 'Policier', d: 'Quand tu meurs, tu tires sur un joueur de ton choix et tu l’emportes.' },
  valentin: { n: 'Valentin', d: 'La première nuit, désigne deux amoureux. Si l’un meurt, l’autre meurt de chagrin.' },
  garcon: { n: 'Petit garçon', d: 'La nuit, tu espionnes les Tueurs : tu lis leur chat et vois leurs choix, sans savoir qui ils sont.' },
  echangeur: { n: 'Échangeur', d: 'La première nuit, tu peux échanger ta carte avec celle d’un joueur. Il devient Habitant.' },
  elu: { n: 'L’Élu', d: 'Si le village t’élimine au tout premier vote, tu gagnes seul ! Sinon, tu deviens un simple Habitant. Fais-toi soupçonner…' },
  traitre: { n: 'Traître', d: 'Tu chasses avec les Tueurs (ils te croient l’un des leurs), mais tu joues pour toi : une nuit sur deux, tu peux éliminer un Tueur en secret. Tu gagnes si tu es le dernier Tueur et qu’il ne reste qu’un joueur avec toi.' },
  orphelin: { n: 'Orphelin', d: 'La première nuit, choisis un protecteur. Tant qu’il vit, tu es du village. S’il meurt, tu rejoins les Tueurs.' },
  hypno: { n: 'Hypnotiseur', d: 'Chaque nuit, hypnotise deux joueurs. Tu gagnes seul quand tous les vivants sont sous ton charme.' },
  chien: { n: 'Chien de garde', d: 'Chaque matin, tu aboies si l’un de tes deux voisins vivants est un Tueur. Tout le village l’entend.' },
  flaireur: { n: 'Flaireur', d: 'Chaque nuit, flaire un joueur et ses deux voisins : tu sais s’il y a un Tueur parmi eux. Si tu ne sens rien, tu perds ton flair.' },
  jumeau: { n: 'Jumeau', d: 'Vous êtes deux Jumeaux : vous vous connaissez dès le début et avez votre chat secret.' },
  perroquet: { n: 'Perroquet', d: 'Chaque nuit, découvre le rôle exact d’un joueur… mais au matin, tu le cries au village, sans dire de qui il s’agit.' },
};
const MOPT = ['oeil', 'mage', 'policier', 'valentin', 'garcon', 'echangeur', 'chien', 'flaireur', 'perroquet', 'orphelin', 'jumeau', 'elu', 'hypno', 'traitre'];
const MWOLF = r => r === 'tueur' || r === 'traitre';
const C1 = '#f3e9c6';
const EMBLEM = {
  tueur: `<path d="M100 140 L112 200 L100 214 L88 200 Z" fill="#c9d2ff" stroke="${C1}" stroke-width="2"/><rect x="80" y="212" width="40" height="8" rx="3" fill="#3a3346" stroke="${C1}" stroke-width="2"/><rect x="95" y="220" width="10" height="20" rx="3" fill="#5a1a2e" stroke="${C1}" stroke-width="2"/><path d="M100 150 V200" stroke="#7a86b8" stroke-width="2"/><circle cx="120" cy="170" r="4" fill="#ff4d5e"/><circle cx="126" cy="184" r="3" fill="#ff4d5e"/>`,
  habitant: `<path d="M64 186 L100 150 L136 186 Z" fill="#7a3b2a" stroke="${C1}" stroke-width="3"/><rect x="72" y="186" width="56" height="44" fill="#2f2a3a" stroke="${C1}" stroke-width="3"/><rect x="92" y="204" width="16" height="26" fill="#f2c14e"/><rect x="78" y="194" width="10" height="10" fill="#f2c14e"/>`,
  oeil: `<path d="M52 192 Q100 146 148 192 Q100 238 52 192 Z" fill="#1d2a52" stroke="${C1}" stroke-width="3"/><circle cx="100" cy="192" r="19" fill="#8fd3ff"/><circle cx="100" cy="192" r="8" fill="#0b1430"/><circle cx="94" cy="186" r="3" fill="#fff"/><path d="M100 140 v-12 M68 150 l-8 -9 M132 150 l8 -9" stroke="${C1}" stroke-width="3" stroke-linecap="round"/>`,
  mage: `<path d="M100 132 L130 196 H70 Z" fill="#3b2a6b" stroke="${C1}" stroke-width="3"/><path d="M62 196 H138" stroke="${C1}" stroke-width="4" stroke-linecap="round"/><path d="M96 160 l4 -8 l4 8 l8 1 l-6 6 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -6 Z" fill="#ffd25a"/><circle cx="80" cy="222" r="12" fill="#7be0a0" stroke="${C1}" stroke-width="2"/><circle cx="120" cy="222" r="12" fill="#b33a5a" stroke="${C1}" stroke-width="2"/><rect x="76" y="204" width="8" height="8" fill="${C1}"/><rect x="116" y="204" width="8" height="8" fill="${C1}"/>`,
  policier: `<path d="M100 144 l12 22 l24 4 l-17 17 l4 24 l-23 -11 l-23 11 l4 -24 l-17 -17 l24 -4 Z" fill="#f2c14e" stroke="${C1}" stroke-width="3"/><circle cx="100" cy="186" r="12" fill="#2b4a7a" stroke="${C1}" stroke-width="2"/><path d="M80 232 H120" stroke="${C1}" stroke-width="3" stroke-linecap="round"/>`,
  valentin: `<path d="M100 236 C60 206 56 172 78 162 C90 157 98 164 100 172 C102 164 110 157 122 162 C144 172 140 206 100 236 Z" fill="#d7263d" stroke="${C1}" stroke-width="3"/><path d="M56 150 L140 214" stroke="${C1}" stroke-width="3"/><path d="M140 214 l-12 -2 l6 -8 Z" fill="${C1}"/><path d="M56 150 l4 12 M56 150 l12 2" stroke="${C1}" stroke-width="3"/>`,
  garcon: `<circle cx="100" cy="170" r="22" fill="#e7c9a0" stroke="${C1}" stroke-width="3"/><path d="M78 164 Q100 136 122 164 Z" fill="#7a3b2a"/><circle cx="92" cy="172" r="3" fill="#0b1430"/><circle cx="108" cy="172" r="3" fill="#0b1430"/><path d="M70 236 Q100 196 130 236 Z" fill="#2b4a7a" stroke="${C1}" stroke-width="3"/><path d="M120 196 h22 v14 h-22 Z" fill="#0d1330" stroke="${C1}" stroke-width="2"/><circle cx="131" cy="203" r="4" fill="#8fd3ff"/>`,
  elu: `<circle cx="100" cy="186" r="30" fill="#fff6d8" opacity=".25"/><ellipse cx="100" cy="150" rx="26" ry="7" fill="none" stroke="#ffd25a" stroke-width="4"/><circle cx="100" cy="190" r="18" fill="#e7c9a0" stroke="${C1}" stroke-width="3"/><path d="M68 236 Q100 206 132 236 Z" fill="#f3e9c6" stroke="${C1}" stroke-width="3"/><path d="M70 196 Q50 180 58 160 Q72 176 82 186 Z M130 196 Q150 180 142 160 Q128 176 118 186 Z" fill="#cfe6ff" stroke="${C1}" stroke-width="2"/>`,
  traitre: `<path d="M100 140 L112 200 L100 214 L88 200 Z" fill="#c9d2ff" stroke="${C1}" stroke-width="2" transform="rotate(25 100 190)"/><path d="M100 140 L112 200 L100 214 L88 200 Z" fill="#9aa3c8" stroke="${C1}" stroke-width="2" transform="rotate(-25 100 190)"/><circle cx="100" cy="225" r="14" fill="#2a0f24" stroke="${C1}" stroke-width="2"/><path d="M92 222 q8 -8 16 0 M94 230 h12" stroke="#ff4d5e" stroke-width="3" fill="none"/>`,
  orphelin: `<circle cx="100" cy="176" r="18" fill="#e7c9a0" stroke="${C1}" stroke-width="3"/><path d="M82 170 Q90 150 100 158 Q110 148 118 170" fill="#6b4a2b"/><path d="M74 236 Q100 200 126 236 Z" fill="#5a6b3a" stroke="${C1}" stroke-width="3"/><path d="M134 150 l6 10 l-6 10 l-6 -10 Z" fill="#ff4d5e" opacity=".8"/><circle cx="93" cy="178" r="2.5" fill="#0b1430"/><circle cx="107" cy="178" r="2.5" fill="#0b1430"/>`,
  hypno: `<circle cx="100" cy="190" r="40" fill="#24386b" stroke="${C1}" stroke-width="3"/><path d="M100 190 m0 -32 a32 32 0 1 1 -1 0 M100 190 m0 -22 a22 22 0 1 0 1 0 M100 190 m0 -12 a12 12 0 1 1 -1 0" fill="none" stroke="#b98cff" stroke-width="4"/><circle cx="100" cy="190" r="4" fill="#fff6d8"/><path d="M100 150 V132" stroke="${C1}" stroke-width="2"/>`,
  chien: `<path d="M70 230 Q66 196 84 182 L80 160 L94 174 Q100 172 106 174 L120 160 L116 182 Q134 196 130 230 Z" fill="#a0702a" stroke="${C1}" stroke-width="3"/><circle cx="92" cy="196" r="3" fill="#0b1430"/><circle cx="108" cy="196" r="3" fill="#0b1430"/><ellipse cx="100" cy="210" rx="7" ry="5" fill="#2a1a10"/><path d="M140 176 q10 -6 14 -16 M142 190 q12 0 18 -6" stroke="#ffd25a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  flaireur: `<path d="M60 212 Q70 170 104 168 Q132 166 142 186 L160 190 L142 200 Q132 222 104 222 Q78 224 60 212 Z" fill="#c2562a" stroke="${C1}" stroke-width="3"/><path d="M84 172 L78 146 L98 168 Z" fill="#c2562a" stroke="${C1}" stroke-width="2"/><circle cx="118" cy="186" r="3" fill="#0b1430"/><circle cx="158" cy="192" r="4" fill="#0b1430"/><path d="M60 212 Q48 224 58 236" stroke="#fff6d8" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  jumeau: `<circle cx="80" cy="178" r="16" fill="#e7c9a0" stroke="${C1}" stroke-width="3"/><circle cx="120" cy="178" r="16" fill="#e7c9a0" stroke="${C1}" stroke-width="3"/><path d="M56 236 Q80 200 104 236 Z" fill="#2b4a7a" stroke="${C1}" stroke-width="3"/><path d="M96 236 Q120 200 144 236 Z" fill="#2b4a7a" stroke="${C1}" stroke-width="3"/><path d="M94 214 h12" stroke="#ffd25a" stroke-width="4" stroke-linecap="round"/>`,
  perroquet: `<path d="M84 236 Q70 200 86 172 Q100 150 122 160 Q134 168 128 182 Q140 186 134 196 Q118 196 112 206 Q108 226 96 240 Z" fill="#2fa35a" stroke="${C1}" stroke-width="3"/><path d="M122 160 Q144 162 140 182 Q132 176 126 178 Z" fill="#ffd25a" stroke="${C1}" stroke-width="2"/><circle cx="114" cy="170" r="3" fill="#0b1430"/><path d="M90 196 Q76 212 84 236" stroke="#d7263d" stroke-width="6" fill="none"/><path d="M146 150 q8 -4 10 -12 M150 162 q10 0 14 -6" stroke="#fff6d8" stroke-width="2" fill="none"/>`,
  echangeur: `<rect x="58" y="150" width="40" height="58" rx="6" fill="#24386b" stroke="${C1}" stroke-width="3" transform="rotate(-12 78 179)"/><rect x="102" y="160" width="40" height="58" rx="6" fill="#5a2a40" stroke="${C1}" stroke-width="3" transform="rotate(12 122 189)"/><path d="M72 230 Q100 250 128 230" fill="none" stroke="#ffd25a" stroke-width="4"/><path d="M128 230 l-12 0 l8 -9 Z M72 230 l12 0 l-8 -9 Z" fill="#ffd25a"/>`,
};
// Carte d'un rôle : forêt sous la pleine lune, emblème et nom
function moonCard(role, cls = '') {
  const r = MROLES[role];
  const name = r ? r.n : 'Moon';
  const wolf = MWOLF(role);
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
    if (role === 'orphelin') return alive.filter(j => j !== i);
  }
  if (v.ph === 'night' && p.a) {
    if (MWOLF(role) && mNightStep() === 'betray') return alive.filter(j => v.pl[j].r === 'tueur');
    if (MWOLF(role)) return alive.filter(j => !MWOLF(v.pl[j].r));
    if ((role === 'oeil' || role === 'perroquet') && v.my.pick < 0) return alive.filter(j => j !== i);
    if (role === 'flaireur' && v.my.pick === -1) return alive;
    if (role === 'hypno' && !v.my.hypDone) return alive.filter(j => j !== i && !(v.my.hyp || []).includes(j));
  }
  if (v.ph === 'mage' && role === 'mage' && p.a && v.my.death) return alive.filter(j => j !== i);
  if (v.ph === 'elect' && p.a && v.my.vote == null) return v.cands || alive;
  if (v.ph === 'vote' && p.a && v.my.vote == null) return (v.cands || []).filter(j => j !== i);
  if ((v.ph === 'trap' || v.ph === 'succ') && v.actor === i) return alive.filter(j => j !== i);
  return [];
}
// Le Traître : d'abord la victime avec la meute, puis (une nuit sur deux) la trahison
function mNightStep() { const m = V.my || {}; return m.role === 'traitre' && m.pack && m.pack[me] != null && m.betray === null ? 'betray' : ''; }
function mVerb() {
  const role = V.my && V.my.role;
  if (V.ph === 'setup') return role === 'echangeur' ? 'Échanger avec' : role === 'orphelin' ? 'Choisir comme protecteur' : 'Lier';
  if (V.ph === 'night') return mNightStep() === 'betray' ? 'Trahir' : MWOLF(role) ? 'Tuer' : role === 'flaireur' ? 'Flairer' : role === 'perroquet' ? 'Espionner' : 'Observer';
  if (V.ph === 'mage') return 'Empoisonner';
  if (V.ph === 'elect') return 'Élire Roi :';
  if (V.ph === 'vote') return 'Voter contre';
  if (V.ph === 'trap') return 'Tirer sur';
  if (V.ph === 'succ') return 'Nommer Roi';
  return 'Choisir';
}
function mTitle() {
  const v = V, role = v.my && v.my.role, p = v.pl[me], dead = p && !p.a;
  if (v.ph === 'over') return [{ village: 'Le village gagne !', tueurs: 'Les Tueurs gagnent !', amoureux: 'Les amoureux gagnent !', elu: 'L’Élu gagne seul !', traitre: 'Le Traître gagne seul !', hypno: 'L’Hypnotiseur gagne seul !' }[v.winner] || 'Fin de la partie', 'Voici les rôles de chacun.'];
  if (v.ph === 'setup') {
    if (p && p.a && role === 'echangeur') return ['Nuit 1', v.my.done ? 'C’est fait. Attends la suite.' : 'Échange ta carte avec un joueur, ou garde-la.'];
    if (p && p.a && role === 'valentin') return ['Nuit 1', v.my.done ? 'Les amoureux sont liés.' : 'Choisis deux amoureux.'];
    if (p && p.a && role === 'orphelin') return ['Nuit 1', v.my.done ? 'Ton protecteur est choisi.' : 'Choisis ton protecteur.'];
    return ['Nuit 1', 'Le village s’endort… Certains s’agitent dans l’ombre.'];
  }
  if (v.ph === 'night') {
    if (!p) return [`Nuit ${v.night}`, 'Le village dort.'];
    if (dead) return [`Nuit ${v.night}`, 'Tu es mort : observe en silence.'];
    if (mNightStep() === 'betray') return [`Nuit ${v.night}`, 'Nuit de trahison : élimine un Tueur en secret, ou épargne-les.'];
    if (MWOLF(role)) return [`Nuit ${v.night}`, 'Choisis la victime avec les autres Tueurs.'];
    if (role === 'hypno') return [`Nuit ${v.night}`, v.my.hypDone ? 'Tes victimes sont sous le charme. Attends le jour.' : 'Hypnotise deux joueurs.'];
    if (role === 'flaireur') return [`Nuit ${v.night}`, v.my.pick === -2 ? 'Tu as perdu ton flair.' : v.my.pick >= 0 ? 'Tu flaires… Réponse au matin.' : 'Choisis un joueur à flairer (avec ses deux voisins).'];
    if (role === 'perroquet') return [`Nuit ${v.night}`, v.my.pick >= 0 ? 'Tu connais son rôle… et tu vas le crier au matin !' : 'Choisis un joueur à espionner.'];
    if (role === 'oeil') return [`Nuit ${v.night}`, v.my.pick >= 0 ? 'Vision reçue. Attends le jour.' : 'Ton pouvoir est prêt : choisis la carte d’un joueur à regarder (tu verras son rôle exact).'];
    if (role === 'garcon') return [`Nuit ${v.night}`, 'Tu espionnes les Tueurs… sans te faire voir.'];
    return [`Nuit ${v.night}`, 'Le village dort… Ferme les yeux.'];
  }
  if (v.ph === 'mage') return [`Nuit ${v.night}`, role === 'mage' && p.a ? (v.my.victim >= 0 ? `Les Tueurs ont attaqué ${v.pl[v.my.victim].n}.` : 'Personne n’a été attaqué.') + ' Utilise tes potions ?' : 'La nuit s’achève…'];
  if (v.ph === 'elect') return [v.cands ? 'Élection du Roi · second tour' : 'Élection du Roi', v.cands ? `Vote pour ${mNames(v.cands, ' ou ')}.` : 'Qui doit porter la couronne ? Sa voix comptera double.'];
  if (v.ph === 'duel') return ['Élection du Roi · débat', `${mNames(v.cands)} sont à égalité : écoutez-les avant le second tour.`];
  if (v.ph === 'debate') return [`Jour ${v.day}`, 'Débat : qui sont les Tueurs ?'];
  if (v.ph === 'vote') return [`Jour ${v.day}`, v.revote ? 'Égalité : nouveau vote.' : 'Vote : qui le village élimine-t-il ?'];
  if (v.ph === 'trap') return [`Jour ${v.day}`, v.actor === me ? 'Tu es le Policier : tire sur quelqu’un.' : `${v.pl[v.actor].n} était le Policier…`];
  if (v.ph === 'succ') return [`Jour ${v.day}`, v.actor === me ? 'Choisis le nouveau Roi.' : `${v.pl[v.actor].n} choisit le nouveau Roi…`];
  return ['Moon', ''];
}

const mNames = (a, sep) => { const n = (a || []).map(i => V.pl[i].n); return n.length > 1 ? n.slice(0, -1).join(', ') + (sep || ' et ') + n[n.length - 1] : n[0] || ''; };
// Le moment de la partie, en gros : une couleur par moment, l'élection en or
function mMoment() {
  const v = V, al = v.pl.filter(q => q.a), voted = `${al.filter(q => q.vt).length} / ${al.length} votes`, ready = `${al.filter(q => q.rd).length} / ${al.length} prêts`;
  switch (v.ph) {
    case 'setup': case 'night': case 'mage': return ['🌙', `Nuit ${v.night}`, 'Le village dort, les rôles spéciaux agissent en secret.', ''];
    case 'elect': return v.cands ? ['👑', 'Second tour de l’élection', `${mNames(v.cands, ' contre ')} : un seul portera la couronne.`, voted] : ['👑', 'Élection du Roi', 'On ne vote contre personne ici : on choisit qui on veut comme Roi.', voted];
    case 'duel': return ['🎤', 'Débat des finalistes', `Égalité ! ${mNames(v.cands)} doivent convaincre le village.`, ready];
    case 'debate': return ['💬', 'Débat du village', 'Qui sont les Tueurs ? Parlez, puis passez au vote.', ready];
    case 'vote': return ['⚖️', v.revote ? 'Égalité : on revote' : 'Vote d’élimination', v.revote ? `Entre ${mNames(v.cands)}.` : 'Le joueur le plus désigné est éliminé.', voted];
    case 'trap': return ['🎯', 'Le tir du Policier', 'Avant de partir, il peut emporter quelqu’un.', ''];
    case 'succ': return ['👑', 'La couronne change de tête', 'Le Roi est mort : il désigne son successeur.', ''];
    default: return null;
  }
}
let mMomentKey = '';
function mSplash(cls, m) {
  const old = $('#msplash'); if (old) old.remove();
  if (reduce) return;
  const el = document.createElement('div'); el.id = 'msplash'; el.className = cls; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div><span>${m[0]}</span><b>${esc(m[1])}</b><small>${esc(m[2])}</small></div>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 2100);
}
function mBanner() {
  const v = V, m = mMoment(), box = $('#mbanner'), kind = ['setup', 'night', 'mage'].includes(v.ph) ? 'night' : v.ph;
  box.hidden = !m || kind === 'night'; // la nuit, le titre du haut suffit
  const mv = $('#moonview'); mv.className = mv.className.replace(/\bb-\w+/g, '').trim();
  mv.classList.add('b-' + kind); mv.classList.toggle('royal', ['elect', 'duel', 'succ'].includes(v.ph));
  if (!m) { mMomentKey = ''; return; }
  box.className = 'mbanner b-' + kind;
  box.innerHTML = `<span>${m[0]}</span><div><b>${esc(m[1])}</b><small>${esc(m[2])}</small></div>${m[3] ? `<em>${m[3]}</em>` : ''}`;
  const key = [kind, v.day, v.night, v.eround, v.revote ? 1 : 0].join('|');
  if (mMomentKey && key !== mMomentKey) mSplash('b-' + kind, m);
  mMomentKey = key;
}
const mAv = n => { const k = String(n).indexOf(' '), a = k > 0 ? n.slice(0, k) : ''; return a && !/[a-zà-ÿ0-9]/i.test(a) ? [a, n.slice(k + 1)] : [String(n || '?').replace(/^Robot /, '').slice(0, 1).toUpperCase(), n]; };
function renderMoon() {
  const v = V;
  document.body.classList.add('moon'); document.body.classList.remove('in8', 'net8');
  $('#moonview').hidden = false;
  $('#gamename').textContent = 'Moon';
  if (v.ph !== mLastPh) { mSel = -1; mPair = []; mLastPh = v.ph; }
  const p = v.pl[me], role = v.my && v.my.role;
  const [t1, t2] = mTitle();
  $('#mphase').textContent = t1; $('#msub').textContent = t2;
  $('#moonview').classList.toggle('day', ['elect', 'duel', 'debate', 'vote', 'trap', 'succ'].includes(v.ph));
  mBanner();
  // Ma carte
  $('#mycard').innerHTML = role && (mShow || v.ph === 'over') ? moonCard(role) : moonCard('', 'back');
  $('#mreveal').textContent = mShow ? 'Cacher ma carte' : 'Voir ma carte';
  $('#mreveal').hidden = !role || v.ph === 'over';
  $('#mrole').textContent = role && (mShow || v.ph === 'over') ? MROLES[role].d : (p ? 'Ta carte est cachée. Touche « Voir ma carte » à l’abri des regards.' : 'Tu regardes la partie : tu joueras à la prochaine manche.');
  const extra = [];
  if (p && !p.a) extra.push('Tu es mort.');
  if (role === 'mage') extra.push(`Potion de vie : ${v.my.life ? 'oui' : 'utilisée'} · Potion de mort : ${v.my.death ? 'oui' : 'utilisée'}`);
  if (me >= 0 && v.doyen === me) extra.push('👑 Tu es le Roi (voix double).');
  if (v.my && v.my.hypd) extra.push('🌀 Tu es sous le charme de l’Hypnotiseur.');
  if (v.my && v.my.note) extra.push(v.my.note);
  $('#mextra').textContent = extra.join(' ');
  // Joueurs
  const targets = mTargets();
  const seen = (v.my && v.my.seen) || {}, pack = (v.my && v.my.pack) || {};
  const packCount = {}; Object.values(pack).forEach(t => { if (t != null) packCount[t] = (packCount[t] || 0) + 1; });
  ((v.my && v.my.spy) || []).forEach(t => { packCount[t] = (packCount[t] || 0) + 1; });
  const tally = v.tally || {};
  const cards = v.pl.map((q, i) => {
    if (q.gone) return ''; // joueur exclu par un admin
    const tags = [];
    if (i === me) tags.push('<b class="tg me">toi</b>');
    if (v.doyen === i) tags.push('<b class="tg dy">Roi</b>');
    if (v.my && v.my.lover === i) tags.push('<b class="tg lv">♥ amoureux</b>');
    if (v.my && v.my.mentor === i) tags.push('<b class="tg lv">protecteur</b>');
    if (v.my && (v.my.hyp || []).includes(i)) tags.push('<b class="tg">🌀 hypnotisé</b>');
    if (q.r && MROLES[q.r]) tags.push(`<b class="tg ${MWOLF(q.r) ? 'wf' : ''}">${MROLES[q.r].n}</b>`);
    if (seen[i] && q.a) tags.push(MWOLF(seen[i]) ? `<b class="tg wf">${MROLES[seen[i]].n} !</b>` : `<b class="tg ok">👁 ${MROLES[seen[i]] ? MROLES[seen[i]].n : 'Habitant'}</b>`);
    if (packCount[i]) tags.push(`<b class="tg wf">${packCount[i]} 🗡</b>`);
    const done = q.a && ((['debate', 'duel'].includes(v.ph) && q.rd) || (['vote', 'elect'].includes(v.ph) && q.vt));
    const cand = q.a && v.cands && ['elect', 'duel', 'vote'].includes(v.ph) && v.cands.length < v.pl.filter(x => x.a).length ? (v.cands.includes(i) ? 'cand' : 'off') : '';
    if (cand === 'cand' && v.ph !== 'vote') tags.push('<b class="tg dy">finaliste</b>');
    const [av, nm] = mAv(q.n);
    const can = targets.includes(i);
    return `<button class="mp ${q.a ? '' : 'dead'} ${i === me ? 'me' : ''} ${v.doyen === i && q.a ? 'king' : ''} ${cand} ${can ? 'can' : ''} ${mSel === i || mPair.includes(i) ? 'sel' : ''}" data-mp="${i}" style="--mc:hsl(${(i * 47 + 210) % 360} 45% 34%)" ${can ? '' : 'tabindex="-1"'}>
      ${v.doyen === i && q.a ? '<span class="crown" aria-hidden="true">👑</span>' : ''}${done ? `<span class="mdone" title="${['debate', 'duel'].includes(v.ph) ? 'Prêt' : 'A voté'}">✓</span>` : ''}${tally[i] ? `<span class="mvotes" title="Voix">${tally[i]}</span>` : ''}
      <span class="av">${esc(av)}</span>
      <span class="mn">${esc(nm)}</span><span class="tags">${tags.join('')}</span></button>`;
  });
  const alive = cards.filter((c, i) => v.pl[i].a), dead = cards.filter((c, i) => !v.pl[i].a && !v.pl[i].gone);
  $('#mplayers').innerHTML = `<p class="mgt">${v.ph === 'over' ? 'Encore en vie' : 'En vie'} (${alive.length})</p><div class="mogrid">${alive.join('')}</div>${dead.length ? `<p class="mgt">Éliminés (${dead.length})</p><div class="mdead">${dead.join('')}</div>` : ''}`;
  // Actions
  let act = '';
  if (v.ph === 'setup' && role === 'valentin' && targets.length) act = `<button class="go" id="mlove" ${mPair.length === 2 ? '' : 'disabled'}>${mPair.length === 2 ? esc(`Lier ${v.pl[mPair[0]].n} et ${v.pl[mPair[1]].n}`) : `Touche deux joueurs (${mPair.length}/2)`}</button>`;
  else if (v.ph === 'night' && role === 'hypno' && targets.length) { const need = Math.min(2, targets.length); act = `<button class="go" id="mhyp" ${mPair.length === need ? '' : 'disabled'}>${mPair.length === need ? esc('Hypnotiser ' + mPair.map(j => v.pl[j].n).join(' et ')) : `Touche ${need} joueur${need > 1 ? 's' : ''} (${mPair.length}/${need})`}</button>`; }
  else if (v.ph === 'night' && mNightStep() === 'betray') act = `<div class="row2"><button class="go" id="mok" ${mSel >= 0 && targets.includes(mSel) ? '' : 'disabled'}>${mSel >= 0 ? esc('Trahir ' + v.pl[mSel].n) : 'Touche un Tueur'}</button><button class="go alt" id="mspare">Épargner la meute</button></div>`;
  else if (v.ph === 'setup' && role === 'echangeur' && targets.length) act = `<div class="row2"><button class="go" id="mok" ${mSel >= 0 ? '' : 'disabled'}>${mSel >= 0 ? esc(`Échanger avec ${v.pl[mSel].n}`) : 'Touche un joueur'}</button><button class="go alt" id="mkeep">Garder ma carte</button></div>`;
  else if (v.ph === 'mage' && role === 'mage' && p.a) act = `${v.my.life && v.my.victim >= 0 ? `<label class="mchk"><input type="checkbox" id="mlife"> Potion de vie : sauver ${esc(v.pl[v.my.victim].n)}</label>` : ''}${v.my.death ? `<p class="mhint">Potion de mort : ${mSel >= 0 ? esc(`empoisonner ${v.pl[mSel].n}`) + ' (touche-le encore pour annuler)' : 'touche un joueur si tu veux l’empoisonner'}</p>` : ''}<button class="go" id="mmage">Valider</button>`;
  else if (targets.length) act = `<button class="go" id="mok" ${mSel >= 0 && targets.includes(mSel) ? '' : 'disabled'}>${mSel >= 0 ? esc(`${mVerb()} ${v.pl[mSel].n}`) : 'Touche un joueur'}</button>`;
  else if (['debate', 'duel'].includes(v.ph) && p && p.a) act = `<button class="go ${v.pl[me].rd ? 'alt' : ''}" id="mready">${v.pl[me].rd ? 'Prêt ✓ (annuler)' : (v.ph === 'duel' ? 'Prêt pour le second tour' : 'Je suis prêt à voter')}</button>`;
  else if (v.ph === 'over' && v.set && v.set.next > 0) act = `<p class="pnext">Manche ${v.set.n + 1} / ${v.set.of} dans quelques secondes, avec de nouveaux rôles…</p>`;
  else if (v.ph === 'over') act = `<div class="row2">${isOwner ? '<button class="go" id="magain">Rejouer</button>' + swBtn() : '<p>En attente de l’hôte : rejouer ou changer de jeu…</p>'}<button class="go alt" id="mmenu">Menu</button></div>`;
  $('#mactions').innerHTML = act;
  $('#mlog').innerHTML = v.log.map(l => `<li>${esc(l)}</li>`).join('');
  // Chat : onglets selon le rôle et l'état
  const tabs = [['village', 'Village']];
  if ((MWOLF(role) || (role === 'garcon' && p && p.a)) && v.ph !== 'over') tabs.push(['meute', role === 'garcon' ? 'Tueurs (espion)' : 'Tueurs']);
  if (role === 'jumeau' && p && p.a && v.ph !== 'over') tabs.push(['jumeaux', 'Jumeaux']);
  if (p && !p.a && v.ph !== 'over') tabs.push(['morts', 'Morts']);
  if (!tabs.some(t => t[0] === mTab)) mTab = tabs[0][0];
  $('#mtabs').innerHTML = tabs.map(([k, n]) => `<button class="mtab ${k === mTab ? 'on' : ''}" data-mt="${k}">${n}</button>`).join('');
  renderMoonChat();
  renderMoonTime();
  V3D.draw(v);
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
  $('#mchatin').placeholder = spy ? 'Tu ne peux que lire, chut…' : mute ? 'Les morts ne parlent plus au village' : mTab === 'meute' ? 'Message secret aux Tueurs…' : mTab === 'jumeaux' ? 'Message secret à ton Jumeau…' : 'Écris au village…';
}
function renderMoonTime() {
  const l = left();
  $('#mtimer').textContent = l == null ? '' : Math.ceil(l / 1000) + ' s';
  $('#mtimer').classList.toggle('hot', l != null && l < 10000);
}
function leaveMoonView() { document.body.classList.remove('moon'); $('#moonview').hidden = true; mShow = false; mLastPh = ''; mMomentKey = ''; }

$('#moonview').addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.mp != null) {
    const i = +t.dataset.mp;
    if (!mTargets().includes(i)) return;
    if ((V.ph === 'setup' && V.my.role === 'valentin') || (V.ph === 'night' && V.my.role === 'hypno')) { const k = mPair.indexOf(i); if (k >= 0) mPair.splice(k, 1); else { mPair.push(i); if (mPair.length > 2) mPair.shift(); } }
    else if (V.ph === 'mage') mSel = mSel === i ? -1 : i;
    else mSel = i;
    return renderMoon();
  }
  if (t.id === 'mlove' && mPair.length === 2) { send({ a: 'love', ids: mPair.slice() }); mPair = []; return; }
  if (t.id === 'mkeep') return send({ a: 'swap', id: -1 });
  if (t.id === 'mhyp' && mPair.length) { send({ a: 'hyp', ids: mPair.slice() }); mPair = []; return; }
  if (t.id === 'mspare') return send({ a: 'betray', id: -1 });
  if (t.id === 'mmage') { send({ a: 'mage', save: !!($('#mlife') && $('#mlife').checked), id: mSel }); mSel = -1; return; }
  if (t.id === 'mok' && mSel >= 0) { const ph = V.ph; send({ a: ph === 'vote' || ph === 'elect' ? 'vote' : ph === 'setup' ? (V.my.role === 'orphelin' ? 'mentor' : 'swap') : mNightStep() === 'betray' ? 'betray' : 'target', id: mSel }); mSel = -1; return; }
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
