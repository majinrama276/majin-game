// ---------- Kingdom, ex-Emporio (jeu de plateau au Moyen Âge : deviens le roi de la ville) ----------
Object.assign(VNAME, { emporio: 'Kingdom' });
Object.assign(VDESC, { emporio: 'Deviens le roi de la ville ! Un jeu de plateau au Moyen Âge : achète des rues et baptise-les, bâtis villas et palais, enchéris, négocie, évade-toi des Oubliettes, tente ta chance au Casino, achète des coups bas à la Boutique du M et affronte le roi Majin. 2 à 6 joueurs, robots possibles.' });
const EM = (() => {
  const R = window.MajinParty && MajinParty.games.emporio;
  return {
    B: R ? R.BOARD : [], Q: R ? R.Q : [], K: R ? R.K : {}, PIONS: R ? R.PIONS : [], EVENTS: R ? R.EVENTS : {}, CARDS: R ? R.CARDS : {}, WHEEL: R ? R.CASINO : [],
    COL: ['#e04848', '#2f74d8', '#2fa35a', '#e6a417', '#9b4fc4', '#13a3ad'],
    ICON: { start: '🏛️', destin: '🔮', tax: '📜', jail: '⛓️', court: '⚖️', pot: '💰', rail: '🐎', port: '⚓', air: '🦅', resto: '🐀', shop: '🛍️', casino: '🎰', castle: '🏰' },
    CICON: { pass: '🎫', exempt: '📜', inspect: '🔍', double: '🎲', shield: '🛡️', counter: '🔁', loaded: '🎯', block: '🚧', steal: '💰', expel: '🚪', sabotage: '🔥', teleport: '🌀' },
    RAR: { c: 'Commune', r: 'Rare', l: 'Légendaire' },
    EICON: { boom: '🏘️', golden: '🌟', subsidy: '🏦', taxcut: '🪶', crisis: '📉', inflation: '🎈', shortage: '🧱', taxup: '⚖️', manif: '📢', festival: '🎪' },
    KIND: { rail: 'Relais de diligences', port: 'Port', air: 'Volière' },
    port: false, cellSig: [], cash: null, moveId: 0, rollId: 0, evId: 0, flashId: 0, cardId: 0, panelSig: '', anim: {}, spin: [0, 0], wheelId: 0,
    modal: null, tr: null, use: null, pickCell: null, zoom: false, draft: '', ren: '', ren_i: -1, deedsMine: false, lastOver: false, namingFor: -1,
  };
})();
const emNorm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const emMoney = n => `${Math.round(n).toLocaleString('fr-FR')}`;
const emShort = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const emPName = (v, i) => esc(v.pl[i] ? v.pl[i].n : '?');
const emQC = i => EM.B[i].t === 'street' ? EM.Q[EM.B[i].q].c : '#4a5a75';
const emIsPort = () => document.documentElement.classList.contains('mobile') || innerWidth < 760;
const emIsTab = () => !emIsPort() && innerWidth < 1180;
// Plateau carré 12 × 12 : la Porte en bas à droite, puis on tourne dans le sens des aiguilles d'une montre
function emXY(i) {
  if (i === 0) return [11, 11];
  if (i <= 10) return [11 - i, 11];
  if (i === 11) return [0, 11];
  if (i <= 21) return [0, 11 - (i - 11)];
  if (i === 22) return [0, 0];
  if (i <= 32) return [i - 22, 0];
  if (i === 33) return [11, 0];
  return [11, i - 33];
}
const emSide = i => i % 11 === 0 ? 'k' : i < 11 ? 'b' : i < 22 ? 'l' : i < 33 ? 't' : 'r';
// Centre d'une colonne / ligne en % (coins 1,6 fois plus larges)
const emAt = x => (x === 0 ? 0.8 : x === 11 ? 12.4 : 1.6 + (x - 1) + 0.5) / 13.2 * 100;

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


function emSfx2(k) {
  const c = emCtx(); if (!c) return;
  const t = c.currentTime + 0.01;
  try {
    if (k === 'wheel') { let at = t; for (let i = 0; i < 26; i++) { emTone(c, 1400, at, 0.03, { type: 'square', vol: 0.03 }); at += 0.05 + Math.pow(i / 26, 2.2) * 0.32; } }
    else if (k === 'shop') [784, 988, 1175].forEach((f, i) => emTone(c, f, t + i * 0.09, 0.3, { type: 'sine', vol: 0.07 }));
    else if (k === 'resto') { emTone(c, 1568, t, 0.8, { vol: 0.06 }); emTone(c, 2093, t, 0.8, { vol: 0.03 }); }
    else if (k === 'royal') [392, 523, 659, 784].forEach((f, i) => emTone(c, f, t + i * 0.14, 0.5, { type: 'sawtooth', vol: 0.035 }));
    else if (k === 'event') { emTone(c, 220, t, 0.9, { type: 'triangle', vol: 0.08, f2: 330 }); emTone(c, 330, t + 0.25, 0.9, { type: 'triangle', vol: 0.06 }); }
  } catch (e) {}
}

