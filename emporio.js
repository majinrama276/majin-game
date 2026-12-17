// Majin Game · Emporio : « Devenez l'empereur de la ville ! »
// Plateau carré de 44 cases : 4 coins (Porte de la Cité, Oubliettes du H, Trésor collectif, Tribunal de Boomix)
// et 10 cases par côté, toujours rangées pareil : 3 rues, Destin, infrastructure, case spéciale, taxe, 3 rues.
// Cases spéciales : Le Resto, la Boutique du M, le Casino, le Château de Majin. Événements économiques globaux.
// Enchères, échanges, abandon. Durée limitée : à la fin, la plus grosse fortune gagne.
(function (P) {
const { now, shuffle, pick, clean, norm } = P.util;
const N = 44, JAIL = 11, POT = 22, COURT = 33, START_CASH = 1500, SALARY = 200, BAIL = 50, RENAME = 50, NAME_MS = 90000;
const Q = [
  { n: 'Les Docks', c: '#2a9d8f', b: 50 },
  { n: 'Le Vieux Marché', c: '#e0a43a', b: 50 },
  { n: 'Les Jardins', c: '#5fa84a', b: 100 },
  { n: 'Les Ateliers', c: '#a0582d', b: 100 },
  { n: 'Le Quartier des Arts', c: '#8e5cc2', b: 150 },
  { n: 'Les Thermes', c: '#2f9ad8', b: 150 },
  { n: 'La Haute Ville', c: '#c2385f', b: 200 },
  { n: 'Le Mont Impérial', c: '#1f3f8c', b: 200 },
];
const S = (q, p, n) => ({ t: 'street', q, p, n });
const D = { t: 'destin', n: 'Destin' };
const I = (k, n) => ({ t: 'infra', k, n, p: 200 });
const X = (k, n) => ({ t: 'tax', k, n });
const BOARD = [
  { t: 'start', n: 'Porte de la Cité' },
  // En bas
  S(0, 60, 'Quai des Mouettes'), S(0, 60, 'Rue des Cordages'), S(0, 80, 'Impasse du Phare'), D, I('rail', 'Gare du Levant'), { t: 'resto', n: 'Le Resto' }, X('fixed', 'Octroi de la Cité'), S(1, 100, 'Rue des Épices'), S(1, 100, 'Place aux Herbes'), S(1, 120, 'Rue du Pain Chaud'),
  { t: 'jail', n: 'Les Oubliettes du H' },
  // À gauche
  S(2, 140, 'Allée des Tilleuls'), S(2, 140, 'Rue des Glycines'), S(2, 160, 'Square des Fontaines'), D, I('port', 'Port Impérial'), { t: 'shop', n: 'La Boutique du M' }, X('land', 'Taxe foncière'), S(3, 180, 'Rue des Forgerons'), S(3, 180, 'Passage des Tisserands'), S(3, 200, 'Cour des Potiers'),
  { t: 'pot', n: 'Trésor collectif' },
  // En haut
  S(4, 220, 'Rue des Peintres'), S(4, 220, 'Place du Théâtre'), S(4, 240, 'Passage des Sculpteurs'), D, I('rail', 'Gare du Couchant'), { t: 'casino', n: 'Le Casino' }, X('luxe', 'Taxe de luxe'), S(5, 260, 'Allée des Bains'), S(5, 260, 'Rue des Sources'), S(5, 280, 'Place des Vapeurs'),
  { t: 'court', n: 'Tribunal de Boomix' },
  // À droite
  S(6, 300, 'Boulevard des Consuls'), S(6, 300, 'Rue des Ambassades'), S(6, 320, 'Place de la Couronne'), D, I('air', 'Aéroport des Nuées'), { t: 'castle', n: 'Château de Majin' }, X('prestige', 'Taxe de prestige'), S(7, 350, 'Terrasse du Mont'), S(7, 370, 'Allée des Aigles'), S(7, 400, 'Avenue de l’Empereur'),
];
const LEVEL_X = [1, 5, 15, 40, 60];      // loyer : terrain nu, 1 à 3 villas, palais (× loyer de base)
const NET_RENT = [0, 25, 50, 100, 200];  // loyer d'une infrastructure selon le nombre possédé
const LIMITS = { r15: ['r', 15], r25: ['r', 25], r40: ['r', 40], m30: ['m', 30], m45: ['m', 45], m60: ['m', 60], m90: ['m', 90], none: ['n', 0] };
const PIONS = ['👑', '🎩', '🚗', '🐎', '⛵', '🦁', '🐉', '💎', '🎸', '🚀', '🦊', '🍀'];
// Événements économiques : durent 2 tours de table
const EVENTS = {
  cost: { n: 'Hausse des coûts de construction', d: 'Villas et palais coûtent 50 % de plus.', good: 0 },
  crisis: { n: 'Crise économique', d: 'Les loyers baissent de 40 % et la Porte de la Cité ne rapporte que 100 écus.', good: 0 },
  boom: { n: 'Boom immobilier', d: 'Les loyers des rues montent de 40 %, mais acheter coûte 25 % de plus.', good: 1 },
  subsidy: { n: 'Subvention gouvernementale', d: 'Villas et palais coûtent moitié prix.', good: 1 },
  tech: { n: 'Développement technologique', d: 'Les infrastructures rapportent un loyer doublé.', good: 1 },
};
// Cartes de la Boutique du M
const CARDS = {
  expel: { n: 'Expulsion', d: 'Envoie un adversaire aux Oubliettes du H.', p: 150, target: 'player', bad: 1 },
  strike: { n: 'Grève', d: 'Une rue (ou infrastructure) d’un adversaire ne rapporte plus rien pendant un tour de table.', p: 100, target: 'cell', bad: 1 },
  audit: { n: 'Contrôle fiscal', d: 'Un adversaire paie 100 écus au Trésor collectif.', p: 70, target: 'player', bad: 1 },
  loaded: { n: 'Dé pipé', d: 'Choisis le total de ton prochain lancer (de 2 à 12).', p: 120, target: 'number' },
  shield: { n: 'Bouclier', d: 'Annule automatiquement le prochain loyer que tu dois payer.', p: 90, target: '' },
  pass: { n: 'Laissez-passer', d: 'Sors gratuitement des Oubliettes du H.', p: 50, target: '' },
};
const CASINO = [0, 2, 0, 0, 3, 0, 2, 0, 0, 2, 0, 5, 0, 2, 0, 0, 2, 0, 0, 2]; // la roue : 20 secteurs (gain = mise × valeur)
const BOTS = ['Robot Baron', 'Robot Duchesse', 'Robot Consul', 'Robot Marquise', 'Robot Doge'];
const BOT_NAMES = ['Rue des Boulons', 'Avenue du Silicium', 'Impasse des Circuits', 'Boulevard des Octets', 'Place du Processeur',
  'Allée des Engrenages', 'Rue de la Batterie', 'Quai des Câbles', 'Square du Wi-Fi', 'Passage des Pixels', 'Rue du Robot Rouillé',
  'Avenue des Algorithmes', 'Place des Diodes', 'Rue des Antennes', 'Boulevard du Bug', 'Allée de la Clé à Molette'];
const streetsOf = q => BOARD.map((c, i) => c.t === 'street' && c.q === q ? i : -1).filter(i => i >= 0);
const baseRent = i => Math.round(BOARD[i].p / 10);
const dice = () => 1 + Math.floor(Math.random() * 6);

class EmporioRoom extends P.PartyRoom {
  constructor(code) { super(code, 'emporio'); }
  get min() { return 1; }
  get max() { return 6; }
  get minMsg() { return 'Il faut au moins 2 joueurs : invite un ami ou ajoute un robot.'; }
  cleanCfg(c) {
    return {
      bots: ['auto', '0', '1', '2', '3', '4', '5'].includes(String(c.bots)) ? String(c.bots) : 'auto',
      limit: LIMITS[c.limit] ? c.limit : 'm60',
      time: [20, 30, 45, 60].includes(+c.time) ? +c.time : 30,
    };
  }
  bots() {
    const humans = Math.min(6, this.players.filter(p => p.online).length);
    const n = this.cfg.bots === 'auto' ? (humans === 1 ? 3 : 0) : +this.cfg.bots;
    return BOTS.slice(0, Math.max(0, Math.min(6 - humans, n)));
  }
  start() {
    const humans = Math.min(6, this.players.filter(p => p.online).length);
    if (humans + this.bots().length < 2) return false;
    return super.start();
  }
  begin() {
    const st = this.st;
    st.ps = this.seats.map(() => ({ cash: START_CASH, pos: 0, jail: 0, out: 0, free: 0, pion: '', hand: [], shield: 0, loaded: 0, meal: 0 }));
    st.cells = BOARD.map(c => c.t === 'street' || c.t === 'infra' ? { o: -1, l: 0, n: c.n } : null);
    st.pot = 100; st.round = 1; st.first = 0; st.turn = 0;
    st.dice = [0, 0]; st.rollId = 0; st.dbl = 0; st.again = false; st.card = null; st.cardId = 0; st.moveId = 0; st.flash = null; st.ev = []; st.evId = 0;
    st.deck = shuffle(DESTINS.map((d, k) => k));
    st.trades = 0; st.tradeId = 0; st.event = null; st.strikes = {}; st.special = null;
    this.say('Choisissez vos pions !');
    st.phase = 'pick'; st.deadline = now() + 30000; st.pickAt = now();
  }
  // ---------- Pions et ordre de jeu ----------
  pickPion(p, k) {
    const st = this.st, pi = PIONS[k];
    if (st.phase !== 'pick' || !pi || st.ps.some(q => q.pion === pi) || st.ps[p].pion) return false;
    st.ps[p].pion = pi;
    if (st.ps.every(q => q.pion)) this.drawOrder();
    return true;
  }
  drawOrder() {
    const st = this.st;
    st.ps.forEach(q => { if (!q.pion) q.pion = PIONS.find(x => !st.ps.some(z => z.pion === x)); });
    st.order = st.ps.map(() => [dice(), dice()]);
    const sc = st.order.map(o => o[0] + o[1] + Math.random() / 10);
    st.first = sc.indexOf(Math.max(...sc)); st.turn = st.first;
    st.phase = 'order'; st.deadline = now() + 3500 + this.seats.length * 700;
    this.say(`Tirage au sort : ${this.seats.map((s, i) => `${s.name} ${st.order[i][0] + st.order[i][1]}`).join(', ')}.`);
  }
  startPlay() {
    const st = this.st;
    const [kind, n] = LIMITS[this.cfg.limit];
    st.lim = { k: kind, n, endAt: kind === 'm' ? now() + n * 60000 : 0 };
    this.say(`${this.name(st.turn)} a fait le plus gros score : il commence ! ${this.limitText()}`);
    this.flash(`${this.name(st.turn)} commence !`, 'gold');
    this.toRoll();
  }
  limitText() { const l = this.st.lim; return l.k === 'r' ? `La partie dure ${l.n} tours.` : l.k === 'm' ? `La partie dure ${l.n} minutes.` : 'Partie jusqu’à la ruine (80 tours au maximum).'; }
  T() { return this.cfg.time * 1000; }
  toRoll() { const st = this.st; if (st.phase === 'over') return; st.phase = 'roll'; st.deadline = now() + this.T(); st.offer = null; st.travel = null; st.auc = null; st.special = null; }
  toManage() {
    const st = this.st;
    if (st.phase === 'over') return;
    if (st.ps[st.turn].out) return this.endTurn();
    st.phase = 'manage'; st.deadline = now() + this.T(); st.special = st.special && st.special.done ? st.special : null;
  }
  flash(t, kind) { this.st.flash = { id: (this.st.flash ? this.st.flash.id : 0) + 1, t, k: kind || '' }; }
  ev(e) { const st = this.st; st.evId++; st.ev.push({ ...e, id: st.evId }); if (st.ev.length > 24) st.ev.shift(); }
  alive() { return this.st.ps.map((p, i) => p.out ? -1 : i).filter(i => i >= 0); }
  evk() { return this.st.event ? this.st.event.k : ''; }

  // ---------- Argent ----------
  give(p, a, why) { if (a) { this.st.ps[p].cash += a; this.ev({ k: 'cash', p, a, w: why || '' }); } }
  salary() { return this.evk() === 'crisis' ? 100 : SALARY; }
  price(i) { return Math.round(BOARD[i].p * (this.evk() === 'boom' ? 1.25 : 1) / 10) * 10; }
  buildCost(q) { const k = this.evk(); return Math.round(Q[q].b * (k === 'cost' ? 1.5 : k === 'subsidy' ? 0.5 : 1)); }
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
    pl.cash -= paid; this.ev({ k: 'cash', p, a: -paid });
    if (to === 'pot') { st.pot += paid; this.ev({ k: 'pot', a: paid }); } else if (typeof to === 'number') this.give(to, paid);
    if (paid < amt) { this.bankrupt(p, to); return false; }
    return true;
  }
  raise(p, need) {
    const st = this.st, pl = st.ps[p];
    const mine = () => st.cells.map((c, i) => c && c.o === p ? i : -1).filter(i => i >= 0);
    let guard = 0;
    while (pl.cash < need && guard++ < 200) {
      const b = mine().filter(i => this.canSellBuilding(p, i)).sort((a, c) => Q[BOARD[a].q].b - Q[BOARD[c].q].b)[0];
      if (b == null) break;
      this.sellOne(p, b, true);
    }
    while (pl.cash < need && guard++ < 400) {
      const i = mine().sort((a, c) => BOARD[a].p - BOARD[c].p)[0];
      if (i == null) break;
      this.sellOne(p, i, true);
    }
  }
  levelsOf(q) { return streetsOf(q).map(j => this.st.cells[j].l); }
  canSellBuilding(p, i) {
    const c = this.st.cells[i], b = BOARD[i];
    return !!c && b.t === 'street' && c.o === p && c.l > 0 && c.l === Math.max(...this.levelsOf(b.q));
  }
  sellOne(p, i, forced) {
    const st = this.st, c = st.cells[i], b = BOARD[i];
    if (!c || c.o !== p) return false;
    if (b.t === 'street' && c.l > 0) {
      if (!this.canSellBuilding(p, i)) return false;
      const back = Q[b.q].b / 2; c.l--; this.give(p, back);
      this.ev({ k: 'unbuild', i });
      this.say(`${this.name(p)} ${forced ? 'doit vendre' : 'vend'} ${c.l === 3 ? 'le palais' : 'une villa'} de « ${c.n} » (+${back}).`);
      return true;
    }
    if (b.t === 'street' && this.levelsOf(b.q).some(l => l > 0)) return false;
    const back = b.p / 2; c.o = -1; c.l = 0; this.give(p, back);
    this.ev({ k: 'own', i, o: -1 });
    this.say(`${this.name(p)} ${forced ? 'doit revendre' : 'revend'} « ${c.n} » à la Cité (+${back}).`);
    return true;
  }
  bankrupt(p, to, quit) {
    const st = this.st, pl = st.ps[p];
    if (pl.out) return;
    const heir = typeof to === 'number' && !st.ps[to].out ? to : -1;
    if (heir >= 0 && pl.cash > 0) this.give(heir, pl.cash);
    pl.out = 1; pl.cash = 0; pl.jail = 0; pl.hand = []; pl.shield = 0; pl.meal = 0; pl.loaded = 0; pl.free = 0;
    st.cells.forEach((c, i) => { if (c && c.o === p) { c.o = heir; if (heir < 0) c.l = 0; this.ev({ k: 'own', i, o: heir }); } });
    this.say(quit ? `${this.name(p)} abandonne la partie. Ses biens reviennent à la Cité.` : heir >= 0 ? `${this.name(p)} est ruiné : ${this.name(heir)} récupère tous ses biens !` : `${this.name(p)} est ruiné et quitte la course à l’empire. Ses biens reviennent à la Cité.`);
    this.flash(quit ? `${this.name(p)} abandonne` : `${this.name(p)} fait faillite !`, 'bad');
    if (st.trade && (st.trade.from === p || st.trade.to === p)) this.closeTrade(false, true);
    if (st.auc && st.auc.by === p) { st.auc.by = -1; st.auc.bid = 0; }
    if (st.turn === p) st.again = false;
    if (this.alive().length <= 1) this.endGame('ruine');
  }

  // ---------- Loyers ----------
  hasQuarter(p, q) { return streetsOf(q).every(i => this.st.cells[i].o === p); }
  infraOf(p) { return BOARD.map((c, i) => c.t === 'infra' && this.st.cells[i].o === p ? i : -1).filter(i => i >= 0); }
  netBonus(p, i) {
    const own = this.infraOf(p).map(j => BOARD[j].k), k = BOARD[i].k;
    let x = 1;
    if (k === 'rail' && own.filter(z => z === 'rail').length === 2) x += 0.5;
    if ((k === 'port' || k === 'air') && own.includes('port') && own.includes('air')) x += 0.5;
    return x;
  }
  struck(i) { const s = this.st.strikes[i]; return s != null && s >= this.st.round; }
  rent(i) {
    const st = this.st, c = st.cells[i], b = BOARD[i], k = this.evk();
    if (!c || c.o < 0 || this.struck(i)) return 0;
    let r;
    if (b.t === 'infra') r = NET_RENT[this.infraOf(c.o).length] * this.netBonus(c.o, i) * (k === 'tech' ? 2 : 1);
    else r = c.l === 0 ? (this.hasQuarter(c.o, b.q) ? baseRent(i) * 2 : baseRent(i)) : baseRent(i) * LEVEL_X[c.l];
    if (k === 'crisis') r *= 0.6;
    if (k === 'boom' && b.t === 'street') r *= 1.4;
    return Math.round(r);
  }

  // ---------- Événements économiques ----------
  startEvent(k) {
    const st = this.st;
    k = k || pick(Object.keys(EVENTS).filter(x => x !== this.evk()));
    st.event = { k, until: st.round + 1 };
    this.ev({ k: 'event', e: k });
    this.say(`Événement économique : ${EVENTS[k].n} ! ${EVENTS[k].d} (2 tours)`);
    this.flash(`📈 ${EVENTS[k].n} !`, EVENTS[k].good ? 'gold' : 'bad');
  }

  // ---------- Déplacements ----------
  rollDice(p) {
    const st = this.st, pl = st.ps[p];
    let d;
    if (pl.loaded) { const n = pl.loaded; pl.loaded = 0; const lo = Math.max(1, n - 6), hi = Math.min(6, n - 1), a = lo + Math.floor(Math.random() * (hi - lo + 1)); d = [a, n - a]; this.say(`${this.name(p)} lance un dé pipé…`); }
    else if (pl.meal) { pl.meal = 0; const t = [dice(), dice(), dice()].sort((a, b) => b - a); d = [t[0], t[1]]; this.say(`${this.name(p)}, bien nourri, lance 3 dés et garde les 2 meilleurs (${t.join(', ')}).`); }
    else d = [dice(), dice()];
    st.dice = d; st.rollId++; st.card = null;
    return d[0] === d[1];
  }
  moveBy(p, n) {
    const st = this.st, pl = st.ps[p], from = pl.pos;
    pl.pos = ((from + n) % N + N) % N;
    st.moveId++; st.moved = { p, from, to: pl.pos, n, id: st.moveId };
    if (n > 0 && from + n >= N) { const s = this.salary(); this.give(p, s, 'start'); this.say(`${this.name(p)} passe la Porte de la Cité : +${s} écus.`); }
  }
  moveTo(p, i) { const pos = this.st.ps[p].pos; this.moveBy(p, ((i - pos) % N + N) % N || N); }
  goJail(p, why) {
    const st = this.st, pl = st.ps[p], from = pl.pos;
    pl.pos = JAIL; pl.jail = 1; if (st.turn === p) { st.again = false; st.dbl = 0; }
    st.moveId++; st.moved = { p, from, to: JAIL, n: 0, id: st.moveId, jump: 1 };
    this.ev({ k: 'jail', p });
    this.say(why || `${this.name(p)} est jeté aux Oubliettes du H !`);
    this.flash(`${this.name(p)} part aux Oubliettes du H`, 'bad');
  }
  doRoll(p) {
    const st = this.st, pl = st.ps[p];
    const dbl = this.rollDice(p), sum = st.dice[0] + st.dice[1];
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
      if (st.dbl >= 3) { this.goJail(p, `${this.name(p)} fait trois doubles de suite : Boomix le condamne pour excès de vitesse !`); return this.toManage(); }
      st.again = true;
    } else { st.again = false; st.dbl = 0; }
    this.say(`${this.name(p)} fait ${st.dice[0]} et ${st.dice[1]}${dbl ? ' (double, il rejouera)' : ''}.`);
    this.moveBy(p, sum);
    this.land(p);
  }
  land(p, depth = 0) {
    const st = this.st, pl = st.ps[p], i = pl.pos, b = BOARD[i], c = st.cells[i], who = this.name(p);
    if (b.t === 'street' || b.t === 'infra') {
      if (c.o < 0) { st.phase = 'buy'; st.offer = i; st.deadline = now() + this.T(); return; }
      if (c.o === p) {
        const others = this.infraOf(p).filter(j => j !== i);
        if (b.t === 'infra' && depth === 0 && others.length) { st.travel = others; st.phase = 'travel'; st.deadline = now() + this.T(); return; }
      } else {
        const r = this.rent(i);
        if (this.struck(i)) this.say(`« ${c.n} » est en grève : ${who} ne paie rien !`);
        else if (pl.shield && r > 0) { pl.shield--; this.say(`${who} brandit son Bouclier : pas de loyer à payer !`); this.flash(`🛡️ Bouclier ! ${who} ne paie pas`, 'gold'); }
        else if (r > 0) {
          this.say(`${who} paie ${r} écus de loyer à ${this.name(c.o)} pour « ${c.n} ».`);
          this.flash(`${who} paie ${r} écus à ${this.name(c.o)}`, 'pay');
          this.pay(p, r, c.o);
        }
      }
    } else if (b.t === 'destin') return this.destin(p, depth);
    else if (b.t === 'tax') {
      const own = st.cells.filter(x => x && x.o === p), blds = own.reduce((s, x) => s + x.l, 0);
      const a = b.k === 'fixed' ? 100 : b.k === 'luxe' ? 150 : b.k === 'land' ? Math.max(50, Math.min(400, own.length * 20 + blds * 30)) : Math.max(50, Math.min(300, Math.round(this.fortune(p) * 0.1 / 10) * 10));
      this.say(`${who} paie ${a} écus (${b.n}) : ils vont au Trésor collectif.`);
      this.flash(`${b.n} : ${a} écus au Trésor`, 'pay');
      this.pay(p, a, 'pot');
    } else if (b.t === 'pot') {
      const a = st.pot;
      if (a > 0) { this.give(p, a, 'pot'); st.pot = 0; this.ev({ k: 'pot', a: -a }); this.say(`${who} remporte le Trésor collectif : ${a} écus !`); this.flash(`${who} rafle le Trésor : +${a} écus !`, 'gold'); }
      else this.say(`${who} arrive au Trésor collectif… mais il est vide.`);
    } else if (b.t === 'court') { this.goJail(p, `Le Tribunal de Boomix condamne ${who} : direction les Oubliettes du H !`); }
    else if (b.t === 'jail') this.say(`${who} rend une simple visite aux Oubliettes du H.`);
    else if (b.t === 'resto') { st.special = { k: 'resto' }; st.phase = 'resto'; st.deadline = now() + this.T(); return; }
    else if (b.t === 'shop') {
      st.special = { k: 'shop', offers: shuffle(Object.keys(CARDS)).slice(0, 3) };
      st.phase = 'shop'; st.deadline = now() + this.T(); return;
    } else if (b.t === 'casino') { st.special = { k: 'casino' }; st.phase = 'casino'; st.deadline = now() + this.T(); return; }
    else if (b.t === 'castle') return this.castle(p);
    this.toManage();
  }
  destin(p, depth) {
    const st = this.st;
    if (!st.deck.length) st.deck = shuffle(DESTINS.map((d, k) => k));
    const k = st.deck.shift(), d = DESTINS[k];
    st.cardId++; st.card = { id: st.cardId, t: d.t, k: d.k || '', p, s: 'destin' };
    this.say(`Destin pour ${this.name(p)} : ${d.t}`);
    const r = d.f.call(this, p, depth);
    if (r === 'moved') return this.land(p, depth + 1);
    this.toManage();
  }
  castle(p) {
    const st = this.st, d = pick(CASTLE);
    st.cardId++; st.card = { id: st.cardId, t: d.t, k: d.k, p, s: 'castle' };
    this.say(`Le roi Majin et ${this.name(p)} : ${d.t}`);
    d.f.call(this, p);
    this.toManage();
  }

  // ---------- Cases spéciales ----------
  resto(p, choice) {
    const st = this.st, pl = st.ps[p];
    if (choice === 'work') {
      const d = dice(), a = 25 * d;
      st.special = { k: 'resto', done: 1, work: d, a };
      this.give(p, a, 'work');
      this.say(`${this.name(p)} fait le service au Resto : ${d} × 25 = ${a} écus de pourboires.`);
    } else if (choice === 'eat') {
      if (pl.cash < 40) return false;
      this.pay(p, 40, 'pot'); pl.meal = 1;
      st.special = { k: 'resto', done: 1, eat: 1 };
      this.say(`${this.name(p)} s’offre un festin (40 écus) : au prochain lancer, il lancera 3 dés et gardera les 2 meilleurs.`);
    } else return false;
    this.toManage(); return true;
  }
  buyCard(p, k) {
    const st = this.st, pl = st.ps[p], c = CARDS[k];
    if (!c || !st.special || !st.special.offers.includes(k) || pl.cash < c.p || (k !== 'shield' && pl.hand.length >= 3)) return false;
    pl.cash -= c.p; this.ev({ k: 'cash', p, a: -c.p }); st.pot += c.p; this.ev({ k: 'pot', a: c.p });
    if (k === 'shield') pl.shield++; else pl.hand.push(k);
    this.say(`${this.name(p)} achète la carte « ${c.n} » à la Boutique du M.`);
    st.special.offers = st.special.offers.filter(x => x !== k);
    if (!st.special.offers.length || pl.hand.length >= 3) this.toManage();
    return true;
  }
  useCard(p, idx, target) {
    const st = this.st, pl = st.ps[p], k = pl.hand[idx], c = CARDS[k];
    if (!c) return 'Carte introuvable.';
    const t = Number(target);
    if (k === 'pass') { if (!pl.jail || st.phase !== 'roll') return 'Le laissez-passer sert à sortir des Oubliettes, au début de ton tour.'; pl.jail = 0; this.say(`${this.name(p)} montre son laissez-passer et sort des Oubliettes.`); }
    else if (k === 'loaded') { if (st.phase !== 'roll' || pl.jail) return 'Le dé pipé s’utilise juste avant de lancer les dés.'; if (!(t >= 2 && t <= 12)) return 'Choisis un total entre 2 et 12.'; pl.loaded = Math.round(t); this.say(`${this.name(p)} sort un dé pipé de sa poche…`); }
    else if (c.target === 'player') {
      if (!st.ps[t] || t === p || st.ps[t].out) return 'Choisis un adversaire.';
      if (k === 'expel') { this.goJail(t, `${this.name(p)} joue « Expulsion » : ${this.name(t)} est envoyé aux Oubliettes du H !`); }
      if (k === 'audit') { this.say(`${this.name(p)} joue « Contrôle fiscal » sur ${this.name(t)} : 100 écus au Trésor !`); this.pay(t, 100, 'pot'); }
    } else if (k === 'strike') {
      const cell = st.cells[t];
      if (!cell || cell.o < 0 || cell.o === p) return 'Choisis une propriété d’un adversaire.';
      st.strikes[t] = st.round + 1;
      this.say(`${this.name(p)} joue « Grève » : « ${cell.n} » ne rapporte plus rien pendant un tour de table !`);
    }
    pl.hand.splice(idx, 1);
    this.ev({ k: 'usecard', p, c: k });
    this.flash(`🃏 ${this.name(p)} joue « ${c.n} » !`, c.bad ? 'bad' : 'gold');
    return null;
  }
  casino(p, bet) {
    const st = this.st, pl = st.ps[p];
    bet = Number(bet);
    if (![50, 100, 200].includes(bet) || pl.cash < bet) return false;
    const seg = Math.floor(Math.random() * CASINO.length), mult = CASINO[seg];
    pl.cash -= bet; this.ev({ k: 'cash', p, a: -bet });
    const win = bet * mult;
    if (win) this.give(p, win, 'casino'); else { st.pot += bet; this.ev({ k: 'pot', a: bet }); }
    st.special = { k: 'casino', done: 1, bet, seg, mult, win, id: (st.rollId + 1) * 100 + seg };
    this.say(mult ? `Casino : ${this.name(p)} mise ${bet} et gagne ×${mult} : +${win} écus !` : `Casino : ${this.name(p)} mise ${bet}… et perd tout. La mise part au Trésor collectif.`);
    this.toManage();
    st.deadline = now() + Math.max(this.T(), 8000);
    return true;
  }

  // ---------- Enchères ----------
  startAuction(i) {
    const st = this.st;
    st.offer = null;
    st.auc = { i, bid: 0, by: -1, n: 0 };
    st.phase = 'auction'; st.deadline = now() + 12000;
    this.say(`« ${st.cells[i].n} » part aux enchères !`);
    this.ev({ k: 'auction', i });
  }
  bid(p, amt) {
    const st = this.st, a = st.auc;
    amt = Math.round(+amt);
    if (!a || st.ps[p].out || !(amt > a.bid) || amt < 10 || amt > st.ps[p].cash) return false;
    a.bid = amt; a.by = p; a.n++;
    st.deadline = Math.max(st.deadline, now() + 6000);
    this.ev({ k: 'bid', p, a: amt });
    return true;
  }
  endAuction() {
    const st = this.st, a = st.auc;
    st.auc = null;
    if (a.by >= 0 && (st.ps[a.by].out || st.ps[a.by].cash < a.bid)) a.by = -1;
    if (a.by < 0) { this.say(`Personne n’enchérit : « ${st.cells[a.i].n} » reste à la Cité.`); return this.toManage(); }
    this.pay(a.by, a.bid, 'bank');
    st.cells[a.i].o = a.by; this.ev({ k: 'own', i: a.i, o: a.by });
    this.say(`Adjugé ! ${this.name(a.by)} remporte « ${st.cells[a.i].n} » pour ${a.bid} écus.`);
    this.flash(`Adjugé à ${this.name(a.by)} : ${a.bid} écus !`, 'gold');
    if (BOARD[a.i].t === 'street') { this.startNaming(a.by, a.i); if (this.isBot(a.by)) this.botName(a.by); return; }
    this.toManage();
  }

  // ---------- Échanges ----------
  tradable(p, i) {
    const c = this.st.cells[i], b = BOARD[i];
    return !!c && c.o === p && !(b.t === 'street' && this.levelsOf(b.q).some(l => l > 0));
  }
  proposeTrade(p, t) {
    const st = this.st, to = Number(t.to);
    if (st.trade || p === to || !st.ps[to] || st.ps[to].out || st.trades >= 3) return 'Impossible de proposer cet échange maintenant (3 propositions par tour au maximum).';
    const give = [...new Set((t.give || []).map(Number))].slice(0, 12), get = [...new Set((t.get || []).map(Number))].slice(0, 12);
    const gc = Math.max(0, Math.round(+t.gc || 0)), rc = Math.max(0, Math.round(+t.rc || 0));
    if (!give.every(i => this.tradable(p, i)) || !get.every(i => this.tradable(to, i))) return 'Une de ces propriétés ne peut pas être échangée (il faut d’abord vendre les constructions du quartier).';
    if (!give.length && !get.length) return 'Choisis au moins une propriété.';
    if (gc > st.ps[p].cash || rc > st.ps[to].cash) return 'Pas assez d’écus pour cet échange.';
    st.trades++; st.tradeId++;
    st.trade = { id: st.tradeId, from: p, to, give, get, gc, rc, prev: st.phase };
    st.phase = 'trade'; st.deadline = now() + 40000;
    this.say(`${this.name(p)} propose un échange à ${this.name(to)}.`);
    return null;
  }
  closeTrade(ok, silent) {
    const st = this.st, t = st.trade;
    if (!t) return;
    st.trade = null;
    if (ok) {
      t.give.forEach(i => { st.cells[i].o = t.to; this.ev({ k: 'own', i, o: t.to }); });
      t.get.forEach(i => { st.cells[i].o = t.from; this.ev({ k: 'own', i, o: t.from }); });
      if (t.gc) { st.ps[t.from].cash -= t.gc; this.ev({ k: 'cash', p: t.from, a: -t.gc }); this.give(t.to, t.gc); }
      if (t.rc) { st.ps[t.to].cash -= t.rc; this.ev({ k: 'cash', p: t.to, a: -t.rc }); this.give(t.from, t.rc); }
      this.say(`Marché conclu entre ${this.name(t.from)} et ${this.name(t.to)} !`);
      this.flash(`Échange conclu : ${this.name(t.from)} ⇄ ${this.name(t.to)}`, 'gold');
    } else if (!silent) this.say(`${this.name(t.to)} refuse l’échange.`);
    if (st.phase === 'over') return;
    st.phase = t.prev; st.deadline = now() + this.T();
    if (st.ps[st.turn].out) this.endTurn();
  }

  // ---------- Tour suivant et fin ----------
  endTurn() {
    const st = this.st;
    if (st.phase === 'over') return;
    const pl = st.ps[st.turn];
    st.special = null;
    if (st.again && !pl.out && !pl.jail) { st.again = false; this.say(`${this.name(st.turn)} relance les dés (double).`); return this.toRoll(); }
    st.again = false; st.dbl = 0;
    const n = this.seats.length, r0 = st.round;
    let t = st.turn;
    do { t = (t + 1) % n; if (t === st.first) st.round++; } while (st.ps[t].out && t !== st.turn);
    const l = st.lim;
    if (st.round > r0) {
      if ((l.k === 'r' && st.round > l.n) || (l.k === 'm' && now() >= l.endAt) || st.round > 80) return this.endGame('temps');
      if (l.k === 'r' && st.round === l.n) this.say('Dernier tour de table !');
      if (st.event && st.round > st.event.until) { this.say(`Fin de l’événement : ${EVENTS[st.event.k].n}.`); st.event = null; }
      if (!st.event && st.round >= 3 && Math.random() < 0.22) this.startEvent();
    }
    st.turn = t; st.card = null; st.built = 0; st.trades = 0; st.botTraded = 0; st.botUsed = 0;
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
    st.naming = null; st.travel = null; st.offer = null; st.auc = null; st.trade = null; st.special = null;
    this.finish();
  }
  // Un joueur qui quitte la partie pour de bon abandonne : la partie ne l'attend pas
  leave(pl, forGood) {
    const i = this.seatOf(pl.pid), st = this.st;
    super.leave(pl, forGood);
    if (forGood && st && st.phase !== 'over' && i >= 0 && st.ps && !st.ps[i].out) {
      if (['pick', 'order'].includes(st.phase)) { st.ps[i].out = 1; if (!st.ps[i].pion) st.ps[i].pion = PIONS.find(x => !st.ps.some(z => z.pion === x)); }
      else this.doAct(i, { a: 'quit' });
      this.after();
    }
    if (st && st.phase !== 'over' && !this.players.some(p => p.online)) { clearInterval(this.tick); clearTimeout(this.botTimer); this.tick = null; }
  }

  // ---------- Noms de rues ----------
  nameTaken(n, except) { const k = norm(n); return this.st.cells.some((c, i) => c && i !== except && norm(c.n) === k); }
  startNaming(p, i) { const st = this.st; st.naming = { p, i }; st.phase = 'name'; st.deadline = now() + NAME_MS; }
  setName(p, i, raw, paid) {
    const st = this.st, c = st.cells[i];
    const n = clean(raw, 28).replace(/\s+/g, ' ');
    if (n.length < 2) return 'Le nom doit faire au moins 2 caractères.';
    if (!/[a-zà-ÿ0-9]/i.test(n)) return 'Mets au moins une lettre dans le nom.';
    if (norm(n) === norm(c.n)) return paid ? 'C’est déjà son nom.' : null;
    if (this.nameTaken(n, i)) return 'Ce nom est déjà pris dans la partie. Choisis-en un autre.';
    const old = c.n; c.n = n;
    this.ev({ k: 'name', i });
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

  // ---------- Constructions ----------
  canBuild(p, i) {
    const st = this.st, c = st.cells[i], b = BOARD[i];
    if (!b || b.t !== 'street' || c.o !== p || c.l >= 4 || !this.hasQuarter(p, b.q)) return false;
    if (c.l > Math.min(...this.levelsOf(b.q))) return false; // construction équilibrée
    return st.ps[p].free || st.ps[p].cash >= this.buildCost(b.q);
  }
  build(p, i) {
    const st = this.st, c = st.cells[i], b = BOARD[i], pl = st.ps[p];
    if (!this.canBuild(p, i)) return false;
    if (pl.free) { pl.free = 0; this.say(`${this.name(p)} construit gratuitement (subvention).`); }
    else { const k = this.buildCost(b.q); pl.cash -= k; this.ev({ k: 'cash', p, a: -k }); }
    c.l++;
    this.ev({ k: 'build', i, l: c.l });
    this.say(`${this.name(p)} construit ${c.l === 4 ? 'un PALAIS' : 'une villa'} sur « ${c.n} » (loyer : ${this.rent(i)}).`);
    if (c.l === 4) this.flash(`Un palais s’élève sur « ${c.n} » !`, 'gold');
    return true;
  }

  // ---------- Actions ----------
  act(p, a) { if (this.doAct(p, a)) this.after(); }
  doAct(p, a) {
    const st = this.st;
    if (!st || st.phase === 'over' || !a || p < 0 || !st.ps[p] || st.ps[p].out) return false;
    const mine = p === st.turn, i = Number(a.i), free = ['roll', 'manage'].includes(st.phase);
    switch (a.a) {
      case 'pion': return this.pickPion(p, Number(a.k));
      case 'roll': if (!mine || st.phase !== 'roll') return false; this.doRoll(p); return true;
      case 'bail':
        if (!mine || st.phase !== 'roll' || !st.ps[p].jail || st.ps[p].cash < BAIL) return false;
        this.pay(p, BAIL, 'pot'); st.ps[p].jail = 0; this.say(`${this.name(p)} paie la caution de ${BAIL} écus et sort des Oubliettes.`); return true;
      case 'buy': {
        if (!mine || st.phase !== 'buy') return false;
        const j = st.offer, b = BOARD[j], pr = this.price(j);
        if (st.ps[p].cash < pr) return false;
        st.ps[p].cash -= pr; this.ev({ k: 'cash', p, a: -pr }); st.cells[j].o = p; st.offer = null;
        this.ev({ k: 'own', i: j, o: p });
        this.say(`${this.name(p)} achète « ${st.cells[j].n} » pour ${pr} écus.`);
        if (b.t === 'street') { this.startNaming(p, j); if (this.isBot(p)) this.botName(p); }
        else this.toManage();
        return true;
      }
      case 'pass': if (!mine || st.phase !== 'buy') return false; this.say(`${this.name(p)} n’achète pas « ${st.cells[st.offer].n} ».`); this.startAuction(st.offer); return true;
      case 'bid': return st.phase === 'auction' && this.bid(p, a.v);
      case 'name': {
        if (st.phase !== 'name' || !st.naming || st.naming.p !== p) return false;
        const err = this.setName(p, st.naming.i, a.n, false);
        if (err) { this.tell(p, { t: 'error', msg: err }); return false; }
        this.endNaming(false); return true;
      }
      case 'keep': if (st.phase !== 'name' || !st.naming || st.naming.p !== p) return false; this.endNaming(true); return true;
      case 'rename': {
        const c = st.cells[i];
        if (!c || c.o !== p || BOARD[i].t !== 'street' || (st.naming && st.naming.i === i)) return false;
        if (st.ps[p].cash < RENAME) { this.tell(p, { t: 'error', msg: `Il faut ${RENAME} écus pour renommer une rue.` }); return false; }
        const err = this.setName(p, i, a.n, true);
        if (err) { this.tell(p, { t: 'error', msg: err }); return false; }
        this.pay(p, RENAME, 'pot'); return true;
      }
      case 'build': return mine && free && this.build(p, i);
      case 'sell': return mine && free && this.sellOne(p, i, false);
      case 'travel': {
        if (!mine || st.phase !== 'travel' || !st.travel.includes(i)) return false;
        st.travel = null;
        this.say(`${this.name(p)} emprunte son réseau jusqu’à « ${st.cells[i].n} ».`);
        this.moveTo(p, i); this.land(p, 1); return true;
      }
      case 'stay': if (!mine || st.phase !== 'travel') return false; st.travel = null; this.toManage(); return true;
      case 'resto': return mine && st.phase === 'resto' && this.resto(p, a.c);
      case 'card': return mine && st.phase === 'shop' && this.buyCard(p, a.c);
      case 'leaveshop': if (!mine || st.phase !== 'shop') return false; this.toManage(); return true;
      case 'bet': return mine && st.phase === 'casino' && this.casino(p, a.v);
      case 'nobet': if (!mine || st.phase !== 'casino') return false; this.say(`${this.name(p)} passe devant le Casino sans miser.`); this.toManage(); return true;
      case 'use': {
        if (!mine || !free) return false;
        const err = this.useCard(p, Number(a.k), a.t);
        if (err) { this.tell(p, { t: 'error', msg: err }); return false; }
        if (st.ps[p].jail && st.phase === 'manage') {} // déjà en prison : rien
        if (st.turn === p && st.ps[p].pos === JAIL && st.ps[p].jail && st.phase === 'roll') {}
        return true;
      }
      case 'end': if (!mine || st.phase !== 'manage') return false; this.endTurn(); return true;
      case 'trade': {
        if (!mine || !free) return false;
        const err = this.proposeTrade(p, a);
        if (err) { this.tell(p, { t: 'error', msg: err }); return false; }
        return true;
      }
      case 'accept': if (st.phase !== 'trade' || st.trade.to !== p) return false; this.closeTrade(true); return true;
      case 'refuse': if (st.phase !== 'trade' || (st.trade.to !== p && st.trade.from !== p)) return false; this.closeTrade(false); return true;
      case 'quit': {
        if (['pick', 'order'].includes(st.phase)) return false;
        const wasTurn = st.turn === p, ph = st.phase;
        this.bankrupt(p, 'bank', true);
        if (st.phase === 'over') return true;
        if (st.naming && st.naming.p === p) { st.naming = null; this.toManage(); }
        else if (wasTurn && ph !== 'auction' && ph !== 'trade') this.endTurn();
        return true;
      }
      default: return false;
    }
  }

  // ---------- Robots ----------
  botName(p) {
    const st = this.st, nm = st.naming;
    const free = shuffle(BOT_NAMES.slice()).find(n => !this.nameTaken(n, nm.i));
    if (free && Math.random() < 0.8) this.setName(p, nm.i, free, false); else st.cells[nm.i].n = this.defaultName(nm.i);
    st.naming = null; this.toManage();
  }
  worth(p, i, owned) {
    const b = BOARD[i];
    if (b.t === 'infra') return b.p * (1 + 0.3 * owned.filter(j => j !== i && BOARD[j].t === 'infra').length);
    const qs = streetsOf(b.q), have = qs.filter(j => owned.includes(j) && j !== i).length;
    return b.p * (have === qs.length - 1 ? 2.2 : 1 + 0.35 * have);
  }
  ownedBy(p) { return this.st.cells.map((c, i) => c && c.o === p ? i : -1).filter(i => i >= 0); }
  botMaxBid(p, i) {
    const st = this.st, pl = st.ps[p];
    st.auc.max = st.auc.max || {};
    if (st.auc.max[p] == null) st.auc.max[p] = Math.round(this.worth(p, i, this.ownedBy(p)) * (0.65 + Math.random() * 0.35));
    return Math.min(pl.cash - 80, st.auc.max[p]);
  }
  hasQuarterSet(set, q) { return streetsOf(q).every(i => set.includes(i)); }
  botLikesTrade(p, t) {
    const giveMine = p === t.to ? t.get : t.give, getMine = p === t.to ? t.give : t.get;
    const other = p === t.to ? t.from : t.to;
    const cashIn = p === t.to ? t.gc - t.rc : t.rc - t.gc;
    const mine = this.ownedBy(p), after = mine.filter(i => !giveMine.includes(i)).concat(getMine);
    const otherAfter = this.ownedBy(other).filter(i => !getMine.includes(i)).concat(giveMine);
    const gain = getMine.reduce((s, i) => s + this.worth(p, i, after), 0) - giveMine.reduce((s, i) => s + this.worth(p, i, mine), 0) + cashIn;
    const danger = giveMine.some(i => BOARD[i].t === 'street' && this.hasQuarterSet(otherAfter, BOARD[i].q)) ? 200 : 0;
    if (cashIn < 0 && -cashIn > this.st.ps[p].cash - 100) return false;
    return gain > 30 + danger;
  }
  botTrade(p) {
    const st = this.st, pl = st.ps[p];
    if (st.botTraded || st.trades >= 2) return false;
    st.botTraded = 1;
    for (let q = 0; q < Q.length; q++) {
      const qs = streetsOf(q), miss = qs.filter(i => st.cells[i].o !== p);
      if (miss.length !== 1) continue;
      const i = miss[0], o = st.cells[i].o;
      if (o < 0 || st.ps[o].out || !this.tradable(o, i)) continue;
      const offer = Math.round(BOARD[i].p * (1.5 + Math.random() * 0.8) / 10) * 10;
      if (pl.cash - offer < 150) continue;
      return !this.proposeTrade(p, { to: o, give: [], get: [i], gc: offer, rc: 0 });
    }
    return false;
  }
  // Les robots jouent parfois leurs cartes
  botUseCard(p) {
    const st = this.st, pl = st.ps[p];
    if (st.botUsed || !pl.hand.length) return false;
    st.botUsed = 1;
    const foes = this.alive().filter(i => i !== p), rich = foes.sort((a, b) => this.fortune(b) - this.fortune(a))[0];
    for (let k = 0; k < pl.hand.length; k++) {
      const c = pl.hand[k];
      if (c === 'pass' && pl.jail && st.phase === 'roll') return !this.useCard(p, k);
      if ((c === 'expel' || c === 'audit') && rich != null && Math.random() < 0.6) return !this.useCard(p, k, rich);
      if (c === 'strike') { const best = st.cells.map((x, i) => x && x.o >= 0 && x.o !== p ? i : -1).filter(i => i >= 0).sort((a, b) => this.rent(b) - this.rent(a))[0]; if (best != null && this.rent(best) >= 60) return !this.useCard(p, k, best); }
    }
    return false;
  }
  botMove() {
    const st = this.st, p = st.turn;
    if (!st || st.phase === 'over' || !this.isBot(p)) return false;
    const pl = st.ps[p];
    if (st.phase === 'roll') {
      if (this.botUseCard(p)) return true;
      if (pl.jail && pl.cash > 400 && st.round < 12) return this.doAct(p, { a: 'bail' });
      if (this.botBuild(p)) return true;
      this.doRoll(p); return true;
    }
    if (st.phase === 'buy') {
      const pr = this.price(st.offer), keep = st.round < 6 ? 60 : 150;
      return this.doAct(p, { a: pl.cash - pr >= keep ? 'buy' : 'pass' });
    }
    if (st.phase === 'travel') return this.doAct(p, Math.random() < 0.4 ? { a: 'travel', i: pick(st.travel) } : { a: 'stay' });
    if (st.phase === 'resto') return this.doAct(p, { a: 'resto', c: pl.cash > 600 && Math.random() < 0.4 ? 'eat' : 'work' });
    if (st.phase === 'shop') {
      const o = st.special.offers.filter(k => CARDS[k].p <= pl.cash - 300 && k !== 'loaded');
      return o.length && Math.random() < 0.6 ? this.doAct(p, { a: 'card', c: pick(o) }) : this.doAct(p, { a: 'leaveshop' });
    }
    if (st.phase === 'casino') return this.doAct(p, pl.cash > 700 && Math.random() < 0.5 ? { a: 'bet', v: pl.cash > 1500 ? 200 : pl.cash > 1000 ? 100 : 50 } : { a: 'nobet' });
    if (st.phase === 'manage') {
      if (this.botTrade(p)) return true;
      if (this.botBuild(p)) return true;
      this.endTurn(); return true;
    }
    return false;
  }
  botBuild(p) {
    const st = this.st, pl = st.ps[p];
    if ((st.built || 0) >= 3) return false;
    const opts = st.cells.map((c, i) => this.canBuild(p, i) ? i : -1).filter(i => i >= 0)
      .filter(i => pl.free || pl.cash - this.buildCost(BOARD[i].q) >= 200)
      .sort((a, b) => st.cells[a].l - st.cells[b].l || BOARD[b].p - BOARD[a].p);
    if (!opts.length) return false;
    st.built = (st.built || 0) + 1;
    return this.build(p, opts[0]);
  }
  // Ce qu'un robot a à faire maintenant (pion, enchère, réponse à un échange, son tour)
  botWork() {
    const st = this.st;
    if (st.phase === 'pick') {
      // Les robots laissent d'abord les humains choisir (ou 8 secondes)
      const humansDone = this.seats.every((s, i) => this.isBot(i) || st.ps[i].pion || st.ps[i].out);
      if (!humansDone && now() - st.pickAt < 8000) return null;
      const b = this.seats.map((s, i) => i).filter(i => this.isBot(i) && !st.ps[i].pion);
      return b.length ? () => this.pickPion(b[0], pick(PIONS.map((x, k) => k).filter(k => !st.ps.some(q => q.pion === PIONS[k])))) : null;
    }
    if (st.phase === 'auction') {
      const a = st.auc;
      const want = this.seats.map((s, i) => i).filter(i => this.isBot(i) && !st.ps[i].out && a.by !== i && this.botMaxBid(i, a.i) >= a.bid + 10);
      if (!want.length) return null;
      return () => { const i = pick(want), step = a.bid < 100 ? 10 : a.bid < 300 ? 20 : 50; return this.bid(i, Math.min(this.botMaxBid(i, a.i), Math.max(10, a.bid + step))); };
    }
    if (st.phase === 'trade') return this.isBot(st.trade.to) ? () => { this.closeTrade(this.botLikesTrade(st.trade.to, st.trade)); return true; } : null;
    if (this.isBot(st.turn) && st.phase !== 'name' && st.phase !== 'order') return () => this.botMove();
    return null;
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st || st.phase === 'over' || !this.tick) return;
    const w = this.botWork();
    if (!w) { if (st.phase === 'pick') this.botTimer = setTimeout(() => this.schedule(), 1000); return; }
    const d = st.phase === 'pick' ? 600 : st.phase === 'auction' ? 1100 + Math.random() * 1400 : st.phase === 'trade' ? 2200 : st.phase === 'roll' ? 1200 : st.phase === 'manage' ? 1500 : 1700;
    this.botTimer = setTimeout(() => { if (w()) this.after(); else this.schedule(); }, d);
  }
  timeout() {
    const st = this.st, p = st.turn;
    if (st.phase === 'pick') return this.drawOrder();
    if (st.phase === 'order') return this.startPlay();
    if (st.phase === 'roll') { this.say(`${this.name(p)} tarde : les dés sont lancés pour lui.`); return this.doRoll(p); }
    if (st.phase === 'buy') { this.say(`${this.name(p)} n’a pas décidé à temps : la rue part aux enchères.`); return this.startAuction(st.offer); }
    if (st.phase === 'auction') return this.endAuction();
    if (st.phase === 'name') { this.say('Le temps est écoulé : la rue garde un nom par défaut.'); return this.endNaming(true); }
    if (st.phase === 'travel' || st.phase === 'shop') { st.travel = null; return this.toManage(); }
    if (st.phase === 'resto') return this.resto(p, 'work');
    if (st.phase === 'casino') return this.toManage();
    if (st.phase === 'trade') { this.say('Pas de réponse : l’échange est annulé.'); return this.closeTrade(false, true); }
    if (st.phase === 'manage') return this.endTurn();
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat), mine = seat >= 0 && seat === st.turn && ['roll', 'manage'].includes(st.phase);
    Object.assign(v, {
      turn: st.turn, ps: st.ps.map((p, i) => ({ c: p.cash, pos: p.pos, j: p.jail, out: p.out, fr: p.free, pi: p.pion, nh: p.hand.length, sh: p.shield, ld: p.loaded ? 1 : 0, ml: p.meal, hand: i === seat ? p.hand : undefined })),
      cells: st.cells.map((c, i) => c ? [c.o, c.l, c.n, this.rent(i), this.struck(i) ? 1 : 0] : null), pot: st.pot, dice: st.dice, rollId: st.rollId, again: st.again,
      offer: st.offer, price: st.offer != null ? this.price(st.offer) : 0, naming: st.naming, travel: seat === st.turn ? st.travel : null, card: st.card, moved: st.moved, flash: st.flash, ev: st.ev,
      auc: st.auc ? { i: st.auc.i, bid: st.auc.bid, by: st.auc.by } : null, trade: st.trade, order: st.order, first: st.first, round: st.round,
      event: st.event ? { k: st.event.k, left: st.event.until - st.round + 1 } : null, special: st.special,
      bc: Q.map((q, k) => this.buildCost(k)), sal: this.salary(),
      lim: st.lim ? { k: st.lim.k, n: st.lim.n, ms: st.lim.k === 'm' ? Math.max(0, st.lim.endAt - now()) : 0 } : null,
      fort: st.ps.map((p, i) => p.out ? -1 : this.fortune(i)), rank: st.rank, winner: st.winner, cfg: this.cfg,
      canB: mine ? st.cells.map((c, i) => this.canBuild(seat, i) ? 1 : 0) : [],
      canS: mine ? st.cells.map((c, i) => c && c.o === seat && (c.l ? this.canSellBuilding(seat, i) : !(BOARD[i].t === 'street' && this.levelsOf(BOARD[i].q).some(l => l > 0))) ? 1 : 0) : [],
      canT: st.cells.map((c, i) => c && c.o >= 0 && this.tradable(c.o, i) ? 1 : 0),
      canTrade: mine && !st.trade && st.trades < 3, canUse: mine,
    });
    return v;
  }
}

