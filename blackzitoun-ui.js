// ---------- Black Zitoun (blackjack où l'on mise des Zitoun) ----------
Object.assign(VNAME, { blackzitoun: 'Black Zitoun' });
Object.assign(VDESC, { blackzitoun: 'Un blackjack où l’on mise des Zitoun ! Approche-toi de 21 sans dépasser, bats la banque et finis avec le plus gros bol de Zitoun. De 1 à 7 joueurs, robots possibles.' });
const BZ = { seen: new Map(), round: -1, ph: '', bets: '', VALS: [100, 50, 25, 10, 5, 1] };
// Une Zitoun : la couleur donne la valeur (1, 5, 10, 25, 50, 100)
function bzO(n, cls) { return `<svg class="bzo z${n} ${cls || ''}" viewBox="0 0 40 32" aria-hidden="true"><ellipse class="b" cx="20" cy="17" rx="18" ry="13.5"/><ellipse class="s" cx="14" cy="10.5" rx="8" ry="3.2" transform="rotate(-16 14 10.5)"/><ellipse class="h" cx="32" cy="18" rx="3.6" ry="5"/></svg>`; }
// Un tas de Zitoun pour une somme (5 au plus, les plus grosses d'abord)
function bzPile(n) {
  const out = []; let r = n;
  for (const x of BZ.VALS) while (r >= x && out.length < 5) { out.push(x); r -= x; }
  return `<span class="bzpile">${out.map(x => bzO(x)).join('')}</span>`;
}
const bzAnd = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0];
const bzN = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
// Une carte arrive en volant du sabot la première fois qu'on la voit
function bzCard(c, key, delay) {
  const k = V.round + '|' + key + (c ? '' : '|dos'); let s = BZ.seen.get(k);
  if (!s) { s = { t: Date.now(), d: delay || 0 }; BZ.seen.set(k, s); }
  const flip = c && BZ.seen.has(k + '|dos'), isNew = !BZ.mute && Date.now() - s.t < s.d + 650;
  const cls = isNew ? (flip ? 'flip' : 'fresh') : '', sty = isNew && s.d ? ` style="animation-delay:${s.d}ms"` : '';
  if (!c) return `<i class="bzc dos ${cls}"${sty} aria-label="Carte cachée"></i>`;
  const r = c.slice(0, -1), su = c.slice(-1), f = FACE[r] || r, sy = { H: '♥', D: '♦', S: '♠', C: '♣' }[su];
  return `<i class="bzc ${'HD'.includes(su) ? 'red' : ''} ${cls}"${sty}><b>${f}</b><u>${sy}</u></i>`;
}
function bzTot(h) { return h.bj ? 'Black Zitoun' : h.t > 21 ? `${h.t} · trop !` : (h.soft && h.t < 21 && !h.done ? `${h.t - 10} ou ${h.t}` : h.t); }
const BZ_RES = { win: 'Gagné', bj: 'Black Zitoun !', push: 'Égalité', lose: 'Perdu', bust: 'Perdu' };
function bzHands(v, i, order) {
  const n = v.hands.filter(l => l.length).length + 1;
  return v.hands[i].map((h, k) => {
    const on = v.ph === 'play' && v.turn === i && v.hi === k;
    return `<div class="bzhand ${on ? 'on' : ''} ${h.t > 21 ? 'bust' : ''} ${h.res}"><div class="bzcards">${h.c.map((c, j) => bzCard(c, `${i}.${v.hands[i].length > 1 ? 's' + k : 0}.${j}`, v.ph === 'deal' ? (j * n + order) * 170 : 0)).join('')}</div>
      <div class="bzinfo">${v.ph === 'deal' ? '' : `<b class="bztot">${bzTot(h)}</b>`}${h.res ? `<em class="bzres ${h.res}">${BZ_RES[h.res]}${h.gain ? ' ' + bzN(h.gain) : ''}</em>` : `<span class="bzbet">${bzPile(h.bet)}${h.bet}</span>`}</div></div>`;
  }).join('');
}
function bzSeat(v, i, order) {
  const q = v.pl[i], turn = v.ph === 'play' && v.turn === i, bet = v.bet[i], out = !v.stack[i] && !bet && !v.hands[i].length;
  const wait = v.ph === 'bet' ? (out ? 'à sec' : bet === null ? (q.on ? 'réfléchit…' : 'absent') : `<span class="bzbet">${bzPile(bet)}${bet}</span>`) : v.hands[i].length ? '' : out ? 'à sec' : 'passe la donne';
  return `<div class="bzseat ${i === me ? 'mine' : ''} ${turn ? 'turn' : ''} ${out ? 'out' : ''} ${v.hands[i].length > 1 ? 'multi' : ''}" data-bzs="${i}">
    <div class="bzname"><b>${esc(q.n)}</b><span class="bzstack" title="Zitoun en réserve">${bzO(10)}${v.stack[i]}</span>${v.debt[i] ? `<small>doit ${v.debt[i]}</small>` : ''}</div>
    <div class="bzhands">${bzHands(v, i, order)}${wait ? `<p class="bzwait">${wait}</p>` : ''}</div></div>`;
}
// Bandeau et boutons, toujours en bas de l'écran
function bzDock(v) {
  if (me < 0) return '';
  const names = l => l.map(i => esc(v.pl[i].n)).join(', '), bet = v.bet[me];
  if (v.ph === 'bet') {
    if (bet === null) {
      const max = v.stack[me], low = Math.min(v.minBet, max), n = pState.bzbet == null ? Math.min(max, v.last || 0) : pState.bzbet;
      return `<div class="bzline"><b>Ta mise</b><span class="bzamount">${n ? bzPile(n) : ''}${n}</span><button type="button" class="bzmini" data-bzb="0" ${n ? '' : 'disabled'}>Effacer</button></div>
        <div class="bztray">${[5, 10, 25, 50, 100].map(x => `<button type="button" class="bzchip" data-bzb="${x}" ${n + x <= max ? '' : 'disabled'} aria-label="Ajouter ${x} Zitoun">${bzO(x)}<b>${x}</b></button>`).join('')}<button type="button" class="bzchip all" data-bzb="all" aria-label="Tout miser"><b>Tout</b><small>${max}</small></button></div>
        <div class="bzacts"><button type="button" class="go" id="bzok" ${n >= low ? '' : 'disabled'}>${n >= low ? `Miser ${n} Zitoun` : `Mise au moins ${low} Zitoun`}</button></div>`;
    }
    const w = v.bet.map((b, i) => b === null && v.pl[i].on ? i : -1).filter(i => i >= 0);
    return `<p class="bzmsg">${bet ? `Mise posée : <b>${bet} Zitoun</b>.` : 'Tu n’as plus de Zitoun : tu regardes la fin de la partie.'}${w.length ? ` On attend ${names(w)}…` : ''}</p>`;
  }
  if (v.ph === 'play' && v.turn === me) {
    const h = v.hands[me][v.hi], o = v.opts || {}, tip = pState.bztip && v.tip ? { hit: 'prends une carte', stand: 'reste', double: 'double ta mise', split: 'sépare ta paire' }[v.tip] : '';
    return `<div class="bzline"><b>${v.hands[me].length > 1 ? `Main ${v.hi + 1} sur ${v.hands[me].length} : ` : 'Tu as '}${bzTot(h)}</b>${v.tip ? `<button type="button" class="bzmini" id="bztip">💡 ${tip ? 'Conseil : ' + tip : 'Un conseil ?'}</button>` : ''}</div>
      <div class="bzacts"><button type="button" class="go hit" data-bza="hit">Carte</button><button type="button" class="go stand" data-bza="stand">Rester</button>${o.double ? `<button type="button" class="go more" data-bza="double">Doubler<small>+${h.bet}<span> Zitoun, 1 carte</span></small></button>` : ''}${o.split ? `<button type="button" class="go more" data-bza="split">Séparer<small>+${h.bet}<span> Zitoun, 2 mains</span></small></button>` : ''}</div>`;
  }
  if (v.ph === 'pay') {
    const d = v.delta[me], bj = v.hands[me].some(h => h.res === 'bj'), nx = v.round < v.cfg.hands ? 'Prochaine donne' : 'Résultat final';
    const txt = !v.hands[me].length ? 'Tu n’as pas joué cette donne.' : bj ? `Black Zitoun ! ${bzN(d)} Zitoun` : d > 0 ? `Gagné ! ${bzN(d)} Zitoun` : d < 0 ? `Perdu : ${bzN(d)} Zitoun` : 'Égalité : tu reprends ta mise.';
    return `<p class="bzmsg big ${d > 0 ? 'win' : d < 0 ? 'lose' : ''}">${txt}</p><p class="bzmsg">${nx} dans <span class="bzsec"></span></p>`;
  }
  const t = v.ph === 'deal' ? 'Les cartes arrivent…' : v.ph === 'bank' ? 'La banque joue…' : v.turn >= 0 ? `Au tour de <b>${esc(v.pl[v.turn].n)}</b>…` : '';
  return `<p class="bzmsg">${t}</p>`;
}
function bzSfx(kind) {
  if (settings.sound === false) return;
  try {
    const c = ambCtx(), t = c.currentTime + .02, out = c.destination;
    if (kind === 'card') tone(c, out, { f: 1000, f2: 320, t, d: .07, type: 'triangle', vol: .05 });
    if (kind === 'olive') { tone(c, out, { f: 520, f2: 240, t, d: .08, vol: .09 }); tone(c, out, { f: 640, f2: 300, t: t + .07, d: .07, vol: .06 }); }
    if (kind === 'win') [523, 659, 784].forEach((f, k) => tone(c, out, { f, t: t + k * .1, d: .2, type: 'triangle', vol: .07 }));
    if (kind === 'bj') [523, 659, 784, 1047, 1319].forEach((f, k) => tone(c, out, { f, t: t + k * .1, d: .28, type: 'triangle', vol: .07 }));
    if (kind === 'lose') tone(c, out, { f: 300, f2: 130, t, d: .4, type: 'triangle', vol: .08 });
  } catch (e) {}
}
// Des Zitoun roulent d'un endroit à l'autre (mise, gain, perte)
function bzRoll(from, to, n) {
  if (reduce || !from || !to || !from.animate) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
  for (let k = 0; k < Math.min(7, Math.max(2, Math.ceil(n / 10))); k++) {
    const e = document.createElement('div'); e.className = 'bzfly'; e.innerHTML = bzO([5, 10, 25][k % 3]); document.body.appendChild(e);
    const x = a.left + a.width / 2 - 14, y = a.top + a.height / 2 - 11, X = b.left + b.width / 2 - 14, Y = b.top + b.height / 2 - 11, j = (k % 3 - 1) * 16;
    e.animate([{ transform: `translate(${x}px,${y}px) rotate(0)` }, { transform: `translate(${(x + X) / 2 + j}px,${Math.min(y, Y) - 20 + j}px) rotate(200deg)`, offset: .5 }, { transform: `translate(${X}px,${Y}px) rotate(400deg)` }], { duration: 700, delay: k * 70, easing: 'ease-in-out', fill: 'both' }).onfinish = () => e.remove();
    setTimeout(() => e.remove(), 2000);
  }
}
PARTY_UI.blackzitoun = {
  solo: true, soloLabel: 'Jouer contre la banque',
  cfgHTML: () => `${roundsField('l-bzhands', 'Nombre de donnes', [5, 10, 15, 20], 30)}<div class="grid2">
    <div class="row"><label for="l-bzstart">Zitoun au départ</label><select id="l-bzstart"><option value="50">50</option><option value="100">100</option><option value="200">200</option><option value="500">500</option></select></div>
    <div class="row"><label for="l-bztime">Temps par tour</label><select id="l-bztime"><option value="15">15 s</option><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option></select></div>
    <div class="row"><label for="l-bzbots">Robots</label><select id="l-bzbots"><option value="auto">Automatique</option><option value="0">Aucun</option>${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n} robot${n > 1 ? 's' : ''}</option>`).join('')}</select></div>
    ${roundsField('l-bzsets', 'Nombre de manches', [1, 3, 5], 20)}</div>
    <label class="chk"><input type="checkbox" id="l-bzrebuy"> Deuxième chance : la banque prête une fois à ceux qui sont à sec</label>
    <label class="chk"><input type="checkbox" id="l-bzhelp"> Bouton « Un conseil ? » pour les débutants</label>`,
  fillCfg: c => { fillRounds('l-bzhands', c.hands || 10, [5, 10, 15, 20]); fillRounds('l-bzsets', c.sets || 1, [1, 3, 5]); $('#l-bzstart').value = c.start || 100; $('#l-bztime').value = c.time || 20; $('#l-bzbots').value = c.bots || 'auto'; $('#l-bzrebuy').checked = c.rebuy !== false; $('#l-bzhelp').checked = c.help !== false; },
  readCfg: () => ({ hands: readRounds('l-bzhands', 30, 10), sets: readRounds('l-bzsets', 20, 1), start: +$('#l-bzstart').value, time: +$('#l-bztime').value, bots: $('#l-bzbots').value, rebuy: $('#l-bzrebuy').checked, help: $('#l-bzhelp').checked }),
  cfgText: c => `${c.start} Zitoun au départ, ${c.hands} donne${c.hands > 1 ? 's' : ''}, ${c.time} s par tour.`,
  rules: `<p>Un blackjack où l’on mise des <b>Zitoun</b> 🫒. Tout le monde joue contre <b>la banque</b>, et celui qui a le plus de Zitoun à la fin gagne.</p>
    <ul><li><b>Le but :</b> avoir un total plus proche de <b>21</b> que la banque, sans dépasser 21.</li>
    <li><b>Les cartes :</b> de 2 à 10, leur valeur. Valet, Dame et Roi valent 10. L’As vaut 1 ou 11, au mieux pour toi.</li>
    <li><b>1. Mise</b> tes Zitoun (5 au minimum). Tu reçois 2 cartes. La banque aussi, mais une des siennes reste cachée.</li>
    <li><b>2. À ton tour :</b> <b>Carte</b> pour en prendre une de plus, <b>Rester</b> pour t’arrêter. Au-dessus de 21, tu perds ta mise.</li>
    <li><b>Doubler :</b> tu doubles ta mise et tu reçois une seule carte.</li>
    <li><b>Séparer :</b> avec deux cartes de même valeur, tu mises une deuxième fois et tu joues deux mains (3 au maximum). Deux As séparés ne reçoivent qu’une carte chacun.</li>
    <li><b>3. La banque</b> retourne sa carte et tire jusqu’à avoir au moins 17. Si elle dépasse 21, toutes les mains encore en jeu gagnent.</li>
    <li><b>Les gains :</b> main gagnante, tu gagnes autant que ta mise. Égalité, tu reprends ta mise. <b>Black Zitoun</b> (un As et une carte qui vaut 10, dès le départ) : tu gagnes une fois et demie ta mise.</li>
    <li><b>À sec ?</b> Avec la deuxième chance, la banque te prête une fois la moitié du départ. Ce prêt est retiré de ton total.</li>
    <li>À la fin des donnes, les trois premiers marquent 3, 2 et 1 points.</li></ul>
    <p class="note">Les Zitoun sont une monnaie pour rire : rien ne s’achète et rien ne se gagne en vrai.</p>`,
  active: v => v.ph === 'play' ? v.turn : -1,
  myTurn: v => (v.ph === 'play' && v.turn === me) || (v.ph === 'bet' && v.bet[me] === null),
  title: v => {
    const n = `Donne ${v.round} / ${Math.max(v.round, v.cfg.hands)}`;
    if (v.ph === 'over') { const w = (v.rank || []).filter(r => r.k === 1).map(r => v.pl[r.i].n); return ['Fin de la partie', v.pl.length > 1 ? `${bzAnd(w)} ${w.length > 1 ? 'ont' : 'a'} le plus gros bol de Zitoun !` : `Tu finis avec ${v.pl[0].pt} Zitoun.`]; }
    if (v.ph === 'bet') return [n, 'Faites vos mises !'];
    if (v.ph === 'deal') return [n, 'Distribution des cartes'];
    if (v.ph === 'play') return [n, v.turn === me ? 'À toi : une carte, ou tu restes ?' : `Au tour de ${v.pl[v.turn].n}`];
    if (v.ph === 'bank') return [n, 'La banque joue'];
    return [n, v.bank.bj ? 'Black Zitoun pour la banque !' : v.bank.t > 21 ? `La banque saute avec ${v.bank.t} !` : `La banque a ${v.bank.t}`];
  },
  main: v => {
    if (v.ph === 'over' && v.rank) return `<div class="bztable end"><h2 class="bzlogo">Black <span>Zitoun</span></h2><ol class="qrank bzrank">${v.rank.map(r => { const d = v.pl[r.i].pt - v.cfg.start; return `<li class="${r.i === me ? 'mine' : ''}"><b>${r.k}</b><span>${esc(v.pl[r.i].n)}<small>${v.bj[r.i] ? `${v.bj[r.i]} Black Zitoun` : ''}${v.bj[r.i] && v.debt[r.i] ? ' · ' : ''}${v.debt[r.i] ? `prêt de ${v.debt[r.i]} rendu` : ''}</small></span><em>${bzPile(Math.max(0, v.pl[r.i].pt))}${v.pl[r.i].pt} <small>(${d ? bzN(d) : '='})</small></em></li>`; }).join('')}</ol></div>`;
    // Arrivée en cours de donne : pas de vol de cartes déjà posées
    BZ.mute = BZ.round !== v.round && v.ph !== 'bet' && v.ph !== 'deal';
    if (BZ.round !== v.round) { BZ.round = v.round; BZ.seen.clear(); }
    const inn = v.pl.map((p, i) => i).filter(i => v.hands[i].length), n = inn.length + 1;
    const others = v.pl.map((p, i) => i).filter(i => i !== me);
    const bank = v.bank, seat = i => bzSeat(v, i, Math.max(0, inn.indexOf(i)));
    const cards = bank.c.length ? bank.c.map((c, j) => bzCard(c, 'b.' + j, v.ph === 'deal' ? (j * n + n - 1) * 170 : 0)).join('') : '<i class="bzc vide"></i><i class="bzc vide"></i>';
    return `<div class="bztable n${others.length} ph-${v.ph} ${v.ph === 'play' && v.turn === me ? 'mine' : ''}"><div class="bzbank ${v.ph === 'bank' ? 'turn' : ''}"><div class="bzname"><b>La banque</b></div><div class="bzcards">${cards}</div><b class="bztot ${bank.t > 21 ? 'bust' : ''} ${v.ph === 'deal' || !bank.c.length ? 'none' : ''}">${v.ph === 'deal' || !bank.c.length ? '&nbsp;' : bank.bj ? 'Black Zitoun' : bank.t > 21 ? `${bank.t}<span> · elle saute !</span>` : bank.shown ? bank.t : `${bank.t} + ?`}</b></div>
      <p class="bzfelt"><span>Black Zitoun paie 3 pour 2</span><span>La banque tire jusqu’à 17</span></p>
      ${others.length ? `<div class="bzseats">${others.map(seat).join('')}</div>` : ''}${me >= 0 ? `<div class="bzme">${seat(me)}</div>` : ''}</div>
      ${me >= 0 ? `<div class="bzdock">${bzDock(v)}</div>` : ''}`;
  },
  tick: (v, l) => { const t = document.querySelector('.bzsec'); if (t) t.textContent = Math.max(1, Math.ceil((l || 0) / 1000)) + ' s'; },
  after: v => {
    const seat = i => document.querySelector(`.bzseat[data-bzs="${i}"]`), bank = document.querySelector('.bzbank');
    const count = v.hands.reduce((n, l) => n + l.reduce((m, h) => m + h.c.length, 0), 0) + v.bank.c.filter(Boolean).length;
    if (!BZ.mute && BZ.ph) {
      if (v.ph === 'deal' && BZ.ph === 'bet') for (let k = 0; k < Math.min(16, count + 1); k++) setTimeout(() => bzSfx('card'), k * 170);
      else if (count > BZ.count && v.ph !== 'deal') bzSfx('card');
      if (v.ph === 'bet' && BZ.ph === 'bet' && v.bet.some((b, i) => b && !BZ.bet[i])) bzSfx('olive');
      if (v.ph === 'pay' && BZ.ph !== 'pay') {
        v.delta.forEach((d, i) => { if (d > 0) bzRoll(bank, seat(i), d); else if (d < 0) bzRoll(seat(i), bank, -d); });
        if (me >= 0 && v.hands[me].length) bzSfx(v.hands[me].some(h => h.res === 'bj') ? 'bj' : v.delta[me] > 0 ? 'win' : v.delta[me] < 0 ? 'lose' : 'olive');
      }
    }
    BZ.ph = v.ph; BZ.count = count; BZ.bet = v.bet.slice();
    // Téléphone : le joueur dont c'est le tour reste visible
    if (v.ph === 'play' && BZ.turn !== v.turn) { const s = seat(v.turn), box = s && s.parentElement; if (box && box.scrollWidth > box.clientWidth) box.scrollTo({ left: s.offsetLeft - box.clientWidth / 2 + s.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' }); }
    BZ.turn = v.turn;
  },
  click: t => {
    const v = V;
    if (t.dataset.bzb != null && v.ph === 'bet' && v.bet[me] === null) {
      const max = v.stack[me], n = pState.bzbet == null ? Math.min(max, v.last || 0) : pState.bzbet, b = t.dataset.bzb;
      pState.bzbet = b === 'all' ? max : b === '0' ? 0 : Math.min(max, n + +b);
      if (b !== '0') bzSfx('olive');
      return renderParty();
    }
    if (t.id === 'bzok') { t.disabled = true; return send({ a: 'bet', n: pState.bzbet == null ? Math.min(v.stack[me], v.last || 0) : pState.bzbet }); }
    if (t.id === 'bztip') { pState.bztip = !pState.bztip; return renderParty(); }
    if (t.dataset.bza && v.turn === me && v.hands[me][v.hi]) {
      document.querySelectorAll('[data-bza]').forEach(b => { b.disabled = true; }); // jusqu'à la réponse de l'hôte
      pState.bztip = false;
      return send({ a: t.dataset.bza, hi: v.hi, k: v.hands[me][v.hi].c.length });
    }
  },
};
