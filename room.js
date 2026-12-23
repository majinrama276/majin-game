// Majin Game : salons et déroulement des parties en ligne (serveur ou navigateur hôte)
(function (E, Moon, Party) {
// ---------- Outils ----------
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤﻿]/g, '').trim().slice(0, n);
// Personnage du 8 Américain : 8 petits nombres, rien d'autre
const cleanLook = l => Array.isArray(l) && l.length === 8 && l.every(x => Number.isInteger(x) && x >= 0 && x < 32) ? l.slice() : null;
const rid = n => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
const newCode = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''); while (rooms.has(c)); return c; };
const LV = { easy: { forget: 0.4, catchBot: 0.3, catchMe: 0.5 }, mid: { forget: 0.2, catchBot: 0.5, catchMe: 1 }, pro: { forget: 0.03, catchBot: 0.9, catchMe: 1 } };
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const rooms = new Map();

// ---------- Une partie ----------
class Room {
  constructor(code, variant) {
    this.code = code; this.variant = variant === 'classic' ? 'classic' : 'extreme';
    this.players = [];   // { pid, name, ws, owner, online, goneAt }
    this.cfg = { bots: 0, decks: 1, chrono: 30, strict: true, level: 'mid' };
    this.st = null; this.seats = []; this.bubs = []; this.turnKey = '';
    this.botTimer = null; this.winTimer = null; this.tick = null; this.emptySince = 0;
  }
  lv() { return LV[this.cfg.level] || LV.mid; }
  isBot(i) { return this.seats[i] && this.seats[i].k === 'bot'; }
  actor() { const st = this.st; return st.phase === 'play' ? st.turn : st.cont ? st.cont.p : st.turn; }
  say(p, t) { this.bubs.push({ p, t, until: now() + 1900 }); }
  pen(p, x) { E.penalty(this.st, p, x.t === '4' ? 2 : 1, x.t === '4' ? 'a oublié de dire « 4 »' : 'a oublié de dire « carte »'); }
  seatOf(pid) { return this.seats.findIndex(s => s.pid === pid); }
  // Personnage choisi par un joueur : montré aux autres au salon et pendant la partie
  lookChanged(pl) { const s = this.seats[this.seatOf(pl.pid)]; if (s) s.look = pl.look; this.lobby(); this.broadcast(); }
  owner() { return this.players.find(p => p.owner); }

  // --- Mode admin ---
  get minLive() { return 2; }
  clockKey() { const st = this.st; return st.phase !== 'over' && !this.isBot(this.actor()) ? 'chrono' : null; }
  applyCfg() { this.st.strict = this.cfg.strict; this.st.players.forEach(p => { p.lvl = this.cfg.level; }); if (this.cfg.decks === 2) E.addDeck(this.st); }
  get max() { return 6; }
  bots() { return E.BOT_NAMES.slice(0, this.cfg.bots).map(n => 'Robot ' + n); }
  addSeat(i) { E.add(this.st, this.seats[i].name, this.cfg.level); }
  removeSeat(i) {
    const st = this.st, w = st.win;
    if (w) { if (w.p === i) { st.win = null; clearTimeout(this.winTimer); } else if (w.p > i) w.p--; }
    this.bubs = this.bubs.filter(b => b.p !== i).map(b => Object.assign(b, { p: b.p > i ? b.p - 1 : b.p }));
    if (this.tot) delete this.tot[st.players[i].name];
    E.remove(st, i); this.seats.splice(i, 1); this.turnKey = '';
    return true;
  }

  // --- Salon ---
  lobby() {
    const players = this.players.filter(p => p.online).map(p => ({ n: p.name, o: p.owner ? 1 : 0, lk: p.look }));
    for (const p of this.players) send(p.ws, { t: 'lobby', code: this.code, va: this.variant, cfg: this.cfg, players, owner: p.owner ? 1 : 0, playing: this.st && this.st.phase !== 'over' ? 1 : 0 });
  }
  setCfg(c) {
    const pick = (v, ok, d) => ok.includes(v) ? v : d;
    this.cfg = {
      bots: pick(+c.bots, [0, 1, 2, 3, 4, 5], 0), decks: pick(+c.decks, [1, 2], 1), chrono: pick(+c.chrono, [0, 15, 30, 45, 60], 30),
      strict: c.strict !== false, level: pick(c.level, ['easy', 'mid', 'pro'], 'mid'), sets: Math.round(+c.sets) >= 1 && Math.round(+c.sets) <= 20 ? Math.round(+c.sets) : 1,
    };
    if (['classic', 'extreme'].includes(c.va)) this.variant = c.va;
    this.lobby();
  }
  start(keep) {
    if (!keep) { this.setNo = 1; this.tot = {}; }
    clearTimeout(this.nextTimer); this.nextTimer = null; this.nextAt = 0;
    const humans = this.players.filter(p => p.online).slice(0, 6);
    this.seats = humans.map(p => ({ k: 'remote', name: p.name, pid: p.pid, look: p.look }));
    const names = E.BOT_NAMES.slice();
    for (let i = 0; i < this.cfg.bots && this.seats.length < 6; i++) this.seats.push({ k: 'bot', name: 'Robot ' + names[i] });
    if (this.seats.length < 2) return false;
    this.newGame();
    return true;
  }
  newGame() {
    this.st = E.newGame({ seats: this.seats.map(s => ({ name: s.name, human: s.k !== 'bot', lvl: this.cfg.level })), decks: this.cfg.decks, strict: this.cfg.strict, variant: this.variant });
    this.st.win = null; this.st.deadline = 0; this.turnKey = ''; this.bubs = [];
    clearInterval(this.tick);
    this.tick = setInterval(() => this.onTick(), 250);
    this.after();
  }

