# Majin Game

Jeux de cartes en ligne : **8 Américain** en mode Classique (32 cartes) et Extrême (54 cartes).
On joue seul contre des robots (débutant, intermédiaire, pro) ou entre amis avec un code ou un QR code, sans compte.

## Mise en ligne gratuite (GitHub Pages)

Le dossier `docs/` est le site complet. Dans GitHub : Settings → Pages → « Deploy from a branch », branche `main`, dossier `/docs`.
En ligne, le joueur qui crée la partie fait l'hôte : les autres se connectent directement à son navigateur (PeerJS).
Il doit donc garder la page ouverte pendant la partie.

## Version avec serveur (plus tard, par exemple sur Render)

```bash
npm install
npm start          # http://localhost:3000
```

## Structure

- `room.js` : les salons et le déroulement des parties (utilisé par le serveur, ou par le navigateur de l'hôte sur GitHub Pages).
- `server.js` : le serveur (site + parties en ligne par WebSocket). L'état des parties reste sur le serveur, chaque joueur ne reçoit que ses cartes.
- `engine.js` : les règles du jeu (partagé entre le serveur et la page).
- `client.js` + `page.html` : l'interface. `npm run build` les assemble dans `docs/` (GitHub Pages) et `public/` (serveur).
- `mode3d.js` : le bouton 2D / 3D, commun à tous les jeux ; `musique.js` : le lecteur des musiques d'ambiance.
- `musiques/` : les partitions originales et leurs enregistrements (`node musiques/generer.js` pour les refaire, puis `npm run build`).
- `render.yaml` : déploiement sur Render.

© 2026 Majin Game · by Majin
