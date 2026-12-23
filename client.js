{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RED = c => c.s === 'H' || c.s === 'D' || (c.r === 'JK' && c.j === 'R');
const FACE = { A: 'A', J: 'V', Q: 'D', K: 'R', JK: '★' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = id => E.cardOf(id);
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤﻿]/g, '').slice(0, n);

let settings = { name: '', players: 4, decks: 1, help: true, strict: true, chrono: 30, bots: 0, level: 'mid', variant: 'extreme', sets: 1 };
let setNo = 1, localNext = 0, localNextAt = 0;
const VNAME = { classic: '8 Américain · Classique', extreme: '8 Américain · Extrême', moon: 'Moon' };
const VDESC = { moon: 'Un village dans la forêt, des Tueurs cachés parmi vous. La nuit, ils frappent ; le jour, tout le monde débat et vote. Le site mène la partie. De 5 à 18 joueurs, robots compris.', classic: '32 cartes, du 7 à l’As. Mêmes règles que l’Extrême, sans Joker, 5, 4 ni 3 ♥.', extreme: '54 cartes avec les jokers : As +2, Joker +4, Dame ♣ +3, 5 qui donne, 3 ♥ qui fait tourner les jeux…' };
const LV = { easy: { forget: 0.4, catchBot: 0.3, catchMe: 0.5 }, mid: { forget: 0.2, catchBot: 0.5, catchMe: 1 }, pro: { forget: 0.03, catchBot: 0.9, catchMe: 1 } };
let pendingJoin = null;
const lv = () => LV[settings.level] || LV.mid;
try { Object.assign(settings, JSON.parse(localStorage.getItem('8ae-settings') || '{}')); } catch (e) {}
// Mode test (admin) : ce joueur tourne dans une petite fenêtre de la page de l'admin, sans rien enregistrer
const TB = (() => { try { return clean(new URLSearchParams(location.search).get('tb') || '', 16); } catch (e) { return ''; } })();
if (TB) Object.assign(settings, { name: TB, sound: false, emMusic: false, av: ['🤖', '👽', '🐸', '🦊', '🐼', '🐙'][(TB.match(/\d/) || [0])[0] % 6] });
const saveSettings = () => { if (TB) return; try { localStorage.setItem('8ae-settings', JSON.stringify(settings)); } catch (e) {} };

let mode = null;      // 'solo' | 'host' | 'client'
let st = null;        // état complet (solo et hôte)
let seats = [];       // hôte : une entrée par joueur {k:'local'|'remote'|'bot', name, peer}
let V = null;         // ce qui est affiché (vue partagée)
let me = 0;           // ma place à la table (-1 : spectateur)
let sel = [], giveSel = [], giveTo = null, sortMode = 'suit';
let botTimer = null, winTimer = null, turnKey = '', bubs = [];
let code = '';
let lastK = {}, myActs = [], kc = now();
let chatOut = [], chatLog = [], chatSeen = new Set(), chatOpen = false, unread = 0, ci = 0, privUnread = {};
let hostWait = null, lastFull = '', unsubPeers = null;

// ---------- Cartes ----------
const cardHTML = (c, cls = '', attrs = '') => {
  if (c.r === 'JK') return `<button class="card joker ${RED(c) ? 'red' : ''} ${cls}" ${attrs} aria-label="Joker"><span class="ci">J<br>O<br>K</span><span class="cm">★</span><span class="cb">+4</span></button>`;
  const f = FACE[c.r] || c.r, s = E.SYM[c.s];
  return `<button class="card ${RED(c) ? 'red' : ''} ${cls}" ${attrs} aria-label="${esc(E.label(c))}"><span class="ci">${f}<br>${s}</span><span class="cm">${s}</span><span class="cb">${f}${s}</span></button>`;
};
const back = (cls = '') => `<span class="card back ${cls}"></span>`;
function sorted(ids) {
  const ro = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', 'JK'], so = ['H', 'S', 'D', 'C', null];
  return ids.map(C).sort((a, b) => sortMode === 'suit'
    ? so.indexOf(a.s) - so.indexOf(b.s) || ro.indexOf(a.r) - ro.indexOf(b.r)
    : ro.indexOf(a.r) - ro.indexOf(b.r) || so.indexOf(a.s) - so.indexOf(b.s));
}

// =====================================================================
// Table (solo et hôte) : l'état complet vit ici, les autres reçoivent une vue
// =====================================================================
const isBot = i => seats[i] && seats[i].k === 'bot';
const actor = () => st.phase === 'play' ? st.turn : st.cont ? st.cont.p : st.turn;
const say = (p, t) => bubs.push({ p, t, until: now() + 1900 });
const pen = (p, x) => E.penalty(st, p, x.t === '4' ? 2 : 1, x.t === '4' ? 'a oublié de dire « 4 »' : 'a oublié de dire « carte »');

let tot8 = {};
// Contre l'ordinateur : pause de l'admin, ou règles ouvertes au lancement. Les chronos repartent là où ils en étaient.
let soloPausedAt = 0;
function soloPause() { if (mode !== 'solo' || soloPausedAt || !st || st.phase === 'over') return false; soloPausedAt = now(); clearTimeout(botTimer); clearTimeout(winTimer); return true; }
function soloResume() {
  if (!soloPausedAt) return;
  const d = now() - soloPausedAt; soloPausedAt = 0;
  if (!st) return;
  if (st.deadline) st.deadline += d;
  if (st.win) { st.win.start += d; winTimer = setTimeout(() => { closeWin(false); hostAfter(); }, Math.max(0, st.win.start + st.win.dur - now())); }
  hostAfter();
}
function hostNew(keep) {
  soloPausedAt = 0; showPause(false);
  if (!keep) { setNo = 1; tot8 = {}; }
  clearTimeout(localNext); localNext = 0; localNextAt = 0;
  st = E.newGame({ seats: seats.map(s => ({ name: s.name, human: s.k !== 'bot', lvl: settings.level })), decks: settings.decks, strict: settings.strict, variant: settings.variant });
  st.win = null; st.deadline = 0; turnKey = ''; bubs = [];
  sel = []; giveSel = []; giveTo = null;
  hostAfter();
}

function act(p, a) {
  if (soloPausedAt || !st || st.phase === 'over' || !a) return;
  const w = st.win;
  if (a.a === 'say') {
    if (w && w.p === p) {
      const x = w.items.find(x => x.t === a.t && !x.said);
      if (x) { x.said = true; say(p, x.t === '4' ? '4 !' : 'Carte !'); }
      if (w.items.every(x => x.said)) closeWin(true);
    }
    return hostAfter();
  }
  if (a.a === 'contre') {
    if (w && w.p !== p && now() - w.start >= w.grace) {
      const items = w.items.filter(x => !x.said);
      if (items.length) { say(p, items.some(x => x.t === 'carte') ? 'Contre-carte !' : 'Contre-4 !'); items.forEach(x => pen(w.p, x)); }
      st.win = null; clearTimeout(winTimer);
    }
    return hostAfter();
  }
  if (w) return; // le jeu attend la fin d'une annonce
  if (a.a === 'play' && st.phase === 'play' && st.turn === p) {
    const ids = Array.isArray(a.ids) ? a.ids.slice(0, 8).map(Number) : [];
    const err = E.play(st, p, ids);
    if (err) {
      if (st.strict) { E.penalty(st, p, 2, 'fait une erreur (' + err.replace(/\.$/, '') + ')'); say(p, 'Pénalité +2'); }
      else if (p === me) flash(err);
    }
  } else if (a.a === 'pass' && st.phase === 'play' && st.turn === p) E.pass(st, p);
  else if (a.a === 'suit' && st.phase === 'suit' && st.cont.p === p && E.SUITS.includes(a.s)) E.chooseSuit(st, a.s);
  else if (a.a === 'give' && st.phase === 'give' && st.give.from === p && st.players[+a.to]) {
    const err = E.give(st, +a.to, Array.isArray(a.ids) ? a.ids.slice(0, 8).map(Number) : []);
    if (err) { if (p === me) flash(err); return; }
  } else return;
  hostAfter();
}

function openWin(items) {
  const p = items[0].p;
  if (isBot(p)) {
    const forgot = items.filter(() => Math.random() < lv().forget);
    items.filter(x => !forgot.includes(x)).forEach(x => say(p, x.t === '4' ? '4 !' : 'Carte !'));
    if (!forgot.length) return;
    st.win = { p, items: forgot.map(x => ({ t: x.t, said: false })), start: now(), grace: 400, dur: 2800 };
  } else st.win = { p, items: items.map(x => ({ t: x.t, said: false })), start: now(), grace: 1300, dur: 3500 };
  if (st.deadline) st.deadline += st.win.dur;
  clearTimeout(winTimer);
  winTimer = setTimeout(() => { closeWin(false); hostAfter(); }, st.win.dur);
}

function closeWin(ok) {
  const w = st.win; if (!w) return;
  st.win = null; clearTimeout(winTimer);
  if (ok) return;
  const unsaid = w.items.filter(x => !x.said);
  const bots = E.active(st).filter(i => i !== w.p && isBot(i));
  if (unsaid.length && bots.length && Math.random() < (isBot(w.p) ? lv().catchBot : lv().catchMe)) {
    const b = bots[Math.floor(Math.random() * bots.length)];
    say(b, unsaid.some(x => x.t === 'carte') ? 'Contre-carte !' : 'Contre-4 !');
    unsaid.forEach(x => pen(w.p, x));
  }
}

function hostAfter() {
  if (st.calls.length) { const c = st.calls; st.calls = []; if (!st.win) openWin(c); }
  const a = actor();
  const key = st.phase === 'over' ? 'over' : `${st.seq}|${a}|${st.phase}`;
  if (key !== turnKey) {
    turnKey = key;
    st.deadline = settings.chrono && st.phase !== 'over' && !isBot(a) && !st.players[a].out
      ? now() + settings.chrono * 1000 + (st.win ? st.win.dur : 0) : 0;
  }
  if (st.phase === 'over' && !st.scored) { st.scored = 1; const n = st.players.length; st.finished.forEach((i, k) => { const nm = st.players[i].name; tot8[nm] = (tot8[nm] || 0) + Math.max(0, n - 1 - k); }); }
  // Manches : la suivante démarre toute seule
  if (st.phase === 'over' && mode === 'solo' && !localNext && setNo < (settings.sets || 1)) {
    localNextAt = now() + 10000;
    localNext = setTimeout(() => { localNext = 0; if (mode === 'solo' && st && st.phase === 'over') { setNo++; $('#overdlg').hidden = true; hostNew(true); } }, 10000);
  }
  V = makeView(); V.at = now(); fxView(V);
  render(); publish(); schedule();
}

function makeView() {
  const t = now();
  return {
    pl: st.players.map((p, i) => ({ n: p.name, h: p.hand.map(c => c.id), o: p.out ? 1 : 0, pl: p.place, b: isBot(i) ? 1 : 0, lk: isBot(i) ? undefined : A8P.mine() || undefined, pe: seats[i].peer || null, sc: tot8[p.name] || 0 })),
    top: st.discard.slice(-3).map(c => c.id), dk: st.deck.length, s: st.suit, dir: st.dir, t: st.turn,
    pd: st.pending, ph: st.phase, cp: st.cont ? st.cont.p : null, gv: st.give, fin: st.finished,
    log: st.log.slice(-8), rp: st.replayTurn ? 1 : 0, va: st.variant,
    set: { n: setNo, of: settings.sets || 1, next: localNextAt ? Math.max(0, localNextAt - t) : 0 },
    w: st.win ? { p: st.win.p, it: st.win.items, g: Math.max(0, st.win.start + st.win.grace - t), r: Math.max(0, st.win.start + st.win.dur - t) } : null,
    tl: st.deadline ? Math.max(0, st.deadline - t) : null, ch: settings.chrono,
    bub: bubs.filter(b => b.until > t).map(b => ({ p: b.p, t: b.t, r: b.until - t })),
  };
}

function schedule() {
  clearTimeout(botTimer);
  if (soloPausedAt || !st || st.phase === 'over' || st.win) return;
  const a = actor();
  if (!isBot(a)) return;
  const fast = !seats.some((s, i) => s.k !== 'bot' && !st.players[i].out);
  botTimer = setTimeout(() => {
    if (!st || st.win || st.phase === 'over' || actor() !== a) return;
    E.botStep(st); hostAfter();
  }, reduce ? 300 : fast ? 450 : 1000);
}

function timeout() {
  const p = actor();
  st.log.push(`${st.players[p].name} a mis trop de temps.`);
  if (st.phase === 'play') E.pass(st, p); else E.botStep(st);
  if (p === me) { sel = []; giveSel = []; giveTo = null; }
  hostAfter();
}

// =====================================================================
// En ligne : connexion au serveur Majin Game (WebSocket)
// =====================================================================
const roomApi = true;
let ws = null, pid = null, isOwner = false, leaving = false, lastLobby = null, retry = 0, joinMsg = null;
function publish() {}

// Deux façons de jouer en ligne : via le serveur (ws) ou en direct entre navigateurs (p2p, GitHub Pages)
const TRANSPORT = window.MAJIN_TRANSPORT || 'ws';
const PEER_PREFIX = 'majin-game-v1-';
let peer = null, hostConn = null, localHub = null, lostTries = 0, localOnly = false, curGame = '8a';
const isP = g => typeof PARTY_UI !== 'undefined' && !!PARTY_UI[g];
const ownView = () => V && (V.game === 'moon' || isP(V.game));
const peerOpts = () => window.MAJIN_PEER || { debug: 0 };
const makeCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function dropPeer() { try { if (peer) peer.destroy(); } catch (e) {} peer = null; hostConn = null; localHub = null; }