  // --- Coups ---
  act(p, a) {
    const st = this.st;
    if (!st || st.phase === 'over' || !a || p < 0) return;
    const w = st.win;
    if (a.a === 'say') {
      if (w && w.p === p) {
        const x = w.items.find(x => x.t === a.t && !x.said);
        if (x) { x.said = true; this.say(p, x.t === '4' ? '4 !' : 'Carte !'); }
        if (w.items.every(x => x.said)) this.closeWin(true);
      }
      return this.after();
    }
    if (a.a === 'contre') {
      if (w && w.p !== p && now() - w.start >= w.grace) {
        const items = w.items.filter(x => !x.said);
        if (items.length) { this.say(p, items.some(x => x.t === 'carte') ? 'Contre-carte !' : 'Contre-4 !'); items.forEach(x => this.pen(w.p, x)); }
        st.win = null; clearTimeout(this.winTimer);
      }
      return this.after();
    }
    if (w) return;
    let err = null;
    const ids = Array.isArray(a.ids) ? a.ids.slice(0, 8).map(Number) : [];
    if (a.a === 'play' && st.phase === 'play' && st.turn === p) {
      err = E.play(st, p, ids);
      if (err && st.strict) { E.penalty(st, p, 2, 'fait une erreur (' + err.replace(/\.$/, '') + ')'); this.say(p, 'Pénalité +2'); err = null; }
    } else if (a.a === 'pass' && st.phase === 'play' && st.turn === p) E.pass(st, p);
    else if (a.a === 'suit' && st.phase === 'suit' && st.cont.p === p && E.SUITS.includes(a.s)) E.chooseSuit(st, a.s);
    else if (a.a === 'give' && st.phase === 'give' && st.give.from === p && st.players[+a.to]) err = E.give(st, +a.to, ids);
    else return;
    if (err) { const pl = this.players.find(x => x.pid === this.seats[p].pid); return send(pl && pl.ws, { t: 'error', msg: err }); }
    this.after();
  }
  openWin(items) {
    const st = this.st, p = items[0].p;
    if (this.isBot(p)) {
      const forgot = items.filter(() => Math.random() < this.lv().forget);
      items.filter(x => !forgot.includes(x)).forEach(x => this.say(p, x.t === '4' ? '4 !' : 'Carte !'));
      if (!forgot.length) return;
      st.win = { p, items: forgot.map(x => ({ t: x.t, said: false })), start: now(), grace: 400, dur: 2800 };
    } else st.win = { p, items: items.map(x => ({ t: x.t, said: false })), start: now(), grace: 1300, dur: 3500 };
    if (st.deadline) st.deadline += st.win.dur;
    clearTimeout(this.winTimer);
    this.winTimer = setTimeout(() => { this.closeWin(false); this.after(); }, st.win.dur);
  }
  closeWin(ok) {
    const st = this.st, w = st && st.win; if (!w) return;
    st.win = null; clearTimeout(this.winTimer);
    if (ok) return;
    const unsaid = w.items.filter(x => !x.said);
    const bots = E.active(st).filter(i => i !== w.p && this.isBot(i));
    if (unsaid.length && bots.length && Math.random() < (this.isBot(w.p) ? this.lv().catchBot : this.lv().catchMe)) {
      const b = bots[Math.floor(Math.random() * bots.length)];
      this.say(b, unsaid.some(x => x.t === 'carte') ? 'Contre-carte !' : 'Contre-4 !');
      unsaid.forEach(x => this.pen(w.p, x));
    }
  }
  after() {
    const st = this.st;
    if (st.calls.length) { const c = st.calls; st.calls = []; if (!st.win) this.openWin(c); }
    const a = this.actor();
    const key = st.phase === 'over' ? 'over' : `${st.seq}|${a}|${st.phase}`;
    if (key !== this.turnKey) {
      this.turnKey = key;
      st.deadline = this.cfg.chrono && st.phase !== 'over' && !this.isBot(a) && !st.players[a].out ? now() + this.cfg.chrono * 1000 + (st.win ? st.win.dur : 0) : 0;
    }
    if (st.phase === 'over') {
      clearInterval(this.tick); this.tick = null;
      // Points des manches : 1 point par joueur battu (le 1er de 4 joueurs marque 3, le dernier 0)
      if (!st.scored) { st.scored = 1; this.tot = this.tot || {}; const n = st.players.length; st.finished.forEach((i, k) => { const nm = st.players[i].name; this.tot[nm] = (this.tot[nm] || 0) + Math.max(0, n - 1 - k); }); }
      // Manches : la suivante démarre toute seule ; ceux qui ont rejoint entre-temps prennent place
      if (!this.nextTimer && (this.setNo || 1) < (this.cfg.sets || 1)) {
        this.nextAt = now() + 10000;
        this.nextTimer = setTimeout(() => { this.nextTimer = null; if (this.st && this.st.phase === 'over') { this.setNo = (this.setNo || 1) + 1; this.start(true); } }, 10000);
      }
    }
    this.broadcast(); this.schedule();
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st || st.phase === 'over' || st.win) return;
    const a = this.actor();
    if (!this.isBot(a)) return;
    const fast = !this.seats.some((s, i) => s.k !== 'bot' && !st.players[i].out);
    this.botTimer = setTimeout(() => {
      if (!this.st || st.win || st.phase === 'over' || this.actor() !== a) return;
      E.botStep(st); this.after();
    }, fast ? 450 : 1000);
  }
  onTick() {
    const st = this.st;
    if (!st || st.phase === 'over') return;
    if (st.deadline && now() > st.deadline && !st.win) {
      const p = this.actor();
      st.log.push(`${st.players[p].name} a mis trop de temps.`);
      if (st.phase === 'play') E.pass(st, p); else E.botStep(st);
      return this.after();
    }
    // Un joueur parti depuis plus de 45 s est remplacé par un robot
    for (const pl of this.players) {
      if (pl.online || !pl.goneAt || now() - pl.goneAt < 45000) continue;
      const i = this.seatOf(pl.pid);
      if (i >= 0 && this.seats[i].k === 'remote') {
        this.seats[i].k = 'bot'; st.players[i].human = false;
        st.log.push(`${st.players[i].name} a quitté : un robot le remplace.`);
        this.after();
      }
    }
  }
  view(seat) {
    const st = this.st, t = now();
    return {
      me: seat,
      pl: st.players.map((p, i) => ({ n: p.name, h: i === seat ? p.hand.map(c => c.id) : p.hand.map(() => -1), o: p.out ? 1 : 0, pl: p.place, b: this.isBot(i) ? 1 : 0, lk: (this.seats[i] || {}).look, sc: (this.tot || {})[p.name] || 0 })),
      top: st.discard.slice(-3).map(c => c.id), dk: st.deck.length, s: st.suit, dir: st.dir, t: st.turn,
      pd: st.pending, ph: st.phase, cp: st.cont ? st.cont.p : null, gv: st.give, fin: st.finished,
      log: st.log.slice(-8), rp: st.replayTurn ? 1 : 0, va: st.variant,
      set: { n: this.setNo || 1, of: this.cfg.sets || 1, next: this.nextAt ? Math.max(0, this.nextAt - t) : 0 },
      w: st.win ? { p: st.win.p, it: st.win.items, g: Math.max(0, st.win.start + st.win.grace - t), r: Math.max(0, st.win.start + st.win.dur - t) } : null,
      tl: st.deadline ? Math.max(0, st.deadline - t) : null, ch: this.cfg.chrono,
      bub: this.bubs.filter(b => b.until > t).map(b => ({ p: b.p, t: b.t, r: b.until - t })),
    };
  }
  broadcast() {
    if (!this.st) return;
    this.bubs = this.bubs.filter(b => b.until > now());
    for (const p of this.players) if (p.online) send(p.ws, { t: 'view', v: this.view(this.seatOf(p.pid)) });
  }
  chat(pl, text) {
    const t = clean(text, 120);
    if (!t || now() - (pl.lastChat || 0) < 400) return;
    pl.lastChat = now();
    for (const p of this.players) if (p.online) send(p.ws, { t: 'chat', n: pl.name, text: t, mine: p === pl ? 1 : 0 });
  }
  leave(pl, forGood) {
    pl.online = false; pl.goneAt = now(); pl.ws = null;
    const playing = this.st && this.st.phase !== 'over' && this.seatOf(pl.pid) >= 0;
    if (forGood || !playing) {
      if (forGood && playing) pl.goneAt = now() - 45000; // remplacé tout de suite par un robot
      if (!playing) this.players = this.players.filter(p => p !== pl);
    }
    if (pl.owner && (forGood || !playing)) {
      pl.owner = false;
      const next = this.players.find(p => p.online);
      if (next) next.owner = true;
    }
    if (!this.players.some(p => p.online)) this.emptySince = now();
    this.lobby();
  }
  close() { clearInterval(this.tick); clearTimeout(this.botTimer); clearTimeout(this.winTimer); clearTimeout(this.nextTimer); }
}


