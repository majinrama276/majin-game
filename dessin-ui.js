// ---------- Dessine et devine ----------
Object.assign(VNAME, { dessin: 'Dessine et devine' });
Object.assign(VDESC, { dessin: 'Chacun son tour, un joueur dessine un mot secret et les autres le devinent dans le chat. Plus tu trouves vite, plus tu marques de points. De 2 à 12 joueurs, en ligne.' });
let dStrokes = [], dKey = '', dCur = null, dBuf = [], dColor = '#111111', dWidth = 8, dTimer = null;
const DCOLORS = ['#111111', '#ffffff', '#d7263d', '#f2a93b', '#f2d14e', '#2f9e6a', '#2e6fd0', '#7a3bd0', '#8b5a2b', '#ff7aa2'];
function dCtx() { const c = document.getElementById('dcanvas'); return c ? c.getContext('2d') : null; }
function dPaint(s) {
  const x = dCtx(); if (!x || !s.p.length) return;
  x.strokeStyle = s.c; x.fillStyle = s.c; x.lineWidth = s.w; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(s.p[0], s.p[1] * 0.75);
  if (s.p.length === 2) { x.arc(s.p[0], s.p[1] * 0.75, s.w / 2, 0, 7); x.fill(); return; }
  for (let i = 2; i < s.p.length; i += 2) x.lineTo(s.p[i], s.p[i + 1] * 0.75);
  x.stroke();
}
function dRedraw() { const x = dCtx(); if (!x) return; x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1000, 750); dStrokes.forEach(dPaint); }
function dessinOnDraw(m) {
  if (m.all) { dStrokes = m.s.slice(); dRedraw(); return; }
  // Le dessinateur a déjà ses propres traits
  m.s.forEach(s => {
    const o = dStrokes.find(x => x.id === s.id);
    if (!o) { dStrokes.push(s); dPaint(s); }
    else if (o !== dCur && s.p.length > o.p.length) { o.p = s.p; dPaint(o); }
  });
}
function dFlush() {
  if (!dBuf.length) return;
  send({ a: 'draw', s: dBuf.splice(0) });
}
PARTY_UI.dessin = {
  cfgHTML: () => `<div class="grid2">${roundsField('l-drounds', 'Manches (chacun dessine une fois par manche)', [1, 2, 3, 5], 10)}
    <div class="row"><label for="l-dtime">Temps pour dessiner</label><select id="l-dtime"><option value="60">60 s</option><option value="80">80 s</option><option value="100">100 s</option></select></div></div>`,
  fillCfg: c => { fillRounds('l-drounds', c.rounds || 2, [1, 2, 3, 5]); $('#l-dtime').value = c.time || 80; },
  readCfg: () => ({ rounds: readRounds('l-drounds', 10, 2), time: +$('#l-dtime').value }),
  cfgText: c => `Chacun dessine ${c.rounds} fois, ${c.time} s par dessin.`,
  rules: `<p>À chaque tour, un joueur choisit un mot parmi trois et le <b>dessine</b>. Les autres tapent leurs propositions dans le <b>chat</b>.</p>
    <ul><li>Bonne réponse : de 5 à 18 points, selon ta rapidité (+3 au premier qui trouve).</li><li>Le dessinateur gagne 3 points par joueur qui trouve (10 au maximum).</li>
    <li>Des lettres du mot apparaissent au fil du temps pour aider.</li><li>Pas le droit d’écrire le mot ni des lettres sur le dessin !</li><li>« Tout près ! » : il ne te manque qu’une lettre.</li></ul>`,
  submit: f => { if (f.id === 'dguessform') { const i = $('#dguessin'), t = clean(i.value.trim(), 60); if (!t) return; i.value = ''; i.focus({ preventScroll: true }); wsSend({ t: 'chat', text: t }); } },
  chatHint: v => v.ph === 'draw' && v.drawer !== me && !v.found.includes(me) ? 'Tape ta proposition ici…' : 'Écris un message…',
  title: v => {
    if (v.ph === 'over') { const w = v.rank[0]; return ['Fin de la partie !', `${v.pl[w].n} gagne avec ${v.pts[w]} points`]; }
    const d = v.pl[v.drawer].n;
    if (v.ph === 'choose') return [`Dessin ${v.round} / ${v.total}`, v.drawer === me ? 'Choisis le mot que tu vas dessiner.' : `${d} choisit son mot…`];
    if (v.ph === 'show') return [`Dessin ${v.round} / ${v.total}`, `C’était « ${v.word} »`];
    return [`Dessin ${v.round} / ${v.total}`, v.drawer === me ? 'À toi de dessiner !' : v.found.includes(me) ? 'Trouvé ! Attends les autres.' : `${d} dessine : tape ta réponse sous le dessin !`];
  },
  noMorph: true,
  keepMain: v => v.ph !== 'over' && !!document.getElementById('dcanvas') && dKey === v.round + '|' + v.drawer && document.getElementById('dcanvas').dataset.ph === (v.drawer === me && v.ph === 'draw' ? 'd' : 'g'),
  main: v => {
    if (v.ph === 'over') return `<ol class="qrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b><span>${esc(v.pl[i].n)}</span><em>${v.pts[i]} pts</em></li>`).join('')}</ol>`;
    const key = v.round + '|' + v.drawer;
    dKey = key;
    const drawing = v.drawer === me && v.ph === 'draw';
    const tools = drawing ? `<div class="dtools">${DCOLORS.map(c => `<button class="dcol ${c === dColor ? 'on' : ''}" data-dc="${c}" style="background:${c}" aria-label="Couleur"></button>`).join('')}
      ${[3, 8, 20].map(w => `<button class="dsz ${w === dWidth ? 'on' : ''}" data-dw="${w}" aria-label="Épaisseur ${w}"><i style="width:${w}px;height:${w}px"></i></button>`).join('')}
      <button class="tb dclear" id="dclear">Effacer</button></div>` : '';
    return `<div id="dtop"></div><div class="dwrap"><canvas id="dcanvas" data-ph="${drawing ? 'd' : 'g'}" width="1000" height="750" ${drawing ? 'class="can"' : ''}></canvas><div id="dover"></div></div>${tools}<div id="dguess"></div>`;
  },
  after: v => {
    if (v.ph === 'over') return;
    // Deviner : la case pour taper sa réponse juste sous le dessin (plus besoin d'aller dans le chat)
    const g = $('#dguess');
    if (g) {
      const can = v.ph === 'draw' && v.drawer !== me && me >= 0, found = v.found.includes(me);
      const want = !can ? '' : found ? 'ok' : 'form';
      if (g.dataset.st !== want) {
        g.dataset.st = want;
        g.innerHTML = want === 'form' ? '<form id="dguessform" class="dguessform"><input id="dguessin" maxlength="60" autocomplete="off" placeholder="✏️ Tape ta réponse ici…" aria-label="Ta réponse"><button class="go">Deviner</button></form><ul id="dfeed"></ul>'
          : want === 'ok' ? '<p class="dfound">✅ Trouvé ! Attends que les autres trouvent aussi.</p><ul id="dfeed"></ul>' : v.drawer === me ? '<ul id="dfeed"></ul>' : '';
        if (want === 'form' && !EM_isTouch()) setTimeout(() => { const i = $('#dguessin'); if (i) i.focus({ preventScroll: true }); }, 30);
      }
      dFeed();
    }
    // Le bandeau du haut : mot (ou indices), joueurs
    const chips = v.pl.map((q, i) => `<span class="pchip ${v.drawer === i ? 'on' : ''} ${i === me ? 'mine' : ''}">${v.drawer === i ? '✎ ' : v.found.includes(i) ? '✓ ' : ''}${esc(q.n)} <b>${v.pts[i]}</b></span>`).join('');
    const word = v.word ? `<div class="dword">${v.word.split('').map(c => c === '_' ? '<span class="pl blank"></span>' : c === ' ' ? '<span class="pl sep">&nbsp;</span>' : `<span class="pl">${esc(c.toUpperCase())}</span>`).join('')}</div>` : '';
    $('#dtop').innerHTML = `<div class="pchips">${chips}</div>${word}`;
    const over = $('#dover');
    if (v.ph === 'choose') over.innerHTML = v.choices ? `<div class="dchoose"><p>Choisis ton mot :</p>${v.choices.map(w => `<button class="go" data-dpick="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : `<div class="dchoose"><p>${esc(v.pl[v.drawer].n)} choisit un mot…</p></div>`;
    else if (v.ph === 'show') over.innerHTML = `<div class="dchoose"><p>Le mot était</p><b>${esc(v.word)}</b></div>`;
    else over.innerHTML = '';
    if (!dStrokes.length && v.sn > 0) send({ a: 'sync' }); else dRedraw();
    const c = document.getElementById('dcanvas');
    if (c && !c.dataset.bound && v.drawer === me && v.ph === 'draw') {
      c.dataset.bound = 1;
      const pos = e => { const r = c.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 1000)]; };
      c.addEventListener('pointerdown', e => {
        if (!V || V.ph !== 'draw' || V.drawer !== me) return;
        e.preventDefault(); c.setPointerCapture(e.pointerId);
        dCur = { id: Math.random().toString(36).slice(2, 10), c: dColor, w: dWidth, p: pos(e) };
        dStrokes.push(dCur); dPaint(dCur);
        clearInterval(dTimer); dTimer = setInterval(() => { if (dCur && dCur.p.length > 2) { dBuf.push({ ...dCur, p: dCur.p.slice() }); dFlush(); } }, 150);
      });
      c.addEventListener('pointermove', e => {
        if (!dCur) return;
        const [x, y] = pos(e), n = dCur.p.length;
        if (Math.abs(x - dCur.p[n - 2]) + Math.abs(y - dCur.p[n - 1]) < 4) return;
        if (dCur.p.length >= 398) { // trait trop long : on le coupe
          dBuf.push({ ...dCur, p: dCur.p.slice() }); dFlush();
          dCur = { id: Math.random().toString(36).slice(2, 10), c: dCur.c, w: dCur.w, p: dCur.p.slice(-2) }; dStrokes.push(dCur);
        }
        dCur.p.push(x, y); dRedrawLast();
      });
      const up = () => { if (!dCur) return; clearInterval(dTimer); dBuf.push({ ...dCur, p: dCur.p.slice() }); dFlush(); dCur = null; };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', up);
    }
  },
  click: t => {
    if (t.dataset.dpick) return send({ a: 'pick', w: t.dataset.dpick });
    if (t.dataset.dc) { dColor = t.dataset.dc; document.querySelectorAll('.dcol').forEach(b => b.classList.toggle('on', b === t)); return; }
    if (t.dataset.dw) { dWidth = +t.dataset.dw; document.querySelectorAll('.dsz').forEach(b => b.classList.toggle('on', b === t)); return; }
    if (t.id === 'dclear') { dStrokes = []; dRedraw(); send({ a: 'clear' }); }
  },
};
// Pendant le tracé, on redessine seulement le dernier morceau
function dRedrawLast() { const s = dCur, x = dCtx(); if (!x || !s) return; const n = s.p.length; x.strokeStyle = s.c; x.lineWidth = s.w; x.lineCap = 'round'; x.beginPath(); x.moveTo(s.p[n - 4], s.p[n - 3] * 0.75); x.lineTo(s.p[n - 2], s.p[n - 1] * 0.75); x.stroke(); }
// Les dernières propositions, sous la case de réponse
function EM_isTouch() { return document.documentElement.classList.contains('mobile'); }
function dFeed() {
  const f = document.getElementById('dfeed'); if (!f || !V || V.game !== 'dessin') return;
  f.innerHTML = chatLog.filter(m => !/a (re)?joint|a quitté|connexion/i.test(m.t)).slice(-4).map(m => `<li class="${m.mine ? 'mine' : ''} ${m.n === '★' ? 'sys' : ''}"><b>${esc(m.n)}</b> ${esc(m.t)}</li>`).join('');
}