// L'hôte fait tourner la partie dans son navigateur ; les autres s'y connectent
function startHost(hello, tries = 0) {
  dropPeer();
  if (!window.Peer || !window.MajinHub) return homeMsg('Le jeu en ligne n’a pas pu se charger. Vérifie ta connexion.');
  const c = makeCode();
  const p = peer = new Peer(PEER_PREFIX + c.toLowerCase(), peerOpts());
  p.on('open', () => {
    const local = { host: true, readyState: 1, send: t => { let m; try { m = JSON.parse(t); } catch (e) { return; } onNet(m); }, close() {} };
    localHub = MajinHub.connect(local, { code: c });
    localHub.message(JSON.stringify(hello));
    p.on('connection', conn => {
      const w = { readyState: 0, send: t => { try { conn.send(t); } catch (e) {} }, close: () => { try { conn.close(); } catch (e) {} } };
      const h = MajinHub.connect(w);
      conn.on('open', () => { w.readyState = 1; });
      conn.on('data', d => h.message(typeof d === 'string' ? d : JSON.stringify(d)));
      conn.on('close', () => { w.readyState = 3; h.close(); });
      conn.on('error', () => {});
    });
  });
  p.on('disconnected', () => { if (peer === p && !leaving) { try { p.reconnect(); } catch (e) {} } });
  p.on('error', e => {
    if (peer !== p) return;
    if (e.type === 'unavailable-id' && tries < 5) return startHost(hello, tries + 1);
    if (e.type === 'peer-unavailable') return;
    if (!mode) homeMsg('Connexion impossible (' + e.type + '). Réessaie dans un instant.');
  });
}

// Partie hors ligne contre des robots : le salon tourne dans ce navigateur, sans réseau
function startLocal(hello) {
  dropPeer();
  if (!window.MajinHub) return homeMsg('Le jeu n’a pas pu se charger.');
  localOnly = true;
  const local = { host: true, readyState: 1, send: t => { let m; try { m = JSON.parse(t); } catch (e) { return; } onNet(m); }, close() {} };
  localHub = MajinHub.connect(local, { code: makeCode() });
  localHub.message(JSON.stringify(hello));
}

function joinHost(hello) {
  dropPeer();
  if (!window.Peer) return homeMsg('Le jeu en ligne n’a pas pu se charger. Vérifie ta connexion.');
  const p = peer = new Peer(peerOpts());
  let opened = false;
  setTimeout(() => { if (peer === p && !p.open && mode !== 'net') { dropPeer(); homeMsg('Le service de connexion ne répond pas. Réessaie dans un instant.'); } }, 12000);
  p.on('open', () => {
    const conn = hostConn = p.connect(PEER_PREFIX + String(hello.code).toLowerCase(), { reliable: true });
    setTimeout(() => {
      if (opened || peer !== p) return;
      if (mode === 'net') return lost();
      dropPeer(); homeMsg('La partie existe, mais la connexion directe avec l’hôte n’a pas pu s’établir (réseau trop strict, souvent en 4G). Essayez tous les deux sur le même Wi-Fi.');
    }, 15000);
    conn.on('open', () => { opened = true; lostTries = 0; conn.send(JSON.stringify(joinMsg)); });
    conn.on('data', d => { let m; try { m = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return; } onNet(m); });
    conn.on('close', () => { if (peer === p) lost(); });
    conn.on('error', () => {});
  });
  p.on('error', e => {
    if (peer !== p) return;
    if (e.type === 'peer-unavailable') {
      if (mode !== 'net') { dropPeer(); return homeMsg('Aucune partie avec ce code. Vérifie le code, et que la personne qui l’a créée a toujours la page ouverte.'); }
      return lost();
    }
    if (!mode) homeMsg('Connexion impossible (' + e.type + '). Réessaie dans un instant.');
    else lost();
  });
}

function lost() {
  if (leaving || mode !== 'net') return;
  dropPeer();
  if (++lostTries > 6) { flash('La partie est terminée : l’hôte a quitté.'); if (!$('#lobby').hidden) $('#lobmsg').textContent = 'La partie est terminée : l’hôte a quitté.'; return; }
  flash('Connexion perdue… reconnexion.');
  if (!$('#lobby').hidden) $('#lobmsg').textContent = 'Connexion perdue… reconnexion.';
  setTimeout(() => { if (!leaving && mode === 'net') { joinMsg = { t: 'join', code, pid, name: netName() }; joinHost(joinMsg); } }, 1500 * lostTries);
}


// ---------- Relais internet (MQTT public, sans compte) : marche en Wi-Fi comme en 4G ----------
// L'hôte fait tourner la partie dans son navigateur ; les messages passent par le relais.
const RELAY_URL = () => window.MAJIN_RELAY || 'wss://broker.hivemq.com:8884/mqtt';
const RELAY_BASE = c => 'majin-game/v2/' + String(c).toUpperCase();
let mq = null, myCid = null, relayConns = null, relayJoinTimer = null, relayPing = null, relayJoined = false;
const randId = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
function dropRelay() {
  clearInterval(relayJoinTimer); clearInterval(relayPing); relayJoinTimer = relayPing = null;
  if (relayConns) { for (const c of relayConns.values()) { try { c.hub.close(); } catch (e) {} } }
  relayConns = null;
  try { if (mq) mq.end(true); } catch (e) {}
  mq = null;
}
function relayClient(onReady) {
  if (!window.mqtt) { homeMsg('Le jeu en ligne n’a pas pu se charger. Vérifie ta connexion.'); return null; }
  const c = window.mqtt.connect(RELAY_URL(), { clientId: 'majin-' + randId(), keepalive: 30, reconnectPeriod: 2000, connectTimeout: 10000, clean: true });
  let first = true;
  const slow = setTimeout(() => { if (first && mq === c && !mode) homeMsg('Le relais ne répond pas encore… patiente ou réessaie.'); }, 9000);
  c.on('connect', () => { if (mq !== c) return; const f = first; first = false; clearTimeout(slow); onReady(f); });
  c.on('error', () => {});
  return c;
}
function relayHost(hello) {
  dropRelay(); dropPeer();
  if (!window.MajinHub) return homeMsg('Le jeu en ligne n’a pas pu se charger.');
  const code = makeCode(), base = RELAY_BASE(code);
  relayConns = new Map();
  const c = mq = relayClient(f => {
    c.subscribe(base + '/up', { qos: 0 });
    if (!f) return;
    const local = { host: true, readyState: 1, send: t => { let m; try { m = JSON.parse(t); } catch (e) { return; } onNet(m); }, close() {} };
    localHub = MajinHub.connect(local, { code });
    localHub.message(JSON.stringify(hello));
  });
  if (!c) return;
  c.on('message', (topic, buf) => {
    if (mq !== c || topic !== base + '/up') return;
    let e; try { e = JSON.parse(buf.toString()); } catch (x) { return; }
    if (!e || typeof e.f !== 'string' || e.f.length > 20) return;
    let k = relayConns.get(e.f);
    if (e.bye) { if (k) { k.hub.close(); relayConns.delete(e.f); } return; }
    if (!k) {
      if (relayConns.size > 30) return;
      const w = { readyState: 1, send: t => { if (t.indexOf('"t":"joined"') >= 0) k.joined = t; try { c.publish(base + '/d/' + e.f, t, { qos: 0 }); } catch (x) {} }, close() { w.readyState = 3; } };
      k = { hub: MajinHub.connect(w), seen: Date.now(), joined: null };
      relayConns.set(e.f, k);
    }
    k.seen = Date.now();
    if (typeof e.m !== 'string' || e.m.length > 4000) return;
    let t = '', hasPid = false; try { const j = JSON.parse(e.m); t = j.t; hasPid = !!j.pid; } catch (x) { return; }
    // Demande répétée : on renvoie la même réponse au lieu de créer un nouveau joueur
    if (t === 'join' || t === 'create') { if (k.joined && !hasPid) { try { c.publish(base + '/d/' + e.f, k.joined); } catch (x) {} return; } }
    else if (!k.joined) { try { c.publish(base + '/d/' + e.f, JSON.stringify({ t: 'rejoin' })); } catch (x) {} return; }
    k.hub.message(e.m);
  });
  // Un joueur silencieux depuis 45 s est considéré comme parti (il peut revenir)
  relayPing = setInterval(() => {
    if (!relayConns) return;
    for (const [id, k] of relayConns) if (Date.now() - k.seen > 45000) { k.hub.close(); relayConns.delete(id); }
  }, 5000);
}
function relayJoin(hello) {
  dropRelay(); dropPeer();
  const base = RELAY_BASE(hello.code);
  myCid = randId(); relayJoined = false;
  let tries = 0;
  const up = m => { try { mq.publish(base + '/up', JSON.stringify({ f: myCid, m: JSON.stringify(m) }), { qos: 0 }); } catch (e) {} };
  const startAsk = () => {
      // On renvoie la demande jusqu'à la réponse de l'hôte
      clearInterval(relayJoinTimer); tries = 0;
      const ask = () => {
        if (relayJoined && mode === 'net') return clearInterval(relayJoinTimer);
        if (++tries > 12) {
          clearInterval(relayJoinTimer);
          if (mode === 'net') return flash('La partie ne répond plus : l’hôte a peut-être fermé la page.');
          dropRelay();
          return homeMsg('Aucune réponse pour ce code. Vérifie le code, et que la personne qui a créé la partie garde la page ouverte à l’écran.');
        }
        if (!mode) homeMsg(tries > 2 ? 'Recherche de la partie… (l’hôte doit garder la page ouverte)' : 'Connexion…');
        up(joinMsg);
      };
      ask(); relayJoinTimer = setInterval(ask, 2500);
  };
  const c = mq = relayClient(() => { c.subscribe(base + '/d/' + myCid, { qos: 0 }, () => { if (!relayJoined) startAsk(); }); });
  if (!c) return;
  c.on('message', (topic, buf) => {
    if (mq !== c) return;
    let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
    if (m.t === 'joined') { relayJoined = true; clearInterval(relayJoinTimer); }
    if (m.t === 'nogame') { clearInterval(relayJoinTimer); dropRelay(); }
    if (m.t === 'rejoin') { if (!pid) return; relayJoined = false; joinMsg = { t: 'join', code, pid, name: netName() }; return startAsk(); }
    onNet(m);
  });
  clearInterval(relayPing);
  relayPing = setInterval(() => { if (mq === c && relayJoined) up({ t: 'ping' }); }, 15000);
  relayRejoin = () => { if (relayJoined && pid) { relayJoined = false; joinMsg = { t: 'join', code, pid, name: netName() }; startAsk(); } };
  relaySend = m => { if (m.t === 'leave') { up(m); try { mq.publish(base + '/up', JSON.stringify({ f: myCid, bye: 1 })); } catch (e) {} return; } up(m); };
}
let relaySend = null, relayRejoin = null;
// Retour sur la page (téléphone sorti de veille) : on se réannonce à l'hôte
document.addEventListener('visibilitychange', () => { if (!document.hidden && TRANSPORT === 'relay' && mode === 'net' && !localHub && relayRejoin) relayRejoin(); });

function connect(hello) {
  leaving = false; joinMsg = hello;
  if (TRANSPORT === 'relay') return hello.t === 'create' ? relayHost(hello) : (relayJoined && mq ? relaySend(hello) : relayJoin(hello));
  if (TRANSPORT === 'p2p') return hello.t === 'create' ? startHost(hello) : joinHost(hello);
  try { if (ws) ws.close(); } catch (e) {}
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { retry = 0; ws.send(JSON.stringify(joinMsg)); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } onNet(m); };
  ws.onclose = () => {
    if (leaving || mode !== 'net') return;
    flash('Connexion perdue… reconnexion.');
    if (!$('#lobby').hidden) $('#lobmsg').textContent = 'Connexion perdue… reconnexion.';
    setTimeout(() => { if (!leaving && mode === 'net') connect({ t: 'join', code, pid, name: netName() }); }, Math.min(8000, 1000 * ++retry));
  };
}
function wsSend(m) {
  if (localOnly) { if (localHub) localHub.message(JSON.stringify(m)); return; }
  if (TRANSPORT === 'relay') { if (localHub) localHub.message(JSON.stringify(m)); else if (relaySend && mq) relaySend(m); return; }
  if (TRANSPORT === 'p2p') {
    if (localHub) localHub.message(JSON.stringify(m));
    else if (hostConn && hostConn.open) hostConn.send(JSON.stringify(m));
    return;
  }
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
}