// ---------- Connexions (serveur WebSocket ou hôte dans le navigateur) ----------
// Message à tous les joueurs (arrivées, départs)
function notice(room, text, but) {
  for (const p of room.players) if (p.online && p !== but) send(p.ws, { t: 'notice', text });
  for (const p of room.players) if (p.online && p !== but) send(p.ws, { t: 'chat', n: '★', text, mine: 0, ch: 'village' });
}
// ---------- Mode admin : ordres signés par Majin ou Haz, vérifiés ici ----------
const adminApi = () => typeof module !== 'undefined' && module.exports ? require('./admin.js') : window.MajinAdmin;
// ---------- Pause : tout s'arrête (chronos, robots, coups) et repart exactement au même point ----------
// Dans l'état d'une partie, tout nombre de cette taille est une heure (Date.now()) : on les décale à la reprise
const isTime = x => typeof x === 'number' && x > 1.6e12 && x < 1e13;
function shiftTimes(o, d, seen = new Set()) {
  if (!o || typeof o !== 'object' || seen.has(o)) return;
  seen.add(o);
  for (const k of Object.keys(o)) { if (isTime(o[k])) o[k] += d; else shiftTimes(o[k], d, seen); }
}
const pauseMsg = room => ({ t: 'pause', on: room.paused && !room.hold ? 1 : 0, by: room.paused ? room.paused.by : '' });
const tellPause = room => { for (const p of room.players) if (p.online) send(p.ws, pauseMsg(room)); };
const running = room => !!(room.st && room.st.phase !== 'over');
function pauseRoom(room, by, pid) {
  if (room.paused || !running(room)) return false;
  room.paused = { by, pid, at: now() };
  clearTimeout(room.botTimer); clearTimeout(room.winTimer);
  room.onTick = room.schedule = () => {}; // cache les méthodes de la classe jusqu'à la reprise
  return true;
}
function resumeRoom(room) {
  const p = room.paused; if (!p) return false;
  const d = now() - p.at, st = room.st;
  room.paused = null; delete room.onTick; delete room.schedule;
  shiftTimes(st, d);
  for (const q of room.players) if (!q.online && q.goneAt) q.goneAt += d;
  if (st && st.win && room.closeWin) room.winTimer = setTimeout(() => { room.closeWin(false); room.after(); }, Math.max(0, st.win.start + st.win.dur - now()));
  const w = room.waiting || []; room.waiting = []; w.forEach(fn => fn());
  return true;
}
// Un ordre admin donné pendant une pause agit sur la partie « réveillée », puis la pause reprend
function awake(room, fn) {
  const p = room.paused;
  if (p) resumeRoom(room);
  const r = fn();
  if (p && !room.hold && !running(room)) { tellPause(room); return r; }
  if (p && !pauseRoom(room, p.by, p.pid)) tellPause(room);
  return r;
}
function unpause(room, text) { if (!resumeRoom(room)) return; tellPause(room); if (text) notice(room, text); if (room.st) room.after(); }

