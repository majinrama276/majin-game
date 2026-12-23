// Majin Game : base commune des jeux de soirée en ligne (salon, joueurs, chat, scores, chrono)
(function () {
const now = () => Date.now();
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤﻿]/g, '').trim().slice(0, n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
// Pour comparer des mots sans tenir compte des accents, majuscules et espaces
// Nombre entre 1 et max (manches, questions…), sinon la valeur par défaut
const clampN = (v, max, d) => { v = Math.round(+v); return v >= 1 && v <= max ? v : d; };
const norm = s => clean(s, 80).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

class PartyRoom {
  constructor(code, game) {
    this.code = code; this.game = game; this.variant = game;
    this.players = []; this.seats = []; this.st = null;
    this.cfg = this.fullCfg({}); this.setNo = 1;
    this.tick = null; this.botTimer = null; this.emptySince = 0;
    this.scores = {};
  }
  get min() { return 3; }
  get max() { return 12; }
  get minMsg() { return `Il faut au moins ${this.min} joueurs.`; }
  cleanCfg(c) { return {}; }
  // Jeux où une « manche » est une partie complète : on enchaîne plusieurs manches et les points s'additionnent
  get chain() { return false; }
  fullCfg(c) { const o = this.cleanCfg(c); if (this.chain) o.sets = clampN(c.sets, 20, 1); return o; }
  seatOf(pid) { return this.seats.findIndex(s => s.pid === pid); }
  isBot(i) { return this.seats[i] && this.seats[i].k === 'bot'; }
  owner() { return this.players.find(p => p.owner); }
  name(i) { return this.seats[i] ? this.seats[i].name : '?'; }
  lobby() {
    const players = this.players.filter(p => p.online).map(p => ({ n: p.name, o: p.owner ? 1 : 0 }));
    for (const p of this.players) send(p.ws, { t: 'lobby', code: this.code, va: this.game, game: this.game, cfg: this.cfg, players, owner: p.owner ? 1 : 0, playing: this.st && this.st.phase !== 'over' ? 1 : 0, min: this.min, max: this.max });
  }
  setCfg(c) { this.cfg = this.fullCfg(c || {}); this.lobby(); }
  bots() { return []; }
  seatUp() {
    const humans = this.players.filter(p => p.online).slice(0, this.max);
    this.seats = humans.map(p => ({ k: 'remote', name: p.name, pid: p.pid }));
    for (const b of this.bots()) if (this.seats.length < this.max) this.seats.push({ k: 'bot', name: b });
  }
  start() {
    this.seatUp();
    if (this.seats.length < this.min) return false;
    this.setNo = 1;
    this.st = { phase: '', deadline: 0, log: [] };
    clearInterval(this.tick);
    this.tick = setInterval(() => this.onTick(), 400);
    this.begin();
    this.after();
    return true;
  }
  begin() {}
  say(t) { this.st.log.push(t); if (this.st.log.length > 30) this.st.log.shift(); }
  addScore(i, pts) { const s = this.seats[i]; if (!s) return; const k = s.pid || 'bot:' + s.name; this.scores[k] = (this.scores[k] || 0) + pts; }
  scoreOf(i) { const s = this.seats[i]; return s ? this.scores[s.pid || 'bot:' + s.name] || 0 : 0; }
  finish() {
    const st = this.st;
    st.phase = 'over'; st.deadline = 0; clearTimeout(this.botTimer);
    if (this.chain && this.setNo < (this.cfg.sets || 1)) {
      st.nextAt = now() + 10000; st.deadline = st.nextAt;
      this.say(`Manche ${this.setNo + 1} / ${this.cfg.sets} dans 10 secondes…`);
      return;
    }
    if (this.chain && this.cfg.sets > 1) this.say(`Fin des ${this.cfg.sets} manches !`);
    clearInterval(this.tick); this.tick = null;
  }
  // Manche suivante : les joueurs arrivés entre-temps prennent place
  nextSet() {
    this.setNo++;
    const humans = this.players.filter(p => p.online).length;
    this.seatUp();
    if (this.seats.length < this.min || !humans) { this.st.nextAt = 0; this.st.deadline = 0; clearInterval(this.tick); this.tick = null; return; }
    this.st = { phase: '', deadline: 0, log: [] };
    this.begin();
  }
  onTick() {
    const st = this.st;
    if (!st) return;
    if (st.phase === 'over') { if (st.nextAt && now() > st.nextAt) { st.nextAt = 0; this.nextSet(); this.after(); } return; }
    if (st.deadline && now() > st.deadline) { st.deadline = 0; this.timeout(); this.after(); }
  }
  // Un chargement qui se termine pendant une pause attend la reprise (voir pauseRoom dans room.js)
  whenLive(fn) { if (this.paused) (this.waiting = this.waiting || []).push(fn); else fn(); }
  // --- Crochets du mode admin (chaque jeu les complète) ---
  // Nombre de joueurs en dessous duquel une partie en cours s'arrête
  get minLive() { return this.min; }
  // Le joueur i vient d'être retiré de this.seats : le jeu retire ses données et décale les numéros.
  // Sans dropSeat, la place d'un exclu est tenue par un robot.
  removeSeat(i) {
    if (typeof this.dropSeat !== 'function') { this.seats[i].k = 'bot'; return false; }
    this.dropSeat(i);
    return true;
  }
  // Réglage (time, clue, timer…) qui donne le temps de la phase en cours, ou null
  clockKey() { return null; }
  // Réglages changés en pleine partie : le jeu met à jour ce qu'il avait déjà calculé
  applyCfg(before) {}
  timeout() {}
  act() {}
  botMove() { return false; }
  schedule() {
    clearTimeout(this.botTimer);
    if (!this.st || this.st.phase === 'over' || !this.seats.some(s => s.k === 'bot')) return;
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, 900 + Math.random() * 1300);
  }
  baseView(seat) {
    const st = this.st;
    return {
      game: this.game, me: seat, ph: st.phase, log: st.log.slice(-8),
      set: { n: this.setNo, of: this.chain ? this.cfg.sets || 1 : 1, next: st.nextAt ? Math.max(0, st.nextAt - now()) : 0 },
      tl: st.deadline ? Math.max(0, st.deadline - now()) : null,
      pl: this.seats.map((s, i) => ({ n: s.name, b: s.k === 'bot' ? 1 : 0, sc: this.scoreOf(i), pt: this.livePts(i), on: s.k === 'bot' || !!(this.players.find(p => p.pid === s.pid) || {}).online })),
    };
  }
  view(seat) { return this.baseView(seat); }
  // Points de la partie en cours (affichés en direct dans « Scores ») ; null si le jeu n'en a pas
  livePts(i) { const p = this.st && this.st.pts; return Array.isArray(p) && p[i] != null ? p[i] : null; }
  after() {
    if (!this.st) return;
    for (const p of this.players) if (p.online) send(p.ws, { t: 'view', v: this.view(this.seatOf(p.pid)) });
    this.schedule();
  }
  broadcast() { this.after(); }
  // Le chat : un jeu peut l'intercepter (par exemple pour deviner un mot)
  onChat(i, text) { return false; }
  chat(pl, text, ch, to) {
    const t = clean(text, 160);
    if (!t || now() - (pl.lastChat || 0) < 350) return;
    pl.lastChat = now();
    // Message privé : seulement pour le destinataire (et l'envoyeur)
    if (to) {
      const dest = this.players.find(p => p.pid === to || p.name === to);
      if (!dest || dest === pl) return;
      for (const p of [pl, dest]) if (p.online) send(p.ws, { t: 'chat', n: pl.name, text: t, mine: p === pl ? 1 : 0, ch: 'village', priv: dest.name });
      return;
    }
    const i = this.seatOf(pl.pid);
    if (this.st && this.st.phase !== 'over' && i >= 0 && this.onChat(i, t, pl)) return this.after();
    for (const p of this.players) if (p.online) send(p.ws, { t: 'chat', n: pl.name, text: t, mine: p === pl ? 1 : 0, ch: 'village' });
  }
  tell(i, m) { const s = this.seats[i], pl = s && this.players.find(p => p.pid === s.pid); if (pl && pl.online) send(pl.ws, m); }
  toAll(m) { for (const p of this.players) if (p.online) send(p.ws, m); }
  sysChat(text) { for (const p of this.players) if (p.online) send(p.ws, { t: 'chat', n: '★', text, mine: 0, ch: 'village' }); }
  leave(pl, forGood) {
    pl.online = false; pl.goneAt = now(); pl.ws = null;
    const playing = this.st && this.st.phase !== 'over' && this.seatOf(pl.pid) >= 0;
    if (!playing) this.players = this.players.filter(p => p !== pl);
    if (pl.owner && (forGood || !playing)) { pl.owner = false; const n = this.players.find(p => p.online); if (n) n.owner = true; }
    if (!this.players.some(p => p.online)) this.emptySince = now();
    this.lobby();
    if (playing) this.after();
  }
  close() { clearInterval(this.tick); clearTimeout(this.botTimer); }
}

// Retirer le joueur i : décale un numéro, une liste de numéros ou un objet rangé par numéro
const less = (x, i) => x > i ? x - 1 : x;
const dropIn = (list, i) => (list || []).filter(x => x !== i).map(x => less(x, i));
const dropKey = (o, i) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => +k !== i).map(([k, v]) => [less(+k, i), v]));

const api = { PartyRoom, games: {}, util: { now, clean, shuffle, pick, norm, clampN, less, dropIn, dropKey } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MajinParty = api;
})();
