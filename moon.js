// Majin Game · Moon : jeu de loups-garous original.
// Le site fait le Maître du jeu : nuits, jours, débats, votes et victoire.
(function () {
const now = () => Date.now();
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤﻿]/g, '').trim().slice(0, n);

const ROLES = {
  tueur: { n: 'Tueur', camp: 'tueurs', d: 'Chaque nuit, avec les autres Tueurs, choisis une victime. Le jour, fais-toi passer pour un habitant.' },
  habitant: { n: 'Habitant', camp: 'village', d: 'Aucun pouvoir. Débats, observe et vote pour démasquer les Tueurs.' },
  oeil: { n: 'L’Œil', camp: 'village', d: 'Une fois par nuit, regarde la carte de n’importe quel joueur : tu découvres son rôle exact. Le pouvoir revient la nuit suivante.' },
  mage: { n: 'Mage', camp: 'village', d: 'Tu as deux potions, une seule fois chacune : la vie sauve la victime des Tueurs, la mort élimine un joueur.' },
  policier: { n: 'Policier', camp: 'village', d: 'Quand tu meurs, tu tires sur un joueur de ton choix et tu l’emportes.' },
  valentin: { n: 'Valentin', camp: 'village', d: 'La première nuit, désigne deux amoureux. Si l’un meurt, l’autre meurt de chagrin.' },
  garcon: { n: 'Petit garçon', camp: 'village', d: 'La nuit, tu espionnes les Tueurs : tu lis leur chat et vois leurs choix, sans savoir qui ils sont.' },
  echangeur: { n: 'Échangeur', camp: 'village', d: 'La première nuit, tu peux échanger ta carte avec celle d’un joueur. Il devient Habitant.' },
  elu: { n: 'L’Élu', camp: 'solo', d: 'Si le village t’élimine au tout premier vote, tu gagnes seul ! Sinon, tu deviens un simple Habitant.' },
  traitre: { n: 'Traître', camp: 'solo', d: 'Tu chasses avec les Tueurs, mais tu veux gagner seul : une nuit sur deux, tu peux éliminer un Tueur en secret. Tu gagnes si tu es le dernier Tueur et qu’il ne reste qu’un joueur avec toi.' },
  orphelin: { n: 'Orphelin', camp: 'village', d: 'La première nuit, choisis un protecteur. S’il meurt, ta colère te fait rejoindre les Tueurs.' },
  hypno: { n: 'Hypnotiseur', camp: 'solo', d: 'Chaque nuit, hypnotise deux joueurs. Tu gagnes seul quand tous les vivants sont sous ton charme.' },
  chien: { n: 'Chien de garde', camp: 'village', d: 'Chaque matin, tu aboies si l’un de tes deux voisins (vivants) est un Tueur. Tout le village l’entend.' },
  flaireur: { n: 'Flaireur', camp: 'village', d: 'Chaque nuit, flaire un joueur et ses deux voisins : tu sais s’il y a un Tueur parmi eux. Si tu ne sens rien, tu perds ton flair.' },
  jumeau: { n: 'Jumeau', camp: 'village', d: 'Vous êtes deux Jumeaux : vous vous connaissez dès le début et pouvez vous parler en secret.' },
  perroquet: { n: 'Perroquet', camp: 'village', d: 'Chaque nuit, découvre le rôle exact d’un joueur… mais au matin, tu le cries à tout le village, sans dire de qui il s’agit.' },
};
const WOLF = r => r === 'tueur' || r === 'traitre';
// Rôles qu'on peut cocher au salon (ordre d'ajout quand on manque de place)
const OPTIONAL = ['oeil', 'mage', 'policier', 'valentin', 'garcon', 'echangeur', 'chien', 'flaireur', 'perroquet', 'orphelin', 'jumeau', 'elu', 'hypno', 'traitre'];
const BOTS = ['Robot Alba', 'Robot Brume', 'Robot Cendre', 'Robot Daim', 'Robot Écorce', 'Robot Fougère', 'Robot Givre', 'Robot Houx', 'Robot Iris', 'Robot Jonc', 'Robot Lierre', 'Robot Mousse', 'Robot Noisette', 'Robot Orme', 'Robot Pin', 'Robot Ronce', 'Robot Saule'];
const T = { setup: 30000, night: 45000, mage: 25000, elect: 45000, duel: 60000, vote: 45000, trap: 25000, succ: 20000 };
const art = n => /^[AEIOUHÉÈL]/.test(n) && !/^L’/.test(n) ? 'l’' : /^L’/.test(n) ? '' : 'le ';

// Composition : 1 Tueur jusqu'à 6 joueurs, 2 de 7 à 11, 3 au-delà.
// Avec une composition choisie au salon : les rôles cochés, tant qu'il reste de la place.
function compose(n, cfg) {
  if (cfg && Array.isArray(cfg.roles)) {
    const w = cfg.tueurs >= 1 ? Math.min(cfg.tueurs, Math.max(1, Math.floor((n - 1) / 2))) : n <= 6 ? 1 : n <= 11 ? 2 : 3;
    const r = Array(w).fill('tueur');
    for (const k of OPTIONAL) {
      if (!cfg.roles.includes(k)) continue;
      const need = k === 'jumeau' ? 2 : 1;
      if (k === 'traitre' && w < 2) continue; // un Traître seul n'aurait pas de meute à trahir
      if (r.length + need > n - 1) continue;  // on garde au moins un Habitant
      for (let j = 0; j < need; j++) r.push(k);
    }
    while (r.length < n) r.push('habitant');
    return r;
  }
  const w = n <= 6 ? 1 : n <= 11 ? 2 : 3, r = [];
  for (let i = 0; i < w; i++) r.push('tueur');
  r.push('oeil');
  if (n >= 6) r.push('mage');
  if (n >= 7) r.push('policier');
  if (n >= 8) r.push('valentin');
  if (n >= 9) r.push('garcon');
  if (n >= 10) r.push('echangeur');
  while (r.length < n) r.push('habitant');
  return r;
}

