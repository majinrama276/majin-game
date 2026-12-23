// Majin Game · Les Indics : deux réseaux (Vert et Rouge), un chef donne un indice, ses agents retrouvent les mots.
(function (P) {
const { now, clean, shuffle, norm, less, dropKey } = P.util;
const WORDS = ('ABEILLE AIGLE ALBUM ALLUMETTE AMBULANCE ANCRE ANGE ANNEAU ARAIGNÉE ARBRE ARC ARGENT ASPIRATEUR ASTRONAUTE AVION AVOCAT BAGUETTE BALEINE BALLON BANANE BANQUE BARBE BATEAU BATTERIE BÉBÉ BIBLIOTHÈQUE BIJOU BISCUIT BOTTE BOUCHE BOUGIE BOUSSOLE BOUTEILLE BOXE BRAS BRIQUE BROSSE BUREAU CACTUS CADEAU CAFÉ CAGE CAMÉRA CAMION CANARD CANON CAPE CAROTTE CARTE CASQUE CASTOR CAVE CERISE CERVEAU CHAÎNE CHAISE CHAMPIGNON CHAPEAU CHÂTEAU CHAUSSETTE CHEMINÉE CHEVAL CHEVALIER CHOCOLAT CIRQUE CITRON CLÉ CLOCHE CLOWN CŒUR COFFRE COLLE COMÈTE CORDE CORNE COUPE COURONNE COUTEAU CRABE CRAYON CRISTAL CROCODILE CUISINE CYCLONE DAUPHIN DÉ DENT DÉSERT DIAMANT DINOSAURE DOCTEUR DOUCHE DRAGON DRAPEAU ÉCHELLE ÉCLAIR ÉCOLE ÉCRAN ÉGLISE ÉLÉPHANT ENVELOPPE ÉPÉE ÉPONGE ESCALIER ESPION ÉTOILE FANTÔME FARINE FÉE FENÊTRE FER FEU FEUILLE FILET FLAMME FLÈCHE FLEUR FORÊT FOUR FOURMI FRAISE FROMAGE FUSÉE GALAXIE GANT GARAGE GÂTEAU GÉANT GLACE GLOBE GOMME GORILLE GRENOUILLE GROTTE GUITARE HACHE HÉLICOPTÈRE HERBE HIBOU HÔPITAL HORLOGE HÔTEL ÎLE INSECTE JARDIN JOURNAL JUNGLE KANGOUROU LAIT LAMPE LAPIN LASER LIGNE LION LIT LIVRE LOUP LUNE LUNETTES MACHINE MAGICIEN MAIN MAISON MARCHÉ MARTEAU MASQUE MÉDAILLE MÉTRO MICRO MIEL MINE MIROIR MOMIE MONTAGNE MONTRE MOTO MOULIN MOUSTACHE MUR MUSÉE NAGE NEIGE NID NINJA NOTE NUAGE NUIT OCÉAN ŒIL ŒUF OISEAU OMBRE OR ORAGE ORANGE OREILLE ORGUE OS PAIN PALAIS PANDA PAPIER PAPILLON PARACHUTE PARAPLUIE PARC PATIN PÊCHE PEINTURE PERLE PIANO PIED PIERRE PILE PILOTE PINGOUIN PIRATE PISCINE PISTE PLAGE PLANÈTE PLUME PNEU POCHE POISON POISSON POLICE POMME PONT PORTE POTION POULE PRINCESSE PRISON PYRAMIDE QUEUE RADIO RAISIN RAQUETTE REINE REQUIN RÉSEAU RIVIÈRE ROBOT ROCHER ROI ROSE ROUE RUBAN SABLE SAC SAPIN SATELLITE SAVON SERPENT SIFFLET SIRÈNE SOLEIL SORCIÈRE SOURIS STADE STATUE SUCRE TABLE TAMBOUR TAPIS TÉLÉPHONE TEMPLE TENNIS TENTE TERRE TIGRE TIMBRE TOILE TOMATE TONNERRE TORTUE TOUR TRAIN TRÉSOR TROMPETTE TUNNEL USINE VACHE VAGUE VALISE VAMPIRE VASE VÉLO VENT VERRE VIOLON VIRUS VOLCAN WAGON YAOURT ZÈBRE').split(' ');
const TEAMS = ['vert', 'rouge'];
class IndicsRoom extends P.PartyRoom {
  get chain() { return true; }
  constructor(code) { super(code, 'indics'); this.teamOf = {}; this.used = new Set(); }
  get min() { return 4; }
  get max() { return 16; }
  get minMsg() { return 'Il faut au moins 4 joueurs (2 par réseau).'; }
  cleanCfg(c) { return { timer: [0, 60, 90, 120].includes(+c.timer) ? +c.timer : 0 }; }
  pkey(i) { return this.seats[i].pid; }
  begin() {
    const st = this.st;
    st.phase = 'setup'; st.team = this.seats.map((s, i) => this.teamOf[s.pid] || null); st.chef = { vert: -1, rouge: -1 };
    // Les anciennes équipes sont gardées ; les chefs se choisissent à nouveau
    this.say('Choisissez votre réseau (Vert ou Rouge) et un chef par réseau.');
  }
  members(t) { return this.st.team.map((x, i) => x === t ? i : -1).filter(i => i >= 0); }
  // Joueurs vraiment là (les absents ne bloquent plus rien)
  here(i) { const s = this.seats[i], pl = s && this.players.find(x => x.pid === s.pid); return !!(pl && pl.online); }
  live(t) { return this.members(t).filter(i => this.here(i)); }
  after() { this.fix(); return super.after(); }
  fix() {
    const st = this.st; if (!st || st.phase === 'over' || !st.team) return;
    if (st.phase === 'setup') {
      // Les absents sortent des réseaux ; les nouveaux vont dans le plus petit réseau
      st.team.forEach((t, i) => { if (t && !this.here(i)) { if (st.chef[t] === i) st.chef[t] = -1; st.team[i] = null; } });
      st.team.forEach((t, i) => { if (!t && this.here(i)) { const g = this.live('vert').length <= this.live('rouge').length ? 'vert' : 'rouge'; st.team[i] = g; this.teamOf[this.pkey(i)] = g; } });
      // Rééquilibrage automatique si un réseau tombe sous 2 joueurs
      for (const t of TEAMS) {
        const o = t === 'vert' ? 'rouge' : 'vert';
        while (this.live(t).length < 2 && this.live(o).length > 2) { const m = this.live(o).filter(i => st.chef[o] !== i).pop(); st.team[m] = t; this.teamOf[this.pkey(m)] = t; this.say(`${this.name(m)} passe dans le réseau ${t === 'vert' ? 'Vert' : 'Rouge'} pour équilibrer.`); }
      }
      return;
    }
    for (const t of TEAMS) {
      const L = this.live(t), N = t === 'vert' ? 'Vert' : 'Rouge';
      if (!L.length) { const o = t === 'vert' ? 'rouge' : 'vert'; if (this.live(o).length) return this.win(o, `Plus personne dans le réseau ${N} : le réseau ${o === 'vert' ? 'Vert' : 'Rouge'} gagne par forfait.`); continue; }
      if (!this.here(st.chef[t])) {
        const n = L.find(i => i !== st.chef[t]);
        st.chef[t] = n; st.pins = {};
        this.say(`Le chef ${N} est parti : ${this.name(n)} devient chef et voit la carte secrète.`);
      }
    }
  }
  soloTeam(t) { return this.live(t).length <= 1; }
  ready() { const st = this.st; return TEAMS.every(t => this.live(t).length >= 2); }
  deal() {
    const st = this.st;
    let fresh = WORDS.filter(w => !this.used.has(w)); if (fresh.length < 25) { this.used.clear(); fresh = WORDS.slice(); }
    const words = shuffle(fresh.slice()).slice(0, 25); words.forEach(w => this.used.add(w));
    const first = TEAMS[Math.floor(Math.random() * 2)], other = first === 'vert' ? 'rouge' : 'vert';
    const keys = shuffle([...Array(9).fill(first), ...Array(8).fill(other), ...Array(7).fill('passant'), 'taupe']);
    st.board = words.map((w, i) => ({ w, k: keys[i], r: 0, by: null }));
    st.turn = first; st.first = first; st.clue = null; st.left = 0; st.guessed = 0; st.pins = {}; st.hist = [];
    this.say(`Le réseau ${first === 'vert' ? 'Vert' : 'Rouge'} commence : il a 9 mots à trouver, l’autre 8.`);
    this.clueTurn();
  }
  clueTurn() {
    const st = this.st;
    st.phase = 'clue'; st.clue = null; st.pins = {}; st.guessed = 0;
    st.deadline = this.cfg.timer ? now() + this.cfg.timer * 1000 : 0;
  }
  remain(t) { return this.st.board.filter(c => c.k === t && !c.r).length; }
  endTurn() { const st = this.st; st.turn = st.turn === 'vert' ? 'rouge' : 'vert'; this.clueTurn(); }
  win(t, why) {
    const st = this.st;
    st.winner = t; st.why = why;
    this.members(t).forEach(i => this.addScore(i, 3));
    this.say(why);
    this.finish();
  }
  reveal(p, idx) {
    const st = this.st, c = st.board[idx], t = st.turn, o = t === 'vert' ? 'rouge' : 'vert';
    c.r = 1; c.by = t; st.guessed++; st.pins = {};
    const N = t === 'vert' ? 'Vert' : 'Rouge', ON = o === 'vert' ? 'Vert' : 'Rouge';
    st.hist.push({ t, w: c.w, k: c.k });
    if (c.k === 'taupe') return this.win(o, `${this.name(p)} a retourné ${c.w} : c’était la Taupe ! Le réseau ${ON} gagne.`);
    if (c.k === t) {
      this.say(`${c.w} : bien joué, c’est un mot ${N}.`);
      if (!this.remain(t)) return this.win(t, `Le réseau ${N} a retrouvé tous ses mots !`);
      st.left--;
      if (st.left <= 0) { this.say('Plus d’essai pour ce tour.'); return this.endTurn(); }
      return;
    }
    if (c.k === o) {
      this.say(`${c.w} : raté, c’est un mot ${ON} ! Le tour s’arrête.`);
      if (!this.remain(o)) return this.win(o, `Le réseau ${ON} a retrouvé tous ses mots (grâce à l’adversaire) !`);
      return this.endTurn();
    }
    this.say(`${c.w} : simple passant. Le tour s’arrête.`);
    this.endTurn();
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase === 'over' || p < 0 || !a) return;
    const me = st.team[p];
    if (st.phase === 'setup') {
      if (a.a === 'team' && TEAMS.includes(a.t)) { if (st.chef[me] === p) st.chef[me] = -1; st.team[p] = a.t; this.teamOf[this.pkey(p)] = a.t; }
      else if (a.a === 'chef' && me) { st.chef[me] = st.chef[me] === p ? -1 : p; }
      else if (a.a === 'shuffle' && this.isOwnerSeat(p)) {
        const order = shuffle(this.seats.map((s, i) => i));
        order.forEach((i, k) => { st.team[i] = TEAMS[k % 2]; this.teamOf[this.pkey(i)] = st.team[i]; });
        st.chef = { vert: this.members('vert')[0] ?? -1, rouge: this.members('rouge')[0] ?? -1 };
      } else if (a.a === 'go' && this.isOwnerSeat(p) && this.ready()) {
        // Pas de chef choisi ? On en tire un au sort
        for (const t of TEAMS) if (!this.live(t).includes(st.chef[t])) { st.chef[t] = shuffle(this.live(t))[0]; this.say(`${this.name(st.chef[t])} est tiré au sort comme chef ${t === 'vert' ? 'Vert' : 'Rouge'}.`); }
        return void (this.deal(), this.after());
      }
      else return;
      return this.after();
    }
    if (st.phase === 'clue' && a.a === 'clue' && st.chef[st.turn] === p) {
      const w = clean(a.w, 24).replace(/\s+/g, ''), n = Number(a.n);
      if (!w || !(n >= 0 && n <= 9)) return;
      if (st.board.some(c => !c.r && (norm(c.w).includes(norm(w)) || norm(w).includes(norm(c.w))))) return this.tell(p, { t: 'error', msg: 'Indice interdit : il ressemble à un mot de la grille.' });
      st.clue = { w, n, t: st.turn }; st.left = n === 0 ? 25 : n + 1; st.phase = 'guess'; st.guessed = 0;
      st.deadline = this.cfg.timer ? now() + this.cfg.timer * 1000 : 0;
      this.say(`Indice du chef ${st.turn === 'vert' ? 'Vert' : 'Rouge'} : « ${w} » en ${n === 0 ? '0 (illimité)' : n}.`);
      return this.after();
    }
    if (st.phase === 'guess' && me === st.turn && (st.chef[me] !== p || this.soloTeam(me))) {
      if (a.a === 'pin') { const i = Number(a.i); if (!st.board[i] || st.board[i].r) return; const cur = st.pins[p]; st.pins[p] = cur === i ? null : i; return this.after(); }
      if (a.a === 'reveal') { const i = Number(a.i); if (!st.board[i] || st.board[i].r) return; this.reveal(p, i); return this.after(); }
      if (a.a === 'stop' && st.guessed > 0) { this.say(`Le réseau ${st.turn === 'vert' ? 'Vert' : 'Rouge'} s’arrête là.`); this.endTurn(); return this.after(); }
    }
  }
  isOwnerSeat(p) { const s = this.seats[p], pl = s && this.players.find(x => x.pid === s.pid); return !!(pl && pl.owner); }
  get minLive() { return 2; }
  clockKey() { return ['clue', 'guess'].includes(this.st.phase) ? 'timer' : null; }
  dropSeat(i) {
    const st = this.st;
    delete this.teamOf[this.pkey(i)];
    this.seats.splice(i, 1); st.team.splice(i, 1);
    for (const t of TEAMS) st.chef[t] = st.chef[t] === i ? -1 : less(st.chef[t], i);
    st.pins = dropKey(st.pins, i); // un chef exclu est remplacé par fix()
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'clue') { this.say('Le chef n’a pas donné d’indice à temps : le tour passe.'); this.endTurn(); }
    else if (st.phase === 'guess') { this.say('Temps écoulé : le tour passe.'); this.endTurn(); }
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat), over = st.phase === 'over';
    const mine = seat >= 0 ? st.team[seat] : null, chef = mine && st.chef[mine] === seat;
    Object.assign(v, { team: st.team, chef: st.chef, turn: st.turn, clue: st.clue, left: st.left, guessed: st.guessed, winner: st.winner, why: st.why, cfg: this.cfg, owner: this.isOwnerSeat(seat), ready: st.phase === 'setup' ? this.ready() : true });
    if (st.board) {
      v.board = st.board.map(c => ({ w: c.w, r: c.r ? c.k : null, k: chef || over ? c.k : null }));
      v.remain = { vert: this.remain('vert'), rouge: this.remain('rouge') };
      v.hist = st.hist.slice(-10);
      if (mine && mine === st.turn && !chef) {
        const pins = {}; for (const [i, c] of Object.entries(st.pins)) if (c != null) (pins[c] = pins[c] || []).push(this.name(+i));
        v.pins = pins;
      }
    }
    v.turnKey = st.phase + '|' + (st.hist ? st.hist.length : 0) + '|' + st.turn;
    v.here = this.seats.map((s, i) => this.here(i) ? 1 : 0);
    v.solo = { vert: this.soloTeam('vert'), rouge: this.soloTeam('rouge') };
    v.hn = st.hist ? st.hist.length : 0;
    return v;
  }
}
P.games.indics = IndicsRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