// ---------- Lancement : les règles s'ouvrent chez tout le monde ----------
// Les chronos attendent que chacun ait fermé les règles (45 secondes au maximum). Les jeux qui commencent par une
// préparation (look, pion, équipes) démarrent tout de suite : personne n'y perd de temps.
const HOLD_MAX = 45000;
const holdLeft = room => room.players.filter(p => p.online && room.seatOf(p.pid) >= 0 && !room.hold.ok.has(p.pid));
function launch(room) {
  if (room.start() === false) return false;
  const prep = room.game === 'indics' || ['look', 'pick'].includes(room.st.phase);
  for (const p of room.players) if (p.online) send(p.ws, { t: 'launch', game: room.game || '8a' });
  if (prep || !pauseRoom(room, '', '')) return true;
  const h = room.hold = { ok: new Set(), timer: 0 };
  h.timer = setTimeout(() => { if (room.hold === h) endHold(room); }, HOLD_MAX);
  tellHold(room);
  return true;
}
function tellHold(room) { const n = room.hold ? holdLeft(room).length : 0; for (const p of room.players) if (p.online) send(p.ws, { t: 'hold', on: room.hold ? 1 : 0, n }); }
function endHold(room) {
  if (!room.hold) return;
  clearTimeout(room.hold.timer); room.hold = null;
  resumeRoom(room); tellHold(room);
  if (room.st) room.after();
}
function checkHold(room) { if (!room.hold) return; if (holdLeft(room).length) tellHold(room); else endHold(room); }

