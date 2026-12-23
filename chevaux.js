// Majin Game · Cavalcade : course de chevaux sur un plateau en croix (2 à 4 écuries).
// Il faut un 6 pour sortir un cheval ; on avance du nombre du dé ; tomber sur un cheval adverse le renvoie à l'écurie ;
// on finit dans son couloir d'arrivée (4 cases) avec le compte exact. Un 6 fait rejouer.
(function (P) {
const { now, shuffle, less } = P.util;
const RING = 40, LAST = 43; // 0..39 : tour du plateau, 40..43 : couloir d'arrivée
const COLORS = ['rouge', 'bleu', 'jaune', 'vert'];
const BOTS = ['Robot Éclair', 'Robot Tornade', 'Robot Comète'];

class ChevauxRoom extends P.PartyRoom {
  get chain() { return true; }
  constructor(code) { super(code, 'chevaux'); }
  get min() { return 1; }
  get max() { return 4; }
  get minMsg() { return 'Il faut au moins 2 écuries : invite un ami ou ajoute un robot.'; }
  cleanCfg(c) {
    return { bots: ['auto', '0', '1', '2', '3'].includes(String(c.bots)) ? String(c.bots) : 'auto', horses: [2, 4].includes(+c.horses) ? +c.horses : 4, time: [10, 20, 30].includes(+c.time) ? +c.time : 20 };
  }
  bots() {
    const humans = Math.min(4, this.players.filter(p => p.online).length);
    let n = this.cfg.bots === 'auto' ? (humans === 1 ? 3 : 0) : +this.cfg.bots;
    n = Math.max(0, Math.min(4 - humans, n));
    return BOTS.slice(0, n);
  }
  start() {
    // Il faut au moins 2 écuries (joueurs ou robots)
    const humans = Math.min(4, this.players.filter(p => p.online).length);
    if (humans + this.bots().length < 2) return false;
    return super.start();
  }
  begin() {
    const st = this.st, n = this.seats.length;
    // À 2, les écuries se font face
    st.col = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    st.h = this.seats.map(() => Array(this.cfg.horses).fill(-1));
    st.turn = Math.floor(Math.random() * n); st.die = 0; st.moves = []; st.last = null; st.six = 0;
    this.say(`Cavalcade avec ${this.cfg.horses} chevaux par écurie. Il faut un 6 pour sortir un cheval.`);
    this.say(`${this.name(st.turn)} commence.`);
    this.toRoll();
  }
  toRoll() { const st = this.st; st.phase = 'roll'; st.die = 0; st.moves = []; st.deadline = now() + this.cfg.time * 1000; }
  ring(p, rel) { return (this.st.col[p] * 10 + rel) % RING; }
  // Coups possibles pour le joueur p avec le dé d
  legal(p, d) {
    const st = this.st, mine = st.h[p], out = [];
    mine.forEach((pos, k) => {
      let to;
      if (pos < 0) { if (d !== 6) return; to = 0; }
      else { to = pos + d; if (to > LAST) return; }
      if (mine.some((q, j) => j !== k && q === to)) return; // pas deux chevaux de la même écurie sur une case
      out.push({ k, to });
    });
    return out;
  }
  // Cheval adverse sur la case du tour d'indice r ?
  victim(p, r) {
    const st = this.st;
    for (let o = 0; o < st.h.length; o++) {
      if (o === p) continue;
      const k = st.h[o].findIndex(pos => pos >= 0 && pos < RING && this.ring(o, pos) === r);
      if (k >= 0) return { o, k };
    }
    return null;
  }
  roll(p) {
    const st = this.st;
    st.die = 1 + Math.floor(Math.random() * 6);
    st.moves = this.legal(p, st.die);
    st.rollId = (st.rollId || 0) + 1;
    if (!st.moves.length) {
      this.say(`${this.name(p)} fait ${st.die} : aucun cheval ne peut bouger.`);
      st.phase = 'show'; st.deadline = now() + 1500;
    } else {
      st.phase = 'move'; st.deadline = now() + this.cfg.time * 1000;
      // Un seul choix possible (ou des choix identiques, comme sortir un cheval de l'écurie) : il se joue tout seul
      const uniq = new Set(st.moves.map(m => st.h[p][m.k] + '>' + m.to));
      st.auto = uniq.size === 1 ? 1 : 0;
      if (st.auto) st.deadline = now() + 1100;
    }
  }
  move(p, k) {
    const st = this.st, m = st.moves.find(x => x.k === k);
    if (!m) return false;
    const from = st.h[p][k];
    st.h[p][k] = m.to;
    let txt = from < 0 ? `${this.name(p)} sort un cheval` : m.to >= RING ? `${this.name(p)} rentre un cheval au couloir d’arrivée` : `${this.name(p)} avance de ${st.die}`;
    let cap = null;
    if (m.to < RING) {
      const v = this.victim(p, this.ring(p, m.to));
      if (v) { st.h[v.o][v.k] = -1; cap = v; txt += ` et renvoie un cheval de ${this.name(v.o)} à l’écurie !`; }
    }
    this.say(txt + (cap ? '' : '.'));
    st.last = { p, k, from, to: m.to, cap: cap ? [cap.o, cap.k] : null, id: (st.last ? st.last.id : 0) + 1 };
    if (st.h[p].every(pos => pos >= RING)) { this.win(p); return true; }
    if (st.die === 6 && st.six < 2) { st.six++; this.say(`${this.name(p)} a fait 6 : il rejoue.`); this.toRoll(); }
    else this.nextTurn();
    return true;
  }
  nextTurn() { const st = this.st; st.six = 0; st.turn = (st.turn + 1) % this.seats.length; this.toRoll(); }
  progress(p) { return this.st.h[p].reduce((s, pos) => s + (pos < 0 ? -2 : pos), 0); }
  win(p) {
    const st = this.st;
    st.winner = p;
    st.rank = this.seats.map((s, i) => i).sort((a, b) => (b === p) - (a === p) || this.progress(b) - this.progress(a));
    if (this.seats.length > 1) st.rank.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`${this.name(p)} a rentré tous ses chevaux : victoire !`);
    this.finish();
  }
  act(p, a) {
    const st = this.st;
    if (!st || p !== st.turn || !a) return;
    if (a.a === 'roll' && st.phase === 'roll') this.roll(p);
    else if (a.a === 'move' && st.phase === 'move') { if (!this.move(p, Number(a.k))) return; }
    else return;
    this.after();
  }
  best(p) {
    const st = this.st;
    let top = null, sc = -1e9;
    for (const m of st.moves) {
      const from = st.h[p][m.k];
      let s = m.to;
      if (m.to < RING && this.victim(p, this.ring(p, m.to))) s += 60;
      if (from < 0) s += 45;
      if (m.to >= RING) s += 40;
      // Danger : un adversaire juste derrière (1 à 6 cases)
      const danger = pos => pos >= 0 && pos < RING && st.h.some((hs, o) => o !== p && hs.some(q => q >= 0 && q < RING && (this.ring(p, pos) - this.ring(o, q) + RING) % RING >= 1 && (this.ring(p, pos) - this.ring(o, q) + RING) % RING <= 6));
      if (from >= 0 && danger(from)) s += 15;
      if (danger(m.to)) s -= 20;
      s += Math.random() * 4;
      if (s > sc) { sc = s; top = m; }
    }
    return top;
  }
  botMove() {
    const st = this.st;
    if (!st || st.phase === 'over' || !this.isBot(st.turn)) return false;
    if (st.phase === 'roll') { this.roll(st.turn); return true; }
    if (st.phase === 'move') { const m = this.best(st.turn); return m ? this.move(st.turn, m.k) : false; }
    return false;
  }
  // Les robots jouent un peu plus vite qu'aux autres jeux
  schedule() {
    clearTimeout(this.botTimer);
    if (!this.st || this.st.phase === 'over' || !this.isBot(this.st.turn)) return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, this.st.phase === 'roll' ? 700 : 900);
  }
  get minLive() { return 2; }
  clockKey() { const st = this.st; return st.phase === 'roll' || (st.phase === 'move' && !st.auto) ? 'time' : null; }
  // Nombre de chevaux changé en pleine partie : on ajoute des chevaux à l'écurie, ou on garde les plus avancés
  applyCfg(before) {
    const st = this.st, n = this.cfg.horses;
    if (before.horses === n) return;
    st.h = st.h.map(h => h.length < n ? [...h, ...Array(n - h.length).fill(-1)] : h.slice().sort((a, b) => b - a).slice(0, n));
    st.last = null;
    this.say(`Chaque écurie a maintenant ${n} chevaux.`);
    const w = st.h.findIndex(h => h.every(pos => pos >= RING));
    if (w >= 0) return this.win(w);
    if (st.phase === 'move') this.toRoll();
  }
  addSeat() { const st = this.st; st.col.push([0, 1, 2, 3].find(c => !st.col.includes(c))); st.h.push(Array(this.cfg.horses).fill(-1)); }
  dropSeat(i) {
    const st = this.st, mine = st.turn === i;
    this.seats.splice(i, 1); st.col.splice(i, 1); st.h.splice(i, 1); st.last = null;
    st.turn = less(st.turn, i) % Math.max(1, this.seats.length);
    if (mine) { st.six = 0; this.toRoll(); }
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'show') return this.nextTurn();
    if (st.phase === 'roll') { this.say(`${this.name(st.turn)} tarde : le dé est lancé pour lui.`); return this.roll(st.turn); }
    if (st.phase === 'move') { const m = st.auto ? st.moves[0] : this.best(st.turn); if (m) this.move(st.turn, m.k); }
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    Object.assign(v, { col: st.col, h: st.h, turn: st.turn, die: st.die, rollId: st.rollId || 0, last: st.last, auto: st.phase === 'move' ? st.auto || 0 : 0, six: st.six || 0, winner: st.winner, rank: st.rank, cfg: this.cfg, moves: seat === st.turn ? st.moves : [] });
    return v;
  }
}
ChevauxRoom.COLORS = COLORS;
P.games.chevaux = ChevauxRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