function onNet(m) {
  if (m.t === 'joined') {
    mode = 'net'; code = m.code; pid = m.pid;
    if (!localOnly && !TB) try { sessionStorage.setItem('majin-pid-' + code, pid); sessionStorage.setItem('majin-current', code); if (localHub) sessionStorage.setItem('majin-host', code); } catch (e) {}
    $('#home').hidden = true; $('#modedlg').hidden = true; $('#chatbtn').hidden = false; homeMsg('');
    A8P.tell();
    if (!V) showLobby();
    if (localOnly) wsSend({ t: 'config', cfg: readLobbyCfg() });
    if (tbWant) { const n = tbWant; tbWant = 0; for (let i = 0; i < n; i++) setTimeout(tbAdd, 400 + i * 700); }
  } else if (m.t === 'lobby') {
    lastLobby = m; isOwner = !!m.owner;
    const moonV = ownView();
    if (!m.playing && (!V || (V.ph === 'over' && !moonV)) && $('#overdlg').hidden) showLobby();
    renderLobby();
    if (V && !moonV) renderOver();
  } else if (m.t === 'view') {
    V = { ...m.v, at: now() }; me = V.me; fxView(V);
    if (V.game === 'moon') { $('#lobby').hidden = true; $('#overdlg').hidden = true; $('#chatbtn').hidden = true; $('#chat').hidden = true; return renderMoon(); }
    if (isP(V.game)) { $('#lobby').hidden = true; $('#overdlg').hidden = true; $('#chatbtn').hidden = true; $('#chat').hidden = true; return renderParty(); }
    if (document.body.classList.contains('moon')) { leaveMoonView(); leavePartyView(); document.body.classList.remove('moon'); }
    const hand = me >= 0 ? V.pl[me].h : [];
    sel = sel.filter(id => hand.includes(id)); giveSel = giveSel.filter(id => hand.includes(id));
    $('#lobby').hidden = true;
    render();
  } else if (m.t === 'chat') {
    chatLog.push({ n: clean(m.n, 22), t: clean(m.text, 160), mine: !!m.mine, ch: m.ch || 'village', priv: m.priv ? clean(m.priv, 22) : '' });
    chatLog = chatLog.slice(-120);
    if (m.priv && !m.mine) { const k = clean(m.n, 22); privUnread[k] = (privUnread[k] || 0) + 1; }
    if (V && V.game === 'moon') return renderMoonChat();
    if (V && isP(V.game)) { pChatArrived(!!m.mine || m.n === '★'); renderPartyChat(); if (typeof emPrivUpdate === 'function') emPrivUpdate(); return; }
    if (!chatOpen && !m.mine) unread++;
    renderChat();
  } else if (m.t === 'switched') {
    // L'hôte a changé de jeu : tout le groupe passe au salon du nouveau jeu, sans nouveau code
    curGame = m.game === '8a' ? '8a' : m.game; if (m.va) settings.variant = m.va;
    V = null; st = null; lastLobby = null; sel = []; giveSel = []; admCfgOpen = false; admPeek = null;
    leavePartyView(); leaveMoonView(); document.body.classList.remove('moon');
    $('#overdlg').hidden = true; $('#swdlg').hidden = true; const em = document.getElementById('emmodal'); if (em) { em.hidden = true; em.innerHTML = ''; }
    showLobby(); toast(`Nouveau jeu : ${VNAME[m.game === '8a' ? m.va : m.game] || m.game}. Le groupe reste ensemble !`); sfx('join');
  } else if (m.t === 'avatar') {
    toast(`Ton emoji était déjà pris dans ce salon : tu joues avec ${clean(m.av, 8)} pour cette partie.`);
  } else if (m.t === 'adminres' || m.t === 'adminpeek') {
    admOnMessage(m);
  } else if (m.t === 'kicked') {
    const msg = clean(m.msg, 120); $('#admdlg').hidden = true; leaveRoom(); leavePartyView(); leaveMoonView(); V = null; openHome(); homeMsg(msg); flash(msg);
  } else if (m.t === 'stopped') {
    if (V && V.game === 'moon') leaveMoonView(); else if (V && isP(V.game)) leavePartyView();
    document.body.classList.remove('moon'); V = null; showLobby(); toast('La partie a été arrêtée par un admin.');
  } else if (m.t === 'notice') {
    toast(clean(m.text, 120)); sfx('join');
  } else if (m.t === 'launch') {
    if (TB) return wsSend({ t: 'ready' }); // les joueurs test n'ont pas de règles à lire
    openRules(m.game, true);
  } else if (m.t === 'hold') {
    rulesHold = !!m.on; rulesWait(m.n);
  } else if (m.t === 'pause') {
    showPause(!!m.on, m.by);
  } else if (m.t === 'pwrong') {
    sfx('bad'); const f = $('#dguessform'); if (f) { f.classList.remove('wrong'); void f.offsetWidth; f.classList.add('wrong'); }
  } else if (m.t === 'pdraw') {
    if (typeof dessinOnDraw === 'function') dessinOnDraw(m);
  } else if (m.t === 'nogame') {
    mode = null; leaving = true; try { if (ws) ws.close(); sessionStorage.removeItem('majin-current'); } catch (e) {}
    openHome(); homeMsg('Aucune partie avec ce code. Vérifie le code.');
  } else if (m.t === 'error') {
    if (V && isP(V.game) && !$('#partyview').hidden) { $('#psub').textContent = m.msg; return; }
    if (!$('#lobby').hidden) $('#lobmsg').textContent = m.msg; else flash(m.msg);
  }
}

function enterRoom(c, asHost, solo) {
  chatLog = []; unread = 0; V = null; st = null; lastLobby = null;
  homeMsg('Connexion…');
  let old = null; if (!TB) try { old = sessionStorage.getItem('majin-pid-' + c); } catch (e) {}
  code = c || '';
  const hello = asHost ? { t: 'create', name: netName(), va: settings.variant, game: curGame !== '8a' ? curGame : undefined } : null;
  if (asHost && solo) return startLocal(hello);
  connect(asHost ? hello : { t: 'join', code: c, name: netName(), pid: old || undefined });
}

function leaveRoom() {
  if (typeof tbClear === 'function' && tbList.length) tbClear();
  leaving = true; wsSend({ t: 'leave' });
  if (!TB) try { sessionStorage.removeItem('majin-current'); } catch (e) {}
  try { if (ws) ws.close(); } catch (e) {}
  if (localHub) { const MH = window.MajinHub; for (const [c, r] of MH.rooms) { r.close(); MH.rooms.delete(c); } }
  setTimeout(() => { dropPeer(); dropRelay(); relaySend = relayRejoin = null; relayJoined = false; }, 300); localOnly = false;
  if (typeof leaveMoonView === 'function') { leaveMoonView(); leavePartyView(); }
  ws = null; mode = null; code = ''; lastLobby = null; admCfgOpen = false; admPeek = null; isOwner = false; $('#chatbtn').hidden = true; $('#chat').hidden = true; chatOpen = false;
  soloPausedAt = 0; rulesHold = false; rulesWait(0); showPause(false);
}

// Choisir un autre jeu pour tout le groupe (hôte seulement)
function swOpen() {
  if (!isOwner || mode !== 'net') return;
  const cur = lastLobby ? (lastLobby.game || lastLobby.va) : '';
  const list = [['8a:classic', 'classic'], ['8a:extreme', 'extreme'], ['moon', 'moon'], ...Object.keys(PARTY_UI).map(g => [g, g])];
  $('#swlist').innerHTML = list.map(([k, n]) => `<button class="swg ${n === cur ? 'on' : ''}" data-sw="${k}" ${n === cur ? 'disabled' : ''}><b>${esc(VNAME[n] || n)}</b>${n === cur ? '<small>jeu actuel</small>' : ''}</button>`).join('');
  $('#swdlg').hidden = false;
}
function swBtn() { return isOwner && !localOnly ? '<button class="go alt swopen">🔄 Changer de jeu</button>' : ''; }
function showLobby() {
  $('#lobby').hidden = false; $('#overdlg').hidden = true;
  $('#lobcode').textContent = code;
  const mb = $('#l-mbots');
  if (!mb.options.length) mb.innerHTML = Array.from({ length: 18 }, (_, i) => `<option value="${i}">${i || 'Aucun'}</option>`).join('');
  mb.value = settings.mbots == null ? 7 : settings.mbots; $('#l-debate').value = settings.debate || 120; $('#l-reveal').checked = settings.reveal !== false; fillRounds('l-msets', settings.msets || 1, [1, 3, 5, 10]);
  const solo = { elu: 1, traitre: 1, hypno: 1 }, rl = $('#l-mrolelist');
  if (!rl.children.length) rl.innerHTML = MOPT.map(k => `<label><input type="checkbox" class="mrolechk" value="${k}"> ${MROLES[k].n}${solo[k] ? ' <small>solo</small>' : k === 'jumeau' ? ' <small>×2</small>' : ''}</label>`).join('');
  const mr = settings.mroles || ['oeil', 'mage', 'policier', 'valentin', 'garcon', 'echangeur'];
  rl.querySelectorAll('.mrolechk').forEach(x => { x.checked = mr.includes(x.value); });
  $('#l-mcomp').checked = !!settings.mcomp; $('#l-mroles').hidden = !settings.mcomp; $('#l-mtueurs').value = settings.mtueurs || 0;
  $('#lobby .code').hidden = localOnly;
  if (localOnly) { $('#qr').hidden = true; $('#lobby h2').textContent = 'Partie contre les robots'; } else $('#lobby h2').textContent = 'Salon';
  $('#l-bots').value = settings.bots; $('#l-decks').value = settings.decks; $('#l-chrono').value = settings.chrono; $('#l-strict').checked = settings.strict; $('#l-level').value = settings.level; fillRounds('l-sets8', settings.sets8 || 1, [1, 3, 5, 10]);
  renderLobby(); if (!localOnly) renderQR();
}

function renderLobby() {
  const m = lastLobby;
  if (!m) return;
  $('#lobcode').textContent = m.code;
  const moon = m.game === 'moon', party = isP(m.game);
  $('#lobmode').textContent = VNAME[moon || party ? m.game : m.va] || '';
  $('#lobhost').hidden = !isOwner; $('#lobswitch').hidden = !isOwner || localOnly;
  $('#lobmoon').hidden = !moon; $('#lob8').hidden = moon || party; $('#lobparty').hidden = !party;
  if (party && $('#lobparty').dataset.g !== m.game) { $('#lobparty').dataset.g = m.game; $('#lobparty').innerHTML = PARTY_UI[m.game].cfgHTML(); PARTY_UI[m.game].fillCfg && PARTY_UI[m.game].fillCfg(m.cfg); }
  const lks = moon || party ? [] : A8P.looks(m.players); A8P.buttons();
  $('#lobplayers').innerHTML = m.players.map((p, i) => `<li>${A8P.face(lks[i])}${esc(p.n)}${p.o ? ' <small>hôte</small>' : ''}</li>`).join('') || '<li>…</li>';
  $('#lobmsg').textContent = isOwner ? 'Tes amis scannent le QR code ou ouvrent le lien, ou choisissent « Rejoindre » et tapent le code.' : 'En attente que l’hôte lance la partie…';
  if (localOnly) $('#lobmsg').textContent = 'Choisis le nombre de robots, puis lance la partie.';
  if (party) {
    const n = m.players.length;
    if (!isOwner) $('#lobmsg').textContent += ' ' + (PARTY_UI[m.game].cfgText ? PARTY_UI[m.game].cfgText(m.cfg) : '');
    else { $('#lobgo').disabled = n < m.min; $('#lobcount').textContent = `${n} joueur${n > 1 ? 's' : ''} (de ${m.min} à ${m.max}).`; }
    return;
  }
  if (!isOwner) {
    const c = m.cfg;
    $('#lobmsg').textContent += moon ? ` Robots : ${c.bots}, débat : ${Math.round(c.debate / 60)} min.${c.roles ? ` Rôles : ${c.roles.map(k => MROLES[k] ? MROLES[k].n : k).join(', ') || 'Tueurs et Habitants'}.` : ''}` : ` Robots : ${c.bots}, chrono : ${c.chrono ? c.chrono + ' s' : 'sans'}.`;
  } else if (moon) {
    const humans = m.players.length, bots = Math.min(+$('#l-mbots').value, 18 - humans);
    $('#lobgo').disabled = humans + bots < 5;
    $('#lobcount').textContent = `${humans} joueur${humans > 1 ? 's' : ''}${bots ? ` + ${bots} robot${bots > 1 ? 's' : ''}` : ''} : ${humans + bots} en tout (de 5 à 18).`;
  } else {
    const humans = Math.min(6, m.players.length), bots = Math.min(+$('#l-bots').value, 6 - humans);
    $('#lobgo').disabled = humans + bots < 2;
    $('#lobcount').textContent = `${humans} joueur${humans > 1 ? 's' : ''}${bots ? ` + ${bots} robot${bots > 1 ? 's' : ''}` : ''} (6 au maximum)`;
  }
}
function readLobbyCfg() {
  const g = lastLobby ? lastLobby.game : curGame;
  if (isP(g)) return $('#lobparty').dataset.g === g ? PARTY_UI[g].readCfg() : {};
  if (lastLobby && lastLobby.game === 'moon' || curGame === 'moon') {
    settings.mbots = +$('#l-mbots').value; settings.debate = +$('#l-debate').value; settings.reveal = $('#l-reveal').checked; saveSettings();
    settings.msets = readRounds('l-msets', 20, 1);
    settings.mcomp = $('#l-mcomp').checked; settings.mtueurs = +$('#l-mtueurs').value;
    settings.mroles = [...document.querySelectorAll('#l-mrolelist .mrolechk:checked')].map(x => x.value); saveSettings();
    $('#l-mroles').hidden = !settings.mcomp;
    const o = { bots: settings.mbots, debate: settings.debate, reveal: settings.reveal, sets: settings.msets };
    if (settings.mcomp) { o.roles = settings.mroles; o.tueurs = settings.mtueurs; }
    return o;
  }
  settings.bots = +$('#l-bots').value; settings.decks = +$('#l-decks').value; settings.chrono = +$('#l-chrono').value;
  settings.strict = $('#l-strict').checked; settings.level = $('#l-level').value; settings.sets8 = readRounds('l-sets8', 20, 1); saveSettings();
  return { bots: settings.bots, decks: settings.decks, chrono: settings.chrono, strict: settings.strict, level: settings.level, sets: settings.sets8 };
}
function hostLaunch() { wsSend({ t: 'config', cfg: readLobbyCfg() }); wsSend({ t: 'start' }); }
['#l-bots', '#l-decks', '#l-chrono', '#l-strict', '#l-level', '#l-mbots', '#l-debate', '#l-reveal', '#l-sets8', '#l-sets8-c', '#l-msets', '#l-msets-c', '#l-mcomp', '#l-mtueurs'].forEach(s => $(s).addEventListener('change', () => { if (isOwner) wsSend({ t: 'config', cfg: readLobbyCfg() }); renderLobby(); }));
$('#l-mrolelist').addEventListener('change', () => { if (isOwner) wsSend({ t: 'config', cfg: readLobbyCfg() }); renderLobby(); });
$('#lobparty').addEventListener('change', () => { if (isOwner) wsSend({ t: 'config', cfg: readLobbyCfg() }); });

