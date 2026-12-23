// Majin Game · L'Intrus : chacun reçoit un mot secret, les imposteurs ont un mot voisin.
(function (P) {
const { now, clean, shuffle, pick, norm, less, dropIn, dropKey } = P.util;
const PAIRS = [
  ['Chat', 'Chien'], ['Pizza', 'Burger'], ['Plage', 'Piscine'], ['Avion', 'Hélicoptère'], ['Café', 'Thé'], ['Football', 'Rugby'],
  ['Guitare', 'Violon'], ['Pomme', 'Poire'], ['Soleil', 'Lune'], ['Montagne', 'Colline'], ['Train', 'Métro'], ['Lion', 'Tigre'],
  ['Neige', 'Glace'], ['Livre', 'Magazine'], ['Cinéma', 'Théâtre'], ['Docteur', 'Infirmier'], ['Vélo', 'Trottinette'], ['Croissant', 'Pain au chocolat'],
  ['Mer', 'Océan'], ['Fourchette', 'Cuillère'], ['Téléphone', 'Tablette'], ['Requin', 'Dauphin'], ['Château', 'Palais'], ['Pluie', 'Orage'],
  ['Banane', 'Mangue'], ['Basket', 'Volley'], ['Chocolat', 'Caramel'], ['Pirate', 'Corsaire'], ['Prison', 'Commissariat'], ['Fromage', 'Yaourt'],
  ['Mariage', 'Anniversaire'], ['Noël', 'Nouvel An'], ['Vampire', 'Zombie'], ['Sorcière', 'Fée'], ['Robot', 'Cyborg'], ['Fusée', 'Satellite'],
  ['Hôpital', 'Pharmacie'], ['École', 'Université'], ['Boulanger', 'Pâtissier'], ['Taxi', 'Bus'], ['Forêt', 'Jungle'], ['Désert', 'Savane'],
  ['Ski', 'Snowboard'], ['Tennis', 'Badminton'], ['Piano', 'Orgue'], ['Rap', 'Rock'], ['Netflix', 'YouTube'], ['Instagram', 'TikTok'],
  ['Moustache', 'Barbe'], ['Lunettes', 'Lentilles'], ['Chapeau', 'Casquette'], ['Chaussette', 'Chaussure'], ['Pyjama', 'Peignoir'], ['Parapluie', 'Imperméable'],
  ['Crêpe', 'Gaufre'], ['Sushi', 'Maki'], ['Kebab', 'Tacos'], ['Frites', 'Chips'], ['Glace', 'Sorbet'], ['Jus d’orange', 'Limonade'],
  ['Abeille', 'Guêpe'], ['Papillon', 'Libellule'], ['Cheval', 'Âne'], ['Vache', 'Chèvre'], ['Poule', 'Canard'], ['Serpent', 'Lézard'],
  ['Pompier', 'Policier'], ['Professeur', 'Directeur'], ['Chanteur', 'Danseur'], ['Footballeur', 'Basketteur'], ['Président', 'Roi'], ['Magicien', 'Clown'],
  ['Paris', 'Londres'], ['Marseille', 'Lyon'], ['Maroc', 'Algérie'], ['Espagne', 'Portugal'], ['New York', 'Los Angeles'], ['Japon', 'Chine'],
  ['Lit', 'Canapé'], ['Douche', 'Baignoire'], ['Frigo', 'Congélateur'], ['Four', 'Micro-ondes'], ['Lampe', 'Bougie'], ['Fenêtre', 'Porte'],
  ['Stylo', 'Crayon'], ['Cahier', 'Classeur'], ['Ciseaux', 'Couteau'], ['Clé', 'Cadenas'], ['Montre', 'Horloge'], ['Sac à dos', 'Valise'],
  ['Voiture', 'Moto'], ['Bateau', 'Sous-marin'], ['Camion', 'Tracteur'], ['Ambulance', 'Camion de pompiers'], ['Parking', 'Garage'], ['Autoroute', 'Route'],
  ['Mario', 'Sonic'], ['Fortnite', 'Minecraft'], ['PlayStation', 'Xbox'], ['Manette', 'Clavier'], ['Wi-Fi', 'Bluetooth'], ['Ordinateur', 'Console'],
  ['Halloween', 'Carnaval'], ['Vacances', 'Week-end'], ['Camping', 'Hôtel'], ['Restaurant', 'Fast-food'], ['Supermarché', 'Marché'], ['Banque', 'Distributeur'],
  ['Médaille', 'Coupe'], ['Arbitre', 'Entraîneur'], ['Stade', 'Gymnase'], ['Boxe', 'Karaté'], ['Natation', 'Plongée'], ['Course', 'Marathon'],
  ['Rêve', 'Cauchemar'], ['Fantôme', 'Esprit'], ['Ange', 'Démon'], ['Dragon', 'Dinosaure'], ['Licorne', 'Pégase'], ['Trésor', 'Coffre-fort'],
  ['Miel', 'Confiture'], ['Sel', 'Poivre'], ['Ketchup', 'Mayonnaise'], ['Beurre', 'Margarine'], ['Riz', 'Pâtes'], ['Soupe', 'Salade'],
];
const ROLE = { civil: 'Civil', imp: 'Imposteur', fant: 'Mister White' };

class IntrusRoom extends P.PartyRoom {
  get chain() { return true; }
  constructor(code) { super(code, 'intrus'); }
  get min() { return 3; }
  get max() { return 12; }
  get minMsg() { return 'Il faut au moins 3 joueurs pour L’Intrus.'; }
  cleanCfg(c) {
    const TH = P.INTRUS_THEMES || {}, th = Array.isArray(c.themes) ? c.themes.filter(k => TH[k]).slice(0, 20) : [];
    return { clue: [20, 30, 45, 60].includes(+c.clue) ? +c.clue : 30, fant: c.fant !== false, know: !!c.know, choice: c.choice !== false, imp: [0, 1, 2, 3, 4].includes(+c.imp) ? +c.imp : 0, themes: th.length ? [...new Set(th)] : Object.keys(TH) };
  }
  // Une paire de mots prise dans les thèmes choisis, sans répéter les dernières
  pickPair() {
    const TH = P.INTRUS_THEMES || {}, keys = (this.cfg.themes || []).filter(k => TH[k]);
    let pool = keys.length ? keys.flatMap(k => TH[k].p.map(x => [k, x])) : PAIRS.map(x => ['culture', x]);
    this.usedPairs = this.usedPairs || new Set();
    let fresh = pool.filter(([, x]) => !this.usedPairs.has(x.join('|')));
    if (!fresh.length) { this.usedPairs.clear(); fresh = pool; }
    const [k, x] = pick(fresh); this.usedPairs.add(x.join('|'));
    return { theme: TH[k] ? TH[k].n : '', pair: x };
  }
  begin() {
    const st = this.st, n = this.seats.length;
    const fant = this.cfg.fant && n >= 5 ? 1 : 0, auto = n <= 6 ? 1 : n <= 9 ? 2 : 3;
    // Nombre d'Imposteurs choisi au salon (il reste toujours plus de Civils que d'intrus)
    const imp = Math.max(1, Math.min(this.cfg.imp || auto, Math.floor((n - 1) / 2) - fant));
    const roles = shuffle([...Array(imp).fill('imp'), ...Array(fant).fill('fant'), ...Array(n - imp - fant).fill('civil')]);
    const pp = this.pickPair(), pair = shuffle(pp.pair.slice());
    st.theme = pp.theme;
    Object.assign(st, { roles, words: { civil: pair[0], imp: pair[1] }, alive: roles.map(() => true), round: 0, clues: [], votes: {}, cands: null, revote: false, winner: null, out: -1, start: Math.floor(Math.random() * n), extra: 0, wish: {}, tried: false });
    if (this.cfg.imp > imp) this.say(`À ${n} joueurs, ${imp} Imposteur${imp > 1 ? 's' : ''} au maximum (il faut plus de Civils que d’intrus) : la partie se joue avec ${imp}.`);
    this.say('Chacun a reçu son mot secret. Attention, certains ont un mot différent…');
    this.newRound();
  }
  alive() { return this.st.alive.map((a, i) => a ? i : -1).filter(i => i >= 0); }
  newRound() {
    const st = this.st, n = this.seats.length;
    st.round++;
    let order = [];
    for (let k = 0; k < n; k++) { const i = (st.start + st.round - 1 + k) % n; if (st.alive[i]) order.push(i); }
    // Mister White ne commence jamais
    while (st.roles[order[0]] === 'fant' && order.length > 1) order.push(order.shift());
    st.order = order; st.ti = 0; st.clues.push(order.map(p => ({ p, w: null })));
    st.phase = 'clue'; st.deadline = now() + this.cfg.clue * 1000;
    this.say(`Manche ${st.round} : chacun donne un indice, à tour de rôle.`);
  }
  turn() { const st = this.st; return st.phase === 'clue' ? st.order[st.ti] : -1; }
  giveClue(p, w) {
    const st = this.st, row = st.clues[st.clues.length - 1];
    row[st.ti].w = w;
    st.ti++;
    if (st.ti >= st.order.length) this.afterClues();
    else st.deadline = now() + this.cfg.clue * 1000;
  }
  // Fin du tour d'indices : on vote tout de suite, ou on choisit ensemble (voter ou refaire un tour)
  afterClues() {
    const st = this.st;
    if (!this.cfg.choice || st.extra >= 2) { st.extra = 0; return this.startVote(this.alive(), false); }
    st.phase = 'choice'; st.wish = {}; st.deadline = now() + 20000;
    this.say('Tour terminé : on vote maintenant, ou on refait un tour d’indices ?');
  }
  // Retire un joueur éliminé en plein tour (Mister White qui a raté son mot)
  dropOut(p) {
    const st = this.st;
    if (st.phase === 'clue') {
      const row = st.clues[st.clues.length - 1], k = st.order.indexOf(p);
      if (k === st.ti) return this.giveClue(p, '✖');
      if (k > st.ti) { st.order.splice(k, 1); row.splice(k, 1); }
      if (st.ti >= st.order.length) this.afterClues();
    } else if (st.phase === 'vote') {
      for (const k in st.votes) if (st.votes[k] === p) delete st.votes[k];
      delete st.votes[p]; st.cands = st.cands.filter(i => i !== p);
      if (st.cands.length < 2) return this.newRound();
      if (this.alive().every(i => st.votes[i] != null || !st.cands.some(c => c !== i))) this.endVote();
    } else if (st.phase === 'choice') {
      delete st.wish[p];
      if (this.alive().every(i => st.wish[i])) this.endChoice();
    }
  }
  endChoice() {
    const st = this.st, w = Object.values(st.wish), more = w.filter(x => x === 'more').length;
    if (more > w.length - more && more > 0) { st.extra++; this.say('La majorité veut un tour de plus pour réfléchir.'); return this.newRound(true); }
    st.extra = 0; this.startVote(this.alive(), false);
  }
  startVote(cands, revote) {
    const st = this.st;
    st.phase = 'vote'; st.votes = {}; st.cands = cands; st.revote = revote; st.deadline = now() + 60000;
    this.say(revote ? 'Égalité ! Nouveau vote entre les ex aequo.' : 'Place au vote : qui est l’intrus ?');
  }
  endVote() {
    const st = this.st, t = {};
    for (const c of Object.values(st.votes)) t[c] = (t[c] || 0) + 1;
    const max = Math.max(0, ...Object.values(t)), top = Object.keys(t).filter(k => t[k] === max).map(Number);
    if (top.length !== 1) {
      if (top.length > 1 && !st.revote) return this.startVote(top, true);
      this.say(top.length ? 'Encore une égalité : personne n’est éliminé.' : 'Personne n’a voté.');
      return this.newRound();
    }
    this.eliminate(top[0]);
  }
  eliminate(i) {
    const st = this.st;
    st.alive[i] = false; st.out = i;
    this.say(`${this.name(i)} est éliminé : c’était ${st.roles[i] === 'imp' ? 'un Imposteur' : st.roles[i] === 'fant' ? 'Mister White' : 'un Civil'}.`);
    if (st.roles[i] === 'fant' && !st.tried) { st.phase = 'guess'; st.deadline = now() + 40000; this.say(`${this.name(i)} a une dernière chance : deviner le mot des Civils.`); return; }
    this.checkWin() || this.newRound();
  }
  checkWin() {
    const st = this.st, al = this.alive();
    const bad = al.filter(i => st.roles[i] !== 'civil').length, good = al.length - bad;
    if (bad === 0) return this.end('civil');
    if (good <= 1) return this.end('intrus');
    return false;
  }
  end(w) {
    const st = this.st;
    st.winner = w;
    st.roles.forEach((r, i) => {
      if (w === 'civil' && r === 'civil') this.addScore(i, 2);
      if (w === 'intrus' && r === 'imp') this.addScore(i, 10);
      if (w === 'intrus' && r === 'fant' && st.alive[i]) this.addScore(i, 6);
      if (w === 'fant' && r === 'fant') this.addScore(i, 12);
    });
    this.say({ civil: 'Tous les intrus sont démasqués : les Civils gagnent !', intrus: 'Les intrus ont tenu jusqu’au bout : ils gagnent !', fant: 'Mister White a trouvé le mot : il gagne seul !' }[w]);
    this.say(`Le mot des Civils était « ${st.words.civil} », celui des Imposteurs « ${st.words.imp} ».`);
    this.finish();
    return true;
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase === 'over' || p < 0 || !a) return;
    if (st.phase === 'clue' && a.a === 'clue' && this.turn() === p) {
      const w = clean(a.w, 30);
      if (!w) return;
      const mine = st.roles[p] === 'imp' ? st.words.imp : st.roles[p] === 'civil' ? st.words.civil : '';
      if (mine && norm(w) === norm(mine)) return;
      this.giveClue(p, w);
    } else if (st.phase === 'vote' && a.a === 'vote' && st.alive[p] && st.votes[p] == null) {
      const t = Number(a.id);
      if (!st.cands.includes(t) || t === p) return;
      st.votes[p] = t;
      if (this.alive().every(i => st.votes[i] != null || !st.cands.some(c => c !== i))) this.endVote();
    } else if (st.phase === 'choice' && a.a === 'wish' && st.alive[p] && ['vote', 'more'].includes(a.w)) {
      st.wish[p] = a.w;
      if (this.alive().every(i => st.wish[i])) this.endChoice();
    } else if (a.a === 'bluff' && st.roles[p] === 'fant' && st.alive[p] && !st.tried && ['clue', 'choice', 'vote'].includes(st.phase)) {
      // Mister White tente le mot à tout moment (une seule fois) : s'il se trompe, il est éliminé
      const w = clean(a.w, 40);
      if (!w) return;
      st.tried = true;
      this.say(`${this.name(p)} se dévoile : c’est Mister White ! Il propose « ${w} ».`);
      if (norm(w) === norm(st.words.civil)) return void (this.end('fant'), this.after());
      this.say('Raté ! Mister White est éliminé.');
      st.alive[p] = false; st.out = p;
      if (!this.checkWin()) this.dropOut(p);
    } else if (st.phase === 'guess' && a.a === 'guess' && st.out === p) {
      const w = clean(a.w, 40);
      if (!w) return;
      this.say(`${this.name(p)} propose « ${w} ».`);
      if (norm(w) === norm(st.words.civil)) return void this.end('fant');
      this.say('Raté !');
      this.checkWin() || this.newRound();
    } else return;
    this.after();
  }
  get minLive() { return 2; }
  clockKey() { return this.st.phase === 'clue' ? 'clue' : null; }
  // Rôles, thèmes ou nombre d'Imposteurs changés : on redistribue si aucun indice n'est encore donné, sinon à la manche suivante
  applyCfg(before) {
    const st = this.st, diff = ['imp', 'fant', 'themes'].some(k => JSON.stringify(before[k]) !== JSON.stringify(this.cfg[k]));
    if (!diff || st.round !== 1 || st.phase !== 'clue' || st.ti > 0) return;
    this.begin(); this.redealt = true;
    this.say('Réglages changés : nouveaux mots et nouveaux rôles.');
  }
  dropSeat(i) {
    const st = this.st;
    if (st.alive[i]) {
      this.say(`${this.name(i)} quitte la table : c’était ${st.roles[i] === 'imp' ? 'un Imposteur' : st.roles[i] === 'fant' ? 'Mister White' : 'un Civil'}.`);
      st.alive[i] = false;
      if (this.checkWin()) return;
      this.dropOut(i);
    } else if (st.phase === 'guess' && st.out === i) { if (this.checkWin()) return; this.newRound(); }
    if (st.phase === 'over') return;
    const k = st.order.indexOf(i);
    if (k >= 0) { st.order.splice(k, 1); if (k < st.ti) st.ti--; }
    this.seats.splice(i, 1); st.roles.splice(i, 1); st.alive.splice(i, 1);
    st.order = st.order.map(x => less(x, i));
    st.clues = st.clues.map(r => r.filter(c => c.p !== i).map(c => ({ p: less(c.p, i), w: c.w })));
    st.votes = Object.fromEntries(Object.entries(dropKey(st.votes, i)).map(([a, b]) => [a, less(b, i)]));
    st.wish = dropKey(st.wish, i);
    if (st.cands) st.cands = dropIn(st.cands, i);
    st.out = st.out === i ? -1 : less(st.out, i); st.start = less(st.start, i);
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'clue') { this.say(`${this.name(this.turn())} n’a rien dit à temps.`); this.giveClue(this.turn(), '…'); }
    else if (st.phase === 'vote') this.endVote();
    else if (st.phase === 'choice') this.endChoice();
    else if (st.phase === 'guess') { this.say('Mister White n’a rien proposé.'); this.checkWin() || this.newRound(); }
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat), over = st.phase === 'over';
    v.round = st.round; v.theme = st.theme || ''; v.turn = this.turn(); v.clues = st.clues; v.cands = st.phase === 'vote' ? st.cands : null; v.revote = st.revote;
    v.out = st.out; v.winner = st.winner; v.cfg = this.cfg; v.extra = st.extra; v.tried = st.tried;
    v.pl.forEach((q, i) => { q.a = st.alive[i] ? 1 : 0; q.vt = (st.phase === 'vote' && st.votes[i] != null) || (st.phase === 'choice' && st.wish[i]) ? 1 : 0; if (over || !st.alive[i]) q.r = st.roles[i]; });
    if (over) v.words = st.words;
    if (seat >= 0) {
      const r = st.roles[seat];
      v.my = { word: r === 'fant' ? null : r === 'imp' ? st.words.imp : st.words.civil, fant: r === 'fant' ? 1 : 0, imp: r === 'imp' && this.cfg.know ? 1 : 0, vote: st.votes[seat] ?? null, wish: st.wish[seat] || null };
      if (st.phase === 'choice') v.wishes = { vote: Object.values(st.wish).filter(x => x === 'vote').length, more: Object.values(st.wish).filter(x => x === 'more').length };
    }
    return v;
  }
}
P.games.intrus = IntrusRoom;
P.INTRUS_PAIRS = PAIRS;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
