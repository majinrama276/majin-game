// Majin Game · Black Zitoun : un blackjack où l'on mise des Zitoun (monnaie du jeu, rien de réel).
// Tout le monde joue contre la banque. Celui qui a le plus de Zitoun à la fin gagne la partie.
(function (P) {
const { now, shuffle, clampN } = P.util;
const BOTS = ['Robot Picholine', 'Robot Kalamata', 'Robot Tapenade', 'Robot Noyau', 'Robot Pressoir', 'Robot Lucques'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['H', 'S', 'D', 'C'];
const DECKS = 6, MIN = 5, MAXH = 3;
// ---------- Cartes : « 10H » = 10 de cœur ----------
const rank = c => c.slice(0, -1);
const val = c => { const r = rank(c); return r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r; };
// Total d'une main ; soft = un As compte encore pour 11
function total(cards) {
  let t = 0, a = 0;
  for (const c of cards) { t += val(c); if (rank(c) === 'A') a++; }
  while (t > 21 && a) { t -= 10; a--; }
  return { t, soft: a > 0 };
}
const natural = h => h.c.length === 2 && !h.split && total(h.c).t === 21;
// Conseil : la stratégie de base du blackjack (aussi utilisée par les robots)
function advise(cards, up, canDouble, canSplit) {
  const d = val(up), { t, soft } = total(cards), dbl = other => canDouble ? 'double' : other;
  if (canSplit) {
    const v = val(cards[0]);
    if (v === 11 || v === 8) return 'split';
    if (v === 9 && d <= 9 && d !== 7) return 'split';
    if ((v === 7 || v === 3 || v === 2) && d <= 7) return 'split';
    if (v === 6 && d <= 6) return 'split';
    if (v === 4 && (d === 5 || d === 6)) return 'split';
  }
  if (soft) {
    if (t >= 19) return 'stand';
    if (t === 18) return d >= 3 && d <= 6 ? dbl('stand') : d <= 8 ? 'stand' : 'hit';
    if ((t === 17 && d >= 3 && d <= 6) || (t >= 15 && t <= 16 && d >= 4 && d <= 6) || (t >= 13 && t <= 14 && d >= 5 && d <= 6)) return dbl('hit');
    return 'hit';
  }
  if (t >= 17) return 'stand';
  if (t >= 13) return d <= 6 ? 'stand' : 'hit';
  if (t === 12) return d >= 4 && d <= 6 ? 'stand' : 'hit';
  if ((t === 11 && d <= 10) || (t === 10 && d <= 9) || (t === 9 && d >= 3 && d <= 6)) return dbl('hit');
  return 'hit';
}

class BlackZitounRoom extends P.PartyRoom {
  constructor(code) { super(code, 'blackzitoun'); }
  get min() { return 1; }
  get max() { return 7; }
  get chain() { return true; }
  cleanCfg(c) {
    return {
      start: [50, 100, 200, 500].includes(+c.start) ? +c.start : 100,
      hands: clampN(c.hands, 30, 10),
      time: [15, 20, 30, 45].includes(+c.time) ? +c.time : 20,
      rebuy: c.rebuy !== false,
      help: c.help !== false,
      bots: ['auto', '0', '1', '2', '3', '4', '5', '6'].includes(String(c.bots)) ? String(c.bots) : 'auto',
    };
  }
  bots() {
    const humans = this.players.filter(p => p.online).length;
    const n = this.cfg.bots === 'auto' ? (humans === 1 ? 2 : 0) : +this.cfg.bots;
    return BOTS.slice(0, Math.max(0, Math.min(this.max - humans, n)));
  }
  begin() {
    const st = this.st, each = v => this.seats.map(() => v);
    st.stack = each(this.cfg.start); st.debt = each(0); st.delta = each(0); st.bj = each(0);
    st.bet = each(null); st.lastBet = each(0); st.hands = this.seats.map(() => []); st.pts = each(this.cfg.start);
    st.cfg = { ...this.cfg }; st.botCfg = this.cfg.bots;
    st.dealer = []; st.shown = false; st.shoe = []; st.round = 0; st.turn = -1; st.hi = 0;
    this.say(`Bienvenue à la table ! Chacun reçoit ${this.cfg.start} Zitoun. La partie dure ${this.cfg.hands} donne${this.cfg.hands > 1 ? 's' : ''}.`);
    this.openBets();
  }
  online(i) { return this.isBot(i) || !!(this.players.find(p => p.pid === (this.seats[i] || {}).pid) || {}).online; }
  // Points affichés : les Zitoun du joueur, mises en cours comprises, moins ce qu'il doit à la banque
  sync() {
    const st = this.st;
    st.pts = this.seats.map((s, i) => st.stack[i] - st.debt[i] + (st.phase === 'bet' ? st.bet[i] || 0 : st.phase === 'pay' || st.phase === 'over' ? 0 : st.hands[i].reduce((n, h) => n + h.bet, 0)));
  }
  draw() {
    const st = this.st;
    if (!st.shoe.length) { for (let k = 0; k < DECKS; k++) for (const s of SUITS) for (const r of RANKS) st.shoe.push(r + s); shuffle(st.shoe); }
    return st.shoe.pop();
  }

  // ---------- 1. Les mises ----------
  openBets() {
    const st = this.st;
    st.round++; st.phase = 'bet'; st.turn = -1; st.hi = 0;
    st.dealer = []; st.shown = false; st.bankbj = false;
    st.hands = this.seats.map(() => []); st.delta = this.seats.map(() => 0);
    if (st.shoe.length < DECKS * 13) st.shoe = []; // le sabot est remélangé au quart
    this.seats.forEach((s, i) => {
      if (st.stack[i] > 0 || !this.cfg.rebuy || st.debt[i]) return;
      const n = Math.round(this.cfg.start / 2);
      st.stack[i] = n; st.debt[i] = n;
      this.say(`${this.name(i)} est à sec : la banque lui prête ${n} Zitoun, à rendre à la fin.`);
    });
    st.bet = this.seats.map((s, i) => st.stack[i] > 0 ? null : 0);
    st.deadline = now() + (this.cfg.time + 5) * 1000;
    this.sync(); this.checkBets();
  }
  placeBet(i, n) {
    const st = this.st;
    n = Math.floor(+n);
    if (st.bet[i] !== null || !(n >= Math.min(MIN, st.stack[i]) && n <= st.stack[i])) return false;
    st.bet[i] = n; st.lastBet[i] = n; st.stack[i] -= n;
    if (!st.stack[i]) this.say(`${this.name(i)} mise tous ses Zitoun !`);
    this.sync(); this.checkBets();
    return true;
  }
  // On distribue dès que tous les joueurs présents ont misé
  checkBets() { const st = this.st; if (st.phase === 'bet' && st.bet.every((b, i) => b !== null || !this.online(i))) this.deal(); }

  // ---------- 2. La donne ----------
  deal() {
    const st = this.st;
    st.bet = st.bet.map(b => b || 0);
    const inn = this.seats.map((s, i) => i).filter(i => st.bet[i] > 0);
    if (!inn.length) return this.nextRound();
    for (const i of inn) st.hands[i] = [{ c: [], bet: st.bet[i], done: false }];
    for (let k = 0; k < 2; k++) { for (const i of inn) st.hands[i][0].c.push(this.draw()); st.dealer.push(this.draw()); }
    for (const i of inn) if (natural(st.hands[i][0])) { st.hands[i][0].done = true; st.bj[i]++; }
    st.bankbj = total(st.dealer).t === 21;
    st.phase = 'deal'; st.deadline = now() + (inn.length + 1) * 2 * 170 + 1300;
    this.sync();
  }

  // ---------- 3. Chacun son tour ----------
  next() {
    const st = this.st;
    // La banque a déjà un Black Zitoun : inutile de jouer, on la retourne tout de suite
    if (!st.bankbj) for (let i = Math.max(0, st.turn); i < this.seats.length; i++) {
      const k = st.hands[i].findIndex(h => !h.done);
      if (k < 0) continue;
      st.turn = i; st.hi = k; st.phase = 'play';
      st.deadline = now() + (this.online(i) ? this.cfg.time * 1000 : 1500);
      return;
    }
    st.turn = -1; st.phase = 'bank'; st.deadline = now() + 1500;
  }
  opts(i) {
    const st = this.st, h = st.hands[i][st.hi], two = h.c.length === 2, rich = st.stack[i] >= h.bet;
    return { double: two && rich, split: two && rich && st.hands[i].length < MAXH && val(h.c[0]) === val(h.c[1]) };
  }
  play(i, a) {
    const st = this.st, h = st.hands[i][st.hi], o = this.opts(i);
    if (a === 'stand') { h.done = true; this.next(); }
    else if (a === 'hit' || (a === 'double' && o.double)) {
      if (a === 'double') { st.stack[i] -= h.bet; h.bet *= 2; h.dbl = true; this.say(`${this.name(i)} double sa mise : ${h.bet} Zitoun.`); }
      h.c.push(this.draw());
      const t = total(h.c).t;
      if (t > 21) this.say(`${this.name(i)} dépasse 21 (${t}).`);
      if (t >= 21 || h.dbl) { h.done = true; this.next(); } else st.deadline = now() + this.cfg.time * 1000;
    } else if (a === 'split' && o.split) {
      const aces = rank(h.c[0]) === 'A', h2 = { c: [h.c.pop()], bet: h.bet, split: true, done: false };
      st.stack[i] -= h.bet; h.split = true;
      st.hands[i].splice(st.hi + 1, 0, h2);
      // Deux As séparés ne reçoivent qu'une carte chacun
      for (const x of [h, h2]) { x.c.push(this.draw()); x.done = aces || total(x.c).t === 21; }
      this.say(`${this.name(i)} sépare sa paire et joue deux mains.`);
      this.next();
    } else return false;
    this.sync();
    return true;
  }

  // ---------- 4. La banque, puis les gains ----------
  bankStep() {
    const st = this.st, live = st.hands.some(l => l.some(h => total(h.c).t <= 21 && !natural(h)));
    if (!st.shown) {
      st.shown = true;
      if (st.bankbj) this.say('La banque a un Black Zitoun !');
    } else st.dealer.push(this.draw());
    // Elle tire jusqu'à 17, sauf si plus aucune main n'est en jeu
    st.deadline = now() + 1300;
    if (total(st.dealer).t >= 17 || !live) st.bankDone = true;
  }
  settle() {
    const st = this.st, d = total(st.dealer).t;
    st.bankDone = false;
    this.seats.forEach((s, i) => {
      let back = 0, put = 0;
      for (const h of st.hands[i]) {
        const t = total(h.c).t, nat = natural(h);
        h.res = t > 21 ? 'bust' : nat && !st.bankbj ? 'bj' : st.bankbj && !nat ? 'lose' : d > 21 || t > d ? 'win' : t === d ? 'push' : 'lose';
        const ret = h.res === 'bj' ? h.bet + Math.ceil(h.bet * 1.5) : h.res === 'win' ? h.bet * 2 : h.res === 'push' ? h.bet : 0;
        h.gain = ret - h.bet; back += ret; put += h.bet;
      }
      st.stack[i] += back; st.delta[i] = back - put;
    });
    if (d > 21) this.say(`La banque saute avec ${d} !`);
    const won = this.seats.map((s, i) => i).filter(i => st.delta[i] > 0);
    this.say(won.length ? 'Gains : ' + won.map(i => `${this.name(i)} +${st.delta[i]}`).join(', ') + '.' : 'Personne ne gagne cette donne.');
    st.phase = 'pay'; st.deadline = now() + 6000;
    this.sync();
  }
  nextRound() {
    this.liveBots();
    const st = this.st, n = this.seats.length;
    const alive = this.seats.filter((s, i) => st.stack[i] > 0 || (this.cfg.rebuy && !st.debt[i])).length;
    if (st.round >= this.cfg.hands || !alive || (n > 1 && alive < 2)) return this.end();
    this.openBets();
  }
  end() {
    const st = this.st, n = this.seats.length;
    st.phase = 'pay'; this.sync();
    const by = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a]);
    // Ex aequo : même place et mêmes points
    st.rank = by.map(i => ({ i, k: by.filter(j => st.pts[j] > st.pts[i]).length + 1 }));
    if (n > 1) for (const r of st.rank) if (r.k <= 3) this.addScore(r.i, 4 - r.k);
    const win = st.rank.filter(r => r.k === 1).map(r => this.name(r.i));
    if (n > 1) this.say(`${win.length > 1 ? win.slice(0, -1).join(', ') + ' et ' + win[win.length - 1] : win[0]} ${win.length > 1 ? 'gagnent' : 'gagne'} avec ${st.pts[by[0]]} Zitoun !`);
    else this.say(`Partie finie avec ${st.pts[0]} Zitoun.`);
    st.turn = -1;
    this.finish();
  }

  // ---------- Réglages changés en pleine partie (admin) ----------
  // Temps, Zitoun de départ, donnes, prêt et conseil : tout de suite. Robots : à la donne suivante.
  liveCfg() {
    const st = this.st, old = st.cfg, c = this.cfg;
    if (!old || st.phase === 'over') return;
    st.cfg = { ...c };
    if (c.time !== old.time && (st.phase === 'bet' || st.phase === 'play')) st.deadline = now() + (c.time + (st.phase === 'bet' ? 5 : 0)) * 1000;
    if (c.start !== old.start) {
      // Chacun reçoit (ou rend) la différence, sans jamais descendre sous zéro
      st.stack = st.stack.map(n => Math.max(0, n + c.start - old.start));
      if (st.phase === 'bet') { st.bet = st.bet.map((b, i) => b === null && !st.stack[i] ? 0 : b === 0 && st.stack[i] ? null : b); this.checkBets(); }
      this.sync();
    }
  }
  liveBots() {
    const st = this.st;
    if (st.botCfg === this.cfg.bots) return;
    st.botCfg = this.cfg.bots;
    const per = ['stack', 'debt', 'delta', 'bj', 'bet', 'lastBet', 'hands', 'pts'], want = this.bots();
    for (let i = this.seats.length - 1; i >= 0; i--) if (this.isBot(i) && BOTS.includes(this.seats[i].name) && !want.includes(this.seats[i].name)) { this.seats.splice(i, 1); per.forEach(k => st[k].splice(i, 1)); }
    for (const b of want) if (this.seats.length < this.max && !this.seats.some(s => s.name === b)) {
      this.seats.push({ k: 'bot', name: b });
      per.forEach(k => st[k].push(k === 'stack' || k === 'pts' ? this.cfg.start : k === 'hands' ? [] : 0));
    }
  }
  after() { if (this.st) this.liveCfg(); super.after(); }

  // ---------- Déroulement ----------
  act(p, a) {
    const st = this.st;
    if (!st || p < 0 || !a) return;
    if (st.phase === 'bet' && a.a === 'bet') { if (this.placeBet(p, a.n)) this.after(); return; }
    if (st.phase !== 'play' || p !== st.turn) return;
    // hi et k : la main et le nombre de cartes que le joueur voyait (un double clic ne tire pas deux cartes)
    if (a.hi !== st.hi || a.k !== st.hands[p][st.hi].c.length) return;
    if (this.play(p, a.a)) this.after();
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'bet') {
      // Trop lent : mise minimale pour les présents, les absents passent la donne
      this.seats.forEach((s, i) => { if (st.phase === 'bet' && st.bet[i] === null && this.online(i)) { this.say(`${this.name(i)} hésite : mise minimale.`); this.placeBet(i, Math.min(MIN, st.stack[i])); } });
      this.checkBets();
      return;
    }
    if (st.phase === 'deal') return this.next();
    if (st.phase === 'play') { this.say(`${this.name(st.turn)} ne répond pas : il reste.`); return void this.play(st.turn, 'stand'); }
    if (st.phase === 'bank') return st.bankDone ? this.settle() : this.bankStep();
    if (st.phase === 'pay') return this.nextRound();
  }
  leave(pl, forGood) {
    super.leave(pl, forGood);
    const st = this.st;
    if (!st || st.phase === 'over') return;
    if (st.phase === 'bet') this.checkBets();
    else if (st.phase === 'play' && !this.online(st.turn)) st.deadline = Math.min(st.deadline, now() + 4000);
    this.after();
  }
  // Les robots suivent la stratégie de base avec quelques erreurs, et misent chacun à leur façon
  botMove() {
    const st = this.st;
    if (st.phase === 'bet') {
      const i = this.seats.findIndex((s, k) => this.isBot(k) && st.bet[k] === null);
      if (i < 0) return false;
      const style = [0.08, 0.15, 0.25][i % 3], n = Math.round(st.stack[i] * style * (0.6 + Math.random() * 0.9) / 5) * 5;
      return this.placeBet(i, Math.min(st.stack[i], Math.max(MIN, n)));
    }
    if (st.phase !== 'play' || !this.isBot(st.turn)) return false;
    const o = this.opts(st.turn), h = st.hands[st.turn][st.hi];
    let a = advise(h.c, st.dealer[0], o.double, o.split);
    const { t, soft } = total(h.c);
    if (!soft && t >= 12 && t <= 16 && Math.random() < 0.15) a = a === 'hit' ? 'stand' : 'hit';
    return this.play(st.turn, a);
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st) return;
    const bet = st.phase === 'bet' && this.seats.some((s, i) => this.isBot(i) && st.bet[i] === null);
    if (!bet && !(st.phase === 'play' && this.isBot(st.turn))) return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, bet ? 500 + Math.random() * 700 : 1100 + Math.random() * 700);
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat), mine = st.phase === 'play' && seat === st.turn;
    const cards = st.shown || !st.dealer.length ? st.dealer.slice() : [st.dealer[0], null]; // la 2e carte de la banque reste secrète
    return Object.assign(v, {
      cfg: this.cfg, round: st.round, turn: st.turn, hi: st.hi, stack: st.stack, debt: st.debt, bet: st.bet, delta: st.delta, bj: st.bj,
      last: seat >= 0 ? st.lastBet[seat] : 0, minBet: MIN,
      hands: st.hands.map(l => l.map(h => ({ c: h.c, bet: h.bet, dbl: h.dbl ? 1 : 0, done: h.done ? 1 : 0, bj: natural(h) ? 1 : 0, ...total(h.c), res: h.res || '', gain: h.gain || 0 }))),
      bank: { c: cards, ...total(cards.filter(Boolean)), shown: st.shown ? 1 : 0, bj: st.shown && st.bankbj ? 1 : 0 },
      opts: mine ? this.opts(seat) : null,
      tip: mine && this.cfg.help ? advise(st.hands[seat][st.hi].c, st.dealer[0], this.opts(seat).double, this.opts(seat).split) : '',
      rank: st.rank || null,
    });
  }
}
P.games.blackzitoun = BlackZitounRoom;
P.BLACKZITOUN = { total, advise, val };
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
