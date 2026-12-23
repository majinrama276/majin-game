// ---------- Bar-Ratin (bluff au comptoir) ----------
Object.assign(VNAME, { baratin: 'Bar-Ratin' });
Object.assign(VDESC, { baratin: 'Au comptoir, pose tes cartes face cachée en annonçant le cocktail du jour… même si c’est faux. Crie « Baratin ! » pour démasquer un menteur. Le perdant boit un verre mystère. De 2 à 6, robots possibles.' });
const BR = {
  K: { L: { e: '🍋', n: 'Citron', c: '#f7d63c' }, C: { e: '🍒', n: 'Cerise', c: '#e03a4e' }, O: { e: '🫒', n: 'Zitouns', c: '#7da83a' }, G: { e: '🧊', n: 'Glaçon', c: '#7fd3ff' } },
  HATS: ['🎩', '👒', '🧢', '🎓', '👑', '⛑️', '🪖', '🎀'],
  COLS: ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#9b5de5', '#f15bb5', '#00bbf9', '#8ac926'],
  seen: { deal: -1, play: -1, call: -1, shot: -1, over: '' },
};
function brCard(k, extra) { const c = BR.K[k]; return `<span class="brc k${k} ${extra || ''}" style="--kc:${c.c}"><b>${c.e}</b><small>${c.n}</small></span>`; }
function brAvatar(v, i) {
  const lk = (v.look && v.look[i]) || { h: 0, c: 0 }, n = v.pl[i].n.replace(/^Robot /, '');
  return `<span class="brav" style="--ac:${BR.COLS[lk.c]}"><i class="brhat">${BR.HATS[lk.h]}</i><span>${esc(n.slice(0, 1).toUpperCase())}</span><em class="breyes"></em></span>`;
}
function brSfx(kind) {
  if (settings.sound === false) return;
  try {
    const c = ambCtx(), t = c.currentTime + .02, out = c.destination;
    if (kind === 'card') tone(c, out, { f: 900, f2: 300, t, d: .08, type: 'triangle', vol: .05 });
    if (kind === 'deal') for (let k = 0; k < 6; k++) tone(c, out, { f: 1200 - k * 60, f2: 400, t: t + k * .07, d: .05, type: 'triangle', vol: .03 });
    if (kind === 'call') { tone(c, out, { f: 220, f2: 110, t, d: .35, type: 'sawtooth', vol: .08 }); tone(c, out, { f: 330, f2: 160, t: t + .05, d: .3, type: 'square', vol: .04 }); }
    if (kind === 'glass') { tone(c, out, { f: 2600, t, d: .25, vol: .05 }); tone(c, out, { f: 3300, t: t + .02, d: .3, vol: .03 }); }
    if (kind === 'ko') { tone(c, out, { f: 400, f2: 60, t, d: .9, type: 'sawtooth', vol: .07 }); }
    if (kind === 'ouf') { tone(c, out, { f: 500, f2: 700, t, d: .2, vol: .05 }); tone(c, out, { f: 700, f2: 900, t: t + .15, d: .2, vol: .05 }); }
    if (kind === 'win') [523, 659, 784, 1047].forEach((f, k) => tone(c, out, { f, t: t + k * .12, d: .25, type: 'triangle', vol: .06 }));
  } catch (e) {}
}
// Positions autour de la table ronde (moi toujours en bas)
function brSeatPos(v, i) {
  const n = v.pl.length, base = me >= 0 ? me : 0, k = (i - base + n) % n;
  const a = Math.PI / 2 + (k / n) * Math.PI * 2;
  return [50 + Math.cos(a) * 41, 50 + Math.sin(a) * 37];
}
function brFly(fromEl, toEl, html, delay, cls) {
  if (reduce || !fromEl || !toEl) return;
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  let L = document.getElementById('brfx'); if (!L) { L = document.createElement('div'); L.id = 'brfx'; document.body.appendChild(L); }
  const f = document.createElement('div'); f.className = 'brfly ' + (cls || ''); f.innerHTML = html;
  f.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;--dx:${b.left + b.width / 2 - a.left - a.width / 2}px;--dy:${b.top + b.height / 2 - a.top - a.height / 2}px;animation-delay:${delay || 0}ms`;
  L.appendChild(f); setTimeout(() => f.remove(), 900 + (delay || 0));
}
function brBig(txt, cls, ms) {
  if (reduce) return;
  let L = document.getElementById('brfx'); if (!L) { L = document.createElement('div'); L.id = 'brfx'; document.body.appendChild(L); }
  const b = document.createElement('div'); b.className = 'brbig ' + (cls || ''); b.innerHTML = txt; L.appendChild(b); setTimeout(() => b.remove(), ms || 1800);
}
function brConfetti() {
  if (reduce) return;
  let L = document.getElementById('brfx'); if (!L) { L = document.createElement('div'); L.id = 'brfx'; document.body.appendChild(L); }
  for (let k = 0; k < 40; k++) { const c = document.createElement('i'); c.className = 'brconf'; c.textContent = ['🍋', '🍒', '🫒', '🧊', '✨', '🥂'][k % 6]; c.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s;animation-duration:${1.8 + Math.random() * 1.4}s`; L.appendChild(c); setTimeout(() => c.remove(), 3600); }
}
// Avant la partie : chacun choisit son chapeau et sa couleur, et voit ceux des autres
function brLookScreen(v) {
  const team = v.pl.map((q, i) => `<div class="brlkp ${i === me ? 'mine' : ''} ${v.rd[i] || q.b ? 'ok' : ''}">${brAvatar(v, i)}<b>${esc(q.n)}</b><small>${v.rd[i] || q.b ? '✓ prêt' : 'choisit…'}</small></div>`).join('');
  const mine = me >= 0 && v.look[me] ? `<div class="brlookbox"><div class="brlkbig">${brAvatar(v, me)}</div>
      <p>Ton chapeau</p><div>${BR.HATS.map((h, k) => `<button class="brlk ${v.look[me].h === k ? 'on' : ''}" data-brh="${k}" aria-label="Chapeau ${k + 1}">${h}</button>`).join('')}</div>
      <p>Ta couleur</p><div>${BR.COLS.map((c, k) => `<button class="brlk col ${v.look[me].c === k ? 'on' : ''}" data-brc="${k}" style="background:${c}" aria-label="Couleur ${k + 1}"></button>`).join('')}</div>
      <button class="go" id="brready">${v.rd[me] ? 'Changer encore mon look' : '✅ Je suis prêt'}</button></div>` : '';
  return `<div class="brbar brlooks"><div class="brneon">BAR<i>-</i>RATIN <span class="brrat">🐀</span></div>${mine}<div class="brlkteam">${team}</div></div>`;
}
PARTY_UI.baratin = {
  solo: true, soloLabel: 'Jouer contre des robots',
  cfgHTML: () => `${roundsField('l-brsets', 'Nombre de manches', [1, 3, 5], 20)}<div class="grid2">
    <div class="row"><label for="l-brmode">Mode</label><select id="l-brmode"><option value="verre">Verre mystère (élimination au hasard)</option><option value="jetons">Jetons de confiance (vies)</option></select></div>
    <div class="row"><label for="l-brlives">Jetons (mode jetons)</label><select id="l-brlives"><option value="2">2</option><option value="3">3</option><option value="5">5</option></select></div>
    <div class="row"><label for="l-brtime">Temps par tour</label><select id="l-brtime"><option value="20">20 s</option><option value="30">30 s</option><option value="45">45 s</option><option value="60">1 min</option></select></div>
    <div class="row"><label for="l-brbots">Robots</label><select id="l-brbots"><option value="auto">Automatique</option><option value="0">Aucun</option><option value="1">1 robot</option><option value="2">2 robots</option><option value="3">3 robots</option><option value="4">4 robots</option><option value="5">5 robots</option></select></div></div>`,
  fillCfg: c => { fillRounds('l-brsets', c.sets || 1, [1, 3, 5]); $('#l-brmode').value = c.mode || 'verre'; $('#l-brlives').value = c.lives || 3; $('#l-brtime').value = c.time || 30; $('#l-brbots').value = c.bots || 'auto'; },
  readCfg: () => ({ sets: readRounds('l-brsets', 20, 1), mode: $('#l-brmode').value, lives: +$('#l-brlives').value, time: +$('#l-brtime').value, bots: $('#l-brbots').value }),
  cfgText: c => `${c.mode === 'jetons' ? `Mode jetons (${c.lives} jetons)` : 'Mode verre mystère'}, ${c.time} s par tour.`,
  rules: `<p>Bienvenue au <b>Bar-Ratin</b> 🐀, le bar du rat le plus menteur de la ville : ici, personne ne dit jamais toute la vérité.</p>
    <ul><li>À chaque tournée, chacun reçoit <b>5 cartes</b> : 🍋 Citron, 🍒 Cerise, 🫒 Zitouns et quelques 🧊 <b>Glaçons</b> (ils comptent pour n’importe quel cocktail).</li>
    <li>Le barman annonce le <b>cocktail du jour</b>. À ton tour, pose <b>1 à 3 cartes face cachée</b> : tu annonces forcément qu’elles sont toutes du cocktail du jour… vrai ou faux !</li>
    <li>Le joueur suivant peut te croire et jouer à son tour, ou crier <b>« Baratin ! »</b>. Les cartes sont alors retournées.</li>
    <li>Si une seule carte n’est ni le cocktail ni un Glaçon, le menteur a perdu. Sinon, c’est l’accusateur qui perd.</li>
    <li><b>Mode verre mystère</b> : le perdant boit un verre de son plateau. 6 verres, un seul <b>Tord-Boyaux</b> : s’il tombe dessus, il s’écroule et quitte la partie. Chaque verre bu rend le suivant plus risqué !</li>
    <li><b>Mode jetons</b> : le perdant perd un jeton de confiance. À zéro, il quitte la table.</li>
    <li>Si plus personne d’autre n’a de cartes, le joueur suivant <b>doit</b> accuser. Après chaque accusation, nouvelle tournée.</li>
    <li>Le <b>dernier joueur encore au comptoir</b> gagne la manche (3 points, puis 2 et 1).</li>
    <li>Avant la première manche, chacun choisit son <b>chapeau</b> et sa <b>couleur</b>. La partie commence quand tout le monde est prêt.</li></ul>`,
  title: v => {
    const C = BR.K[v.cocktail] || BR.K.L;
    if (v.ph === 'over') return ['Fin de la soirée !', v.winner != null ? `${v.pl[v.winner].n} est le dernier au comptoir !` : ''];
    if (v.ph === 'look') return ['Choisis ton look', me >= 0 && v.rd[me] ? 'Tu es prêt ! On attend les autres…' : 'La partie commence quand tout le monde est prêt.'];
    if (v.ph === 'deal') return ['Nouvelle tournée', `Cocktail du jour : ${C.e} ${C.n}`];
    if (v.ph === 'reveal') return ['« Baratin ! »', `${v.pl[v.reveal.by].n} accuse ${v.pl[v.reveal.who].n}…`];
    if (v.ph === 'shot') return ['Verre mystère', v.shot.p === me ? 'À toi de boire… courage !' : `${v.pl[v.shot.p].n} choisit un verre…`];
    if (v.ph === 'shotres') return [v.shot.bad ? (v.shot.jet ? 'Plus de jetons !' : 'Tord-Boyaux !') : (v.shot.jet ? 'Un jeton en moins' : 'Ouf !'), `${v.pl[v.shot.p].n} ${v.shot.bad ? 'quitte la table' : 'reste au comptoir'}`];
    if (v.turn === me) return [`Cocktail du jour : ${C.e} ${C.n}`, v.mustCall ? 'Plus personne n’a de cartes : tu dois accuser !' : v.pile ? 'Crois-tu l’annonce ? Joue tes cartes ou crie « Baratin ! »' : 'À toi : choisis 1 à 3 cartes à poser.'];
    return [`Cocktail du jour : ${C.e} ${C.n}`, `Au tour de ${v.pl[v.turn].n}…`];
  },
  main: v => {
    if (v.ph === 'over' && v.rank) {
      const r = v.rank.map((i, k) => `<li class="${i === me ? 'mine' : ''}"><b>${k + 1}</b>${brAvatar(v, i)}<span>${esc(v.pl[i].n)}</span><em>${k === 0 ? '🏆 dernier au comptoir' : v.cfg.mode === 'verre' ? '🥴 sous la table' : '🪙 plus de jetons'}</em></li>`).join('');
      return `<div class="brbar over"><div class="brneon">BAR<i>-</i>RATIN <span class="brrat">🐀</span></div><ol class="qrank brrank">${r}</ol></div>`;
    }
    if (v.ph === 'look') return brLookScreen(v);
    const C = BR.K[v.cocktail] || BR.K.L, rev = v.reveal;
    const seats = v.pl.map((q, i) => {
      const [x, y] = brSeatPos(v, i), dead = !v.alive[i];
      const glasses = v.cfg.mode === 'verre' ? `<span class="brtray">${[...Array(6)].map((_, k) => `<i class="${k < v.tray[i] ? '' : 'gone'}">🥃</i>`).join('')}</span>` : `<span class="brjet">${'🪙'.repeat(Math.max(0, v.lives[i]))}${'<i>○</i>'.repeat(Math.max(0, v.cfg.lives - v.lives[i]))}</span>`;
      const cards = dead ? '' : `<span class="brfan">${[...Array(v.counts[i] || 0)].map(() => '<i></i>').join('')}</span>`;
      const st = [i === v.turn && v.ph === 'play' ? 'turn' : '', dead ? 'dead' : '', i === me ? 'mine' : '', rev && rev.by === i ? 'accuser' : '', rev && rev.who === i ? 'accused' : '', rev && rev.loser === i ? 'loser' : '', v.shot && v.shot.p === i ? 'drinker' : ''].join(' ');
      return `<div class="brseat ${st}" data-brs="${i}" style="left:${x}%;top:${y}%">${brAvatar(v, i)}<b>${esc(q.n)}</b>${glasses}${cards}${dead ? '<span class="brko">💫 KO</span>' : ''}</div>`;
    }).join('');
    // Centre de la table : cocktail du jour, pile, annonce ou cartes retournées
    let center = `<div class="brcock" style="--kc:${C.c}"><small>Cocktail du jour</small><b>${C.e}</b><span>${C.n}</span></div>`;
    if (v.pile && !rev) center += `<div class="brpile">${[...Array(Math.min(3, v.pile.n))].map((_, k) => `<i style="--r:${k * 9 - 9}deg"></i>`).join('')}</div><div class="brclaim">« ${v.pile.n} ${C.e} ! »<small>${esc(v.pl[v.pile.p].n)}</small></div>`;
    if (rev) center += `<div class="brreveal ${rev.lie ? 'lie' : 'truth'}">${rev.cards.map((k, j) => brCard(k, (k === v.cocktail || k === 'G' ? 'ok' : 'ko') + ' flip d' + j)).join('')}</div><div class="brverdict ${rev.lie ? 'lie' : 'truth'}">${rev.lie ? '🤥 Baratin démasqué !' : '😇 C’était vrai !'}</div>`;
    if (v.shot && v.cfg.mode === 'verre') center += `<div class="brshot ${v.ph === 'shotres' ? (v.shot.bad ? 'bad' : 'good') : 'wait'}"><span>🥃</span>${v.ph === 'shotres' ? `<b>${v.shot.bad ? '☠️ Tord-Boyaux !' : '💧 De l’eau !'}</b>` : `<small>1 chance sur ${v.tray[v.shot.p]}</small>`}</div>`;
    const table = `<div class="brtable"><div class="brfelt">${center}</div></div>${seats}`;
    // Ma main et mes actions
    let hand = '', acts = '';
    if (me >= 0 && v.alive[me] && v.hand && v.ph !== 'over') {
      const sel = pState.brsel || [];
      const myTurn = v.ph === 'play' && v.turn === me;
      hand = `<div class="brhand ${myTurn ? 'myturn' : ''}">${v.hand.map((k, j) => `<button class="brpick ${sel.includes(j) ? 'on' : ''}" data-brk="${j}" ${myTurn && !v.mustCall ? '' : 'disabled'}>${brCard(k, 'dealt d' + j)}</button>`).join('') || '<p class="mhint">Plus de cartes en main.</p>'}</div>`;
      if (myTurn) {
        acts = `<div class="bracts">${!v.mustCall && v.hand.length ? `<button class="go" id="brplay" ${sel.length ? '' : 'disabled'}>${sel.length ? `Poser ${sel.length} carte${sel.length > 1 ? 's' : ''} : « ${sel.length} ${C.e} ${C.n}${sel.length > 1 && !/s$/.test(C.n) ? 's' : ''} ! »` : 'Choisis 1 à 3 cartes'}</button>` : ''}${v.pile ? `<button class="go brcall" id="brcall">🚨 Baratin !</button>` : ''}</div>`;
      }
    }
    let banner = '';
    if (v.ph === 'play' && v.turn != null && v.pl[v.turn]) banner = v.turn === me
      ? `<div class="brturnbar mine"><b>👉 C’est à toi de jouer !</b><span>${v.mustCall ? 'Tu dois crier « Baratin ! »' : v.pile ? 'Joue tes cartes ou crie « Baratin ! »' : 'Choisis 1 à 3 cartes'}</span><em class="ptimer"></em></div>`
      : `<div class="brturnbar">${brAvatar(v, v.turn)}<span>Au tour de <b>${esc(v.pl[v.turn].n)}</b>…</span></div>`;
    if (v.ph === 'shot' && v.shot.p === me) acts = `<div class="bracts"><button class="go brdrink" id="brdrink">🥃 Boire le verre</button></div>`;
    return `<div class="brbar"><div class="brneon">BAR<i>-</i>RATIN <span class="brrat">🐀</span></div><div class="brshelf"><span>🍾</span><span>🍸</span><span>🥂</span><span>🍹</span><span>🧉</span><span>🍶</span><span>🥃</span></div><div class="brroom">${table}</div></div><div class="brdock ${acts ? 'act' : ''}">${banner}${hand}${acts}</div>`;
  },
  tick: (v, l) => { const t = document.querySelector('.brturnbar .ptimer'); if (t) t.textContent = l == null ? '' : '⏱ ' + Math.ceil(l / 1000) + ' s'; },
  after: v => {
    if (v.ph === 'look') { BR.seen.deal = v.dealId; return; }
    // Distribution des cartes
    if (v.dealId !== BR.seen.deal) {
      const first = BR.seen.deal < 0; BR.seen.deal = v.dealId;
      if (!first || v.ph === 'deal') {
        const felt = document.querySelector('.brfelt');
        v.pl.forEach((q, i) => { if (!v.alive[i]) return; const s = document.querySelector(`.brseat[data-brs="${i}"] .brav`); for (let k = 0; k < 3; k++) brFly(felt, s, '<i class="brback"></i>', i * 90 + k * 160); });
        document.querySelectorAll('.brpick').forEach((b, j) => { b.classList.add('deal'); b.style.animationDelay = (300 + j * 110) + 'ms'; });
        brSfx('deal');
        const C = BR.K[v.cocktail]; if (C && !first) brBig(`<small>Cocktail du jour</small>${C.e} ${C.n}`, 'cock', 1700);
      }
    }
    // Cartes posées
    if (v.playId !== BR.seen.play) {
      const first = BR.seen.play < 0; BR.seen.play = v.playId;
      if (!first && v.pile) {
        const s = document.querySelector(`.brseat[data-brs="${v.pile.p}"] .brav`), pile = document.querySelector('.brpile') || document.querySelector('.brfelt');
        for (let k = 0; k < v.pile.n; k++) brFly(s, pile, '<i class="brback"></i>', k * 120, 'spin');
        brSfx('card');
      }
    }
    // Accusation
    if (v.callId !== BR.seen.call) {
      const first = BR.seen.call < 0; BR.seen.call = v.callId;
      if (!first && v.reveal) {
        brSfx('call'); brBig('🚨 BARATIN !', 'call', 1300);
        const room = document.querySelector('.brroom'); if (room && !reduce) { room.classList.remove('quake'); void room.offsetWidth; room.classList.add('quake'); }
        if (navigator.vibrate) try { navigator.vibrate([120, 60, 200]); } catch (e) {}
        setTimeout(() => { if (V && V.game === 'baratin') (v.reveal.lie ? sfx('ok') : sfx('bad')); }, 900);
      }
    }
    // Verre mystère
    if (v.shotId !== BR.seen.shot) {
      const first = BR.seen.shot < 0; BR.seen.shot = v.shotId;
      if (!first && v.shot && v.ph === 'shotres') {
        if (v.shot.bad) { brSfx('ko'); brBig(v.shot.jet ? `🪙 ${esc(v.pl[v.shot.p].n)} quitte la table !` : `☠️ ${esc(v.pl[v.shot.p].n)} s’écroule !`, 'ko', 2200); if (v.shot.p === me && navigator.vibrate) try { navigator.vibrate(500); } catch (e) {} }
        else { brSfx(v.shot.jet ? 'call' : 'ouf'); brBig(v.shot.jet ? `🪙 −1 jeton pour ${esc(v.pl[v.shot.p].n)}` : `😮‍💨 Ouf ! ${esc(v.pl[v.shot.p].n)} survit`, 'ouf', 1700); }
      }
    }
    // C'est mon tour : gros message, son, vibration et la main remise à l'écran
    const tk = v.ph === 'play' && v.turn === me && me >= 0 ? v.dealId + ':' + v.playId + ':' + v.callId : '';
    if (tk && tk !== BR.seen.turn) {
      const first = BR.seen.turn === undefined; BR.seen.turn = tk;
      setTimeout(() => {
        if (!V || V.game !== 'baratin') return;
        brBig('👉 À toi de jouer !', 'myturn', 1300);
        const h = document.querySelector('.bracts') || document.querySelector('.brhand'); if (h && h.scrollIntoView) { const r = h.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) h.scrollIntoView({ block: 'end', behavior: reduce ? 'auto' : 'smooth' }); }
      }, first ? 200 : 650);
    } else if (!tk) BR.seen.turn = '';
    if (v.ph === 'shot' && BR.seen.glass !== v.callId) { BR.seen.glass = v.callId; brSfx('glass'); }
    // Victoire ou défaite
    const ok = v.ph === 'over' && v.winner != null ? v.dealId + ':' + v.winner : '';
    if (ok && ok !== BR.seen.over) { BR.seen.over = ok; if (v.winner === me) { brSfx('win'); brConfetti(); brBig('🏆 Victoire !', 'win', 2400); } else if (me >= 0) brBig('🥴 Perdu… la prochaine tournée sera la bonne', 'lose', 2200); }
  },
  click: t => {
    if (t.dataset.brk != null) { const j = +t.dataset.brk; let s = pState.brsel || []; s = s.includes(j) ? s.filter(x => x !== j) : s.length < 3 ? [...s, j] : s; pState.brsel = s; return renderParty(); }
    if (t.id === 'brplay' && (pState.brsel || []).length) { const cards = pState.brsel; pState.brsel = []; return send({ a: 'play', cards }); }
    if (t.id === 'brcall') return send({ a: 'call' });
    if (t.id === 'brdrink') { t.disabled = true; return send({ a: 'drink' }); }
    if (t.id === 'brready') return send({ a: 'ready', on: !V.rd[me] });
    if (t.dataset.brh != null) return send({ a: 'look', h: +t.dataset.brh, c: V.look[me].c });
    if (t.dataset.brc != null) return send({ a: 'look', h: V.look[me].h, c: +t.dataset.brc });
  },
};
