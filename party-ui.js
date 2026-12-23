// =====================================================================
// Jeux de soirée : écran commun (en-tête, scores, chronique, chat)
// =====================================================================
const PARTY_UI = {};
let pState = {}; // état local de l'écran du jeu (sélection, saisie…)
let pLastKey = '', pScoreSeen = {};
// Réglage « nombre de manches » : choix rapides ou nombre personnalisé
function roundsField(id, label, opts, max) {
  return `<div class="row"><label for="${id}">${label}</label><div class="rsel"><select id="${id}">${opts.map(o => `<option value="${o}">${o}</option>`).join('')}<option value="c">Personnalisé…</option></select><input type="number" id="${id}-c" min="1" max="${max}" inputmode="numeric" placeholder="1 à ${max}" hidden aria-label="${label} (personnalisé)"></div></div>`;
}
function fillRounds(id, v, opts) {
  const s = $('#' + id), c = $('#' + id + '-c'); if (!s) return;
  if (opts.includes(+v)) { s.value = String(v); c.hidden = true; } else { s.value = 'c'; c.hidden = false; c.value = v; }
}
function readRounds(id, max, d) {
  const s = $('#' + id); if (!s) return d;
  const n = s.value === 'c' ? +$('#' + id + '-c').value : +s.value;
  return Math.max(1, Math.min(max, Math.round(n) || d));
}
document.addEventListener('change', e => {
  const s = e.target;
  if (s.tagName === 'SELECT' && s.parentElement && s.parentElement.classList.contains('rsel')) {
    const c = document.getElementById(s.id + '-c'); c.hidden = s.value !== 'c';
    if (s.value === 'c' && !c.value) { c.value = c.max > 12 ? 7 : 4; c.focus(); }
  }
}, true);
function renderParty() {
  const v = V, ui = PARTY_UI[v.game];
  document.body.classList.add('moon'); document.body.classList.remove('in8', 'net8');
  $('#partyview').hidden = false; $('#moonview').hidden = true;
  $('#partyview').dataset.g = v.game;
  $('#gamename').textContent = (VNAME[v.game] || '') + (v.set && v.set.of > 1 ? ` · Manche ${v.set.n} / ${v.set.of}` : '');
  const key = v.game + '|' + v.ph + '|' + (v.round || '') + '|' + (v.q || '') + '|' + (v.turn ?? '');
  let fresh = false;
  if (key !== pLastKey) { pLastKey = key; pState = {}; fresh = true; }
  const [t1, t2] = ui.title(v);
  $('#pphase').textContent = t1; $('#psub').textContent = t2;
  // À qui le tour : bandeau vif quand c'est à moi, flèche ▶ dans les scores
  const act = pActive(v), mine = v.ph !== 'over' && me >= 0 && (ui.myTurn ? ui.myTurn(v) : act === me);
  $('#partyview').classList.toggle('myturn', !!mine); $('#pturn').hidden = !mine;
  if (mine && !pWasMine) { try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} }
  pWasMine = !!mine; document.title = (mine ? '🎯 À toi ! · ' : '') + 'Majin Game';
  // On garde ce qui est en cours de saisie
  const ae = document.activeElement, keep = ae && ae.closest && ae.closest('#pmain') && ae.id ? { id: ae.id, val: ae.value, s: ae.selectionStart } : null;
  if (!ui.keepMain || !ui.keepMain(v)) { if (ui.noMorph || fresh || $('#pmain').dataset.g !== v.game) { $('#pmain').innerHTML = ui.main(v); $('#pmain').dataset.g = v.game; } else pMorph($('#pmain'), ui.main(v)); }
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.value = keep.val; el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
  if (ui.after) ui.after(v);
  // Scores en direct : points de la partie en cours (et total des manches en petit)
  const live = v.pl.some(p => p.pt != null), val = i => live ? (v.pl[i].pt ?? 0) : v.pl[i].sc;
  const order = v.pl.map((p, i) => i).sort((a, b) => val(b) - val(a) || v.pl[b].sc - v.pl[a].sc);
  const prev = pScoreSeen; pScoreSeen = {};
  $('#pscorettl').textContent = live ? 'Points de la partie' : 'Scores';
  $('#pscore').innerHTML = order.map(i => { const x = val(i), k = v.pl[i].n; pScoreSeen[k] = x; const up = prev[k] != null && prev[k] !== x;
    return `<li class="${i === me ? 'mine' : ''} ${v.pl[i].on ? '' : 'off'} ${i === act && v.ph !== 'over' ? 'act' : ''}"><span>${i === act && v.ph !== 'over' ? '<i class="pact-ic">▶</i>' : ''}${esc(v.pl[i].n)}${i === me ? ' <em class="pme">toi</em>' : ''}</span><b class="${up ? 'scup' : ''}">${x}${up && x > prev[k] ? `<i class="scd">+${x - prev[k]}</i>` : ''}</b>${live && v.set && v.set.of > 1 ? `<small class="sctot">total ${v.pl[i].sc}</small>` : ''}</li>`; }).join('');
  $('#plog').innerHTML = (v.log || []).slice().reverse().map(l => `<li>${esc(l)}</li>`).join('');
  const nextSet = v.set && v.set.next > 0;
  $('#pover').innerHTML = v.ph === 'over' ? (nextSet ? `<p class="pnext">Manche ${v.set.n + 1} / ${v.set.of} dans quelques secondes… Les points s’additionnent.</p>` : `<div class="row2">${isOwner ? '<button class="go" id="pagain">Rejouer</button>' + swBtn() : '<p>En attente de l’hôte : rejouer ou changer de jeu…</p>'}<button class="go alt" id="pmenu">Menu</button></div>`) : '';
  if (me < 0 && v.ph !== 'over') $('#psub').textContent = 'Tu regardes la partie : tu joueras à la prochaine manche.';
  renderPartyChat(); renderPartyTime();
  V3D.draw(v);
}
// Mise à jour « en douceur » : on ne remplace que ce qui a changé (plus de cartes qui clignotent ni d'animations rejouées)
function pMorph(el, html) { const t = document.createElement('div'); t.innerHTML = html; pMorphKids(el, t); }
function pMorphKids(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    const x = an[i], y = bn[i];
    if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && (x.id !== y.id || x.tagName === 'CANVAS'))) { a.replaceChild(y, x); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.tagName === 'INPUT' && (x.type === 'checkbox' || x.type === 'radio')) x.checked = y.checked;
    if (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA') continue; // on garde ce que le joueur a écrit
    pMorphKids(x, y);
  }
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}
function renderPartyChat() {
  const box = $('#pchatlist');
  box.innerHTML = chatLog.map(m => `<li class="${m.mine ? 'mine' : ''} ${m.n === '★' ? 'sys' : ''} ${m.priv ? 'priv' : ''}"><b>${m.priv ? '🔒 ' + (m.mine ? 'À ' + esc(m.priv) : esc(m.n) + ' (privé)') : esc(m.n)}</b> ${esc(m.t)}</li>`).join('') || '<li class="empty">Pas encore de message.</li>';
  // Destinataire : tout le monde ou un joueur en privé
  const sel = $('#pchatto');
  if (sel && V && V.pl) {
    const opts = V.pl.map((p, i) => i).filter(i => i !== me && !V.pl[i].b).map(i => V.pl[i].n);
    const key = opts.join('|');
    if (sel.dataset.k !== key) { const cur = sel.value; sel.dataset.k = key; sel.innerHTML = `<option value="">Tout le monde</option>` + opts.map(n => `<option value="${esc(n)}">🔒 ${esc(n)}</option>`).join(''); sel.value = opts.includes(cur) ? cur : ''; }
    sel.hidden = !opts.length;
  }
  box.scrollTop = box.scrollHeight;
  if (typeof dFeed === 'function') dFeed();
  const ui = V && PARTY_UI[V.game];
  $('#pchatin').placeholder = ui && ui.chatHint ? ui.chatHint(V) : 'Écris un message…';
}
function renderPartyTime() {
  const l = left();
  $('#ptimer').textContent = l == null ? '' : Math.ceil(l / 1000) + ' s';
  $('#ptimer').classList.toggle('hot', l != null && l < 8000);
  const ui = V && PARTY_UI[V.game];
  if (ui && ui.tick) ui.tick(V, l);
}
function leavePartyView() { $('#partyview').hidden = true; $('#pmain').dataset.g = ''; pLastKey = ''; pState = {}; pSheet(false); document.title = 'Majin Game'; }
// Joueur actif (‑1 si tout le monde joue en même temps)
let pWasMine = false, pUnread = 0;
function pActive(v) {
  const ui = PARTY_UI[v.game];
  if (ui && ui.active) return ui.active(v);
  return typeof v.turn === 'number' && v.turn >= 0 && v.pl[v.turn] ? v.turn : -1;
}
// Téléphone : chat et scores dans un panneau qui glisse du bas
function pSheet(on) {
  $('#partyview').classList.toggle('sheet', !!on);
  if (on) { pUnread = 0; const b = $('#pchatlist'); if (b) b.scrollTop = b.scrollHeight; }
  const u = $('#punread'); if (u) { u.hidden = !pUnread; u.textContent = pUnread; }
}
function pChatArrived(mine) {
  if (mine || $('#partyview').classList.contains('sheet') || !document.documentElement.classList.contains('mobile')) return;
  pUnread++; const u = $('#punread'); if (u) { u.hidden = false; u.textContent = pUnread; }
}
$('#partyview').addEventListener('click', e => {
  const t = e.target.closest('button,[data-pp]');
  if (!t) return;
  if (t.id === 'pagain') return wsSend({ t: 'start' });
  if (t.id === 'psidebtn') return pSheet(!$('#partyview').classList.contains('sheet'));
  if (t.id === 'psheetx') return pSheet(false);
  if (t.id === 'pmenu') { leaveRoom(); leavePartyView(); document.body.classList.remove('moon'); V = null; return openHome(); }
  const ui = V && PARTY_UI[V.game];
  if (ui && ui.click) ui.click(t, e);
});
$('#partyview').addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'pchatform') {
    const t = clean($('#pchatin').value.trim(), 160);
    if (!t) return;
    $('#pchatin').value = '';
    const to = $('#pchatto') ? $('#pchatto').value : '';
    return wsSend(to ? { t: 'chat', text: t, to } : { t: 'chat', text: t });
  }
  const ui = V && PARTY_UI[V.game];
  if (ui && ui.submit) ui.submit(e.target);
});
// Petit outil : liste des joueurs cliquables
function pPlayers(v, opts = {}) {
  return v.pl.map((q, i) => {
    const can = opts.can ? opts.can(i) : false, tags = opts.tags ? opts.tags(i) : [];
    if (i === me) tags.unshift('<b class="tg me">toi</b>');
    return `<button class="mp ${q.a === 0 ? 'dead' : ''} ${can ? 'can' : ''} ${pState.sel === i ? 'sel' : ''}" data-pp="${i}" ${can ? '' : 'tabindex="-1"'}>
      <span class="av">${esc((q.n || '?').replace(/^Robot /, '').slice(0, 1).toUpperCase())}</span>
      <span class="mn">${esc(q.n)}</span><span class="tags">${tags.join('')}</span>${opts.extra ? opts.extra(i) : ''}</button>`;
  }).join('');
}
