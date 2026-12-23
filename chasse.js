// Majin Game · La Chasse aux Zitoun : plateau rond à plusieurs chemins. Les chasseurs récoltent des Zitoun
// (sentiers, jardins, coffres, défis, Colisée…) pendant que Haz, le prédateur des Zitoun, les poursuit, les vole et les blesse.
// Haz est joué par un robot ou par un joueur. Le roi Majin peut être l'allié d'un chasseur, celui de Haz, ou rester neutre.
(function (P) {
const { now, shuffle, pick, clampN, less, dropIn, dropKey } = P.util;
const rnd = n => Math.floor(Math.random() * n), d6 = () => 1 + rnd(6);

// ---------- Le plateau ----------
// 0–23 : grand chemin (sens des aiguilles) · 24–35 : petit chemin · 36–41 : sentiers entre les deux · 42 : Château de Majin
const CASTLE = 42, GATE = 0, LAIR = 30;
const OUT = ['porte', 'chemin', 'defi', 'chemin', 'jardin', 'brigands', 'chemin', 'boutique', 'chemin', 'monstre', 'defi', 'chemin',
  'colisee', 'chemin', 'mystere', 'chemin', 'fontaine', 'brigands', 'chemin', 'bar', 'chemin', 'defi', 'monstre', 'chemin'];
const INN = ['chemin', 'mystere', 'chemin', 'defi', 'chemin', 'jardin', 'taniere', 'monstre', 'chemin', 'boutique', 'chemin', 'defi'];
const NODES = [];
const polar = (r, deg) => [Math.round(500 + r * Math.sin(deg * Math.PI / 180)), Math.round(500 - r * Math.cos(deg * Math.PI / 180))];
OUT.forEach((k, i) => { const [x, y] = polar(432, i * 15); NODES.push({ k, x, y, to: [(i + 1) % 24] }); });
INN.forEach((k, i) => { const [x, y] = polar(236, i * 30); NODES.push({ k, x, y, to: [24 + (i + 1) % 12] }); });
for (let i = 0; i < 6; i++) {
  const [x, y] = polar(334, i * 60), o = i * 4, n = 24 + i * 2, m = 36 + i;
  NODES.push({ k: 'chemin', x, y, to: [] });
  if (i % 2 === 0) { NODES[o].to.push(m); NODES[m].to.push(n); } else { NODES[n].to.push(m); NODES[m].to.push(o); }
}
NODES.push({ k: 'chateau', x: 500, y: 500, to: [25, 29, 33] });
for (const i of [27, 31, 35]) NODES[i].to.push(CASTLE);
// Haz, lui, court dans tous les sens
const NEAR = NODES.map(() => []);
NODES.forEach((n, i) => n.to.forEach(j => { NEAR[i].push(j); NEAR[j].push(i); }));
const PATHS = NODES.map((n, i) => i).filter(i => NODES[i].k === 'chemin');
const SAFE = ['porte', 'fontaine', 'chateau'];
const PLACES = {
  chemin: { n: 'Sentier', d: 'Ramasse les Zitoun qui traînent sur ton passage.' },
  porte: { n: 'Porte du Village', d: 'Chaque tour complet rapporte 3 Zitoun. Haz ne peut pas y attaquer.' },
  jardin: { n: 'Jardin des Zitoun', d: 'Récolte tout ce qui a poussé.' },
  brigands: { n: 'Repaire des brigands', d: 'Paie-les ou bats-toi.' },
  boutique: { n: 'Boutique', d: 'Achète un objet avec tes Zitoun.' },
  monstre: { n: 'Grotte aux monstres', d: 'Combats pour gagner des Zitoun, ou fuis.' },
  defi: { n: 'Défi', d: 'Réussis une petite épreuve pour gagner des Zitoun.' },
  colisee: { n: 'Colisée', d: 'Provoque quelqu’un en duel, même Haz.' },
  mystere: { n: 'Mystère', d: 'Bonne ou mauvaise surprise…' },
  fontaine: { n: 'Fontaine sacrée', d: 'Soigne tes blessures. Haz ne peut pas y attaquer.' },
  bar: { n: 'Bar-Ratin', d: 'Parie tes Zitoun ou bois un verre.' },
  taniere: { n: 'Tanière de Haz', d: 'S’il n’est pas là, reprends-lui des Zitoun !' },
  chateau: { n: 'Château de Majin', d: 'Demande l’alliance du roi. Haz ne peut pas y attaquer.' },
};
const ITEMS = {
  bouclier: { n: 'Bouclier', e: '🛡️', c: 4, d: 'Bloque la prochaine attaque de Haz (tout seul).' },
  bottes: { n: 'Bottes', e: '👢', c: 3, d: 'Choisis ton déplacement de 1 à 6 au lieu de lancer les dés.' },
  potion: { n: 'Potion', e: '🧪', c: 2, d: 'Soigne ta blessure tout de suite.' },
  piege: { n: 'Piège', e: '🪤', c: 3, d: 'Pose-le sous tes pieds : Haz sera stoppé et perdra un tour.' },
};
const MONSTERS = [
  { n: 'Gobelin', e: '👺', need: 3, win: 4, w: 4 }, { n: 'Araignée géante', e: '🕷️', need: 4, win: 5, w: 3 },
  { n: 'Ogre', e: '👹', need: 5, win: 8, w: 2 }, { n: 'Dragon', e: '🐉', need: 6, win: 12, w: 1 },
];
const WEAPONS = { epee: 'filet', filet: 'bouclier', bouclier: 'epee' }; // chaque arme bat celle de droite
const WNAME = { epee: 'l’Épée', filet: 'le Filet', bouclier: 'le Bouclier' };
const LEVELS = { doux: { steal: 3, goal: 0.55 }, normal: { steal: 5, goal: 0.8 }, enrage: { steal: 7, goal: 0.85 } };
// Équilibre (mesuré sur des milliers de parties) : selon le nombre de chasseurs, Haz joue plus ou moins souvent
const CROWD = [0, 0.8, 0.82, 0.8, 2.1, 1.95, 1.8];
const HUNT_BOTS = ['Robot Olivier', 'Robot Pistou', 'Robot Tapenade', 'Robot Picholine', 'Robot Basilic', 'Robot Noyau'];
const RIDDLES = [
  ['Plus on m’en enlève, plus je deviens grand. Que suis-je ?', 'Un trou', 'Une montagne', 'Un arbre', 'Un feu'],
  ['Je monte et je descends sans jamais bouger. Que suis-je ?', 'Un escalier', 'Un oiseau', 'Un ascenseur', 'Un ballon'],
  ['J’ai des dents mais je ne mords pas. Que suis-je ?', 'Un peigne', 'Un requin', 'Un gant', 'Un bonnet'],
  ['Plus je sèche, plus je suis mouillée. Que suis-je ?', 'Une serviette', 'Une éponge neuve', 'Une feuille', 'Une bougie'],
  ['Qu’est-ce qui t’appartient mais que les autres utilisent plus que toi ?', 'Ton prénom', 'Ton lit', 'Ton téléphone', 'Ton ombre'],
  ['J’ai un chapeau mais pas de tête, un pied mais pas de chaussure. Que suis-je ?', 'Un champignon', 'Un épouvantail', 'Un roi', 'Un cactus'],
  ['Je suis plein de trous mais je garde l’eau. Que suis-je ?', 'Une éponge', 'Un panier', 'Un filet', 'Un fromage'],
  ['Quel mois a 28 jours ?', 'Tous les mois', 'Février seulement', 'Aucun', 'Janvier'],
  ['Le père de Paul a 3 fils : Pif, Paf et… ?', 'Paul', 'Pouf', 'Pof', 'Puf'],
  ['Qu’est-ce qui a un cou mais pas de tête ?', 'Une bouteille', 'Une girafe', 'Une table', 'Un canard'],
  ['Je parle toutes les langues sans jamais en apprendre une. Que suis-je ?', 'L’écho', 'Le vent', 'Un perroquet', 'Un livre'],
  ['Combien de Zitoun peux-tu manger à jeun ?', 'Une seule', 'Dix', 'Cent', 'Zéro'],
  ['Un coq pond un œuf en haut d’un toit pointu. De quel côté tombe-t-il ?', 'D’aucun : un coq ne pond pas', 'À gauche', 'À droite', 'Des deux'],
  ['Tu doubles le deuxième dans une course. Tu es… ?', 'Deuxième', 'Premier', 'Troisième', 'Dernier'],
  ['Qu’est-ce qui pèse le plus lourd ?', 'Pareil : 1 kg chacun', '1 kg de plomb', '1 kg de plumes', '1 kg de Zitoun'],
  ['Je cours sans jambes et je murmure sans bouche. Que suis-je ?', 'Une rivière', 'Un fantôme', 'Un train', 'Un serpent'],
  ['Plus il y en a, moins on voit. Qu’est-ce que c’est ?', 'L’obscurité', 'La lumière', 'Les étoiles', 'Les lunettes'],
  ['Je tombe sans jamais me faire mal. Que suis-je ?', 'La nuit', 'Un verre', 'Un chat', 'Un caillou'],
  ['De quel arbre viennent les Zitoun ?', 'L’olivier', 'Le figuier', 'Le dattier', 'L’amandier'],
  ['Qu’est-ce qu’on obtient en pressant des Zitoun ?', 'De l’huile', 'Du vinaigre', 'Du sirop', 'Du lait'],
  ['J’ai des villes mais pas de maisons, des rivières mais pas d’eau. Que suis-je ?', 'Une carte', 'Un rêve', 'Un tableau noir', 'Une île'],
  ['Qu’est-ce qui se casse dès qu’on prononce son nom ?', 'Le silence', 'Le verre', 'Un secret', 'Un œuf'],
  ['Combien de côtés a un cercle ?', '2 : l’intérieur et l’extérieur', '1', '4', '360'],
  ['Je suis devant toi mais tu ne me vois jamais. Que suis-je ?', 'L’avenir', 'Ton nez', 'Un miroir', 'Une vitre'],
];

class ChasseRoom extends P.PartyRoom {
  constructor(code) { super(code, 'chasse'); }
  get chain() { return true; }
  get min() { return 1; }
  get max() { return this.cfg && this.cfg.haz === 'joueur' ? 7 : 6; }
  get minMsg() { return 'Il faut au moins un chasseur : invite un ami ou ajoute des robots.'; }
  cleanCfg(c) {
    return {
      goal: Math.max(10, clampN(c.goal, 100, 50)),
      haz: c.haz === 'joueur' ? 'joueur' : 'robot',
      level: LEVELS[c.level] ? c.level : 'normal',
      time: [20, 30, 45, 60].includes(+c.time) ? +c.time : 30,
      bots: ['auto', '0', '1', '2', '3', '4', '5'].includes(String(c.bots)) ? String(c.bots) : 'auto',
    };
  }
  // Nombre de Zitoun que Haz doit voler pour gagner
  hazGoal() { const n = this.st && this.st.hunters ? this.st.hunters.length : 3; return Math.max(6, Math.round(this.cfg.goal * LEVELS[this.cfg.level].goal * CROWD[Math.max(1, Math.min(6, n))])); }
  bots() {
    const humans = Math.min(this.max, this.players.filter(p => p.online).length), hz = this.cfg.haz === 'joueur' ? 1 : 0;
    const n = this.cfg.bots === 'auto' ? Math.max(0, (humans === 1 ? 3 : 2) - (humans - hz)) : +this.cfg.bots;
    return HUNT_BOTS.slice(0, Math.max(0, Math.min(this.max - humans, n)));
  }
  start() {
    const humans = Math.min(this.max, this.players.filter(p => p.online).length);
    if (humans + this.bots().length < (this.cfg.haz === 'joueur' ? 2 : 1)) return false;
    return super.start();
  }
  // Joué tout seul : robot, ou joueur parti
  absent(i) { const s = this.seats[i]; if (!s || s.k === 'bot') return true; const p = this.players.find(x => x.pid === s.pid); return !p || (!p.online && now() - (p.goneAt || 0) > 5000); }
  auto(w) { return w === 'h' ? this.st.hz < 0 || this.absent(this.st.hz) : this.absent(w); }
  hazName() { return this.st.hz >= 0 ? `Haz (${this.name(this.st.hz)})` : 'Haz'; }
  who(w) { return w === 'h' ? this.hazName() : this.name(w); }
  livePts(i) { const st = this.st; return !st || !st.z ? null : i === st.hz ? st.loot : st.z[i]; }

  begin() {
    const st = this.st;
    const n = this.seats.length;
    Object.assign(st, {
      hz: -1, hunters: this.seats.map((s, i) => i), z: Array(n).fill(0), pos: Array(n).fill(GATE), hurt: Array(n).fill(0), items: Array.from({ length: n }, () => []),
      hpos: LAIR, loot: 0, hskip: 0, sprint: 0, king: { k: 'neutre', p: -1, left: 0 }, traps: [], drops: NODES.map(() => 0), chests: [], garden: { 4: 3, 29: 3 },
      dice: null, moves: [], ev: null, mini: null, duel: null, res: null, walk: null, round: 1, id: 0, who: null, again: 0, laps: Array(n).fill(0), votes: {},
    });
    for (const i of PATHS) if (Math.random() < 0.6) st.drops[i] = 1 + rnd(2);
    for (let k = 0; k < 3; k++) this.newChest();
    if (this.cfg.haz === 'joueur') {
      const humans = this.seats.map((s, i) => i).filter(i => !this.isBot(i));
      if (humans.length > 1) return this.askHaz();
      return this.setHaz(humans[0]);
    }
    this.go();
  }
  setHaz(i) {
    const st = this.st;
    st.hz = i; st.hunters = st.hunters.filter(x => x !== i); this.lastHaz = this.seats[i].pid;
    this.say(`${this.name(i)} devient Haz, le prédateur des Zitoun !`);
    if (!st.order) return this.go();
    // Changement en pleine partie : il quitte les chasseurs et la partie continue
    this.unqueue(i); this.nextTurn();
  }
  askHaz() { const st = this.st; st.votes = {}; st.ev = st.mini = st.duel = st.res = null; st.moves = []; st.phase = 'role'; st.deadline = now() + 15000; this.say('Qui veut jouer Haz, le prédateur des Zitoun ?'); }
  pickHaz() {
    const st = this.st, humans = this.seats.map((s, i) => i).filter(i => !this.isBot(i));
    let c = humans.filter(i => st.votes[i] === 1);
    if (!c.length) c = humans.filter(i => st.votes[i] !== 0);
    if (!c.length) c = humans;
    // D'une manche à l'autre, on change de Haz quand c'est possible
    const other = c.filter(i => this.seats[i].pid !== this.lastHaz);
    this.setHaz(pick(other.length ? other : c));
  }
  go() {
    const st = this.st, h = shuffle(st.hunters.slice());
    // Haz joue une fois par tour, deux fois s'il y a au moins 4 chasseurs
    st.order = h.length >= 4 ? [...h.slice(0, Math.ceil(h.length / 2)), 'h', ...h.slice(Math.ceil(h.length / 2)), 'h'] : [...h, 'h'];
    this.say(`La chasse commence ! Premier à ${this.cfg.goal} Zitoun. Mais Haz gagne s’il en vole ${this.hazGoal()}…`);
    st.oi = -1; this.nextTurn();
  }
  newChest() { const st = this.st, free = PATHS.filter(i => !st.chests.includes(i) && !st.pos.includes(i)); if (free.length) st.chests.push(pick(free)); }
  safe(i) { return SAFE.includes(NODES[i].k); }
  protected(i) { return this.st.king.k === 'joueur' && this.st.king.p === i; }
  gain(i, n) { this.st.z[i] += n; return n; }
  lose(i, n) { const x = Math.min(n, this.st.z[i]); this.st.z[i] -= x; return x; }

  // ---------- Mode admin : exclusion, robots et réglages en pleine partie ----------
  get minLive() { return this.st && this.st.hz >= 0 ? 2 : 1; }
  clockKey() { return ['roll', 'move', 'event'].includes(this.st.phase) ? 'time' : null; }
  // Retire un chasseur de l'ordre de jeu ; nextTurn() passera ensuite au bon joueur
  unqueue(i) { const st = this.st, k = st.order.indexOf(i); if (k < 0) return; st.order.splice(k, 1); if (k <= st.oi) st.oi--; }
  enqueue(i) { const st = this.st, k = st.order.lastIndexOf('h'); st.order.splice(k, 0, i); if (k <= st.oi) st.oi++; }
  addSeat(i) {
    const st = this.st, low = Math.min(...st.hunters.map(h => st.z[h]), 1e9);
    st.z[i] = st.hunters.length ? low : 0; st.pos[i] = GATE; st.hurt[i] = 0; st.items[i] = []; st.laps[i] = 0;
    st.hunters.push(i); if (st.order) this.enqueue(i);
  }
  dropSeat(i) {
    const st = this.st, d = st.duel, skip = st.order && (st.who === i || (d && (d.a === i || d.b === i)));
    if (st.order) this.unqueue(i);
    this.seats.splice(i, 1);
    for (const k of ['z', 'pos', 'hurt', 'items', 'laps']) st[k].splice(i, 1);
    const L = w => typeof w === 'number' ? less(w, i) : w;
    st.hunters = dropIn(st.hunters, i); if (st.order) st.order = st.order.map(L);
    st.hz = st.hz === i ? -1 : less(st.hz, i); // Haz exclu : un robot prend sa suite
    st.votes = dropKey(st.votes, i); st.who = L(st.who);
    if (st.king.p === i) this.setKing('neutre'); else st.king.p = less(st.king.p, i);
    st.traps = st.traps.filter(t => t.p !== i).map(t => ({ ...t, p: less(t.p, i) }));
    if (d) { d.a = L(d.a); d.b = L(d.b); d.pick = Object.fromEntries(Object.entries(d.pick).map(([k, v]) => [/^\d+$/.test(k) ? less(+k, i) : k, v])); }
    for (const [o, k] of [[st.ev, 'p'], [st.mini, 'p'], [st.res, 'w'], [st.walk, 'w'], [st.hit, 'v']]) if (o) o[k] = L(o[k]);
    // Au Colisée, les rivaux proposés sont désignés par leur numéro
    if (st.ev) st.ev.opts = st.ev.opts.filter(o => o.id !== 'j' + i).map(o => /^j\d+$/.test(o.id) ? { ...o, id: 'j' + less(+o.id.slice(1), i) } : o);
    st.hit = st.bump = null;
    if (st.phase === 'role') { if (this.seats.every((s, k) => this.absent(k) || k in st.votes)) this.pickHaz(); }
    else if (skip) { st.dbl = false; this.nextTurn(); }
  }
  applyCfg(before) {
    const st = this.st;
    if (before.haz !== this.cfg.haz) {
      if (this.cfg.haz === 'robot') {
        if (st.phase === 'role') { st.deadline = 0; if (st.order) this.nextTurn(); else this.go(); }
        else if (st.hz >= 0) {
          const i = st.hz; st.hz = -1; this.addSeat(i);
          this.say(`Un robot joue Haz maintenant : ${this.name(i)} devient chasseur.`);
        }
      } else if (st.hunters.length > 1) {
        const humans = st.hunters.filter(i => !this.isBot(i));
        if (humans.length > 1) this.askHaz(); else if (humans.length) this.setHaz(humans[0]);
      }
    }
    if (st.phase !== 'role') this.checkWin();
  }

  // ---------- Déroulement d'un tour ----------
  nextTurn() {
    const st = this.st;
    if (this.checkWin()) return;
    st.oi++;
    if (st.oi >= st.order.length) { st.oi = 0; st.round++; this.newRound(); }
    st.again = 0; st.who = st.order[st.oi]; st.res = null;
    if (st.who === 'h') {
      if (st.hskip > 0) { st.hskip--; st.sprint = Math.max(0, st.sprint - 1); return this.show('h', '💤', 'Haz passe son tour', 'Il ne peut pas bouger. Profitez-en !', 'good'); }
    } else if (this.protected(st.who)) this.gain(st.who, 1);
    this.toRoll();
  }
  newRound() {
    const st = this.st;
    for (const g in st.garden) st.garden[g] = Math.min(10, st.garden[g] + 1);
    const free = shuffle(PATHS.filter(i => st.drops[i] < 3)); free.slice(0, 2 + st.hunters.length).forEach(i => st.drops[i]++);
    if (st.king.k !== 'neutre' && --st.king.left <= 0) { this.setKing('neutre'); this.say('Le roi Majin redevient neutre.'); }
    else if (st.king.k === 'neutre' && st.round % 4 === 0) {
      // Humeur du roi : il aide parfois le chasseur le plus pauvre, ou s'allie à Haz
      const r = Math.random();
      if (r < 0.35) { this.setKing('haz'); this.say('Coup de théâtre : le roi Majin s’allie à Haz !'); }
      else if (r < 0.7) { const p = st.hunters.slice().sort((a, b) => st.z[a] - st.z[b])[0]; this.setKing('joueur', p); this.say(`Le roi Majin prend ${this.name(p)} sous sa protection !`); }
    }
  }
  setKing(k, p = -1) { this.st.king = { k, p, left: k === 'neutre' ? 0 : 3, id: ++this.st.id }; }
  toRoll() { const st = this.st; st.phase = 'roll'; st.dice = null; st.moves = []; st.ev = st.mini = st.duel = null; st.deadline = now() + this.cfg.time * 1000; }
  roll(opt = {}) {
    const st = this.st, w = st.who;
    if (w === 'h') {
      const two = opt.sprint && st.sprint <= 0;
      st.dice = two ? [d6(), d6()] : [d6()];
      st.sprint = two ? 3 : Math.max(0, st.sprint - 1);
      const n = st.dice.reduce((a, b) => a + b, 0) + (st.king.k === 'haz' ? 2 : 0);
      st.moves = this.hazMoves(n);
    } else {
      st.dice = opt.fix ? [opt.fix] : st.hurt[w] > 0 ? [d6()] : [d6(), d6()];
      st.dbl = !opt.fix && st.dice.length === 2 && st.dice[0] === st.dice[1];
      st.moves = this.huntMoves(w, st.dice);
    }
    st.rollId = ++st.id; st.phase = 'move'; st.deadline = now() + this.cfg.time * 1000;
  }
  // Chasseur : le 1er dé, le 2e dé ou les deux ; à chaque embranchement on choisit sa route
  huntMoves(p, dice) {
    const st = this.st, steps = new Set(dice), best = {};
    if (dice.length === 2) steps.add(dice[0] + dice[1]);
    const max = Math.max(...steps);
    const walk = (at, path, z) => {
      if (steps.has(path.length)) { const o = best[at]; if (!o || z > o.z) best[at] = { to: at, path: path.slice(), n: path.length, z }; }
      if (path.length >= max) return;
      for (const j of NODES[at].to) walk(j, [...path, j], z + (path.includes(j) ? 0 : st.drops[j]) + (j === GATE ? 3 : 0));
    };
    walk(st.pos[p], [], 0);
    return Object.values(best);
  }
  // Haz : toutes les cases jusqu'à n pas, dans tous les sens (un piège l'arrête)
  hazMoves(n) {
    const st = this.st, seen = { [st.hpos]: [] }, out = []; let edge = [st.hpos];
    for (let k = 0; k < n; k++) {
      const nx = [];
      for (const i of edge) { for (const j of shuffle(NEAR[i].slice())) if (!(j in seen)) { seen[j] = [...seen[i], j]; out.push({ to: j, path: seen[j], n: k + 1, z: 0 }); nx.push(j); } }
      edge = nx;
    }
    return out;
  }
  move(to) {
    const st = this.st, m = st.moves.find(x => x.to === to), w = st.who;
    if (!m) return false;
    let path = m.path;
    if (w === 'h') { const t = path.findIndex(i => st.traps.some(q => q.at === i)); if (t >= 0) path = path.slice(0, t + 1); }
    st.walk = { w, from: w === 'h' ? st.hpos : st.pos[w], path, id: ++st.id };
    const end = path[path.length - 1];
    if (w === 'h') st.hpos = end; else st.pos[w] = end;
    st.moves = []; st.phase = 'walk'; st.deadline = now() + 350 + path.length * 230;
    return true;
  }
  arrive() {
    const st = this.st, w = st.who, path = st.walk.path, at = path[path.length - 1];
    if (w === 'h') return this.hazLand(at);
    let got = 0, lap = false;
    for (const i of path) { got += st.drops[i]; st.drops[i] = 0; if (i === GATE) lap = true; }
    if (got) this.gain(w, got);
    if (lap) { this.gain(w, 3); st.laps[w]++; }
    if (got || lap) this.say(`${this.name(w)} ramasse ${got + (lap ? 3 : 0)} Zitoun${lap ? ' (tour complet !)' : ''}.`);
    if (this.checkWin()) return;
    st.found = got + (lap ? 3 : 0);
    this.land(w, at);
  }
  // Carte de résultat, vue par tout le monde
  show(w, icon, title, text, mood = '', ms = 2900) {
    const st = this.st;
    st.res = { w, icon, title, text, mood, id: ++st.id };
    st.ev = st.mini = st.duel = null; st.phase = 'show'; st.deadline = now() + ms;
    this.say(`${title} · ${text}`);
  }
  ask(icon, title, text, opts) {
    const st = this.st;
    st.ev = { p: st.who, icon, title, text, opts, id: ++st.id };
    st.phase = 'event'; st.deadline = now() + this.cfg.time * 1000;
  }
  land(p, at) {
    const st = this.st, k = NODES[at].k, N = this.name(p);
    // Bousculade : tomber sur un autre chasseur lui fait lâcher 2 Zitoun
    if (!this.safe(at)) for (const o of st.hunters) if (o !== p && st.pos[o] === at && st.z[o] > 0) { const x = this.lose(o, 2); this.gain(p, x); this.say(`${N} bouscule ${this.name(o)} et lui prend ${x} Zitoun.`); st.bump = { p, o, n: x, id: ++st.id }; }
    if (st.chests.includes(at)) return this.openChest(p, at);
    if (k === 'chemin') return this.show(p, '🫒', st.found ? `+${st.found} Zitoun` : 'Sentier tranquille', st.found ? `${N} a fait bonne cueillette.` : `${N} n’a rien trouvé cette fois.`, st.found ? 'good' : '', 1700);
    if (k === 'porte') return this.show(p, '🏘️', 'Tour complet : +3 Zitoun', `${N} se repose au village, à l’abri de Haz.`, 'good', 2200);
    if (k === 'jardin') { const n = st.garden[at]; st.garden[at] = 0; if (n) this.gain(p, n); return this.show(p, '🌿', n ? `Récolte : +${n} Zitoun` : 'Jardin vide', n ? `${N} cueille tout le jardin.` : 'Quelqu’un est déjà passé par là…', n ? 'good' : ''); }
    if (k === 'fontaine') { const h = st.hurt[p]; st.hurt[p] = 0; if (!h) this.gain(p, 1); return this.show(p, '⛲', h ? 'Blessure guérie !' : '+1 Zitoun', `${N} est en sécurité à la Fontaine sacrée.`, 'good'); }
    if (k === 'taniere') {
      if (st.hpos === LAIR) { return this.show(p, '😱', 'Haz est chez lui !', `${N} recule sur la pointe des pieds…`, 'bad'); }
      const n = Math.min(4, st.loot); st.loot -= n; const b = n ? n : 2; this.gain(p, b);
      return this.show(p, '🦴', `+${b} Zitoun`, n ? `${N} reprend une partie du butin de Haz !` : `${N} trouve de vieux Zitoun dans la tanière.`, 'good');
    }
    if (k === 'boutique') {
      const full = st.items[p].length >= 3;
      return this.ask('🏪', 'Boutique', full ? 'Ton sac est plein (3 objets).' : 'Un seul achat par visite.', [...Object.entries(ITEMS).map(([id, x]) => ({ id, l: `${x.e} ${x.n}`, s: x.d, c: x.c, off: full || st.z[p] < x.c ? 1 : 0 })), { id: 'non', l: 'Ne rien acheter' }]);
    }
    if (k === 'brigands') {
      if (this.protected(p)) return this.show(p, '🤝', 'Les brigands s’inclinent', `${N} est protégé par le roi Majin.`, 'good');
      return this.ask('🗡️', 'Des brigands !', 'Ils veulent tes Zitoun.', [{ id: 'payer', l: 'Payer 2 Zitoun', s: 'Et passer tranquille.' }, { id: 'battre', l: '⚔️ Se battre', s: '1 chance sur 2 : gagne 4 ou perds 4.' }]);
    }
    if (k === 'monstre') {
      const bag = MONSTERS.flatMap((m, i) => Array(m.w).fill(i)); st.mon = pick(bag); const m = MONSTERS[st.mon];
      return this.ask(m.e, `${m.n} !`, `Fais ${m.need} ou plus au dé pour le battre.`, [{ id: 'battre', l: `⚔️ Combattre (+${m.win})`, s: `${m.need === 6 ? '6' : m.need + ' ou plus'} au dé. Raté : 2 Zitoun perdus et blessé.` }, { id: 'fuir', l: '🏃 Fuir', s: 'Tu lâches 1 Zitoun.' }]);
    }
    if (k === 'bar') {
      return this.ask('🍹', 'Bar-Ratin', 'Le rat te propose un pari : pile, il double ; face, il garde tout.', [{ id: 'p2', l: 'Parier 2', s: '1 chance sur 2', off: st.z[p] < 2 ? 1 : 0 }, { id: 'p5', l: 'Parier 5', s: '1 chance sur 2', off: st.z[p] < 5 ? 1 : 0 }, { id: 'boire', l: '🥤 Boire un verre', s: st.hurt[p] ? 'Soigne ta blessure.' : 'Offert : +1 Zitoun.' }]);
    }
    if (k === 'chateau') return this.audience(p);
    if (k === 'colisee') {
      const riv = st.hunters.filter(o => o !== p && st.z[o] > 0).map(o => ({ id: 'j' + o, l: this.name(o), s: `Mise : ${Math.min(4, st.z[o])} Zitoun` }));
      const o = [{ id: 'champion', l: '🏛️ Le Champion', s: 'Gagne 4 ou perds 2.' }, ...riv];
      if (st.loot > 0) o.push({ id: 'haz', l: '😈 Haz !', s: `Reprends-lui ${Math.min(6, st.loot)} Zitoun, ou finis blessé.` });
      return this.ask('🏛️', 'Le Colisée', 'Qui veux-tu défier en duel ?', o);
    }
    if (k === 'mystere') return this.mystery(p);
    if (k === 'defi') return this.startMini(p);
    this.show(p, '🫒', 'Rien à signaler', '');
  }
  openChest(p, at) {
    const st = this.st, N = this.name(p), r = Math.random();
    st.chests = st.chests.filter(i => i !== at); this.newChest();
    if (r < 0.6) { const n = 4 + rnd(4); this.gain(p, n); return this.show(p, '🧰', `Coffre : +${n} Zitoun !`, `${N} a trouvé un trésor.`, 'good'); }
    if (r < 0.85 && st.items[p].length < 3) { const id = pick(Object.keys(ITEMS)); st.items[p].push(id); return this.show(p, ITEMS[id].e, `Coffre : ${ITEMS[id].n}`, ITEMS[id].d, 'good'); }
    if (r < 0.85) { this.gain(p, 4); return this.show(p, '🧰', 'Coffre : +4 Zitoun !', `${N} a trouvé un trésor.`, 'good'); }
    const x = this.lose(p, 2); return this.show(p, '👄', 'C’était un faux coffre !', `Il mord ${N} et avale ${x} Zitoun.`, 'bad');
  }
  audience(p) {
    const st = this.st, hz = p === 'h';
    if (hz) return this.ask('👑', 'Le roi Majin te reçoit', 'Avec son aide, tu cours plus loin et tu voles davantage.', [{ id: 'cadeau', l: 'Lui offrir 2 Zitoun volés', s: '3 chances sur 4', off: st.loot < 2 ? 1 : 0 }, { id: 'parler', l: 'Le convaincre', s: '2 chances sur 5' }]);
    this.ask('👑', 'Le roi Majin te reçoit', 'Son alliance dure 3 tours : Haz ne peut plus te toucher et tu gagnes 1 Zitoun par tour.', [{ id: 'cadeau', l: 'Offrir 3 Zitoun', s: '3 chances sur 4', off: st.z[p] < 3 ? 1 : 0 }, { id: 'parler', l: 'Demander son aide', s: '2 chances sur 5, mais il peut choisir Haz…' }, { id: 'non', l: 'Saluer et partir', s: '+1 Zitoun' }]);
  }
  choose(w, id) {
    const st = this.st, ev = st.ev, o = ev && ev.opts.find(x => x.id === id);
    if (!o || o.off) return false;
    const at = w === 'h' ? st.hpos : st.pos[w], k = NODES[at].k, N = this.who(w), r = Math.random();
    if (k === 'chateau') {
      if (id === 'non') { this.gain(w, 1); this.show(w, '👑', '+1 Zitoun', `Le roi apprécie la politesse de ${N}.`, 'good'); return true; }
      if (id === 'cadeau') { if (w === 'h') st.loot -= 2; else this.lose(w, 3); }
      const ok = r < (id === 'cadeau' ? 0.75 : 0.4);
      if (ok) { this.setKing(w === 'h' ? 'haz' : 'joueur', w === 'h' ? -1 : w); this.show(w, '👑', w === 'h' ? 'Majin s’allie à Haz !' : `Majin s’allie à ${N} !`, w === 'h' ? 'Haz court plus loin et vole 2 Zitoun de plus.' : 'Haz ne peut plus lui voler ses Zitoun.', w === 'h' ? 'bad' : 'good', 3600); }
      else if (w !== 'h' && id === 'parler' && r > 0.75) { this.setKing('haz'); this.show(w, '👑', 'Le roi choisit Haz !', `${N} l’a vexé. Haz court plus loin et vole davantage.`, 'bad', 3600); }
      else { this.setKing('neutre'); this.show(w, '👑', 'Le roi reste neutre', 'Il ne veut aider personne pour l’instant.'); }
      return true;
    }
    if (k === 'boutique') {
      if (id === 'non') { this.show(w, '🏪', 'À la prochaine !', `${N} garde ses Zitoun.`, '', 1500); return true; }
      this.lose(w, ITEMS[id].c); st.items[w].push(id); this.show(w, ITEMS[id].e, `${ITEMS[id].n} acheté`, `${N} range l’objet dans son sac.`, 'good', 2000); return true;
    }
    if (k === 'brigands') {
      if (id === 'payer') { const x = this.lose(w, 2); this.show(w, '💰', x ? `−${x} Zitoun` : 'Poches vides', x ? `${N} paie et passe tranquille.` : `Les brigands ont pitié de ${N}.`); return true; }
      const d = d6(); st.die = d;
      if (d >= 4) { this.gain(w, 4); this.show(w, '⚔️', `Dé : ${d} · +4 Zitoun`, `${N} met les brigands en fuite !`, 'good'); }
      else { const x = this.lose(w, 4); this.show(w, '🗡️', `Dé : ${d} · −${x} Zitoun`, `Les brigands dépouillent ${N}.`, 'bad'); }
      return true;
    }
    if (k === 'monstre') {
      const m = MONSTERS[st.mon];
      if (id === 'fuir') { const x = this.lose(w, 1); this.show(w, '🏃', 'Courage, fuyons !', x ? `${N} lâche 1 Zitoun en courant.` : `${N} s’en sort sans rien perdre.`); return true; }
      const d = d6();
      if (d >= m.need) { this.gain(w, m.win); this.show(w, m.e, `Dé : ${d} · +${m.win} Zitoun`, `${N} a vaincu : ${m.n} !`, 'good'); }
      else { const x = this.lose(w, 2); this.wound(w, 1); this.show(w, m.e, `Dé : ${d} · Aïe !`, `${m.n} blesse ${N}${x ? ` et lui fait perdre ${x} Zitoun` : ''}.`, 'bad'); }
      return true;
    }
    if (k === 'bar') {
      if (id === 'boire') { const h = st.hurt[w]; st.hurt[w] = 0; if (!h) this.gain(w, 1); this.show(w, '🥤', h ? 'Blessure guérie !' : '+1 Zitoun', `${N} trinque avec le rat.`, 'good'); return true; }
      const b = id === 'p5' ? 5 : 2;
      if (r < 0.5) { this.gain(w, b); this.show(w, '🍹', `Pari gagné : +${b} Zitoun`, `Le rat paie ${N} en grognant.`, 'good'); } else { this.lose(w, b); this.show(w, '🐀', `Pari perdu : −${b} Zitoun`, `Le rat ricane et garde la mise de ${N}.`, 'bad'); }
      return true;
    }
    if (k === 'colisee') { this.startDuel(w, id === 'champion' ? 'c' : id === 'haz' ? 'h' : +id.slice(1)); return true; }
    return false;
  }
  // Une blessure se compte en tours du blessé (le tour en cours ne compte pas)
  wound(p, n) { const st = this.st; st.hurt[p] = Math.max(st.hurt[p], n + (st.who === p ? 1 : 0)); }
  mystery(p) {
    const st = this.st, N = this.name(p), e = rnd(9);
    if (e === 0) { for (const i of PATHS) st.drops[i] = Math.min(3, st.drops[i] + 1); return this.show(p, '🌧️', 'Pluie de Zitoun !', 'Il en tombe sur tous les sentiers.', 'good'); }
    if (e === 1) { st.hskip++; return this.show(p, '😴', 'Haz s’endort', 'Il passera son prochain tour.', 'good'); }
    if (e === 2 && st.items[p].length < 3) { const id = pick(Object.keys(ITEMS)); st.items[p].push(id); return this.show(p, ITEMS[id].e, `Cadeau : ${ITEMS[id].n}`, ITEMS[id].d, 'good'); }
    if (e === 3 && st.hunters.length > 1) {
      const s = st.hunters.slice().sort((a, b) => st.z[b] - st.z[a]), a = s[0], b = s[s.length - 1];
      if (st.z[a] > st.z[b]) { const x = this.lose(a, 3); this.gain(b, x); return this.show(p, '⚖️', 'Partage royal', `${this.name(a)} donne ${x} Zitoun à ${this.name(b)}.`); }
    }
    if (e === 4) { st.pos[p] = CASTLE; this.say(`Tapis volant : ${N} s’envole vers le Château de Majin.`); return this.audience(p); }
    if (e === 5) { const x = this.lose(p, 3); return this.show(p, '🕳️', x ? `−${x} Zitoun` : 'Un trou !', `${N} trébuche dans un trou${x ? ' et en fait tomber partout' : ', mais n’avait rien à perdre'}.`, 'bad'); }
    if (e === 6) {
      // Haz flaire une piste : il se rapproche de 3 cases sans attaquer
      const route = this.route(st.hpos, at => at === st.pos[p]); const go = route.slice(0, Math.min(3, Math.max(0, route.length - 1)));
      if (go.length) { st.walk = { w: 'h', from: st.hpos, path: go, id: ++st.id }; st.hpos = go[go.length - 1]; }
      return this.show(p, '👃', 'Haz a flairé une piste', `Il se rapproche de ${N}…`, 'bad');
    }
    if (e === 7) { const g = Object.keys(st.garden); g.forEach(i => { st.garden[i] = Math.min(10, st.garden[i] + 3); }); return this.show(p, '☀️', 'Grand soleil', 'Les deux Jardins gagnent 3 Zitoun chacun.', 'good'); }
    const n = 2 + rnd(3); this.gain(p, n); return this.show(p, '🧚', `+${n} Zitoun`, `Une bonne fée passe voir ${N}.`, 'good');
  }

  // ---------- Défis ----------
  startMini(p) {
    const st = this.st, bag = ['gobelets', 'suite', 'jauge', 'enigme'].filter(k => k !== st.lastMini), k = pick(bag);
    st.lastMini = k;
    const m = { p, k, win: 5, id: ++st.id }; let ms;
    if (k === 'gobelets') { m.start = rnd(3); m.swaps = Array.from({ length: 6 }, () => pick([[0, 1], [1, 2], [0, 2]])); let at = m.start; for (const [a, b] of m.swaps) at = at === a ? b : at === b ? a : at; m.good = at; ms = 1800 + m.swaps.length * 480 + 12000; }
    if (k === 'suite') { m.seq = Array.from({ length: 5 }, () => rnd(4)); ms = 1200 + m.seq.length * 700 + 14000; }
    if (k === 'jauge') { m.w = 0.17; m.c = 0.2 + Math.random() * 0.6; ms = 14000; }
    if (k === 'enigme') {
      if (Math.random() < 0.3) { const a = 6 + rnd(14), b = 3 + rnd(7), good = a * b; m.q = `Calcul éclair : ${a} × ${b} = ?`; m.o = shuffle([good, good + b, good - a, good + 10].map(String)); m.good = m.o.indexOf(String(good)); }
      else { this.rq = this.rq && this.rq.length ? this.rq : shuffle(RIDDLES.slice()); const q = this.rq.pop(); m.q = q[0]; m.o = shuffle(q.slice(1)); m.good = m.o.indexOf(q[1]); }
      ms = 25000;
    }
    st.mini = m; st.phase = 'mini'; st.deadline = now() + ms;
  }
  endMini(ok, why) {
    const st = this.st, p = st.mini.p, N = this.name(p);
    if (ok) { this.gain(p, 5); this.show(p, '🎯', 'Défi réussi : +5 Zitoun', `Bravo ${N} !`, 'good'); }
    else { const x = this.lose(p, 1); this.show(p, '🎯', 'Défi raté', why || (x ? `${N} perd 1 Zitoun.` : `Ce sera pour la prochaine fois, ${N}.`), 'bad'); }
  }
  tryMini(p, x) {
    const m = this.st.mini;
    if (!m || m.p !== p) return false;
    if (m.k === 'suite') { if (!Array.isArray(x)) return false; this.endMini(x.length === m.seq.length && x.every((v, i) => +v === m.seq[i])); return true; }
    x = +x; if (!Number.isFinite(x)) return false;
    if (m.k === 'jauge') this.endMini(Math.abs(x - m.c) <= m.w / 2 + 0.01);
    else this.endMini(x === m.good, m.k === 'enigme' && x !== m.good ? `La bonne réponse était : ${m.o[m.good]}.` : '');
    return true;
  }

  // ---------- Duel au Colisée ----------
  startDuel(a, b) {
    const st = this.st;
    st.duel = { a, b, sa: 0, sb: 0, pick: {}, last: null, n: 1 };
    st.ev = null; this.say(`Duel au Colisée : ${this.name(a)} contre ${b === 'c' ? 'le Champion' : this.who(b)} !`);
    this.toDuel();
  }
  toDuel() { const st = this.st; st.duel.pick = {}; st.phase = 'duel'; st.deadline = now() + 15000; }
  strike(w, x) {
    const st = this.st, d = st.duel;
    if (!d || !WEAPONS[x] || (w !== d.a && w !== d.b) || d.pick[w]) return false;
    d.pick[w] = x;
    if (d.b === 'c' && !d.pick.c) d.pick.c = pick(Object.keys(WEAPONS));
    if (d.pick[d.a] && d.pick[d.b]) {
      const x1 = d.pick[d.a], x2 = d.pick[d.b], win = x1 === x2 ? null : WEAPONS[x1] === x2 ? 'a' : 'b';
      if (win === 'a') d.sa++; if (win === 'b') d.sb++;
      d.last = { x1, x2, win, id: ++st.id }; d.n++;
      st.phase = 'duelshow'; st.deadline = now() + 2300;
    }
    return true;
  }
  endDuel() {
    const st = this.st, d = st.duel, A = this.name(d.a), won = d.sa > d.sb;
    if (d.b === 'c') { if (won) this.gain(d.a, 4); const x = won ? 4 : this.lose(d.a, 2); return this.show(d.a, '🏛️', won ? 'Champion battu : +4 Zitoun' : 'Le Champion gagne', won ? `${A} fait vibrer le Colisée !` : `${A} perd ${x} Zitoun.`, won ? 'good' : 'bad'); }
    if (d.b === 'h') {
      if (won) { const x = Math.min(6, st.loot); st.loot -= x; this.gain(d.a, x); return this.show(d.a, '🏛️', `Haz est battu : +${x} Zitoun`, `${A} lui reprend son butin !`, 'good', 3600); }
      const x = this.protected(d.a) ? 0 : this.lose(d.a, 3); st.loot += x; this.wound(d.a, 1); return this.show(d.a, '😈', 'Haz gagne le duel', `${A} est blessé et perd ${x} Zitoun.`, 'bad', 3600);
    }
    const [w, l] = won ? [d.a, d.b] : [d.b, d.a], x = this.lose(l, 4); this.gain(w, x);
    this.show(d.a, '🏛️', `${this.name(w)} gagne le duel`, `Il prend ${x} Zitoun à ${this.name(l)}.`, won ? 'good' : 'bad', 3400);
  }

  // ---------- Haz ----------
  route(from, ok) {
    const prev = { [from]: -1 }, q = [from];
    while (q.length) { const i = q.shift(); if (i !== from && ok(i)) { const r = []; for (let j = i; j !== from; j = prev[j]) r.unshift(j); return r; } for (const j of NEAR[i]) if (!(j in prev)) { prev[j] = i; q.push(j); } }
    return [];
  }
  prey(at) { const st = this.st; return this.safe(at) ? [] : st.hunters.filter(i => st.pos[i] === at && !st.hurt[i] && !this.protected(i)).sort((a, b) => st.z[b] - st.z[a]); }
  hazLand(at) {
    const st = this.st, H = this.hazName(), t = st.traps.find(q => q.at === at);
    if (t) { st.traps = st.traps.filter(q => q !== t); st.hskip++; return this.show('h', '🪤', 'Haz est pris au piège !', `Le piège de ${this.name(t.p)} l’a eu. Il perdra son prochain tour.`, 'good', 3600); }
    const v = this.prey(at)[0];
    if (v != null) {
      const s = st.items[v].indexOf('bouclier');
      if (s >= 0) { st.items[v].splice(s, 1); st.hit = { v, n: 0, block: 1, id: ++st.id }; return this.show('h', '🛡️', 'Attaque bloquée !', `Le bouclier de ${this.name(v)} se brise, mais ses Zitoun sont saufs.`, 'good', 3600); }
      const n = this.lose(v, LEVELS[this.cfg.level].steal + (st.king.k === 'haz' ? 2 : 0));
      st.loot += n; st.hurt[v] = 2; st.hit = { v, n, id: ++st.id };
      return this.show('h', '😈', `Haz attrape ${this.name(v)} !`, `${n ? `Il lui vole ${n} Zitoun et le blesse` : 'Il n’a rien à voler, mais il le blesse'} pour 2 tours.`, 'bad', 3800);
    }
    const k = NODES[at].k;
    if (k === 'chateau') return this.audience('h');
    if (k === 'jardin' && st.garden[at]) { const n = Math.min(2, st.garden[at]); st.garden[at] = 0; st.loot += n; return this.show('h', '🌿', 'Haz ravage le Jardin', `${H} en vole ${n} et piétine le reste.`, 'bad'); }
    if (k === 'brigands') {
      const r = st.hunters.filter(i => st.z[i] > 0 && !this.protected(i)).sort((a, b) => st.z[b] - st.z[a])[0];
      if (r != null) { const n = this.lose(r, 2); st.loot += n; return this.show('h', '🗡️', 'Haz paie les brigands', `Ils volent ${n} Zitoun à ${this.name(r)} pour lui.`, 'bad'); }
    }
    this.show('h', '🐾', 'Haz rôde…', `${H} s’arrête : ${PLACES[k].n}.`, '', 1500);
  }
  hazBest() {
    const st = this.st; let top = null, sc = -1e9;
    for (const m of st.moves) {
      let s = Math.random();
      const v = this.prey(m.to)[0];
      if (v != null) s += 20 + Math.min(st.z[v], 8) * 3;
      else {
        const r = this.route(m.to, i => this.prey(i).some(p => st.z[p] > 0)); if (r.length) s += 9 - r.length;
        const k = NODES[m.to].k;
        if (k === 'jardin') s += Math.min(2, st.garden[m.to]) * 2; if (k === 'brigands') s += 5; if (k === 'chateau' && st.king.k !== 'haz') s += 6;
      }
      if (s > sc) { sc = s; top = m; }
    }
    return top;
  }

  // ---------- Fin ----------
  endTurn() {
    const st = this.st, w = st.who;
    if (this.checkWin()) return;
    if (w !== 'h') {
      if (st.dbl && !st.again && st.hurt[w] <= 0) { st.again = 1; st.dbl = false; st.res = null; this.say(`Double ! ${this.name(w)} rejoue.`); return this.toRoll(); }
      if (st.hurt[w] > 0) st.hurt[w]--;
    }
    st.dbl = false; this.nextTurn();
  }
  checkWin() {
    const st = this.st, top = st.hunters.filter(i => st.z[i] >= this.cfg.goal).sort((a, b) => st.z[b] - st.z[a] || (b === st.who) - (a === st.who));
    if (st.phase === 'over') return true;
    if (top.length) { this.win(top[0]); return true; }
    if (st.loot >= this.hazGoal()) { this.win('h'); return true; }
    return false;
  }
  win(w) {
    const st = this.st, hs = st.hunters.slice().sort((a, b) => (b === w) - (a === w) || st.z[b] - st.z[a]);
    st.winner = w; st.res = st.ev = st.mini = st.duel = null; st.moves = [];
    if (w === 'h') { if (st.hz >= 0) this.addScore(st.hz, 3); this.say(`${this.hazName()} a volé ${st.loot} Zitoun : il gagne la partie !`); }
    else { if (this.seats.length > 1) hs.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k)); this.say(`${this.name(w)} a réuni ${st.z[w]} Zitoun : victoire !`); }
    st.rank = w === 'h' ? ['h', ...hs] : [...hs, 'h'];
    this.finish();
  }

  // ---------- Actions ----------
  act(i, a) {
    const st = this.st;
    if (!st || i < 0 || !a || st.phase === 'over') return;
    const w = i === st.hz ? 'h' : i;
    if (st.phase === 'role') {
      if (a.a !== 'role') return;
      st.votes[i] = a.yes ? 1 : 0;
      if (this.seats.every((s, k) => this.absent(k) || k in st.votes)) this.pickHaz();
      return this.after();
    }
    if (st.phase === 'duel' && a.a === 'arme') { if (this.strike(w, a.x)) this.after(); return; }
    if (w !== st.who) return;
    let ok = false;
    if (st.phase === 'roll') {
      if (a.a === 'roll') { this.roll({ sprint: !!a.sprint }); ok = true; }
      if (a.a === 'item' && w !== 'h') ok = this.useItem(w, a.k, a.n);
    } else if (st.phase === 'move' && a.a === 'move') ok = this.move(+a.to);
    else if (st.phase === 'event' && a.a === 'opt') ok = this.choose(w, String(a.id));
    else if (st.phase === 'mini' && a.a === 'mini') ok = this.tryMini(w, a.x);
    if (ok) this.after();
  }
  useItem(p, k, n) {
    const st = this.st, at = st.items[p].indexOf(k), N = this.name(p);
    if (at < 0) return false;
    if (k === 'potion') { if (!st.hurt[p]) return false; st.hurt[p] = 0; this.say(`${N} boit une potion : blessure guérie.`); }
    else if (k === 'piege') { if (st.traps.some(t => t.at === st.pos[p])) return false; st.traps.push({ at: st.pos[p], p }); this.say(`${N} prépare un mauvais coup…`); }
    else if (k === 'bottes') { n = Math.round(+n); if (!(n >= 1 && n <= 6)) return false; this.say(`${N} enfile ses Bottes et avance de ${n}.`); st.items[p].splice(at, 1); this.roll({ fix: n }); return true; }
    else return false;
    st.items[p].splice(at, 1);
    return true;
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'role') return this.pickHaz();
    if (st.phase === 'walk') return this.arrive();
    if (st.phase === 'show') return this.endTurn();
    if (st.phase === 'duelshow') return st.duel.sa >= 2 || st.duel.sb >= 2 || st.duel.n > 7 ? this.endDuel() : this.toDuel();
    if (st.phase === 'duel') { for (const w of [st.duel.a, st.duel.b]) if (st.phase === 'duel') this.strike(w, pick(Object.keys(WEAPONS))); return; }
    if (st.phase === 'mini') return this.endMini(false, 'Temps écoulé !');
    this.play1();
  }
  // Un coup joué automatiquement (robot, joueur absent ou temps écoulé)
  play1() {
    const st = this.st, w = st.who;
    if (st.phase === 'roll') {
      if (w === 'h') { const r = this.route(st.hpos, i => this.prey(i).some(p => st.z[p] > 0)); this.roll({ sprint: r.length > 3 }); return true; }
      if (st.hurt[w] && this.useItem(w, 'potion')) return true;
      if (this.auto(w) && !this.safe(st.pos[w]) && Math.random() < 0.6 && this.useItem(w, 'piege')) return true;
      this.roll(); return true;
    }
    if (st.phase === 'move') { const m = w === 'h' ? this.hazBest() : this.huntBest(w); return m ? this.move(m.to) : false; }
    if (st.phase === 'event') return this.choose(w, this.bestOpt(w));
    if (st.phase === 'mini') { this.endMini(Math.random() < 0.55); return true; }
    return false;
  }
  huntBest(p) {
    const st = this.st, V = { chemin: 0, porte: 1, jardin: 0, brigands: -1, boutique: 1, monstre: 1, defi: 2, colisee: 1.5, mystere: 1, fontaine: st.hurt[p] ? 4 : 1, bar: 1, taniere: st.hpos === LAIR ? -3 : 3, chateau: 3 };
    let top = null, sc = -1e9;
    for (const m of st.moves) {
      let s = m.z + V[NODES[m.to].k] + Math.random();
      if (st.garden[m.to]) s += st.garden[m.to]; if (st.chests.includes(m.to)) s += 5;
      if (!this.safe(m.to) && !this.protected(p) && !st.hurt[p]) { const r = this.route(st.hpos, i => i === m.to).length; if (r <= 4) s -= Math.min(st.z[p], 5) * (5 - r) * 0.2; }
      if (s > sc) { sc = s; top = m; }
    }
    return top;
  }
  bestOpt(w) {
    const st = this.st, ids = st.ev.opts.filter(o => !o.off).map(o => o.id), has = x => ids.includes(x), k = NODES[w === 'h' ? st.hpos : st.pos[w]].k;
    if (k === 'boutique') { if (has('bouclier') && !st.items[w].includes('bouclier') && st.z[w] >= 9) return 'bouclier'; return 'non'; }
    if (k === 'brigands') return st.z[w] < 2 || Math.random() < 0.6 ? 'battre' : 'payer';
    if (k === 'monstre') return MONSTERS[st.mon].need <= 4 || (MONSTERS[st.mon].need === 5 && Math.random() < 0.5) ? 'battre' : 'fuir';
    if (k === 'bar') return st.hurt[w] ? 'boire' : has('p5') && Math.random() < 0.3 ? 'p5' : has('p2') && Math.random() < 0.4 ? 'p2' : 'boire';
    if (k === 'chateau') return has('cadeau') && Math.random() < 0.6 ? 'cadeau' : 'parler';
    return pick(ids);
  }
  botMove() {
    const st = this.st;
    if (!st || st.phase === 'over') return false;
    if (st.phase === 'duel') { const w = [st.duel.a, st.duel.b].find(x => x !== 'c' && !st.duel.pick[x] && this.auto(x)); return w != null && this.strike(w, pick(Object.keys(WEAPONS))); }
    if (!['roll', 'move', 'event', 'mini'].includes(st.phase) || !this.auto(st.who)) return false;
    return this.play1();
  }
  schedule() {
    clearTimeout(this.botTimer);
    const st = this.st;
    if (!st || st.phase === 'over' || st.phase === 'role') return;
    const T = { roll: 900, move: 1300, event: 1900, mini: 4200, duel: 1500 }[st.phase];
    if (!T) return;
    // On repasse aussi pour les joueurs partis entre-temps
    this.botTimer = setTimeout(() => { if (this.botMove()) this.after(); else this.schedule(); }, T);
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat), hz = seat >= 0 && seat === st.hz, w = hz ? 'h' : seat;
    let mini = null;
    if (st.mini) { const { good, ...m } = st.mini; mini = m; }
    const d = st.duel;
    Object.assign(v, {
      cfg: this.cfg, hgoal: this.hazGoal(), hz: st.hz, hunters: st.hunters, order: st.order || [], z: st.z, pos: st.pos, hurt: st.hurt, items: st.items, laps: st.laps,
      hpos: st.hpos, loot: st.loot, hskip: st.hskip, sprint: st.sprint, king: st.king, drops: st.drops, chests: st.chests, garden: st.garden,
      // Les pièges restent secrets pour Haz
      traps: hz || seat < 0 ? [] : st.traps, who: st.who, turn: st.who === 'h' ? st.hz : st.who == null ? -1 : st.who, round: st.round, again: st.again || 0,
      dice: st.dice, dbl: st.dbl ? 1 : 0, rollId: st.rollId || 0, moves: w === st.who ? st.moves : [], walk: st.walk, ev: st.ev, mini, res: st.res, hit: st.hit || null, bump: st.bump || null,
      duel: d ? { a: d.a, b: d.b, sa: d.sa, sb: d.sb, n: d.n, done: Object.keys(d.pick), mine: d.pick[w] || null, last: d.last } : null,
      vote: st.phase === 'role' && seat in st.votes ? st.votes[seat] : null, winner: st.winner, rank: st.rank,
    });
    return v;
  }
}
P.games.chasse = ChasseRoom;
P.CHASSE = { NODES, PLACES, ITEMS, WNAME, CASTLE, GATE, LAIR };
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
