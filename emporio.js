// Majin Game · Emporio : « Devenez l'empereur de la ville ! »
// Jeu de plateau original : anneau de 36 cases autour du palais. 22 rues que l'acheteur baptise lui-même,
// Destins, Oubliettes du H, Trésor collectif (alimenté par les taxes et amendes), réseaux de transport.
// La partie a une durée limitée (tours ou minutes) : à la fin, la plus grosse fortune gagne.
(function (P) {
const { now, shuffle, pick, clean, norm } = P.util;
const N = 36, JAIL = 9, START_CASH = 1500, SALARY = 200, BAIL = 50, RENAME = 50, NAME_MS = 90000;
// Les 6 quartiers (couleur, coût d'une construction)
const Q = [
  { n: 'Les Docks', c: '#2a9d8f', b: 50 },
  { n: 'Le Vieux Marché', c: '#d9a441', b: 50 },
  { n: 'Les Jardins', c: '#6aa84f', b: 100 },
  { n: 'Le Quartier des Arts', c: '#8e5cc2', b: 100 },
  { n: 'La Haute Ville', c: '#b8325a', b: 150 },
  { n: 'Le Mont Impérial', c: '#1f4e8c', b: 150 },
];
const S = (q, p, n) => ({ t: 'street', q, p, n });
const D = { t: 'destin', n: 'Destin' };
const BOARD = [
  { t: 'start', n: 'Porte de la Cité' },
  S(0, 60, 'Quai des Mouettes'), D, S(0, 60, 'Rue des Cordages'), S(0, 80, 'Impasse du Phare'),
  { t: 'infra', k: 'rail', n: 'Gare du Levant', p: 200 },
  S(1, 100, 'Rue des Épices'), { t: 'tax', k: 'fixed', n: 'Octroi de la Cité', a: 100 }, S(1, 100, 'Place aux Herbes'),
  { t: 'jail', n: 'Les Oubliettes du H' },
  S(1, 120, 'Rue du Pain Chaud'), S(1, 120, 'Passage des Tisserands'),
  { t: 'infra', k: 'port', n: 'Port Impérial', p: 200 },
  S(2, 160, 'Allée des Tilleuls'), D, S(2, 160, 'Rue des Glycines'), S(2, 180, 'Square des Fontaines'), S(2, 200, 'Avenue des Roses'),
  { t: 'pot', n: 'Trésor collectif' },
  S(3, 220, 'Rue des Peintres'), S(3, 220, 'Place du Théâtre'),
  { t: 'infra', k: 'tele', n: 'Tour des Ondes', p: 200 },
  S(3, 240, 'Rue des Violons'), S(3, 260, 'Passage des Sculpteurs'),
  { t: 'infra', k: 'rail', n: 'Gare du Couchant', p: 200 },
  S(4, 280, 'Boulevard des Consuls'), D, { t: 'guet', n: 'Le Guet' }, S(4, 280, 'Rue des Ambassades'), S(4, 300, 'Place de la Couronne'), S(4, 320, 'Avenue des Lauriers'),
  { t: 'infra', k: 'air', n: 'Aéroport des Nuées', p: 200 },
  S(5, 350, 'Terrasse du Mont'), { t: 'tax', k: 'prestige', n: 'Taxe de prestige' }, S(5, 380, 'Allée des Aigles'), S(5, 400, 'Avenue de l’Empereur'),
];
const LEVEL_X = [1, 3, 8, 18, 30];            // loyer : terrain nu, 1 à 3 villas, palais
const NET_RENT = [0, 25, 50, 100, 160, 250];   // loyer d'une infrastructure selon le nombre possédé
const LIMITS = { r15: ['r', 15], r25: ['r', 25], r40: ['r', 40], m30: ['m', 30], m45: ['m', 45], m60: ['m', 60], none: ['n', 0] };
const BOTS = ['Robot Baron', 'Robot Duchesse', 'Robot Consul', 'Robot Marquise', 'Robot Doge'];
const BOT_NAMES = ['Rue des Boulons', 'Avenue du Silicium', 'Impasse des Circuits', 'Boulevard des Octets', 'Place du Processeur',
  'Allée des Engrenages', 'Rue de la Batterie', 'Quai des Câbles', 'Square du Wi-Fi', 'Passage des Pixels', 'Rue du Robot Rouillé',
  'Avenue des Algorithmes', 'Place des Diodes', 'Rue des Antennes', 'Boulevard du Bug', 'Allée de la Clé à Molette'];
const streetsOf = q => BOARD.map((c, i) => c.t === 'street' && c.q === q ? i : -1).filter(i => i >= 0);

class EmporioRoom extends P.PartyRoom {
  constructor(code) { super(code, 'emporio'); }
  get min() { return 1; }
  get max() { return 6; }
  get minMsg() { return 'Il faut au moins 2 joueurs : invite un ami ou ajoute un robot.'; }
  cleanCfg(c) {
    return {
      bots: ['auto', '0', '1', '2', '3', '4', '5'].includes(String(c.bots)) ? String(c.bots) : 'auto',
      limit: LIMITS[c.limit] ? c.limit : 'm45',
      time: [20, 30, 45, 60].includes(+c.time) ? +c.time : 30,
    };
  }
  bots() {
    const humans = Math.min(6, this.players.filter(p => p.online).length);
    let n = this.cfg.bots === 'auto' ? (humans === 1 ? 3 : 0) : +this.cfg.bots;
    return BOTS.slice(0, Math.max(0, Math.min(6 - humans, n)));
  }
  start() {
    const humans = Math.min(6, this.players.filter(p => p.online).length);
    if (humans + this.bots().length < 2) return false;
    return super.start();
  }
  begin() {
    const st = this.st;
    st.ps = this.seats.map((s, i) => ({ cash: START_CASH, pos: 0, jail: 0, cards: 0, out: 0, free: 0 }));
    st.cells = BOARD.map(c => c.t === 'street' || c.t === 'infra' ? { o: -1, l: 0, n: c.n } : null);
    st.pot = 100; st.round = 1; st.first = Math.floor(Math.random() * this.seats.length); st.turn = st.first;
    st.dice = [0, 0]; st.rollId = 0; st.dbl = 0; st.again = false; st.card = null; st.cardId = 0; st.moveId = 0; st.flash = null;
    st.deck = shuffle(DESTINS.map((d, k) => k)); st.startedAt = now();
    const [kind, n] = LIMITS[this.cfg.limit];
    st.lim = { k: kind, n, endAt: kind === 'm' ? now() + n * 60000 : 0 };
    this.say(`Emporio commence ! Chacun reçoit ${START_CASH} écus. ${this.limitText()}`);
    this.say(`${this.name(st.turn)} lance les dés en premier.`);
    this.toRoll();
  }
  limitText() { const l = this.st.lim; return l.k === 'r' ? `La partie dure ${l.n} tours.` : l.k === 'm' ? `La partie dure ${l.n} minutes.` : 'Partie jusqu’à la ruine (80 tours au maximum).'; }
  T() { return this.cfg.time * 1000; }
  toRoll() { const st = this.st; if (st.phase === 'over') return; st.phase = 'roll'; st.deadline = now() + this.T(); st.offer = null; st.travel = null; }
  toManage() {
    const st = this.st;
    if (st.phase === 'over') return;
    if (st.ps[st.turn].out) return this.endTurn();
    st.phase = 'manage'; st.deadline = now() + Math.min(this.T(), 20000);
  }
  flash(t, kind) { this.st.flash = { id: (this.st.flash ? this.st.flash.id : 0) + 1, t, k: kind || '' }; }
  alive() { return this.st.ps.map((p, i) => p.out ? -1 : i).filter(i => i >= 0); }

  // ---------- Argent ----------
  fortune(p) {
    const st = this.st;
    let f = st.ps[p].cash;
    st.cells.forEach((c, i) => { if (c && c.o === p) f += BOARD[i].p + (BOARD[i].t === 'street' ? c.l * Q[BOARD[i].q].b : 0); });
    return f;
  }
  // Paie amt à to (numéro de joueur, 'bank' ou 'pot'). Vend automatiquement si besoin ; faillite sinon.
  pay(p, amt, to) {
    const st = this.st, pl = st.ps[p];
    amt = Math.round(amt);
    if (amt <= 0 || pl.out) return true;
    if (pl.cash < amt) this.raise(p, amt);
    const paid = Math.min(amt, pl.cash);
    pl.cash -= paid;
    if (to === 'pot') st.pot += paid; else if (typeof to === 'number') st.ps[to].cash += paid;
    if (paid < amt) { this.bankrupt(p, to); return false; }
    return true;
  }
  // Vend des constructions puis des propriétés à moitié prix pour réunir la somme
  raise(p, need) {
    const st = this.st, pl = st.ps[p];
    const mine = () => st.cells.map((c, i) => c && c.o === p ? i : -1).filter(i => i >= 0);
    while (pl.cash < need) {
      const b = mine().filter(i => st.cells[i].l > 0).sort((a, c) => Q[BOARD[a].q].b - Q[BOARD[c].q].b)[0];
      if (b == null) break;
      this.sellOne(p, b, true);
    }
    while (pl.cash < need) {
      const i = mine().sort((a, c) => BOARD[a].p - BOARD[c].p)[0];
      if (i == null) break;
      this.sellOne(p, i, true);
    }
  }
  sellOne(p, i, forced) {
    const st = this.st, c = st.cells[i], b = BOARD[i];
    if (!c || c.o !== p) return false;
    if (b.t === 'street' && c.l > 0) {
      const back = Q[b.q].b / 2; c.l--; st.ps[p].cash += back;
      this.say(`${this.name(p)} ${forced ? 'doit vendre' : 'vend'} ${c.l === 3 ? 'le palais' : 'une villa'} de « ${c.n} » (+${back}).`);
      return true;
    }
    // On ne vend pas un terrain tant qu'il reste des constructions dans le quartier
    if (b.t === 'street' && streetsOf(b.q).some(j => st.cells[j].o === p && st.cells[j].l > 0)) return false;
    const back = b.p / 2; c.o = -1; c.l = 0; st.ps[p].cash += back;
    this.say(`${this.name(p)} ${forced ? 'doit revendre' : 'revend'} « ${c.n} » à la Cité (+${back}).`);
    return true;
  }
  bankrupt(p, to) {
    const st = this.st;
    st.ps[p].out = 1; st.ps[p].cash = 0; st.ps[p].cards = 0;
    st.cells.forEach(c => { if (c && c.o === p) { c.o = -1; c.l = 0; } });
    this.say(`${this.name(p)} est ruiné et quitte la course à l’empire. Ses biens reviennent à la Cité.`);
    this.flash(`${this.name(p)} fait faillite !`, 'bad');
    if (st.turn === p) st.again = false;
    if (this.alive().length <= 1) this.endGame('ruine');
  }

  // ---------- Loyers ----------
  hasQuarter(p, q) { return streetsOf(q).every(i => this.st.cells[i].o === p); }
  infraOf(p) { return BOARD.map((c, i) => c.t === 'infra' && this.st.cells[i].o === p ? i : -1).filter(i => i >= 0); }
  // Bonus de réseau : les deux gares = ligne ferroviaire, port + aéroport = liaison internationale, Tour des Ondes = réseau connecté
  netBonus(p, i) {
    const own = this.infraOf(p).map(j => BOARD[j].k), k = BOARD[i].k;
    let x = 1;
    if (k === 'rail' && own.filter(z => z === 'rail').length === 2) x += 0.5;
    if ((k === 'port' || k === 'air') && own.includes('port') && own.includes('air')) x += 0.5;
    if (k !== 'tele' && own.includes('tele')) x += 0.25;
    return x;
  }
  rent(i) {
    const st = this.st, c = st.cells[i], b = BOARD[i];
    if (!c || c.o < 0) return 0;
    if (b.t === 'infra') return Math.round(NET_RENT[this.infraOf(c.o).length] * this.netBonus(c.o, i));
    const base = Math.round(b.p / 10);
    if (c.l === 0) return this.hasQuarter(c.o, b.q) ? base * 2 : base;
    return Math.round(base * LEVEL_X[c.l] * (this.hasQuarter(c.o, b.q) ? 1.5 : 1));
  }

  // ---------- Déplacements ----------
  roll(p) {
    const st = this.st;
    st.dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
    st.rollId++; st.card = null;
    return st.dice[0] === st.dice[1];
  }
  moveBy(p, n) {
    const st = this.st, pl = st.ps[p], from = pl.pos;
    pl.pos = ((from + n) % N + N) % N;
    st.moveId++; st.moved = { p, from, to: pl.pos, n, id: st.moveId };
    if (n > 0 && from + n >= N) { pl.cash += SALARY; this.say(`${this.name(p)} passe la Porte de la Cité : +${SALARY} écus.`); }
  }
  // Avance (toujours vers l'avant) jusqu'à la case i
  moveTo(p, i) { const pos = this.st.ps[p].pos; this.moveBy(p, ((i - pos) % N + N) % N || N); }
  goJail(p) {
    const st = this.st, pl = st.ps[p], from = pl.pos;
    pl.pos = JAIL; pl.jail = 1; st.again = false; st.dbl = 0;
    st.moveId++; st.moved = { p, from, to: JAIL, n: 0, id: st.moveId, jump: 1 };
    this.say(`${this.name(p)} est jeté aux Oubliettes du H !`);
    this.flash(`${this.name(p)} part aux Oubliettes du H`, 'bad');
    this.toManage();
  }
  doRoll(p) {
    const st = this.st, pl = st.ps[p];
    const dbl = this.roll(p), sum = st.dice[0] + st.dice[1];
    if (pl.jail) {
      if (dbl) { pl.jail = 0; this.say(`${this.name(p)} fait un double (${st.dice.join('-')}) et s’évade des Oubliettes !`); st.again = false; this.moveBy(p, sum); return this.land(p); }
      if (pl.jail >= 3) {
        this.say(`${this.name(p)} rate son 3e essai et paie la caution de ${BAIL} écus.`);
        if (!this.pay(p, BAIL, 'pot')) return this.toManage();
        pl.jail = 0; st.again = false; this.moveBy(p, sum); return this.land(p);
      }
      pl.jail++; this.say(`${this.name(p)} fait ${st.dice.join('-')} : pas de double, il reste aux Oubliettes.`);
      st.again = false; return this.toManage();
    }
    if (dbl) {
      st.dbl++;
      if (st.dbl >= 3) { this.say(`${this.name(p)} fait trois doubles de suite : le Guet l’arrête pour excès de vitesse !`); return this.goJail(p); }
      st.again = true;
    } else { st.again = false; st.dbl = 0; }
    this.say(`${this.name(p)} fait ${st.dice[0]} et ${st.dice[1]}${dbl ? ' (double, il rejouera)' : ''}.`);
    this.moveBy(p, sum);
    this.land(p);
  }
  // Ce qui se passe sur la case d'arrivée
  land(p, depth = 0) {
    const st = this.st, pl = st.ps[p], i = pl.pos, b = BOARD[i], c = st.cells[i], who = this.name(p);
    if (b.t === 'street' || b.t === 'infra') {
      if (c.o < 0) {
        if (pl.cash >= b.p) { st.phase = 'buy'; st.offer = i; st.deadline = now() + this.T(); return; }
        this.say(`${who} n’a pas assez d’écus pour acheter « ${c.n} ».`);
      } else if (c.o === p) {
        const others = this.infraOf(p).filter(j => j !== i);
        if (b.t === 'infra' && depth === 0 && (others.length || this.infraOf(p).some(j => BOARD[j].k === 'air'))) {
          st.travel = others.concat(this.infraOf(p).some(j => BOARD[j].k === 'air') ? [0] : []);
          st.phase = 'travel'; st.deadline = now() + this.T(); return;
        }
      } else {
        const r = this.rent(i);
        this.say(`${who} paie ${r} écus de loyer à ${this.name(c.o)} pour « ${c.n} ».`);
        this.flash(`${who} paie ${r} écus à ${this.name(c.o)}`, 'pay');
        this.pay(p, r, c.o);
      }
    } else if (b.t === 'destin') return this.destin(p, depth);
    else if (b.t === 'tax') {
      const a = b.k === 'fixed' ? b.a : Math.max(50, Math.min(300, Math.round(this.fortune(p) * 0.1 / 10) * 10));
      this.say(`${who} paie ${a} écus de ${b.n.toLowerCase()} : ils vont au Trésor collectif.`);
      this.flash(`${b.n} : ${a} écus au Trésor`, 'pay');
      this.pay(p, a, 'pot');
    } else if (b.t === 'pot') {
      const a = st.pot;
      if (a > 0) { pl.cash += a; st.pot = 0; this.say(`${who} remporte le Trésor collectif : ${a} écus !`); this.flash(`${who} rafle le Trésor : +${a} écus !`, 'gold'); }
      else this.say(`${who} arrive au Trésor collectif… mais il est vide.`);
    } else if (b.t === 'guet') return this.goJail(p);
    else if (b.t === 'jail') this.say(`${who} rend une simple visite aux Oubliettes du H.`);
    this.toManage();
  }
  destin(p, depth) {
    const st = this.st;
    if (!st.deck.length) st.deck = shuffle(DESTINS.map((d, k) => k).filter(k => !(DESTINS[k].keep && st.ps.some(q => q.cards))));
    const k = st.deck.shift(), d = DESTINS[k];
    st.cardId++; st.card = { id: st.cardId, t: d.t, k: d.k || '' };
    this.say(`Destin pour ${this.name(p)} : ${d.t}`);
    const r = d.f.call(this, p, depth);
    if (r === 'moved') return this.land(p, depth + 1);
    if (r === 'done') return;
    this.toManage();
  }

  // ---------- Tour suivant et fin ----------
  endTurn() {
    const st = this.st;
    if (st.phase === 'over') return;
    const pl = st.ps[st.turn];
    if (st.again && !pl.out && !pl.jail) { st.again = false; this.say(`${this.name(st.turn)} relance les dés (double).`); return this.toRoll(); }
    st.again = false; st.dbl = 0;
    const n = this.seats.length, r0 = st.round;
    let t = st.turn;
    do { t = (t + 1) % n; if (t === st.first) st.round++; } while (st.ps[t].out && t !== st.turn);
    // Le tour de table est fini : la partie s'arrête si la limite est atteinte
    const l = st.lim;
    if (st.round > r0) {
      if ((l.k === 'r' && st.round > l.n) || (l.k === 'm' && now() >= l.endAt) || st.round > 80) return this.endGame('temps');
      if (l.k === 'r' && st.round === l.n) this.say('Dernier tour de table !');
    }
    st.turn = t; st.card = null; st.built = 0;
    this.toRoll();
  }
  endGame(why) {
    const st = this.st;
    if (st.phase === 'over') return;
    st.fort = this.seats.map((s, i) => st.ps[i].out ? -1 : this.fortune(i));
    st.rank = this.seats.map((s, i) => i).sort((a, b) => st.fort[b] - st.fort[a]);
    st.winner = st.rank[0];
    st.rank.slice(0, 3).forEach((i, k) => { if (st.fort[i] >= 0) this.addScore(i, 3 - k); });
    this.say(why === 'ruine' ? `${this.name(st.winner)} est le dernier debout : il devient l’Empereur de la ville !` : `Fin du temps ! ${this.name(st.winner)} a la plus grande fortune (${st.fort[st.winner]} écus) : il devient l’Empereur de la ville !`);
    st.naming = null; st.travel = null; st.offer = null;
    this.finish();
  }

  // ---------- Noms de rues ----------
  nameTaken(n, except) { const k = norm(n); return this.st.cells.some((c, i) => c && i !== except && norm(c.n) === k); }
  startNaming(p, i) {
    const st = this.st;
    st.naming = { p, i, until: now() + NAME_MS };
    st.phase = 'name'; st.deadline = now() + NAME_MS;
  }
  setName(p, i, raw, paid) {
    const st = this.st, c = st.cells[i];
    const n = clean(raw, 28).replace(/\s+/g, ' ');
    if (n.length < 2) return 'Le nom doit faire au moins 2 caractères.';
    if (!/[a-zà-ÿ0-9]/i.test(n)) return 'Mets au moins une lettre dans le nom.';
    if (norm(n) === norm(c.n)) return paid ? 'C’est déjà son nom.' : null;
    if (this.nameTaken(n, i)) return 'Ce nom est déjà pris dans la partie. Choisis-en un autre.';
    const old = c.n; c.n = n;
    this.say(paid ? `${this.name(p)} rebaptise « ${old} » : elle s’appelle maintenant « ${n} ».` : `${this.name(p)} baptise sa rue : « ${n} » !`);
    this.flash(`Nouvelle rue : « ${n} »`, 'name');
    return null;
  }
  defaultName(i) {
    const c = this.st.cells[i];
    if (!this.nameTaken(c.n, i)) return c.n;
    let k = 2; while (this.nameTaken(BOARD[i].n + ' ' + k, i)) k++;
    return BOARD[i].n + ' ' + k;
  }
  endNaming(keep) {
    const st = this.st, nm = st.naming;
    if (!nm) return;
    if (keep) { const c = st.cells[nm.i]; c.n = this.defaultName(nm.i); this.say(`${this.name(nm.p)} garde le nom « ${c.n} ».`); }
    st.naming = null;
    this.toManage();
  }

  // ---------- Actions ----------
  canBuild(p, i) {
    const st = this.st, c = st.cells[i], b = BOARD[i];
    // Villas sur n'importe quelle rue possédée ; le palais exige tout le quartier
    return b && b.t === 'street' && c.o === p && c.l < (this.hasQuarter(p, b.q) ? 4 : 3) && (st.ps[p].free || st.ps[p].cash >= Q[b.q].b);
  }
  build(p, i) {
    const st = this.st, c = st.cells[i], b = BOARD[i], pl = st.ps[p];
    if (!this.canBuild(p, i)) return false;
    if (pl.free) { pl.free = 0; this.say(`${this.name(p)} utilise sa subvention : construction gratuite.`); }
    else pl.cash -= Q[b.q].b;
    c.l++;
    this.say(`${this.name(p)} construit ${c.l === 4 ? 'un PALAIS' : 'une villa'} sur « ${c.n} » (loyer : ${this.rent(i)}).`);
    if (c.l === 4) this.flash(`Un palais s’élève sur « ${c.n} » !`, 'gold');
    return true;
  }
  act(p, a) { if (this.doAct(p, a)) this.after(); }
  // Applique une action ; renvoie true si quelque chose a changé
  doAct(p, a) {
    const st = this.st;
    if (!st || st.phase === 'over' || !a || p < 0 || !st.ps[p] || st.ps[p].out) return false;
    const mine = p === st.turn, i = Number(a.i);
    switch (a.a) {
      case 'roll': if (!mine || st.phase !== 'roll') return false; this.doRoll(p); break;
      case 'bail':
        if (!mine || st.phase !== 'roll' || !st.ps[p].jail || st.ps[p].cash < BAIL) return false;
        this.pay(p, BAIL, 'pot'); st.ps[p].jail = 0; this.say(`${this.name(p)} paie la caution de ${BAIL} écus et sort des Oubliettes.`); break;
      case 'card':
        if (!mine || st.phase !== 'roll' || !st.ps[p].jail || !st.ps[p].cards) return false;
        st.ps[p].cards--; st.ps[p].jail = 0; this.say(`${this.name(p)} montre son laissez-passer et sort des Oubliettes.`); break;
      case 'buy': {
        if (!mine || st.phase !== 'buy') return false;
        const j = st.offer, b = BOARD[j];
        if (st.ps[p].cash < b.p) return false;
        st.ps[p].cash -= b.p; st.cells[j].o = p; st.offer = null;
        this.say(`${this.name(p)} achète « ${st.cells[j].n} » pour ${b.p} écus.`);
        if (b.t === 'street') { this.startNaming(p, j); if (this.isBot(p)) this.botName(p); }
        else this.toManage();
        break;
      }
      case 'pass': if (!mine || st.phase !== 'buy') return false; this.say(`${this.name(p)} n’achète pas « ${st.cells[st.offer].n} ».`); st.offer = null; this.toManage(); break;
      case 'name': {
        if (st.phase !== 'name' || !st.naming || st.naming.p !== p) return false;
        const err = this.setName(p, st.naming.i, a.n, false);
        if (err) return this.tell(p, { t: 'error', msg: err }), false;
        this.endNaming(false); break;
      }
      case 'keep': if (st.phase !== 'name' || !st.naming || st.naming.p !== p) return false; this.endNaming(true); break;
      case 'rename': {
        const c = st.cells[i];
        if (!c || c.o !== p || BOARD[i].t !== 'street' || (st.naming && st.naming.i === i)) return false;
        if (st.ps[p].cash < RENAME) return this.tell(p, { t: 'error', msg: `Il faut ${RENAME} écus pour renommer une rue.` }), false;
        const err = this.setName(p, i, a.n, true);
        if (err) return this.tell(p, { t: 'error', msg: err }), false;
        this.pay(p, RENAME, 'pot'); break;
      }
      case 'build': if (!mine || !['roll', 'manage'].includes(st.phase) || !this.build(p, i)) return false; break;
      case 'sell': if (!mine || !['roll', 'manage'].includes(st.phase) || !this.sellOne(p, i, false)) return false; break;
      case 'travel': {
        if (!mine || st.phase !== 'travel' || !st.travel.includes(i)) return false;
        st.travel = null;
        this.say(`${this.name(p)} emprunte son réseau jusqu’à « ${i === 0 ? BOARD[0].n : st.cells[i].n} ».`);
        this.moveTo(p, i); this.land(p, 1); break;
      }
      case 'stay': if (!mine || st.phase !== 'travel') return false; st.travel = null; this.toManage(); break;
      case 'end': if (!mine || st.phase !== 'manage') return false; this.endTurn(); break;
      default: return false;
    }
    return true;
  }

  // ---------- Robots ----------
  botName(p) {
    const st = this.st, nm = st.naming;
    const free = shuffle(BOT_NAMES.slice()).find(n => !this.nameTaken(n, nm.i));
    if (free && Math.random() < 0.8) this.setName(p, nm.i, free, false); else { st.cells[nm.i].n = this.defaultName(nm.i); }
    st.naming = null; this.toManage();
  }
  botMove() {
    const st = this.st, p = st.turn;
    if (!st || st.phase === 'over' || !this.isBot(p)) return false;
    const pl = st.ps[p];
    if (st.phase === 'roll') {
      if (pl.jail) {
        if (pl.cards) return this.doAct(p, { a: 'card' });
        if (pl.cash > 400 && st.round < 12) return this.doAct(p, { a: 'bail' });
      }
      if (!st.built && this.botBuild(p)) return (st.built = 1), true;
      this.doRoll(p); return true;
    }
    if (st.phase === 'buy') {
      const b = BOARD[st.offer], keep = st.round < 6 ? 60 : 150;
      return this.doAct(p, { a: pl.cash - b.p >= keep ? 'buy' : 'pass' });
    }
    if (st.phase === 'travel') {
      // Va vers la Porte de la Cité si possible (salaire), sinon reste
      if (st.travel.includes(0) && Math.random() < 0.7) return this.doAct(p, { a: 'travel', i: 0 });
      if (Math.random() < 0.4) return this.doAct(p, { a: 'travel', i: pick(st.travel) });
      return this.doAct(p, { a: 'stay' });
    }
    if (st.phase === 'manage') {
      if (!st.built && this.botBuild(p)) return (st.built = 1), true;
      this.endTurn(); return true;
    }
    return false;
  }
  botBuild(p) {
    const st = this.st, pl = st.ps[p];
    const opts = st.cells.map((c, i) => this.canBuild(p, i) ? i : -1).filter(i => i >= 0)
      .filter(i => pl.free || pl.cash - Q[BOARD[i].q].b >= 300)
      .sort((a, b) => st.cells[a].l - st.cells[b].l || BOARD[b].p - BOARD[a].p);
    if (!opts.length) return false;
    return this.build(p, opts[0]);
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st || st.phase === 'over' || !this.isBot(st.turn) || st.phase === 'name') return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, st.phase === 'roll' ? 900 : 1100);
  }
  timeout() {
    const st = this.st, p = st.turn;
    if (st.phase === 'roll') { this.say(`${this.name(p)} tarde : les dés sont lancés pour lui.`); return this.doRoll(p); }
    if (st.phase === 'buy') { this.say(`${this.name(p)} n’a pas décidé à temps : pas d’achat.`); st.offer = null; return this.toManage(); }
    if (st.phase === 'name') { this.say('Le temps est écoulé : la rue garde un nom par défaut.'); return this.endNaming(true); }
    if (st.phase === 'travel') { st.travel = null; return this.toManage(); }
    if (st.phase === 'manage') return this.endTurn();
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    Object.assign(v, {
      turn: st.turn, ps: st.ps.map(p => ({ c: p.cash, pos: p.pos, j: p.jail, k: p.cards, out: p.out, fr: p.free })),
      cells: st.cells.map((c, i) => c ? [c.o, c.l, c.n, this.rent(i)] : null), pot: st.pot, dice: st.dice, rollId: st.rollId, again: st.again,
      offer: st.offer, naming: st.naming, travel: seat === st.turn ? st.travel : null, card: st.card, moved: st.moved, flash: st.flash,
      round: st.round, lim: { k: st.lim.k, n: st.lim.n, ms: st.lim.k === 'm' ? Math.max(0, st.lim.endAt - now()) : 0 },
      fort: st.ps.map((p, i) => p.out ? -1 : this.fortune(i)), rank: st.rank, winner: st.winner, cfg: this.cfg,
      canB: seat === st.turn && ['roll', 'manage'].includes(st.phase) ? st.cells.map((c, i) => this.canBuild(seat, i) ? 1 : 0) : [],
    });
    return v;
  }
}

