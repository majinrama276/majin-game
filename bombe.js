// Majin Game · Patate chaude : tape un mot qui contient la syllabe avant que la patate n'explose dans tes mains.
(function (P) {
const { now, clean, shuffle, pick, clampN, less } = P.util;
const BOTS = ['Robot Braise', 'Robot Tison', 'Robot Cendre', 'Robot Flammèche'];
const FUSE = { court: [6, 14], normal: [10, 24], long: [16, 34] };
const LVL = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile', mix: 'Mélange' };
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z]/g, '');
// Dictionnaire (318 000 mots français, sans accents) et syllabes classées par difficulté
const D = { words: null, syl: null, loading: null };
function loadDict() {
  if (D.words) return Promise.resolve(D);
  if (D.loading) return D.loading;
  if (typeof window === 'undefined') {
    const fs = require('fs'), path = require('path');
    D.words = new Set(fs.readFileSync(path.join(__dirname, 'data/mots.txt'), 'utf8').split('\n'));
    D.syl = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/syllabes.json'), 'utf8'));
    return Promise.resolve(D);
  }
  D.loading = Promise.all([fetch('mots.txt').then(r => r.text()), fetch('syllabes.json').then(r => r.json())])
    .then(([t, s]) => { D.words = new Set(t.split('\n')); D.syl = s; D.list = [...D.words]; return D; })
    .catch(e => { D.loading = null; throw e; });
  return D.loading;
}
class BombeRoom extends P.PartyRoom {
  constructor(code) { super(code, 'bombe'); }
  get min() { return 1; }
  get max() { return 12; }
  get chain() { return true; }
  get minMsg() { return 'Il faut au moins 2 joueurs : invite un ami ou ajoute un robot.'; }
  cleanCfg(c) {
    return { lives: [1, 3, 5].includes(+c.lives) ? +c.lives : 3, fuse: FUSE[c.fuse] ? c.fuse : 'normal', lvl: LVL[c.lvl] ? String(c.lvl) : '1',
      bots: ['auto', '0', '1', '2', '3', '4'].includes(String(c.bots)) ? String(c.bots) : 'auto' };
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
    const st = this.st;
    st.lives = this.seats.map(() => this.cfg.lives); st.used = new Set(); st.words = this.seats.map(() => 0);
    st.typing = ''; st.last = null; st.boom = null; st.turn = Math.floor(Math.random() * this.seats.length);
    st.phase = 'load'; st.deadline = now() + 20000;
    loadDict().then(() => this.whenLive(() => { if (this.st === st && st.phase === 'load') { this.newPotato(); this.after(); } }),
      () => { if (this.st === st) { this.say('Impossible de charger le dictionnaire. Réessaie.'); st.phase = 'over'; this.finish(); this.after(); } });
  }
  alive() { return this.seats.map((s, i) => i).filter(i => this.st.lives[i] > 0); }
  nextAlive(i) { const n = this.seats.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (this.st.lives[j] > 0) return j; } return i; }
  newSyl() {
    const st = this.st, lv = this.cfg.lvl === 'mix' ? pick(['1', '2', '3']) : this.cfg.lvl;
    let s; for (let k = 0; k < 20; k++) { s = pick(D.syl[lv]); if (s !== st.syl) break; }
    st.syl = s; st.typing = '';
  }
  // Nouvelle patate : nouvelle mèche, d'une durée cachée
  newPotato() {
    const st = this.st, [a, b] = FUSE[this.cfg.fuse];
    st.phase = 'play'; st.boom = null; st.fuseAt = now() + (a + Math.random() * (b - a)) * 1000; st.deadline = st.fuseAt;
    st.potAt = st.turnAt = now(); this.newSyl(); st.potato = (st.potato || 0) + 1;
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase !== 'play' || p !== st.turn || !a) return;
    if (a.a === 'type') { st.typing = clean(a.w, 30); return this.after(); }
    if (a.a !== 'word') return;
    this.tryWord(p, a.w);
    this.after();
  }
  tryWord(p, raw) {
    const st = this.st, w = nrm(raw);
    let why = '';
    if (!w) return;
    if (!w.includes(st.syl)) why = `ne contient pas « ${st.syl.toUpperCase()} »`;
    else if (!D.words.has(w)) why = 'n’est pas dans le dictionnaire';
    else if (st.used.has(w)) why = 'a déjà été dit';
    if (why) { st.last = { p, w: clean(raw, 30), ok: 0, why }; st.typing = ''; return false; }
    st.used.add(w); st.words[p]++;
    st.last = { p, w: clean(raw, 30), ok: 1 };
    st.turn = this.nextAlive(p); st.turnAt = now(); this.newSyl();
    return true;
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'load') { st.phase = 'over'; this.say('Le dictionnaire met trop de temps à charger.'); return this.finish(); }
    if (st.phase === 'play') {
      const p = st.turn; st.lives[p]--;
      st.boom = { p, syl: st.syl, ex: this.example(st.syl) };
      this.say(st.lives[p] > 0 ? `BOUM ! ${this.name(p)} perd une vie (${st.lives[p]} restante${st.lives[p] > 1 ? 's' : ''}).` : `BOUM ! ${this.name(p)} est éliminé.`);
      st.phase = 'boom'; st.deadline = now() + 3200; st.last = null; st.typing = '';
      if (this.alive().length <= 1) { st.deadline = now() + 2500; st.ending = true; }
      return;
    }
    if (st.phase === 'boom') {
      if (st.ending) return this.end();
      st.turn = st.lives[st.boom.p] > 0 ? st.boom.p : this.nextAlive(st.boom.p);
      this.newPotato();
    }
  }
  get minLive() { return 2; }
  // Vies changées en pleine partie : la différence s'ajoute (ou se retire) pour ceux qui jouent encore
  applyCfg(before) {
    const st = this.st, d = this.cfg.lives - before.lives;
    if (d) st.lives = st.lives.map(l => l > 0 ? Math.max(1, l + d) : l);
  }
  addSeat() { this.st.lives.push(this.cfg.lives); this.st.words.push(0); }
  dropSeat(i) {
    const st = this.st, was = st.phase === 'boom' ? st.boom.p : st.turn;
    this.seats.splice(i, 1); st.lives.splice(i, 1); st.words.splice(i, 1);
    if (st.last) st.last = st.last.p === i ? null : Object.assign(st.last, { p: less(st.last.p, i) });
    st.turn = less(st.turn, i) % Math.max(1, this.seats.length);
    if (st.phase === 'load' || this.seats.length < 2) return;
    if (this.alive().length <= 1) { if (st.boom && st.boom.p === i) st.boom = null; else if (st.boom) st.boom.p = less(st.boom.p, i); return this.end(); }
    if (was !== i) { if (st.boom) st.boom.p = less(st.boom.p, i); return; }
    // C'était à lui : la patate passe au suivant
    if (!(st.lives[st.turn] > 0)) st.turn = this.nextAlive(st.turn);
    this.newPotato();
  }
  // Un mot possible, montré après l'explosion
  example(s) { const l = D.list || [...D.words]; for (let k = 0; k < 400; k++) { const w = l[Math.floor(Math.random() * l.length)]; if (w.includes(s) && w.length < 11 && !this.st.used.has(w)) return w; } return ''; }
  end() {
    const st = this.st, al = this.alive();
    const order = this.seats.map((s, i) => i).sort((a, b) => st.lives[b] - st.lives[a] || st.words[b] - st.words[a]);
    st.rank = order; st.winner = al.length ? al[0] : order[0];
    order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`${this.name(st.winner)} survit à la patate chaude !`);
    this.finish();
  }
  botMove() {
    const st = this.st;
    if (!st || st.phase !== 'play' || !this.isBot(st.turn)) return false;
    if (now() - st.turnAt < 1400 + Math.random() * 2500) return false;
    const l = D.list || (D.list = [...D.words]);
    // Les robots ratent parfois, surtout sur les syllabes difficiles
    const miss = { 1: .12, 2: .25, 3: .4 }[D.syl[1].includes(st.syl) ? 1 : D.syl[2].includes(st.syl) ? 2 : 3];
    if (Math.random() < miss) { st.turnAt = now() + 1500; st.typing = '…'; return true; }
    let w = '';
    for (let k = 0; k < 6000 && !w; k++) { const x = l[Math.floor(Math.random() * l.length)]; if (x.includes(st.syl) && x.length <= 12 && !st.used.has(x)) w = x; }
    if (!w) { st.turnAt = now(); return false; }
    this.tryWord(st.turn, w);
    return true;
  }
  schedule() {
    clearTimeout(this.botTimer);
    if (!this.st || this.st.phase !== 'play' || !this.isBot(this.st.turn)) return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, 500);
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    v.tl = null; // la mèche est secrète
    Object.assign(v, { syl: st.syl, turn: st.phase === 'play' ? st.turn : -1, lives: st.lives, max: this.cfg.lives, typing: st.typing, last: st.last, boom: st.boom,
      words: st.words, rank: st.rank, winner: st.winner, potato: st.potato || 0, heat: st.phase === 'play' ? Math.min(1, (now() - st.potAt) / (FUSE[this.cfg.fuse][1] * 1000)) : 0 });
    return v;
  }
}
P.games.bombe = BombeRoom;
P.BOMBE_LVL = LVL;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