class MoonRoom {
  constructor(code) {
    this.code = code; this.game = 'moon'; this.variant = 'moon';
    this.players = []; this.seats = []; this.st = null;
    this.cfg = { bots: 0, debate: 120, reveal: true };
    this.tick = null; this.botTimer = null; this.emptySince = 0;
  }
  seatOf(pid) { return this.seats.findIndex(s => s.pid === pid); }
  isBot(i) { return this.seats[i] && this.seats[i].k === 'bot'; }
  owner() { return this.players.find(p => p.owner); }
  lobby() {
    const players = this.players.filter(p => p.online).map(p => ({ n: p.name, o: p.owner ? 1 : 0 }));
    for (const p of this.players) send(p.ws, { t: 'lobby', code: this.code, va: 'moon', game: 'moon', cfg: this.cfg, players, owner: p.owner ? 1 : 0, playing: this.st && this.st.phase !== 'over' ? 1 : 0 });
  }
  setCfg(c) {
    const b = Math.max(0, Math.min(17, parseInt(c.bots, 10) || 0));
    this.cfg = { bots: b, debate: [60, 120, 180, 300].includes(+c.debate) ? +c.debate : 120, reveal: c.reveal !== false, sets: Math.round(+c.sets) >= 1 && Math.round(+c.sets) <= 20 ? Math.round(+c.sets) : 1 };
    if (Array.isArray(c.roles)) { this.cfg.roles = c.roles.filter(k => OPTIONAL.includes(k)); this.cfg.tueurs = [1, 2, 3, 4].includes(+c.tueurs) ? +c.tueurs : 0; }
    this.lobby();
  }
  start(keep) {
    if (!keep) this.setNo = 1;
    clearTimeout(this.nextTimer); this.nextTimer = null; this.nextAt = 0;
    const humans = this.players.filter(p => p.online).slice(0, 18);
    this.seats = humans.map(p => ({ k: 'remote', name: p.name, pid: p.pid }));
    for (let i = 0; i < this.cfg.bots && this.seats.length < 18; i++) this.seats.push({ k: 'bot', name: BOTS[i] });
    if (this.seats.length < 5) return false;
    this.newGame();
    return true;
  }
  newGame() {
    const roles = shuffle(compose(this.seats.length, this.cfg));
    this.st = {
      game: 'moon', players: this.seats.map((s, i) => ({ name: s.name, role: roles[i], alive: true, note: '' })),
      phase: '', day: 0, night: 0, log: [], doyen: -1, life: true, death: true, seen: {}, lovers: null,
      acts: null, votes: {}, cands: null, revote: false, ready: {}, victim: -1, deadline: 0, round: 1, finalists: null,
      queue: [], next: '', winner: null, comp: roles.slice().sort(), spy: [],
      mentor: -1, hyp: [], sniff: {}, flairOff: false, parrot: null, bark: null, forceWin: null,
    };
    clearInterval(this.tick);
    this.tick = setInterval(() => this.onTick(), 500);
    this.say('Les rôles sont distribués. Regarde ta carte en secret.');
    this.startNight();
  }
  say(t) { this.st.log.push(t); if (this.st.log.length > 40) this.st.log.shift(); }
  alive() { return this.st.players.map((p, i) => i).filter(i => this.st.players[i].alive); }
  wolves() { return this.alive().filter(i => WOLF(this.st.players[i].role)); }
  isW(i) { return WOLF(this.st.players[i].role); }
  // Voisins vivants (à gauche et à droite autour de la table)
  neighbours(i) {
    const al = this.alive(); if (al.length < 3) return al.filter(j => j !== i);
    const k = al.indexOf(i); if (k < 0) { const after = al.find(j => j > i); const a = after == null ? 0 : al.indexOf(after); return [al[(a - 1 + al.length) % al.length], al[a]]; }
    return [al[(k - 1 + al.length) % al.length], al[(k + 1) % al.length]];
  }
  aliveRole(r) { return this.alive().find(i => this.st.players[i].role === r); }
  name(i) { return this.st.players[i].name; }
  roleName(i) { return ROLES[this.st.players[i].role].n; }

