// Majin Game · Dessine et devine : un joueur dessine, les autres devinent dans le chat.
(function (P) {
const { now, clean, shuffle, norm, less, dropIn } = P.util;
const LIST = ['maison', 'soleil', 'voiture', 'arbre', 'chat', 'chien', 'poisson', 'fleur', 'bateau', 'avion', 'fusée', 'lune', 'étoile', 'nuage', 'pluie', 'parapluie',
  'pomme', 'banane', 'cerise', 'fraise', 'ananas', 'carotte', 'gâteau', 'pizza', 'glace', 'hamburger', 'frites', 'croissant', 'œuf', 'bonbon', 'café',
  'téléphone', 'ordinateur', 'télévision', 'lunettes', 'montre', 'chapeau', 'chaussure', 't-shirt', 'pantalon', 'sac', 'clé', 'lampe', 'bougie', 'livre', 'crayon', 'ciseaux',
  'guitare', 'piano', 'tambour', 'trompette', 'micro', 'ballon', 'vélo', 'trottinette', 'skateboard', 'train', 'camion', 'tracteur', 'hélicoptère', 'sous-marin',
  'éléphant', 'girafe', 'lion', 'serpent', 'tortue', 'escargot', 'papillon', 'abeille', 'araignée', 'oiseau', 'hibou', 'pingouin', 'requin', 'baleine', 'dauphin', 'crabe', 'pieuvre', 'lapin', 'cochon', 'vache', 'cheval', 'souris',
  'château', 'tour', 'pont', 'montagne', 'volcan', 'île', 'plage', 'désert', 'forêt', 'cascade', 'arc-en-ciel', 'éclair', 'flocon', 'bonhomme de neige', 'sapin', 'cadeau',
  'robot', 'fantôme', 'vampire', 'sorcière', 'dragon', 'licorne', 'sirène', 'pirate', 'chevalier', 'princesse', 'couronne', 'épée', 'bouclier', 'trésor',
  'dent', 'œil', 'nez', 'oreille', 'main', 'pied', 'cœur', 'squelette', 'moustache', 'barbe',
  'football', 'basket', 'tennis', 'piscine', 'médaille', 'coupe', 'sifflet',
  'tente', 'feu de camp', 'boussole', 'jumelles', 'appareil photo', 'valise',
  'escalier', 'fenêtre', 'porte', 'lit', 'canapé', 'baignoire', 'frigo', 'horloge', 'réveil', 'miroir', 'peigne', 'brosse à dents', 'savon',
  'escargot', 'fourchette', 'casserole', 'bouteille', 'verre', 'ampoule', 'aimant', 'cactus', 'champignon', 'citrouille', 'pastèque', 'raisin'];
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };

class DessinRoom extends P.PartyRoom {
  constructor(code) { super(code, 'dessin'); this.used = new Set(); }
  get min() { return 2; }
  get max() { return 12; }
  get minMsg() { return 'Il faut au moins 2 joueurs pour Dessine et devine.'; }
  cleanCfg(c) { return { rounds: P.util.clampN(c.rounds, 10, 2), time: [60, 80, 100].includes(+c.time) ? +c.time : 80 }; }
  begin() {
    const st = this.st, n = this.seats.length;
    st.order = shuffle(this.seats.map((s, i) => i)); st.k = -1; st.total = n * this.cfg.rounds; st.pts = this.seats.map(() => 0);
    this.say(`${st.total} dessins au programme. Devine vite : plus tu trouves tôt, plus tu gagnes de points !`);
    this.nextTurn();
  }
  draw3() {
    let fresh = [...new Set(LIST)].filter(w => !this.used.has(w));
    if (fresh.length < 3) { this.used.clear(); fresh = [...new Set(LIST)]; }
    return shuffle(fresh).slice(0, 3);
  }
  nextTurn() {
    const st = this.st;
    st.k++;
    if (st.k >= st.total) return this.end();
    st.drawer = st.order[st.k % st.order.length];
    // Un joueur parti ne dessine pas
    st.choices = this.draw3(); st.word = null; st.found = []; st.strokes = []; st.hints = [];
    st.phase = 'choose'; st.deadline = now() + 15000;
    this.toAll({ t: 'pdraw', all: 1, s: [] });
  }
  choose(w) {
    const st = this.st;
    st.word = w; this.used.add(w); st.phase = 'draw'; st.t0 = now(); st.deadline = now() + this.cfg.time * 1000;
    st.hintAt = [0.5, 0.75].map(f => st.t0 + this.cfg.time * 1000 * f);
    this.say(`${this.name(st.drawer)} dessine…`);
  }
  mask() {
    const st = this.st;
    return st.word.split('').map((c, i) => /[a-zàâäçéèêëîïôöûüœ]/i.test(c) && !st.hints.includes(i) ? '_' : c).join('');
  }
  turnEnd() {
    const st = this.st;
    if (st.found.length) this.addPts(st.drawer, Math.min(10, 3 * st.found.length));
    st.phase = 'show'; st.deadline = now() + 5000;
    this.say(`Le mot était « ${st.word} ».`);
  }
  addPts(i, n) { this.st.pts[i] += n; }
  onTick() {
    const st = this.st;
    if (st && st.phase === 'draw' && st.hintAt.length && now() > st.hintAt[0]) {
      st.hintAt.shift();
      const idx = st.word.split('').map((c, i) => /[a-zàâäçéèêëîïôöûüœ]/i.test(c) && !st.hints.includes(i) ? i : -1).filter(i => i >= 0);
      if (idx.length > 2) { st.hints.push(idx[Math.floor(Math.random() * idx.length)]); this.after(); }
    }
    super.onTick();
  }
  onChat(i, t, pl) {
    const st = this.st;
    if (st.phase !== 'draw') return false;
    const g = norm(t), w = norm(st.word);
    if (this.paused) return g.includes(w); // en pause, le chat marche mais on ne devine pas
    if (i === st.drawer) return g.includes(w); // le dessinateur ne peut pas souffler le mot
    if (st.found.includes(i)) { if (g.includes(w)) return true; return false; }
    if (g === w) {
      st.found.push(i);
      const left = Math.max(0, st.deadline - now()) / (this.cfg.time * 1000);
      const pts = 5 + Math.round(10 * left) + (st.found.length === 1 ? 3 : 0);
      this.addPts(i, pts);
      this.sysChat(`${this.name(i)} a trouvé le mot ! (+${pts})`);
      if (this.seats.every((s, j) => j === st.drawer || st.found.includes(j) || (s.pid && !(this.players.find(p => p.pid === s.pid) || {}).online))) this.turnEnd();
      return true;
    }
    this.tell(i, { t: 'pwrong' }); // son d'erreur chez celui qui s'est trompé
    if (w.length > 3 && lev(g, w) === 1) this.tell(i, { t: 'chat', n: '★', text: `« ${clean(t, 30)} » : tout près !`, mine: 0, ch: 'village' });
    return false;
  }
  act(p, a) {
    const st = this.st;
    if (!st || p < 0 || !a) return;
    if (a.a === 'sync') return this.tell(p, { t: 'pdraw', all: 1, s: st.strokes || [] });
    if (st.phase === 'choose' && p === st.drawer && a.a === 'pick' && st.choices.includes(a.w)) { this.choose(a.w); return this.after(); }
    if (st.phase !== 'draw' || p !== st.drawer) return;
    if (a.a === 'draw' && Array.isArray(a.s)) {
      const ok = [];
      for (const s of a.s.slice(0, 20)) {
        if (!s || !Array.isArray(s.p) || s.p.length > 400) continue;
        const pts = s.p.map(n => Math.max(0, Math.min(1000, Math.round(+n) || 0)));
        const c = /^#[0-9a-f]{6}$/i.test(s.c) ? s.c : '#111111', w = [3, 8, 20].includes(+s.w) ? +s.w : 8;
        ok.push({ id: String(s.id).slice(0, 12), c, w, p: pts });
      }
      if (!ok.length || st.strokes.length > 3000) return;
      for (const k of ok) { const j = st.strokes.findIndex(o => o.id === k.id); if (j >= 0) st.strokes[j] = k; else st.strokes.push(k); }
      this.toAll({ t: 'pdraw', s: ok });
      return;
    }
    if (a.a === 'clear') { st.strokes = []; this.toAll({ t: 'pdraw', all: 1, s: [] }); }
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'choose') { this.choose(st.choices[0]); }
    else if (st.phase === 'draw') this.turnEnd();
    else if (st.phase === 'show') this.nextTurn();
  }
  clockKey() { return this.st.phase === 'draw' ? 'time' : null; }
  applyCfg(before) {
    const st = this.st;
    st.total = Math.max(st.k + 1, st.order.length * this.cfg.rounds);
    // Les lettres d'aide pas encore données suivent le nouveau temps
    if (st.phase === 'draw' && before.time !== this.cfg.time) st.hintAt = [0.5, 0.75].slice(2 - st.hintAt.length).map(f => st.t0 + this.cfg.time * 1000 * f);
  }
  dropSeat(i) {
    const st = this.st, L = st.order.length, tour = Math.floor(st.k / L), pos = st.k % L, at = st.order.indexOf(i), mine = st.drawer === i;
    this.seats.splice(i, 1); st.pts.splice(i, 1);
    st.order = dropIn(st.order, i); st.found = dropIn(st.found, i);
    st.total = Math.max(1, st.order.length * this.cfg.rounds);
    st.k = tour * (L - 1) + (at <= pos ? pos - 1 : pos);
    if (mine) return void (this.seats.length && this.nextTurn());
    st.drawer = less(st.drawer, i);
    if (st.phase === 'draw' && this.seats.every((s, j) => j === st.drawer || st.found.includes(j))) this.turnEnd();
  }
  end() {
    const st = this.st;
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a]);
    st.rank = order;
    order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`${this.name(order[0])} gagne avec ${st.pts[order[0]]} points !`);
    this.finish();
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    const drawer = seat === st.drawer, done = st.phase === 'show' || st.phase === 'over' || (st.found || []).includes(seat);
    Object.assign(v, { round: st.k + 1, total: st.total, drawer: st.drawer, turn: st.drawer, pts: st.pts, found: st.found, sn: (st.strokes || []).length, rank: st.rank, cfg: this.cfg });
    if (st.word) v.word = drawer || done ? st.word : this.mask();
    if (drawer && st.phase === 'choose') v.choices = st.choices;
    return v;
  }
}
P.games.dessin = DessinRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
