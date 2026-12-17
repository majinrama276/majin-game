// ---------- Emporio (jeu de plateau : devenez l'empereur de la ville) ----------
Object.assign(VNAME, { emporio: 'Emporio' });
Object.assign(VDESC, { emporio: 'Devenez l’empereur de la ville ! Choisis ton pion, achète des rues et baptise-les, réunis les quartiers pour bâtir villas et palais, négocie, enchéris, et tisse ton réseau de gares, port et aéroport. 2 à 6 joueurs, robots possibles.' });
const EM = (() => {
  const R = window.MajinParty && MajinParty.games.emporio;
  return {
    B: R ? R.BOARD : [], Q: R ? R.Q : [], K: R ? R.K : {}, PIONS: R ? R.PIONS : [],
    COL: ['#e04848', '#2f74d8', '#2fa35a', '#e6a417', '#9b4fc4', '#13a3ad'],
    ICON: { start: '🏛️', destin: '🔮', tax: '📜', jail: '⛓️', guet: '🚨', pot: '💰', rail: '🚆', port: '⚓', tele: '📡', air: '✈️' },
    KIND: { rail: 'Gare', port: 'Port', tele: 'Télécommunications', air: 'Aéroport' },
    port: false, cellSig: [], cash: null, moveId: 0, rollId: 0, evId: 0, flashId: 0, cardId: 0, panelSig: '', anim: {},
    modal: null, tr: null, draft: '', ren: '', ren_i: -1, deedsMine: false, lastOver: false, namingFor: -1,
  };
})();
const emNorm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const emMoney = n => `${Math.round(n).toLocaleString('fr-FR')}`;
const emShort = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const emPName = (v, i) => esc(v.pl[i] ? v.pl[i].n : '?');
const emQC = i => EM.B[i].t === 'street' ? EM.Q[EM.B[i].q].c : '#4a5a75';
// Place d'une case sur la grille (paysage 12 × 8, ou portrait 8 × 12 sur téléphone)
function emXY(i) {
  let c, r;
  if (i <= 11) { c = 11 - i; r = 7; } else if (i <= 17) { c = 0; r = 7 - (i - 11); } else if (i === 18) { c = 0; r = 0; }
  else if (i <= 28) { c = i - 18; r = 0; } else if (i === 29) { c = 11; r = 0; } else { c = 11; r = i - 29; }
  return EM.port ? [7 - r, c] : [c, r];
}
const emW = () => EM.port ? 8 : 12, emH = () => EM.port ? 12 : 8;

// ---------- Sons (fabriqués par le navigateur) ----------
function emCtx() { if (settings.sound === false) return null; try { return ambCtx(); } catch (e) { return null; } }
function emTone(c, f, t, d, { type = 'sine', vol = 0.12, f2 = 0, att = 0.005 } = {}) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
}
function emNoise(c, t, d, { vol = 0.1, hp = 1000, lp = 12000, out } = {}) {
  const s = c.createBufferSource(), g = c.createGain(), h = c.createBiquadFilter(), l = c.createBiquadFilter();
  s.buffer = EM.nb || (EM.nb = noiseBuf(c)); h.type = 'highpass'; h.frequency.value = hp; l.type = 'lowpass'; l.frequency.value = lp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(h); h.connect(l); l.connect(g); g.connect(out || c.destination); s.start(t, Math.random()); s.stop(t + d + 0.02);
}
function emSfx(k) {
  const c = emCtx(); if (!c) return;
  const t = c.currentTime + 0.01;
  try {
    if (k === 'dice') for (let i = 0; i < 7; i++) emNoise(c, t + i * 0.07 + Math.random() * 0.03, 0.05, { vol: 0.22, hp: 1800, lp: 6000 });
    else if (k === 'step') emTone(c, 520 + Math.random() * 60, t, 0.07, { type: 'triangle', vol: 0.06 });
    else if (k === 'coin') { emTone(c, 1319, t, 0.12, { type: 'square', vol: 0.04 }); emTone(c, 1976, t + 0.08, 0.35, { type: 'square', vol: 0.04 }); }
    else if (k === 'pay') { emTone(c, 660, t, 0.14, { type: 'triangle', vol: 0.08 }); emTone(c, 440, t + 0.1, 0.22, { type: 'triangle', vol: 0.08 }); }
    else if (k === 'buy') [523, 659, 784, 1047].forEach((f, i) => emTone(c, f, t + i * 0.07, 0.25, { type: 'triangle', vol: 0.08 }));
    else if (k === 'build') for (let i = 0; i < 3; i++) { emTone(c, 140, t + i * 0.13, 0.09, { type: 'square', vol: 0.09, f2: 70 }); emNoise(c, t + i * 0.13, 0.05, { vol: 0.12, hp: 400, lp: 3000 }); }
    else if (k === 'jail') [220, 233, 311, 415].forEach(f => emTone(c, f, t, 1.4, { type: 'sine', vol: 0.06 }));
    else if (k === 'card') { emNoise(c, t, 0.3, { vol: 0.1, hp: 2500, lp: 9000 }); emTone(c, 880, t + 0.15, 0.4, { vol: 0.05 }); emTone(c, 1175, t + 0.25, 0.5, { vol: 0.05 }); }
    else if (k === 'gavel') { emNoise(c, t, 0.08, { vol: 0.3, hp: 200, lp: 2500 }); emTone(c, 180, t, 0.15, { vol: 0.12, f2: 90 }); }
    else if (k === 'win') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => emTone(c, f, t + i * 0.12, 0.35, { type: 'triangle', vol: 0.09 }));
    else if (k === 'bad') emTone(c, 330, t, 0.25, { type: 'sawtooth', vol: 0.05, f2: 160 });
  } catch (e) {}
}
// ---------- Petite musique chill (générée, sans fichier) ----------
const EMM = { on: false, timer: 0, next: 0, step: 0, bus: null };
const emHz = m => 440 * Math.pow(2, (m - 69) / 12);
const EM_CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]; // Fa7M, Mi m7, Ré m7, Do 7M
const EM_MEL = [72, 74, 76, 79, 81, 84];
function emMusicStart() {
  const c = emCtx(); if (!c || EMM.on) return;
  EMM.on = true;
  const bus = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 1700; bus.gain.setValueAtTime(0.0001, c.currentTime); bus.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 2);
  bus.connect(lp); lp.connect(c.destination); EMM.bus = bus; EMM.out = lp;
  EMM.next = c.currentTime + 0.2; EMM.step = 0;
  EMM.timer = setInterval(() => emMusicSched(c), 100);
}
function emMusicStop() {
  if (!EMM.on) return;
  EMM.on = false; clearInterval(EMM.timer);
  const bus = EMM.bus, out = EMM.out;
  try { const c = bus.context; bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0002), c.currentTime); bus.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.8); setTimeout(() => { try { bus.disconnect(); out.disconnect(); } catch (e) {} }, 1200); } catch (e) {}
}
function emNote(c, f, t, d, vol, type) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 1.003;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + d * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); o2.connect(g); g.connect(EMM.bus); o.start(t); o2.start(t); o.stop(t + d + 0.05); o2.stop(t + d + 0.05);
}
function emMusicSched(c) {
  if (!EMM.on) return;
  const e8 = 60 / 72 / 2;
  while (EMM.next < c.currentTime + 0.5) {
    const s = EMM.step, t = EMM.next + (s % 2 ? e8 * 0.12 : 0), ch = EM_CH[Math.floor(s / 8) % 4];
    if (s % 8 === 0) ch.forEach((m, k) => emNote(c, emHz(m), t + k * 0.03, e8 * 7.5, 0.028));
    if (s % 8 === 0 || s % 8 === 5) emNote(c, emHz(ch[0] - 12), t, e8 * 2.5, 0.07, 'sine');
    if (s % 2 === 1) emNoise(c, t, 0.05, { vol: 0.025, hp: 7000, lp: 14000, out: EMM.bus });
    if (s % 4 === 2 && Math.random() < 0.5) emNote(c, emHz(EM_MEL[Math.floor(Math.random() * EM_MEL.length)]), t, e8 * 3, 0.03, 'sine');
    EMM.next += e8; EMM.step++;
  }
}
setInterval(() => {
  const want = typeof V !== 'undefined' && V && V.game === 'emporio' && !$('#partyview').hidden && settings.sound !== false && settings.emMusic !== false;
  if (want && !EMM.on) emMusicStart(); else if (!want && EMM.on) emMusicStop();
  const m = document.getElementById('emmodal'); if (m && !m.hidden && (!V || V.game !== 'emporio' || $('#partyview').hidden)) { m.hidden = true; EM.modal = null; }
}, 800);