// ---------- Dessin du plateau ----------
function emPips(n) {
  const on = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [];
  return Array.from({ length: 9 }, (x, k) => `<i class="${on.includes(k) ? 'on' : ''}"></i>`).join('');
}
// Dé en 3D : 6 faces, il tourne et retombe sur la bonne valeur
const EM_FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
function emCubeHTML() {
  return `<div class="emcube">${[1, 2, 3, 4, 5, 6].map(n => `<div class="emface f${n}">${emPips(n)}</div>`).join('')}</div>`;
}
function emSetDie(el, n, k, spin) {
  const cube = el.querySelector('.emcube'); if (!cube) return;
  const [x, y] = EM_FACE[n] || [0, 0];
  if (spin) EM.spin[k] = (EM.spin[k] || 0) + 2 + Math.floor(Math.random() * 2);
  const s = EM.spin[k] || 0;
  cube.style.transition = spin ? 'transform 1s cubic-bezier(.15,.7,.25,1.05)' : 'none';
  cube.style.transform = `rotateX(-16deg) rotateY(${k ? 20 : -20}deg) rotateX(${x + s * 360}deg) rotateY(${y + s * 360}deg)`;
}
function emTaxText(c) { return { fixed: '100', luxe: '150', land: '20/titre', prestige: '10 %' }[c.k] || ''; }
// Montant du Trésor à montrer maintenant (celui d'avant tant que le pion est en route)
function emPotOf(v) { return EM.potHold != null ? EM.potHold : v.pot; }
function emPotShow(v) {
  const b = $('#empot'), i = EM.B.findIndex(c => c.t === 'pot'), el = emCellEl(i);
  if (b) b.textContent = emMoney(emPotOf(v));
  if (el) { el.innerHTML = emCellInner(v, i); EM.cellSig[i] = ''; }
  K3.pot();
  if (EM.modal) emRenderModal(v);
}
function emCellInner(v, i) {
  const c = EM.B[i], cell = v.cells[i];
  if (!cell) {
    const sub = c.t === 'tax' ? emTaxText(c) : c.t === 'pot' ? emMoney(emPotOf(v)) : '';
    return `<div class="embody"><div class="emic">${EM.ICON[c.t]}</div><div class="emcn">${esc(c.n)}</div>${sub ? `<div class="emcp">${sub}</div>` : ''}</div>`;
  }
  const [o, l, n, r, struck] = cell;
  const houses = l === 4 ? '<b class="empal">♛</b>' : '<b class="emh"></b>'.repeat(l);
  const band = c.t === 'street' ? `<div class="emband">${houses}</div>` : '';
  return `${band}<div class="embody">${c.t === 'infra' ? `<div class="emic sm">${EM.ICON[c.k]}</div>` : ''}<div class="emcn">${esc(emShort(n, 30))}</div>
    <div class="emcp">${o >= 0 ? r : c.p}</div></div>${o >= 0 ? `<span class="emflag" style="--oc:${EM.COL[o]}">${v.ps[o].pi || ''}</span>` : ''}${struck ? '<span class="emstrike" title="Sabotée : ne rapporte rien">🔥</span>' : ''}`;
}
function emBuild(v) {
  const old = document.getElementById('emmodal'); if (old) old.remove();
  EM.port = emIsPort(); EM.tab = emIsTab(); EM.gameSig = emGameSig(v);
  EM.cellSig = []; EM.panelSig = ''; EM.cash = null; EM.anim = {}; EM.evSig = ''; EM.sideSig = '';
  let cells = '';
  EM.B.forEach((c, i) => {
    const [x, y] = emXY(i), sd = emSide(i);
    cells += `<div class="emc t-${c.t} s-${sd} ${sd === 'k' ? 'corner' : ''} ${c.t === 'street' || c.t === 'infra' || sd === 'k' ? '' : 'misc'}" data-pp="em" data-ci="${i}" role="button" tabindex="0" aria-label="${esc(c.n)}" style="grid-column:${x + 1};grid-row:${y + 1};${c.t === 'street' ? `--qc:${EM.Q[c.q].c}` : ''}"></div>`;
  });
  const tools = `<div class="emtools" id="emtools"><button data-em="deeds" title="Titres de propriété">📜<span>Titres</span></button><button data-em="cards" id="emcardsbtn" title="Mes cartes">🃏<span>Mes cartes</span><em id="emhandn"></em></button>
    <button data-em="trade" id="emtradebtn" title="Proposer un échange">🤝<span>Échanger</span></button><button data-em="loans" id="emloanbtn" title="Prêts et registre">🏦<span>Prêts</span><em id="emloann"></em></button><button data-em="music" id="emmusic" title="Musique">♪<span>Musique</span></button>${EM.port ? '<button data-em="zoom" id="emzoom" title="Agrandir le plateau">🔍<span>Zoom</span></button>' : ''}
    <button data-em="chat" title="Chat">💬<span>Chat</span></button><button data-em="quit" class="danger" title="Abandonner">🏳️<span>Abandonner</span></button></div>`;
  const panel = `<div id="empanel" class="empanel"></div>`;
  return `<div id="emroot" class="${EM.port ? 'port' : EM.tab ? 'land tab' : 'land'} ${EM.zoom && EM.port ? 'zoom' : ''}">
    <div class="emside left"><div id="emchips" class="emchips"></div>${EM.port ? '' : '<div id="emout" class="emout" hidden></div>'}</div>
    <div class="emmid">
      ${EM.port ? '<div id="emout" class="emout" hidden></div>' : ''}
      <div class="emboardwrap"><div class="emboard" id="emboard">${cells}
        <div class="emcenter">
          <div class="emlogo">${EM_LOGO}<span>KINGDOM</span><small>Deviens le roi de la ville</small></div>
          <div id="emevent" class="emevent" hidden></div>
          <div class="emdice" id="emdice"><div class="emdie">${emCubeHTML()}</div><div class="emdie">${emCubeHTML()}</div></div>
          ${EM.port ? '' : panel}
          <ul id="emfeed" class="emfeed"></ul>
          <div class="empotbox">💰 Trésor collectif : <b id="empot">${emMoney(emPotOf(v))}</b> écus</div>
          <div id="emcard" class="emcardov" hidden></div>
          <div id="emflash" class="emflash" hidden></div>
        </div>
        <div class="empawns" id="empawns"></div>
      </div></div>
      ${EM.port ? panel : ''}
    </div>
    <div class="emside right">${tools}<div id="emhandbox" class="emhandbox"></div></div>
    <div id="emmodal" class="emmodal" hidden></div>
  </div>`;
}
// Le blason de Kingdom : un château doré sous une couronne
const EM_LOGO = `<svg class="emcrest" viewBox="0 0 64 56" aria-hidden="true"><path d="M20 10l6 6 6-10 6 10 6-6-2 10H22z" fill="#f3d36b" stroke="#8a6a12" stroke-width="1.5"/><path d="M8 28h6v-5h5v5h6v-5h5v5h4v-5h5v5h6v-5h5v5h6v24H8z" fill="#6b4a2b" stroke="#3a2614" stroke-width="1.5"/><path d="M27 52V41a5 5 0 0 1 10 0v11z" fill="#2b1a0e"/><rect x="14" y="34" width="5" height="7" rx="2.5" fill="#f3d36b"/><rect x="45" y="34" width="5" height="7" rx="2.5" fill="#f3d36b"/></svg>`;
function emGameSig(v) { return v.pl.map(p => p.n).join('|') + '#' + v.ps.length; }
function emPawnPos(i, k, n) {
  const [x, y] = emXY(i);
  const off = n <= 1 ? [0, 0] : [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.9], [0, 1.9]][k] || [0, 0];
  const s = EM.port ? 6 : 12;
  return { left: `calc(${emAt(x)}% + ${off[0] * s}px)`, top: `calc(${emAt(y)}% + ${off[1] * s}px)` };
}
function emPlacePawns(v, skip) {
  const box = $('#empawns'); if (!box) return;
  box.querySelectorAll('.empawn').forEach(el => { if (+el.dataset.p >= v.ps.length) el.remove(); });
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
  const N = EM.B.length;
  if (!el || reduce) { emPlacePawns(v); return 0; }
  const steps = [];
  if (m.jump || !m.n) steps.push(m.to);
  else { const dir = m.n > 0 ? 1 : -1; for (let k = 1; k <= Math.abs(m.n); k++) steps.push(((m.from + dir * k) % N + N) % N); }
  EM.anim[m.p] = m.id;
  const per = m.jump ? 500 : Math.max(120, Math.min(200, 2400 / steps.length));
  steps.forEach((i, k) => setTimeout(() => {
    if (!document.body.contains(el) || EM.anim[m.p] !== m.id) return;
    Object.assign(el.style, emPawnPos(i, 0, 1));
    el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    if (m.jump) emSfx('jail'); else { emSfx('step'); if (i === 0 && m.n > 0) emSfx('coin'); }
    const ce = emCellEl(i);
    if (ce) emFx(ce, k === steps.length - 1 ? 'land' : 'trail', k === steps.length - 1 ? 900 : 500);
  }, delay + k * per));
  K3.walk(m.p, steps, delay, per, !!m.jump);
  const total = delay + steps.length * per + 80;
  setTimeout(() => { if (EM.anim[m.p] === m.id) EM.anim[m.p] = 0; if (V && V.game === 'emporio') emPlacePawns(V); }, total);
  return total;
}
function emBadges(p) {
  return `${p.j ? '<i title="Aux Oubliettes">⛓️</i>' : ''}${p.nh ? `<i title="Cartes en main">🃏${p.nh}</i>` : ''}${p.hd ? `<i title="Au cachot">🔒${p.hd}</i>` : ''}${p.nb ? '<i title="Ne peut pas construire">🚧</i>' : ''}${p.aw ? '<i title="Absent : un robot joue pour lui">💤</i>' : ''}${p.ml ? '<i title="Bien nourri : 3 dés au prochain lancer">🍜</i>' : ''}${p.ld ? '<i title="Dé pipé prêt">🎲</i>' : ''}${p.fr ? '<i title="Prochaine construction gratuite">🏗️</i>' : ''}`;
}
function emChips(v) {
  return v.pl.map((q, i) => {
    const p = v.ps[i];
    if (p.gone) return '';
    return `<div class="emchip ${v.turn === i && v.ph !== 'over' ? 'on' : ''} ${i === me ? 'mine' : ''} ${p.out ? 'out' : ''}" data-chip="${i}" style="--pc:${EM.COL[i]}">
      <span class="empi">${p.pi || '?'}</span><span class="emcn2">${esc(q.n)}${i === me ? ' <small>(toi)</small>' : ''}${privUnread[q.n] && i !== me ? `<i class="empm" title="Message privé">✉️${privUnread[q.n] > 1 ? privUnread[q.n] : ''}</i>` : ''}</span><b>${p.out ? 'éliminé' : emMoney(p.c)}</b><span class="embadges">${p.out ? '' : emBadges(p)}</span></div>`;
  }).join('');
}
// Pastille « message privé » sur la liste des joueurs (effacée quand le chat est ouvert)
function emPrivUpdate() {
  const pv = $('#partyview'); if (!pv || !V || V.game !== 'emporio') return;
  if (pv.classList.contains('emchat')) for (const k in privUnread) delete privUnread[k];
  const n = Object.values(privUnread).reduce((a, b) => a + b, 0);
  pv.querySelectorAll('[data-em="chat"]:not(.emchatx)').forEach(b => b.classList.toggle('haspm', n > 0));
  if (n && typeof emSfx === 'function') emSfx('card');
  EM.sideSig = ''; const ch = $('#emchips'); if (ch) ch.innerHTML = emChips(V);
}
function emLimit(v) {
  if (!v.lim) return '';
  if (v.lim.k === 'r') return `Tour ${Math.min(v.round, v.lim.n)} / ${v.lim.n}`;
  if (v.lim.k === 'm') return v.lim.ms > 0 ? `Encore ${Math.ceil(v.lim.ms / 60000)} min` : 'Dernier tour';
  return `Tour ${v.round}`;
}
// ---------- Roue du Casino ----------
function emWheel(sp) {
  const n = EM.WHEEL.length, seg = 360 / n;
  const colors = { 0: '#3b1650', 2: '#2fa35a', 3: '#2f74d8', 5: '#e0b52e' };
  const grad = EM.WHEEL.map((m, k) => `${colors[m]} ${k * seg}deg ${(k + 1) * seg}deg`).join(',');
  const labels = EM.WHEEL.map((m, k) => `<span style="transform:rotate(${k * seg + seg / 2}deg)"><b>${m ? '×' + m : '✕'}</b></span>`).join('');
  const fresh = EM.wheelId !== sp.id;
  const rot = 360 * 6 - (sp.seg * seg + seg / 2);
  if (fresh) { EM.wheelId = sp.id; setTimeout(() => emSfx2('wheel'), 50); setTimeout(() => emSfx(sp.mult ? 'win' : 'bad'), 4000); }
  return `<div class="emwheelbox"><div class="emwheelptr">▼</div><div class="emwheel ${fresh && !reduce ? 'spin' : ''}" style="--r:${rot}deg;background:conic-gradient(${grad})">${labels}<div class="emwhub">🎰</div></div>
    <p class="emwres ${fresh && !reduce ? 'late' : ''}">${sp.mult ? `Gagné ! Mise ${sp.bet} × ${sp.mult}${sp.fest ? ' × 2 (festival)' : ''} = <b>+${sp.win} écus</b>` : `Perdu… les ${sp.bet} écus partent au Trésor collectif.`}</p></div>`;
}

