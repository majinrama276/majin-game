// =====================================================================
// Vue 3D ou vue d'origine : le joueur choisit, jeu par jeu (gardé sur cet appareil).
// Un jeu devient 3D en s'inscrivant : V3D.reg('chevaux', { sync(v, THREE), stop() })
//  - sync(v, T) : appelé après chaque affichage normal du jeu (installe la scène au 1er appel, puis la met à jour)
//  - stop()     : retour à la vue d'origine ou sortie du jeu (enlever le canvas, arrêter la boucle d'animation)
// Autre façon de faire : V3D.reg('chevaux') seul, puis vue3D('chevaux') et l'évènement « vue3d » (document) à chaque bascule.
// Pendant la 3D, <body> porte la classe « v3d » : c'est la seule accroche pour le CSS de la vue 3D.
// La vue d'origine est toujours dessinée dessous : sans WebGL ou en cas d'erreur, elle reste en place.
// =====================================================================
const V3D = (() => {
  const games = {}, broken = {}, waiting = [];
  let active = null, lib = 'off', gl = null;
  const idOf = v => v ? v.game || '8a' : null;
  const webgl = () => { if (gl == null) { try { const c = document.createElement('canvas'); const x = c.getContext('webgl2') || c.getContext('webgl'); gl = !!x; const e = x && x.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (e) { gl = false; } } return gl; };
  const can = g => !!games[g] && !broken[g] && lib !== 'ko' && webgl();
  // Les joueurs de test de l'admin restent en 2D par défaut : plusieurs scènes 3D à la fois feraient ramer l'ordinateur
  const pref = g => { const x = (settings.v3d || {})[g]; return x == null ? !TB : !!x; };
  const use = g => can(g) && pref(g);
  const visible = g => !!V && idOf(V) === g && (g === '8a' ? document.body.classList.contains('in8') : !$(g === 'moon' ? '#moonview' : '#partyview').hidden);
  // Charge three.js une seule fois pour tous les jeux
  function load(ok, ko) {
    if (window.THREE) { lib = 'on'; return ok(window.THREE); }
    if (lib === 'ko') return ko && ko();
    waiting.push([ok, ko]); if (lib === 'load') return;
    lib = 'load';
    const s = document.createElement('script'), end = good => { lib = good ? 'on' : 'ko'; waiting.splice(0).forEach(([a, b]) => good ? a(window.THREE) : b && b()); };
    s.src = 'vendor/three.min.js'; s.onload = () => end(!!window.THREE); s.onerror = () => end(false);
    document.head.appendChild(s);
  }
  function stop() {
    if (!active) return;
    const g = active; active = null; document.body.classList.remove('v3d');
    try { games[g].stop && games[g].stop(); } catch (e) { console.warn('3D', g, e); }
  }
  // La 3D de ce jeu ne marche pas ici : vue d'origine jusqu'au prochain chargement de la page
  function fail(g, e) { if (e) console.warn('3D indisponible', g, e); broken[g] = true; if (active === g) stop(); label(); if (visible(g)) redraw(g); }
  // Appelé à la fin de chaque affichage d'un jeu
  function draw(v) {
    const g = idOf(v);
    if (active && (active !== g || !use(g))) stop();
    label();
    if (!g || !use(g)) return;
    if (!window.THREE) return load(() => { if (visible(g)) redraw(g); }, () => label());
    active = g; document.body.classList.add('v3d');
    try { games[g].sync && games[g].sync(v, window.THREE); } catch (e) { fail(g, e); }
  }
  // Redessine tout l'écran du jeu
  function redraw(g) {
    if (g === '8a') return render();
    if (g === 'moon') return renderMoon();
    pLastKey = ''; $('#pmain').innerHTML = ''; $('#pmain').dataset.g = ''; renderParty();
  }
  function set(g, on) { settings.v3d = { ...(settings.v3d || {}), [g]: !!on }; saveSettings(); if (!on) stop(); label(); if (visible(g)) redraw(g); document.dispatchEvent(new Event('vue3d')); }
  function label() {
    const b = $('#v3btn'); if (!b) return;
    const g = idOf(V), show = !!g && visible(g) && can(g), on = show && pref(g);
    if (b.hidden === show) b.hidden = !show;
    if (!show) return;
    b.classList.toggle('is3', on); b.setAttribute('aria-pressed', on);
    b.title = on ? 'Revenir à la vue d’origine (2D)' : 'Passer en vue 3D'; b.setAttribute('aria-label', b.title);
  }
  document.addEventListener('click', e => { if (e.target.closest('#v3btn')) { const g = idOf(V); if (g && games[g]) set(g, !pref(g)); } });
  // Sortie du jeu (menu, salon, autre jeu) : on libère la scène
  setInterval(() => { if (active && !visible(active)) stop(); label(); }, 600);
  return { reg(g, h) { games[g] = h || {}; }, can, draw, load, fail, set, use, get active() { return active; } };
})();
const vue3D = g => V3D.use(g);