// QR code : le lien du site avec le code de la partie
const joinUrl = () => location.origin + location.pathname + '#j-' + code.toLowerCase();
function renderQR() {
  const box = $('#qr');
  box.hidden = false;
  try {
    const qr = window.qrcode(0, 'M'); qr.addData(joinUrl()); qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: 'QR code pour rejoindre' }) + `<p>Scanne pour rejoindre</p><p class="small">${esc(joinUrl())}</p>`;
  } catch (e) { box.innerHTML = `<p>${esc(joinUrl())}</p>`; }
}
function readHash() {
  const m = /^#j-([a-z0-9]{4})$/i.exec(location.hash || '');
  if (!m) return false;
  pendingJoin = m[1].toUpperCase();
  return true;
}
function tryAutoJoin() {
  if (!pendingJoin || mode) return;
  openHome();
  $('#h-code').value = pendingJoin;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (settings.name) { const c = pendingJoin; pendingJoin = null; enterRoom(c, false); }
  else { homeMsg(`Code reçu : ${pendingJoin}. Écris ton prénom puis touche « Rejoindre ».`); pendingJoin = null; $('#h-name').focus(); }
}
window.addEventListener('hashchange', () => { if (readHash() && !mode) tryAutoJoin(); });

function send(a) { if (mode === 'net') wsSend({ t: 'act', a }); else act(me, a); }

// ---------- Chat ----------
function sendChat() {
  const t = clean($('#chatin').value.trim(), 120);
  if (!t || mode !== 'net') return;
  $('#chatin').value = '';
  wsSend({ t: 'chat', text: t });
}
function renderChat() {
  $('#chatbtn').textContent = unread ? `Chat (${unread})` : 'Chat'; $('#chatbtn').dataset.n = unread || '';
  const box = $('#chatlist');
  box.innerHTML = chatLog.map(m => `<li class="${m.mine ? 'mine' : ''}"><b>${esc(m.n)}</b> ${esc(m.t)}</li>`).join('') || '<li class="empty">Pas encore de message.</li>';
  box.scrollTop = box.scrollHeight;
}

// =====================================================================
// Affichage (à partir de la vue V)
// =====================================================================
const vActor = () => V.ph === 'play' ? V.t : V.cp;
const myTurn = () => V && me >= 0 && V.ph === 'play' && V.t === me && !V.pl[me].o && !V.w;
const pseudo = () => ({ pending: V.pd, suit: V.s, discard: V.top.map(C) });
const left = () => V.tl == null ? null : Math.max(0, V.at + V.tl - now());
const winGraceOver = () => !!V.w && now() >= V.at + V.w.g;
const liveBubs = () => (V.bub || []).filter(b => V.at + b.r > now());
function nextOf(i) {
  const n = V.pl.length; let j = i;
  for (let k = 0; k < n; k++) { j = (j + V.dir + n) % n; if (!V.pl[j].o) return j; }
  return -1;
}
const ord = k => k === 1 ? '1er' : k + 'e';

function status() {
  if (V.ph === 'over') return 'Partie terminée.';
  const w = V.w;
  if (w) return w.p === me ? 'Annonce vite !' : `${V.pl[w.p].n} doit annoncer…`;
  if (me < 0) return `Tu regardes la partie (tu joueras à la prochaine manche). Au tour de ${V.pl[vActor()].n}.`;
  const mine = V.pl[me];
  if (V.ph === 'suit' && V.cp === me) return 'Choisis la couleur.';
  if (V.ph === 'give' && V.gv.from === me) return 'Choisis les cartes à donner.';
  if (mine.o) return `Tu as fini ${mine.pl === 1 ? 'premier' : mine.pl + 'e'} ! Les autres continuent.`;
  if (vActor() !== me) return `Au tour de ${V.pl[vActor()].n}…`;
  if (V.pd) return V.pd.t === 'qc' ? `Dame de trèfle : contre avec un 8 ou prends ${V.pd.n} cartes.` : `Contre ou prends ${V.pd.n} cartes.`;
  if (V.rp) return 'Rejoue !';
  return 'À toi de jouer.';
}

function render() {
  if (!V) return;
  const n = V.pl.length, bub = liveBubs();
  const bubOf = i => { const b = bub.filter(b => b.p === i).pop(); return b ? b.t : ''; };
  const act = V.ph === 'over' ? -1 : vActor();
  const base = me >= 0 ? me : n - 1;
  const nx = me >= 0 && !V.pl[me].o ? nextOf(me) : -1;
  // Adversaires, dans l'ordre des places à partir de la mienne
  const order = Array.from({ length: n }, (_, k) => (base + 1 + k) % n).filter(i => i !== me);
  const w = V.w, lks = A8P.looks(V.pl);
  // Quelqu'un a oublié d'annoncer : le bouton « Contre » est au même endroit et de la même taille que « Carte »
  const canContre = !!w && w.p !== me && me >= 0 && w.it.some(x => !x.said) && winGraceOver();
  $('#opps').innerHTML = order.map(i => {
    const p = V.pl[i], fan = Math.min(p.h.length, 9), b = bubOf(i);
    const can = canContre && w.p === i;
    return `<div class="opp ${act === i ? 'on' : ''} ${p.o ? 'out' : ''} ${can ? 'late' : ''}">
      ${b ? `<div class="bub">${esc(b)}</div>` : ''}
      ${A8P.face(lks[i])}<div class="fan">${Array.from({ length: fan }, () => back('sm')).join('')}</div>
      <div class="nm"><span class="seat" title="Place ${i + 1}">${i + 1}</span>${esc(p.n)}</div>
      <div class="ct">${p.o ? (p.pl === 1 ? 'Gagnant' : ord(p.pl) + ' place') : p.h.length + ' carte' + (p.h.length > 1 ? 's' : '')}${(V.set && V.set.of > 1) || p.sc ? ` · <b class="opts">🏆 ${p.sc || 0}</b>` : ''}</div>
      ${i === nx ? '<div class="tag">joue après toi</div>' : ''}
      ${act === i && V.tl != null ? '<div class="tm" data-tm></div>' : ''}
    </div>`;
  }).join('');
  // Centre
  const pile = V.top.map(C);
  $('#pile').innerHTML = pile.map((c, k) => cardHTML(c, 'p' + (pile.length - 1 - k), 'tabindex="-1"')).join('');
  $('#deckn').textContent = V.dk;
  // Le signe en cours, en grand ; « demandé » quand il ne correspond pas à la carte du dessus (après un 8)
  const topc = pile[pile.length - 1], asked = topc && (topc.r === '8' || topc.r === 'JK');
  $('#suit').className = V.s === 'H' || V.s === 'D' ? 'r' : '';
  $('#suit').innerHTML = `<small>${asked ? 'Signe demandé' : 'Signe en cours'}</small><span>${E.SYM[V.s]}</span><b>${E.SUIT_NAME[V.s]}</b>`;
  $('#dir').textContent = V.dir === 1 ? '↻ sens horaire' : '↺ sens inverse';
  $('#order').textContent = V.ph === 'over' ? '' : 'Ordre : ' + orderText();
  $('#pend').hidden = !V.pd;
  if (V.pd) $('#pend').textContent = `+${V.pd.n} à piocher`;
  $('#gamename').textContent = VNAME[V.va] || '';
  $('#status').textContent = status();
  $('#status').classList.toggle('mine', myTurn() || !!(w && w.p === me) || (V.ph === 'suit' && V.cp === me) || (V.ph === 'give' && V.gv && V.gv.from === me));
  $('#log').innerHTML = V.log.slice(-3).map(l => `<li>${esc(l)}</li>`).join('');
  renderSide8(act);
  // Moi
  const spect = me < 0;
  const mp = spect ? null : V.pl[me];
  const mb = spect ? '' : bubOf(me);
  $('#mebub').textContent = mb; $('#mebub').hidden = !mb;
  $('#me').classList.toggle('on', act === me && !spect);
  $('#mepic').innerHTML = spect ? '' : A8P.face(lks[me]); $('#mepic').hidden = !$('#mepic').firstChild;
  $('#myseat').textContent = spect ? '–' : me + 1;
  $('#mename').textContent = spect ? 'Tu regardes la partie' : `${mp.n} · ${mp.h.length} carte${mp.h.length > 1 ? 's' : ''}${(V.set && V.set.of > 1) || mp.sc ? ` · 🏆 ${mp.sc || 0} pt${mp.sc > 1 ? 's' : ''}` : ''}`;
  const my = myTurn();
  const hand = spect ? [] : mp.h;
  const selRank = sel.length ? C(sel[0]).r : null;
  const ps = pseudo();
  $('#hand').innerHTML = sorted(hand).map(c => {
    const k = sel.indexOf(c.id);
    let ok = my && settings.help && (selRank ? c.r === selRank : E.canStart(ps, c));
    if (ok && c.r === '8' && hand.length === 1) ok = false;
    return cardHTML(c, `${k >= 0 ? 'sel' : ''} ${ok ? 'ok' : ''}`, `data-id="${c.id}"${k >= 0 && sel.length > 1 ? ` data-k="${k + 1}"` : ''}`);
  }).join('');
  { const h = $('#hand'), cnt = hand.length, cw = h.querySelector('.card')?.offsetWidth || 70;
    const room = h.clientWidth - 32, ov = cnt > 1 ? Math.min(cw * .7, Math.max(-6, (cnt * cw - room) / (cnt - 1))) : 0;
    h.style.setProperty('--ov', -ov + 'px'); }
  $('#play').disabled = !my || !sel.length;
  $('#play').textContent = sel.length > 1 ? `Poser ${sel.length} cartes` : 'Poser';
  $('#draw').disabled = !my;
  $('#draw').textContent = V.pd ? `Prendre ${V.pd.n}` : 'Piocher';
  $('#deck').disabled = !my;
  $('#acts').hidden = spect;
  const mine = w && w.p === me ? w.it.filter(x => !x.said) : [];
  $('#calls').innerHTML = mine.map(x => `<button class="call" data-t="${x.t}">${x.t === '4' ? '« 4 » !' : '« Carte » !'}</button>`).join('') + (canContre ? `<button class="call contre">🚨 Contre ${esc(V.pl[w.p].n)} !</button>` : '');
  $('#suitdlg').hidden = !(V.ph === 'suit' && V.cp === me);
  renderGive(); renderOver(); renderTime();
  lastFull = fullKey();
  V3D.draw(V);
}

// Colonne de droite (PC) : joueurs dans l'ordre du jeu, cartes, points des manches, journal et chat
function renderSide8(act) {
  const onHome = !$('#home').hidden || !$('#modedlg').hidden || !$('#setup').hidden;
  document.body.classList.toggle('in8', !onHome); document.body.classList.toggle('net8', mode === 'net' && !onHome);
  const pc = document.documentElement.classList.contains('pc'), chat = $('#chat');
  if (pc && chat.parentElement !== $('#side8')) $('#side8').appendChild(chat);
  if (!pc && chat.parentElement !== document.body) document.body.appendChild(chat);
  $('#chatbtn').hidden = mode !== 'net' || pc;
  if (pc && mode === 'net') { chat.hidden = false; chatOpen = true; unread = 0; }
  const n = V.pl.length, S = V.set || { n: 1, of: 1 };
  const seq = []; let i = act >= 0 ? act : 0;
  for (let k = 0; k < n; k++) { seq.push((i + (V.dir === 1 ? k : n - k)) % n); }
  const rows = V.ph === 'over' ? V.pl.map((p, j) => j).sort((a, b) => (V.pl[b].sc || 0) - (V.pl[a].sc || 0) || (V.pl[a].pl || 99) - (V.pl[b].pl || 99)) : seq;
  $('#s8players').innerHTML = rows.map(j => {
    const p = V.pl[j], on = j === act && V.ph !== 'over';
    const st = p.o ? (p.pl === 1 ? '🥇 Gagnant' : p.pl === 2 ? '🥈 2e' : p.pl === 3 ? '🥉 3e' : ord(p.pl) + ' place') : `${p.h.length} carte${p.h.length > 1 ? 's' : ''}`;
    return `<li class="${on ? 'on' : ''} ${j === me ? 'mine' : ''} ${p.o ? 'out' : ''}"><span class="seat">${j + 1}</span><span class="s8n">${esc(p.n)}${j === me ? ' <em>toi</em>' : ''}${on ? `<small>${j === me ? '▶ À TOI DE JOUER' : '▶ joue…'}</small>` : ''}</span><span class="s8c">${st}</span><b class="s8p" title="Points des manches">${p.sc || 0}</b></li>`;
  }).join('');
  $('#s8note').textContent = (S.of > 1 ? `Manche ${S.n} / ${S.of} · ` : '') + '1 point par joueur battu à chaque manche.';
  $('#s8log').innerHTML = V.log.slice().reverse().map(l => `<li>${esc(l)}</li>`).join('');
}

function orderText() {
  const n = V.pl.length, seq = [];
  let i = vActor();
  if (V.pl[i] && V.pl[i].o) i = nextOf(i);
  for (let k = 0; k < n && i >= 0; k++) { if (!seq.includes(i)) seq.push(i); i = nextOf(i); }
  return seq.map(j => j === me ? 'toi' : V.pl[j].n).join(' → ');
}

// Ce qui change avec le temps sans nouvelle vue (bulles, bouton Contre)
const fullKey = () => V ? liveBubs().length + '|' + (winGraceOver() ? 1 : 0) : '';

function renderTime() {
  if (!V) return;
  const l = left(), total = (V.ch || 30) * 1000;
  const s = l == null ? '' : Math.ceil(l / 1000) + ' s';
  document.querySelectorAll('[data-tm]').forEach(e => { e.textContent = s; e.classList.toggle('hot', l != null && l < 8000); });
  const mineT = l != null && V.ph !== 'over' && vActor() === me;
  $('#tbar').hidden = !mineT;
  if (mineT) { $('#tbar i').style.width = Math.min(100, l / total * 100) + '%'; $('#tbar').classList.toggle('hot', l < 8000); $('#tbar span').textContent = s; }
}