// ---------- Les Destins ----------
function nextOf(st, p, test) { for (let k = 1; k <= N; k++) { const i = (st.ps[p].pos + k) % N; if (test(BOARD[i], i)) return i; } return -1; }
const DESTINS = [
  { t: 'Une parade impériale t’emporte jusqu’à la Porte de la Cité.', k: 'move', f(p) { this.moveTo(p, 0); return 'moved'; } },
  { t: 'Un oncle lointain te lègue sa cave à vin : +150 écus.', k: 'gain', f(p) { this.give(p, 150); } },
  { t: 'Ta façade gagne le concours de la plus belle rue : +100 écus.', k: 'gain', f(p) { this.give(p, 100); } },
  { t: 'Contrat signé ! Chaque joueur te verse 25 écus de commission.', k: 'gain', f(p) { this.st.ps.forEach((q, i) => { if (i !== p && !q.out) this.pay(i, 25, p); }); } },
  { t: 'Tu organises la fête de quartier : tu offres 20 écus à chaque joueur.', k: 'loss', f(p) { this.st.ps.forEach((q, i) => { if (i !== p && !q.out) this.pay(p, 20, i); }); } },
  { t: 'Amende : ton char était garé devant le palais. 50 écus au Trésor collectif.', k: 'loss', f(p) { this.pay(p, 50, 'pot'); } },
  { t: 'Grands travaux : 25 écus par villa et 100 par palais, au Trésor collectif.', k: 'loss', f(p) { let a = 0; this.st.cells.forEach(c => { if (c && c.o === p) a += c.l === 4 ? 100 : c.l * 25; }); if (a) this.pay(p, a, 'pot'); else this.say('Aucune construction : rien à payer.'); } },
  { t: 'Un garde te doit un service : tu reçois un Laissez-passer (garde-le).', k: 'keep', f(p) { const h = this.st.ps[p].hand; if (h.length < 3) h.push('pass'); else this.give(p, 50); } },
  { t: 'Boomix te soupçonne de contrebande : direction les Oubliettes du H !', k: 'jail', f(p) { this.goJail(p); } },
  { t: 'Tu as oublié ton chapeau : recule de 3 cases.', k: 'move', f(p) { this.moveBy(p, -3); return 'moved'; } },
  { t: 'Tu sautes dans le premier train : avance jusqu’à la prochaine gare.', k: 'move', f(p) { this.moveTo(p, nextOf(this.st, p, b => b.k === 'rail')); return 'moved'; } },
  { t: 'Voyage d’affaires : rends-toi au Port Impérial.', k: 'move', f(p) { this.moveTo(p, 16); return 'moved'; } },
  { t: 'Promenade au sommet : avance jusqu’à la dernière rue du Mont Impérial.', k: 'move', f(p) { this.moveTo(p, 43); return 'moved'; } },
  { t: 'Coup de cœur immobilier : avance jusqu’à la prochaine rue sans propriétaire.', k: 'move', f(p) { const st = this.st, i = nextOf(st, p, (b, j) => b.t === 'street' && st.cells[j].o < 0); if (i < 0) { this.say('Toutes les rues ont un propriétaire : tu restes là.'); return; } this.moveTo(p, i); return 'moved'; } },
  { t: 'Tes loyers rapportent des intérêts : +20 écus par propriété.', k: 'gain', f(p) { const n = this.ownedBy(p).length; this.give(p, 20 * n); } },
  { t: 'Subvention de la Cité : ta prochaine construction est gratuite.', k: 'gain', f(p) { this.st.ps[p].free = 1; } },
  { t: 'Cambriolage dans ta villa : tu perds 100 écus, qui finissent au Trésor collectif.', k: 'loss', f(p) { this.pay(p, 100, 'pot'); } },
  { t: 'Jour de chance : tu récupères la moitié du Trésor collectif.', k: 'gold', f(p) { const st = this.st, a = Math.floor(st.pot / 2); st.pot -= a; this.ev({ k: 'pot', a: -a }); this.give(p, a, 'pot'); } },
  { t: 'Anniversaire de l’Empereur : tout le monde reçoit 50 écus de la Cité.', k: 'gain', f(p) { this.st.ps.forEach((q, i) => { if (!q.out) this.give(i, 50); }); } },
  { t: 'Un vol t’attend : envole-toi jusqu’à l’Aéroport des Nuées.', k: 'move', f(p) { this.moveTo(p, 38); return 'moved'; } },
  { t: 'Rumeur à la Bourse : les chantiers flambent ! Hausse des coûts de construction.', k: 'event', f() { this.startEvent('cost'); } },
  { t: 'Krach à la Bourse de la Cité : la crise économique frappe !', k: 'event', f() { this.startEvent('crisis'); } },
  { t: 'Tout le monde veut vivre en ville : c’est le boom immobilier !', k: 'event', f() { this.startEvent('boom'); } },
  { t: 'Le gouvernement débloque une subvention pour les constructions !', k: 'event', f() { this.startEvent('subsidy'); } },
  { t: 'Une invention géniale : développement technologique des infrastructures !', k: 'event', f() { this.startEvent('tech'); } },
];
// ---------- Le Château de Majin : le roi récompense… ou punit ----------
const CASTLE = [
  { t: 'Le roi Majin est d’humeur généreuse : il t’offre 150 écus.', k: 'gain', f(p) { this.give(p, 150); } },
  { t: 'Le roi Majin réclame l’impôt royal : 100 écus au Trésor collectif.', k: 'loss', f(p) { this.pay(p, 100, 'pot'); } },
  { t: 'Le roi Majin t’offre une carte de la Boutique du M !', k: 'gain', f(p) { const h = this.st.ps[p].hand, k = pick(['expel', 'strike', 'audit', 'loaded', 'pass']); if (h.length < 3) { h.push(k); this.say(`${this.name(p)} reçoit la carte « ${CARDS[k].n} ».`); } else this.give(p, 100); } },
  { t: 'Le roi Majin t’adoube chevalier : chaque joueur te verse 30 écus d’hommage.', k: 'gain', f(p) { this.st.ps.forEach((q, i) => { if (i !== p && !q.out) this.pay(i, 30, p); }); } },
  { t: 'Le roi Majin te trouve insolent : direction les Oubliettes du H !', k: 'jail', f(p) { this.goJail(p); } },
  { t: 'Le roi Majin finance tes travaux : ta prochaine construction est gratuite.', k: 'gain', f(p) { this.st.ps[p].free = 1; } },
  { t: 'Le roi Majin confisque 10 % de tes écus pour son trésor.', k: 'loss', f(p) { this.pay(p, Math.round(this.st.ps[p].cash * 0.1), 'pot'); } },
];

EmporioRoom.BOARD = BOARD; EmporioRoom.Q = Q; EmporioRoom.PIONS = PIONS; EmporioRoom.EVENTS = EVENTS; EmporioRoom.CARDS = CARDS; EmporioRoom.CASINO = CASINO;
EmporioRoom.K = { N, JAIL, START_CASH, SALARY, BAIL, RENAME, NAME_MS, LEVEL_X, NET_RENT };
P.games.emporio = EmporioRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
