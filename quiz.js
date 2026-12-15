// Majin Game · Quiz culture G : 10 questions, jusqu'à 10 points chacune (plus tu es rapide, plus tu gagnes), −5 si faux
(function (P) {
const { now, shuffle, norm, clean } = P.util;
const FMT = { mix: 'Mélange', qcm: 'Choix multiple', img: 'Images', txt: 'Réponse écrite' };
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const bare = s => norm(String(s).replace(/^\s*(le|la|les|l’|l'|un|une|des)\s*/i, ''));
function okText(w, acc) {
  const g = bare(w); if (!g) return false;
  return acc.some(a => { const t = bare(a); return g === t || (t.length >= 5 && lev(g, t) <= 1); });
}
class QuizRoom extends P.PartyRoom {
  constructor(code) { super(code, 'quiz'); this.used = new Set(); }
  get min() { return 1; }
  get max() { return 12; }
  get minMsg() { return 'Il faut au moins 1 joueur.'; }
  cleanCfg(c) { return { time: [10, 15, 20].includes(+c.time) ? +c.time : 15, cat: P.QUIZ_CATS[c.cat] ? c.cat : 'all', fmt: FMT[c.fmt] ? c.fmt : 'mix' }; }
  pool(kind, n) {
    const cat = this.cfg.cat, src = kind === 'qcm' ? P.QUIZ : kind === 'img' ? P.QUIZ_IMG : P.QUIZ_TXT;
    let ids = src.map((q, i) => i).filter(i => cat === 'all' || src[i][0] === cat);
    let fresh = ids.filter(i => !this.used.has(kind + i));
    if (fresh.length < n) { ids.forEach(i => this.used.delete(kind + i)); fresh = ids; }
    return shuffle(fresh.slice()).slice(0, n).map(i => {
      this.used.add(kind + i);
      const q = src[i];
      if (kind === 'qcm') { const o = shuffle(q.slice(2)); return { t: 'qcm', c: q[0], q: q[1], o, k: o.indexOf(q[2]) }; }
      if (kind === 'img') { const o = shuffle(q.slice(3)); return { t: 'img', c: q[0], pic: q[1], q: q[2], o, k: o.indexOf(q[3]) }; }
      return { t: 'txt', c: q[0], q: q[1], acc: q[2] };
    });
  }
  begin() {
    const st = this.st, f = this.cfg.fmt;
    let qs;
    if (f === 'mix') { qs = [...this.pool('qcm', 5), ...this.pool('img', 3), ...this.pool('txt', 2)]; if (qs.length < 10) qs.push(...this.pool('qcm', 10 - qs.length)); qs = shuffle(qs); }
    else { qs = this.pool(f, 10); if (qs.length < 10) qs.push(...this.pool('qcm', 10 - qs.length)); }
    st.qs = qs.slice(0, 10);
    st.n = -1; st.pts = this.seats.map(() => 0); st.ok = this.seats.map(() => 0); st.time = this.seats.map(() => 0);
    this.say('10 questions. Bonne réponse : de 5 à 10 points selon ta rapidité. Mauvaise réponse : −5. Qui fera 100 ?');
    this.next();
  }
  dur() { const q = this.st.qs[this.st.n]; return (this.cfg.time + (q && q.t === 'txt' ? 10 : 0)) * 1000; }
  next() {
    const st = this.st;
    st.n++;
    if (st.n >= st.qs.length) return this.end();
    st.phase = 'q'; st.ans = {}; st.gain = {}; st.t0 = now(); st.deadline = now() + this.dur();
  }
  reveal() {
    const st = this.st;
    for (const [i, g] of Object.entries(st.gain)) { st.pts[i] += g; if (g > 0) st.ok[i]++; }
    st.phase = 'rev'; st.deadline = now() + 5000;
  }
  end() {
    const st = this.st;
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a] || st.time[a] - st.time[b]);
    st.rank = order;
    if (this.seats.length > 1) order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`Fin du quiz ! ${this.name(order[0])} termine avec ${st.pts[order[0]]} / 100.`);
    this.finish();
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase !== 'q' || p < 0 || !a || st.ans[p] != null) return;
    const q = st.qs[st.n], spent = now() - st.t0, left = Math.max(0, 1 - spent / this.dur());
    let good;
    if (q.t === 'txt') { if (a.a !== 'txt') return; const w = clean(a.w, 40); if (!w) return; st.ans[p] = w; good = okText(w, q.acc); }
    else { if (a.a !== 'ans') return; const k = Number(a.k); if (!(k >= 0 && k < 4)) return; st.ans[p] = k; good = k === q.k; }
    st.time[p] += spent;
    st.gain[p] = good ? 5 + Math.round(5 * left) : -5;
    if (this.seats.every((s, i) => st.ans[i] != null)) this.reveal();
    this.after();
  }
  timeout() { if (this.st.phase === 'q') this.reveal(); else if (this.st.phase === 'rev') this.next(); }
  view(seat) {
    const st = this.st, v = this.baseView(seat), q = st.qs[Math.min(st.n, st.qs.length - 1)];
    const rev = st.phase === 'rev' || st.phase === 'over';
    Object.assign(v, { q: st.n + 1, total: st.qs.length, cat: P.QUIZ_CATS[q.c], qt: q.t, question: q.q, pic: q.pic || null, opts: q.o || null, pts: st.pts, ok: st.ok, cfg: this.cfg, dur: this.dur() });
    v.pl.forEach((x, i) => { x.ans = st.ans && st.ans[i] != null ? 1 : 0; });
    if (rev) { v.k = q.k; v.good = q.acc ? q.acc[0] : null; v.picks = st.ans; v.gain = st.gain; }
    if (st.phase === 'over') v.rank = st.rank;
    v.my = seat >= 0 ? { ans: st.ans ? st.ans[seat] ?? null : null } : null;
    return v;
  }
}
P.games.quiz = QuizRoom;
P.QUIZ_FMT = FMT;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