  // ---------- Nuit ----------
  startNight() {
    const st = this.st;
    st.night++; st.victim = -1;
    st.players.forEach(p => { p.note3 = ''; });
    st.acts = { wolves: {}, oracle: -1, saved: false, kill: -1, swap: null, love: null, mentor: null, hyp: null, sniff: -1, parrot: -1, betray: null };
    // L'Élu n'a qu'une chance : après le premier vote, il devient Habitant
    if (st.night === 2) st.players.forEach(p => { if (p.role === 'elu') { p.role = 'habitant'; p.note = 'Le village ne t’a pas éliminé au premier vote : tu es maintenant un simple Habitant.'; } });
    this.say(`La nuit ${st.night} tombe sur le village…`);
    // Première nuit : l'Échangeur et Valentin agissent d'abord
    if (st.night === 1 && (this.aliveRole('echangeur') != null || this.aliveRole('valentin') != null || this.aliveRole('orphelin') != null)) {
      st.phase = 'setup'; st.deadline = now() + T.setup;
      return this.after();
    }
    this.nightPhase();
  }
  nightPhase() {
    const st = this.st;
    st.phase = 'night'; st.deadline = now() + T.night;
    this.after();
  }
  setupReady() {
    const a = this.st.acts;
    return (this.aliveRole('echangeur') == null || a.swap !== null) && (this.aliveRole('valentin') == null || a.love !== null) && (this.aliveRole('orphelin') == null || a.mentor !== null);
  }
  endSetup() {
    const st = this.st, a = st.acts, ex = this.aliveRole('echangeur');
    if (ex != null && a.swap != null && a.swap >= 0 && a.swap !== ex) {
      const t = st.players[a.swap], r = t.role;
      st.players[ex].role = r; t.role = 'habitant';
      st.players[ex].note = `Tu as échangé ta carte avec ${t.name} : tu es maintenant ${art(ROLES[r].n)}${ROLES[r].n}.`;
      t.note = 'L’Échangeur a pris ta carte cette nuit : tu es maintenant Habitant.';
      st.seen = {};
    }
    if (this.aliveRole('valentin') != null) {
      let l = a.love;
      if (!l) { const o = shuffle(this.alive().slice()); l = [o[0], o[1]]; }
      st.lovers = l;
      st.players[l[0]].note2 = `Valentin t’a lié à ${this.name(l[1])}. Si l’un meurt, l’autre meurt de chagrin.`;
      st.players[l[1]].note2 = `Valentin t’a lié à ${this.name(l[0])}. Si l’un meurt, l’autre meurt de chagrin.`;
      this.say('Valentin a désigné deux amoureux…');
    }
    const orph = this.aliveRole('orphelin');
    if (orph != null) {
      let m = a.mentor;
      if (m == null || m < 0 || m === orph) m = pick(this.alive().filter(j => j !== orph));
      st.mentor = m;
      st.players[orph].note = `Ton protecteur est ${this.name(m)}. S’il meurt, tu rejoins les Tueurs.`;
    }
    this.nightPhase();
  }
  nightReady() {
    const st = this.st, a = st.acts;
    if (this.wolves().some(w => a.wolves[w] == null)) return false;
    if (this.aliveRole('oeil') != null && a.oracle < 0) return false;
    if (this.aliveRole('hypno') != null && !a.hyp && this.alive().some(j => st.players[j].role !== 'hypno' && !st.hyp.includes(j))) return false;
    if (this.aliveRole('flaireur') != null && !st.flairOff && a.sniff < 0) return false;
    if (this.aliveRole('perroquet') != null && a.parrot < 0) return false;
    const tr = this.aliveRole('traitre');
    if (tr != null && this.betrayNight() && a.betray === null) return false;
    return true;
  }
  betrayNight() { const st = this.st; return st.night % 2 === 0 && this.wolves().some(w => st.players[w].role === 'tueur'); }
  endNight() {
    const st = this.st, a = st.acts;
    // Les Tueurs : la cible la plus choisie ; égalité ou aucun choix : au hasard
    const tally = {};
    for (const w of this.wolves()) { const t = a.wolves[w]; if (t != null && t >= 0) tally[t] = (tally[t] || 0) + 1; }
    const max = Math.max(0, ...Object.values(tally));
    let targets = Object.keys(tally).filter(k => tally[k] === max).map(Number);
    if (!targets.length) targets = this.alive().filter(i => !this.isW(i));
    st.victim = targets.length ? pick(targets) : -1;
    if (a.oracle >= 0) st.seen[a.oracle] = st.players[a.oracle].role;
    // Hypnotiseur, Flaireur, Perroquet
    if (a.hyp) a.hyp.forEach(j => { if (!st.hyp.includes(j)) { st.hyp.push(j); st.players[j].note3 = 'Tu as été hypnotisé cette nuit : tu es sous le charme de l’Hypnotiseur.'; } });
    const fl = this.aliveRole('flaireur');
    if (fl != null && a.sniff >= 0) {
      const grp = [a.sniff, ...this.neighbours(a.sniff)].filter((x, k, arr) => arr.indexOf(x) === k);
      const yes = grp.some(j => this.isW(j));
      st.sniff = { t: a.sniff, g: grp, yes: yes ? 1 : 0 };
      st.players[fl].note3 = yes ? `Ton flair ne trompe pas : il y a au moins un Tueur parmi ${grp.map(j => this.name(j)).join(', ')}.` : `Rien de suspect autour de ${this.name(a.sniff)}… mais tu as perdu ton flair.`;
      if (!yes) st.flairOff = true;
    }
    const par = this.aliveRole('perroquet');
    if (par != null && a.parrot >= 0) {
      const r = st.players[a.parrot].role;
      st.parrot = ROLES[r].n;
      st.players[par].note3 = `${this.name(a.parrot)} est ${art(ROLES[r].n)}${ROLES[r].n}. Au matin, tu vas le crier au village…`;
    }
    const mage = this.aliveRole('mage');
    if (mage != null && (st.life || st.death)) { st.phase = 'mage'; st.deadline = now() + T.mage; return this.after(); }
    this.dawn();
  }
  dawn() {
    const st = this.st, a = st.acts;
    st.day++;
    const dead = [];
    if (st.victim >= 0 && !a.saved) dead.push([st.victim, 'a été tué par les Tueurs']);
    if (a.betray != null && a.betray >= 0 && st.players[a.betray].alive && a.betray !== st.victim) dead.push([a.betray, 'a été retrouvé mort, trahi par l’un des siens']);
    if (a.kill >= 0 && st.players[a.kill].alive && a.kill !== st.victim) dead.push([a.kill, 'a été empoisonné par la potion de mort']);
    else if (a.kill >= 0 && a.kill === st.victim && a.saved) dead.push([a.kill, 'a été empoisonné par la potion de mort']);
    if (!dead.length) this.say('Au lever du jour, personne n’est mort cette nuit.');
    for (const [i, why] of dead) { if (st.players[i].alive) { this.say(`Au lever du jour, ${this.name(i)} ${why}.`); this.kill(i); } }
    if (st.parrot) { this.say(`Le Perroquet crie : « ${st.parrot} ! »`); st.parrot = null; }
    const dog = this.aliveRole('chien');
    if (dog != null) this.say(this.neighbours(dog).some(j => this.isW(j)) ? 'Le Chien de garde aboie ! Un de ses voisins est un Tueur…' : 'Le Chien de garde reste calme ce matin.');
    st.next = 'day';
    this.resolve();
  }
  kill(i) {
    const st = this.st, p = st.players[i];
    if (!p.alive) return;
    p.alive = false;
    if (this.cfg.reveal) this.say(`${p.name} était ${art(ROLES[p.role].n)}${ROLES[p.role].n}.`);
    if (p.role === 'policier') st.queue.push({ t: 'trap', p: i });
    if (st.doyen === i) st.queue.push({ t: 'succ', p: i });
    // L'Orphelin perd son protecteur : il rejoint les Tueurs
    if (i === st.mentor) { const o = st.players.findIndex(q => q.alive && q.role === 'orphelin'); if (o >= 0) { st.players[o].role = 'tueur'; st.players[o].note = `${p.name}, ton protecteur, est mort : tu rejoins les Tueurs !`; } }
    st.hyp = st.hyp.filter(j => j !== i);
    if (st.lovers && st.lovers.includes(i)) {
      const o = st.lovers[0] === i ? st.lovers[1] : st.lovers[0];
      if (st.players[o].alive) { this.say(`${this.name(o)} meurt de chagrin.`); this.kill(o); }
    }
  }
  // Morts en chaîne (Policier, Roi), puis victoire ou suite
  resolve() {
    const st = this.st;
    if (this.checkWin()) return;
    const q = st.queue.shift();
    if (q) {
      st.phase = q.t; st.actor = q.p; st.deadline = now() + T[q.t];
      if (q.t === 'trap') this.say(`${this.name(q.p)} était le Policier : il peut tirer sur quelqu’un.`);
      if (q.t === 'succ') this.say(`${this.name(q.p)} était le Roi : il choisit son successeur.`);
      return this.after();
    }
    if (st.next === 'day') this.startDay(); else this.startNight();
  }
  checkWin() {
    const st = this.st, alive = this.alive(), w = this.wolves().length, o = alive.length - w;
    const L = st.lovers;
    const mixed = L && this.isW(L[0]) !== this.isW(L[1]);
    const tr = alive.find(i => st.players[i].role === 'traitre'), hy = alive.find(i => st.players[i].role === 'hypno');
    if (st.forceWin) st.winner = st.forceWin;
    else if (hy != null && alive.length > 1 && alive.every(i => i === hy || st.hyp.includes(i))) st.winner = 'hypno';
    else if (tr != null && w === 1 && alive.length <= 2) st.winner = 'traitre';
    else if (mixed && alive.length === 2 && L.every(i => st.players[i].alive)) st.winner = 'amoureux';
    else if (alive.length === 0) st.winner = 'personne';
    else if (w === 0) st.winner = 'village';
    else if (w >= o && !(mixed && L.every(i => st.players[i].alive) && alive.length > 2)) st.winner = 'tueurs';
    else return false;
    st.phase = 'over'; st.deadline = 0;
    this.say({ village: 'Tous les Tueurs sont morts : le village gagne !', tueurs: 'Les Tueurs sont aussi nombreux que les habitants : les Tueurs gagnent !', amoureux: 'Les deux amoureux sont les derniers en vie : l’amour gagne !', personne: 'Il ne reste personne…',
      elu: 'Le village a éliminé l’Élu au premier vote : l’Élu gagne seul !', traitre: 'Le Traître a éliminé tout le monde : il gagne seul !', hypno: 'Tout le village est sous le charme : l’Hypnotiseur gagne seul !' }[st.winner]);
    clearInterval(this.tick); this.tick = null;
    if ((this.setNo || 1) < (this.cfg.sets || 1)) {
      this.nextAt = now() + 15000;
      this.say(`Manche ${(this.setNo || 1) + 1} / ${this.cfg.sets} dans 15 secondes, avec de nouveaux rôles…`);
      this.nextTimer = setTimeout(() => { this.nextTimer = null; if (this.st && this.st.phase === 'over') { this.setNo = (this.setNo || 1) + 1; this.start(true); } }, 15000);
    }
    this.after();
    return true;
  }

