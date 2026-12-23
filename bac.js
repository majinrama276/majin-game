// Majin Game · Petit Bac : une lettre, des catégories, le plus vite possible.
(function (P) {
const { now, clean, shuffle, pick, norm, clampN, less, dropIn } = P.util;
// Catégories proposées (l'hôte en coche 3 à 10)
const CATS = {
  prenom: 'Prénom', pays: 'Pays', ville: 'Ville', animal: 'Animal', fruit: 'Fruit ou légume', metier: 'Métier',
  objet: 'Objet', sport: 'Sport ou loisir', plat: 'Plat ou aliment', corps: 'Partie du corps', vetement: 'Vêtement',
  marque: 'Marque', celeb: 'Personne célèbre', film: 'Film ou série', couleur: 'Couleur', nature: 'Dans la nature',
};
const DEF = ['prenom', 'pays', 'ville', 'animal', 'fruit', 'metier'];
// Mots connus des robots
const WORDS = {
  prenom: 'Adam Alice Amine Anaïs Bilal Bastien Camille Chloé Clément Dalia David Dina Emma Élias Enzo Fatima Farid Florian Gabriel Gaëlle Hugo Hana Ilyes Inès Jade Jules Karim Kenza Lucas Léa Lina Malik Manon Mehdi Nadia Nathan Noé Océane Omar Paul Pauline Quentin Rayan Rose Sami Sarah Sofia Théo Thomas Ugo Ulysse Valentin Victoire Walid Wendy Xavier Yanis Yasmine Zoé Zakaria',
  pays: 'Algérie Allemagne Argentine Australie Belgique Brésil Bolivie Canada Chine Chili Danemark Égypte Espagne Équateur Finlande France Gabon Grèce Guinée Haïti Hongrie Inde Irlande Italie Japon Jordanie Kenya Koweït Liban Luxembourg Maroc Mexique Mali Niger Norvège Nigeria Oman Ouganda Pérou Portugal Pologne Qatar Roumanie Russie Sénégal Suisse Suède Tunisie Turquie Thaïlande Ukraine Uruguay Venezuela Vietnam Yémen Zambie Zimbabwe',
  ville: 'Alger Amsterdam Athènes Bordeaux Barcelone Berlin Casablanca Cannes Dakar Dijon Dublin Édimbourg Évry Florence Fès Genève Grenoble Hambourg Helsinki Istanbul Ispahan Jérusalem Johannesburg Kyoto Kinshasa Lyon Lille Londres Marseille Madrid Montréal Nantes Nice Naples Oran Oslo Paris Prague Québec Quimper Rabat Rome Rennes Strasbourg Séville Tunis Toulouse Tokyo Ulm Valence Venise Varsovie Washington Yaoundé Zurich Zagreb',
  animal: 'Aigle Antilope Baleine Blaireau Chameau Chat Dauphin Dromadaire Éléphant Écureuil Faucon Fourmi Girafe Gorille Hérisson Hibou Iguane Impala Jaguar Kangourou Koala Lion Lapin Loup Marmotte Mouton Nasique Ours Otarie Panthère Perroquet Quetzal Renard Requin Serpent Singe Tigre Tortue Urubu Vache Vautour Wapiti Yack Zèbre',
  fruit: 'Abricot Ananas Artichaut Banane Brocoli Cerise Carotte Datte Endive Épinard Fraise Figue Framboise Goyave Groseille Haricot Igname Jujube Kiwi Litchi Mangue Melon Navet Noix Orange Olive Poire Pomme Poireau Quetsche Radis Raisin Salade Tomate Topinambour Ugli Vanille Yuzu Zeste',
  metier: 'Avocat Architecte Boulanger Boucher Coiffeur Cuisinier Dentiste Docteur Électricien Enseignant Facteur Fleuriste Garagiste Guide Horloger Infirmier Ingénieur Jardinier Journaliste Kinésithérapeute Libraire Maçon Médecin Notaire Opticien Pompier Plombier Pilote Quincaillier Restaurateur Serveur Serrurier Taxi Traducteur Urbaniste Vétérinaire Vendeur Zoologiste',
  objet: 'Aiguille Assiette Ballon Bouteille Couteau Crayon Chaise Dé Drap Éponge Écharpe Fourchette Fauteuil Gomme Guitare Horloge Hamac Imprimante Jumelles Jouet Lampe Livre Marteau Miroir Montre Nappe Oreiller Ordinateur Parapluie Peigne Quille Règle Réveil Stylo Savon Tasse Téléphone Tournevis Urne Valise Verre Xylophone Yoyo Zip',
  sport: 'Aviron Athlétisme Basket Boxe Badminton Cyclisme Canoë Danse Dessin Escalade Escrime Football Foot Golf Gymnastique Handball Hockey Judo Jogging Karaté Kayak Lecture Lutte Marathon Natation Ouvrage Pétanque Plongée Quilles Rugby Randonnée Ski Surf Tennis Tir Ultimate Volley Voile Yoga Zumba',
  plat: 'Aubergine Baguette Brioche Couscous Crêpe Croissant Dinde Éclair Escalope Fromage Frites Gaufre Gratin Hamburger Harira Jambon Kebab Lasagnes Lentilles Mafé Moussaka Nems Nouilles Omelette Pizza Paella Quiche Raclette Ratatouille Salade Sushi Tajine Tacos Tartiflette Udon Vermicelles Yaourt Yassa',
  corps: 'Artère Bouche Bras Cheville Cou Coude Dent Doigt Épaule Estomac Fesse Front Foie Genou Gorge Hanche Index Intestin Jambe Joue Langue Lèvre Main Menton Nez Nuque Œil Oreille Orteil Pied Poignet Pouce Rein Rotule Sourcil Tibia Talon Tête Ventre Vertèbre',
  vetement: 'Anorak Blouson Bonnet Bottes Casquette Chemise Chaussette Doudoune Débardeur Écharpe Espadrilles Foulard Gilet Gants Haut Imperméable Jean Jupe Kimono Legging Manteau Mocassins Nœud Pantalon Pull Pyjama Robe Short Sweat Tunique Tablier Uniforme Veste Kway',
  marque: 'Adidas Apple Bic Carrefour Citroën Danone Décathlon Evian Ford Fnac Google Gucci Haribo Honda Ikea Intel Kinder Lego Lacoste Michelin Nike Nestlé Orangina Peugeot Puma Renault Samsung Sony Toyota Total Uber Volvo Yamaha Zara',
  couleur: 'Argent Azur Beige Blanc Bleu Bordeaux Cyan Corail Doré Écarlate Émeraude Fuchsia Gris Grenat Indigo Ivoire Jaune Kaki Lavande Lilas Marron Magenta Noir Orange Ocre Pourpre Prune Rose Rouge Rubis Saumon Sable Turquoise Taupe Vert Violet',
  nature: 'Arbre Algue Buisson Branche Cascade Champignon Colline Désert Dune Étang Écorce Falaise Feuille Fleur Glacier Grotte Herbe Île Jungle Lac Lierre Montagne Mousse Nuage Océan Orage Pierre Plage Rocher Rivière Sable Sapin Source Tempête Torrent Univers Vallée Volcan',
};
const BY = {};
for (const [k, s] of Object.entries(WORDS)) { BY[k] = {}; for (const w of s.split(' ')) { const L = norm(w)[0]; (BY[k][L] = BY[k][L] || []).push(w); } }
const EASY = 'ABCDEFGHIJLMNOPRSTV', ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BOTS = ['Robot Plume', 'Robot Gribouille', 'Robot Encre'];
// Forme comparable d'une réponse : sans article, accents, espaces ni s final
const key = s => { let n = clean(s, 40).toLowerCase().replace(/^(le|la|les|un|une|des|du|l')\s*/i, '').replace(/^l[’']\s*/, ''); n = norm(n); return n.length > 3 ? n.replace(/s$/, '') : n; };
const okStart = (s, L) => { const n = norm(clean(s, 40).toLowerCase().replace(/^(le|la|les|un|une|des|du)\s+/i, '').replace(/^l[’']\s*/, '')); return n.length >= 2 && n[0] === L.toLowerCase(); };

class BacRoom extends P.PartyRoom {
  constructor(code) { super(code, 'bac'); }
  get min() { return 1; }
  get max() { return 12; }
  get minMsg() { return 'Il faut au moins 1 joueur.'; }
  cleanCfg(c) {
    let cats = Array.isArray(c.cats) ? c.cats.filter((k, i, a) => CATS[k] && a.indexOf(k) === i).slice(0, 10) : [];
    if (cats.length < 3) cats = DEF.slice();
    return { rounds: clampN(c.rounds, 26, 5), time: [60, 90, 120, 180].includes(+c.time) ? +c.time : 90, cats, hard: !!c.hard, bots: ['auto', '0', '1', '2', '3'].includes(String(c.bots)) ? String(c.bots) : 'auto' };
  }
  bots() {
    const humans = this.players.filter(p => p.online).length;
    const n = this.cfg.bots === 'auto' ? (humans === 1 ? 2 : 0) : +this.cfg.bots;
    return BOTS.slice(0, Math.max(0, Math.min(this.max - humans, n)));
  }
  begin() {
    const st = this.st, n = this.seats.length;
    st.round = 0; st.pts = this.seats.map(() => 0); st.usedL = [];
    this.say(`Petit Bac en ${this.cfg.rounds} lettre${this.cfg.rounds > 1 ? 's' : ''} : ${this.cfg.cats.length} catégories, ${this.cfg.time} s par lettre.`);
    this.newLetter();
  }
  // Les catégories sont figées le temps d'une lettre : de nouveaux réglages valent dès la lettre suivante
  get cats() { return (this.st && this.st.cats) || this.cfg.cats; }
  clockKey() { return this.st.phase === 'write' && this.st.stopBy < 0 ? 'time' : null; }
  addSeat() {
    const st = this.st;
    st.pts.push(0); st.ans.push(st.phase === 'write' ? this.botAnswers(st.L) : this.cats.map(() => ''));
    if (st.res) st.res.push(this.cats.map(() => 0));
    if (st.gain) st.gain.push(0);
  }
  dropSeat(i) {
    const st = this.st;
    this.seats.splice(i, 1);
    for (const k of ['pts', 'ans', 'res', 'gain']) if (st[k]) st[k].splice(i, 1);
    st.stopBy = st.stopBy === i ? -1 : less(st.stopBy, i);
    st.ready = dropIn(st.ready, i);
    const rej = {};
    for (const [id, who] of Object.entries(st.rej || {})) { const [p, k] = id.split(':').map(Number); if (p !== i) rej[less(p, i) + ':' + k] = dropIn(who, i); }
    st.rej = rej;
    if (st.phase === 'vote' && this.humansIn().length && this.humansIn().every(j => st.ready.includes(j))) this.score();
  }
  newLetter() {
    const st = this.st;
    st.round++; st.cats = this.cfg.cats.slice();
    if (st.round > this.cfg.rounds) return this.end();
    let pool = (this.cfg.hard ? ALL : EASY).split('').filter(l => !st.usedL.includes(l));
    if (!pool.length) { st.usedL = []; pool = (this.cfg.hard ? ALL : EASY).split(''); }
    const L = pick(pool); st.usedL.push(L);
    Object.assign(st, { L, phase: 'write', ans: this.seats.map(() => this.cats.map(() => '')), stopBy: -1, rej: {}, ready: [], res: null, gain: null });
    st.deadline = now() + this.cfg.time * 1000;
    this.seats.forEach((s, i) => { if (s.k === 'bot') st.ans[i] = this.botAnswers(L); });
    this.say(`Lettre ${st.round} / ${this.cfg.rounds} : ${L} !`);
  }
  botAnswers(L) {
    const l = L.toLowerCase();
    return this.cats.map(c => { const list = (BY[c] || {})[l]; return list && Math.random() < 0.72 ? pick(list) : ''; });
  }
  filled(i) { return this.st.ans[i].filter(w => okStart(w, this.st.L)).length; }
  humansIn() { return this.seats.map((s, i) => i).filter(i => this.seats[i].k !== 'bot' && (this.players.find(p => p.pid === this.seats[i].pid) || {}).online); }
  act(p, a) {
    const st = this.st;
    if (!st || p < 0 || !a) return;
    if (st.phase === 'write' && (a.a === 'save' || a.a === 'stop')) {
      if (Array.isArray(a.w)) st.ans[p] = this.cats.map((c, k) => clean(a.w[k], 30));
      if (a.a === 'stop') {
        if (st.stopBy >= 0 || this.filled(p) < this.cats.length) return this.after();
        st.stopBy = p; st.deadline = Math.min(st.deadline, now() + 5000);
        this.say(`${this.name(p)} crie STOP ! Plus que 5 secondes.`);
        return this.after();
      }
      return; // sauvegarde silencieuse
    }
    if (st.phase === 'vote') {
      if (a.a === 'rej') {
        const i = +a.i, k = +a.k;
        if (!(i >= 0 && i < this.seats.length) || i === p || !(k >= 0 && k < this.cats.length) || !st.ans[i][k]) return;
        const id = i + ':' + k, s = new Set(st.rej[id] || []);
        s.has(p) ? s.delete(p) : s.add(p); st.rej[id] = [...s];
        return this.after();
      }
      if (a.a === 'ready') {
        if (!st.ready.includes(p)) st.ready.push(p);
        if (this.humansIn().every(i => st.ready.includes(i))) this.score();
        return this.after();
      }
    }
  }
  // Une réponse est refusée si elle ne commence pas par la lettre, ou si la majorité des autres joueurs la refuse
  valid(i, k) {
    const st = this.st, w = st.ans[i][k];
    if (!okStart(w, st.L)) return false;
    const voters = this.humansIn().filter(j => j !== i).length;
    const r = (st.rej[i + ':' + k] || []).length;
    return !(voters && r * 2 > voters);
  }
  score() {
    const st = this.st, n = this.seats.length;
    st.res = this.seats.map(() => this.cats.map(() => 0));
    this.cats.forEach((c, k) => {
      const keys = {};
      for (let i = 0; i < n; i++) if (this.valid(i, k)) { const kk = key(st.ans[i][k]); keys[kk] = (keys[kk] || 0) + 1; }
      for (let i = 0; i < n; i++) st.res[i][k] = this.valid(i, k) ? (keys[key(st.ans[i][k])] > 1 ? 5 : 10) : 0;
    });
    st.gain = st.res.map(r => r.reduce((a, b) => a + b, 0));
    st.gain.forEach((g, i) => st.pts[i] += g);
    const best = Math.max(...st.gain), who = st.gain.map((g, i) => g === best ? i : -1).filter(i => i >= 0);
    this.say(`Lettre ${st.L} : ${who.map(i => this.name(i)).join(', ')} marque${who.length > 1 ? 'nt' : ''} le plus (+${best}).`);
    st.phase = 'show'; st.deadline = now() + 9000;
  }
  timeout() {
    const st = this.st;
    if (st.phase === 'write') {
      st.phase = 'vote';
      const humans = this.humansIn();
      // Personne avec qui débattre (seul ou avec des robots seulement contre soi) : on compte tout de suite
      if (humans.length <= 1 && !this.seats.some(s => s.k === 'bot')) return this.score();
      st.deadline = now() + Math.min(60000, 25000 + 3000 * this.cats.length);
      this.say('Temps écoulé ! Vérifiez les réponses : touchez celles qui ne sont pas valables.');
    } else if (st.phase === 'vote') this.score();
    else if (st.phase === 'show') this.newLetter();
  }
  end() {
    const st = this.st;
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a]);
    st.rank = order; st.phase = 'over';
    if (this.seats.length > 1) order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(this.seats.length > 1 ? `${this.name(order[0])} gagne avec ${st.pts[order[0]]} points !` : `Score final : ${st.pts[0]} points.`);
    this.finish();
  }
  view(seat) {
    const st = this.st, v = this.baseView(seat);
    Object.assign(v, { round: st.round, rounds: this.cfg.rounds, L: st.L, cats: this.cats.map(c => CATS[c]), pts: st.pts, rank: st.rank, stopBy: st.stopBy, dur: this.cfg.time * 1000 });
    if (st.phase === 'write') {
      v.mine = seat >= 0 ? st.ans[seat] : null;
      v.fill = this.seats.map((s, i) => this.filled(i));
    } else if (st.ans) {
      v.ans = st.ans; v.ready = st.ready; v.res = st.res; v.gain = st.gain;
      v.ok = st.ans.map((r, i) => r.map((w, k) => this.valid(i, k)));
      v.rej = this.seats.map((s, i) => this.cats.map((c, k) => (st.rej[i + ':' + k] || []).length));
      v.myRej = seat >= 0 ? Object.keys(st.rej).filter(id => st.rej[id].includes(seat)) : [];
    }
    return v;
  }
}
P.games.bac = BacRoom;
P.BAC_CATS = CATS; P.BAC_DEF = DEF;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
