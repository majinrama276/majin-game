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
  oeil: { n: 'L’Œil', camp: 'village', d: 'Chaque nuit, découvre si un joueur est un Tueur ou non.' },
  mage: { n: 'Mage', camp: 'village', d: 'Tu as deux potions, une seule fois chacune : la vie sauve la victime des Tueurs, la mort élimine un joueur.' },
  policier: { n: 'Policier', camp: 'village', d: 'Quand tu meurs, tu tires sur un joueur de ton choix et tu l’emportes.' },
  valentin: { n: 'Valentin', camp: 'village', d: 'La première nuit, désigne deux amoureux. Si l’un meurt, l’autre meurt de chagrin.' },
  garcon: { n: 'Petit garçon', camp: 'village', d: 'La nuit, tu espionnes les Tueurs : tu lis leur chat et vois leurs choix, sans savoir qui ils sont.' },
  echangeur: { n: 'Échangeur', camp: 'village', d: 'La première nuit, tu peux échanger ta carte avec celle d’un joueur. Il devient Habitant.' },
};
const BOTS = ['Robot Alba', 'Robot Brume', 'Robot Cendre', 'Robot Daim', 'Robot Écorce', 'Robot Fougère', 'Robot Givre', 'Robot Houx', 'Robot Iris', 'Robot Jonc', 'Robot Lierre', 'Robot Mousse', 'Robot Noisette', 'Robot Orme', 'Robot Pin', 'Robot Ronce', 'Robot Saule'];
const T = { setup: 30000, night: 45000, mage: 25000, elect: 45000, vote: 45000, trap: 25000, succ: 20000 };
const art = n => /^[AEIOUHÉÈL]/.test(n) && !/^L’/.test(n) ? 'l’' : /^L’/.test(n) ? '' : 'le ';