function renderGive() {
  const show = V.ph === 'give' && V.gv && V.gv.from === me;
  $('#givedlg').hidden = !show;
  if (!show) return;
  const g = V.gv;
  if (g.to !== null) giveTo = g.to;
  $('#givet').textContent = g.to !== null
    ? `Tiré au sort : ${V.pl[g.to].n} reçoit ${g.n} carte${g.n > 1 ? 's' : ''}. Choisis-les.`
    : 'Choisis à qui donner, puis la carte à donner.';
  $('#giveto').innerHTML = V.pl.map((p, i) => i === me || p.o ? '' :
    `<button class="who ${giveTo === i ? 'sel' : ''}" data-to="${i}" ${g.to !== null && g.to !== i ? 'disabled' : ''}>${esc(p.n)} <small>${p.h.length}</small></button>`).join('');
  $('#givehand').innerHTML = sorted(V.pl[me].h).map(c => cardHTML(c, giveSel.includes(c.id) ? 'sel' : '', `data-g="${c.id}"`)).join('');
  $('#giveok').disabled = giveTo === null || giveSel.length !== g.n;
}

function renderOver() {
  const show = V.ph === 'over';
  $('#overdlg').hidden = !show;
  if (!show) return;
  const mp = me >= 0 ? V.pl[me] : null;
  $('#overt').textContent = !mp ? 'Partie terminée' : mp.pl === 1 ? 'Tu as gagné !' : `Tu finis ${ord(mp.pl)}.`;
  $('#rank').innerHTML = V.fin.map((i, k) => `<li><b>${k + 1}</b> ${esc(V.pl[i].n)}</li>`).join('');
  A8P.buttons();
  const S = V.set || { n: 1, of: 1, next: 0 }, more = S.of > 1 && S.next > 0;
  $('#overset').hidden = S.of <= 1;
  $('#overset').textContent = more ? `Manche ${S.n} / ${S.of} terminée. La manche ${S.n + 1} démarre dans quelques secondes…` : `Fin des ${S.of} manches !`;
  $('#again').hidden = more || (mode === 'net' && !isOwner);
  $('#overwait').hidden = more || !(mode === 'net' && !isOwner);
  $('#overswitch').hidden = more || !(mode === 'net' && isOwner && !localOnly);
}

function viewLabel() { const b = $('#h-view'); if (b) b.textContent = document.documentElement.classList.contains('mobile') ? 'téléphone (passer en ordinateur)' : 'ordinateur (passer en téléphone)'; }
document.addEventListener('click', e => {
  if (e.target.id !== 'h-view') return;
  const d = document.documentElement, m = !d.classList.contains('mobile');
  d.classList.toggle('mobile', m); d.classList.toggle('pc', !m);
  try { localStorage.setItem('majin-view', m ? 'mobile' : 'pc'); } catch (x) {}
  viewLabel();
});
setTimeout(viewLabel, 0);
function flash(m) { $('#status').textContent = m; }
let toastTimer = 0;
function toast(m) {
  const t = $('#toast'); if (!t || !m) return;
  t.textContent = m; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.remove('show'); t.hidden = true; }, 4500);
}
// Page fermée : on prévient tout de suite les autres joueurs
window.addEventListener('pagehide', () => {
  if (mode !== 'net' || localOnly) return;
  try {
    if (localHub && TRANSPORT === 'relay') localHub.message(JSON.stringify({ t: 'leave' }));
    else if (TRANSPORT === 'relay' && relaySend) relaySend({ t: 'away' });
  } catch (e) {}
});
function netMsg(m) { flash(m); if (!$('#lobby').hidden) $('#lobmsg').textContent = m; }

// Horloge : chrono, fin des annonces, bulles
setInterval(() => {
  if (paused || rulesHold || soloPausedAt) return; // chronos figés
  if ((mode === 'solo' || mode === 'host') && st && st.phase !== 'over') {
    if (st.deadline && now() > st.deadline && !st.win) return timeout();
    if (bubs.length && bubs[0].until < now()) bubs = bubs.filter(b => b.until > now());
  }
  if (!V) return;
  if (V.game === 'moon') return renderMoonTime();
  if (isP(V.game)) return renderPartyTime();
  if (fullKey() !== lastFull) render(); else renderTime();
}, 250);

// ---------- Accueil ----------
function renderHome() {
  const ok = !!roomApi;
  $('#h-create').disabled = !ok; $('#h-join').disabled = !ok;
  const m = ok ? '' : 'Jeu en ligne indisponible ici : connecte-toi à ton compte Claude et demande à l’hôte de t’inviter avec ton e-mail (bouton Partager).';
  $('#h-online').textContent = m; $('#m-online').textContent = m;
}
function homeMsg(m) { $('#h-online').textContent = m; $('#m-online').textContent = m; }
function openHome() {
  document.body.classList.remove('in8', 'net8');
  $('#h-name').value = settings.name;
  $('#gamename').textContent = '';
  if (typeof leaveMoonView === 'function') leaveMoonView();
  $('#home').hidden = false; $('#setup').hidden = true; $('#lobby').hidden = true; $('#overdlg').hidden = true; $('#modedlg').hidden = true;
  renderHome();
}
function openMode(v) {
  curGame = v === 'moon' || isP(v) ? v : '8a';
  if (curGame === '8a') { settings.variant = v; saveSettings(); }
  $('#h-solo').hidden = isP(v) && !PARTY_UI[v].solo;
  $('#h-solo').textContent = v === 'moon' ? 'Jouer avec des robots' : isP(v) ? (PARTY_UI[v].soloLabel || 'Jouer seul') : 'Jouer contre l’ordinateur';
  $('#modename').textContent = VNAME[v]; $('#modedesc').textContent = VDESC[v];
  $('#home').hidden = true; $('#modedlg').hidden = false; renderHome(); A8P.buttons();
}
function readName() {
  const v = clean($('#h-name').value.trim(), 16);
  if (!v) { $('#h-name').focus(); homeMsg('Écris ton prénom d’abord.'); return false; }
  settings.name = v; saveSettings(); return true;
}
function openSetup() {
  $('#f-players').value = settings.players; $('#f-decks').value = settings.decks;
  $('#f-help').checked = settings.help; $('#f-strict').checked = settings.strict; $('#f-chrono').value = settings.chrono; $('#f-level').value = settings.level; fillRounds('f-sets', settings.sets || 1, [1, 3, 5, 10]);
  $('#modedlg').hidden = true; $('#setup').hidden = false;
  $('#setuptitle').textContent = VNAME[settings.variant] + ' · contre l’ordinateur';
  A8P.buttons();
}
function startSolo() {
  settings.players = +$('#f-players').value; settings.decks = +$('#f-decks').value;
  settings.help = $('#f-help').checked; settings.strict = $('#f-strict').checked; settings.chrono = +$('#f-chrono').value; settings.level = $('#f-level').value; settings.sets = readRounds('f-sets', 20, 1);
  saveSettings();
  const names = E.BOT_NAMES.slice().sort(() => Math.random() - .5);
  seats = [{ k: 'local', name: netName() }];
  for (let i = 1; i < settings.players; i++) seats.push({ k: 'bot', name: names[i - 1] });
  mode = 'solo'; me = 0; $('#setup').hidden = true;
  hostNew();
  if (soloPause()) openRules('8a', true);
}

// ---------- Règles et pause ----------
const RULE_DLG = ['#grulesdlg', '#mrulesdlg', '#rulesdlg'];
let rulesHold = false, rulesLaunch = false, paused = false;
// Ouvre les règles du jeu g ; au lancement d'une partie, les fermer dit à l'hôte qu'on est prêt
function openRules(g, atLaunch) {
  RULE_DLG.forEach(d => { $(d).hidden = true; });
  if (atLaunch) rulesLaunch = true;
  let d = '#rulesdlg';
  if (isP(g)) { $('#grulestitle').textContent = 'Règles : ' + VNAME[g]; $('#grulesbody').innerHTML = PARTY_UI[g].rules; d = '#grulesdlg'; }
  else if (g === 'moon') { $('#mrulecards').innerHTML = Object.keys(MROLES).map(r => moonCard(r)).join(''); d = '#mrulesdlg'; }
  $(d).hidden = false; $(d).querySelector('.box').scrollTop = 0;
}
function closeRules() {
  RULE_DLG.forEach(d => { $(d).hidden = true; });
  if (!rulesLaunch) return;
  rulesLaunch = false;
  if (mode === 'solo') return soloResume();
  wsSend({ t: 'ready' });
}
// Bandeau d'attente quand on a fini de lire avant les autres
function rulesWait(n) {
  let b = $('#rwait');
  if (!b) { b = document.createElement('div'); b.id = 'rwait'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  b.hidden = !rulesHold || !n;
  b.textContent = n > 1 ? `📖 ${n} joueurs lisent encore les règles…` : '📖 Un joueur lit encore les règles…';
}
function showPause(on, by) {
  paused = !!on;
  $('#pausedlg').hidden = !on;
  if (on) { $('#pauseby').textContent = by ? `Pause demandée par ${clean(by, 12)} (admin). La partie reprendra exactement où elle en était.` : 'La partie reprendra exactement où elle en était.'; if (document.activeElement) document.activeElement.blur(); }
  $('#pausego').hidden = !ADM;
  if (!$('#admdlg').hidden) admRender();
}

// ---------- Clics ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-id]');
  if (!t) return;
  if (t.dataset.id && t.closest('#hand')) {
    if (!myTurn()) return;
    const id = +t.dataset.id, k = sel.indexOf(id);
    if (k >= 0) sel.splice(k, 1);
    else { if (sel.length && (C(sel[0]).r !== C(id).r || V.va === 'classic')) sel = []; sel.push(id); }
    return render();
  }
  if (t.id === 'play') { if (!myTurn() || !sel.length) return; const ids = sel.slice(); sel = []; send({ a: 'play', ids }); return render(); }
  if (t.id === 'draw' || t.id === 'deck') { if (!myTurn()) return; sel = []; send({ a: 'pass' }); return render(); }
  if (t.dataset.s) { send({ a: 'suit', s: t.dataset.s }); $('#suitdlg').hidden = true; return; }
  if (t.dataset.to) { giveTo = +t.dataset.to; return renderGive(); }
  if (t.dataset.g) {
    const id = +t.dataset.g, k = giveSel.indexOf(id);
    if (k >= 0) giveSel.splice(k, 1); else { giveSel.push(id); if (giveSel.length > V.gv.n) giveSel.shift(); }
    return renderGive();
  }
  if (t.id === 'giveok') { send({ a: 'give', to: giveTo, ids: giveSel.slice() }); giveSel = []; giveTo = null; $('#givedlg').hidden = true; return; }
  if (t.classList.contains('call')) { send({ a: 'say', t: t.dataset.t }); t.disabled = true; return; }
  if (t.classList.contains('contre')) { send({ a: 'contre' }); t.disabled = true; return; }
  if (t.id === 'new') { if (mode === 'net') { $('#quitdlg').hidden = false; return; } return openHome(); }
  if (t.id === 'quitno') { $('#quitdlg').hidden = true; return; }
  if (t.id === 'quityes') { $('#quitdlg').hidden = true; leaveRoom(); st = null; V = null; clearTimeout(botTimer); return openHome(); }
  if (t.classList.contains('swopen')) return swOpen();
  if (t.dataset.sw) { $('#swdlg').hidden = true; const [g, va] = t.dataset.sw.split(':'); return wsSend({ t: 'switch', game: g, va }); }
  if (t.id === 'swx') { $('#swdlg').hidden = true; return; }
  if (t.id === 'again') {
    if (mode === 'net') { $('#overdlg').hidden = true; return wsSend({ t: 'start' }); }
    if (mode === 'solo') { $('#overdlg').hidden = true; return hostNew(false); }
    return openHome();
  }
  if (t.id === 'overhome') { if (mode === 'net') leaveRoom(); st = null; V = null; return openHome(); }
  if ((t.dataset.v || t.dataset.game) && t.closest('#partyview, #moonview, #emmodal')) return; // boutons des écrans de jeu
  if (t.dataset.v) { if (readName()) openMode(t.dataset.v); return; }
  if (t.id === 'modeback') { $('#modedlg').hidden = true; $('#home').hidden = false; return; }
  if (t.dataset.game) { if (readName()) openMode(t.dataset.game); return; }
  if (t.id === 'h-solo') return curGame !== '8a' ? enterRoom('', true, true) : openSetup();
  if (t.id === 'h-create') return enterRoom('', true);
  if (t.id === 'h-join') {
    if (!readName()) return;
    const c = clean($('#h-code').value, 8).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 4) { homeMsg('Le code fait 4 caractères.'); return $('#h-code').focus(); }
    return enterRoom(c, false);
  }
  if (t.id === 'go') return startSolo();
  if (t.id === 'setupback') { $('#setup').hidden = true; $('#modedlg').hidden = false; return; }
  if (t.id === 'lobgo') return hostLaunch();
  if (t.id === 'lobquit') { leaveRoom(); return openHome(); }
  if (t.id === 'copycode') { navigator.clipboard?.writeText(joinUrl()).then(() => { t.textContent = 'Copié'; }, () => {}); return; }
  if (t.id === 'rules' || t.id === 'lobrules') {
    const g = t.id === 'lobrules' ? (lastLobby && lastLobby.game) || curGame : V ? V.game : curGame;
    return openRules(g);
  }
  if (t.classList.contains('rclose')) return closeRules();
  if (t.id === 'chatbtn') { chatOpen = $('#chat').hidden; $('#chat').hidden = !chatOpen; if (chatOpen) { unread = 0; renderChat(); $('#chatin').focus(); } return; }
  if (t.id === 'chatx') { chatOpen = false; $('#chat').hidden = true; return; }
  if (t.id === 'sort') { sortMode = sortMode === 'suit' ? 'rank' : 'suit'; t.textContent = sortMode === 'suit' ? 'Trier par valeur' : 'Trier par couleur'; return render(); }
});
$('#chatform').addEventListener('submit', e => { e.preventDefault(); sendChat(); });
$('#h-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#h-join').click(); });
$('#f-help').addEventListener('change', e => { settings.help = e.target.checked; saveSettings(); if (V) render(); });

/*MOONUI*/

