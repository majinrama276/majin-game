// Majin Game · Memory : des cartes face cachée, retrouve les paires. Une paire = des points et tu rejoues.
(function (P) {
const { now, shuffle, pick, less } = P.util;
const THEMES = {
  animaux: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🦉 🦆 🐴 🦄 🐝 🐞 🦋 🐢 🐍 🐙 🦀 🐬 🐳 🦒 🦓 🐘 🦩',
  cuisine: '🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🥕 🌽 🥐 🍞 🧀 🍕 🍔 🍟 🌮 🍩 🍪 🎂 🍫 🍿 🍦 🥨',
  sport: '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 ⛳ 🏹 🎣 🛹 🎿 🏆 🥇 🎮 🎲 🎯 🎳 🎸 🎺 🥁 🎻 🚲 🏄 🧗 🤿 🛼',
  voyage: '🚀 🛸 🌍 🌙 ⭐ ☀️ 🪐 ☄️ 🌈 ⚡ ❄️ 🔥 🌊 🌋 🗻 🗼 🗽 🏰 🎡 🚂 ✈️ 🚁 ⛵ 🚗 🏝️ 🏜️ 🕌 🗿 🎠 🚠 🧭 🗺️',
};
const LIST = {}; for (const k of Object.keys(THEMES)) LIST[k] = THEMES[k].split(' ');
const PAIRS = [6, 8, 10, 12, 15, 18, 24, 30, 36, 48];
const BOTS = ['Robot Mémoire', 'Robot Distrait', 'Robot Malin', 'Robot Pixel', 'Robot Écho'];
const LEVEL = { facile: 0.35, moyen: 0.65, fort: 0.9 };
const SHOW = 1600; // temps pendant lequel deux cartes différentes restent visibles

class MemoryRoom extends P.PartyRoom {
  constructor(code) { super(code, 'memory'); }
  get chain() { return true; }
  get min() { return 1; }
  get max() { return 8; }
  get minMsg() { return 'Il faut au moins 1 joueur.'; }
  cleanCfg(c) {
    return { pairs: PAIRS.includes(+c.pairs) ? +c.pairs : 10, theme: LIST[c.theme] || c.theme === 'tout' ? c.theme : 'tout',
      time: [10, 15, 20, 30].includes(+c.time) ? +c.time : 15, lvl: LEVEL[c.lvl] ? c.lvl : 'moyen',
      bots: ['0', '1', '2', '3'].includes(String(c.bots)) ? String(c.bots) : '0' };
  }
  bots() {
    const humans = this.players.filter(p => p.online).length;
    return BOTS.slice(0, Math.max(0, Math.min(this.max - humans, +this.cfg.bots)));
  }
  clockKey() { return this.st.phase === 'play' ? 'time' : null; }
  // Autre nombre de paires ou autre thème : nouvelle grille tout de suite, les points sont gardés
  applyCfg(before) {
    if (before.pairs === this.cfg.pairs && before.theme === this.cfg.theme) return;
    const { pts, tries, turn } = this.st;
    this.begin();
    Object.assign(this.st, { pts, tries, turn });
    this.say('Nouvelle grille : les points déjà gagnés sont gardés.');
  }
  addSeat() { for (const k of ['pts', 'pairs', 'tries']) this.st[k].push(0); }
  dropSeat(i) {
    const st = this.st, mine = st.turn === i;
    this.seats.splice(i, 1);
    // Ses paires restent retournées, mais ne sont plus à personne
    st.gone = (st.gone || 0) + st.pairs[i];
    st.found = st.found.map(f => f === i ? 99 : f === 99 ? 99 : less(f, i));
    for (const k of ['pts', 'pairs', 'tries']) st[k].splice(i, 1);
    if (st.last) st.last = st.last.p === i ? null : Object.assign(st.last, { p: less(st.last.p, i) });
    st.turn = less(st.turn, i) % Math.max(1, this.seats.length);
    if (mine) { st.open = []; st.combo = 0; st.phase = 'play'; st.deadline = now() + this.cfg.time * 1000; }
  }
  begin() {
    const st = this.st, n = this.cfg.pairs;
    const pool = this.cfg.theme === 'tout' ? [...new Set(Object.values(LIST).flat())] : LIST[this.cfg.theme];
    let syms = shuffle(pool.slice()).slice(0, n);
    // Grandes grilles : on complète avec les autres thèmes s'il manque des symboles
    if (syms.length < n) syms = [...syms, ...shuffle([...new Set(Object.values(LIST).flat())].filter(x => !syms.includes(x)))].slice(0, n);
    Object.assign(st, {
      deck: shuffle([...syms, ...syms]), found: Array(n * 2).fill(-1), open: [], seen: {}, pts: this.seats.map(() => 0),
      pairs: this.seats.map(() => 0), tries: this.seats.map(() => 0), combo: 0, gone: 0, turn: Math.floor(Math.random() * this.seats.length),
      phase: 'play', deal: Math.random().toString(36).slice(2, 8), last: null,
    });
    st.deadline = now() + this.cfg.time * 1000;
    this.say(`${n} paires à retrouver. Une paire = 10 points et tu rejoues (bonus si tu enchaînes) !`);
  }
  flip(p, i) {
    const st = this.st;
    if (st.phase !== 'play' || p !== st.turn || !(i >= 0 && i < st.deck.length) || st.found[i] >= 0 || st.open.includes(i)) return false;
    st.open.push(i); st.seen[i] = st.deck[i];
    if (st.open.length < 2) { st.deadline = now() + this.cfg.time * 1000; return true; }
    const [a, b] = st.open;
    st.tries[p]++;
    if (st.deck[a] === st.deck[b]) {
      st.combo++;
      const gain = 10 + (st.combo - 1) * 5;
      st.found[a] = st.found[b] = p; st.pts[p] += gain; st.pairs[p]++; st.open = [];
      st.last = { k: 'pair', p, a: gain, i: [a, b], id: Math.random() };
      this.say(`${this.name(p)} trouve la paire ${st.deck[a]} (+${gain}${st.combo > 1 ? ', série de ' + st.combo : ''}) et rejoue.`);
      if (st.found.every(x => x >= 0)) return this.end(), true;
      st.deadline = now() + this.cfg.time * 1000;
    } else {
      st.last = { k: 'miss', p, i: [a, b], id: Math.random() };
      st.phase = 'show'; st.deadline = now() + SHOW;
    }
    return true;
  }
  nextTurn() {
    const st = this.st;
    st.open = []; st.combo = 0; st.phase = 'play';
    st.turn = (st.turn + 1) % this.seats.length;
    st.deadline = now() + this.cfg.time * 1000;
  }
  act(p, a) {
    if (!this.st || !a || a.a !== 'flip') return;
    if (this.flip(p, Math.round(+a.i))) this.after();
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'show') return this.nextTurn();
    if (st.phase === 'play') { this.say(`${this.name(st.turn)} a mis trop de temps : au suivant.`); this.nextTurn(); }
  }
  // Robot : il se souvient de chaque carte vue avec une probabilité selon son niveau
  botMove() {
    const st = this.st;
    if (!st || st.phase !== 'play' || !this.isBot(st.turn)) return false;
    const p = st.turn, mem = LEVEL[this.cfg.lvl];
    const free = st.deck.map((s, i) => i).filter(i => st.found[i] < 0 && !st.open.includes(i));
    const known = free.filter(i => st.seen[i] && Math.random() < mem);
    const unseen = free.filter(i => !st.seen[i]);
    let i;
    if (!st.open.length) {
      const bySym = {}; known.forEach(k => (bySym[st.deck[k]] = bySym[st.deck[k]] || []).push(k));
      const pair = Object.values(bySym).find(x => x.length >= 2);
      i = pair ? pair[0] : unseen.length ? pick(unseen) : pick(free);
    } else {
      const s = st.deck[st.open[0]], match = known.find(k => st.deck[k] === s);
      i = match != null ? match : unseen.length ? pick(unseen) : pick(free);
    }
    return this.flip(p, i);
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st || st.phase !== 'play' || !this.isBot(st.turn)) return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, 700 + Math.random() * 600);
  }
  end() {
    const st = this.st;
    st.open = [];
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a] || st.tries[a] - st.tries[b]);
    st.rank = order;
    if (this.seats.length > 1) { order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k)); this.say(`${this.name(order[0])} gagne avec ${st.pts[order[0]]} points !`); }
    else { this.addScore(0, st.pts[0]); this.say(`Toutes les paires en ${st.tries[0]} essais : ${st.pts[0]} points.`); }
    this.finish();
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    const shown = new Set(st.open);
    Object.assign(v, {
      cards: st.deck.map((s, i) => st.found[i] >= 0 || shown.has(i) || st.phase === 'over' ? s : null), found: st.found, open: st.open,
      turn: st.phase === 'over' ? -1 : st.turn, pts: st.pts, pairs: st.pairs, tries: st.tries, combo: st.combo, deal: st.deal,
      last: st.last, rank: st.rank, cfg: this.cfg, total: st.deck.length / 2 - (st.gone || 0),
    });
    return v;
  }
}
P.games.memory = MemoryRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
