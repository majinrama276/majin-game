// Moteur du jeu « 8 Américain Extrême » — logique pure, sans interface.
// L'état est un objet JSON simple : il pourra être réutilisé tel quel
// côté serveur (multijoueur en ligne) ou dans une application mobile.
const E = (() => {
  const SUITS = ['H', 'S', 'D', 'C'];
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SYM = { H: '♥', S: '♠', D: '♦', C: '♣' };
  const SUIT_NAME = { H: 'cœur', S: 'pique', D: 'carreau', C: 'trèfle' };
  const RANK_NAME = { A: 'As', J: 'Valet', Q: 'Dame', K: 'Roi', JK: 'Joker' };
  const BOT_NAMES = ['Lina', 'Karim', 'Sofia', 'Yanis', 'Nora'];

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const label = c => c.r === 'JK' ? 'Joker' : (RANK_NAME[c.r] || c.r) + ' ' + SYM[c.s];
  const handSize = (n, decks, variant) => {
    // Classique à 1 jeu (32 cartes) : moins de cartes à 5 et 6 joueurs pour garder une pioche
    if (variant === 'classic' && decks === 1 && n >= 5) return n === 5 ? 5 : 4;
    return (n === 2 ? [10, 15] : n === 3 ? [8, 12] : [6, 9])[decks - 1];
  };
  const CLASSIC = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const isQC = c => c.r === 'Q' && c.s === 'C';

  // Numéro de carte : paquet × 54 + couleur × 13 + valeur (52 et 53 : jokers)
  function makeDeck(decks, variant) {
    const d = [];
    for (let k = 0; k < decks; k++) {
      SUITS.forEach((s, si) => RANKS.forEach((r, ri) => {
        if (variant !== 'classic' || CLASSIC.includes(r)) d.push({ id: k * 54 + si * 13 + ri, r, s });
      }));
      if (variant !== 'classic') d.push({ id: k * 54 + 52, r: 'JK', s: null, j: 'R' }, { id: k * 54 + 53, r: 'JK', s: null, j: 'B' });
    }
    return shuffle(d);
  }

  function log(st, t) { st.log.push(t); if (st.log.length > 60) st.log.shift(); }
  const active = st => st.players.map((p, i) => i).filter(i => !st.players[i].out);

  function next(st, from, steps = 1) {
    const n = st.players.length; let i = from, c = 0, guard = 0;
    if (active(st).length === 0) return from;
    while (c < steps && guard++ < 100) { i = (i + st.dir + n) % n; if (!st.players[i].out) c++; }
    return i;
  }

  function draw(st, p, k) {
    let got = 0;
    for (let i = 0; i < k; i++) {
      if (!st.deck.length) {
        const top = st.discard.pop();
        st.deck = shuffle(st.discard); st.discard = top ? [top] : [];
        if (st.deck.length) log(st, 'La pioche est vide : la défausse est remélangée.');
      }
      if (!st.deck.length) break;
      st.players[p].hand.push(st.deck.pop()); got++;
    }
    return got;
  }

  function newGame(opts) {
    const n = opts.seats ? opts.seats.length : Math.max(2, Math.min(6, opts.players || 4));
    const decks = opts.decks === 2 ? 2 : 1;
    let players;
    if (opts.seats) players = opts.seats.map(s => ({ name: s.name, human: s.human, lvl: s.lvl }));
    else {
      players = [{ name: opts.name || 'Toi', human: true }];
      const names = shuffle(BOT_NAMES.slice());
      for (let i = 1; i < n; i++) players.push({ name: names[i - 1], human: false });
    }
    players.forEach(p => Object.assign(p, { hand: [], out: false, place: 0 }));
    const st = {
      players, decks, variant: opts.variant === 'classic' ? 'classic' : 'extreme', deck: makeDeck(decks, opts.variant), discard: [], suit: 'H', dir: 1, turn: 0,
      pending: null, phase: 'play', cont: null, give: null, finished: [], log: [], calls: [], seq: 0,
      strict: opts.strict !== false,
    };
    const k = handSize(n, decks, opts.variant);
    for (let r = 0; r < k; r++) for (let p = 0; p < n; p++) draw(st, p, 1);
    // La Dame de cœur commence, sinon ses sœurs dans l'ordre ♠ ♦ ♣
    let started = false;
    for (const s of SUITS) {
      const holder = players.findIndex(p => p.hand.some(c => c.r === 'Q' && c.s === s));
      if (holder < 0) continue;
      const hand = players[holder].hand, idx = hand.findIndex(c => c.r === 'Q' && c.s === s);
      st.discard.push(hand.splice(idx, 1)[0]); st.suit = s;
      log(st, `${players[holder].name} commence avec la Dame ${SYM[s]}.`);
      st.turn = next(st, holder); started = true; break;
    }
    if (!started) {
      let k = st.deck.findIndex(c => ['2', '6', '9', 'K'].includes(c.r));
      if (k < 0) k = st.deck.findIndex(c => c.s);
      const c = st.deck.splice(k, 1)[0]; st.discard.push(c); st.suit = c.s; st.turn = Math.floor(Math.random() * n);
      log(st, `Personne n'a de Dame : on retourne ${label(c)}.`);
    }
    return st;
  }

  const top = st => st.discard[st.discard.length - 1];
  // Une carte se retrouve à partir de son numéro (utile pour le jeu en ligne)
  function cardOf(id) {
    const i = id % 54;
    if (i >= 52) return { id, r: 'JK', s: null, j: i === 52 ? 'R' : 'B' };
    return { id, r: RANKS[i % 13], s: SUITS[Math.floor(i / 13)] };
  }

  function canStart(st, c) {
    const pd = st.pending;
    if (pd) {
      if (pd.t === 'ace') return c.r === 'A' || c.r === 'JK' || c.r === '8';
      if (pd.t === 'joker') return c.r === 'JK' || c.r === '8';
      return c.r === '8'; // Dame de trèfle : seul le 8 contre
    }
    if (c.r === '8' || c.r === 'JK') return true;
    const t = top(st);
    if (c.s === st.suit) return true;
    if (t && c.r === t.r) return true; // même valeur : toujours permis (Dame sur Dame, Roi sur Roi)
    // Mélange Dame/Roi (Roi sur Dame ou Dame sur Roi d'une autre couleur) : seulement en Extrême
    if (t && st.variant !== 'classic' && 'QK'.includes(t.r) && 'QK'.includes(c.r) && c.r.length === 1) return true;
    return false;
  }

  // Renvoie un message d'erreur, ou null si le coup est valide
  function checkSet(st, p, ids) {
    const hand = st.players[p].hand;
    const cards = ids.map(id => hand.find(c => c.id === id));
    if (!cards.length || cards.some(c => !c)) return 'Choisis au moins une carte.';
    if (st.variant === 'classic' && cards.length > 1) return 'En Classique, on pose une seule carte à la fois (pas de doubles).';
    if (cards.some(c => c.r !== cards[0].r)) return 'On ne peut poser ensemble que des cartes de même valeur.';
    if (!canStart(st, cards[0])) return st.pending ? 'Tu dois contrer ou prendre les cartes.' : `${label(cards[0])} ne peut pas être posé ici.`;
    if (cards[0].r === '8' && cards.length === hand.length) return 'On ne finit jamais avec un 8.';
    return null;
  }

  function play(st, p, ids) {
    const err = checkSet(st, p, ids);
    if (err) return err;
    const pl = st.players[p];
    const cards = ids.map(id => pl.hand.find(c => c.id === id));
    pl.hand = pl.hand.filter(c => !ids.includes(c.id));
    if (pl.lacks) pl.lacks = pl.lacks.filter(x => !cards.some(c => c.s === x));
    st.discard.push(...cards);
    const r = cards[0].r, n = cards.length, last = cards[n - 1];
    log(st, `${pl.name} pose ${cards.map(label).join(', ')}.`);
    st.seq++;
    let skip = 0;
    if (r === 'A') st.pending = { t: 'ace', n: (st.pending ? st.pending.n : 0) + 2 * n };
    else if (r === 'JK') st.pending = { t: 'joker', n: (st.pending ? st.pending.n : 0) + 4 * n };
    else if (r === '8') { if (st.pending) log(st, `Le 8 contre les +${st.pending.n} !`); st.pending = null; }
    if (r !== 'JK' && r !== '8') st.suit = last.s;
    const qc = cards.filter(isQC).length;
    if (qc) st.pending = { t: 'qc', n: 3 * qc };
    const duo = active(st).length === 2;
    if (r === '7') skip = duo ? 0 : n;
    if (r === 'J' && n % 2 && active(st).length > 2) { st.dir *= -1; log(st, 'Le sens du jeu change.'); }
    // À deux joueurs, le Valet fait rejouer (comme le 7, qui saute l'autre joueur)
    const replay = r === '10' || (duo && (r === 'J' || r === '7'));
    const cont = { p, skip, replay, rank: r };
    if (!pl.hand.length) return finishTurn(st, cont);
    const rot = cards.filter(c => c.r === '3' && c.s === 'H').length;
    for (let i = 0; i < rot; i++) rotate(st);
    if (r === '8') { st.phase = 'suit'; st.cont = cont; return null; }
    if (r === '5') {
      const others = active(st).filter(i => i !== p);
      st.phase = 'give'; st.cont = cont;
      st.give = { from: p, n: Math.min(n, pl.hand.length), to: n >= 2 ? others[Math.floor(Math.random() * others.length)] : null };
      if (st.give.to !== null) log(st, `Deux 5 ou plus : ${st.players[st.give.to].name} est tiré au sort pour recevoir les cartes.`);
      return null;
    }
    return finishTurn(st, cont);
  }

  // 3 de cœur : chaque joueur passe son jeu au joueur à sa gauche
  function rotate(st) {
    const a = active(st);
    if (a.length < 2) return;
    const hands = a.map(i => st.players[i].hand);
    st.players.forEach(p => { p.lacks = []; });
    a.forEach((pi, k) => { st.players[pi].hand = hands[(k - 1 + a.length) % a.length]; });
    log(st, 'Rotation ! Chacun passe son jeu au joueur à sa gauche.');
  }

  function chooseSuit(st, s) {
    if (st.phase !== 'suit') return 'Pas de couleur à choisir.';
    st.suit = s; log(st, `${st.players[st.cont.p].name} demande du ${SUIT_NAME[s]} ${SYM[s]}.`);
    return finishTurn(st, st.cont);
  }

  function give(st, to, ids) {
    const g = st.give;
    if (st.phase !== 'give') return 'Rien à donner.';
    if (to === g.from || st.players[to].out) return 'Choisis un autre joueur.';
    if (g.to !== null && to !== g.to) return 'Le receveur a été tiré au sort.';
    if (ids.length !== g.n) return `Choisis ${g.n} carte(s) à donner.`;
    const from = st.players[g.from];
    const cards = ids.map(id => from.hand.find(c => c.id === id));
    if (cards.some(c => !c)) return 'Carte introuvable.';
    from.hand = from.hand.filter(c => !ids.includes(c.id));
    st.players[to].hand.push(...cards);
    log(st, `${from.name} donne ${g.n} carte${g.n > 1 ? 's' : ''} à ${st.players[to].name}.`);
    st.give = null;
    return finishTurn(st, st.cont);
  }

  function finishTurn(st, cont) {
    st.phase = 'play'; st.cont = null;
    const p = cont.p, pl = st.players[p];
    st.calls = [];
    if (!pl.hand.length) goOut(st, p);
    else {
      if (cont.rank === '4') st.calls.push({ p, t: '4' });
      if (pl.hand.length === 1) st.calls.push({ p, t: 'carte' });
    }
    if (st.phase === 'over') return null;
    if (cont.replay && !pl.out) { st.turn = p; st.replayTurn = true; log(st, `${pl.name} rejoue.`); }
    else { st.turn = next(st, p, 1 + cont.skip); st.replayTurn = false; if (cont.skip) log(st, `${cont.skip} joueur${cont.skip > 1 ? 's sautent leur' : ' saute son'} tour.`); }
    return null;
  }

  function goOut(st, p) {
    const pl = st.players[p];
    pl.out = true; st.finished.push(p); pl.place = st.finished.length;
    log(st, `${pl.name} n'a plus de cartes : ${pl.place === 1 ? 'victoire !' : pl.place + 'e place.'} Tout le monde pioche une carte.`);
    for (const i of active(st)) draw(st, i, 1);
    const a = active(st);
    if (a.length <= 1) {
      if (a.length) { const l = st.players[a[0]]; l.out = true; st.finished.push(a[0]); l.place = st.finished.length; log(st, `${l.name} termine dernier.`); }
      st.phase = 'over'; st.pending = null;
    }
  }

  // Le joueur ne joue pas : il prend la pénalité en cours ou pioche une carte, puis passe
  function pass(st, p) {
    const pl = st.players[p];
    if (st.pending) {
      const got = draw(st, p, st.pending.n);
      log(st, `${pl.name} prend ${got} carte${got > 1 ? 's' : ''}.`);
      st.pending = null;
    } else {
      // On retient qu'il n'avait pas la couleur demandée (mémoire des robots « pro »)
      pl.lacks = (pl.lacks || []).filter(x => x !== st.suit).concat(st.suit);
      draw(st, p, 1); log(st, `${pl.name} pioche.`);
    }
    st.calls = []; st.replayTurn = false; st.seq++;
    st.turn = next(st, p);
    return null;
  }

  function penalty(st, p, k, why) {
    const got = draw(st, p, k);
    log(st, `${st.players[p].name} ${why} : pioche ${got} carte${got > 1 ? 's' : ''}.`);
    st.seq++;
  }

  // Ajoute un robot en cours de partie, avec une main normale
  function add(st, name, lvl) {
    st.players.push({ name, human: false, lvl, hand: [], out: false, place: 0 });
    draw(st, st.players.length - 1, handSize(st.players.length, st.decks, st.variant));
    log(st, `${name} rejoint la table.`);
  }
  // Passe à deux paquets en cours de partie : le second est mélangé à la pioche
  function addDeck(st) {
    if (st.decks === 2) return;
    st.decks = 2; st.deck.push(...makeDeck(2, st.variant).filter(c => c.id >= 54)); shuffle(st.deck);
    log(st, 'Un second paquet est mélangé à la pioche.');
  }
  // Retire un joueur exclu : ses cartes retournent dans la pioche, son tour passe au suivant, les numéros se décalent
  function remove(st, i) {
    const p = st.players[i], less = x => x > i ? x - 1 : x;
    if (st.cont && st.cont.p === i) { st.phase = 'play'; st.cont = null; st.give = null; st.turn = i; }
    if (st.give && st.give.to === i) st.give.to = null; // le donneur choisit quelqu'un d'autre
    if (st.phase === 'play' && st.turn === i && !p.out) { p.out = true; st.turn = next(st, i); st.replayTurn = false; }
    st.deck.push(...p.hand); shuffle(st.deck);
    st.players.splice(i, 1);
    st.turn = less(st.turn);
    if (st.cont) st.cont.p = less(st.cont.p);
    if (st.give) { st.give.from = less(st.give.from); if (st.give.to !== null) st.give.to = less(st.give.to); }
    st.calls = st.calls.filter(c => c.p !== i).map(c => Object.assign(c, { p: less(c.p) }));
    st.finished = st.finished.filter(x => x !== i).map(less);
    st.finished.forEach((x, k) => { st.players[x].place = k + 1; });
    st.seq++;
    log(st, `${p.name} quitte la table : ses cartes retournent dans la pioche.`);
    const a = active(st);
    if (a.length <= 1) {
      if (a.length) { const l = st.players[a[0]]; l.out = true; st.finished.push(a[0]); l.place = st.finished.length; }
      st.phase = 'over'; st.pending = null; st.cont = null; st.give = null;
    }
  }

  // ---------- Joueurs automatiques ----------
  function suitPref(hand) {
    const cnt = { H: 0, S: 0, D: 0, C: 0 };
    hand.forEach(c => { if (c.s && c.r !== '8') cnt[c.s]++; });
    return SUITS.slice().sort((a, b) => cnt[b] - cnt[a]);
  }

  // Niveaux : 'easy' (débutant), 'mid' (intermédiaire), 'pro'
  const PRO = { block: 1, kill: 1, flex: 1 };
  const lvlOf = (st, p) => st.players[p].lvl || st.level || 'mid';

  function botPlan(st, p) {
    const lvl = lvlOf(st, p);
    const hand = st.players[p].hand;
    const byRank = {};
    hand.forEach(c => (byRank[c.r] = byRank[c.r] || []).push(c));
    const nx = next(st, p), nxCount = st.players[nx].hand.length;
    const duo = active(st).length === 2;
    const minOpp = Math.min(...active(st).filter(i => i !== p).map(i => st.players[i].hand.length));
    const prev = (() => { const a = active(st); const k = a.indexOf(p); return a[(k - 1 + a.length) % a.length]; })();
    const options = [];
    for (const r in byRank) {
      const group = byRank[r];
      const first = group.find(c => canStart(st, c));
      if (!first) continue;
      let set = r === '8' || st.variant === 'classic' ? [first] : [first, ...group.filter(c => c !== first)];
      if (r === '8' && hand.length === 1) continue;
      const rest = hand.filter(c => !set.includes(c));
      let sc = set.length * 10;
      if (st.pending) sc += r === 'A' ? 30 : r === 'JK' ? 20 : 10;
      else {
        if (r === '8') sc -= 35;
        if (r === 'JK') sc += nxCount <= 3 ? 12 : -8;
        if (r === 'A') sc += nxCount <= 3 ? 8 : 2;
        if (r === '10' || (duo && (r === 'J' || r === '7'))) sc += 6;
        if (r === '7' || r === 'Q' && set.some(isQC)) sc += nxCount <= 3 ? 8 : 3;
        if (r === '5') sc += 4;
        if (lvl === 'pro') {
          const F = st.flags || PRO;
          const last = set[set.length - 1], suitAfter = last.s || st.suit;
          if (F.keep && (r === 'JK' || r === 'A') && nxCount > 3) sc -= 10;
          if (F.kill && r === 'JK' && nxCount <= 2) sc += 20;
          if (F.kill && (r === '7' || set.some(isQC)) && nxCount <= 2) sc += 15;
          if (F.suit) sc += 3 * rest.filter(c => c.s === suitAfter && c.r !== '8').length;
          if (F.flex) sc += 4 * rest.filter(c => c.s === suitAfter || c.r === last.r || c.r === '8' || c.r === 'JK').length;
          if (F.five && r === '5') sc += minOpp <= 2 ? -6 : 6;
          if (F.jack && r === 'J' && !duo) sc += nxCount <= 2 ? 10 : 0;
          if (F.big) sc += set.length > 1 ? 8 * (set.length - 1) : 0;
          if (F.eight && r === '8' && rest.length > 2) sc -= 10;
          const nl = st.players[nx].lacks || [];
          if (F.block && r !== '8' && r !== 'JK' && nl.includes(suitAfter)) sc += 8;
        }
      }
      if (set.some(c => c.r === '3' && c.s === 'H')) sc += (st.players[prev].hand.length < rest.length ? 25 : -25);
      if (rest.length && rest.every(c => c.r === '8')) sc -= 40;
      if (r !== '8' && r !== 'JK' && set.length > 1) {
        let pref = suitPref(rest);
        if (lvl === 'pro') { const nl = st.players[nx].lacks || []; pref = pref.slice().sort((a, b) => nl.includes(b) - nl.includes(a)); }
        const others = set.slice(1).sort((a, b) => pref.indexOf(b.s) - pref.indexOf(a.s));
        set = [set[0], ...others];
      }
      options.push({ sc, ids: set.map(c => c.id) });
    }
    if (!options.length) return null;
    if (lvl === 'easy') {
      // Débutant : joue au hasard et oublie parfois de jouer
      if (Math.random() < (st.pending ? 0.3 : 0.2)) return null;
      const o = options[Math.floor(Math.random() * options.length)];
      return o;
    }
    return options.sort((a, b) => b.sc - a.sc)[0];
  }

  function botGive(st) {
    const g = st.give, hand = st.players[g.from].hand;
    const val = c => c.r === '8' ? 9 : c.r === 'JK' ? 8 : c.r === 'A' ? 6 : ['10', '7', '5'].includes(c.r) ? 4 : 0;
    const easy = lvlOf(st, g.from) === 'easy';
    const ids = (easy ? shuffle(hand.slice()) : hand.slice().sort((a, b) => val(a) - val(b))).slice(0, g.n).map(c => c.id);
    let to = g.to;
    if (to === null) to = active(st).filter(i => i !== g.from).sort((a, b) => st.players[a].hand.length - st.players[b].hand.length)[0];
    return { to, ids };
  }

  // Un pas complet d'un joueur automatique
  function botStep(st) {
    const p = st.turn;
    if (st.phase === 'suit') {
      const q = st.cont.p, pref = suitPref(st.players[q].hand);
      if (lvlOf(st, q) === 'pro') {
        const cnt = s => st.players[q].hand.filter(c => c.s === s && c.r !== '8').length;
        const nl = st.players[next(st, q)].lacks || [];
        const block = pref.find(s => nl.includes(s) && cnt(s) > 0);
        if (block) return chooseSuit(st, block);
      }
      return chooseSuit(st, pref[0]);
    }
    if (st.phase === 'give') { const g = botGive(st); return give(st, g.to, g.ids); }
    const plan = botPlan(st, p);
    if (plan) return play(st, p, plan.ids);
    return pass(st, p);
  }

  return { lvlOf, BOT_NAMES, cardOf, SUITS, SYM, SUIT_NAME, label, newGame, canStart, checkSet, play, chooseSuit, give, pass, penalty, remove, add, addDeck, botStep, botGive, next, active, top };
})();
if (typeof module !== 'undefined') module.exports = E;
