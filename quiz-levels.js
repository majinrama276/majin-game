// Majin Game · Quiz : niveaux de difficulté (1 débutant, 2 intermédiaire, 3 expert) et questions expert
(function (P) {
// Pour chaque banque : numéros des questions intermédiaires et expertes (les autres sont débutantes)
const LV = {
  qcm: { 2: [0, 1, 3, 4, 6, 12, 13, 18, 19, 22, 26, 28, 29, 30, 31, 34, 35, 37, 39, 40, 41, 44, 45, 50, 52, 55, 56, 72, 74, 75, 78, 79, 87, 92, 93, 96, 99, 100, 101, 105, 106, 107, 108, 110, 116, 120, 122, 125, 126, 127, 128, 132, 135, 136],
         3: [21, 43, 49, 51, 54, 57, 59, 103, 115, 123] },
  img: { 2: [5, 10, 11, 15, 23, 28, 32, 35], 3: [31, 33] },
  txt: { 2: [1, 3, 4, 5, 10, 11, 13, 18, 25, 26, 29], 3: [] },
  photo: { 2: [3, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 22, 24, 25, 27, 28, 30, 31, 32, 37, 38, 41, 43, 46, 47, 50, 51, 52, 53, 54], 3: [6, 20, 34, 36, 48, 49] },
};
const SRC = { qcm: P.QUIZ, img: P.QUIZ_IMG, txt: P.QUIZ_TXT, photo: P.QUIZ_PHOTO };
P.QUIZ_LV = {};
for (const k in SRC) {
  P.QUIZ_LV[k] = SRC[k].map(() => 1);
  for (const l of [2, 3]) LV[k][l].forEach(i => { P.QUIZ_LV[k][i] = l; });
}
const add = (k, l, list) => list.forEach(q => { SRC[k].push(q); P.QUIZ_LV[k].push(l); });

add('qcm', 3, [
['geo', 'Quelle est la capitale de la Nouvelle-Zélande ?', 'Wellington', 'Auckland', 'Christchurch', 'Hamilton'],
['geo', 'Quelle est la capitale du Kazakhstan ?', 'Astana', 'Almaty', 'Bichkek', 'Tachkent'],
['geo', 'Quel pays compte le plus de fuseaux horaires, territoires d’outre-mer compris ?', 'La France', 'La Russie', 'Les États-Unis', 'Le Royaume-Uni'],
['geo', 'Quelle est la capitale du Burkina Faso ?', 'Ouagadougou', 'Bamako', 'Niamey', 'Bobo-Dioulasso'],
['geo', 'Quel est le lac le plus profond du monde ?', 'Le lac Baïkal', 'Le lac Tanganyika', 'Le lac Supérieur', 'Le lac Victoria'],
['geo', 'Quel est le point culminant de l’Afrique ?', 'Le Kilimandjaro', 'Le mont Kenya', 'Le Toubkal', 'Le mont Stanley'],
['geo', 'Quelle est la capitale de l’Équateur ?', 'Quito', 'Guayaquil', 'Lima', 'Bogota'],
['geo', 'Quel détroit sépare l’Espagne du Maroc ?', 'Le détroit de Gibraltar', 'Le Bosphore', 'Le détroit de Messine', 'Le détroit d’Ormuz'],
['geo', 'Quelle est la capitale du Brésil ?', 'Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador'],
['geo', 'Quel pays n’a aucune frontière terrestre avec la France métropolitaine ?', 'Le Portugal', 'Andorre', 'Le Luxembourg', 'Monaco'],
['hist', 'En quelle année Charlemagne a-t-il été couronné empereur ?', '800', '768', '814', '843'],
['hist', 'Quelle victoire de Napoléon est appelée la bataille des Trois Empereurs ?', 'Austerlitz', 'Waterloo', 'Iéna', 'Wagram'],
['hist', 'Quel roi a signé l’édit de Nantes en 1598 ?', 'Henri IV', 'Louis XIII', 'François Ier', 'Louis XIV'],
['hist', 'En quelle année Constantinople est-elle tombée aux mains des Ottomans ?', '1453', '1492', '1204', '1515'],
['hist', 'Qui a été le premier être humain à aller dans l’espace ?', 'Youri Gagarine', 'Neil Armstrong', 'Buzz Aldrin', 'Alan Shepard'],
['hist', 'Quel traité a mis fin à la Première Guerre mondiale avec l’Allemagne ?', 'Le traité de Versailles', 'Le traité de Paris', 'Le traité de Vienne', 'Le traité de Rome'],
['hist', 'De quel pharaon a-t-on découvert la tombe presque intacte en 1922 ?', 'Toutânkhamon', 'Ramsès II', 'Khéops', 'Akhenaton'],
['hist', 'En quelle année a eu lieu la révolution d’Octobre en Russie ?', '1917', '1905', '1922', '1914'],
['hist', 'Qui fut le premier empereur de la Chine unifiée ?', 'Qin Shi Huang', 'Kubilai Khan', 'Gengis Khan', 'Confucius'],
['hist', 'En quelle année a eu lieu la bataille de Marignan ?', '1515', '1415', '1610', '1492'],
['sci', 'Quel est le symbole chimique du potassium ?', 'K', 'P', 'Po', 'Pt'],
['sci', 'Quelle unité mesure la résistance électrique ?', 'L’ohm', 'Le volt', 'L’ampère', 'Le watt'],
['sci', 'Quel est l’élément le plus abondant dans l’Univers ?', 'L’hydrogène', 'L’hélium', 'L’oxygène', 'Le carbone'],
['sci', 'Quel est l’os le plus long du corps humain ?', 'Le fémur', 'Le tibia', 'L’humérus', 'Le péroné'],
['sci', 'Qui a découvert la pénicilline ?', 'Alexander Fleming', 'Louis Pasteur', 'Robert Koch', 'Edward Jenner'],
['sci', 'Quel organe produit l’insuline ?', 'Le pancréas', 'Le foie', 'Les reins', 'La rate'],
['sci', 'Quel gaz est le plus présent dans l’air que l’on respire ?', 'L’azote', 'L’oxygène', 'Le dioxyde de carbone', 'L’argon'],
['sci', 'Dans quelle couche de l’atmosphère vivons-nous ?', 'La troposphère', 'La stratosphère', 'La mésosphère', 'La thermosphère'],
['sci', 'Quel est le plus petit nombre premier ?', '2', '1', '3', '0'],
['sci', 'Combien vaut 2 puissance 10 ?', '1 024', '1 000', '2 048', '512'],
['sport', 'Quel pays a remporté le plus de Coupes du monde de football ?', 'Le Brésil', 'L’Allemagne', 'L’Italie', 'L’Argentine'],
['sport', 'Quel joueur détient le record de titres du Grand Chelem en simple messieurs ?', 'Novak Djokovic', 'Rafael Nadal', 'Roger Federer', 'Pete Sampras'],
['sport', 'Quelle ville française a accueilli les Jeux olympiques d’hiver de 1992 ?', 'Albertville', 'Grenoble', 'Chamonix', 'Annecy'],
['sport', 'Combien de temps dure un round de boxe professionnelle ?', '3 minutes', '2 minutes', '4 minutes', '5 minutes'],
['sport', 'À quelle hauteur se trouve un panier de basket ?', '3,05 m', '2,80 m', '3,20 m', '2,95 m'],
['sport', 'Dans quel sport réalise-t-on un « albatros » ?', 'Le golf', 'Le surf', 'Le cricket', 'La voile'],
['sport', 'Quel pays a remporté la première Coupe du monde de football, en 1930 ?', 'L’Uruguay', 'Le Brésil', 'L’Argentine', 'L’Italie'],
['cine', 'Qui a réalisé « Pulp Fiction » ?', 'Quentin Tarantino', 'Martin Scorsese', 'Steven Spielberg', 'Christopher Nolan'],
['cine', 'Qui a créé le manga « Dragon Ball » ?', 'Akira Toriyama', 'Eiichirō Oda', 'Masashi Kishimoto', 'Hayao Miyazaki'],
['cine', 'Quel studio a produit « Mon voisin Totoro » ?', 'Le studio Ghibli', 'Pixar', 'Toei Animation', 'DreamWorks'],
['cine', 'Dans quelle ville vit Batman ?', 'Gotham City', 'Metropolis', 'Star City', 'Central City'],
['cine', 'Dans quelle ville vivent les Simpson ?', 'Springfield', 'Shelbyville', 'Quahog', 'South Park'],
['cine', 'Qui porte l’Anneau jusqu’à la montagne du Destin dans « Le Seigneur des anneaux » ?', 'Frodon', 'Aragorn', 'Gandalf', 'Legolas'],
['art', 'Qui a peint « Guernica » ?', 'Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Henri Matisse'],
['art', 'Qui a écrit « L’Étranger » ?', 'Albert Camus', 'Jean-Paul Sartre', 'André Gide', 'André Malraux'],
['art', 'Qui a composé « Les Quatre Saisons » ?', 'Vivaldi', 'Mozart', 'Bach', 'Chopin'],
['art', 'Qui a sculpté « Le Penseur » ?', 'Auguste Rodin', 'Camille Claudel', 'Michel-Ange', 'Bartholdi'],
['art', 'À quel mouvement appartient le peintre Claude Monet ?', 'L’impressionnisme', 'Le cubisme', 'Le surréalisme', 'Le fauvisme'],
['art', 'Qui a écrit « Germinal » ?', 'Émile Zola', 'Honoré de Balzac', 'Guy de Maupassant', 'Gustave Flaubert'],
['nat', 'Quel est le plus grand félin du monde ?', 'Le tigre', 'Le lion', 'Le jaguar', 'Le léopard'],
['nat', 'Combien de compartiments compte l’estomac d’une vache ?', '4', '2', '3', '1'],
['nat', 'Quel oiseau est capable de voler en arrière ?', 'Le colibri', 'Le martinet', 'L’hirondelle', 'Le moineau'],
['nat', 'Quel mammifère terrestre a la plus longue gestation ?', 'L’éléphant', 'La girafe', 'Le rhinocéros', 'Le cheval'],
['div', 'Quelle est la monnaie de l’Inde ?', 'La roupie', 'Le dinar', 'Le baht', 'Le yuan'],
['div', 'Combien de cases compte un échiquier ?', '64', '48', '81', '100'],
['div', 'Quelle langue compte le plus de locuteurs natifs au monde ?', 'Le mandarin', 'L’anglais', 'L’espagnol', 'L’hindi'],
['div', 'Que vaut MCM en chiffres romains ?', '1900', '1100', '2100', '1400'],
['div', 'Quel pays a inventé le papier ?', 'La Chine', 'L’Égypte', 'La Grèce', 'L’Inde'],
['div', 'Quelle est la monnaie de la Suisse ?', 'Le franc suisse', 'L’euro', 'La couronne', 'Le mark'],
]);

add('img', 3, [
['cine', '🧑‍🚀🌽🕳️⏳', 'Quel film ?', 'Interstellar', 'Gravity', 'Seul sur Mars', 'Apollo 13'],
['cine', '💍🌋🧙‍♂️', 'Quel film ?', 'Le Seigneur des anneaux', 'Harry Potter', 'Narnia', 'Eragon'],
['art', '🕰️🐇🎩🍵', 'Quel livre ?', 'Alice au pays des merveilles', 'Peter Pan', 'Le Magicien d’Oz', 'Pinocchio'],
['geo', '🗿🌊🏝️', 'Quelle île ?', 'L’île de Pâques', 'Hawaï', 'Tahiti', 'Madagascar'],
['hist', '🚀🌕👨‍🚀🇺🇸', 'Quelle mission ?', 'Apollo 11', 'Spoutnik', 'Gemini 4', 'Artemis'],
['cine', '🦈🏖️🚤', 'Quel film ?', 'Les Dents de la mer', 'Free Willy', 'Le Monde de Nemo', 'Moby Dick'],
]);

add('txt', 3, [
['geo', 'Quelle est la capitale de l’Islande ?', ['Reykjavik']],
['geo', 'Quelle est la capitale du Canada ?', ['Ottawa']],
['geo', 'Quelle est la capitale de l’Australie ?', ['Canberra']],
['geo', 'Quel est le plus haut sommet des Alpes ?', ['Mont Blanc', 'Mont-Blanc']],
['sci', 'Quel est le symbole chimique du fer ?', ['Fe']],
['sci', 'Combien font 13 × 17 ?', ['221']],
['sci', 'Quelle est la racine carrée de 144 ?', ['12', 'douze']],
['sci', 'Quelle est la planète la plus éloignée du Soleil ?', ['Neptune']],
['hist', 'En quelle année est tombé le mur de Berlin ?', ['1989']],
['hist', 'Qui fut le premier président de la Ve République ? (nom)', ['De Gaulle', 'Charles de Gaulle', 'Gaulle']],
['art', 'Qui a écrit « Notre-Dame de Paris » ? (nom)', ['Victor Hugo', 'Hugo']],
['art', 'Quel peintre a réalisé « La Nuit étoilée » ? (nom)', ['Van Gogh', 'Vincent van Gogh']],
['art', 'Comment s’appelle le héros de « L’Odyssée » d’Homère ?', ['Ulysse']],
['sport', 'Combien de joueurs compte une équipe de rugby à XV sur le terrain ?', ['15', 'quinze']],
['sport', 'Quel pays a gagné l’Euro de football 2016 ?', ['Portugal']],
]);
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