// ---------- Exclusion : le joueur sort vraiment de la partie en cours ----------
function dropFromGame(room, i) {
  if (!running(room) || i < 0) return;
  const others = room.seats.filter((s, j) => j !== i && !s.gone);
  if (others.length < (room.minLive || 2) || !others.some(s => s.k !== 'bot')) { stopGame(room); notice(room, 'Il ne reste plus assez de joueurs : la partie s’arrête.'); return; }
  if (room.removeSeat) room.removeSeat(i); else room.seats[i].k = 'bot';
}

// Nombre de robots changé en pleine partie : on en retire ou on en fait entrer tout de suite. Faux si le jeu ne le permet pas.
function syncBots(room) {
  if (!room.addSeat || !room.bots) return false;
  const live = () => room.seats.map((s, i) => i).filter(i => room.seats[i].k === 'bot' && !room.seats[i].pid && !room.seats[i].gone);
  const names = room.bots(), want = names.length;
  let guard = 0;
  while (running(room) && live().length > want && guard++ < 12) {
    if (room.seats.filter(s => !s.gone).length - 1 < (room.minLive || 2)) return true; // il faut garder un adversaire
    dropFromGame(room, live().pop());
  }
  while (running(room) && live().length < want && room.seats.length < room.max) {
    const used = room.seats.map(s => s.name), name = names.find(n => !used.includes(n)) || `Robot ${room.seats.length + 1}`;
    room.seats.push({ k: 'bot', name }); room.addSeat(room.seats.length - 1);
  }
  return true;
}