// Composition : 1 Tueur jusqu'à 6 joueurs, 2 de 7 à 11, 3 au-delà
function compose(n) {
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
    const roles = shuffle(compose(this.seats.length));
    this.st = {
      game: 'moon', players: this.seats.map((s, i) => ({ name: s.name, role: roles[i], alive: true, note: '' })),
      phase: '', day: 0, night: 0, log: [], doyen: -1, life: true, death: true, seen: {}, lovers: null,
      acts: null, votes: {}, cands: null, revote: false, ready: {}, victim: -1, deadline: 0,
      queue: [], next: '', winner: null, comp: roles.slice().sort(), spy: [],
    };
    clearInterval(this.tick);
    this.tick = setInterval(() => this.onTick(), 500);
    this.say('Les rôles sont distribués. Regarde ta carte en secret.');
    this.startNight();
  }
  say(t) { this.st.log.push(t); if (this.st.log.length > 40) this.st.log.shift(); }
  alive() { return this.st.players.map((p, i) => i).filter(i => this.st.players[i].alive); }
  wolves() { return this.alive().filter(i => this.st.players[i].role === 'tueur'); }
  aliveRole(r) { return this.alive().find(i => this.st.players[i].role === r); }
  name(i) { return this.st.players[i].name; }
  roleName(i) { return ROLES[this.st.players[i].role].n; }

  // ---------- Nuit ----------
  startNight() {
    const st = this.st;
    st.night++; st.victim = -1;
    st.acts = { wolves: {}, oracle: -1, saved: false, kill: -1, swap: null, love: null };
    this.say(`La nuit ${st.night} tombe sur le village…`);
    // Première nuit : l'Échangeur et Valentin agissent d'abord
    if (st.night === 1 && (this.aliveRole('echangeur') != null || this.aliveRole('valentin') != null)) {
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
    return (this.aliveRole('echangeur') == null || a.swap !== null) && (this.aliveRole('valentin') == null || a.love !== null);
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
    this.nightPhase();
  }
  nightReady() {
    const st = this.st, a = st.acts;
    if (this.wolves().some(w => a.wolves[w] == null)) return false;
    if (this.aliveRole('oeil') != null && a.oracle < 0) return false;
    return true;
  }
  endNight() {
    const st = this.st, a = st.acts;
    // Les Tueurs : la cible la plus choisie ; égalité ou aucun choix : au hasard
    const tally = {};
    for (const w of this.wolves()) { const t = a.wolves[w]; if (t != null && t >= 0) tally[t] = (tally[t] || 0) + 1; }
    const max = Math.max(0, ...Object.values(tally));
    let targets = Object.keys(tally).filter(k => tally[k] === max).map(Number);
    if (!targets.length) targets = this.alive().filter(i => st.players[i].role !== 'tueur');
    st.victim = targets.length ? pick(targets) : -1;
    if (a.oracle >= 0) st.seen[a.oracle] = st.players[a.oracle].role === 'tueur' ? 1 : 0;
    const mage = this.aliveRole('mage');
    if (mage != null && (st.life || st.death)) { st.phase = 'mage'; st.deadline = now() + T.mage; return this.after(); }
    this.dawn();
  }
  dawn() {
    const st = this.st, a = st.acts;
    st.day++;
    const dead = [];
    if (st.victim >= 0 && !a.saved) dead.push([st.victim, 'a été tué par les Tueurs']);
    if (a.kill >= 0 && st.players[a.kill].alive && a.kill !== st.victim) dead.push([a.kill, 'a été empoisonné par la potion de mort']);
    else if (a.kill >= 0 && a.kill === st.victim && a.saved) dead.push([a.kill, 'a été empoisonné par la potion de mort']);
    if (!dead.length) this.say('Au lever du jour, personne n’est mort cette nuit.');
    for (const [i, why] of dead) { if (st.players[i].alive) { this.say(`Au lever du jour, ${this.name(i)} ${why}.`); this.kill(i); } }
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
    if (st.lovers && st.lovers.includes(i)) {
      const o = st.lovers[0] === i ? st.lovers[1] : st.lovers[0];
      if (st.players[o].alive) { this.say(`${this.name(o)} meurt de chagrin.`); this.kill(o); }
    }
  }
  // Morts en chaîne (Policier, Chef), puis victoire ou suite
  resolve() {
    const st = this.st;
    if (this.checkWin()) return;
    const q = st.queue.shift();
    if (q) {
      st.phase = q.t; st.actor = q.p; st.deadline = now() + T[q.t];
      if (q.t === 'trap') this.say(`${this.name(q.p)} était le Policier : il peut tirer sur quelqu’un.`);
      if (q.t === 'succ') this.say(`${this.name(q.p)} était le Chef : il choisit son successeur.`);
      return this.after();
    }
    if (st.next === 'day') this.startDay(); else this.startNight();
  }
  checkWin() {
    const st = this.st, alive = this.alive(), w = this.wolves().length, o = alive.length - w;
    const L = st.lovers;
    const mixed = L && (st.players[L[0]].role === 'tueur') !== (st.players[L[1]].role === 'tueur');
    if (mixed && alive.length === 2 && L.every(i => st.players[i].alive)) st.winner = 'amoureux';
    else if (alive.length === 0) st.winner = 'personne';
    else if (w === 0) st.winner = 'village';
    else if (w >= o && !(mixed && L.every(i => st.players[i].alive) && alive.length > 2)) st.winner = 'tueurs';
    else return false;
    st.phase = 'over'; st.deadline = 0;
    this.say({ village: 'Tous les Tueurs sont morts : le village gagne !', tueurs: 'Les Tueurs sont aussi nombreux que les habitants : les Tueurs gagnent !', amoureux: 'Les deux amoureux sont les derniers en vie : l’amour gagne !', personne: 'Il ne reste personne…' }[st.winner]);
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
    if (st.doyen < 0 && st.day === 1) { st.phase = 'elect'; st.deadline = now() + T.elect; this.say('Le village élit son Chef : sa voix comptera double.'); }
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
    st.doyen = top.length ? pick(top) : pick(this.alive());
    this.say(`${this.name(st.doyen)} est élu Chef.`);
    st.phase = 'debate'; st.ready = {}; st.votes = {}; st.deadline = now() + this.cfg.debate * 1000;
    this.say('Le village débat. Qui sont les Tueurs ?');
    this.after();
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
        } else return;
        if (this.setupReady()) return this.endSetup();
        break;
      case 'night':
        if (!me.alive || a.a !== 'target' || !valid) return;
        if (me.role === 'tueur' && st.players[tg].role !== 'tueur') st.acts.wolves[p] = tg;
        else if (me.role === 'oeil' && tg !== p && st.acts.oracle < 0) st.acts.oracle = tg;
        else return;
        if (this.nightReady()) return this.endNight();
        break;
      case 'mage':
        if (!me.alive || me.role !== 'mage' || a.a !== 'mage') return;
        if (a.save && st.life && st.victim >= 0) { st.acts.saved = true; st.life = false; }
        if (st.death && valid && tg !== p) { st.acts.kill = tg; st.death = false; }
        return this.dawn();
      case 'elect':
        if (!me.alive || a.a !== 'vote' || !valid) return;
        st.votes[p] = tg;
        if (this.alive().every(i => st.votes[i] != null)) return this.endElect();
        break;
      case 'debate':
        if (!me.alive || a.a !== 'ready') return;
        st.ready[p] = a.on === false ? 0 : 1;
        if (this.alive().every(i => st.ready[i])) return this.startVote(this.alive(), false);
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
        st.doyen = tg; this.say(`${this.name(tg)} devient le nouveau Chef.`);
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
      case 'debate': return this.startVote(this.alive(), false);
      case 'vote': return this.endVote();
      case 'trap': this.say('Le Policier n’a tiré sur personne.'); st.phase = ''; return this.resolve();
      case 'succ': { const o = this.alive(); st.doyen = o.length ? pick(o) : -1; if (st.doyen >= 0) this.say(`${this.name(st.doyen)} devient le nouveau Chef.`); st.phase = ''; return this.resolve(); }
    }
  }
  // Les robots jouent l'un après l'autre, avec un petit délai
  botMove() {
    const st = this.st;
    if (!st || st.phase === 'over') return false;
    const alive = this.alive(), others = i => alive.filter(j => j !== i);
    const suspects = i => {
      const me = st.players[i];
      if (me.role === 'oeil') { const w = alive.filter(j => st.seen[j] === 1); if (w.length) return w; }
      if (me.role === 'tueur') return alive.filter(j => st.players[j].role !== 'tueur');
      const L = st.lovers; const safe = L && L.includes(i) ? L : [];
      const c = others(i).filter(j => !safe.includes(j) && st.seen[j] !== 0);
      return c.length ? c : others(i);
    };
    for (const i of alive) {
      if (!this.isBot(i)) continue;
      const me = st.players[i];
      if (st.phase === 'setup') {
        if (me.role === 'echangeur' && st.acts.swap === null) { this.act(i, { a: 'swap', id: Math.random() < 0.5 ? pick(others(i)) : -1 }); return true; }
        if (me.role === 'valentin' && st.acts.love === null) { const o = shuffle(alive.slice()); this.act(i, { a: 'love', ids: [o[0], o[1]] }); return true; }
      }
      if (st.phase === 'night') {
        if (me.role === 'tueur' && st.acts.wolves[i] == null) {
          const L = st.lovers && st.lovers.includes(i) ? st.lovers : [];
          const prey = alive.filter(j => st.players[j].role !== 'tueur' && !L.includes(j));
          const mates = this.wolves().map(w => st.acts.wolves[w]).filter(t => t != null);
          this.act(i, { a: 'target', id: mates.length ? mates[0] : pick(prey.length ? prey : alive.filter(j => st.players[j].role !== 'tueur')) }); return true;
        }
        if (me.role === 'oeil' && st.acts.oracle < 0) { const u = others(i).filter(j => st.seen[j] == null); this.act(i, { a: 'target', id: pick(u.length ? u : others(i)) }); return true; }
      }
      if (st.phase === 'mage' && me.role === 'mage') {
        const kill = st.death && Math.random() < 0.3 ? pick(suspects(i).filter(j => j !== i)) : -1;
        this.act(i, { a: 'mage', save: st.victim !== i ? Math.random() < 0.6 : true, id: kill ?? -1 }); return true;
      }
      if (st.phase === 'elect' && st.votes[i] == null) { this.act(i, { a: 'vote', id: pick(alive) }); return true; }
      if (st.phase === 'debate' && !st.ready[i]) { this.act(i, { a: 'ready' }); return true; }
      if (st.phase === 'vote' && st.votes[i] == null) {
        const c = st.cands.filter(j => j !== i), s = suspects(i).filter(j => c.includes(j));
        if (c.length) { this.act(i, { a: 'vote', id: pick(s.length ? s : c) }); return true; }
      }
      if ((st.phase === 'trap' || st.phase === 'succ') && st.actor === i) { this.act(i, { a: 'target', id: pick(st.phase === 'trap' ? suspects(i).filter(j => j !== i) : others(i)) }); return true; }
    }
    // Un robot mort peut encore devoir agir (Policier, Chef)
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
    const showRole = i => over || i === seat || (!st.players[i].alive && this.cfg.reveal) || (mine === 'tueur' && st.players[i].role === 'tueur') || (me && !me.alive && this.cfg.reveal);
    const v = {
      game: 'moon', me: seat, ph: st.phase, set: { n: this.setNo || 1, of: this.cfg.sets || 1, next: this.nextAt ? Math.max(0, this.nextAt - t) : 0 }, day: st.day, night: st.night, log: st.log.slice(-6), winner: st.winner,
      tl: st.deadline ? Math.max(0, st.deadline - t) : null, doyen: st.doyen, comp: st.comp,
      pl: st.players.map((p, i) => ({ n: p.name, a: p.alive ? 1 : 0, r: showRole(i) ? p.role : null, b: this.isBot(i) ? 1 : 0, rd: st.ready[i] ? 1 : 0, vt: st.votes[i] != null ? 1 : 0 })),
      actor: st.actor, cands: st.phase === 'vote' ? st.cands : null, revote: st.revote,
    };
    if (st.phase === 'vote' || st.phase === 'elect') v.tally = this.tally(st.phase === 'vote');
    if (me) {
      v.my = { role: mine, vote: st.votes[seat] ?? null };
      if (st.phase === 'night' && me.alive) {
        if (mine === 'tueur') v.my.pack = Object.fromEntries(this.wolves().map(w => [w, st.acts.wolves[w] ?? null]));
        if (mine === 'oeil') v.my.pick = st.acts.oracle;
        if (mine === 'garcon') v.my.spy = Object.values(st.acts.wolves).filter(t => t != null);
      }
      if (st.phase === 'setup' && me.alive) {
        if (mine === 'echangeur') v.my.done = st.acts.swap !== null ? 1 : 0;
        if (mine === 'valentin') v.my.done = st.acts.love !== null ? 1 : 0;
      }
      if (mine === 'oeil') v.my.seen = st.seen;
      if (mine === 'mage') { v.my.life = st.life ? 1 : 0; v.my.death = st.death ? 1 : 0; if (st.phase === 'mage') v.my.victim = st.victim; }
      v.my.note = [me.note, me.note2].filter(Boolean).join(' ');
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
    if (ch === 'meute' && me && me.role === 'tueur' && me.alive && playing) chan = 'meute';
    else if (playing && me && !me.alive) chan = 'morts';
    else if (playing && !me) chan = 'morts';
    const to = p => {
      if (!playing || chan === 'village') return true;
      const j = this.seatOf(p.pid), q = j >= 0 ? st.players[j] : null;
      if (chan === 'meute') return q && q.role === 'tueur';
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

const api = { MoonRoom, ROLES, compose };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MajinMoon = api;
})();