// ---------- Dessin du plateau ----------
function emDieHTML(n) {
  const on = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [];
  return Array.from({ length: 9 }, (x, k) => `<i class="${on.includes(k) ? 'on' : ''}"></i>`).join('');
}
function emCellInner(v, i) {
  const c = EM.B[i], cell = v.cells[i];
  if (!cell) return `<div class="emic">${EM.ICON[c.t]}</div><div class="emcn">${esc(c.n)}</div>${c.t === 'tax' ? `<div class="emcp">${c.k === 'fixed' ? c.a + ' é' : '10 %'}</div>` : c.t === 'pot' ? `<div class="emcp">${v.pot} é</div>` : ''}`;
  const [o, l, n, r] = cell;
  const houses = l === 4 ? '<b class="empal">♛</b>' : '<b class="emh"></b>'.repeat(l);
  return `${c.t === 'street' ? `<div class="emband">${houses}</div>` : `<div class="emic sm">${EM.ICON[c.k]}</div>`}<div class="emcn">${esc(emShort(n, 30))}</div>
    <div class="emcp">${o >= 0 ? `<span class="emownr" style="--oc:${EM.COL[o]}">${v.ps[o].pi || ''}</span>${r}` : c.p + ' é'}</div>`;
}
function emBuild(v) {
  const old = document.getElementById('emmodal'); if (old) old.remove();
  EM.port = document.documentElement.classList.contains('mobile') || innerWidth < 760;
  EM.cellSig = []; EM.panelSig = ''; EM.cash = null; EM.anim = {};
  const W = emW(), H = emH();
  let cells = '';
  EM.B.forEach((c, i) => {
    const [x, y] = emXY(i), corner = [0, 11, 18, 29].includes(i);
    cells += `<div class="emc t-${c.t} ${corner ? 'corner' : ''}" data-pp="em" data-ci="${i}" role="button" tabindex="0" style="grid-column:${x + 1};grid-row:${y + 1};${c.t === 'street' ? `--qc:${EM.Q[c.q].c}` : ''}"></div>`;
  });
  return `<div id="emroot" class="${EM.port ? 'port' : 'land'}">
    <div class="emtop"><div id="emchips" class="emchips"></div>
      <div class="emtools"><button data-em="deeds" title="Titres de propriété">📜<span> Titres</span></button><button data-em="trade" id="emtradebtn" title="Proposer un échange">🤝<span> Échanger</span></button>
      <button data-em="music" id="emmusic" title="Musique">♪<span> Musique</span></button><button data-em="chat" title="Chat">💬<span> Chat</span></button><button data-em="quit" class="danger" title="Abandonner">🏳️<span> Abandonner</span></button></div></div>
    <div class="emboard" id="emboard" style="grid-template-columns:repeat(${W},1fr);grid-template-rows:repeat(${H},1fr)">${cells}
      <div class="emcenter" style="grid-column:2/${W};grid-row:2/${H}">
        <div class="emlogo"><span class="emcrownlogo">♛</span>EMPORIO<small>Devenez l’empereur de la ville</small></div>
        <div class="emdice" id="emdice"><div class="emdie">${emDieHTML(0)}</div><div class="emdie">${emDieHTML(0)}</div></div>
        <div id="empanel" class="empanel"></div>
        <ul id="emfeed" class="emfeed"></ul>
        <div class="empotbox">💰 Trésor collectif : <b id="empot">${v.pot}</b> écus</div>
        <div id="emcard" class="emcardov" hidden></div>
        <div id="emflash" class="emflash" hidden></div>
      </div>
      <div class="empawns" id="empawns"></div>
    </div>
    <div id="emmodal" class="emmodal" hidden></div>
  </div>`;
}
function emPawnPos(i, k, n) {
  const [x, y] = emXY(i), W = emW(), H = emH();
  const off = n <= 1 ? [0, 0] : [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.9], [0, 1.9]][k] || [0, 0];
  const s = EM.port ? 8 : 13;
  return { left: `calc(${(x + 0.5) / W * 100}% + ${off[0] * s}px)`, top: `calc(${(y + 0.6) / H * 100}% + ${off[1] * s}px)` };
}
function emPlacePawns(v, skip) {
  const box = $('#empawns'); if (!box) return;
  v.ps.forEach((p, i) => {
    let el = box.querySelector(`[data-p="${i}"]`);
    if (p.out || !p.pi) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'empawn'; el.dataset.p = i; el.style.setProperty('--pc', EM.COL[i]); el.textContent = p.pi; box.appendChild(el); }
    el.classList.toggle('on', v.turn === i && v.ph !== 'over');
    el.classList.toggle('jailed', !!p.j);
    if (skip === i || EM.anim[i]) return;
    const same = v.ps.map((q, j) => j).filter(j => !v.ps[j].out && v.ps[j].pi && v.ps[j].pos === p.pos);
    Object.assign(el.style, emPawnPos(p.pos, same.indexOf(i), same.length));
  });
}
// Le pion avance case par case
function emAnimate(v, m, delay) {
  const el = document.querySelector(`.empawn[data-p="${m.p}"]`);
  if (!el || reduce) { emPlacePawns(v); return 0; }
  const steps = [];
  if (m.jump || !m.n) steps.push(m.to);
  else { const dir = m.n > 0 ? 1 : -1; for (let k = 1; k <= Math.abs(m.n); k++) steps.push(((m.from + dir * k) % 36 + 36) % 36); }
  EM.anim[m.p] = m.id;
  const per = m.jump ? 500 : 210;
  steps.forEach((i, k) => setTimeout(() => {
    if (!document.body.contains(el) || EM.anim[m.p] !== m.id) return;
    Object.assign(el.style, emPawnPos(i, 0, 1));
    el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    if (m.jump) emSfx('jail'); else { emSfx('step'); if (i === 0 && m.n > 0) emSfx('coin'); }
  }, delay + k * per));
  const total = delay + steps.length * per + 80;
  setTimeout(() => { if (EM.anim[m.p] === m.id) EM.anim[m.p] = 0; if (V && V.game === 'emporio') emPlacePawns(V); }, total);
  return total;
}
function emChips(v) {
  return v.pl.map((q, i) => {
    const p = v.ps[i];
    return `<div class="emchip ${v.turn === i && v.ph !== 'over' ? 'on' : ''} ${i === me ? 'mine' : ''} ${p.out ? 'out' : ''}" data-chip="${i}" style="--pc:${EM.COL[i]}">
      <span class="empi">${p.pi || '?'}</span><span class="emcn2">${esc(q.n)}${p.j ? ' ⛓️' : ''}${p.k ? ' 🎫' : ''}${p.fr ? ' 🏗️' : ''}</span><b>${p.out ? 'ruiné' : emMoney(p.c) + ' é'}</b></div>`;
  }).join('');
}
function emLimit(v) {
  if (!v.lim) return '';
  if (v.lim.k === 'r') return `Tour ${Math.min(v.round, v.lim.n)} / ${v.lim.n}`;
  if (v.lim.k === 'm') return v.lim.ms > 0 ? `Encore ${Math.ceil(v.lim.ms / 60000)} min` : 'Dernier tour';
  return `Tour ${v.round}`;
}
// ---------- Panneau d'actions au centre ----------
function emPanel(v) {
  const mine = v.turn === me && me >= 0, ps = v.ps[v.turn], who = emPName(v, v.turn);
  const T = '<span class="emtime" id="emtime"></span>';
  if (v.ph === 'pick') {
    const myPick = me >= 0 && v.ps[me].pi;
    return `<h3>${myPick ? 'En attente des autres joueurs…' : 'Choisis ton pion'} ${T}</h3><div class="empions">${EM.PIONS.map((x, k) => {
      const by = v.ps.findIndex(p => p.pi === x);
      return `<button class="empion ${by >= 0 ? 'taken' : ''} ${by === me && me >= 0 ? 'me' : ''}" data-em="pion" data-k="${k}" ${by >= 0 || myPick || me < 0 ? 'disabled' : ''} style="${by >= 0 ? '--pc:' + EM.COL[by] : ''}">${x}${by >= 0 ? `<small>${emPName(v, by)}</small>` : ''}</button>`;
    }).join('')}</div>`;
  }
  if (v.ph === 'order') {
    return `<h3>Qui commence ? Tout le monde lance les dés !</h3><div class="emorder">${v.pl.map((q, i) => `<div class="emord ${i === v.first ? 'best' : ''}" style="--d:${i * 0.35}s;--pc:${EM.COL[i]}"><span class="empi">${v.ps[i].pi}</span><span>${esc(q.n)}</span><b>${v.order[i][0]} + ${v.order[i][1]} = ${v.order[i][0] + v.order[i][1]}</b></div>`).join('')}</div>
      <p class="embig emreveal" style="--d:${v.pl.length * 0.35 + 0.3}s">${emPName(v, v.first)} commence !</p>`;
  }
  if (v.ph === 'over') {
    return `<div class="emwin"><div class="emcrownbig">♛</div><h3>${emPName(v, v.winner)} devient l’Empereur de la ville !</h3>
      <ol class="emrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}" style="--pc:${EM.COL[i]}"><b>${k + 1}</b><span class="empi">${v.ps[i].pi}</span><span>${emPName(v, i)}</span><em>${v.fort[i] < 0 ? 'ruiné' : emMoney(v.fort[i]) + ' écus'}</em></li>`).join('')}</ol></div>`;
  }
  if (v.ph === 'auction') {
    const a = v.auc, cell = v.cells[a.i], my = me >= 0 ? v.ps[me] : null, can = my && !my.out;
    const btn = d => { const x = Math.max(10, a.bid + d); return `<button class="go" data-em="bid" data-v="${x}" ${can && my.c >= x && a.by !== me ? '' : 'disabled'}>+${d} → ${x}</button>`; };
    return `<h3>🔨 Enchères : « ${esc(cell[2])} » ${T}</h3><p class="emauc">${a.by >= 0 ? `Meilleure offre : <b>${a.bid} écus</b> par <b style="color:${EM.COL[a.by]}">${emPName(v, a.by)}</b>` : 'Aucune offre pour l’instant (prix catalogue : ' + EM.B[a.i].p + ' écus).'}</p>
      ${can ? `<div class="embtns">${btn(10)}${btn(50)}${btn(100)}</div>` : ''}<p class="emsmall">Chaque offre relance le chrono. Tout le monde peut enchérir.</p>`;
  }
  if (v.ph === 'trade') {
    const t = v.trade, list = (a, cash) => [...a.map(i => `<span class="emtag" style="--qc:${emQC(i)}">${esc(v.cells[i][2])}</span>`), cash ? `<span class="emtag cash">${cash} écus</span>` : ''].join('') || '<i>rien</i>';
    const box = `<div class="emtradebox"><div><small>${emPName(v, t.from)} donne</small>${list(t.give, t.gc)}</div><div class="emarrow">⇄</div><div><small>${emPName(v, t.to)} donne</small>${list(t.get, t.rc)}</div></div>`;
    if (t.to === me) return `<h3>🤝 ${emPName(v, t.from)} te propose un échange ${T}</h3>${box}<div class="embtns"><button class="go big" data-em="accept">Accepter</button><button class="go alt" data-em="refuse">Refuser</button></div>`;
    if (t.from === me) return `<h3>🤝 Ta proposition à ${emPName(v, t.to)} ${T}</h3>${box}<p class="emsmall">En attente de sa réponse…</p><div class="embtns"><button class="go alt" data-em="refuse">Annuler</button></div>`;
    return `<h3>🤝 ${emPName(v, t.from)} propose un échange à ${emPName(v, t.to)} ${T}</h3>${box}`;
  }
  if (v.ph === 'name') {
    const nm = v.naming, c = v.cells[nm.i];
    if (nm.p !== me) return `<h3>✍️ ${emPName(v, nm.p)} baptise sa nouvelle rue… ${T}</h3><p class="emsmall">Le nouveau nom apparaîtra sur le plateau dès qu’il sera validé.</p>`;
    return `<h3>✍️ Baptise ta rue ! ${T}</h3><p class="emsmall">Tu viens d’acquérir « ${esc(c[2])} ». Donne-lui le nom que tu veux (1 min 30 au maximum).</p>
      <form id="emnameform"><input id="emname" maxlength="28" placeholder="Ex. : Rue des Copains" autocomplete="off" aria-label="Nom de ta rue" value="${esc(EM.draft)}"><p class="emerr" id="emerr"></p>
      <div class="embtns"><button class="go big">Valider</button><button type="button" class="go alt" data-em="keep">Garder « ${esc(emShort(c[2], 20))} »</button></div></form>`;
  }
  if (!mine) {
    const what = { roll: ps.j ? 'est aux Oubliettes du H et tente sa chance…' : 'lance les dés…', buy: `hésite à acheter « ${esc(v.offer != null ? v.cells[v.offer][2] : '')} »…`, travel: 'choisit s’il emprunte son réseau…', manage: 'termine son tour…' }[v.ph] || 'joue…';
    return `<h3 class="emwho" style="--pc:${EM.COL[v.turn]}"><span class="empi">${ps.pi}</span> ${who} ${what} ${T}</h3>${me < 0 ? '<p class="emsmall">Tu regardes la partie.</p>' : ''}`;
  }
  if (v.ph === 'roll') {
    if (ps.j) return `<h3>⛓️ Tu es aux Oubliettes du H ${T}</h3><p class="emsmall">Essai ${ps.j} sur 3 : fais un double pour sortir, ou paie la caution.</p>
      <div class="embtns"><button class="go big" data-em="roll">🎲 Tenter un double</button><button class="go alt" data-em="bail" ${ps.c < EM.K.BAIL ? 'disabled' : ''}>Payer ${EM.K.BAIL}</button>${ps.k ? `<button class="go alt" data-em="card">🎫 Laissez-passer</button>` : ''}</div>`;
    return `<h3>À toi de jouer ! ${T}</h3><div class="embtns"><button class="go big pulse" data-em="roll">🎲 Lancer les dés</button></div>`;
  }
  if (v.ph === 'buy') {
    const c = EM.B[v.offer], cell = v.cells[v.offer];
    return `<h3>${c.t === 'street' ? '🏠' : EM.ICON[c.k]} « ${esc(cell[2])} » est à vendre ${T}</h3><p>Prix : <b>${c.p} écus</b> <span class="emsmall">(tu as ${emMoney(ps.c)})</span></p>
      <div class="embtns"><button class="go big" data-em="buy" ${ps.c < c.p ? 'disabled' : ''}>Acheter</button><button class="go alt" data-em="pass">Aux enchères</button><button class="go ghost" data-em="deed" data-i="${v.offer}">Voir le titre</button></div>`;
  }
  if (v.ph === 'travel') {
    return `<h3>🚆 Ton réseau t’attend ${T}</h3><p class="emsmall">Tu es sur ta propre infrastructure : voyage gratuit (la Porte de la Cité rapporte ${EM.K.SALARY}).</p>
      <div class="embtns">${(v.travel || []).map(i => `<button class="go" data-em="travel" data-i="${i}">${i === 0 ? '🏛️ ' + esc(EM.B[0].n) : EM.ICON[EM.B[i].k] + ' ' + esc(v.cells[i][2])}</button>`).join('')}<button class="go alt" data-em="stay">Rester</button></div>`;
  }
  if (v.ph === 'manage') {
    const n = (v.canB || []).filter(Boolean).length;
    return `<h3>${v.again ? 'Double ! Tu rejoues.' : 'Ton tour'} ${T}</h3><div class="embtns"><button class="go big" data-em="end">${v.again ? '🎲 Relancer' : 'Fin du tour ➜'}</button></div>
      ${n ? `<p class="emsmall">🏗️ Tu peux construire : touche une rue de ton quartier.</p>` : ''}`;
  }
  return '';
}
// ---------- Titres de propriété ----------
function emDeed(v, i, small) {
  const c = EM.B[i], cell = v.cells[i];
  if (!cell) return '';
  const [o, l, n, r] = cell;
  let body = '';
  if (c.t === 'street') {
    const base = Math.round(c.p / 10), X = EM.K.LEVEL_X, lv = ['Terrain nu', 'Avec 1 villa', 'Avec 2 villas', 'Avec 3 villas', 'Avec le palais'];
    body = `<table class="emrent">${lv.map((t, k) => `<tr class="${o >= 0 && l === k ? 'on' : ''}"><td>${t}</td><td>${base * X[k]}</td></tr>`).join('')}</table>
      ${small ? '' : `<p class="emdsmall">Quartier complet : loyer du terrain nu doublé.<br>Villa ou palais : ${EM.Q[c.q].b} écus chacun.<br>Revente à la Cité : moitié prix.</p>`}`;
  } else body = `<table class="emrent">${EM.K.NET_RENT.slice(1).map((x, k) => `<tr><td>${k + 1} infrastructure${k ? 's' : ''}</td><td>${x}</td></tr>`).join('')}</table>${small ? '' : '<p class="emdsmall">Les deux gares : +50 %. Port + aéroport : +50 %. La Tour des Ondes : +25 % aux autres. S’arrêter sur la sienne permet de voyager.</p>'}`;
  return `<div class="emdeed ${small ? 'small' : ''}" ${small ? 'data-em="deed" data-pp="emd" role="button" tabindex="0"' : ''} data-i="${i}" style="--qc:${emQC(i)}">
    <div class="emdh"><small>Titre de propriété</small><b>${c.t === 'infra' ? EM.ICON[c.k] + ' ' : ''}${esc(n)}</b>${n !== c.n ? `<i>ex-« ${esc(c.n)} »</i>` : ''}<em>${c.t === 'street' ? EM.Q[c.q].n : EM.KIND[c.k]}</em></div>
    <div class="emdb">${body}<p class="emdowner">${o >= 0 ? `<span class="empi" style="--pc:${EM.COL[o]}">${v.ps[o].pi}</span> ${emPName(v, o)} · loyer <b>${r}</b>` : `À vendre · <b>${c.p} écus</b>`}${c.t === 'street' && l ? ` · ${l === 4 ? '♛ palais' : l + ' villa' + (l > 1 ? 's' : '')}` : ''}</p></div></div>`;
}
function emDeedModal(v, i) {
  const c = EM.B[i], cell = v.cells[i];
  if (!cell) {
    const desc = { start: `Chaque passage rapporte ${EM.K.SALARY} écus.`, destin: 'Pioche un Destin : bonus, pénalité, voyage, rencontre ou contrat.', tax: c.k === 'fixed' ? `Payer ${c.a} écus au Trésor collectif.` : 'Payer 10 % de sa fortune (50 à 300 écus) au Trésor collectif.', jail: `Pour sortir : payer ${EM.K.BAIL} écus, montrer un laissez-passer ou faire un double (3 essais). Sinon, simple visite.`, guet: 'Direction les Oubliettes du H, sans passer par la Porte de la Cité.', pot: `Taxes, amendes et renommages s’y accumulent. Qui s’arrête ici rafle tout : ${v.pot} écus !` }[c.t];
    return `<div class="emmbox"><button class="emx" data-em="close" aria-label="Fermer">✕</button><div class="emspecial"><div class="emic big">${EM.ICON[c.t]}</div><h3>${esc(c.n)}</h3><p>${desc}</p></div></div>`;
  }
  const o = cell[0], mineP = o === me && me >= 0, act = [];
  if (mineP && v.canB && v.canB[i]) act.push(`<button class="go" data-em="build" data-i="${i}">🏗️ ${v.ps[me].fr ? 'Construire (gratuit)' : `Construire ${cell[1] === 3 ? 'le palais' : 'une villa'} · ${EM.Q[c.q].b}`}</button>`);
  if (mineP && v.canS && v.canS[i]) act.push(`<button class="go alt" data-em="sell" data-i="${i}">${cell[1] ? `Vendre ${cell[1] === 4 ? 'le palais' : 'une villa'} (+${EM.Q[c.q].b / 2})` : `Revendre à la Cité (+${c.p / 2})`}</button>`);
  if (o >= 0 && o !== me && me >= 0 && v.canTrade && v.canT[i]) act.push(`<button class="go" data-em="tradefor" data-i="${i}">🤝 Proposer un échange</button>`);
  if (mineP && c.t === 'street' && !(v.naming && v.naming.i === i)) act.push(`<form class="emren" data-i="${i}"><input id="emren-in" maxlength="28" placeholder="Nouveau nom" aria-label="Nouveau nom de la rue" value="${EM.ren_i === i ? esc(EM.ren) : ''}"><button class="go ghost">Renommer · ${EM.K.RENAME}</button></form>`);
  if (mineP && c.t === 'street') {
    const qs = EM.B.map((b, j) => b.t === 'street' && b.q === c.q ? j : -1).filter(j => j >= 0);
    if (!qs.every(j => v.cells[j][0] === me)) act.push(`<p class="emsmall">Pour construire, il te faut tout le quartier (${qs.length} rues). Pense aux échanges !</p>`);
  }
  return `<div class="emmbox"><button class="emx" data-em="close" aria-label="Fermer">✕</button>${emDeed(v, i)}${act.length ? `<div class="emdeedact">${act.join('')}</div>` : ''}</div>`;
}
function emDeedsModal(v) {
  const idx = EM.B.map((c, i) => v.cells[i] ? i : -1).filter(i => i >= 0).filter(i => !EM.deedsMine || v.cells[i][0] === me);
  return `<div class="emmbox wide"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>📜 Titres de propriété</h3>
    <div class="emseg"><button class="${EM.deedsMine ? '' : 'on'}" data-em="deedsall">Tous</button><button class="${EM.deedsMine ? 'on' : ''}" data-em="deedsmine">Les miens</button></div>
    <div class="emdeeds">${idx.map(i => emDeed(v, i, true)).join('') || '<p>Tu n’as encore aucun titre.</p>'}</div></div>`;
}
function emTradeModal(v) {
  const tr = EM.tr, others = v.pl.map((q, i) => i).filter(i => i !== me && !v.ps[i].out);
  if (tr.to == null || !v.ps[tr.to] || v.ps[tr.to].out) tr.to = others[0];
  const props = p => v.cells.map((c, i) => c && c[0] === p ? i : -1).filter(i => i >= 0);
  const chip = (i, set, side) => { const ok = v.canT[i]; return `<button class="emtag ${set.has(i) ? 'on' : ''}" data-em="trsel" data-side="${side}" data-i="${i}" ${ok ? '' : 'disabled title="Il faut d’abord vendre les constructions du quartier"'} style="--qc:${emQC(i)}">${esc(emShort(v.cells[i][2], 24))}</button>`; };
  return `<div class="emmbox wide"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>🤝 Proposer un échange</h3>
    <div class="emseg">${others.map(i => `<button class="${tr.to === i ? 'on' : ''}" data-em="trto" data-i="${i}"><span class="empi" style="--pc:${EM.COL[i]}">${v.ps[i].pi}</span> ${emPName(v, i)}</button>`).join('')}</div>
    <div class="emtradecols"><div><h4>Tu donnes</h4><div class="emtags">${props(me).map(i => chip(i, tr.give, 'give')).join('') || '<i>Aucune propriété</i>'}</div>
      <label>Écus : <input type="number" min="0" max="${v.ps[me].c}" step="10" id="emtr-gc" value="${tr.gc || ''}" placeholder="0" inputmode="numeric"></label></div>
      <div><h4>Tu demandes à ${emPName(v, tr.to)}</h4><div class="emtags">${props(tr.to).map(i => chip(i, tr.get, 'get')).join('') || '<i>Aucune propriété</i>'}</div>
      <label>Écus : <input type="number" min="0" max="${v.ps[tr.to].c}" step="10" id="emtr-rc" value="${tr.rc || ''}" placeholder="0" inputmode="numeric"></label></div></div>
    <div class="embtns"><button class="go big" data-em="trsend" ${tr.give.size + tr.get.size ? '' : 'disabled'}>Envoyer la proposition</button></div></div>`;
}
function emQuitModal() {
  return `<div class="emmbox"><h3>🏳️ Abandonner la partie ?</h3><p>Tes propriétés reviennent à la Cité et tu ne joues plus. Tu pourras regarder la fin de la partie.</p>
    <div class="embtns"><button class="go alt" data-em="quitok">Oui, j’abandonne</button><button class="go" data-em="close">Non, je continue</button></div></div>`;
}
// La fenêtre vit directement dans <body> (sinon un parent animé la décale)
function emModalEl() {
  let m = document.getElementById('emmodal');
  if (m && m.parentElement !== document.body) {
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      if (e.target === m) { EM.modal = null; return emRenderModal(V); }
      const t = e.target.closest('button,[data-pp],[data-em]');
      if (t && !t.disabled && V) PARTY_UI.emporio.click(t, e);
    });
    m.addEventListener('submit', e => { e.preventDefault(); PARTY_UI.emporio.submit(e.target); });
  }
  return m;
}
function emRenderModal(v) {
  const m = emModalEl(); if (!m || !v) return;
  if (v.game !== 'emporio') { m.hidden = true; return; }
  const k = EM.modal;
  if (k && k.t === 'trade' && !v.canTrade) EM.modal = null;
  if (!EM.modal) { m.hidden = true; m.innerHTML = ''; return; }
  const ae = document.activeElement, keep = ae && m.contains(ae) && ae.id ? { id: ae.id, val: ae.value } : null;
  const sig = JSON.stringify([k, v.cells, v.canB, v.canS, v.canTrade, me >= 0 && v.ps[me].c, EM.deedsMine, EM.tr && [EM.tr.to, [...EM.tr.give], [...EM.tr.get]]]);
  if (sig === EM.modalSig && !m.hidden) return;
  EM.modalSig = sig;
  m.innerHTML = k.t === 'deed' ? emDeedModal(v, k.i) : k.t === 'deeds' ? emDeedsModal(v) : k.t === 'trade' ? emTradeModal(v) : k.t === 'quit' ? emQuitModal() : '';
  m.hidden = false;
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.value = keep.val; el.focus(); } }
}
// ---------- Mise à jour sans tout redessiner ----------
function emFloat(i, a) {
  const chip = document.querySelector(`.emchip[data-chip="${i}"]`); if (!chip) return;
  const f = document.createElement('span'); f.className = 'emfloat ' + (a > 0 ? 'plus' : 'minus'); f.textContent = (a > 0 ? '+' : '−') + emMoney(Math.abs(a));
  chip.appendChild(f); setTimeout(() => f.remove(), 1700);
}
function emUpdate(v) {
  const root = $('#emroot'); if (!root) return;
  const evs = v.ev || [], first = EM.cash === null;
  if (first) EM.evId = evs.length ? evs[evs.length - 1].id : 0;
  const fresh = evs.filter(e => e.id > EM.evId);
  // Dés
  let delay = 0;
  if (v.rollId !== EM.rollId) {
    const was = EM.rollId; EM.rollId = v.rollId;
    const dice = [...$('#emdice').children];
    if (was && !reduce && !first) {
      delay = 650; emSfx('dice');
      dice.forEach(d => d.classList.add('rolling'));
      let n = 0; const spin = setInterval(() => { dice.forEach(d => d.innerHTML = emDieHTML(1 + Math.floor(Math.random() * 6))); if (++n > 7) { clearInterval(spin); dice.forEach((d, k) => { d.innerHTML = emDieHTML(v.dice[k]); d.classList.remove('rolling'); d.classList.toggle('dbl', v.dice[0] === v.dice[1]); }); } }, 75);
    } else dice.forEach((d, k) => { d.innerHTML = emDieHTML(v.dice[k]); });
  }
  // Pions
  let wait = 0;
  if (v.moved && v.moved.id !== EM.moveId) {
    const m = v.moved; EM.moveId = m.id;
    if (first) emPlacePawns(v);
    else { emPlacePawns(v, m.p); wait = emAnimate(v, m, delay); }
  } else emPlacePawns(v);
  // Cases (propriétaire, constructions, noms)
  $('#emboard').querySelectorAll('.emc').forEach(el => {
    const i = +el.dataset.ci, cell = v.cells[i], sig = JSON.stringify(cell) + (cell ? (v.ps[cell[0]] || {}).pi : v.pot);
    if (EM.cellSig[i] !== sig) { EM.cellSig[i] = sig; el.innerHTML = emCellInner(v, i); }
    const own = cell && cell[0] >= 0;
    el.classList.toggle('owned', !!own); el.style.setProperty('--oc', own ? EM.COL[cell[0]] : 'transparent');
    el.classList.toggle('offer', (v.ph === 'buy' && v.offer === i) || (v.ph === 'auction' && !!v.auc && v.auc.i === i));
    el.classList.toggle('canb', !!(v.canB && v.canB[i]));
  });
  // Effets des événements (après le déplacement du pion)
  if (fresh.length && !first) setTimeout(() => {
    for (const e of fresh) {
      if (e.k === 'cash') emFloat(e.p, e.a);
      const cellEl = e.i != null ? document.querySelector(`.emc[data-ci="${e.i}"]`) : null;
      if (cellEl && (e.k === 'own' || e.k === 'build' || e.k === 'name')) { cellEl.classList.remove('pop'); void cellEl.offsetWidth; cellEl.classList.add('pop'); }
      if (e.k === 'pot') { const p = $('.empotbox'); if (p) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } }
    }
    const kinds = new Set(fresh.map(e => e.k));
    if (kinds.has('build')) emSfx('build');
    else if (fresh.some(e => e.k === 'own' && e.o >= 0)) emSfx('buy');
    else if (fresh.some(e => e.k === 'cash' && e.a > 0 && (e.p === me || e.w))) emSfx('coin');
    else if (fresh.some(e => e.k === 'cash' && e.a < 0)) emSfx('pay');
    if (kinds.has('bid')) emSfx('gavel');
  }, wait);
  if (fresh.length) EM.evId = fresh[fresh.length - 1].id;
  // Joueurs et Trésor
  $('#emchips').innerHTML = emChips(v);
  EM.cash = v.ps.map(p => p.c);
  $('#empot').textContent = v.pot;
  // Panneau central (redessiné seulement s'il change, pour ne pas perdre la saisie)
  const sig = JSON.stringify([v.ph, v.turn, me, v.offer, v.naming, v.travel, v.auc, v.trade && v.trade.id, v.again, v.ps[v.turn] && [v.ps[v.turn].j, v.ps[v.turn].k, v.ps[v.turn].c], me >= 0 && v.ps[me].c, (v.canB || []).join(''), v.ph === 'pick' && v.ps.map(p => p.pi)]);
  if (sig !== EM.panelSig) {
    EM.panelSig = sig;
    const pan = $('#empanel');
    const ae = document.activeElement, keep = ae && pan.contains(ae) && ae.id ? { id: ae.id, val: ae.value } : null;
    const phaseChange = !pan.dataset.ph || pan.dataset.ph !== v.ph + v.turn;
    pan.dataset.ph = v.ph + v.turn;
    pan.innerHTML = emPanel(v);
    if (phaseChange) { pan.classList.remove('in'); void pan.offsetWidth; pan.classList.add('in'); }
    if (keep) { const el = document.getElementById(keep.id); if (el) { el.value = keep.val; el.focus(); } }
    root.classList.toggle('setup', v.ph === 'pick' || v.ph === 'order');
  }
  $('#emfeed').innerHTML = (v.log || []).slice(-3).reverse().map(l => `<li>${esc(l)}</li>`).join('');
  // Carte Destin
  if (v.card && v.card.id !== EM.cardId) {
    const cd = v.card; EM.cardId = cd.id;
    if (!first) setTimeout(() => {
      const box = $('#emcard'); if (!box) return;
      box.className = 'emcardov k-' + cd.k; box.innerHTML = `<div class="emcardin"><div class="emcardback">🔮</div><div class="emcardfront"><b>DESTIN</b><p>${esc(cd.t)}</p><small>pour ${emPName(v, cd.p)}</small></div></div>`;
      box.hidden = false; emSfx('card');
      clearTimeout(EM.cardT); EM.cardT = setTimeout(() => { box.hidden = true; }, 4500);
    }, wait);
  }
  if (v.flash && v.flash.id !== EM.flashId) {
    const f = v.flash; EM.flashId = f.id;
    if (!first) setTimeout(() => {
      const box = $('#emflash'); if (!box) return;
      box.className = 'emflash k-' + f.k; box.textContent = f.t; box.hidden = false;
      if (f.k === 'bad') emSfx('bad');
      clearTimeout(EM.flashT); EM.flashT = setTimeout(() => { box.hidden = true; }, 2900);
    }, wait + 150);
  }
  // Boutons du haut
  const tb = $('#emtradebtn'); if (tb) tb.disabled = !v.canTrade;
  const mb = $('#emmusic'); if (mb) mb.classList.toggle('off', settings.emMusic === false);
  const qb = root.querySelector('[data-em="quit"]'); if (qb) qb.hidden = me < 0 || v.ph === 'over' || !v.ps[me] || !!v.ps[me].out;
  if (v.ph === 'over' && !EM.lastOver && !first) { emSfx('win'); emConfetti(); }
  EM.lastOver = v.ph === 'over';
  if (v.ph === 'name' && v.naming && v.naming.p === me && EM.namingFor !== v.naming.i) { EM.namingFor = v.naming.i; EM.draft = ''; setTimeout(() => { const i = $('#emname'); if (i) i.focus(); }, 60); }
  if (v.ph !== 'name') EM.namingFor = -1;
  emRenderModal(v);
}
function emConfetti() {
  const box = $('#emboard'); if (!box || reduce) return;
  for (let k = 0; k < 80; k++) {
    const c = document.createElement('i'); c.className = 'emconf';
    c.style.left = Math.random() * 100 + '%'; c.style.background = EM.COL[k % 6]; c.style.animationDelay = Math.random() * 0.9 + 's'; c.style.setProperty('--x', (Math.random() * 140 - 70) + 'px');
    box.appendChild(c); setTimeout(() => c.remove(), 4000);
  }
}
PARTY_UI.emporio = {
  solo: true, soloLabel: 'Jouer contre des robots',
  cfgHTML: () => `<div class="grid2"><div class="row"><label for="l-embots">Robots</label><select id="l-embots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option><option value="4">4 robots</option><option value="5">5 robots</option></select></div>
    <div class="row"><label for="l-emlim">Durée de la partie</label><select id="l-emlim"><option value="m30">30 minutes</option><option value="m45">45 minutes</option><option value="m60">1 heure</option><option value="m90">1 h 30</option><option value="r15">15 tours</option><option value="r25">25 tours</option><option value="r40">40 tours</option><option value="none">Jusqu’à la ruine (80 tours max)</option></select></div>
    <div class="row"><label for="l-emt">Temps pour jouer</label><select id="l-emt"><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option><option value="60">1 min</option></select></div></div>`,
  fillCfg: c => { $('#l-embots').value = c.bots || 'auto'; $('#l-emlim').value = c.limit || 'm60'; $('#l-emt').value = c.time || 30; },
  readCfg: () => ({ bots: $('#l-embots').value, limit: $('#l-emlim').value, time: +$('#l-emt').value }),
  cfgText: c => `Durée : ${{ m30: '30 min', m45: '45 min', m60: '1 h', m90: '1 h 30', r15: '15 tours', r25: '25 tours', r40: '40 tours', none: 'jusqu’à la ruine' }[c.limit] || '1 h'}, robots : ${c.bots === 'auto' ? 'automatique (3 si tu es seul)' : c.bots}.`,
  rules: `<p><b>Devenez l’empereur de la ville !</b> Chacun choisit son pion et commence avec 1 500 écus. Un tirage aux dés désigne qui commence. À la fin du temps (ou quand tous les autres sont ruinés), la plus grande <b>fortune</b> gagne : écus + valeur des propriétés + constructions.</p>
    <ul><li>Lance les deux dés et fais le tour de la ville. Passer la <b>Porte de la Cité</b> rapporte 200 écus. Un double fait rejouer ; trois doubles de suite mènent aux Oubliettes.</li>
    <li><b>Acheter</b> : sur une case libre, achète-la… ou laisse-la partir aux <b>enchères</b>, où tout le monde peut enchérir.</li>
    <li><b>Baptiser</b> : chaque rue achetée reçoit le nom que tu veux (1 min 30 au maximum, nom unique). Tu peux la renommer plus tard pour 50 écus.</li>
    <li><b>Construire</b> : il faut posséder <b>tout le quartier</b> (même couleur). On construit de façon équilibrée : villa, villa, villa, puis le palais. Les loyers explosent !</li>
    <li><b>Échanger</b> : pendant ton tour, propose rues et écus aux autres joueurs pour compléter tes quartiers.</li>
    <li><b>Infrastructures</b> (2 gares, port, aéroport, Tour des Ondes) : plus tu en as, plus le loyer monte, avec des bonus de réseau. S’arrêter sur la sienne permet de voyager.</li>
    <li><b>Destins</b> : bonus, pénalités, voyages, rencontres et contrats. <b>Oubliettes du H</b> : paie 50 écus, montre un laissez-passer ou fais un double (3 essais).</li>
    <li><b>Trésor collectif</b> : taxes, amendes et renommages s’y accumulent ; qui s’arrête sur sa case rafle tout.</li>
    <li>Si tu ne peux pas payer, tes constructions puis tes rues sont revendues. Sans rien à vendre, c’est la ruine. Tu peux aussi <b>abandonner</b>.</li>
    <li>📜 <b>Titres</b> montre toutes les propriétés ; touche une case du plateau pour voir son titre.</li></ul>`,
  title: v => {
    if (v.ph === 'over') return ['Fin de la partie', `${v.pl[v.winner].n} devient l’Empereur de la ville !`];
    if (v.ph === 'pick' || v.ph === 'order') return ['Emporio', 'Préparation de la partie'];
    return ['Emporio · ' + emLimit(v), v.turn === me ? 'À toi de jouer' : `Au tour de ${v.pl[v.turn].n}`];
  },
  keepMain: v => !!$('#emroot') && (document.documentElement.classList.contains('mobile') || innerWidth < 760) === EM.port,
  main: v => emBuild(v),
  after: v => emUpdate(v),
  tick: (v, l) => { const t = $('#emtime'); if (t) { t.textContent = l == null ? '' : Math.ceil(l / 1000) + ' s'; t.classList.toggle('hot', l != null && l < 8000); } },
  click: t => {
    if (t.dataset.pp === 'em' && t.dataset.ci != null) { EM.modal = { t: 'deed', i: +t.dataset.ci }; return emRenderModal(V); }
    const a = t.dataset.em;
    if (!a) return;
    const i = +t.dataset.i;
    switch (a) {
      case 'close': EM.modal = null; return emRenderModal(V);
      case 'deed': EM.modal = { t: 'deed', i }; return emRenderModal(V);
      case 'deeds': EM.modal = { t: 'deeds' }; return emRenderModal(V);
      case 'deedsall': EM.deedsMine = false; return emRenderModal(V);
      case 'deedsmine': EM.deedsMine = true; return emRenderModal(V);
      case 'quit': EM.modal = { t: 'quit' }; return emRenderModal(V);
      case 'quitok': EM.modal = null; emRenderModal(V); return send({ a: 'quit' });
      case 'music': settings.emMusic = settings.emMusic === false; saveSettings(); t.classList.toggle('off', settings.emMusic === false); return;
      case 'chat': $('#partyview').classList.toggle('emchat'); if ($('#partyview').classList.contains('emchat')) setTimeout(() => $('#pchatin').focus(), 50); return;
      case 'trade': case 'tradefor': EM.tr = { to: a === 'tradefor' ? V.cells[i][0] : EM.tr && EM.tr.to, give: new Set(), get: new Set(a === 'tradefor' ? [i] : []), gc: 0, rc: 0 }; EM.modal = { t: 'trade' }; return emRenderModal(V);
      case 'trto': EM.tr.to = i; EM.tr.get = new Set(); EM.tr.rc = 0; return emRenderModal(V);
      case 'trsel': { const s = EM.tr[t.dataset.side]; s.has(i) ? s.delete(i) : s.add(i); return emRenderModal(V); }
      case 'trsend': { const tr = EM.tr; EM.modal = null; emRenderModal(V); return send({ a: 'trade', to: tr.to, give: [...tr.give], get: [...tr.get], gc: tr.gc || 0, rc: tr.rc || 0 }); }
      case 'pion': return send({ a: 'pion', k: +t.dataset.k });
      case 'bid': return send({ a: 'bid', v: +t.dataset.v });
      case 'keep': EM.draft = ''; return send({ a: 'keep' });
      case 'build': case 'sell': case 'travel': return send({ a, i });
      default: t.disabled = true; return send({ a });
    }
  },
  submit: f => {
    const taken = (n, except) => V.cells.some((c, i) => c && i !== except && emNorm(c[2]) === emNorm(n));
    if (f.id === 'emnameform') {
      const n = $('#emname').value.trim().replace(/\s+/g, ' ');
      const err = n.length < 2 ? 'Au moins 2 caractères.' : taken(n, V.naming && V.naming.i) ? 'Ce nom est déjà pris dans la partie.' : '';
      if (err) { $('#emerr').textContent = err; return; }
      EM.draft = ''; return send({ a: 'name', n });
    }
    if (f.classList.contains('emren')) {
      const i = +f.dataset.i, inp = $('#emren-in'), n = inp.value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) return;
      if (taken(n, i)) { inp.setCustomValidity('Ce nom est déjà pris dans la partie'); inp.reportValidity(); return; }
      EM.ren = ''; EM.ren_i = -1; EM.modalSig = '';
      return send({ a: 'rename', i, n });
    }
  },
};
// Garde ce qui est tapé même si l'écran se redessine
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'emname') { EM.draft = e.target.value; const er = $('#emerr'); if (er) er.textContent = ''; }
  if (id === 'emren-in') { EM.ren = e.target.value; EM.ren_i = +e.target.closest('form').dataset.i; e.target.setCustomValidity(''); }
  if (id === 'emtr-gc' && EM.tr) EM.tr.gc = Math.max(0, Math.round(+e.target.value || 0));
  if (id === 'emtr-rc' && EM.tr) EM.tr.rc = Math.max(0, Math.round(+e.target.value || 0));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && EM.modal) { EM.modal = null; if (V) emRenderModal(V); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('emc')) { e.preventDefault(); EM.modal = { t: 'deed', i: +e.target.dataset.ci }; emRenderModal(V); }
});
