// Majin Game : serveur du jeu en ligne.
// Il sert le site (dossier public) et fait tourner les parties : l'état complet
// reste sur le serveur, chaque joueur ne reçoit que ses propres cartes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const FILES = { '/qrcode.js': path.join(__dirname, 'node_modules/qrcode-generator/qrcode.js') };

// ---------- Site ----------
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (p === '/') p = '/index.html';
  const file = FILES[p] || path.join(PUB, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!FILES[p] && !file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Page introuvable'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': p === '/index.html' ? 'no-cache' : 'public, max-age=3600' });
    res.end(data);
  });
});

const { connect, rooms } = require('./room.js');

// ---------- Connexions ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('connection', ws => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  const h = connect(ws);
  ws.on('message', h.message);
  ws.on('close', h.close);
});

// Garde les connexions vivantes et range les salons vides
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  for (const [code, r] of rooms) if (!r.players.some(p => p.online) && Date.now() - r.emptySince > 10 * 60000) { r.close(); rooms.delete(code); }
}, 25000);

server.listen(PORT, () => console.log(`Majin Game sur le port ${PORT}`));