// ---------- Panneau d'actions ----------
function emCardTile(k, extra) {
  const c = EM.CARDS[k];
  return `<div class="emshopcard r-${c.r} ${c.bad ? 'bad' : ''}"><em class="emrar">${EM.RAR[c.r]}</em><div class="emsci">${EM.CICON[k]}</div><b>${esc(c.n)}</b><p>${esc(c.d)}</p>${extra || ''}</div>`;
}
function emSpecialResult(v) {
  const sp = v.special;
  if (!sp || !sp.done) return '';
  if (sp.k === 'casino') return emWheel(sp);
  if (sp.k === 'manif') return `<p class="emnote">📢 ${sp.paid ? `Tu as payé ${EM.K.MANIF} écus pour passer.` : `Bagarre : ${sp.d} ${sp.ok ? '→ tu forces le passage !' : '→ les gardes t’embarquent aux Oubliettes.'}`}</p>`;
  if (sp.k === 'challenge') return `<p class="emnote">🏰 ${sp.no ? 'Épreuve refusée.' : sp.c === 'luck' ? `Dés : ${sp.d.join(' + ')} → ${sp.ok ? '<b>réussi, +250 écus !</b>' : 'raté, −80 écus.'}` : 'Épreuve de courage acceptée : +250 écus et un séjour aux Oubliettes.'}</p>`;
  if (sp.k === 'resto') return `<p class="emnote">🍜 ${sp.work ? `Service au Bar-Ratin : ${sp.work} × 25 = <b>+${sp.a} écus</b> de pourboires.` : 'Festin avalé ! Au prochain lancer : <b>3 dés</b>, on garde les 2 meilleurs.'}</p>`;
  return '';
}
function emPanel(v) {
  const mine = v.turn === me && me >= 0, ps = v.ps[v.turn], who = emPName(v, v.turn);
  const T = '<span class="emtime" id="emtime"></span>';
  if (v.ph === 'pick') {
    const myPick = me >= 0 && v.ps[me].pi;
    return `<h3>${me < 0 ? 'Les joueurs choisissent leur pion' : myPick ? 'Parfait ! On attend les autres…' : 'Choisis ton pion'} ${T}</h3><div class="empions">${EM.PIONS.map((x, k) => {
      const by = v.ps.findIndex(p => p.pi === x);
      return `<button class="empion ${by >= 0 ? 'taken' : ''} ${by === me && me >= 0 ? 'me' : ''}" data-em="pion" data-k="${k}" ${by >= 0 || myPick || me < 0 ? 'disabled' : ''} style="${by >= 0 ? '--pc:' + EM.COL[by] : ''}">${x}${by >= 0 ? `<small>${emPName(v, by)}</small>` : ''}</button>`;
    }).join('')}</div>`;
  }
  if (v.ph === 'order') {
    return `<h3>Qui commence ? Tout le monde lance les dés !</h3><div class="emorder">${v.pl.map((q, i) => `<div class="emord ${i === v.first ? 'best' : ''}" style="--d:${i * 0.35}s;--pc:${EM.COL[i]}"><span class="empi">${v.ps[i].pi}</span><span>${esc(q.n)}</span><b>${v.order[i][0]} + ${v.order[i][1]} = ${v.order[i][0] + v.order[i][1]}</b></div>`).join('')}</div>
      <p class="embig emreveal" style="--d:${v.pl.length * 0.35 + 0.3}s">${emPName(v, v.first)} commence !</p>`;
  }
  if (v.ph === 'debt') {
    const d = v.debt, mineD = d.p === me;
    if (!mineD) return `<h3>💸 ${emPName(v, d.p)} est à découvert ${T}</h3><p class="emsmall">Il doit ${-d.owe > 0 ? -d.owe : 0} écus : il choisit quoi vendre ou emprunte…</p>`;
    const props = v.cells.map((c, i) => c && c[0] === me ? i : -1).filter(i => i >= 0);
    return `<h3>💸 Il te manque ${Math.max(0, -v.ps[me].c)} écus ${T}</h3><p class="emsmall">Choisis ce que tu vends (une confirmation te sera demandée), ou emprunte à la banque.</p>
      <div class="emdebtlist">${props.map(i => `<button class="emtag" data-em="dsellask" data-i="${i}" ${v.canDS[i] ? '' : 'disabled title="Vends d’abord les constructions du quartier"'} style="--qc:${emQC(i)}">${esc(emShort(v.cells[i][2], 22))}${v.cells[i][1] ? ` · ${v.cells[i][1] === 4 ? '♛' : '🏠×' + v.cells[i][1]}` : ''} <b>+${v.sv[i]}</b></button>`).join('') || '<i>Aucune propriété</i>'}</div>
      <div class="embtns"><button class="go" data-em="settle" ${v.ps[me].c >= 0 ? '' : 'disabled'}>✅ C’est réglé</button><button class="go alt" data-em="loans">🏦 Emprunter</button><button class="go alt danger" data-em="giveup">Faillite</button></div>`;
  }
  if (v.ph === 'loanreq') {
    const r = v.loanReq;
    if (!r || r.from === -2) return `<h3>🤫 Des négociations ont lieu en coulisses… ${T}</h3>`;
    const txt = `${r.amt} écus, ${r.rate} % d’intérêts (rendre ${r.due}) en ${r.rounds} tours${r.hidden ? ', en secret' : ''}`;
    if (r.by === r.from) { // proposition : c'est l'emprunteur qui répond
      if (r.to === me) return `<h3>🏦 ${emPName(v, r.from)} te propose un prêt ${T}</h3><p class="embig">${txt}</p>${r.hidden || r.rate > 20 ? '<p class="emsmall emwarn">⚠️ Prêt interdit : si le roi Majin le découvre, le prêteur part aux Oubliettes et toi tu paies 50 écus d’amende.</p>' : ''}
      <div class="embtns"><button class="go big" data-em="loanok">Accepter le prêt</button><button class="go alt" data-em="loanno">Refuser</button></div>`;
      if (r.from === me) return `<h3>🏦 Ta proposition de prêt à ${emPName(v, r.to)} ${T}</h3><p class="emsmall">${txt}. En attente de sa réponse…</p><div class="embtns"><button class="go alt" data-em="loanno">Annuler</button></div>`;
      return `<h3>🏦 ${emPName(v, r.from)} propose un prêt à ${emPName(v, r.to)} ${T}</h3><p class="emsmall">${txt}</p>`;
    }
    if (r.from === me) return `<h3>🏦 ${emPName(v, r.to)} te demande un prêt ${T}</h3><p class="embig">${txt}</p>${r.hidden || r.rate > 20 ? '<p class="emsmall emwarn">⚠️ Prêt interdit : si le roi Majin le découvre, c’est toi, le prêteur, qui pars aux Oubliettes !</p>' : ''}
      <div class="embtns"><button class="go big" data-em="loanok">Prêter</button><button class="go alt" data-em="loanno">Refuser</button></div>`;
    if (r.to === me) return `<h3>🏦 Ta demande à ${emPName(v, r.from)} ${T}</h3><p class="emsmall">${txt}. En attente de sa réponse…</p><div class="embtns"><button class="go alt" data-em="loanno">Annuler</button></div>`;
    return `<h3>🏦 ${emPName(v, r.to)} demande un prêt à ${emPName(v, r.from)} ${T}</h3><p class="emsmall">${txt}</p>`;
  }
  if (v.ph === 'over') {
    return `<div class="emwin"><div class="emcrownbig">♛</div><h3>${emPName(v, v.winner)} devient le roi de la ville !</h3>
      <ol class="emrank">${v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}" style="--pc:${EM.COL[i]}"><b>${k + 1}</b><span class="empi">${v.ps[i].pi}</span><span>${emPName(v, i)}</span><em>${v.fort[i] < 0 ? 'éliminé' : emMoney(v.fort[i]) + ' écus'}</em></li>`).join('')}</ol></div>`;
  }
  if (v.ph === 'auction') {
    const a = v.auc, cell = v.cells[a.i], my = me >= 0 ? v.ps[me] : null, passed = (a.pass || []).includes(me), can = my && !my.out && !passed;
    const btn = d => { const x = Math.max(10, a.bid + d); return `<button class="go" data-em="bid" data-amt="${x}" ${can && my.c >= x && a.by !== me ? '' : 'disabled'}>+${d}<small>${x} écus</small></button>`; };
    return `<h3>🔨 Enchères ${T}</h3><div class="emauction" style="--qc:${emQC(a.i)}"><span class="emaname">${esc(cell[2])}</span><span class="emacat">Prix catalogue : ${EM.B[a.i].p}</span>
      <div class="emabid">${a.by >= 0 ? `<span class="empi" style="--pc:${EM.COL[a.by]}">${v.ps[a.by].pi}</span><b>${a.bid} écus</b><small>${a.by === me ? 'Tu mènes !' : emPName(v, a.by)}</small>` : '<small>Pas encore d’offre</small>'}</div></div>
      ${can ? `<div class="embtns bids">${btn(10)}${btn(50)}${btn(100)}</div>${a.by !== me ? '<div class="embtns"><button class="go alt" data-em="apass">✋ Je passe</button></div>' : ''}` : ''}
      ${passed ? '<p class="emsmall">Tu as passé : tu regardes la fin de l’enchère.</p>' : ''}${(a.pass || []).length ? `<p class="emsmall">Ont passé : ${a.pass.map(i => emPName(v, i)).join(', ')}</p>` : ''}<p class="emsmall">Tout le monde peut enchérir. Chaque offre relance le chrono. Quand tous les autres ont passé, c’est adjugé.</p>`;
  }
  if (v.ph === 'trade') {
    const t = v.trade, list = (a, cash) => [...a.map(i => `<span class="emtag" style="--qc:${emQC(i)}">${esc(v.cells[i][2])}</span>`), cash ? `<span class="emtag cash">${cash} écus</span>` : ''].join('') || '<i>rien</i>';
    const box = `<div class="emtradebox"><div><small>${emPName(v, t.from)} donne</small>${list(t.give, t.gc)}</div><div class="emarrow">⇄</div><div><small>${emPName(v, t.to)} donne</small>${list(t.get, t.rc)}</div></div>`;
    if (t.to === me) return `<h3>🤝 ${emPName(v, t.from)} te ${t.counter ? 'répond par une contre-offre' : 'propose un échange'} ${T}</h3>${box}<div class="embtns"><button class="go big" data-em="accept">Accepter</button>${(t.counter || 0) < 3 ? '<button class="go alt" data-em="counter">↩️ Contre-offre</button>' : ''}<button class="go alt" data-em="refuse">Refuser</button></div>`;
    if (t.from === me) return `<h3>🤝 Ta proposition à ${emPName(v, t.to)} ${T}</h3>${box}<p class="emsmall">En attente de sa réponse…</p><div class="embtns"><button class="go alt" data-em="refuse">Annuler</button></div>`;
    return `<h3>🤝 ${emPName(v, t.from)} propose un échange à ${emPName(v, t.to)} ${T}</h3>${box}`;
  }
  if (v.ph === 'name') {
    const nm = v.naming, c = v.cells[nm.i];
    if (nm.p !== me) return `<h3>✍️ ${emPName(v, nm.p)} baptise sa nouvelle rue… ${T}</h3><p class="emsmall">Le nouveau nom apparaîtra sur le plateau dès qu’il sera validé.</p>`;
    return `<h3>✍️ Baptise ta rue ! ${T}</h3><p class="emsmall">Tu viens d’acquérir « ${esc(c[2])} ». Donne-lui le nom que tu veux.</p>
      <form id="emnameform"><input id="emname" maxlength="28" placeholder="Ex. : Rue des Copains" autocomplete="off" aria-label="Nom de ta rue" value="${esc(EM.draft)}"><p class="emerr" id="emerr"></p>
      <div class="embtns"><button class="go big">Valider</button><button type="button" class="go alt" data-em="keep">Garder « ${esc(emShort(c[2], 20))} »</button></div></form>`;
  }
  if (!mine) {
    const sp = v.offer != null ? esc(v.cells[v.offer][2]) : '';
    const what = { roll: ps.hd ? 'purge sa peine au cachot…' : ps.j ? 'est aux Oubliettes du H et tente sa chance…' : 'va lancer les dés…', buy: `hésite à acheter « ${sp} »…`, travel: 'choisit s’il emprunte son réseau…', manage: 'termine son tour…', resto: 'est au Bar-Ratin : travailler ou manger ?', shop: 'fait ses achats à la Boutique du M…', casino: 'hésite devant la roulette du Casino…', escape: 's’est évadé et choisit sa cachette…', manif: 'est bloqué par la manifestation : payer ou se battre ?', challenge: 'réfléchit à l’épreuve du roi Majin…' }[v.ph] || 'joue…';
    return `<h3 class="emwho"><span class="empi" style="--pc:${EM.COL[v.turn]}">${ps.pi}</span> ${who} ${what} ${T}</h3>${v.ph === 'manage' ? emSpecialResult(v) : ''}${me < 0 ? '<p class="emsmall">Tu regardes la partie.</p>' : ''}`;
  }
  const hand = v.ps[me].hand || [];
  if (v.ph === 'roll') {
    if (ps.hd) return `<h3>🔒 Au cachot ${T}</h3><p class="emsmall">Ton évasion a raté : encore ${ps.hd} tour${ps.hd > 1 ? 's' : ''} à attendre.</p><div class="embtns"><button class="go big" data-em="wait">Attendre</button></div>`;
    if (ps.j) {
      const pk = hand.indexOf('pass');
      return `<h3>⛓️ Tu es aux Oubliettes du H ${T}</h3><p class="emsmall">Essai ${ps.j} sur 3. Fais un double, paie la caution ou tente l’évasion (1 chance sur 3 : tu files où tu veux ; si on t’attrape, ${EM.K.FINE} écus d’amende et 3 tours de plus).</p>
      <div class="embtns"><button class="go big" data-em="roll">🎲 Tenter un double</button><button class="go alt" data-em="bail" ${ps.c < EM.K.BAIL ? 'disabled' : ''}>Payer ${EM.K.BAIL} écus</button><button class="go" data-em="escape">🏃 S’évader</button>${pk >= 0 ? `<button class="go" data-em="usenow" data-k="${pk}">🎫 Laissez-passer</button>` : ''}</div>`;
    }
    const lk = hand.some(k => k === 'loaded' || k === 'teleport');
    return `<h3>${v.again ? 'Double ! Relance les dés' : 'À toi de jouer !'} ${T}</h3><div class="embtns"><button class="go big pulse" data-em="roll">🎲 Lancer les dés</button>${lk && !ps.ld ? `<button class="go alt" data-em="cards">🃏 Jouer une carte</button>` : ''}</div>
      ${ps.ld ? '<p class="emsmall">Ton dé pipé est prêt.</p>' : ps.ml ? '<p class="emsmall">🍜 Bien nourri : tu lances 3 dés et tu gardes les 2 meilleurs.</p>' : ''}`;
  }
  if (v.ph === 'buy') {
    const c = EM.B[v.offer], cell = v.cells[v.offer], pr = v.price || c.p;
    return `<h3>À vendre ! ${T}</h3><div class="emoffer" style="--qc:${emQC(v.offer)}" data-em="deed" data-i="${v.offer}" role="button"><span>${c.t === 'street' ? esc(EM.Q[c.q].n) : EM.ICON[c.k] + ' ' + EM.KIND[c.k]}</span><b>${esc(cell[2])}</b><em>${pr} écus${pr !== c.p ? ' (boom immobilier)' : ''}</em></div>
      <div class="embtns"><button class="go big" data-em="buy" ${ps.c < pr ? 'disabled' : ''}>Acheter</button><button class="go alt" data-em="pass">Aux enchères</button></div>
      <p class="emsmall">Tu as ${emMoney(ps.c)} écus. Touche la carte pour voir le titre.</p>`;
  }
  if (v.ph === 'travel') {
    return `<h3>🐎 Ton réseau t’attend ${T}</h3><p class="emsmall">Tu es sur ta propre infrastructure : pour ${EM.K.TRAVEL} écus, file vers une autre des tiennes (sans passer par la Porte).</p>
      <div class="embtns">${(v.travel || []).map(i => `<button class="go" data-em="travel" data-i="${i}" ${ps.c < EM.K.TRAVEL ? 'disabled' : ''}>${EM.ICON[EM.B[i].k]} ${esc(v.cells[i][2])} · ${EM.K.TRAVEL}</button>`).join('')}<button class="go alt" data-em="stay">Rester ici</button></div>`;
  }
  if (v.ph === 'escape') return `<h3>🏃 Évasion réussie ! ${T}</h3><p class="emsmall">Touche la case du plateau où tu veux aller (sauf le Tribunal).</p>`;
  if (v.ph === 'manif') return `<h3>📢 Manifestation ! ${T}</h3><p class="emsmall">La route est bloquée. Il te reste ${v.block} case${v.block > 1 ? 's' : ''} à avancer.</p>
    <div class="emchoice"><button class="emopt" data-em="manifpay" ${ps.c < EM.K.MANIF ? 'disabled' : ''}><span>💰</span><b>Payer ${EM.K.MANIF} écus</b><small>Tu passes tranquillement</small></button>
    <button class="emopt" data-em="manifight"><span>👊</span><b>Bagarre</b><small>Un dé : 4, 5 ou 6 tu passes gratuitement. Sinon, direction les Oubliettes !</small></button></div>`;
  if (v.ph === 'challenge') return `<h3>🏰 Le défi du roi Majin ${T}</h3><p>${esc(v.special.t)}</p><div class="embtns"><button class="go big" data-em="chyes">J’accepte</button><button class="go alt" data-em="chno">Non merci</button></div>`;
  if (v.ph === 'resto') {
    return `<h3>🐀 Bar-Ratin ${T}</h3><div class="emchoice"><button class="emopt" data-em="resto" data-c="work"><span>🧑‍🍳</span><b>Travailler</b><small>Fais le service : 25 écus × un dé de pourboires</small></button>
      <button class="emopt" data-em="resto" data-c="eat" ${ps.c < 40 ? 'disabled' : ''}><span>🍝</span><b>Manger</b><small>40 écus : au prochain lancer, 3 dés et tu gardes les 2 meilleurs</small></button></div>`;
  }
  if (v.ph === 'shop') {
    const offers = (v.special && v.special.offers) || [], full = hand.length >= 3;
    return `<h3>🛍️ La Boutique du M ${T}</h3><div class="emshop">${offers.map(k => emCardTile(k, `<button class="go" data-em="buycard" data-c="${k}" ${ps.c < EM.CARDS[k].p || (full && k !== 'shield') ? 'disabled' : ''}>${EM.CARDS[k].p} écus</button>`)).join('') || '<p>Plus rien en rayon !</p>'}</div>
      ${full ? '<p class="emsmall">Ta main est pleine (3 cartes).</p>' : ''}<div class="embtns"><button class="go alt" data-em="leaveshop">Sortir de la boutique</button></div>`;
  }
  if (v.ph === 'casino') {
    return `<h3>🎰 Le Casino ${T}</h3><p class="emsmall">Fais tourner la roue : ✕ tu perds ta mise, ×2, ×3 ou ×5 tu gagnes gros.</p>
      <form id="embetform" class="embet"><label for="embet">Ta mise (de ${EM.K.BET_MIN} à ${Math.max(0, ps.c)} écus)</label>
      <input type="number" id="embet" min="${EM.K.BET_MIN}" max="${ps.c}" step="1" inputmode="numeric" autocomplete="off" value="${Math.min(EM.bet || 100, Math.max(EM.K.BET_MIN, ps.c))}" ${ps.c < EM.K.BET_MIN ? 'disabled' : ''}>
      <div class="emseg">${[50, 100, 200].filter(b => b <= ps.c).map(b => `<button type="button" data-em="betset" data-amt="${b}">${b}</button>`).join('')}${ps.c >= 20 ? `<button type="button" data-em="betset" data-amt="${Math.floor(ps.c / 2)}">La moitié</button><button type="button" data-em="betset" data-amt="${ps.c}">Tout</button>` : ''}</div>
      <p class="emerr" id="embeterr"></p><div class="embtns"><button class="go big" ${ps.c < EM.K.BET_MIN ? 'disabled' : ''}>🎰 Miser</button><button type="button" class="go alt" data-em="nobet">Passer</button></div></form>`;
  }
  if (v.ph === 'manage') {
    const n = (v.canB || []).filter(Boolean).length;
    const dk = hand.indexOf('double');
    return `${emSpecialResult(v)}<h3>${v.again ? 'Double ! Tu rejoues.' : 'Fin de ton tour ?'} ${T}</h3><div class="embtns"><button class="go big" data-em="end">${v.again ? '🎲 Rejouer' : 'Fin du tour ➜'}</button>${dk >= 0 && !v.again && !v.usedDouble && !ps.j ? `<button class="go alt" data-em="usenow" data-k="${dk}">🎲 Double lancer</button>` : ''}</div>
      ${n ? `<p class="emsmall">🏗️ Tu peux construire : touche une rue de ton quartier.</p>` : ''}`;
  }
  return '';
}

// ---------- Titres de propriété ----------
const EM_DESC = {
  start: () => `Chaque passage rapporte ${V && V.sal || EM.K.SALARY} écus.`,
  destin: () => 'Pioche un Destin : bonus, pénalité, voyage… ou un événement économique qui touche toute la ville.',
  jail: () => `Pour sortir : payer ${EM.K.BAIL} écus, montrer un laissez-passer, faire un double (3 essais) ou t’évader (1 chance sur 3 : tu vas où tu veux ; raté = ${EM.K.FINE} écus d’amende et 3 tours de plus). Si tu tombes juste dessus : simple visite.`,
  court: () => 'Le Tribunal de Boomix te condamne : direction les Oubliettes du H, sans passer par la Porte de la Cité.',
  pot: () => `Taxes, amendes, mises perdues et achats de la Boutique s’y accumulent. Qui s’arrête ici rafle tout : ${V ? emMoney(emPotOf(V)) : 0} écus !`,
  resto: () => 'Travailler (25 écus × un dé de pourboires) ou manger (40 écus : au prochain lancer, 3 dés et tu gardes les 2 meilleurs).',
  shop: () => `3 cartes en rayon à chaque passage, à garder en main (3 au maximum). Communes, rares et légendaires : ${Object.values(EM.CARDS).map(c => c.n).join(', ')}.`,
  casino: () => 'Mise la somme que tu veux et fais tourner la roue : ✕ tu perds, ×2, ×3 ou ×5 tu gagnes. Facultatif.',
  castle: () => 'Le roi Majin te reçoit : récompense (bourse, carte, héritage…), sanction (amende, exil, Oubliettes…), décision pour tout le royaume, ou défi à relever.',
  tax: c => ({ fixed: 'Payer 100 écus au Trésor collectif.', luxe: 'Payer 150 écus au Trésor collectif.', land: '20 écus par propriété + 30 par construction (entre 50 et 400), au Trésor collectif.', prestige: '10 % de ta fortune (entre 50 et 300), au Trésor collectif.' })[c.k],
};
function emDeed(v, i, small) {
  const c = EM.B[i], cell = v.cells[i];
  if (!cell) return '';
  const [o, l, n, r, struck] = cell;
  let body = '';
  if (c.t === 'street') {
    const base = c.r, X = EM.K.LEVEL_X, lv = ['Terrain nu', 'Avec 1 villa', 'Avec 2 villas', 'Avec 3 villas', 'Avec le palais'];
    body = `<table class="emrent">${lv.map((t, k) => `<tr class="${o >= 0 && l === k ? 'on' : ''}"><td>${t}</td><td>${base * X[k]}</td></tr>`).join('')}</table>
      ${small ? '' : `<p class="emdsmall">Quartier complet : loyer du terrain nu doublé, et tu peux construire sur la rue de ton choix.<br>Constructions (de plus en plus chères) : ${EM.K.BUILD_X.map((x, k) => `${k < 3 ? (k + 1) + 'e villa' : 'palais'} ${Math.round(EM.Q[c.q].b * x / 5) * 5}`).join(' · ').replace('1e villa', '1re villa')} écus.<br>Revente à la Cité : moitié prix.</p>`}`;
  } else body = `<table class="emrent">${EM.K.NET_RENT.slice(1).map((x, k) => `<tr><td>${k + 1} infrastructure${k ? 's' : ''}</td><td>${x}</td></tr>`).join('')}</table>${small ? '' : `<p class="emdsmall">Les deux relais : +20 %. Port + volière : +20 %. S’arrêter sur la sienne permet de voyager vers une autre (${EM.K.TRAVEL} écus).</p>`}`;
  return `<div class="emdeed ${small ? 'small' : ''}" ${small ? 'data-em="deed" data-pp="emd" role="button" tabindex="0"' : ''} data-i="${i}" style="--qc:${emQC(i)}">
    <div class="emdh"><small>Titre de propriété</small><b>${c.t === 'infra' ? EM.ICON[c.k] + ' ' : ''}${esc(n)}</b>${n !== c.n ? `<i>ex-« ${esc(c.n)} »</i>` : ''}<em>${c.t === 'street' ? EM.Q[c.q].n : EM.KIND[c.k]}</em></div>
    <div class="emdb">${body}<p class="emdowner">${o >= 0 ? `<span class="empi" style="--pc:${EM.COL[o]}">${v.ps[o].pi}</span> ${emPName(v, o)} · loyer <b>${r}</b>${struck ? ' · ✊ en grève' : ''}` : `À vendre · <b>${c.p} écus</b>`}${c.t === 'street' && l ? ` · ${l === 4 ? '♛ palais' : l + ' villa' + (l > 1 ? 's' : '')}` : ''}</p></div></div>`;
}
function emDeedModal(v, i) {
  const c = EM.B[i], cell = v.cells[i];
  if (!cell) return `<div class="emmbox"><button class="emx" data-em="close" aria-label="Fermer">✕</button><div class="emspecial"><div class="emic big">${EM.ICON[c.t]}</div><h3>${esc(c.n)}</h3><p>${EM_DESC[c.t](c)}</p></div></div>`;
  const o = cell[0], mineP = o === me && me >= 0, act = [];
  if (mineP && v.canB && v.canB[i]) act.push(`<button class="go" data-em="build" data-i="${i}">🏗️ ${v.ps[me].fr ? 'Construire (gratuit)' : `Construire ${cell[1] === 3 ? 'le palais' : 'la ' + (cell[1] + 1) + (cell[1] ? 'e' : 're') + ' villa'} · ${v.bcs[i]} écus`}</button>`);
  if (mineP && v.ps[me].j && c.t === 'street' && cell[1] < 4) act.push(`<p class="emsmall">⛓️ Pas de chantier depuis les Oubliettes.</p>`);
  if (mineP && v.canS && v.canS[i]) act.push(`<button class="go alt" data-em="sellask" data-i="${i}">${cell[1] ? `Vendre ${cell[1] === 4 ? 'le palais' : 'une villa'} (+${v.sv[i]})` : `Revendre à la Cité (+${v.sv[i]})`}</button>`);
  if (o >= 0 && o !== me && me >= 0 && v.canTrade && v.canT[i]) act.push(`<button class="go" data-em="tradefor" data-i="${i}">🤝 Proposer un échange</button>`);
  if (mineP && c.t === 'street' && !(v.naming && v.naming.i === i)) act.push(`<form class="emren" data-i="${i}"><input id="emren-in" maxlength="28" placeholder="Nouveau nom" aria-label="Nouveau nom de la rue" value="${EM.ren_i === i ? esc(EM.ren) : ''}"><button class="go ghost">Renommer · ${EM.K.RENAME}</button></form>`);
  if (mineP && c.t === 'street') {
    const qs = EM.B.map((b, j) => b.t === 'street' && b.q === c.q ? j : -1).filter(j => j >= 0);
    if (!qs.every(j => v.cells[j][0] === me)) act.push(`<p class="emsmall">Pour construire, il te faut les 3 rues du quartier. Pense aux échanges !</p>`);
    else if (!(v.turn === me && ['roll', 'manage'].includes(v.ph)) && cell[1] < 4) act.push(`<p class="emsmall">Tu pourras construire pendant ton tour.</p>`);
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
  return `<div class="emmbox wide"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>${tr.counter ? `↩️ Ta contre-offre à ${emPName(v, tr.to)}` : '🤝 Proposer un échange'}</h3>
    <div class="emseg" ${tr.counter ? 'hidden' : ''}>${others.map(i => `<button class="${tr.to === i ? 'on' : ''}" data-em="trto" data-i="${i}"><span class="empi" style="--pc:${EM.COL[i]}">${v.ps[i].pi}</span> ${emPName(v, i)}</button>`).join('')}</div>
    <div class="emtradecols"><div><h4>Tu donnes</h4><div class="emtags">${props(me).map(i => chip(i, tr.give, 'give')).join('') || '<i>Aucune propriété</i>'}</div>
      <label>Écus : <input type="number" min="0" max="${v.ps[me].c}" step="10" id="emtr-gc" value="${tr.gc || ''}" placeholder="0" inputmode="numeric"></label></div>
      <div><h4>Tu demandes à ${emPName(v, tr.to)}</h4><div class="emtags">${props(tr.to).map(i => chip(i, tr.get, 'get')).join('') || '<i>Aucune propriété</i>'}</div>
      <label>Écus : <input type="number" min="0" max="${v.ps[tr.to].c}" step="10" id="emtr-rc" value="${tr.rc || ''}" placeholder="0" inputmode="numeric"></label></div></div>
    <div class="embtns"><button class="go big" data-em="trsend" ${tr.give.size + tr.get.size ? '' : 'disabled'}>${tr.counter ? 'Envoyer la contre-offre' : 'Envoyer la proposition'}</button></div></div>`;
}
// Confirmation avant de vendre
function emSellModal(v, i, debt) {
  const c = EM.B[i], cell = v.cells[i]; if (!cell) return '';
  const what = cell[1] ? (cell[1] === 4 ? 'le palais' : 'une villa') + ' de « ' + esc(cell[2]) + ' »' : '« ' + esc(cell[2]) + ' »';
  return `<div class="emmbox"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>Vendre ${what} ?</h3>
    <p class="embig">Tu récupères <b>+${v.sv[i]} écus</b>.</p>${cell[1] ? '' : '<p class="emsmall">La propriété retourne à la Cité : tu ne toucheras plus son loyer.</p>'}
    <div class="embtns"><button class="go big" data-em="${debt ? 'dsellok' : 'sellok'}" data-i="${i}">Oui, vendre</button><button class="go alt" data-em="close">Annuler</button></div></div>`;
}
// Prêts : banque, joueurs, registre
function emLoansModal(v) {
  const others = v.pl.map((q, i) => i).filter(i => i !== me && !v.ps[i].out);
  const L = EM.ln = EM.ln || { to: others[0], amt: 200, rate: 10, rounds: 5, hidden: false, bank: 200 };
  if (L.to == null || !v.ps[L.to] || v.ps[L.to].out) L.to = others[0];
  const myTurn = v.turn === me && ['roll', 'manage'].includes(v.ph), inDebt = v.ph === 'debt' && v.debt && v.debt.p === me;
  const bad = L.hidden || L.rate > 20, due = Math.round(L.amt * (1 + L.rate / 100));
  const mine = v.loans.filter(x => x.to === me), lent = v.loans.filter(x => x.from === me);
  const who = i => i === -1 ? 'la Banque' : emPName(v, i);
  const opt = (arr, cur, key, fmt) => arr.map(x => `<button class="${cur === x ? 'on' : ''}" data-em="lnset" data-k="${key}" data-x="${x}">${fmt(x)}</button>`).join('');
  return `<div class="emmbox wide"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>🏦 Prêts</h3>
    <div class="emloansec"><h4>Banque de la Cité</h4><p class="emsmall">Taux 15 %, à rendre dans 6 tours. Tu peux encore emprunter <b>${v.bankRoom}</b> écus.</p>
      <div class="emseg">${[100, 200, 300, 500, 800].map(x => `<button class="${EM.ln.bank === x ? 'on' : ''}" data-em="lnbank" data-amt="${x}" ${x > v.bankRoom ? 'disabled' : ''}>${x}</button>`).join('')}</div>
      <div class="embtns"><button class="go" data-em="bankgo" ${(myTurn || inDebt) && EM.ln.bank <= v.bankRoom ? '' : 'disabled'}>Emprunter ${EM.ln.bank} (rendre ${Math.round(EM.ln.bank * 1.15)})</button></div>
      ${myTurn || inDebt ? '' : '<p class="emsmall">Tu peux emprunter pendant ton tour.</p>'}</div>
    ${others.length ? `<div class="emloansec"><h4>Entre joueurs</h4>
      <div class="emseg emlnmode"><button class="${L.offer ? '' : 'on'}" data-em="lnmode" data-x="0">🙏 Demander un prêt</button><button class="${L.offer ? 'on' : ''}" data-em="lnmode" data-x="1">🤲 Proposer un prêt</button></div>
      <div class="emseg">${others.map(i => `<button class="${L.to === i ? 'on' : ''}" data-em="lnset" data-k="to" data-x="${i}"><span class="empi" style="--pc:${EM.COL[i]}">${v.ps[i].pi}</span> ${emPName(v, i)}</button>`).join('')}</div>
      <div class="emlnrow"><span>Montant</span><div class="emseg">${opt([100, 200, 300, 500, 800], L.amt, 'amt', x => x)}</div></div>${L.offer && v.ps[me].c < L.amt ? `<p class="emsmall emwarn">Tu n’as que ${emMoney(v.ps[me].c)} écus.</p>` : ''}
      <div class="emlnrow"><span>Intérêts</span><div class="emseg">${opt([0, 10, 20, 40], L.rate, 'rate', x => x + ' %' + (x > 20 ? ' ⚠️' : ''))}</div></div>
      <div class="emlnrow"><span>Durée</span><div class="emseg">${opt([3, 5, 8], L.rounds, 'rounds', x => x + ' tours')}</div></div>
      <label class="emlnchk"><input type="checkbox" id="emlnhid" ${L.hidden ? 'checked' : ''}> Prêt discret (hors registre, personne d’autre ne le voit)</label>
      <p class="emsmall">${L.offer ? `${emPName(v, L.to)} te rendra` : 'À rendre :'} <b>${due}</b> écus. ${bad && L.offer ? '<b class="emwarn">⚠️ Prêt interdit (taux au-dessus de 20 % ou prêt discret) : si le roi Majin le découvre, c’est toi, le prêteur, qui pars aux Oubliettes.</b>' : bad ? '<b class="emwarn">⚠️ Prêt interdit (taux au-dessus de 20 % ou prêt discret) : si le roi Majin le découvre, le prêteur part aux Oubliettes et toi tu paies 50 écus d’amende.</b>' : 'Prêt honnête, inscrit au registre.'}</p>
      <div class="embtns"><button class="go" data-em="lnask" ${myTurn && !v.loanReq && !(L.offer && v.ps[me].c < L.amt) ? '' : 'disabled'}>${L.offer ? 'Proposer le prêt' : 'Demander le prêt'}</button></div>${myTurn ? '' : `<p class="emsmall">Tu pourras le faire pendant ton tour.</p>`}</div>` : ''}
    <div class="emloansec"><h4>Mes dettes</h4>${mine.map(x => `<div class="emlnline ${x.bad ? 'bad' : ''}"><span>${who(x.from)} · ${x.amt} → <b>${x.due}</b> · avant le tour ${x.until}${x.hidden ? ' · discret' : ''}</span><button class="go alt" data-em="repay" data-i="${x.id}" ${v.ps[me].c >= x.due ? '' : 'disabled'}>Rembourser</button></div>`).join('') || '<p class="emsmall">Aucune dette.</p>'}
      ${lent.length ? `<h4>Ce qu’on me doit</h4>${lent.map(x => `<div class="emlnline ${x.bad ? 'bad' : ''}"><span>${who(x.to)} te rendra <b>${x.due}</b> avant le tour ${x.until}${x.hidden ? ' · discret' : ''}</span></div>`).join('')}` : ''}</div>
    <div class="emloansec"><h4>📒 Registre des transactions</h4><ul class="emledger">${v.ledger.slice().reverse().map(e => `<li>${esc(e.t)}</li>`).join('') || '<li>Rien pour le moment.</li>'}</ul></div></div>`;
}
function emQuitModal() {
  return `<div class="emmbox"><h3>🏳️ Abandonner la partie ?</h3><p>Tes propriétés reviennent à la Cité et tu ne joues plus. Tu pourras regarder la fin de la partie ou revenir au menu.</p>
    <div class="embtns"><button class="go alt" data-em="quitok">Oui, j’abandonne</button><button class="go" data-em="close">Non, je continue</button></div></div>`;
}
// Mes cartes : les jouer (avec une cible si besoin)
function emCardUsable(v, k) {
  const p = v.ps[me], roll = v.ph === 'roll' && !p.hd;
  if (['shield', 'counter', 'exempt'].includes(k)) return 'Agit toute seule, au bon moment.';
  if (!v.canUse) return 'Pendant ton tour seulement.';
  if (k === 'pass') return p.j && roll ? '' : 'Sert à sortir des Oubliettes, au début de ton tour.';
  if (k === 'loaded' || k === 'teleport') return roll && !p.j && !p.ld ? '' : 'Se joue à la place ou juste avant ton lancer de dés.';
  if (k === 'double') return v.ph === 'manage' && !v.again && !v.usedDouble && !p.j ? '' : 'Se joue après ton déplacement.';
  return '';
}
function emCardsModal(v) {
  const p = v.ps[me], hand = p.hand || [], u = EM.use;
  let body;
  if (u && hand[u.k] === u.c) {
    const c = EM.CARDS[u.c];
    let targets = '';
    if (c.target === 'player') targets = v.pl.map((q, i) => i).filter(i => i !== me && !v.ps[i].out).map(i => `<button class="go" data-em="usego" data-t="${i}"><span class="empi" style="--pc:${EM.COL[i]}">${v.ps[i].pi}</span> ${emPName(v, i)} · ${emMoney(v.ps[i].c)}</button>`).join('');
    else if (u.c === 'teleport') targets = '<p>Ferme cette fenêtre et touche la case du plateau où tu veux aller.</p>';
    else if (c.target === 'cell') targets = v.cells.map((x, i) => x && x[0] >= 0 && x[0] !== me && !x[4] ? i : -1).filter(i => i >= 0).sort((a, b) => v.cells[b][3] - v.cells[a][3]).map(i => `<button class="emtag" data-em="usego" data-t="${i}" style="--qc:${emQC(i)}">${esc(emShort(v.cells[i][2], 22))} · ${v.cells[i][3]}</button>`).join('') || '<p>Aucune propriété adverse.</p>';
    else if (c.target === 'number') targets = `<div class="emnums">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `<button class="go" data-em="usego" data-t="${n}">${n}</button>`).join('')}</div>`;
    body = `${emCardTile(u.c)}<h4>${c.target === 'player' ? 'Sur qui ?' : c.target === 'cell' ? 'Quelle propriété ?' : 'Quel total veux-tu faire ?'}</h4><div class="emtargets">${targets}</div><div class="embtns"><button class="go alt" data-em="useback">Retour</button></div>`;
  } else {
    EM.use = null;
    body = `<div class="emshop">${hand.map((k, idx) => { const why = emCardUsable(v, k); return emCardTile(k, why ? `<small class="emwhy">${why}</small>` : `<button class="go" data-em="usecard" data-k="${idx}">Jouer</button>`); }).join('')}