function stopGame(room) {
  if (room.hold) { clearTimeout(room.hold.timer); room.hold = null; tellHold(room); }
  if (room.paused) { resumeRoom(room); tellPause(room); }
  clearInterval(room.tick); room.tick = null; clearTimeout(room.botTimer); clearTimeout(room.winTimer); clearTimeout(room.nextTimer); room.nextTimer = null; room.nextAt = 0;
  room.st = null;
  for (const p of room.players) if (p.online) send(p.ws, { t: 'stopped' });
  room.lobby();
}
// Changer de jeu sans quitter le groupe : nouveau salon du bon jeu, même code, mêmes joueurs
const SW_OK = g => g === '8a' || g === 'moon' || !!(Party && Party.games[g]);
function switchGame(room, game, va) {
  if (!SW_OK(game)) return null;
  room.close && room.close();
  const nr = game === 'moon' ? new Moon.MoonRoom(room.code) : game !== '8a' ? new Party.games[game](room.code) : new Room(room.code, va);
  nr.players = room.players; if (room.banned) nr.banned = room.banned; if (room.scores && nr.scores) nr.scores = room.scores;
  room.moved = nr; rooms.set(room.code, nr);
  for (const p of nr.players) send(p.ws, { t: 'switched', game, va: game === '8a' ? nr.variant : undefined });
  nr.lobby();
  return nr;
}
const AVS = ['🦁', '🐯', '🦊', '🐼', '🐸', '🐙', '🦄', '🐲', '🦅', '🐺', '🐬', '🐢', '🌵', '🌙', '⭐', '🔥', '⚡', '🎩', '👑', '🍀', '🐝', '🦋', '🍉', '🎲', '🚀', '🎸', '🐧', '🦉', '🍩', '🌈'];
function avOf(n) { const i = String(n).indexOf(' '); if (i <= 0) return ''; const a = n.slice(0, i); return /[a-zà-ÿ0-9]/i.test(a) ? '' : a; }
// Deux joueurs du même nom : le second devient « Nom 2 » (sinon, impossible de savoir qui un admin exclut)
function uniqueName(room, name, pid) {
  const used = new Set(room.players.filter(p => p.online && p.pid !== pid).map(p => p.name.toLowerCase()));
  let n = name, k = 2;
  while (used.has(n.toLowerCase())) n = `${name.slice(0, 19)} ${k++}`;
  return n;
}
function uniqueAvatar(room, name, pid) {
  const av = avOf(name); if (!av) return name;
  const used = new Set(room.players.filter(p => p.online && p.pid !== pid).map(p => avOf(p.name)).filter(Boolean));
  if (!used.has(av)) return name;
  const free = AVS.find(a => !used.has(a)); if (!free) return name;
  return free + name.slice(av.length);
}
// Réglages liés à la distribution du début : impossibles à changer sans redistribuer
const LATER = { bots: 'le nombre de robots', decks: 'le nombre de paquets', roles: 'les rôles', tueurs: 'le nombre de Tueurs', imp: 'le nombre d’Imposteurs', fant: 'Mister White', themes: 'les thèmes' };
async function adminCmd(room, me, ws, m) {
  const A = adminApi(); if (!A) return;
  const c = await A.verify(m, room.code);
  if (!c) return send(ws, { t: 'adminres', ok: 0, msg: 'Ordre admin refusé (code ou signature invalide).' });
  const ok = msg => send(ws, { t: 'adminres', ok: 1, msg });
  while (room.moved) room = room.moved;
  const st = room.st, who = clean(c.who, 12);
  if (c.cmd === 'kick') {
    const name = clean(c.name, 22), pl = room.players.find(p => p.name === name && p !== me);
    const seat = pl ? room.seatOf(pl.pid) : room.seats.findIndex(s => s.name === name && !s.gone && s.pid !== me.pid);
    if (!pl && !(seat >= 0 && running(room))) return send(ws, { t: 'adminres', ok: 0, msg: 'Joueur introuvable.' });
    if (!pl) { // un robot, ou un joueur déjà parti
      const s = room.seats[seat]; if (s.pid) { room.banned = room.banned || new Set(); room.banned.add(s.pid); }
      awake(room, () => dropFromGame(room, seat));
      notice(room, `${name} a été retiré de la partie par ${who} (admin).`);
      if (room.st) room.after();
      return ok(`${name} est retiré de la partie.`);
    }
    // La partie tourne sur l'appareil de celui qui a créé le salon : sans lui, elle s'arrêterait pour tout le monde
    if (pl.ws && pl.ws.host) return send(ws, { t: 'adminres', ok: 0, msg: `La partie tourne sur l’appareil de ${name} : l’exclure couperait la partie de tout le monde. Tu peux arrêter la partie à la place.` });
    room.banned = room.banned || new Set(); room.banned.add(pl.pid); room.banned.add('n:' + pl.name.toLowerCase());
    send(pl.ws, { t: 'kicked', msg: 'Un admin t’a exclu de ce salon.' });
    pl.kicked = true;
    awake(room, () => { room.leave(pl, true); room.players = room.players.filter(p => p !== pl); dropFromGame(room, seat); });
    notice(room, `${pl.name} a été exclu par ${who} (admin).`);
    room.lobby(); checkHold(room);
    if (room.st) room.after();
    return ok(`${pl.name} est exclu.`);
  }
  if (c.cmd === 'pause') {
    endHold(room);
    if (!pauseRoom(room, who, me.pid)) return send(ws, { t: 'adminres', ok: 0, msg: room.paused ? 'La partie est déjà en pause.' : 'Aucune partie en cours.' });
    tellPause(room); return ok('Partie en pause.');
  }
  if (c.cmd === 'resume') { if (!room.paused || room.hold) return ok('La partie n’est pas en pause.'); unpause(room, `▶️ ${who} (admin) relance la partie.`); return ok('La partie reprend.'); }
  if (c.cmd === 'stop') { if (!st) return ok('Aucune partie en cours.'); stopGame(room); notice(room, `${who} (admin) a arrêté la partie.`); return ok('Partie arrêtée.'); }
  if (c.cmd === 'restart') {
    if (st) stopGame(room);
    if (!launch(room)) return send(ws, { t: 'adminres', ok: 0, msg: 'Pas assez de joueurs pour relancer.' });
    room.lobby(); notice(room, `${who} (admin) relance la partie.`); return ok('Partie relancée.');
  }
  // Réglages modifiés en pleine partie : temps, rôles, modes, thèmes… (appliqués tout de suite quand c'est possible)
  if (c.cmd === 'cfg' && c.cfg && typeof c.cfg === 'object') {
    const old = JSON.parse(JSON.stringify(room.cfg)), before = JSON.stringify(room.cfg), merged = Object.assign({}, room.cfg, c.cfg);
    if (typeof room.fullCfg === 'function') { room.cfg = room.fullCfg(merged); room.lobby(); }
    else { if (room.variant) merged.va = room.variant; room.setCfg(merged); }
    if (JSON.stringify(room.cfg) === before) return send(ws, { t: 'adminres', ok: 0, msg: 'Rien n’a changé (valeur refusée ou identique).' });
    let botsDone = false; room.redealt = false;
    if (running(room)) awake(room, () => {
      // Le chrono en cours s'allonge ou se raccourcit tout de suite
      const st = room.st, k = room.clockKey ? room.clockKey() : null, a = k ? +old[k] || 0 : 0, b = k ? +room.cfg[k] || 0 : 0;
      if (a !== b) st.deadline = !b ? 0 : !a || !st.deadline ? now() + b * 1000 : Math.max(now() + 1500, st.deadline + (b - a) * 1000);
      if (room.applyCfg) room.applyCfg(old);
      botsDone = JSON.stringify(old.bots) === JSON.stringify(room.cfg.bots) || syncBots(room);
    });
    // Un jeu peut avoir redistribué lui-même (room.redealt) quand rien n'était encore joué
    const later = running(room) && !room.redealt ? Object.keys(LATER).filter(k => !(k === 'bots' && botsDone) && !(k === 'decks' && room.cfg.decks === 2)).filter(k => JSON.stringify(old[k]) !== JSON.stringify(room.cfg[k])).map(k => LATER[k]) : [];
    notice(room, `⚙️ ${who} (admin) a modifié les réglages de la partie.`);
    if (room.st && room.after) room.after();
    return ok(later.length ? `Réglages appliqués. À partir de la prochaine manche ou partie seulement : ${later.join(', ')}.` : 'Réglages appliqués tout de suite.');
  }
  if (c.cmd === 'announce') { const t = clean(c.text, 140); if (t) notice(room, `📢 ${who} (admin) : ${t}`); return ok('Annonce envoyée.'); }
  if (c.cmd === 'give' && st && room.game === 'emporio' && st.ps) {
    const i = room.seats.findIndex(x => x.name === clean(c.name, 22)), amt = Math.round(+c.amt);
    if (i < 0 || !st.ps[i] || st.ps[i].out || !(Math.abs(amt) >= 1 && Math.abs(amt) <= 5000)) return send(ws, { t: 'adminres', ok: 0, msg: 'Joueur ou montant invalide.' });
    if (amt > 0) room.give(i, amt, 'admin'); else room.pay(i, -amt, 'bank');
    room.say(`${who} (admin) ${amt > 0 ? 'offre' : 'retire'} ${Math.abs(amt)} écus ${amt > 0 ? 'à' : 'à'} ${room.name(i)}.`);
    room.after(); return ok('C’est fait.');
  }
  if (c.cmd === 'peek' && st) {
    let list = [];
    if (room.game === 'moon') list = st.players.map(p => ({ n: p.name, r: (Moon.ROLES[p.role] || {}).n || p.role, a: p.alive ? 1 : 0 }));
    else if (room.game === 'intrus') list = room.seats.map((x, i) => ({ n: x.name, r: { civil: 'Civil', imp: 'Imposteur', fant: 'Mister White' }[st.roles[i]] + (st.roles[i] === 'fant' ? '' : ` (${st.roles[i] === 'imp' ? st.words.imp : st.words.civil})`), a: st.alive[i] ? 1 : 0 }));
    else return send(ws, { t: 'adminres', ok: 0, msg: 'Rien de secret à voir dans ce jeu.' });
    return send(ws, { t: 'adminpeek', list });
  }
  send(ws, { t: 'adminres', ok: 0, msg: 'Ordre inconnu ou impossible maintenant.' });
}
// Départ volontaire ; si c'est l'admin qui avait mis en pause, la partie reprend
function leaveFor(room, pl) {
  room.leave(pl, true); checkHold(room);
  if (room.paused && room.paused.pid === pl.pid) unpause(room, '▶️ L’admin est parti : la partie reprend.');
}
// conn : { readyState, send(texte), close() }
function connect(ws, opts = {}) {
  let room = null, me = null;
  let bucket = 30, refill = now();
  const message = raw => {
    // Limite : environ 15 messages par seconde et par joueur
    bucket = Math.min(30, bucket + (now() - refill) * 0.015); refill = now();
    if (bucket < 1) return;
    bucket--;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    while (room && room.moved) room = room.moved;
    if (!m || typeof m !== 'object') return;
    if (me && me.kicked) { room = null; me = null; }
    if (m.t === 'create' || m.t === 'join') {
      if (room && me) { const r = room, n = me.name; leaveFor(r, me); notice(r, `${n} a quitté la partie.`); }
      let name = clean(m.name, 22) || 'Joueur';
      if (m.t === 'create') {
        if (rooms.size >= 500) return send(ws, { t: 'error', msg: 'Trop de parties en cours, réessaie plus tard.' });
        { const c = opts.code && !rooms.has(opts.code) ? opts.code : newCode(); room = m.game === 'moon' ? new Moon.MoonRoom(c) : Party && Party.games[m.game] ? new Party.games[m.game](c) : new Room(c, m.va); }
        rooms.set(room.code, room);
      } else {
        room = rooms.get(clean(m.code, 8).toUpperCase());
        if (!room) { room = null; return send(ws, { t: 'nogame', msg: 'Aucune partie avec ce code.' }); }
      }
      if (room.banned && (room.banned.has(m.pid) || room.banned.has('n:' + name.toLowerCase()))) { room = null; return send(ws, { t: 'error', msg: 'Tu as été exclu de ce salon par un admin.' }); }
      // Deux joueurs ne peuvent pas avoir le même emoji d'avatar : on en donne un libre au second
      { const fixed = uniqueAvatar(room, name, m.pid); if (fixed !== name) { name = fixed; send(ws, { t: 'avatar', av: fixed.split(' ')[0] }); } }
      name = uniqueName(room, name, m.pid);
      // Retour d'un joueur (rechargement de la page, téléphone en veille)
      me = m.pid && room.players.find(p => p.pid === m.pid);
      if (me) { if (me.ws && me.ws !== ws) { try { me.ws.close(); } catch (e) {} } me.ws = ws; me.online = true; me.goneAt = 0; me.name = name; if (me.lostSaid) { me.lostSaid = false; notice(room, `${name} est de retour.`, me); } }
      else {
        if (room.players.filter(p => p.online).length >= 12) { room = null; return send(ws, { t: 'error', msg: 'Ce salon est plein.' }); }
        me = { pid: rid(16), name, ws, online: true, owner: !room.players.some(p => p.owner && p.online) };
        if (room.players.some(p => p.online)) notice(room, `${name} a rejoint la partie.`);
        room.players.push(me);
      }
      const back = room.seatOf(me.pid);
      if (back >= 0 && room.seats[back].k === 'bot' && room.st && room.st.phase !== 'over') { room.seats[back].k = 'remote'; room.st.players[back].human = true; room.st.log.push(`${me.name} est de retour.`); }
      send(ws, { t: 'joined', code: room.code, pid: me.pid });
      room.lobby();
      if (room.st) send(ws, { t: 'view', v: room.view(room.seatOf(me.pid)) });
      if (room.hold) { send(ws, { t: 'launch', game: room.game || '8a' }); tellHold(room); } else if (room.paused) send(ws, pauseMsg(room));
      if (back >= 0) room.after();
      return;
    }
    if (!room || !me) return;
    if (m.t === 'config' && me.owner && (!room.st || room.st.phase === 'over')) return room.setCfg(m.cfg || {});
    if (m.t === 'start' && me.owner && (!room.st || room.st.phase === 'over')) { if (!launch(room)) send(ws, { t: 'error', msg: room.minMsg ? room.minMsg : room.game === 'moon' ? 'Il faut au moins 5 joueurs (ajoute des robots).' : 'Il faut au moins 2 joueurs (ajoute des robots).' }); room.lobby(); return; }
    if (m.t === 'switch' && me.owner && (!room.st || room.st.phase === 'over')) {
      const g = clean(m.game, 12), nr = switchGame(room, g, m.va === 'classic' ? 'classic' : 'extreme');
      if (nr) { room = nr; notice(nr, `${me.name} change de jeu : tout le groupe reste ensemble.`); }
      return;
    }
    if (m.t === 'look') { const l = cleanLook(m.look); if (l && String(l) !== String(me.look)) { me.look = l; if (room.lookChanged) room.lookChanged(me); } return; }
    if (m.t === 'ready') { if (room.hold) { room.hold.ok.add(me.pid); checkHold(room); } return; }
    // En pause, rien ne bouge : seuls passent la resynchronisation du dessin et l'enregistrement du Petit Bac
    if (m.t === 'act' && room.paused && !(m.a && ['sync', 'save'].includes(m.a.a))) return;
    if (m.t === 'act') return room.act(room.seatOf(me.pid), m.a);
    if (m.t === 'admin') { adminCmd(room, me, ws, m).catch(() => {}); return; }
    if (m.t === 'chat') return room.chat(me, m.text, m.ch, typeof m.to === 'string' ? clean(m.to, 40) : '');
    if (m.t === 'leave') { const r = room, n = me.name; leaveFor(r, me); notice(r, `${n} a quitté la partie.`); room = null; me = null; return; }
    if (m.t === 'away') return close(true);
  };
  // Connexion perdue : on prévient les autres si le joueur ne revient pas vite
  const close = closed => {
    while (room && room.moved) room = room.moved;
    if (!(room && me && me.ws === ws) || me.kicked) return;
    const r = room, pl = me;
    r.leave(pl, false); checkHold(r);
    // L'admin qui a mis en pause a disparu : la partie ne reste pas bloquée
    if (r.paused && r.paused.pid === pl.pid) setTimeout(() => { if (r.paused && r.paused.pid === pl.pid && !pl.online) unpause(r, '▶️ L’admin est parti : la partie reprend.'); }, 20000);
    setTimeout(() => {
      if (pl.online || r.players.some(p => p.online && (p === pl || p.name === pl.name))) return;
      if (!r.players.some(p => p.online)) return;
      pl.lostSaid = true;
      notice(r, closed === true ? `${pl.name} a quitté la partie.` : `${pl.name} a perdu la connexion.`);
    }, 8000);
  };
  return { message, close };
}

const api = { Room, connect, rooms };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MajinHub = api;
})(...(typeof module !== 'undefined' && module.exports ? [require('./engine.js'), require('./moon.js'), require('./games.js')] : [E, window.MajinMoon, window.MajinParty]));
