// Majin Game · Quiz culture G : 10 questions, 10 points chacune, sur 100
(function (P) {
const { now, shuffle } = P.util;
class QuizRoom extends P.PartyRoom {
  constructor(code) { super(code, 'quiz'); this.used = new Set(); }
  get min() { return 1; }
  get max() { return 12; }
  get minMsg() { return 'Il faut au moins 1 joueur.'; }
  cleanCfg(c) { return { time: [10, 15, 20].includes(+c.time) ? +c.time : 15, cat: P.QUIZ_CATS[c.cat] ? c.cat : 'all' }; }
  begin() {
    const st = this.st, cat = this.cfg.cat;
    let pool = P.QUIZ.map((q, i) => i).filter(i => cat === 'all' || P.QUIZ[i][0] === cat);
    let fresh = pool.filter(i => !this.used.has(i));
    if (fresh.length < 10) { pool.forEach(i => this.used.delete(i)); fresh = pool; }
    const qs = shuffle(fresh.slice()).slice(0, 10);
    qs.forEach(i => this.used.add(i));
    st.qs = qs.map(i => { const q = P.QUIZ[i], opts = shuffle(q.slice(2)); return { c: q[0], q: q[1], o: opts, k: opts.indexOf(q[2]) }; });
    st.n = -1; st.pts = this.seats.map(() => 0); st.ok = this.seats.map(() => 0);
    this.say('10 questions, 10 points par bonne réponse : qui fera 100 / 100 ?');
    this.next();
  }
  next() {
    const st = this.st;
    st.n++;
    if (st.n >= st.qs.length) return this.end();
    st.phase = 'q'; st.ans = {}; st.at = {}; st.t0 = now(); st.deadline = now() + this.cfg.time * 1000;
  }
  reveal() {
    const st = this.st, q = st.qs[st.n];
    const good = Object.keys(st.ans).map(Number).filter(i => st.ans[i] === q.k);
    good.forEach(i => { st.pts[i] += 10; st.ok[i] += 1; });
    st.phase = 'rev'; st.deadline = now() + 4000;
  }
  end() {
    const st = this.st;
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a] || (st.time[a] || 0) - (st.time[b] || 0));
    st.rank = order;
    // Score total : 3 points au premier, 2 au deuxième, 1 au troisième (à plusieurs)
    if (this.seats.length > 1) order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`Fin du quiz ! ${this.name(order[0])} gagne avec ${st.pts[order[0]]} / 100.`);
    this.finish();
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase !== 'q' || p < 0 || !a || a.a !== 'ans' || st.ans[p] != null) return;
    const k = Number(a.k);
    if (!(k >= 0 && k < 4)) return;
    st.ans[p] = k; st.time = st.time || {}; st.time[p] = (st.time[p] || 0) + (now() - st.t0);
    if (this.seats.every((s, i) => st.ans[i] != null)) this.reveal();
    this.after();
  }
  timeout() { if (this.st.phase === 'q') this.reveal(); else if (this.st.phase === 'rev') this.next(); }
  view(seat) {
    const st = this.st, v = this.baseView(seat), q = st.qs[Math.min(st.n, st.qs.length - 1)];
    v.q = st.n + 1; v.total = st.qs.length; v.cat = P.QUIZ_CATS[q.c];
    v.question = q.q; v.opts = q.o;
    v.pts = st.pts; v.ok = st.ok; v.cfg = this.cfg;
    v.pl.forEach((x, i) => { x.ans = st.ans && st.ans[i] != null ? 1 : 0; });
    if (st.phase === 'rev' || st.phase === 'over') { v.k = q.k; v.picks = st.ans; }
    if (st.phase === 'over') v.rank = st.rank;
    v.my = seat >= 0 ? { ans: st.ans ? st.ans[seat] ?? null : null } : null;
    return v;
  }
}
P.games.quiz = QuizRoom;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
