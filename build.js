// Assemble le site :
//  - docs/   : version GitHub Pages (jeu en ligne en direct entre navigateurs, sans serveur)
//  - public/ : version avec serveur (server.js, par exemple sur Render)
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
// Vues 3D : <nom>-3d.js et <nom>-3d.css sont ajoutés au site s'ils existent (cartes et plateaux : bases communes à plusieurs jeux)
const G3D = ['cartes', 'a8', 'a8-perso', 'blackzitoun', 'baratin', 'plateaux', 'kingdom', 'cavalcade', 'moon'], opt = f => fs.existsSync(path.join(__dirname, f)) ? R(f) + '\n' : '';
const LOGO = R('art/logo.svg').trim(), AMB = R('art/ambiance.svg').trim();
const page = R('page.html').replace(/<!--LOGO-->/g, () => LOGO).replace('<!--AMB-->', () => AMB).replace('</style>', () => R('blackzitoun.css') + R('chasse.css') + G3D.map(g => opt(g + '-3d.css')).join('') + '</style>');
const engine = R('engine.js'), PARTY = ['intrus', 'quiz', 'pendu', 'dessin', 'indics', 'chevaux', 'bac', 'bombe', 'emporio', 'memory', 'baratin', 'blackzitoun', 'chasse'];
const room = [R('admin-keys.js'), R('admin.js'), R('moon.js'), R('party.js'), ...PARTY.map(g => (g === 'intrus' ? R('intrus-words.js') + '\n' : '') + (g === 'quiz' ? R('quiz-data.js') + '\n' + R('quiz-levels.js') + '\n' + R('quiz-themes.js') + '\n' + R('quiz-more.js') + '\n' : '') + R(g + '.js')), R('room.js')].join('\n'), client = R('client.js').replace('/*MOONUI*/', () => [R('mode3d.js'), R('musique.js').replace('/*DUREES*/{}', () => R('musiques/durees.json').trim()), R('moon-ui.js'), R('party-ui.js'), ...PARTY.map(g => (g === 'chasse' ? R('chasse-3d.js') + '\n' : '') + R(g + '-ui.js')), ...G3D.map(g => opt(g + '-3d.js'))].join('\n'));

function make(target) {
  const p2p = target === 'p2p';
  const libs = p2p
    ? '<script src="vendor/qrcode.js"></script>\n<script src="vendor/mqtt.min.js"></script>'
    : '<script src="/qrcode.js"></script>';
  let html = page
    .replace('<script src="/qrcode.js"></script>', () => libs)
    .replace('/*ENGINE*/', () => engine + '\n' + room + (p2p ? "\nwindow.MAJIN_TRANSPORT = 'relay';" : ''))
    .replace('/*UI*/', () => client);
  if (p2p) html = html.replace(/href="\/(manifest\.webmanifest|icon\.svg)"/g, 'href="$1"');
  return html;
}

const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
fs.mkdirSync(path.join(__dirname, 'public'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'public/index.html'), make('ws'));
fs.writeFileSync(path.join(__dirname, 'docs/index.html'), make('p2p'));
copy(path.join(__dirname, 'public/icon.svg'), path.join(__dirname, 'docs/icon.svg'));
const man = JSON.parse(R('public/manifest.webmanifest'));
man.start_url = './'; man.icons = man.icons.map(i => ({ ...i, src: 'icon.svg' }));
fs.writeFileSync(path.join(__dirname, 'docs/manifest.webmanifest'), JSON.stringify(man, null, 2));
copy(path.join(__dirname, 'node_modules/qrcode-generator/qrcode.js'), path.join(__dirname, 'docs/vendor/qrcode.js'));
copy(path.join(__dirname, 'node_modules/mqtt/dist/mqtt.min.js'), path.join(__dirname, 'docs/vendor/mqtt.min.js'));
// Bibliothèque 3D (chargée seulement par les jeux en vue 3D)
for (const d of ['docs', 'public']) copy(path.join(__dirname, 'node_modules/three/build/three.min.js'), path.join(__dirname, d, 'vendor/three.min.js'));
try { fs.unlinkSync(path.join(__dirname, 'docs/vendor/peerjs.min.js')); } catch (e) {}
fs.writeFileSync(path.join(__dirname, 'docs/.nojekyll'), '');
for (const f of fs.readdirSync(path.join(__dirname, 'musiques')).filter(f => f.endsWith('.mp3'))) for (const d of ['docs', 'public']) copy(path.join(__dirname, 'musiques', f), path.join(__dirname, d, 'musiques', f));
for (const f of ['mots.txt', 'syllabes.json', 'LICENCE-mots.txt']) for (const d of ['docs', 'public']) copy(path.join(__dirname, 'data', f), path.join(__dirname, d, f));
console.log('docs/ (GitHub Pages) et public/ (serveur) prêts');
