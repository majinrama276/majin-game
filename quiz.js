// Majin Game · Quiz culture G : 10 questions, de 10 points à 0 avec le chrono (seul le premier peut avoir 10), −5 si faux
(function (P) {
const { now, shuffle, norm, clean, clampN, dropIn, dropKey } = P.util;
const LVL = { mix: 'Mélange', 1: 'Débutant', 2: 'Intermédiaire', 3: 'Expert' };
const FMT = { mix: 'Mélange', qcm: 'Choix multiple', photo: 'Photos', txt: 'Réponse écrite' };
const strip = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, 120);
// Cherche la photo principale de chaque article Wikipédia, puis son auteur et sa licence sur Wikimedia Commons
async function wikiPhotos(titles) {
  const out = {};
  if (typeof fetch !== 'function' || !titles.length) return out;
  const get = async u => { const r = await fetch(u, { headers: { 'Api-User-Agent': 'MajinGame/1.0' } }); return r.json(); };
  const q = titles.map(t => t.replace(/’/g, "'"));
  const j = await get('https://fr.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=name|thumbnail&pithumbsize=600&titles=' + encodeURIComponent(q.join('|')));
  const alias = {};
  for (const n of [...(j.query.normalized || []), ...(j.query.redirects || [])]) alias[n.to] = n.from;
  const back = t => { let x = t; for (let k = 0; k < 3 && alias[x]; k++) x = alias[x]; return x; };
  const files = {};
  for (const pg of Object.values(j.query.pages || {})) if (pg.pageimage && pg.thumbnail) files[back(pg.title)] = { file: pg.pageimage, src: pg.thumbnail.source };
  const names = [...new Set(Object.values(files).map(f => 'File:' + f.file))];
  if (!names.length) return out;
  const m = await get('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles=' + encodeURIComponent(names.join('|')));
  const meta = {};
  for (const pg of Object.values(m.query.pages || {})) {
    const e = pg.imageinfo && pg.imageinfo[0] && pg.imageinfo[0].extmetadata;
    if (e) meta[pg.title.replace(/^File:/, '').replace(/ /g, '_')] = { a: strip(e.Artist && e.Artist.value) || 'Auteur inconnu', l: strip(e.LicenseShortName && e.LicenseShortName.value) || 'licence libre' };
  }
  for (const [t, f] of Object.entries(files)) {
    const k = f.file.replace(/ /g, '_'), x = meta[k];
    if (x) out[t.replace(/'/g, '’')] = out[t] = { src: f.src, credit: `Image : ${x.a} · ${x.l} · Wikimedia Commons`, page: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(k) };
  }
  return out;
}
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const bare = s => norm(String(s).replace(/^\s*(le|la|les|l’|l'|un|une|des)\s*/i, ''));
function okText(w, acc) {
  const g = bare(w); if (!g) return false;
  return acc.some(a => { const t = bare(a); return g === t || (t.length >= 5 && lev(g, t) <= 1); });
}
// Part du chrono pendant laquelle 10 points restent possibles
const GRACE = 0.25;
class QuizRoom extends P.PartyRoom {
  constructor(code) { super(code, 'quiz'); this.used = new Set(); }
  get min() { return 1; }
  get max() { return 12; }
  get minMsg() { return 'Il faut au moins 1 joueur.'; }
  cleanCfg(c) { return { time: [15, 20, 30].includes(+c.time) ? +c.time : 20, cat: P.QUIZ_CATS[c.cat] ? c.cat : 'all', fmt: FMT[c.fmt] ? c.fmt : 'mix', lvl: LVL[c.lvl] ? String(c.lvl) : 'mix', nq: clampN(c.nq, 30, 10) }; }
  pool(kind, n) {
    const cat = this.cfg.cat, src = kind === 'qcm' ? P.QUIZ : kind === 'photo' ? P.QUIZ_PHOTO : P.QUIZ_TXT;
    const lv = (P.QUIZ_LV && P.QUIZ_LV[kind]) || [], want = this.cfg.lvl;
    const qText = q => kind === 'photo' ? q[2] : q[1];
    // « Football uniquement » reprend aussi les photos et questions de sport qui parlent de foot
    const fits = q => cat === 'all' || q[0] === cat || (cat === 'foot' && q[0] === 'sport' && /foot|ballon d’or|coupe du monde/i.test(qText(q)));
    const all = src.map((q, i) => i).filter(i => fits(src[i]));
    // Niveau choisi d'abord ; s'il manque des questions, on complète avec le niveau le plus proche
    const near = want === 'mix' ? [null] : want === '1' ? ['1', '2', '3'] : want === '3' ? ['3', '2', '1'] : ['2', '1', '3'];
    const picked = [];
    for (const l of near) {
      if (picked.length >= n) break;
      const ids = all.filter(i => !l || String(lv[i] || 1) === l);
      const seen = this.seen || (this.seen = P.quizSeen ? P.quizSeen.get() : new Set());
      let fresh = ids.filter(i => !this.used.has(kind + i));
      const unseen = fresh.filter(i => !seen.has(kind + ':' + (kind === 'photo' ? src[i][1] : src[i][1])));
      if (unseen.length >= n - picked.length) fresh = unseen;
      if (fresh.length < n - picked.length && l === near[0]) { ids.forEach(i => this.used.delete(kind + i)); fresh = ids; }
      picked.push(...shuffle(fresh.slice()).slice(0, n - picked.length));
    }
    if (P.quizSeen) P.quizSeen.add(picked.map(i => kind + ':' + src[i][1]));
    return picked.map(i => {
      this.used.add(kind + i);
      const q = src[i];
      if (kind === 'qcm') { const o = shuffle(q.slice(2, 6)); return { t: 'qcm', c: q[0], q: q[1], o, k: o.indexOf(q[2]), note: q[6] || '' }; }
      if (kind === 'photo') {
        // Photo à choix multiple (toujours en débutant, une fois sur deux en intermédiaire et mélange, jamais en expert)
        const lvl = this.cfg.lvl, choix = lvl === '1' || (lvl !== '3' && Math.random() < 0.5);
        if (choix) {
          const kindOf = x => x[1].startsWith('Drapeau') ? 'flag' : /^Qui est cette /.test(x[2]) ? 'she' : /^Qui est/.test(x[2]) ? 'he' : 'place';
          const mine = kindOf(q), seen = new Set([norm(q[3][0])]);
          const rank = x => (x[2] === q[2] ? 0 : x[0] === q[0] ? 1 : 2);
          const others = shuffle(src.filter(x => x !== q && kindOf(x) === mine)).sort((a, b) => rank(a) - rank(b))
            .map(x => x[3][0]).filter(w => !seen.has(norm(w)) && seen.add(norm(w))).slice(0, 3);
          if (others.length === 3) { const o = shuffle([q[3][0], ...others]); return { t: 'pq', c: q[0], w: q[1], q: q[2], o, k: o.indexOf(q[3][0]), acc: q[3], id: kind + i }; }
        }
        return { t: 'photo', c: q[0], w: q[1], q: q[2], acc: q[3], id: kind + i };
      }
      return { t: 'txt', c: q[0], q: q[1], acc: q[2], note: q[3] || '' };
    });
  }
  // Prépare N questions selon les réglages (les photos se cherchent en ligne), puis appelle cb(questions)
  make(N, cb) {
    const f = this.cfg.fmt, nPh = Math.round(N * 0.4), nTx = Math.round(N * 0.2);
    let qs = [], photos = [];
    if (f === 'mix') { if (nPh) photos = this.pool('photo', Math.ceil(nPh * 1.6) + 2); qs = [...this.pool('qcm', N - nPh - nTx), ...this.pool('txt', nTx)]; }
    else if (f === 'photo') photos = this.pool('photo', Math.ceil(N * 1.6));
    else qs = this.pool(f, N);
    const want = f === 'mix' ? nPh : f === 'photo' ? N : 0;
    let done = false;
    const finish = got => {
      if (done) return; done = true;
      const ph = photos.filter(p => got[p.w]).slice(0, want).map(p => Object.assign(p, got[p.w]));
      photos.filter(p => !ph.includes(p)).forEach(p => this.used.delete(p.id));
      qs = shuffle([...qs, ...ph]);
      if (qs.length < N) qs.push(...this.pool('qcm', N - qs.length));
      cb(qs.slice(0, N));
    };
    if (want) wikiPhotos(photos.map(p => p.w)).then(finish, () => finish({})); else finish({});
    return () => finish({});
  }
  begin() {
    const st = this.st, zero = () => this.seats.map(() => 0);
    st.n = -1; st.pts = zero(); st.ok = zero(); st.time = zero();
    this.load();
  }
  load() {
    const st = this.st, N = this.cfg.nq, tok = st.tok = (st.tok || 0) + 1;
    st.qs = [{ t: 'qcm', c: 'div', q: '', o: [] }];
    st.phase = 'load'; st.deadline = now() + 9000;
    st.finishLoad = this.make(N, qs => this.whenLive(() => {
      if (this.st !== st || st.phase !== 'load' || st.tok !== tok) return;
      st.qs = qs;
      this.say(`${N} questions. Les points descendent de 10 à 0 avec le chrono, et seul le premier à bien répondre peut avoir 10. Mauvaise réponse : −5.`);
      this.next(); this.after();
    }));
  }
  clockKey() { return this.st.phase === 'q' ? 'time' : null; }
  // Nombre de questions, thème, niveau ou format changés en pleine partie : les questions suivantes sont refaites
  applyCfg(before) {
    const st = this.st, c = this.cfg;
    const same = before.cat === c.cat && before.fmt === c.fmt && before.lvl === c.lvl;
    if (same && before.nq === c.nq) return;
    if (st.phase === 'load') return this.load();
    const tok = st.tok = (st.tok || 0) + 1, cur = () => st.n + 1;
    if (same && c.nq < st.qs.length) { st.qs = st.qs.slice(0, Math.max(cur(), c.nq)); return; }
    const keep = same ? st.qs.length : cur();
    if (c.nq <= keep) { st.qs = st.qs.slice(0, keep); return; }
    this.make(c.nq - keep, qs => {
      if (this.st !== st || st.tok !== tok || st.phase === 'over') return;
      st.qs = [...st.qs.slice(0, Math.max(keep, cur())), ...qs].slice(0, Math.max(cur(), c.nq));
      this.after();
    });
  }
  dropSeat(i) {
    const st = this.st;
    this.seats.splice(i, 1);
    for (const k of ['pts', 'ok', 'time']) st[k].splice(i, 1);
    for (const k of ['ans', 'gain', 'good', 'tries', 'draft', 'at']) if (st[k]) st[k] = dropKey(st[k], i);
    st.order = dropIn(st.order, i);
    if (st.phase === 'q' && this.seats.length && this.seats.every((s, j) => st.ans[j] != null)) this.reveal();
  }
  dur() { const q = this.st.qs[this.st.n]; return (this.cfg.time + (q && (q.t === 'txt' || q.t === 'photo') ? 10 : q && q.t === 'pq' ? 3 : 0)) * 1000; }
  // Points d'une bonne réponse après « spent » ms : 10 pendant un court délai (le temps de lire), puis de moins en moins
  // jusqu'à 0 à la fin du chrono. À plusieurs, dès que quelqu'un a bien répondu, les autres ne peuvent plus avoir 10.
  grace() { return this.dur() * GRACE; }
  worth(spent) {
    const d = this.dur(), g = this.grace(), taken = this.seats.length > 1 && Object.values(this.st.gain).some(x => x > 0);
    const v = spent <= g ? 10 : Math.max(1, Math.min(10, Math.ceil(10 * (d - spent) / (d - g))));
    return taken ? Math.min(9, v) : v;
  }
  next() {
    const st = this.st;
    st.n++;
    if (st.n >= st.qs.length) return this.end();
    st.phase = 'q'; st.ans = {}; st.gain = {}; st.good = {}; st.tries = {}; st.draft = {}; st.at = {}; st.order = []; st.t0 = now(); st.deadline = now() + this.dur();
  }
  reveal() {
    const st = this.st;
    // Bonnes réponses par ordre d'arrivée
    if (this.seats.length > 1) st.order = Object.keys(st.gain).filter(i => st.good[i]).sort((a, b) => (st.at[a] || 0) - (st.at[b] || 0)).map(Number);
    for (const [i, g] of Object.entries(st.gain)) { st.pts[i] += g; if (st.good[i]) st.ok[i]++; }
    st.phase = 'rev'; st.deadline = now() + (this.seats.length > 1 ? 8000 : 5000);
  }
  end() {
    const st = this.st;
    const order = this.seats.map((s, i) => i).sort((a, b) => st.pts[b] - st.pts[a] || st.time[a] - st.time[b]);
    st.rank = order;
    if (this.seats.length > 1) order.slice(0, 3).forEach((i, k) => this.addScore(i, 3 - k));
    this.say(`Fin du quiz ! ${this.name(order[0])} termine avec ${st.pts[order[0]]} / ${st.qs.length * 10}.`);
    this.finish();
  }
  act(p, a) {
    const st = this.st;
    if (!st || st.phase !== 'q' || p < 0 || !a || st.ans[p] != null) return;
    const q = st.qs[st.n], spent = now() - st.t0;
    let good;
    if ((q.t === 'txt' || q.t === 'photo') && a.a === 'try') {
      // Validation automatique pendant la frappe : on ne garde que les bonnes réponses, sans pénalité
      st.tries = st.tries || {}; st.tries[p] = (st.tries[p] || 0) + 1;
      const w = clean(a.w, 40);
      if (w) { st.draft = st.draft || {}; st.draft[p] = w; }
      if (st.tries[p] > 120 || !w || !okText(w, q.acc)) return;
      a = { a: 'txt', w };
    }
    if (q.t === 'txt' || q.t === 'photo') { if (a.a !== 'txt') return; const w = clean(a.w, 40); if (!w) return; st.ans[p] = w; good = okText(w, q.acc); }
    else { if (a.a !== 'ans') return; const k = Number(a.k); if (!(k >= 0 && k < 4)) return; st.ans[p] = k; good = k === q.k; }
    st.time[p] += spent; st.at = st.at || {}; st.at[p] = spent;
    if (good) st.good[p] = 1;
    st.gain[p] = good ? this.worth(spent) : -5;
    if (this.seats.every((s, i) => st.ans[i] != null)) this.reveal();
    this.after();
  }
  timeout() { const st = this.st; if (st.phase === 'load') return st.finishLoad(); if (st.phase === 'q') this.reveal(); else if (st.phase === 'rev') this.next(); }
  view(seat) {
    const st = this.st, v = this.baseView(seat), q = st.qs[Math.max(0, Math.min(st.n, st.qs.length - 1))];
    const rev = st.phase === 'rev' || st.phase === 'over';
    Object.assign(v, { multi: this.seats.length > 1, q: st.n + 1, total: st.qs.length, cat: P.QUIZ_CATS[q.c], qt: q.t, question: q.q, pic: q.pic || null, photo: q.src ? { src: q.src, credit: q.credit, page: q.page } : null, opts: q.o || null, pts: st.pts, ok: st.ok, cfg: this.cfg, dur: this.dur(), grace: this.grace(), top: st.phase === 'q' ? this.worth(0) : 10 });
    v.pl.forEach((x, i) => { x.ans = st.ans && st.ans[i] != null ? 1 : 0; });
    if (rev) { v.note = q.note || ''; v.k = q.k; v.good = q.acc ? q.acc[0] : null; v.picks = st.ans; v.gain = st.gain; v.drafts = st.draft || {}; v.order = st.order || []; }
    if (st.phase === 'over') v.rank = st.rank;
    v.my = seat >= 0 ? { ans: st.ans ? st.ans[seat] ?? null : null } : null;
    return v;
  }
}
P.games.quiz = QuizRoom;
P.QUIZ_FMT = FMT;
P.QUIZ_LVLS = LVL;
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