  // ---------- Jour ----------
  startDay() {
    const st = this.st;
    st.votes = {}; st.ready = {};
    if (st.doyen < 0 && st.day === 1) { st.phase = 'elect'; st.round = 1; st.finalists = null; st.deadline = now() + T.elect; this.say('👑 Le village élit son Roi : sa voix comptera double.'); }
    else { st.phase = 'debate'; st.deadline = now() + this.cfg.debate * 1000; this.say('Le village débat. Qui sont les Tueurs ?'); }
    this.after();
  }
  startVote(cands, revote) {
    const st = this.st;
    st.phase = 'vote'; st.votes = {}; st.cands = cands; st.revote = revote; st.deadline = now() + T.vote;
    this.say(revote ? `Égalité ! Nouveau vote entre ${cands.map(i => this.name(i)).join(' et ')}.` : 'Place au vote : qui le village élimine-t-il ?');
    this.after();
  }
  tally(weighted) {
    const st = this.st, t = {};
    for (const [v, c] of Object.entries(st.votes)) if (c >= 0) t[c] = (t[c] || 0) + (weighted && +v === st.doyen ? 2 : 1);
    return t;
  }
  endElect() {
    const st = this.st, t = this.tally(false);
    const max = Math.max(0, ...Object.values(t));
    const top = Object.keys(t).filter(k => t[k] === max).map(Number);
    // Égalité au premier tour : les ex aequo débattent, puis un second tour les départage (comme à une présidentielle)
    if (top.length > 1 && st.round === 1) {
      st.finalists = top; st.phase = 'duel'; st.ready = {}; st.votes = {}; st.deadline = now() + T.duel;
      this.say(`👑 Égalité entre ${this.list(top)} ! Ils débattent, puis le village revote entre eux.`);
      return this.after();
    }
    // Personne n'a voté, ou encore une égalité au second tour : là seulement, le sort décide
    const from = top.length ? top : st.finalists || this.alive();
    st.doyen = pick(from);
    if (from.length > 1) this.say(top.length ? 'Encore une égalité au second tour : le sort désigne le Roi.' : 'Personne n’a voté : le sort désigne le Roi.');
    this.say(`👑 ${this.name(st.doyen)} est élu Roi${st.round === 2 && top.length === 1 ? ' au second tour' : ''} !`);
    st.finalists = null;
    st.phase = 'debate'; st.ready = {}; st.votes = {}; st.deadline = now() + this.cfg.debate * 1000;
    this.say('Le village débat. Qui sont les Tueurs ?');
    this.after();
  }
  list(a) { const n = a.map(i => this.name(i)); return n.length > 1 ? n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1] : n[0] || ''; }
  // Second tour de l'élection : seulement entre les ex aequo
  secondRound() {
    const st = this.st;
    st.phase = 'elect'; st.round = 2; st.votes = {}; st.ready = {}; st.deadline = now() + T.elect;
    this.say(`👑 Second tour : ${this.list(st.finalists)}. Qui sera Roi ?`);
    this.after();
  }
  // Est-ce que tout le monde a fini dans cette phase ? Si oui, on avance (vrai si la phase a changé)
  advance() {
    const st = this.st, al = this.alive();
    if (st.phase === 'setup' && this.setupReady()) return this.endSetup(), true;
    if (st.phase === 'night' && this.nightReady()) return this.endNight(), true;
    if (st.phase === 'elect' && al.every(i => st.votes[i] != null)) return this.endElect(), true;
    if (st.phase === 'duel' && al.every(i => st.ready[i])) return this.secondRound(), true;
    if (st.phase === 'debate' && al.every(i => st.ready[i])) return this.startVote(al, false), true;
    if (st.phase === 'vote' && al.every(i => st.votes[i] != null || !st.cands.some(c => c !== i))) return this.endVote(), true;
    return false;
  }

  // ---------- Mode admin ----------
  get minLive() { return 3; }
  clockKey() { return this.st.phase === 'debate' ? 'debate' : null; }
  // Rôles changés pendant la première nuit : on redistribue tout de suite ; plus tard, ce sera à la prochaine partie
  applyCfg(before) {
    const st = this.st, diff = ['bots', 'roles', 'tueurs'].some(k => JSON.stringify(before[k]) !== JSON.stringify(this.cfg[k]));
    if (!diff || st.night !== 1 || st.day || this.seats.filter(s => s.pid && !s.gone).length + this.cfg.bots < 5) return;
    if (before.bots !== this.cfg.bots) {
      this.seats = this.seats.filter(s => s.pid && !s.gone);
      for (let i = 0; i < this.cfg.bots && this.seats.length < 18; i++) this.seats.push({ k: 'bot', name: BOTS[i] });
    } else this.seats = this.seats.filter(s => !s.gone);
    this.redealt = true;
    this.newGame();
  }
  // Joueur exclu : il sort du village sans que cela compte comme une mort (pas de tir du Policier ni de chagrin d'amour)
  removeSeat(i) {
    const st = this.st, p = st.players[i], was = p.alive, role = p.role;
    this.seats[i].gone = 1; p.gone = 1; p.alive = false;
    st.queue = st.queue.filter(q => q.p !== i);
    if (!was && st.actor !== i) return true;
    if (was) this.say(`${p.name} quitte le village${this.cfg.reveal ? ` : c’était ${art(ROLES[role].n)}${ROLES[role].n}` : ''}.`);
    if (st.lovers && st.lovers.includes(i)) { const o = st.lovers[0] === i ? st.lovers[1] : st.lovers[0]; st.lovers = null; st.players[o].note2 = ''; }
    if (st.mentor === i) { st.mentor = -1; const o = st.players.find(q => q.alive && q.role === 'orphelin'); if (o) o.note = 'Ton protecteur a quitté le village : tu restes un habitant.'; }
    st.hyp = st.hyp.filter(j => j !== i);
    if (st.victim === i) st.victim = -1;
    if (st.doyen === i && this.alive().length) { st.doyen = pick(this.alive()); this.say(`👑 ${this.name(st.doyen)} devient le nouveau Roi.`); }
    delete st.votes[i]; delete st.ready[i];
    for (const k in st.votes) if (st.votes[k] === i) delete st.votes[k];
    if (st.cands) st.cands = st.cands.filter(j => j !== i);
    if (st.finalists) st.finalists = st.finalists.filter(j => j !== i);
    // Les choix de la nuit qui le visaient sont à refaire
    const a = st.acts;
    if (a) {
      delete a.wolves[i]; for (const k in a.wolves) if (a.wolves[k] === i) delete a.wolves[k];
      for (const k of ['oracle', 'sniff', 'parrot', 'kill']) if (a[k] === i) a[k] = -1;
      for (const k of ['swap', 'mentor', 'betray']) if (a[k] === i) a[k] = null;
      for (const k of ['love', 'hyp']) if (a[k] && a[k].includes(i)) a[k] = null;
    }
    if (this.checkWin()) return true;
    if (['trap', 'succ'].includes(st.phase) && st.actor === i) { st.phase = ''; this.resolve(); }
    else if (st.phase === 'mage' && role === 'mage') this.dawn();
    else if (['duel', 'elect'].includes(st.phase) && st.finalists && st.finalists.length === 1) {
      st.votes = { [st.finalists[0]]: st.finalists[0] }; this.endElect();
    }
    else if (st.phase === 'vote' && st.cands.length < 2) { this.say('Plus assez de candidats : personne n’est éliminé.'); st.next = 'night'; this.resolve(); }
    else this.advance();
    return true;
  }
  endVote() {
    const st = this.st, t = this.tally(true);
    const max = Math.max(0, ...Object.values(t));
    const top = Object.keys(t).filter(k => t[k] === max).map(Number);
    if (!top.length) { this.say('Personne n’a voté : personne n’est éliminé.'); st.next = 'night'; return this.resolve(); }
    if (top.length > 1) {
      if (!st.revote) return this.startVote(top, true);
      this.say('Encore une égalité : personne n’est éliminé aujourd’hui.');
      st.next = 'night'; return this.resolve();
    }
    this.say(`Le village a éliminé ${this.name(top[0])}.`);
    if (st.players[top[0]].role === 'elu' && st.day === 1) st.forceWin = 'elu';
    this.kill(top[0]);
    st.next = 'night';
    this.resolve();
  }

  // ---------- Actions des joueurs ----------
  act(p, a) {
    const st = this.st;
    if (!st || st.phase === 'over' || !a || p < 0 || !st.players[p]) return;
    const me = st.players[p], tg = Number(a.id), valid = st.players[tg] && st.players[tg].alive;
    switch (st.phase) {
      case 'setup':
        if (!me.alive) return;
        if (me.role === 'echangeur' && a.a === 'swap' && st.acts.swap === null) st.acts.swap = tg >= 0 && valid && tg !== p ? tg : -1;
        else if (me.role === 'valentin' && a.a === 'love' && st.acts.love === null) {
          const ids = (Array.isArray(a.ids) ? a.ids : []).map(Number);
          if (ids.length !== 2 || ids[0] === ids[1] || !ids.every(i => st.players[i] && st.players[i].alive)) return;
          st.acts.love = ids;
        } else if (me.role === 'orphelin' && a.a === 'mentor' && st.acts.mentor === null && valid && tg !== p) st.acts.mentor = tg;
        else return;
        if (this.setupReady()) return this.endSetup();
        break;
      case 'night':
        if (!me.alive) return;
        if (a.a === 'hyp' && me.role === 'hypno' && !st.acts.hyp) {
          const ids = (Array.isArray(a.ids) ? a.ids : []).map(Number).filter((x, k, arr) => arr.indexOf(x) === k && st.players[x] && st.players[x].alive && x !== p);
          const free = this.alive().filter(j => j !== p && !st.hyp.includes(j)).length;
          if (!ids.length || ids.length > 2 || (ids.length < 2 && free >= 2)) return;
          st.acts.hyp = ids;
        } else if (a.a === 'betray' && me.role === 'traitre' && this.betrayNight() && st.acts.betray === null) {
          st.acts.betray = valid && st.players[tg].role === 'tueur' ? tg : -1;
        } else if (a.a === 'target' && valid) {
          if (WOLF(me.role) && !this.isW(tg)) st.acts.wolves[p] = tg;
          else if (me.role === 'oeil' && tg !== p && st.acts.oracle < 0) st.acts.oracle = tg;
          else if (me.role === 'flaireur' && !st.flairOff && st.acts.sniff < 0) st.acts.sniff = tg;
          else if (me.role === 'perroquet' && tg !== p && st.acts.parrot < 0) st.acts.parrot = tg;
          else return;
        } else return;
        if (this.nightReady()) return this.endNight();
        break;
      case 'mage':
        if (!me.alive || me.role !== 'mage' || a.a !== 'mage') return;
        if (a.save && st.life && st.victim >= 0) { st.acts.saved = true; st.life = false; }
        if (st.death && valid && tg !== p) { st.acts.kill = tg; st.death = false; }
        return this.dawn();
      case 'elect':
        if (!me.alive || a.a !== 'vote' || !valid || (st.finalists && !st.finalists.includes(tg))) return;
        st.votes[p] = tg;
        if (this.advance()) return;
        break;
      case 'duel':
      case 'debate':
        if (!me.alive || a.a !== 'ready') return;
        st.ready[p] = a.on === false ? 0 : 1;
        if (this.advance()) return;
        break;
      case 'vote':
        if (!me.alive || a.a !== 'vote' || !st.cands.includes(tg) || tg === p) return;
        st.votes[p] = tg;
        if (this.alive().every(i => st.votes[i] != null || !st.cands.some(c => c !== i))) return this.endVote();
        break;
      case 'trap':
        if (st.actor !== p || a.a !== 'target' || !valid || tg === p) return;
        this.say(`Le Policier tire sur ${this.name(tg)}.`);
        st.phase = ''; this.kill(tg); return this.resolve();
      case 'succ':
        if (st.actor !== p || a.a !== 'target' || !valid) return;
        st.doyen = tg; this.say(`${this.name(tg)} devient le nouveau Roi.`);
        st.phase = ''; return this.resolve();
      default: return;
    }
    this.after();
  }

  // ---------- Temps et robots ----------
  onTick() {
    const st = this.st;
    if (!st || st.phase === 'over') return;
    if (st.deadline && now() > st.deadline) return this.timeout();
    for (const pl of this.players) {
      if (pl.online || !pl.goneAt || now() - pl.goneAt < 60000) continue;
      const i = this.seatOf(pl.pid);
      if (i >= 0 && this.seats[i].k === 'remote') { this.seats[i].k = 'bot'; this.say(`${this.name(i)} a quitté : un robot le remplace.`); this.after(); }
    }
  }
  timeout() {
    const st = this.st;
    switch (st.phase) {
      case 'setup': return this.endSetup();
      case 'night': return this.endNight();
      case 'mage': return this.dawn();
      case 'elect': return this.endElect();
      case 'duel': return this.secondRound();
      case 'debate': return this.startVote(this.alive(), false);
      case 'vote': return this.endVote();
      case 'trap': this.say('Le Policier n’a tiré sur personne.'); st.phase = ''; return this.resolve();
      case 'succ': { const o = this.alive(); st.doyen = o.length ? pick(o) : -1; if (st.doyen >= 0) this.say(`${this.name(st.doyen)} devient le nouveau Roi.`); st.phase = ''; return this.resolve(); }
    }
  }
  // Les robots jouent l'un après l'autre, avec un petit délai
  botMove() {
    const st = this.st;
    if (!st || st.phase === 'over') return false;
    const alive = this.alive(), others = i => alive.filter(j => j !== i);
    const suspects = i => {
      const me = st.players[i];
      if (me.role === 'oeil') { const w = alive.filter(j => st.seen[j] && WOLF(st.seen[j])); if (w.length) return w; }
      if (WOLF(me.role)) return alive.filter(j => !this.isW(j));
      const L = st.lovers; const safe = L && L.includes(i) ? L : [];
      const c = others(i).filter(j => !safe.includes(j) && !(me.role === 'oeil' && st.seen[j] && !WOLF(st.seen[j])));
      return c.length ? c : others(i);
    };
    for (const i of alive) {
      if (!this.isBot(i)) continue;
      const me = st.players[i];
      if (st.phase === 'setup') {
        if (me.role === 'echangeur' && st.acts.swap === null) { this.act(i, { a: 'swap', id: Math.random() < 0.5 ? pick(others(i)) : -1 }); return true; }
        if (me.role === 'valentin' && st.acts.love === null) { const o = shuffle(alive.slice()); this.act(i, { a: 'love', ids: [o[0], o[1]] }); return true; }
        if (me.role === 'orphelin' && st.acts.mentor === null) { this.act(i, { a: 'mentor', id: pick(others(i)) }); return true; }
      }
      if (st.phase === 'night') {
        if (WOLF(me.role) && st.acts.wolves[i] == null) {
          const L = st.lovers && st.lovers.includes(i) ? st.lovers : [];
          const prey = alive.filter(j => !this.isW(j) && !L.includes(j));
          const mates = this.wolves().map(w => st.acts.wolves[w]).filter(t => t != null);
          this.act(i, { a: 'target', id: mates.length ? mates[0] : pick(prey.length ? prey : alive.filter(j => !this.isW(j))) }); return true;
        }
        if (me.role === 'traitre' && this.betrayNight() && st.acts.betray === null) { const m = this.wolves().filter(j => st.players[j].role === 'tueur'); this.act(i, { a: 'betray', id: m.length && Math.random() < 0.5 ? pick(m) : -1 }); return true; }
        if (me.role === 'hypno' && !st.acts.hyp) { const f = shuffle(others(i).filter(j => !st.hyp.includes(j))); if (f.length) { this.act(i, { a: 'hyp', ids: f.slice(0, 2) }); return true; } }
        if (me.role === 'flaireur' && !st.flairOff && st.acts.sniff < 0) { this.act(i, { a: 'target', id: pick(others(i)) }); return true; }
        if (me.role === 'perroquet' && st.acts.parrot < 0) { this.act(i, { a: 'target', id: pick(others(i)) }); return true; }
        if (me.role === 'oeil' && st.acts.oracle < 0) { const u = others(i).filter(j => st.seen[j] == null); this.act(i, { a: 'target', id: pick(u.length ? u : others(i)) }); return true; }
      }
      if (st.phase === 'mage' && me.role === 'mage') {
        const kill = st.death && Math.random() < 0.3 ? pick(suspects(i).filter(j => j !== i)) : -1;
        this.act(i, { a: 'mage', save: st.victim !== i ? Math.random() < 0.6 : true, id: kill ?? -1 }); return true;
      }
      if (st.phase === 'elect' && st.votes[i] == null) { this.act(i, { a: 'vote', id: pick(st.finalists || alive) }); return true; }
      if ((st.phase === 'debate' || st.phase === 'duel') && !st.ready[i]) { this.act(i, { a: 'ready' }); return true; }
      if (st.phase === 'vote' && st.votes[i] == null) {
        const c = st.cands.filter(j => j !== i), s = suspects(i).filter(j => c.includes(j));
        if (c.length) { this.act(i, { a: 'vote', id: pick(s.length ? s : c) }); return true; }
      }
      if ((st.phase === 'trap' || st.phase === 'succ') && st.actor === i) { this.act(i, { a: 'target', id: pick(st.phase === 'trap' ? suspects(i).filter(j => j !== i) : others(i)) }); return true; }
    }
    // Un robot mort peut encore devoir agir (Policier, Roi)
    if ((st.phase === 'trap' || st.phase === 'succ') && this.isBot(st.actor)) {
      const c = alive.filter(j => j !== st.actor);
      this.act(st.actor, { a: 'target', id: pick(c) }); return true;
    }
    return false;
  }
  schedule() {
    clearTimeout(this.botTimer);
    if (!this.st || this.st.phase === 'over') return;
    this.botTimer = setTimeout(() => this.botMove(), 700 + Math.random() * 900);
  }

  // ---------- Vues ----------
  view(seat) {
    const st = this.st, t = now(), me = st.players[seat];
    const over = st.phase === 'over', mine = me ? me.role : null;
    const showRole = i => over || i === seat || (!st.players[i].alive && this.cfg.reveal) || (WOLF(mine) && this.isW(i) && !(mine === 'tueur' && st.players[i].role === 'traitre')) || (mine === 'jumeau' && st.players[i].role === 'jumeau') || (me && !me.alive && this.cfg.reveal);
    const v = {
      game: 'moon', me: seat, ph: st.phase, set: { n: this.setNo || 1, of: this.cfg.sets || 1, next: this.nextAt ? Math.max(0, this.nextAt - t) : 0 }, day: st.day, night: st.night, log: st.log.slice(-6), winner: st.winner,
      tl: st.deadline ? Math.max(0, st.deadline - t) : null, doyen: st.doyen, comp: st.comp,
      pl: st.players.map((p, i) => ({ n: p.name, a: p.alive ? 1 : 0, gone: p.gone, r: showRole(i) ? p.role : WOLF(mine) && p.role === 'traitre' && p.alive ? 'tueur' : null, b: this.isBot(i) ? 1 : 0, rd: st.ready[i] ? 1 : 0, vt: st.votes[i] != null ? 1 : 0 })),
      actor: st.actor, cands: st.phase === 'vote' ? st.cands : ['elect', 'duel'].includes(st.phase) ? st.finalists : null, revote: st.revote, eround: st.round,
    };
    if (st.phase === 'vote' || st.phase === 'elect') v.tally = this.tally(st.phase === 'vote');
    if (me) {
      v.my = { role: mine, vote: st.votes[seat] ?? null };
      if (st.phase === 'night' && me.alive) {
        if (WOLF(mine)) v.my.pack = Object.fromEntries(this.wolves().map(w => [w, st.acts.wolves[w] ?? null]));
        if (mine === 'traitre' && this.betrayNight()) v.my.betray = st.acts.betray;
        if (mine === 'hypno') { v.my.hypDone = st.acts.hyp ? 1 : 0; }
        if (mine === 'flaireur') v.my.pick = st.flairOff ? -2 : st.acts.sniff;
        if (mine === 'perroquet') v.my.pick = st.acts.parrot;
        if (mine === 'oeil') v.my.pick = st.acts.oracle;
        if (mine === 'garcon') v.my.spy = Object.values(st.acts.wolves).filter(t => t != null);
      }
      if (st.phase === 'setup' && me.alive) {
        if (mine === 'echangeur') v.my.done = st.acts.swap !== null ? 1 : 0;
        if (mine === 'valentin') v.my.done = st.acts.love !== null ? 1 : 0;
        if (mine === 'orphelin') v.my.done = st.acts.mentor !== null ? 1 : 0;
      }
      if (mine === 'oeil') v.my.seen = st.seen;
      if (mine === 'mage') { v.my.life = st.life ? 1 : 0; v.my.death = st.death ? 1 : 0; if (st.phase === 'mage') v.my.victim = st.victim; }
      v.my.note = [me.note, me.note2, me.note3].filter(Boolean).join(' ');
      if (mine === 'hypno') v.my.hyp = st.hyp;
      if (mine === 'orphelin' && st.mentor >= 0) v.my.mentor = st.mentor;
      if (st.hyp.includes(seat)) v.my.hypd = 1;
      if (st.lovers && st.lovers.includes(seat)) v.my.lover = st.lovers[0] === seat ? st.lovers[1] : st.lovers[0];
    }
    return v;
  }
  after() {
    if (!this.st) return;
    for (const p of this.players) if (p.online) send(p.ws, { t: 'view', v: this.view(this.seatOf(p.pid)) });
    this.schedule();
  }
  broadcast() { this.after(); }
  chat(pl, text, ch) {
    const t = clean(text, 160);
    if (!t || now() - (pl.lastChat || 0) < 400) return;
    pl.lastChat = now();
    const st = this.st, i = this.seatOf(pl.pid), me = st && i >= 0 ? st.players[i] : null;
    const playing = st && st.phase !== 'over';
    let chan = 'village';
    if (ch === 'meute' && me && WOLF(me.role) && me.alive && playing) chan = 'meute';
    else if (ch === 'jumeaux' && me && me.role === 'jumeau' && me.alive && playing) chan = 'jumeaux';
    else if (playing && me && !me.alive) chan = 'morts';
    else if (playing && !me) chan = 'morts';
    const to = p => {
      if (!playing || chan === 'village') return true;
      const j = this.seatOf(p.pid), q = j >= 0 ? st.players[j] : null;
      if (chan === 'meute') return q && WOLF(q.role);
      if (chan === 'jumeaux') return q && q.role === 'jumeau';
      return !q || !q.alive;
    };
    for (const p of this.players) if (p.online && to(p)) send(p.ws, { t: 'chat', n: pl.name, text: t, mine: p === pl ? 1 : 0, ch: chan });
    // Le Petit garçon lit le chat des Tueurs, sans les noms
    if (chan === 'meute') for (const p of this.players) {
      const j = this.seatOf(p.pid), q = j >= 0 ? st.players[j] : null;
      if (p.online && q && q.alive && q.role === 'garcon') send(p.ws, { t: 'chat', n: 'Un Tueur', text: t, mine: 0, ch: 'meute' });
    }
  }
  leave(pl, forGood) {
    pl.online = false; pl.goneAt = now(); pl.ws = null;
    const playing = this.st && this.st.phase !== 'over' && this.seatOf(pl.pid) >= 0;
    if (forGood && playing) pl.goneAt = now() - 60000;
    if (!playing) this.players = this.players.filter(p => p !== pl);
    if (pl.owner && (forGood || !playing)) { pl.owner = false; const n = this.players.find(p => p.online); if (n) n.owner = true; }
    if (!this.players.some(p => p.online)) this.emptySince = now();
    this.lobby();
  }
  close() { clearInterval(this.tick); clearTimeout(this.botTimer); clearTimeout(this.nextTimer); }
}

const api = { MoonRoom, ROLES, compose, OPTIONAL };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MajinMoon = api;
})();