</div>
      ${hand.length ? '' : '<p>Tu n’as aucune carte. Passe à la Boutique du M pour en acheter !</p>'}`;
  }
  return `<div class="emmbox wide"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>🃏 Mes cartes</h3>${body}</div>`;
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
    m.addEventListener('change', e => { if (e.target.id === 'emlnhid' && EM.ln) { EM.ln.hidden = e.target.checked; emRenderModal(V); } });
  }
  return m;
}
function emRenderModal(v) {
  const m = emModalEl(); if (!m || !v) return;
  if (v.game !== 'emporio') { m.hidden = true; return; }
  const k = EM.modal;
  if (k && k.t === 'trade' && !v.canTrade && !(EM.tr && EM.tr.counter && v.ph === 'trade' && v.trade && v.trade.to === me)) EM.modal = null;
  if (k && (k.t === 'cards' || k.t === 'trade' || k.t === 'quit') && (me < 0 || !v.ps[me] || v.ps[me].out || v.ph === 'over')) EM.modal = null;
  if (!EM.modal) { m.hidden = true; m.innerHTML = ''; EM.modalSig = ''; return; }
  const ae = document.activeElement, keep = ae && m.contains(ae) && ae.id ? { id: ae.id, val: ae.value } : null;
  const sig = JSON.stringify([EM.modal, emPotOf(v), v.cells, v.canB, v.canS, v.canTrade, v.canUse, v.ph, me >= 0 && v.ps[me], EM.deedsMine, EM.use, EM.tr && [EM.tr.to, [...EM.tr.give], [...EM.tr.get]], EM.modal.t === 'loans' && [v.loans, v.ledger, v.bankRoom, v.loanReq, EM.ln]]);
  if (sig === EM.modalSig && !m.hidden) return;
  EM.modalSig = sig;
  const t = EM.modal.t;
  // Garder la position de défilement quand la fenêtre se redessine (sinon elle remonte en haut pendant le tour des autres)
  const ob = m.querySelector('.emmbox'), scr = !m.hidden && EM.modalT === t ? [m.scrollTop, ob ? ob.scrollTop : 0] : null; EM.modalT = t;
  m.innerHTML = t === 'giveup' ? `<div class="emmbox"><button class="emx" data-em="close" aria-label="Fermer">✕</button><h3>Déclarer faillite ?</h3><p>Tu seras éliminé de la partie et tes biens iront à ton créancier.</p><div class="embtns"><button class="go big danger" data-em="giveupok">Oui, faillite</button><button class="go alt" data-em="close">Non</button></div></div>` : t === 'sell' ? emSellModal(v, EM.modal.i, EM.modal.debt) : t === 'loans' ? emLoansModal(v) : t === 'deed' ? emDeedModal(v, EM.modal.i) : t === 'deeds' ? emDeedsModal(v) : t === 'trade' ? emTradeModal(v) : t === 'quit' ? emQuitModal() : t === 'cards' ? emCardsModal(v) : '';
  // Même fenêtre redessinée (choix d'un taux, d'un joueur…) : pas de nouvelle animation d'ouverture, sinon elle « clignote »
  if (scr) { const nb = m.querySelector('.emmbox'); if (nb) nb.classList.add('still'); }
  m.hidden = false;
  if (scr) { m.scrollTop = scr[0]; const nb = m.querySelector('.emmbox'); if (nb) nb.scrollTop = scr[1]; }
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.value = keep.val; el.focus(); } }
}

// ---------- Mise à jour sans tout redessiner ----------
function emFloat(i, a) {
  const chip = document.querySelector(`.emchip[data-chip="${i}"]`); if (!chip) return;
  const f = document.createElement('span'); f.className = 'emfloat ' + (a > 0 ? 'plus' : 'minus'); f.textContent = (a > 0 ? '+' : '−') + emMoney(Math.abs(a));
  chip.appendChild(f); setTimeout(() => f.remove(), 1700);
}
// ---------- Effets visuels ----------
function emCenterOf(el) {
  // Vue 3D : la case (ou le château, qui sert de banque) est dans la scène
  if (K3.on) { const q = el.classList.contains('emc') ? K3.at(+el.dataset.ci) : el.classList.contains('emlogo') ? K3.bank() : null; if (q) return q; }
  const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
function emFxLayer() { let l = document.getElementById('emfx'); if (!l) { l = document.createElement('div'); l.id = 'emfx'; document.body.appendChild(l); } return l; }
// Des pièces qui volent d'un endroit à un autre (paiements, loyers, prêts)
function emCoinFly(fromEl, toEl, n) {
  if (reduce || !fromEl || !toEl) return;
  const [x0, y0] = emCenterOf(fromEl), [x1, y1] = emCenterOf(toEl), L = emFxLayer();
  for (let k = 0; k < Math.min(8, n); k++) {
    const c = document.createElement('i'); c.className = 'emcoin'; c.textContent = '🪙';
    c.style.cssText = `left:${x0}px;top:${y0}px;--dx:${x1 - x0}px;--dy:${y1 - y0}px;--arc:${-40 - Math.random() * 50}px;animation-delay:${k * 70}ms`;
    L.appendChild(c); setTimeout(() => c.remove(), 1300 + k * 70);
  }
}
function emChipEl(p) { return document.querySelector(`.emchip[data-chip="${p}"]`); }
function emCellEl(i) { return document.querySelector(`.emc[data-ci="${i}"]`); }
function emFx(el, cls, ms) { if (!el || reduce) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 1400); }
function emBurst(el, emo, n) {
  if (reduce || !el) return;
  const [x, y] = emCenterOf(el), L = emFxLayer();
  for (let k = 0; k < (n || 8); k++) {
    const s = document.createElement('i'); s.className = 'emspark'; s.textContent = emo;
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40;
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 20}px`;
    L.appendChild(s); setTimeout(() => s.remove(), 1200);
  }
}
function emBig(txt, cls) {
  if (reduce) return;
  const L = emFxLayer(), b = document.createElement('div'); b.className = 'embigfx ' + (cls || ''); b.innerHTML = txt;
  L.appendChild(b); setTimeout(() => b.remove(), 2200);
}
function emShowCard(v, cd) {
  const box = $('#emcard'); if (!box) return;
  const castle = cd.s === 'castle'; K3.card(cd);
  box.className = 'emcardov k-' + cd.k + (castle ? ' castle' : '');
  box.innerHTML = `<div class="emcardin"><div class="emcardback">${castle ? '🏰' : '🔮'}</div><div class="emcardfront"><b>${castle ? 'LE ROI MAJIN' : cd.k === 'event' ? 'DESTIN · ÉCONOMIE' : 'DESTIN'}</b><p>${esc(cd.t)}</p><small>pour ${emPName(v, cd.p)}</small></div></div>`;
  box.hidden = false; castle ? emSfx2('royal') : emSfx('card');
  clearTimeout(EM.cardT); EM.cardT = setTimeout(() => { box.hidden = true; }, 4800);
}
function emUpdate(v) {
  const root = $('#emroot'); if (!root) return;
  const evs = v.ev || [], first = EM.cash === null;
  if (first) EM.evId = evs.length ? evs[evs.length - 1].id : 0;
  const fresh = evs.filter(e => e.id > EM.evId);
  // Dés 3D
  let delay = 0;
  const dice = [...$('#emdice').children];
  if (v.rollId !== EM.rollId) {
    const was = EM.rollId; EM.rollId = v.rollId;
    const anim = was && !reduce && !first;
    if (anim) { delay = 1000; emSfx('dice'); K3.roll(v); $('#emdice').classList.remove('toss'); void $('#emdice').offsetWidth; $('#emdice').classList.add('toss'); }
    dice.forEach((d, k) => { emSetDie(d, v.dice[k] || 1, k, anim); d.classList.toggle('dbl', !!v.dice[0] && v.dice[0] === v.dice[1]); });
  } else if (first) dice.forEach((d, k) => emSetDie(d, v.dice[k] || (k ? 3 : 5), k, false));
  // Pions
  let wait = delay;
  if (v.moved && v.moved.id !== EM.moveId) {
    const m = v.moved; EM.moveId = m.id;
    if (first) emPlacePawns(v);
    else { emPlacePawns(v, m.p); wait = emAnimate(v, m, delay); }
  } else emPlacePawns(v);
  // Trésor : le montant ne change à l'écran que lorsque le pion arrive (sinon il affichait déjà 0 pendant tout le trajet)
  const dpot = fresh.filter(e => e.k === 'pot').reduce((a, e) => a + e.a, 0);
  if (first) EM.potHold = null;
  else if (dpot && wait > 0) {
    if (EM.potHold == null) EM.potHold = Math.max(0, v.pot - dpot);
    clearTimeout(EM.potT);
    EM.potT = setTimeout(() => { EM.potHold = null; if (V && V.game === 'emporio') emPotShow(V); }, wait + 400);
  }
  // Cases (propriétaire, constructions, noms)
  $('#emboard').querySelectorAll('.emc').forEach(el => {
    const i = +el.dataset.ci, cell = v.cells[i], sig = JSON.stringify(cell) + (cell ? (v.ps[cell[0]] || {}).pi : EM.B[i].t === 'pot' ? emPotOf(v) : '');
    if (EM.cellSig[i] !== sig) { EM.cellSig[i] = sig; el.innerHTML = emCellInner(v, i); }
    const own = cell && cell[0] >= 0;
    el.classList.toggle('owned', !!own); el.style.setProperty('--oc', own ? EM.COL[cell[0]] : 'transparent');
    el.classList.toggle('offer', (v.ph === 'buy' && v.offer === i) || (v.ph === 'auction' && !!v.auc && v.auc.i === i));
    el.classList.toggle('canb', !!(v.canB && v.canB[i]));
    el.classList.toggle('struck', !!(cell && cell[4]));
    el.classList.toggle('manif', v.manif === i);
    el.classList.toggle('pickable', !!emPicking(v) && i !== EM.K.JAIL && i !== 33);
  });
  // Effets des événements (après le déplacement du pion)
  if (fresh.length && !first) setTimeout(() => {
    for (const e of fresh) {
      K3.event(e);
      if (e.k === 'cash') {
        emFloat(e.p, e.a);
        const amt = Math.abs(e.a), n = amt >= 300 ? 7 : amt >= 100 ? 4 : 2;
        if (e.a < 0 && typeof e.to === 'number') emCoinFly(emChipEl(e.p), emChipEl(e.to), n);
        else if (e.a < 0 && e.to === 'pot') emCoinFly(emChipEl(e.p), $('.empotbox'), n);
        else if (e.a < 0) emCoinFly(emChipEl(e.p), $('.emlogo'), n);
        else if (e.w === 'start') emCoinFly(emCellEl(0), emChipEl(e.p), n);
        else if (e.w === 'pot') emCoinFly($('.empotbox'), emChipEl(e.p), n);
        else if (e.w === 'casino' || e.w === 'loan' || e.w === 'sell') emCoinFly($('.emlogo'), emChipEl(e.p), n);
      }
      if (e.k === 'own' && e.o >= 0) { emFx(emCellEl(e.i), 'stamp', 1200); emBurst(emCellEl(e.i), '✨', 6); }
      if (e.k === 'own' && e.o < 0) emFx(emCellEl(e.i), 'unstamp', 900);
      if (e.k === 'build') { emFx(emCellEl(e.i), 'buildfx', 1500); emBurst(emCellEl(e.i), e.l === 4 ? '👑' : '🧱', e.l === 4 ? 12 : 7); if (e.l === 4) emBig('♛ Un palais s’élève !', 'gold'); }
      if (e.k === 'unbuild') emFx(emCellEl(e.i), 'unbuild', 900);
      if (e.k === 'jail') { emFx(emCellEl(EM.K.JAIL), 'barsdown', 1800); emFx(emChipEl(e.p), 'shake', 700); emBig('⛓️ Aux Oubliettes !', 'bad'); }
      if (e.k === 'free') { emFx(emCellEl(EM.K.JAIL), 'barsup', 1500); emBurst(emChipEl(e.p), '🕊️', 5); }
      if (e.k === 'caught') { emBig('👑 Le roi Majin a tout vu !', 'royal'); const r = $('#emroot'); emFx(r, 'quake', 800); }
      if (e.k === 'loan') emBurst(emChipEl(e.p), '🏦', 4);
      if (e.k === 'event') { const r = $('#emroot'); emFx(r, 'evglow', 1600); }
      const cellEl = e.i != null ? document.querySelector(`.emc[data-ci="${e.i}"]`) : null;
      if (cellEl && (e.k === 'own' || e.k === 'build' || e.k === 'name')) { cellEl.classList.remove('pop'); void cellEl.offsetWidth; cellEl.classList.add('pop'); }
      if (e.k === 'pot') { const p = $('.empotbox'); if (p) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } }
    }
    const kinds = new Set(fresh.map(e => e.k));
    if (kinds.has('event')) emSfx2('event');
    else if (kinds.has('build')) emSfx('build');
    else if (fresh.some(e => e.k === 'own' && e.o >= 0)) emSfx('buy');
    else if (kinds.has('usecard')) emSfx('card');
    else if (fresh.some(e => e.k === 'cash' && e.a > 0 && (e.p === me || e.w) && e.w !== 'casino')) emSfx(fresh.some(e => e.w === 'work') ? 'coin' : 'coin');
    else if (fresh.some(e => e.k === 'cash' && e.a < 0)) emSfx('pay');
    if (kinds.has('bid')) emSfx('gavel');
  }, wait);
  if (fresh.length) EM.evId = fresh[fresh.length - 1].id;
  // Joueurs, Trésor, événement économique
  const chipSig = JSON.stringify([v.ps.map(p => [p.c, p.out, p.j, p.nh, p.hd, p.nb, p.aw, p.ml, p.ld, p.fr, p.pi]), v.turn, v.ph === 'over', v.pl.map(p => p.n)]);
  if (chipSig !== EM.sideSig) { EM.sideSig = chipSig; $('#emchips').innerHTML = emChips(v); }
  EM.cash = v.ps.map(p => p.c);
  $('#empot').textContent = emMoney(emPotOf(v));
  const evSig = JSON.stringify(v.event);
  if (evSig !== EM.evSig) {
    EM.evSig = evSig;
    const box = $('#emevent'), e = v.event && EM.EVENTS[v.event.k];
    box.hidden = !e;
    if (e) { box.className = 'emevent ' + (e.good ? 'good' : 'bad'); box.innerHTML = `<span class="emei">${EM.EICON[v.event.k]}</span><span><b>${esc(e.n)}</b><small>${esc(e.d)} · encore ${v.event.left} tour${v.event.left > 1 ? 's' : ''}</small></span>`; }
  }
  // Panneau d'actions : on attend que le pion soit arrivé avant d'afficher la suite
  if (wait > 0 && !first) EM.holdUntil = Date.now() + wait;
  emPanelRender(v);
  $('#emfeed').innerHTML = (v.log || []).slice(-3).reverse().map(l => `<li>${esc(l)}</li>`).join('');
  // Carte Destin / Château
  if (v.card && v.card.id !== EM.cardId) {
    const cd = v.card; EM.cardId = cd.id;
    if (!first) setTimeout(() => emShowCard(v, cd), wait);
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
  // Main de cartes (colonne de droite sur ordinateur) et boutons
  const myP = me >= 0 ? v.ps[me] : null;
  const hand = myP && myP.hand || [];
  const hn = $('#emhandn'); if (hn) hn.textContent = hand.length || '';
  const ln = $('#emloann'); if (ln) ln.textContent = me >= 0 && v.loans ? v.loans.filter(x => x.to === me).length || '' : '';
  const hb = $('#emhandbox');
  if (hb) hb.innerHTML = EM.port || !myP || myP.out ? '' : (hand.length ? `<h4>Mes cartes</h4>${hand.map(k => `<button class="emmini r-${EM.CARDS[k].r}" data-em="cards" title="${esc(EM.CARDS[k].d)}">${EM.CICON[k]} ${esc(EM.CARDS[k].n)}</button>`).join('')}` : '');
  const tb = $('#emtradebtn'); if (tb) tb.disabled = !v.canTrade;
  const cb = $('#emcardsbtn'); if (cb) cb.disabled = !myP || !!myP.out;
  const mb = $('#emmusic'); if (mb) mb.classList.toggle('off', settings.emMusic === false);
  const qb = root.querySelector('[data-em="quit"]'); if (qb) qb.hidden = !myP || v.ph === 'over' || !!myP.out || v.ph === 'pick' || v.ph === 'order';
  // Bandeau quand on a abandonné ou qu'on est ruiné
  const ob = $('#emout');
  const outNow = !!(myP && myP.out && v.ph !== 'over');
  if (ob.hidden === outNow) { ob.hidden = !outNow; ob.innerHTML = outNow ? `<span>Tu es éliminé : tu peux regarder la fin de la partie.</span><button class="go" data-em="menu">Retour au menu</button>` : ''; }
  if (v.ph === 'over' && !EM.lastOver && !first) { emSfx('win'); emConfetti(); if (!reduce) [0, 700, 1500].forEach(t => setTimeout(K3.win, t)); }
  EM.lastOver = v.ph === 'over';
  if (v.ph === 'name' && v.naming && v.naming.p === me && EM.namingFor !== v.naming.i) { EM.namingFor = v.naming.i; EM.draft = ''; setTimeout(() => { const i = $('#emname'); if (i) i.focus({ preventScroll: true }); }, 60); }
  if (v.ph !== 'name') EM.namingFor = -1;
  emRenderModal(v);
}
// Panneau d'actions (redessiné seulement s'il change, pour ne pas perdre la saisie)
function emPanelRender(v) {
  const root = $('#emroot'); if (!root || !v || v.game !== 'emporio') return;
  const hold = (EM.holdUntil || 0) - Date.now();
  if (hold > 0 && !['pick', 'order', 'over', 'trade'].includes(v.ph)) { clearTimeout(EM.holdT); EM.holdT = setTimeout(() => emPanelRender(V), hold + 30); return; }
  const myP = me >= 0 ? v.ps[me] : null;
  const sig = JSON.stringify([v.ph, v.turn, me, v.offer, v.price, v.naming, v.travel, v.auc, v.trade && v.trade.id, v.again, v.special, v.ps[v.turn] && [v.ps[v.turn].j, v.ps[v.turn].c, v.ps[v.turn].ld, v.ps[v.turn].ml], myP && [myP.c, myP.hand, myP.out], (v.canB || []).join(''), v.ph === 'pick' && v.ps.map(p => p.pi)]);
  if (sig !== EM.panelSig) {
    EM.panelSig = sig;
    const pan = $('#empanel');
    const ae = document.activeElement, keep = ae && pan.contains(ae) && ae.id ? { id: ae.id, val: ae.value } : null;
    const phaseChange = pan.dataset.ph !== v.ph + v.turn;
    pan.dataset.ph = v.ph + v.turn;
    pan.className = 'empanel ph-' + v.ph + (v.turn === me ? ' mine' : '');
    pan.innerHTML = emPanel(v);
    if (phaseChange) { pan.classList.remove('in'); void pan.offsetWidth; pan.classList.add('in'); }
    if (keep) { const el = document.getElementById(keep.id); if (el) { el.value = keep.val; el.focus(); } }
    root.classList.toggle('setup', v.ph === 'pick' || v.ph === 'order');
    document.querySelectorAll('.emc.glowc').forEach(c => c.classList.remove('glowc'));
    if (v.ph === 'casino' && v.ps[v.turn]) { const ce = emCellEl(v.ps[v.turn].pos); if (ce) ce.classList.add('glowc'); }
    if (phaseChange && v.turn === me && ['shop', 'resto', 'casino'].includes(v.ph)) emSfx2(v.ph === 'shop' ? 'shop' : v.ph === 'resto' ? 'resto' : 'shop');
  }
}
function emToast(m) { const box = $('#emflash'); if (!box) return; box.className = 'emflash k-name'; box.textContent = m; box.hidden = false; clearTimeout(EM.flashT); EM.flashT = setTimeout(() => { box.hidden = true; }, 2900); }
// Choisir une case sur le plateau (évasion, téléportation)
function emPicking(v) {
  if (!v || v.turn !== me || me < 0) return null;
  if (v.ph === 'escape') return { a: 'goto' };
  if (EM.pickCell && v.ph === 'roll' && v.ps[me].hand && v.ps[me].hand[EM.pickCell.k] === 'teleport') return { a: 'use', k: EM.pickCell.k };
  EM.pickCell = null; return null;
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
  rules: `<p><b>Deviens le roi de la ville !</b> Chacun choisit son pion et commence avec 1 500 écus. Un tirage aux dés désigne qui commence. À la fin du temps (ou quand tous les autres sont ruinés), la plus grande <b>fortune</b> gagne : écus + valeur des propriétés + constructions.</p>
    <ul><li>4 coins : la <b>Porte de la Cité</b> (+200 à chaque passage), les <b>Oubliettes du H</b> (la prison), le <b>Trésor collectif</b> (qui s’y arrête rafle la cagnotte) et le <b>Tribunal de Boomix</b> (direction les Oubliettes).</li>
    <li>Chaque côté : 2 quartiers de 3 rues, avec un <b>Destin</b>, une <b>infrastructure</b>, une <b>case spéciale</b> et une <b>taxe</b> glissés entre les rues.</li>
    <li><b>Acheter</b> une case libre, ou la laisser partir aux <b>enchères</b>. Chaque rue achetée reçoit le nom que tu veux (renommage plus tard : 50 écus). Une propriété achetée porte une bande de la couleur de son propriétaire sur le bord extérieur. Aux enchères, « Je passe » te retire ; quand tous les autres ont passé, c’est adjugé.</li>
    <li><b>Construire</b> : il faut les 3 rues du quartier. Ensuite, construis où tu veux : jusqu’à 3 villas puis un palais par rue.</li>
    <li><b>Oubliettes</b> : double aux dés, caution de 50, laissez-passer… ou <b>évasion</b> (1 chance sur 3 : tu files où tu veux ; si on t’attrape, 100 écus d’amende et 3 tours de plus).</li>
    <li><b>Le Bar-Ratin</b> : travailler ou manger. <b>La Boutique du M</b> : 12 cartes communes, rares ou légendaires. <b>Le Casino</b> : la roue de la fortune. <b>Le Château de Majin</b> : récompense, sanction, décision pour tout le royaume ou défi.</li>
    <li><b>10 événements</b> (Destins ou hasard) : Boom immobilier, Âge d’or, Subvention royale, Baisse des impôts, Crise, Inflation, Pénurie de matériaux, Hausse des impôts, Manifestation (une case bloquée : payer 50 ou bagarre), Festival royal.</li>
    <li><b>Infrastructures</b> (2 relais de diligences, port, volière des griffons) : loyer 25 / 40 / 65 / 100 selon le nombre possédé. Voyager entre les siennes coûte 40 écus.</li>
    <li><b>Échanger</b> pendant ton tour. <b>Chat privé</b> : choisis un joueur dans le chat. Si tu quittes, un robot joue pour toi jusqu’à ton retour. Bouton <b>Abandonner</b> pour arrêter pour de bon.</li></ul>`,
  title: v => {
    if (v.ph === 'over') return ['Fin de la partie', `${v.pl[v.winner].n} devient le roi de la ville !`];
    if (v.ph === 'pick' || v.ph === 'order') return ['Kingdom', 'Préparation de la partie'];
    return ['Kingdom · ' + emLimit(v), me >= 0 && v.ps[me] && v.ps[me].out ? 'Tu regardes la fin de la partie' : v.turn === me ? 'À toi de jouer' : `Au tour de ${v.pl[v.turn].n}`];
  },
  keepMain: v => !!$('#emroot') && emIsPort() === EM.port && emIsTab() === EM.tab && emGameSig(v) === EM.gameSig && !(v.ph === 'pick' && EM.lastPh && EM.lastPh !== 'pick'),
  main: v => emBuild(v),
  after: v => { emUpdate(v); EM.lastPh = v.ph; },
  tick: (v, l) => { const t = $('#emtime'); if (t) { t.textContent = l == null ? '' : Math.ceil(l / 1000) + ' s'; t.classList.toggle('hot', l != null && l < 8000); } },
  click: t => {
    if (t.dataset.pp === 'em' && t.dataset.ci != null) {
      const ci = +t.dataset.ci, pk = emPicking(V);
      if (pk && ci !== EM.K.JAIL && ci !== 33) { EM.pickCell = null; return send(pk.a === 'goto' ? { a: 'goto', i: ci } : { a: 'use', k: pk.k, t: ci }); }
      EM.modal = { t: 'deed', i: ci }; return emRenderModal(V);
    }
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
      case 'chat': {
        const pv = $('#partyview'), on = pv.classList.toggle('emchat');
        const mr = pv.querySelector('.mright'); if (mr && !mr.querySelector('.emchatx')) mr.insertAdjacentHTML('afterbegin', '<button class="emchatx" data-em="chat" aria-label="Fermer le chat">✕ Fermer</button>');
        if (on) emPrivUpdate();
        if (on && !EM.port) setTimeout(() => $('#pchatin').focus(), 50); return;
      }
      case 'trade': case 'tradefor': EM.tr = { to: a === 'tradefor' ? V.cells[i][0] : EM.tr && EM.tr.to, give: new Set(), get: new Set(a === 'tradefor' ? [i] : []), gc: 0, rc: 0 }; EM.modal = { t: 'trade' }; return emRenderModal(V);
      case 'trto': EM.tr.to = i; EM.tr.get = new Set(); EM.tr.rc = 0; return emRenderModal(V);
      case 'trsel': { const s = EM.tr[t.dataset.side]; s.has(i) ? s.delete(i) : s.add(i); return emRenderModal(V); }
      case 'counter': { const tt = V.trade; if (!tt) return; EM.tr = { to: tt.from, give: new Set(tt.get), get: new Set(tt.give), gc: tt.rc || 0, rc: tt.gc || 0, counter: true }; EM.modal = { t: 'trade' }; return emRenderModal(V); }
      case 'trsend': { const tr = EM.tr; EM.modal = null; emRenderModal(V); return send({ a: tr.counter ? 'counter' : 'trade', to: tr.to, give: [...tr.give], get: [...tr.get], gc: tr.gc || 0, rc: tr.rc || 0 }); }
      case 'cards': EM.use = null; EM.modal = { t: 'cards' }; return emRenderModal(V);
      case 'usecard': { const k = +t.dataset.k, c = V.ps[me].hand[k], cd = EM.CARDS[c]; if (c === 'teleport') { EM.pickCell = { k }; EM.modal = null; emRenderModal(V); emUpdate(V); return emToast('Touche la case où tu veux te téléporter.'); } if (cd && cd.target) { EM.use = { k, c }; return emRenderModal(V); } EM.modal = null; emRenderModal(V); return send({ a: 'use', k }); }
      case 'zoom': EM.zoom = !EM.zoom; $('#emroot').classList.toggle('zoom', EM.zoom); K3.zoom(); return setTimeout(() => emPlacePawns(V), 50);
      case 'usego': { const u = EM.use; EM.use = null; EM.modal = null; emRenderModal(V); return u && send({ a: 'use', k: u.k, t: +t.dataset.t }); }
      case 'useback': EM.use = null; return emRenderModal(V);
      case 'usenow': t.disabled = true; return send({ a: 'use', k: +t.dataset.k });
      case 'resto': t.disabled = true; return send({ a: 'resto', c: t.dataset.c });
      case 'buycard': t.disabled = true; return send({ a: 'card', c: t.dataset.c });
      case 'betset': EM.bet = +t.dataset.amt; $('#embet').value = EM.bet; $('#embeterr').textContent = ''; return;
      case 'menu': EM.modal = null; emRenderModal(V); leaveRoom(); leavePartyView(); document.body.classList.remove('moon'); V = null; return openHome();
      case 'pion': return send({ a: 'pion', k: +t.dataset.k });
      case 'bid': return send({ a: 'bid', v: +t.dataset.amt });
      case 'apass': return send({ a: 'apass' });
      case 'keep': EM.draft = ''; return send({ a: 'keep' });
      case 'build': case 'travel': return send({ a, i });
      case 'sellask': EM.modal = { t: 'sell', i }; return emRenderModal(V);
      case 'dsellask': EM.modal = { t: 'sell', i, debt: 1 }; return emRenderModal(V);
      case 'sellok': EM.modal = null; emRenderModal(V); return send({ a: 'sell', i });
      case 'dsellok': EM.modal = null; emRenderModal(V); return send({ a: 'dsell', i });
      case 'settle': case 'loanok': case 'loanno': t.disabled = true; return send({ a });
      case 'giveup': EM.modal = { t: 'giveup' }; return emRenderModal(V);
      case 'giveupok': EM.modal = null; emRenderModal(V); return send({ a: 'giveup' });
      case 'loans': EM.modal = { t: 'loans' }; return emRenderModal(V);
      case 'lnset': { const k = t.dataset.k, x = +t.dataset.x; EM.ln[k] = x; return emRenderModal(V); }
      case 'lnmode': EM.ln.offer = +t.dataset.x; return emRenderModal(V);
      case 'lnbank': EM.ln.bank = +t.dataset.amt; return emRenderModal(V);
      case 'bankgo': t.disabled = true; return send({ a: 'bankloan', v: EM.ln.bank });
      case 'lnask': { const L = EM.ln; EM.modal = null; emRenderModal(V); return send({ a: L.offer ? 'loanoffer' : 'loanask', to: L.to, amt: L.amt, rate: L.rate, rounds: L.rounds, hidden: L.hidden }); }
      case 'repay': t.disabled = true; return send({ a: 'repay', id: +t.dataset.i });
      default: t.disabled = true; return send({ a });
    }
  },
  submit: f => {
    if (f.id === 'embetform') {
      const x = Number($('#embet').value), max = V.ps[me].c;
      if (!Number.isInteger(x) || x < EM.K.BET_MIN || x > max) { $('#embeterr').textContent = `Choisis un nombre entier entre ${EM.K.BET_MIN} et ${max}.`; return; }
      EM.bet = x; f.querySelectorAll('button').forEach(b => { b.disabled = true; });
      return send({ a: 'bet', v: x });
    }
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
  if (id === 'embet') { EM.bet = Math.round(+e.target.value) || 0; const er = $('#embeterr'); if (er) er.textContent = ''; }
  if (id === 'emname') { EM.draft = e.target.value; const er = $('#emerr'); if (er) er.textContent = ''; }
  if (id === 'emren-in') { EM.ren = e.target.value; EM.ren_i = +e.target.closest('form').dataset.i; e.target.setCustomValidity(''); }
  if (id === 'emtr-gc' && EM.tr) EM.tr.gc = Math.max(0, Math.round(+e.target.value || 0));
  if (id === 'emtr-rc' && EM.tr) EM.tr.rc = Math.max(0, Math.round(+e.target.value || 0));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && EM.modal) { EM.modal = null; EM.use = null; if (V) emRenderModal(V); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('emc')) { e.preventDefault(); EM.modal = { t: 'deed', i: +e.target.dataset.ci }; emRenderModal(V); }
});
