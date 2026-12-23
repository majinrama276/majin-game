// Majin Game · Pendu à points : chacun son tour propose une lettre, ou le mot entier.
(function (P) {
const { now, clean, shuffle, norm, clampN, less } = P.util;
const W = {
  animaux: 'ELEPHANT GIRAFE CROCODILE KANGOUROU HIPPOPOTAME RHINOCEROS PAPILLON ESCARGOT TORTUE DAUPHIN BALEINE REQUIN PIEUVRE MEDUSE PINGOUIN AUTRUCHE PERROQUET HIBOU CHOUETTE AIGLE ECUREUIL HERISSON LAPIN CHAMEAU DROMADAIRE GORILLE CHIMPANZE PANTHERE LEOPARD GUEPARD JAGUAR ZEBRE ANTILOPE GAZELLE SERPENT LEZARD CAMELEON GRENOUILLE COCCINELLE ABEILLE FOURMI SAUTERELLE ARAIGNEE SCORPION FLAMANT CYGNE CANARD POUSSIN MOUTON COCHON',
  pays: 'FRANCE MAROC ALGERIE TUNISIE SENEGAL ESPAGNE PORTUGAL ITALIE ALLEMAGNE BELGIQUE SUISSE ANGLETERRE IRLANDE ECOSSE GRECE TURQUIE EGYPTE BRESIL ARGENTINE MEXIQUE CANADA JAPON CHINE INDE RUSSIE AUSTRALIE NORVEGE SUEDE FINLANDE DANEMARK POLOGNE CROATIE CAMEROUN NIGERIA KENYA MADAGASCAR COLOMBIE PEROU CHILI VENEZUELA INDONESIE THAILANDE VIETNAM',
  metiers: 'BOULANGER BOUCHER POMPIER POLICIER MEDECIN INFIRMIER DENTISTE PHARMACIEN ARCHITECTE INGENIEUR ELECTRICIEN PLOMBIER MENUISIER CHARPENTIER JARDINIER AGRICULTEUR PECHEUR CUISINIER SERVEUR COIFFEUR ESTHETICIENNE PROFESSEUR JOURNALISTE PHOTOGRAPHE ASTRONAUTE PILOTE MECANICIEN AVOCAT JUGE VETERINAIRE CHAUFFEUR FACTEUR LIBRAIRE MUSICIEN CHANTEUR DANSEUR ACTEUR PEINTRE SCULPTEUR DEVELOPPEUR',
  objets: 'PARAPLUIE ORDINATEUR TELEPHONE TELEVISION REFRIGERATEUR ASPIRATEUR CASSEROLE FOURCHETTE CUILLERE ASSIETTE BOUTEILLE LUNETTES MONTRE BRACELET COLLIER PORTEFEUILLE CARTABLE TROUSSE CRAYON GOMME REGLE CISEAUX AGRAFEUSE CALCULATRICE LAMPADAIRE COUSSIN COUVERTURE OREILLER MIROIR PEIGNE BROSSE SAVON SERVIETTE BALAI ESCABEAU TOURNEVIS MARTEAU PERCEUSE ECHELLE VALISE',
  cuisine: 'CROISSANT BAGUETTE FROMAGE CHOCOLAT CONFITURE SPAGHETTI LASAGNES RATATOUILLE COUSCOUS TAJINE PAELLA SUSHI HAMBURGER SANDWICH OMELETTE CREPE GAUFRE MADELEINE MACARON ECLAIR CROQUEMONSIEUR QUICHE TARTIFLETTE FONDUE RACLETTE BROCHETTE KEBAB TACOS PIZZA ANANAS FRAMBOISE MYRTILLE PASTEQUE MELON CLEMENTINE CAROTTE COURGETTE AUBERGINE POIVRON CHAMPIGNON CITROUILLE',
  sport: 'FOOTBALL BASKETBALL HANDBALL VOLLEYBALL RUGBY TENNIS BADMINTON NATATION PLONGEE ESCALADE ATHLETISME MARATHON CYCLISME BOXE KARATE JUDO TAEKWONDO ESCRIME EQUITATION GYMNASTIQUE PATINAGE SKATEBOARD SNOWBOARD SURF AVIRON CANOE GOLF BOWLING BILLARD PETANQUE ARBITRE GARDIEN ATTAQUANT DEFENSEUR STADE MEDAILLE CHAMPION TROPHEE PENALTY CORNER',
};
const CATS = { tout: 'Tout', animaux: 'Animaux', pays: 'Pays', metiers: 'Métiers', objets: 'Objets', cuisine: 'Cuisine', sport: 'Sport' };
const LIST = {}; for (const k of Object.keys(W)) LIST[k] = W[k].split(' ');
const MAXERR = 8;

class PenduRoom extends P.PartyRoom {
  constructor(code) { super(code, 'pendu'); this.used = new Set(); }
  get min() { return 1; }
  get max() { return 10; }
  get minMsg() { return 'Il faut au moins 1 joueur.'; }
  cleanCfg(c) { return { rounds: clampN(c.rounds, 20, 5), cat: CATS[c.cat] ? c.cat : 'tout', time: [15, 20, 30].includes(+c.time) ? +c.time : 20 }; }
  begin() {
    const st = this.st;
    st.round = 0; st.pts = this.seats.map(() => 0); st.first = Math.floor(Math.random() * this.seats.length);
    this.say(`Pendu en ${this.cfg.rounds} mots. Consonne trouvée : +10 par lettre, voyelle : +5. Erreur ou temps écoulé : −5. Mot entier : +20, plus 10 par lettre cachée (faux : −15).`);
    st.gid = 0;
    this.newWord();
  }
  pickWord() {
    const cats = this.cfg.cat === 'tout' ? Object.keys(LIST) : [this.cfg.cat];
    let pool = []; cats.forEach(c => LIST[c].forEach(w => pool.push([c, w])));
    let fresh = pool.filter(([, w]) => !this.used.has(w));
    if (!fresh.length) { this.used.clear(); fresh = pool; }
    const p = fresh[Math.floor(Math.random() * fresh.length)];
    this.used.add(p[1]);
    return p;
  }
  newWord() {
    const st = this.st;
    st.round++;
    if (st.round > this.cfg.rounds) return this.end();
    const [c, w] = this.pickWord();
    Object.assign(st, { cat: c, word: w, found: new Set(), tried: [], err: 0, phase: 'play', turn: (st.first + st.round - 1) % this.seats.length, solved: null, last: null });
    st.deadline = now() + this.cfg.time * 1000;
    this.say(`Mot ${st.round} / ${this.cfg.rounds} : ${CATS[c]}, ${w.length} lettres.`);
  }
  // Points changés en direct (g = gain affiché, total = changement réel)
  gain(p, d, shown) { const st = this.st; if (shown === undefined) { st.pts[p] += d; shown = d; } st.last = { p, d: shown, id: ++st.gid }; }
  mask() { const st = this.st; return st.word.split('').map(ch => /[A-Z]/.test(ch) && !st.found.has(ch) ? '_' : ch).join(''); }
  hidden() { return this.mask().split('').filter(c => c === '_').length; }
  nextTurn() { const st = this.st; st.turn = (st.turn + 1) % this.seats.length; st.deadline = now() + this.cfg.time * 1000; }
  wordEnd(solvedBy) {
    const st = this.st;
    st.solved = solvedBy; st.phase = 'show'; st.deadline = now() + 4500;
    if (solvedBy == null) this.say(`Pendu ! Le mot était ${st.word}.`);
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase !== 'play' || p !== st.turn || !a) return;
    if (a.a === 'letter') {
      const L = norm(a.l).toUpperCase().slice(0, 1);
      if (!/^[A-Z]$/.test(L) || st.tried.includes(L)) return;
      st.tried.push(L);
      const n = st.word.split('').filter(c => c === L).length;
      if (n) {
        const g = ('AEIOUY'.includes(L) ? 5 : 10) * n;
        st.found.add(L); this.gain(p, g);
        this.say(`${this.name(p)} : ${L} (+${g})`);
        if (this.hidden() === 0) { st.pts[p] += 20; this.gain(p, g + 20, g + 20); this.say(`${this.name(p)} complète le mot ${st.word} ! (+20)`); return void (this.wordEnd(p), this.after()); }
        st.deadline = now() + this.cfg.time * 1000; // il rejoue
      } else {
        st.err++; this.gain(p, -5);
        this.say(`${this.name(p)} : pas de ${L} (−5)`);
        if (st.err >= MAXERR) return void (this.wordEnd(null), this.after());
        this.nextTurn();
      }
    } else if (a.a === 'word') {
      const g = norm(a.w).toUpperCase();
      if (!g) return;
      if (g === norm(st.word).toUpperCase()) {
        const bonus = 20 + 10 * this.hidden();
        this.gain(p, bonus); st.word.split('').forEach(c => st.found.add(c));
        this.say(`${this.name(p)} trouve le mot ${st.word} ! (+${bonus})`);
        return void (this.wordEnd(p), this.after());
      }
      st.err = Math.min(MAXERR, st.err + 1); this.gain(p, -15);
      this.say(`${this.name(p)} propose « ${clean(a.w, 30)} »… raté (−15)`);
      if (st.err >= MAXERR) return void (this.wordEnd(null), this.after());
      this.nextTurn();
    } else return;
    this.after();
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'play') { this.gain(st.turn, -5); this.say(`${this.name(st.turn)} n’a pas joué à temps (−5).`); this.nextTurn(); }
    else if (st.phase === 'show') this.newWord();
  }
  clockKey() { return this.st.phase === 'play' ? 'time' : null; }
  dropSeat(i) {
    const st = this.st, mine = st.turn === i, n = this.seats.length - 1;
    this.seats.splice(i, 1); st.pts.splice(i, 1);
    st.turn = less(st.turn, i) % Math.max(1, n); st.first = less(st.first, i);
    if (st.last) st.last = st.last.p === i ? null : Object.assign(st.last, { p: less(st.last.p, i) });
    if (st.solved != null) { if (st.solved === i) { st.phase = 'show'; st.solved = null; } else st.solved = less(st.solved, i); }
    if (mine && st.phase === 'play') st.deadline = now() + this.cfg.time * 1000;
  }
  end() {
    const st = this.st;
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a]);
    st.rank = order;
    if (this.seats.length > 1) order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(this.seats.length > 1 ? `${this.name(order[0])} gagne avec ${st.pts[order[0]]} points !` : `Score final : ${st.pts[0]} points.`);
    this.finish();
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    Object.assign(v, { round: st.round, rounds: this.cfg.rounds, cat: CATS[st.cat], mask: st.phase === 'play' ? this.mask() : st.word, tried: st.tried, err: st.err, maxErr: MAXERR, turn: st.phase === 'play' ? st.turn : -1, pts: st.pts, last: st.last || null, solved: st.solved, rank: st.rank, cfg: this.cfg });
    v.found = [...(st.found || [])];
    return v;
  }
}
P.games.pendu = PenduRoom;
P.PENDU_CATS = CATS;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