// ---------- Les Destins ----------
// f renvoie 'moved' si le joueur a bougé (la case d'arrivée s'applique), 'done' si le tour est réglé
function nextOf(st, p, test) { for (let k = 1; k <= N; k++) { const i = (st.ps[p].pos + k) % N; if (test(BOARD[i], i)) return i; } return 0; }
const DESTINS = [
  { t: 'Une parade impériale t’emporte jusqu’à la Porte de la Cité.', k: 'move', f(p) { this.moveTo(p, 0); return 'moved'; } },
  { t: 'Un oncle lointain te lègue sa cave à vin : +150 écus.', k: 'gain', f(p) { this.st.ps[p].cash += 150; } },
  { t: 'Ta façade gagne le concours de la plus belle rue : +100 écus.', k: 'gain', f(p) { this.st.ps[p].cash += 100; } },
  { t: 'La Cité te rembourse un trop-perçu d’impôts : +50 écus.', k: 'gain', f(p) { this.st.ps[p].cash += 50; } },
  { t: 'Contrat signé ! Chaque joueur te verse 25 écus de commission.', k: 'gain', f(p) { this.st.ps.forEach((q, i) => { if (i !== p && !q.out) this.pay(i, 25, p); }); } },
  { t: 'Tu organises la fête de quartier : tu offres 20 écus à chaque joueur.', k: 'loss', f(p) { this.st.ps.forEach((q, i) => { if (i !== p && !q.out) this.pay(p, 20, i); }); } },
  { t: 'Amende : ton char était garé devant le palais. 50 écus au Trésor collectif.', k: 'loss', f(p) { this.pay(p, 50, 'pot'); } },
  { t: 'Grands travaux : 25 écus par villa et 100 par palais, au Trésor collectif.', k: 'loss', f(p) { const st = this.st; let a = 0; st.cells.forEach(c => { if (c && c.o === p) a += c.l === 4 ? 100 : c.l * 25; }); if (a) this.pay(p, a, 'pot'); else this.say('Tu n’as aucune construction : rien à payer.'); } },
  { t: 'Un garde te doit un service : laissez-passer pour sortir des Oubliettes du H (garde-le).', k: 'keep', keep: 1, f(p) { this.st.ps[p].cards++; } },
  { t: 'Le Guet te soupçonne de contrebande : direction les Oubliettes du H !', k: 'jail', f(p) { this.goJail(p); return 'done'; } },
  { t: 'Tu as oublié ton chapeau : recule de 3 cases.', k: 'move', f(p) { this.moveBy(p, -3); return 'moved'; } },
  { t: 'Tu sautes dans le premier train : avance jusqu’à la prochaine gare.', k: 'move', f(p) { this.moveTo(p, nextOf(this.st, p, b => b.k === 'rail')); return 'moved'; } },
  { t: 'Voyage d’affaires : rends-toi au Port Impérial.', k: 'move', f(p) { this.moveTo(p, 12); return 'moved'; } },
  { t: 'Promenade au sommet : avance jusqu’à l’Avenue tout en haut du Mont Impérial.', k: 'move', f(p) { this.moveTo(p, 35); return 'moved'; } },
  { t: 'Coup de cœur immobilier : avance jusqu’à la prochaine rue sans propriétaire.', k: 'move', f(p) { const st = this.st, i = nextOf(st, p, (b, j) => b.t === 'street' && st.cells[j].o < 0); if (!i) { this.say('Toutes les rues ont un propriétaire : tu restes là.'); return; } this.moveTo(p, i); return 'moved'; } },
  { t: 'Tes loyers rapportent des intérêts : +20 écus par propriété.', k: 'gain', f(p) { const n = this.st.cells.filter(c => c && c.o === p).length; this.st.ps[p].cash += 20 * n; this.say(`${this.name(p)} gagne ${20 * n} écus.`); } },
  { t: 'Subvention de la Cité : ta prochaine construction est gratuite.', k: 'gain', f(p) { this.st.ps[p].free = 1; } },
  { t: 'Cambriolage dans ta villa : tu perds 100 écus, qui finissent au Trésor collectif.', k: 'loss', f(p) { this.pay(p, 100, 'pot'); } },
  { t: 'Jour de chance : tu récupères la moitié du Trésor collectif.', k: 'gold', f(p) { const st = this.st, a = Math.floor(st.pot / 2); st.pot -= a; st.ps[p].cash += a; this.say(`${this.name(p)} empoche ${a} écus du Trésor.`); } },
  { t: 'Mauvais placement : 10 % de tes écus partent au Trésor collectif.', k: 'loss', f(p) { this.pay(p, Math.round(this.st.ps[p].cash * 0.1), 'pot'); } },
  { t: 'Anniversaire de l’Empereur : tout le monde reçoit 50 écus de la Cité.', k: 'gain', f(p) { this.st.ps.forEach(q => { if (!q.out) q.cash += 50; }); } },
  { t: 'Un vol t’attend : envole-toi jusqu’à l’Aéroport des Nuées.', k: 'move', f(p) { this.moveTo(p, 31); return 'moved'; } },
  { t: 'Rencontre avec un mécène : il paie ta prochaine construction.', k: 'gain', f(p) { this.st.ps[p].free = 1; } },
  { t: 'Contrôle fiscal surprise : 75 écus au Trésor collectif.', k: 'loss', f(p) { this.pay(p, 75, 'pot'); } },
];

EmporioRoom.BOARD = BOARD; EmporioRoom.Q = Q;
EmporioRoom.K = { N, JAIL, START_CASH, SALARY, BAIL, RENAME, NAME_MS, LEVEL_X, NET_RENT };
P.games.emporio = EmporioRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
