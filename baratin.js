// Majin Game · Bar-Ratin : jeu de bluff au comptoir. Pose tes cartes face cachée en annonçant le cocktail du jour…
// ou crie « Baratin ! » si tu penses que le joueur d'avant ment. Le perdant boit un verre mystère (ou perd un jeton).
(function (P) {
const { now, shuffle, pick, less, dropIn } = P.util;
const BOTS = ['Robot Shaker', 'Robot Zeste', 'Robot Glaçon', 'Robot Paille', 'Robot Zitouns'];
// Cartes : Citron, Cerise, Zitouns, et le Glaçon qui compte pour n'importe quel cocktail
const KINDS = ['L', 'C', 'O'];
const NAMES = { L: 'Citron', C: 'Cerise', O: 'Zitouns', G: 'Glaçon' };
const HAND = 5, GLASSES = 6;
const HATS = 8, COLS = 8;
class BaratinRoom extends P.PartyRoom {
  constructor(code) { super(code, 'baratin'); }
  get min() { return 1; } // le 2e joueur peut être un robot
  get max() { return 6; }
  get chain() { return true; }
  get minMsg() { return 'Il faut au moins 2 joueurs : invite un ami ou ajoute un robot.'; }
  cleanCfg(c) {
    return {
      mode: c.mode === 'jetons' ? 'jetons' : 'verre',
      lives: [2, 3, 5].includes(+c.lives) ? +c.lives : 3,
      time: [20, 30, 45, 60].includes(+c.time) ? +c.time : 30,
      bots: ['auto', '0', '1', '2', '3', '4', '5'].includes(String(c.bots)) ? String(c.bots) : 'auto',
    };
  }
  bots() {
    const humans = this.players.filter(p => p.online).length;
    const n = this.cfg.bots === 'auto' ? (humans === 1 ? 3 : 0) : +this.cfg.bots;
    return BOTS.slice(0, Math.max(0, Math.min(this.max - humans, n)));
  }
  start() {
    const humans = this.players.filter(p => p.online).length;
    if (Math.min(this.max, humans + this.bots().length) < 2) return false;
    return super.start();
  }
  begin() {
    const st = this.st, n = this.seats.length;
    st.alive = this.seats.map(() => true);
    st.lives = this.seats.map(() => this.cfg.lives);
    st.tray = this.seats.map(() => GLASSES);
    st.look = this.seats.map((s, i) => (this.looks && s.pid && this.looks[s.pid]) || { h: (i * 3) % HATS, c: i % COLS }); st.rd = this.seats.map(() => 0);
    st.out = []; st.hist = []; st.dealId = 0; st.playId = 0; st.callId = 0; st.shotId = 0;
    st.turn = Math.floor(Math.random() * n);
    this.say(this.cfg.mode === 'verre' ? 'Bienvenue au Bar-Ratin ! Le perdant de chaque accusation boit un verre mystère : 6 verres, un seul Tord-Boyaux…' : `Bienvenue au Bar-Ratin ! Chacun a ${this.cfg.lives} jetons de confiance. Le dernier joueur encore à table gagne.`);
    // Avant la première manche, chacun choisit son look ; la partie commence quand tout le monde est prêt
    if (this.setNo > 1) return this.deal();
    st.phase = 'look'; st.deadline = now() + 45000;
    this.say('Choisissez votre look : la partie commence quand tout le monde est prêt.');
  }
  here(i) { const s = this.seats[i]; return !!s && s.k !== 'bot' && !!(this.players.find(p => p.pid === s.pid) || {}).online; }
  after() {
    const st = this.st;
    if (st && st.phase === 'look' && !this.paused && this.seats.every((s, i) => !this.here(i) || st.rd[i])) this.deal();
    return super.after();
  }
  get minLive() { return 2; }
  clockKey() { return this.st.phase === 'play' ? 'time' : null; }
  // Jetons changés en pleine partie : la différence s'ajoute (ou se retire) pour ceux encore à table
  applyCfg(before) {
    const st = this.st, d = this.cfg.lives - before.lives;
    if (d) st.lives = st.lives.map((l, i) => st.alive[i] ? Math.max(1, l + d) : l);
    if (st.phase === 'shot' && this.cfg.mode === 'jetons') this.punish();
  }
  addSeat() {
    const st = this.st, i = this.seats.length - 1;
    st.alive.push(true); st.lives.push(this.cfg.lives); st.tray.push(GLASSES); st.look.push({ h: (i * 3) % HATS, c: i % COLS }); st.rd.push(0);
    if (st.hand) st.hand.push([]); // il reçoit ses cartes à la prochaine tournée
  }
  dropSeat(i) {
    const st = this.st, was = st.alive[i];
    const busy = was && ((st.phase === 'play' && (st.turn === i || (st.pile && st.pile.p === i))) || (st.reveal && ['reveal', 'shot', 'shotres'].includes(st.phase) && [st.reveal.by, st.reveal.who].includes(i)));
    this.seats.splice(i, 1);
    for (const k of ['alive', 'lives', 'tray', 'look', 'hand', 'rd']) if (st[k]) st[k].splice(i, 1);
    st.out = dropIn(st.out, i); st.hist = st.hist.filter(x => x.p !== i).map(x => Object.assign(x, { p: less(x.p, i) }));
    st.turn = less(st.turn, i) % Math.max(1, this.seats.length);
    if (st.starter != null) st.starter = less(st.starter, i) % Math.max(1, this.seats.length);
    if (st.pile) st.pile = st.pile.p === i ? null : Object.assign(st.pile, { p: less(st.pile.p, i) });
    if (st.reveal) for (const k of ['by', 'who', 'loser']) st.reveal[k] = less(st.reveal[k], i);
    if (st.shot) st.shot.p = less(st.shot.p, i);
    const al = this.alive();
    if (al.length <= 1 && this.seats.length > 1) return this.win(al[0]);
    if (busy) { if (!st.alive[st.turn]) st.turn = this.nextFrom(st.turn).j; st.starter = null; this.deal(); }
  }
  alive() { return this.seats.map((s, i) => i).filter(i => this.st.alive[i]); }
  // Nouvelle tournée : nouvelles cartes et nouveau cocktail du jour
  deal() {
    const st = this.st, al = this.alive(), need = al.length * HAND;
    const g = Math.max(2, Math.round(need / 9)), deck = [];
    for (let k = 0; deck.length < need + 4 - g; k++) deck.push(KINDS[k % 3]);
    for (let k = 0; k < g; k++) deck.push('G');
    shuffle(deck);
    st.hand = this.seats.map((s, i) => st.alive[i] ? deck.splice(0, HAND) : []);
    st.cocktail = pick(KINDS);
    st.pile = null; st.claims = 0; st.reveal = null; st.shot = null;
    st.dealId++; st.phase = 'deal'; st.deadline = now() + 2200;
    st.mustCall = false;
    this.say(`Nouvelle tournée ! Cocktail du jour : ${NAMES[st.cocktail]}.`);
  }
  withCards(i) { return this.st.alive[i] && this.st.hand[i].length > 0; }
  // Joueur suivant : le prochain vivant qui a encore des cartes ; s'il n'y en a plus, le suivant vivant doit accuser
  nextFrom(i) {
    const st = this.st, n = this.seats.length;
    for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (j !== i && this.withCards(j)) return { j, must: false }; }
    for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (j !== i && st.alive[j]) return { j, must: true }; }
    return { j: i, must: true };
  }
  toPlay(i, must) {
    const st = this.st;
    st.turn = i; st.phase = 'play'; st.mustCall = !!(must && st.pile);
    st.deadline = now() + this.cfg.time * 1000;
  }
  play(p, idx) {
    const st = this.st, h = st.hand[p];
    idx = [...new Set((idx || []).map(Number))].filter(k => k >= 0 && k < h.length);
    if (!idx.length || idx.length > 3) return false;
    const cards = idx.map(k => h[k]);
    st.hand[p] = h.filter((c, k) => !idx.includes(k));
    st.pile = { p, cards, n: cards.length };
    st.claims += cards.length; st.playId++;
    st.hist.push({ p, n: cards.length });
    this.say(`${this.name(p)} pose ${cards.length} carte${cards.length > 1 ? 's' : ''} : « ${cards.length} ${NAMES[st.cocktail]}${cards.length > 1 ? 's' : ''} ! »`);
    const nx = this.nextFrom(p);
    this.toPlay(nx.j, nx.must);
    return true;
  }
  call(p) {
    const st = this.st, pl = st.pile;
    if (!pl || pl.p === p) return false;
    const lie = pl.cards.some(c => c !== st.cocktail && c !== 'G');
    const loser = lie ? pl.p : p;
    st.reveal = { by: p, who: pl.p, cards: pl.cards, lie, loser };
    st.callId++; st.phase = 'reveal'; st.deadline = now() + 3800;
    this.say(`${this.name(p)} crie « Baratin ! » contre ${this.name(pl.p)}… ${lie ? 'c’était bien du bluff !' : 'mais c’était la vérité !'}`);
    return true;
  }
  // Conséquence pour le perdant
  punish() {
    const st = this.st, L = st.reveal.loser;
    if (this.cfg.mode === 'jetons') {
      st.lives[L]--;
      st.shot = { p: L, bad: st.lives[L] <= 0, left: st.lives[L], jet: 1 };
      this.say(st.lives[L] > 0 ? `${this.name(L)} perd un jeton de confiance (${st.lives[L]} restant${st.lives[L] > 1 ? 's' : ''}).` : `${this.name(L)} n’a plus de jeton : il quitte la table !`);
      if (st.lives[L] <= 0) this.knockOut(L);
      st.shotId++; st.phase = 'shotres'; st.deadline = now() + 3000;
      return;
    }
    st.phase = 'shot'; st.shot = { p: L }; st.deadline = now() + 15000;
    this.say(`${this.name(L)} doit boire un verre mystère (${st.tray[L]} verre${st.tray[L] > 1 ? 's' : ''} sur son plateau, un seul Tord-Boyaux).`);
  }
  drink(p) {
    const st = this.st;
    if (st.phase !== 'shot' || st.shot.p !== p) return false;
    const bad = Math.random() < 1 / st.tray[p];
    st.tray[p] = Math.max(1, st.tray[p] - 1);
    st.shot = { p, bad, left: st.tray[p] };
    st.shotId++; st.phase = 'shotres'; st.deadline = now() + 3800;
    if (bad) { this.say(`${this.name(p)} boit… le Tord-Boyaux ! Il s’écroule sous la table.`); this.knockOut(p); }
    else this.say(`${this.name(p)} boit… de l’eau pétillante. Ouf !`);
    return true;
  }
  knockOut(p) { const st = this.st; st.alive[p] = false; st.hand[p] = []; st.out.push(p); }
  afterShot() {
    const st = this.st, al = this.alive();
    if (al.length <= 1) return this.win(al[0]);
    const L = st.shot.p;
    this.deal();
    st.starter = st.alive[L] ? L : this.nextFrom(L).j;
  }
  win(w) {
    const st = this.st;
    st.winner = w;
    st.rank = [w, ...st.out.slice().reverse()].filter(i => i != null);
    if (this.seats.length > 1) st.rank.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`${this.name(w)} est le dernier au comptoir : victoire !`);
    this.finish();
  }
  act(p, a) {
    const st = this.st;
    if (!st || p < 0 || !a) return;
    if (a.a === 'ready' && st.phase === 'look') { st.rd[p] = a.on === false ? 0 : 1; return this.after(); }
    if (a.a === 'look') {
      if (st.phase !== 'look') return;
      const h = Math.round(+a.h), c = Math.round(+a.c);
      if (h >= 0 && h < HATS && c >= 0 && c < COLS) { st.look[p] = { h, c }; const s = this.seats[p]; if (s.pid) { this.looks = this.looks || {}; this.looks[s.pid] = st.look[p]; } }
      return this.after();
    }
    if (st.phase === 'play' && p === st.turn) {
      if (a.a === 'call' && st.pile) { if (!this.call(p)) return; }
      else if (a.a === 'play' && !st.mustCall && st.hand[p].length) { if (!this.play(p, a.cards)) return; }
      else return;
      return this.after();
    }
    if (st.phase === 'shot' && a.a === 'drink' && this.drink(p)) return this.after();
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'look') return this.deal();
    if (st.phase === 'deal') { const s = st.starter != null && st.alive[st.starter] ? st.starter : st.turn; st.starter = null; return this.toPlay(this.withCards(s) ? s : this.nextFrom(s).j, false); }
    if (st.phase === 'play') {
      this.say(`${this.name(st.turn)} hésite trop : le barman joue pour lui.`);
      if (st.mustCall || !st.hand[st.turn].length) return void this.call(st.turn);
      return void this.play(st.turn, [Math.floor(Math.random() * st.hand[st.turn].length)]);
    }
    if (st.phase === 'reveal') return this.punish();
    if (st.phase === 'shot') return void this.drink(st.shot.p);
    if (st.phase === 'shotres') return this.afterShot();
  }
  // Les robots : ils bluffent quand il le faut et se méfient des grosses annonces
  botMove() {
    const st = this.st;
    if (!st || st.phase === 'over') return false;
    if (st.phase === 'shot' && this.isBot(st.shot.p)) return this.drink(st.shot.p);
    if (st.phase !== 'play' || !this.isBot(st.turn)) return false;
    const p = st.turn, h = st.hand[p], good = h.map((c, k) => c === st.cocktail || c === 'G' ? k : -1).filter(k => k >= 0);
    if (st.pile) {
      if (st.mustCall || !h.length) return this.call(p);
      const total = this.seats.length * HAND, trueMax = Math.ceil(total / 3) + Math.max(2, Math.round(total / 9));
      const seen = good.length, claimed = st.claims;
      let sus = 0.12 + 0.1 * st.pile.n;
      if (claimed + seen > trueMax * 0.8) sus += 0.35;
      if (!good.length) sus += 0.15;
      if (Math.random() < sus) return this.call(p);
    }
    if (!h.length) return this.call(p);
    let idx;
    if (good.length) { idx = shuffle(good.slice()).slice(0, Math.min(good.length, Math.random() < 0.6 ? 1 : 2)); if (Math.random() < 0.2) { const bad = h.map((c, k) => k).filter(k => !idx.includes(k)); if (bad.length && idx.length < 3) idx.push(pick(bad)); } }
    else idx = [Math.floor(Math.random() * h.length)];
    return this.play(p, idx);
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st || st.phase === 'over') return;
    const bot = (st.phase === 'play' && this.isBot(st.turn)) || (st.phase === 'shot' && this.isBot(st.shot.p));
    if (!bot) return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, st.phase === 'shot' ? 2200 : 1300 + Math.random() * 1500);
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    const rev = st.phase === 'reveal' || st.phase === 'shot' || st.phase === 'shotres';
    Object.assign(v, {
      cfg: this.cfg, alive: st.alive, rd: st.rd, lives: st.lives, tray: st.tray, look: st.look, turn: st.phase === 'look' ? null : st.turn, cocktail: st.cocktail,
      counts: (st.hand || []).map(h => h.length), hand: seat >= 0 && st.hand ? st.hand[seat] : [],
      pile: st.pile ? { p: st.pile.p, n: st.pile.n, cards: rev && st.reveal ? st.reveal.cards : null } : null,
      claims: st.claims || 0, mustCall: st.mustCall, reveal: rev ? st.reveal : null, shot: st.phase === 'shot' || st.phase === 'shotres' ? st.shot : null,
      dealId: st.dealId, playId: st.playId, callId: st.callId, shotId: st.shotId, winner: st.winner, rank: st.rank, out: st.out,
    });
    return v;
  }
}
P.games.baratin = BaratinRoom;
P.BARATIN = { NAMES, HATS, COLS };
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