// Reprise d'une partie solo après rechargement
window.claude?.hot?.snapshot?.(() => (mode === 'solo' ? { st, seats, settings } : { settings }));
// ---------- Avatars, sons, thème, joueurs connectés et classement de la soirée ----------
const AVATARS = ['🦁', '🐯', '🦊', '🐼', '🐸', '🐙', '🦄', '🐲', '🦅', '🐺', '🐬', '🐢', '🌵', '🌙', '⭐', '🔥', '⚡', '🎩', '👑', '🍀'];
function netName() { return (settings.av ? settings.av + ' ' : '') + settings.name; }
function renderAvatars() {
  const box = $('#h-av'); if (!box) return;
  const list = settings.av && !AVATARS.includes(settings.av) ? [settings.av, ...AVATARS] : AVATARS;
  box.innerHTML = list.map(a => `<button type="button" class="av ${settings.av === a ? 'on' : ''}" data-av="${esc(a)}" aria-label="Avatar ${esc(a)}" aria-pressed="${settings.av === a}">${esc(a)}</button>`).join('');
}
// Emoji personnel : un seul emoji (on garde le premier)
function ownEmoji(raw) {
  const t = String(raw || '').trim(); if (!t) return '';
  let first = t;
  try { first = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(t)][0].segment; } catch (e) { first = [...t][0]; }
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(first) ? first : '';
}
document.addEventListener('click', e => {
  if (e.target.id === 'h-avok') {
    const inp = $('#h-avin'), em = ownEmoji(inp.value);
    if (!em) { toast('Mets un emoji (par exemple 😎 ou 🦖).'); return inp.focus(); }
    settings.av = em; saveSettings(); inp.value = ''; renderAvatars(); toast('Avatar choisi : ' + em);
  }
  if (e.target.id === 'h-share') {
    const url = location.origin + location.pathname, data = { title: 'Majin Game', text: 'Viens jouer avec moi sur Majin Game !', url };
    if (navigator.share) navigator.share(data).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => toast('Lien du site copié !'), () => toast(url));
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'h-avin') { e.preventDefault(); $('#h-avok').click(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-av]'); if (!b) return;
  settings.av = settings.av === b.dataset.av ? '' : b.dataset.av; saveSettings(); renderAvatars();
});
// Sons (générés, sans fichier) et vibrations
let actx = null;
function sfx(kind) {
  if (settings.sound === false) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const N = { turn: [[660, .1], [880, .14]], ok: [[523, .08], [659, .08], [784, .14]], bad: [[247, .12], [196, .2]], join: [[880, .07]], tick: [[740, .06]], over: [[523, .1], [659, .1], [784, .1], [1047, .3]] }[kind] || [];
    let t = actx.currentTime;
    for (const [f, d] of N) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.9;
    }
  } catch (e) {}
  if (navigator.vibrate && (kind === 'turn' || kind === 'over' || kind === 'bad')) try { navigator.vibrate(kind === 'turn' ? [70, 50, 70] : kind === 'bad' ? 120 : [60, 40, 60, 40, 120]); } catch (e) {}
}
function soundLabel() { const b = $('#sndbtn'); if (b) { const on = settings.sound !== false; b.textContent = on ? 'Son' : 'Muet'; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); } }
document.addEventListener('click', e => { if (e.target.id === 'sndbtn') { settings.sound = settings.sound === false; saveSettings(); soundLabel(); if (settings.sound) { sfx('join'); moonAmb(ambWant); } else moonAmb(null); } });
// Repère les moments importants dans ce qui arrive : à toi de jouer, bonne ou mauvaise réponse, fin de partie
let fxLast = {};
function fxView(v) {
  if (!v) return;
  const g = v.game || '8a';
  let turn = false;
  if (g === '8a') { const a = v.ph === 'play' ? v.t : v.cp != null ? v.cp : v.t; turn = me >= 0 && a === me && v.ph !== 'over'; }
  else if (g === 'indics') turn = (v.ph === 'clue' && v.chef && v.team === v.turn) || (v.ph === 'guess' && !v.chef && v.team === v.turn);
  else if (g === 'dessin') turn = v.drawer === me && me >= 0 && v.ph !== 'over';
  else if (g !== 'moon' && g !== 'quiz') turn = me >= 0 && v.turn === me && v.ph !== 'over';
  if (turn && !fxLast.turn) sfx('turn');
  if (g === 'quiz') {
    const qk = v.q + '|' + v.ph;
    if (v.ph === 'q' && fxLast.qk !== qk) sfx('tick');
    if (v.ph === 'rev' && fxLast.qk !== qk && v.gain && me >= 0 && v.gain[me] != null) sfx(v.gain[me] > 0 ? 'ok' : 'bad');
    fxLast.qk = qk;
  }
  if (g === 'moon') {
    const alive = (v.pl || []).filter(p => p.a).length, night = ['setup', 'night', 'mage'].includes(v.ph);
    const dawn = fxLast.mNight && !night && v.ph !== 'over';
    if (fxLast.alive != null && alive < fxLast.alive) moonFx(fxLast.mNight && !night ? 'scream' : 'toll');
    else if (dawn) moonFx('dawn');
    fxLast.alive = alive; fxLast.mNight = night;
    ambWant = v.ph === 'over' ? null : night ? 'night' : 'day';
    setTimeout(() => moonAmb(ambWant), 60);
  } else { fxLast.alive = null; ambWant = null; moonAmb(null); }
  if (v.ph === 'over' && fxLast.ph !== 'over' && fxLast.ph) sfx('over');
  fxLast.turn = turn; fxLast.ph = v.ph;
  soireeRecord(v);
}
// Moon : ambiance sonore fabriquée par le navigateur (aucun fichier son) : grillons et chouette la nuit, oiseaux le jour
let ambWant = null, ambMode = null, ambTimer = 0, ambNext = 0, ambOwl = 0, ambBus = null, ambWind = null;
function ambCtx() { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
function noiseBuf(c) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function tone(c, out, { f, f2, t, d, type = 'sine', vol = .05, att = .01 }) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
}
function moonAmb(mode) {
  if (settings.sound === false || !document.getElementById('moonview') || document.getElementById('moonview').hidden) mode = null;
  if (mode === ambMode) return;
  ambMode = mode;
  try {
    if (!mode) { clearInterval(ambTimer); ambTimer = 0; if (ambBus) { const b = ambBus, w = ambWind; b.gain.setTargetAtTime(0.0001, actx.currentTime, .4); setTimeout(() => { try { w.stop(); b.disconnect(); } catch (e) {} }, 1500); ambBus = ambWind = null; } return; }
    const c = ambCtx(); if (window.MOON_HAS_CRY) loadCry();
    if (!ambBus) {
      ambBus = c.createGain(); ambBus.gain.value = 0.0001; ambBus.connect(c.destination);
      ambWind = c.createBufferSource(); ambWind.buffer = noiseBuf(c); ambWind.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .6;
      const wg = c.createGain(); wg.gain.value = .025; ambWind.connect(bp); bp.connect(wg); wg.connect(ambBus); ambWind.start();
      ambBus.wind = bp;
    }
    ambBus.gain.setTargetAtTime(1, c.currentTime, .8);
    ambBus.wind.frequency.setTargetAtTime(mode === 'night' ? 380 : 900, c.currentTime, 1);
    ambNext = c.currentTime + .3;
    clearInterval(ambTimer);
    ambTimer = setInterval(() => {
      if (!ambMode || !ambBus) return;
      if (!V || V.game !== 'moon' || settings.sound === false || document.getElementById('moonview').hidden) return moonAmb(null);
      const c = actx, now = c.currentTime;
      while (ambNext < now + .6) {
        const t = ambNext;
        if (ambMode === 'night') {
          // Grillon : petites rafales très aiguës
          const f = 4200 + Math.random() * 600;
          for (let k = 0; k < 3 + (Math.random() * 3 | 0); k++) tone(c, ambBus, { f, t: t + k * .045, d: .03, vol: .012 });
          if (now > ambOwl) { ambOwl = now + 12 + Math.random() * 12; tone(c, ambBus, { f: 420, f2: 380, t: t + .2, d: .35, vol: .05, att: .06 }); tone(c, ambBus, { f: 410, f2: 360, t: t + .75, d: .6, vol: .045, att: .08 }); }
          ambNext += .5 + Math.random() * 1.1;
        } else {
          // Oiseaux : gazouillis glissés
          const n = 2 + (Math.random() * 4 | 0), base = 2200 + Math.random() * 1800;
          for (let k = 0; k < n; k++) tone(c, ambBus, { f: base * (0.9 + Math.random() * .3), f2: base * (1.2 + Math.random() * .5), t: t + k * .11, d: .08, vol: .025 });
          ambNext += 1 + Math.random() * 2.2;
        }
      }
    }, 250);
  } catch (e) {}
}
function moonFx(kind) {
  if (settings.sound === false) return;
  try {
    const c = ambCtx(), t = c.currentTime + .05, out = c.createGain(); out.gain.value = 1; out.connect(c.destination);
    // Cloche du village
    const bell = (t0, vol) => [[220, 1], [440, .5], [660, .3], [587, .2]].forEach(([f, a]) => tone(c, out, { f, t: t0, d: 3.2, vol: vol * a, att: .005 }));
    if (kind === 'dawn') { tone(c, out, { f: 523, t, d: .5, vol: .05 }); tone(c, out, { f: 784, t: t + .25, d: .9, vol: .05 }); return; }
    if (kind === 'toll') { bell(t, .09); return; }
    // Cri lointain dans la forêt : un vrai enregistrement s'il est fourni (sons/cri.mp3), sinon une voix fabriquée
    if (window.MOON_CRY) { const src = c.createBufferSource(); src.buffer = window.MOON_CRY; const cg = c.createGain(); cg.gain.value = .8; src.connect(cg); cg.connect(moonVerb(c, out, .35)); cg.connect(out); src.start(t); bell(t + window.MOON_CRY.duration * .85, .08); if (navigator.vibrate) navigator.vibrate([200, 80, 200]); return; }
    moonCry(c, out, t);
    bell(t + 1.9, .07);
    if (navigator.vibrate) navigator.vibrate([200, 80, 200]);
  } catch (e) {}
}
// Réverbération : comme un cri qui résonne entre les arbres
function moonVerb(c, out, wet) {
  if (!c._verb) {
    const len = c.sampleRate * 2.6, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    c._verb = c.createConvolver(); c._verb.buffer = b;
  }
  const g = c.createGain(); g.gain.value = wet; g.connect(c._verb); c._verb.connect(out);
  return g;
}
// Voix fabriquée : souffle + cordes vocales irrégulières, filtrées sur les formants d'un « A » crié, avec réverbération
function moonCry(c, out, t) {
  const D = 1.75, bus = c.createGain(); bus.gain.value = .55;
  const dry = c.createGain(); dry.gain.value = .55; bus.connect(dry); dry.connect(out); bus.connect(moonVerb(c, out, .9));
  // Hauteur : attaque, tenue tremblante, puis la voix qui casse et retombe
  const pitch = [[0, 640], [.12, 1050], [.5, 1120], [.95, 1010], [1.25, 760], [D, 380]];
  const src = c.createGain(); src.gain.value = 1;
  const jit = c.createBufferSource(); jit.buffer = noiseBuf(c); jit.loop = true;
  const jl = c.createBiquadFilter(); jl.type = 'lowpass'; jl.frequency.value = 22; const jg = c.createGain(); jg.gain.value = 70;
  jit.connect(jl); jl.connect(jg);
  const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 7.3; vg.gain.value = 22; vib.connect(vg);
  const oscs = [['sawtooth', 1, .5], ['square', 1.004, .18], ['sawtooth', .5, .12]].map(([type, mul, vol]) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = vol;
    pitch.forEach(([dt, f], k) => k ? o.frequency.exponentialRampToValueAtTime(f * mul, t + dt) : o.frequency.setValueAtTime(f * mul, t));
    jg.connect(o.frequency); vg.connect(o.frequency); o.connect(g); g.connect(src); o.start(t); o.stop(t + D + .1);
    return o;
  });
  // Souffle (bruit) mêlé à la voix
  const br = c.createBufferSource(); br.buffer = noiseBuf(c); const bh = c.createBiquadFilter(); bh.type = 'highpass'; bh.frequency.value = 900; const bg = c.createGain(); bg.gain.value = .22;
  br.connect(bh); bh.connect(bg); bg.connect(src); br.start(t); br.stop(t + D + .1);
  // Saturation légère : la voix « déchire »
  const sh = c.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(2.6 * x); } sh.curve = curve;
  src.connect(sh);
  // Formants d'un « A » crié
  const env = c.createGain();
  [[950, 6, 1], [1550, 8, .7], [2900, 10, .45], [3700, 12, .2]].forEach(([f, q, a]) => {
    const bp = c.createBiquadFilter(), fg = c.createGain(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, t); bp.frequency.linearRampToValueAtTime(f * .82, t + D); bp.Q.value = q; fg.gain.value = a * 2.2;
    sh.connect(bp); bp.connect(fg); fg.connect(env);
  });
  env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(1, t + .06); env.gain.setValueAtTime(.9, t + .55);
  env.gain.linearRampToValueAtTime(.75, t + 1.05); env.gain.exponentialRampToValueAtTime(0.0001, t + D);
  env.connect(bus);
  jit.start(t); vib.start(t); jit.stop(t + D + .1); vib.stop(t + D + .1);
}
// Enregistrement du cri, si le site en contient un
function loadCry() { if (loadCry.d) return; loadCry.d = 1; fetch('sons/cri.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) actx.decodeAudioData(b, d => { window.MOON_CRY = d; }, () => {}); }).catch(() => {}); }
// Thème des menus : clair ou sombre
function applyTheme() {
  const d = document.documentElement, dark = settings.theme ? settings.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  d.classList.toggle('dark', dark); d.classList.toggle('light', !dark);
  const b = $('#h-theme'); if (b) b.textContent = dark ? 'sombre (passer en clair)' : 'clair (passer en sombre)';
}
document.addEventListener('click', e => { if (e.target.id === 'h-theme') { settings.theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark'; saveSettings(); applyTheme(); } });
// Joueurs connectés en direct (toutes les pages ouvertes du site)
let liveC = null; const liveSeen = new Map(); const liveId = randId();
function liveStart() {
  if (TRANSPORT !== 'relay' || !window.mqtt || liveC) return;
  const topic = 'majin-game/v2/_online';
  try {
    liveC = window.mqtt.connect(RELAY_URL(), { clientId: 'majin-live-' + liveId, keepalive: 30, reconnectPeriod: 5000, connectTimeout: 10000, clean: true });
  } catch (e) { return; }
  const ping = h => { try { liveC.publish(topic, JSON.stringify({ i: liveId, h: h ? 1 : 0 })); } catch (e) {} };
  liveC.on('connect', () => { liveC.subscribe(topic, { qos: 0 }, () => ping(true)); });
  liveC.on('message', (tp, buf) => {
    let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
    if (!m || typeof m.i !== 'string' || m.i.length > 20) return;
    if (m.bye) liveSeen.delete(m.i); else liveSeen.set(m.i, Date.now());
    if (m.h && m.i !== liveId) setTimeout(() => ping(false), 200 + Math.random() * 2500);
    liveShow();
  });
  liveC.on('error', () => {});
  setInterval(() => { ping(false); liveShow(); }, 25000);
  window.addEventListener('pagehide', () => { try { liveC.publish(topic, JSON.stringify({ i: liveId, bye: 1 })); } catch (e) {} });
}
function liveShow() {
  const t = Date.now(); for (const [k, at] of liveSeen) if (t - at > 60000) liveSeen.delete(k);
  liveSeen.set(liveId, t);
  const n = liveSeen.size, el = $('#h-live'); if (!el) return;
  el.hidden = false; el.innerHTML = `<i></i>${n} joueur${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''} en ce moment`;
}
// Classement de la soirée : les points de tous les jeux s'additionnent (gardé sur cet appareil)
function soireeGet() { try { return JSON.parse(localStorage.getItem('majin-soiree') || '{}'); } catch (e) { return {}; } }
function soireeSave(s) { if (TB) return; try { localStorage.setItem('majin-soiree', JSON.stringify(s)); } catch (e) {} }
function soireeRecord(v) {
  if (v.ph !== 'over' || !v.pl) return;
  const s = soireeGet(); s.pts = s.pts || {}; s.last = s.last || {}; s.seen = s.seen || {};
  const g = v.game || '8a', room = (mode === 'net' ? code : 'solo') + '|' + g;
  const add = (n, x) => { if (!n || !x) return; s.pts[n] = (s.pts[n] || 0) + x; };
  if (isP(g)) {
    const last = s.last[room] || {};
    v.pl.forEach(p => { if (p.b) return; const d = (p.sc || 0) - (last[p.n] || 0); if (d > 0) add(p.n, d); last[p.n] = p.sc || 0; });
    s.last[room] = last;
  } else {
    const key = room + '|' + (v.set ? v.set.n : 1) + '|' + JSON.stringify(g === 'moon' ? v.pl.map(p => p.r) : v.fin);
    if (s.seen[key]) return;
    s.seen[key] = 1;
    if (g === 'moon') {
      v.pl.forEach(p => { if (p.b || !p.r) return; const w = v.winner === 'village' ? p.r !== 'tueur' : v.winner === 'tueurs' ? p.r === 'tueur' : false; if (w) add(p.n, 3); });
    } else if (v.fin && v.pl.length > 1) v.fin.slice(0, 3).forEach((i, k) => { const p = v.pl[i]; if (p && !p.b) add(p.n, 3 - k); });
  }
  const keys = Object.keys(s.seen); if (keys.length > 300) keys.slice(0, 100).forEach(k => delete s.seen[k]);
  soireeSave(s); soireeShow();
}
function soireeShow() {
  const s = soireeGet(), list = Object.entries(s.pts || {}).sort((a, b) => b[1] - a[1]);
  const html = list.length ? list.map(([n, x], k) => `<li><b>${k + 1}</b><span>${esc(n)}</span><em>${x} pt${x > 1 ? 's' : ''}</em></li>`).join('') : '<li class="empty">Pas encore de points : jouez une partie !</li>';
  const a = $('#soireelist'); if (a) a.innerHTML = html;
  const top = $('#h-soiree'); if (top) top.innerHTML = list.length ? `<b>Soirée :</b> ${list.slice(0, 3).map(([n, x]) => `${esc(n)} ${x}`).join(' · ')} <button type="button" class="linkbtn" id="h-soireeopen">tout voir</button>` : '';
}
document.addEventListener('click', e => {
  if (e.target.id === 'h-soireeopen' || e.target.id === 'soireebtn') { soireeShow(); $('#soireedlg').hidden = false; }
  if (e.target.id === 'soireeclose') $('#soireedlg').hidden = true;
  if (e.target.id === 'soireereset') { soireeSave({}); soireeShow(); }
});
setTimeout(() => { renderAvatars(); soundLabel(); applyTheme(); soireeShow(); liveStart(); }, 0);

const boot = d => {
  if (d && d.settings) Object.assign(settings, d.settings);
  if (readHash()) { openHome(); return tryAutoJoin(); }
  // Retour dans la partie en cours après un rechargement de la page
  let cur = null; try { cur = sessionStorage.getItem('majin-current'); } catch (e) {}
  if (cur && settings.name) { let host = null; try { host = sessionStorage.getItem('majin-host'); } catch (e) {} if (!(TRANSPORT !== 'ws' && host === cur)) return enterRoom(cur, false); }
  if (d && d.st && d.st.players && d.seats) { st = d.st; seats = d.seats; mode = 'solo'; me = 0; st.win = null; turnKey = ''; hostAfter(); }
  else openHome();
};
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

// =====================================================================
// Mode admin (Majin & Haz) et boîte à idées
// =====================================================================
let ADM = null; // { who, jwk } une fois le code vérifié
// ---------- Mode test : des joueurs « test » dans des petits écrans pilotables (iframes) ----------
const TB_GAMES = [['classic', '8 Américain Classique'], ['extreme', '8 Américain Extrême'], ['moon', 'Moon'], ['quiz', 'Quiz'], ['pendu', 'Pendu'], ['dessin', 'Dessine et devine'], ['intrus', 'L’Intrus'], ['bac', 'Petit Bac'], ['memory', 'Memory'], ['bombe', 'Patate chaude'], ['baratin', 'Bar-Ratin'], ['blackzitoun', 'Black Zitoun'], ['indics', 'Les Indics'], ['emporio', 'Kingdom'], ['chevaux', 'Cavalcade'], ['chasse', 'Hunter of Zitoun']];
let tbList = [], tbWant = 0, tbOpen = -1;
function tbLaunch(g, n) {
  if (!readName()) { openHome(); return; }
  tbClear(); if (mode) { leaveRoom(); leavePartyView(); leaveMoonView(); V = null; }
  openMode(g); tbWant = n; enterRoom('', true);
}
function tbAdd() {
  if (!code || mode !== 'net') return;
  const k = tbList.length ? Math.max(...tbList.map(x => x.k)) + 1 : 1; if (tbList.length >= 6) return toast('6 joueurs test au maximum.');
  const f = document.createElement('iframe'); f.className = 'tbf'; f.title = 'Joueur test ' + k;
  f.src = location.pathname + '?tb=' + encodeURIComponent('Test ' + k) + '#j-' + code.toLowerCase();
  tbList.push({ k, f }); tbDock().querySelector('.tbwin').appendChild(f); tbRender();
}
function tbClear() { tbList.forEach(x => x.f.remove()); tbList = []; tbOpen = -1; tbRender(); }
function tbDock() {
  let d = document.getElementById('tbdock');
  if (!d) {
    d = document.createElement('div'); d.id = 'tbdock';
    d.innerHTML = '<div class="tbwin"><div class="tbhead"><b></b><button type="button" class="tbmin">▾ Réduire</button></div></div><div class="tbtabs"></div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.classList.contains('tbmin')) { tbOpen = -1; return tbRender(); }
      if (t.dataset.tbk) { const k = +t.dataset.tbk; tbOpen = tbOpen === k ? -1 : k; return tbRender(); }
      if (t.dataset.tbadd != null) return tbAdd();
    });
  }
  return d;
}
function tbRender() {
  const d = tbDock(); d.hidden = !tbList.length;
  d.classList.toggle('open', tbOpen >= 0);
  d.querySelector('.tbtabs').innerHTML = '<span class="tblab">🧪 Test</span>' + tbList.map(x => `<button type="button" data-tbk="${x.k}" class="${tbOpen === x.k ? 'on' : ''}">Test ${x.k}</button>`).join('') + '<button type="button" data-tbadd title="Ajouter un joueur test">＋</button>';
  d.querySelector('.tbhead b').textContent = tbOpen >= 0 ? `Tu joues à la place de « Test ${tbOpen} »` : '';
  tbList.forEach(x => x.f.classList.toggle('on', x.k === tbOpen));
}
if (!TB) try { const s = sessionStorage.getItem('majin-admin'); if (s) ADM = JSON.parse(s); } catch (e) {}
const IDEA_TOPIC = 'majin-game/v2/_ideas';
let admIdeas = new Map(), admPeek = null, admSub = false;
function admShowBtn() { $('#admbtn').hidden = !ADM; $('#admtop').textContent = ADM ? '🛡️' : '🔑'; $('#admtop').classList.toggle('on', !!ADM); $('#pausego').hidden = !ADM; if (ADM) $('#admbtn').textContent = `🛡️ ${ADM.who}`; }
function ideaClient(cb) {
  if (TRANSPORT !== 'relay' || !window.mqtt) return cb(null);
  liveStart();
  if (!liveC) return cb(null);
  if (liveC.connected) return cb(liveC);
  let done = false; liveC.once('connect', () => { if (!done) { done = true; cb(liveC); } });
  setTimeout(() => { if (!done) { done = true; cb(liveC.connected ? liveC : null); } }, 8000);
}
// Les idées arrivent chiffrées : seul un admin peut les ouvrir
function admListenIdeas() {
  if (!ADM || admSub) return;
  ideaClient(c => {
    if (!c) return;
    admSub = true;
    c.on('message', async (tp, buf) => {
      if (!tp.startsWith(IDEA_TOPIC + '/')) return;
      const id = tp.slice(IDEA_TOPIC.length + 1).slice(0, 24);
      if (!buf || !buf.length) { admIdeas.delete(id); return admRender(); }
      let s; try { s = JSON.parse(buf.toString()); } catch (e) { return; }
      const o = await MajinAdmin.open(ADM, s);
      if (o && typeof o.t === 'string') { admIdeas.set(id, { t: clean(o.t, 600), n: clean(o.n, 22), at: +o.at || 0 }); admRender(); }
    });
    c.subscribe(IDEA_TOPIC + '/+', { qos: 1 });
  });
}
async function admSend(cmd) {
  if (!ADM) return;
  if (mode === 'solo' && (cmd.cmd === 'pause' || cmd.cmd === 'resume')) {
    if (cmd.cmd === 'pause') { if (soloPause()) showPause(true, ADM.who); } else { showPause(false); soloResume(); }
    return admRender();
  }
  if (!code || !mode) { $('#admmsg').textContent = 'Rejoins ou crée une partie pour utiliser ces outils.'; return; }
  try { const m = await MajinAdmin.sign(ADM, { ...cmd, room: code }); wsSend({ t: 'admin', body: m.body, sig: m.sig }); $('#admmsg').textContent = 'Ordre envoyé…'; }
  catch (e) { $('#admmsg').textContent = 'Impossible de signer l’ordre sur ce navigateur.'; }
}
function admRender() {
  const box = $('#admbody'); if (!box || $('#admdlg').hidden) return;
  if (!ADM) {
    $('#admtitle').textContent = '🔑 Mode admin';
    box.innerHTML = `<p class="note">Réservé à Majin et Haz. Entre ton code admin.</p><form id="admform" class="admrow"><input id="admcode" type="password" autocomplete="off" placeholder="Code admin" aria-label="Code admin"><button class="go">Entrer</button></form>`;
    setTimeout(() => $('#admcode') && $('#admcode').focus(), 50); return;
  }
  $('#admtitle').textContent = `🛡️ Mode admin · ${ADM.who}`;
  // Tous ceux du salon et de la partie en cours (même déconnectés, même les robots), sauf moi
  const inGame = V && V.pl && V.ph !== 'over' ? V.pl : [], mine = inGame[me] ? inGame[me].n : myName();
  const pl = [...new Set([...(lastLobby && lastLobby.players || []).map(p => p.n), ...inGame.filter((p, i) => !p.gone && !(V.ps && V.ps[i] && V.ps[i].gone)).map(p => p.n)])].filter(n => n !== mine);
  const pauseBtn = `<div class="admrow"><button class="go" data-adm="${paused ? 'resume' : 'pause'}">${paused ? '▶️ Reprendre la partie' : '⏸️ Mettre le jeu en pause'}</button></div>`, live = !!(V && V.ph !== 'over');
  const inRoom = !!(code && mode === 'net'), g = inRoom ? admGame() : null;
  const ideas = [...admIdeas.entries()].sort((a, b) => b[1].at - a[1].at);
  const ideaBox = `<div class="admsec"><h3>💡 Boîte à idées (${ideas.length})</h3>${ideas.map(([id, x]) => `<div class="admidea"><small>${esc(x.n || 'Anonyme')} · ${x.at ? new Date(x.at).toLocaleString('fr-FR') : ''}</small>${esc(x.t)}<div class="admrow"><button class="go alt" data-admdel="${esc(id)}">Supprimer</button></div></div>`).join('') || '<p class="note">Aucune idée pour le moment (ou le relais n’est pas joignable).</p>'}</div>`;
  // En partie, les outils de la partie passent en premier
  box.innerHTML = `${live ? '' : ideaBox}
    <div class="admsec"><h3>🎮 Partie en cours ${inRoom ? `(code ${esc(code)})` : mode === 'solo' && st ? '(8 Américain contre les robots)' : ''}</h3>${!inRoom ? (mode === 'solo' && st ? `${live ? pauseBtn : ''}
      <div class="grid2"><div class="row"><label for="adms-chr">Chrono par tour</label><select id="adms-chr">${[0, 15, 30, 45, 60].map(x => `<option value="${x}" ${+settings.chrono === x ? 'selected' : ''}>${x ? x + ' s' : 'Sans'}</option>`).join('')}</select></div>
      <div class="row"><label for="adms-lvl">Niveau des robots</label><select id="adms-lvl">${[['easy', 'Débutant'], ['mid', 'Intermédiaire'], ['pro', 'Pro']].map(([k, n]) => `<option value="${k}" ${settings.level === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <label class="chk admchk"><input type="checkbox" id="adms-str" ${st.strict ? 'checked' : ''}> Pénalité de 2 cartes pour un coup interdit</label>
      <label class="chk admchk"><input type="checkbox" id="adms-help" ${settings.help ? 'checked' : ''}> Aide (cartes jouables en surbrillance)</label>
      <div class="admrow"><button class="go" data-adm="soloapply">✅ Appliquer maintenant</button><button class="go alt" data-adm="solorestart">🔁 Relancer la partie</button></div>` : '<p class="note">Rejoins ou crée une partie pour exclure un joueur, arrêter ou relancer.</p>') : `
      ${live ? pauseBtn : ''}
      ${pl.map(n => `<div class="admrow"><span>${esc(n)}</span><button class="go alt" data-admkick="${esc(n)}">Exclure</button></div>`).join('') || '<p class="note">Personne d’autre dans le salon.</p>'}
      <div class="admrow"><button class="go alt" data-adm="stop">⏹ Arrêter la partie</button><button class="go alt" data-adm="restart">🔁 Relancer</button></div>
      <div class="admrow"><input id="admann" maxlength="140" placeholder="Annonce à tout le salon"><button class="go alt" data-adm="announce">📢 Envoyer</button></div>
      ${g === 'emporio' && V.pl ? `<div class="admrow"><select id="admgw">${V.pl.map(p => `<option>${esc(p.n)}</option>`).join('')}</select><input id="admga" type="number" value="500" step="50" style="max-width:110px" aria-label="Écus"><button class="go alt" data-adm="give">💰 Donner des écus</button></div><p class="note">Un nombre négatif retire des écus.</p>` : ''}
      <div class="admrow"><button class="go alt" data-adm="cfgopen">⚙️ Modifier les réglages (temps, rôles, modes, thèmes…)</button></div>
      ${g === 'moon' || g === 'intrus' ? `<div class="admrow"><button class="go alt" data-adm="peek">👁 Voir les rôles</button></div>${admPeek ? admPeek.map(x => `<div class="admrow"><span>${x.a ? '' : '☠ '}${esc(x.n)}</span><b>${esc(x.r)}</b></div>`).join('') : ''}` : ''}`}</div>
    <div class="admsec"><h3>🧪 Mode test</h3><p class="note">Pour tester un jeu tout seul : il crée la partie en ligne et ajoute des joueurs test. Chaque joueur test s’ouvre dans un petit écran (onglets 🧪 en bas à droite) : touche un onglet pour jouer à sa place.</p>
      ${inRoom ? `<div class="admrow"><button class="go" data-adm="tbadd">➕ Ajouter un joueur test</button>${tbList.length ? '<button class="go alt" data-adm="tbclear">🧹 Retirer les joueurs test</button>' : ''}</div><p class="note">${tbList.length} joueur${tbList.length > 1 ? 's' : ''} test dans ce salon.</p>` : `
      <div class="grid2"><div class="row"><label for="tbgame">Jeu</label><select id="tbgame">${TB_GAMES.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div>
      <div class="row"><label for="tbn">Joueurs test</label><select id="tbn">${[1, 2, 3, 4, 5].map(x => `<option ${x === 3 ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
      <div class="admrow"><button class="go" data-adm="tbgo">🧪 Lancer le test</button></div>`}</div>
    ${live ? ideaBox : ''}
    <div class="admsec"><p class="note">Attention : sans vrai serveur, le site entier tourne dans les navigateurs. Les ordres admin sont signés et vérifiés, et les idées sont chiffrées, mais ce n’est pas une protection parfaite.</p><button class="go alt" data-adm="logout">Quitter le mode admin</button></div>`;
}
// Réglages en direct : le formulaire du salon, recopié dans le panneau admin
let admCfgOpen = false;
function admGame() { return (V && V.game) || (lastLobby && (lastLobby.game || lastLobby.va)) || curGame; }
function admFreeLobby() { const lp = $('#lobparty'); if (lp) { lp.innerHTML = ''; lp.dataset.g = ''; } }
function admCfgRender() {
  let w = document.getElementById('admcfgwrap');
  if (!w) { w = document.createElement('div'); w.id = 'admcfgwrap'; $('#admbody').after(w); }
  if (!admCfgOpen || !ADM || !(code && mode === 'net')) { w.innerHTML = ''; return; }
  const g = admGame(), cfg = (lastLobby && lastLobby.cfg) || {};
  let form = '';
  if (isP(g)) { admFreeLobby(); form = PARTY_UI[g].cfgHTML(); }
  else if (g === 'moon') form = `<div class="row"><label for="admmbots">Robots</label><select id="admmbots">${[...Array(18)].map((_, x) => `<option ${(+cfg.bots || 0) === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="row"><label for="admmdeb">Temps de débat</label><select id="admmdeb">${[60, 120, 180, 300].map(x => `<option value="${x}" ${+cfg.debate === x ? 'selected' : ''}>${x / 60} min</option>`).join('')}</select></div>
    <label class="chk"><input type="checkbox" id="admmrev" ${cfg.reveal !== false ? 'checked' : ''}> Révéler le rôle des morts</label>
    <label class="chk"><input type="checkbox" id="admmcomp" ${cfg.roles ? 'checked' : ''}> Choisir les rôles</label>
    <div class="row"><label for="admmtue">Tueurs</label><select id="admmtue">${[0, 1, 2, 3, 4].map(x => `<option value="${x}" ${(+cfg.tueurs || 0) === x ? 'selected' : ''}>${x || 'Auto'}</option>`).join('')}</select></div>
    <div class="ithemes">${MOPT.map(k => `<label class="ichip"><input type="checkbox" class="admmrole" value="${k}" ${!cfg.roles || cfg.roles.includes(k) ? 'checked' : ''}> ${esc(MROLES[k].n)}</label>`).join('')}</div>`;
  else form = `<div class="row"><label for="adm8bots">Robots</label><select id="adm8bots">${[...Array(6)].map((_, x) => `<option ${(+cfg.bots || 0) === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="row"><label for="adm8decks">Paquets</label><select id="adm8decks">${[1, 2].map(x => `<option value="${x}" ${(+cfg.decks || 1) === x ? 'selected' : ''}>${x} jeu${x > 1 ? 'x' : ''}</option>`).join('')}</select></div><div class="row"><label for="adm8chr">Chrono par tour</label><select id="adm8chr">${[0, 15, 30, 45, 60].map(x => `<option value="${x}" ${+cfg.chrono === x ? 'selected' : ''}>${x ? x + ' s' : 'Sans'}</option>`).join('')}</select></div>
    <div class="row"><label for="adm8lvl">Niveau des robots</label><select id="adm8lvl">${[['easy', 'Débutant'], ['mid', 'Intermédiaire'], ['pro', 'Pro']].map(([k, n]) => `<option value="${k}" ${cfg.level === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <label class="chk"><input type="checkbox" id="adm8str" ${cfg.strict !== false ? 'checked' : ''}> Pénalité pour coup interdit</label>`;
  w.innerHTML = `<div class="admsec"><h3>⚙️ Réglages en direct · ${esc(VNAME[g] || g || '')}</h3><div id="admcfgform">${form}</div>
    <div class="admrow"><button class="go" data-adm="cfgapply">✅ Appliquer maintenant</button><button class="go alt" data-adm="cfgclose">Fermer</button></div>
    <p class="note">Tout s’applique tout de suite, sans relancer. Si un réglage ne peut changer qu’à la prochaine manche (par exemple des rôles déjà distribués), un message te le dit.</p></div>`;
  if (isP(g) && PARTY_UI[g].fillCfg) PARTY_UI[g].fillCfg(cfg);
}
function admCfgRead() {
  const g = admGame();
  if (isP(g)) { admFreeLobby(); return PARTY_UI[g].readCfg(); }
  if (g === 'moon') { const o = { bots: +$('#admmbots').value, debate: +$('#admmdeb').value, reveal: $('#admmrev').checked }; if ($('#admmcomp').checked) { o.roles = [...document.querySelectorAll('.admmrole:checked')].map(x => x.value); o.tueurs = +$('#admmtue').value; } else o.roles = null; return o; }
  return { bots: +$('#adm8bots').value, decks: +$('#adm8decks').value, chrono: +$('#adm8chr').value, level: $('#adm8lvl').value, strict: $('#adm8str').checked };
}
function myName() { try { return netName(); } catch (e) { return ''; } }
function admOpen() { $('#admdlg').hidden = false; $('#admmsg').textContent = ''; admListenIdeas(); admRender(); }
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'admopen' || t.id === 'admopen2' || t.id === 'admtop' || t.id === 'pauseadm' || t.id === 'admbtn') return admOpen();
  if (t.id === 'pausego') return admSend({ cmd: 'resume' });
  if (t.id === 'admx') { $('#admdlg').hidden = true; admCfgOpen = false; admCfgRender(); return; }
  if (t.id === 'h-idea') { $('#ideadlg').hidden = false; $('#ideamsg').textContent = ''; setTimeout(() => $('#ideatxt').focus(), 50); return; }
  if (t.id === 'ideax') { $('#ideadlg').hidden = true; return; }
  if (t.id === 'ideasend') {
    const txt = clean($('#ideatxt').value.trim(), 600);
    if (txt.length < 3) { $('#ideamsg').textContent = 'Écris ton idée d’abord.'; return; }
    $('#ideamsg').textContent = 'Envoi…';
    ideaClient(async c => {
      if (!c) { $('#ideamsg').textContent = 'La boîte à idées n’est pas joignable pour le moment. Réessaie plus tard.'; return; }
      try {
        const s = await MajinAdmin.seal({ t: txt, n: clean(myName(), 22), at: Date.now() });
        c.publish(`${IDEA_TOPIC}/${randId()}`, JSON.stringify(s), { qos: 1, retain: true }, err => {
          $('#ideamsg').textContent = err ? 'L’envoi a échoué, réessaie.' : 'Merci ! Ton idée est bien partie chez Majin et Haz.';
          if (!err) $('#ideatxt').value = '';
        });
      } catch (er) { $('#ideamsg').textContent = 'Ton navigateur ne permet pas l’envoi (chiffrement indisponible).'; }
    });
    return;
  }
  if (t.dataset.admdel) { const id = t.dataset.admdel; ideaClient(c => { if (c) c.publish(`${IDEA_TOPIC}/${id}`, '', { qos: 1, retain: true }); }); admIdeas.delete(id); return admRender(); }
  if (t.dataset.admkick) return admSend({ cmd: 'kick', name: t.dataset.admkick });
  const a = t.dataset.adm; if (!a || !$('#admdlg').contains(t)) return;
  if (a === 'logout') { ADM = null; admIdeas.clear(); admPeek = null; admCfgOpen = false; admCfgRender(); try { sessionStorage.removeItem('majin-admin'); } catch (er) {} admShowBtn(); return admRender(); }
  if (['stop', 'restart', 'peek', 'pause', 'resume'].includes(a)) return admSend({ cmd: a });
  if (a === 'tbgo') { const g = $('#tbgame').value, n = +$('#tbn').value; $('#admdlg').hidden = true; return tbLaunch(g, n); }
  if (a === 'tbadd') { tbAdd(); return admRender(); }
  if (a === 'tbclear') { tbClear(); return admRender(); }
  if (a === 'announce') { const x = clean($('#admann').value.trim(), 140); if (x) { $('#admann').value = ''; admSend({ cmd: 'announce', text: x }); } return; }
  if (a === 'give') return admSend({ cmd: 'give', name: $('#admgw').value, amt: +$('#admga').value });
  if (a === 'soloapply' && mode === 'solo' && st) {
    settings.chrono = +$('#adms-chr').value; settings.level = $('#adms-lvl').value; settings.help = $('#adms-help').checked; saveSettings();
    st.strict = $('#adms-str').checked; st.players.forEach(p => { if (!p.human) p.lvl = settings.level; });
    hostAfter(); $('#admmsg').textContent = 'Réglages appliqués à la partie en cours.'; return;
  }
  if (a === 'solorestart' && mode === 'solo') { $('#admdlg').hidden = true; hostNew(); return; }
  if (a === 'cfgopen') { admCfgOpen = true; admCfgRender(); return $('#admcfgwrap').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); }
  if (a === 'cfgclose') { admCfgOpen = false; return admCfgRender(); }
  if (a === 'cfgapply') return admSend({ cmd: 'cfg', cfg: admCfgRead() });
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'admform') return;
  e.preventDefault();
  const c = $('#admcode').value; $('#admmsg').textContent = 'Vérification…';
  let s = null; try { s = await MajinAdmin.unlock(c); } catch (er) {}
  if (!s) { $('#admmsg').textContent = 'Code incorrect.'; return; }
  ADM = s; try { sessionStorage.setItem('majin-admin', JSON.stringify(s)); } catch (er) {}
  $('#admmsg').textContent = `Bienvenue ${s.who} !`; admShowBtn(); admListenIdeas(); admRender();
});
// Réponses de l'hôte aux ordres admin
function admOnMessage(m) {
  if (m.t === 'adminres') { $('#admmsg').textContent = clean(m.msg, 260); if (!$('#admdlg').hidden) return admRender(); toast(clean(m.msg, 260)); }
  if (m.t === 'adminpeek') { admPeek = (m.list || []).slice(0, 20).map(x => ({ n: clean(x.n, 22), r: clean(x.r, 60), a: x.a })); admRender(); }
}
admShowBtn(); if (ADM) setTimeout(admListenIdeas, 1500);
}
