// Majin Game · Quiz : catégories à thème (Football, Pokémon, Mangas) et questions en plus
(function (P) {
Object.assign(P.QUIZ_CATS, { foot: 'Football uniquement', poke: 'Pokémon uniquement', manga: 'Mangas et animés' });
// q = [catégorie, question, bonne réponse, 3 mauvaises] ; t = [catégorie, question, [réponses acceptées]]
const Q = (l, list) => list.forEach(q => { P.QUIZ.push(q); P.QUIZ_LV.qcm.push(l); });
const T = (l, list) => list.forEach(q => { P.QUIZ_TXT.push(q); P.QUIZ_LV.txt.push(l); });

// ---------- Football ----------
Q(1, [
['foot', 'Combien de joueurs compte une équipe sur le terrain ?', '11', '10', '12', '9'],
['foot', 'Quel pays a gagné la Coupe du monde 2018 ?', 'La France', 'La Croatie', 'La Belgique', 'Le Brésil'],
['foot', 'Quel pays a gagné la Coupe du monde 2022 ?', 'L’Argentine', 'La France', 'Le Maroc', 'La Croatie'],
['foot', 'Combien de temps dure un match, hors temps additionnel ?', '90 minutes', '80 minutes', '100 minutes', '60 minutes'],
['foot', 'Quel club joue au Parc des Princes ?', 'Le Paris Saint-Germain', 'L’Olympique de Marseille', 'L’Olympique lyonnais', 'Le Stade rennais'],
['foot', 'Que veut dire « OM » ?', 'Olympique de Marseille', 'Olympique de Monaco', 'Olympique de Montpellier', 'Ostende Mouscron'],
['foot', 'Quel pays a gagné le plus de Coupes du monde ?', 'Le Brésil', 'L’Allemagne', 'L’Italie', 'L’Argentine'],
['foot', 'Quelle carte l’arbitre montre-t-il pour exclure un joueur ?', 'Rouge', 'Jaune', 'Verte', 'Blanche'],
['foot', 'Quel joueur est surnommé CR7 ?', 'Cristiano Ronaldo', 'Ronaldinho', 'Ronaldo Nazário', 'Rafael Leão'],
['foot', 'De quelle nationalité est Lionel Messi ?', 'Argentine', 'Espagnole', 'Uruguayenne', 'Brésilienne'],
['foot', 'Dans quel stade joue le Real Madrid ?', 'Le Santiago Bernabéu', 'Le Camp Nou', 'Le Wanda Metropolitano', 'San Siro'],
['foot', 'Quel club joue au Camp Nou ?', 'Le FC Barcelone', 'Le Real Madrid', 'Valence', 'Séville'],
['foot', 'Quel est le surnom de l’équipe de France ?', 'Les Bleus', 'Les Coqs', 'Les Tricolores du Sud', 'Les Gaulois'],
['foot', 'Comment s’appelle le championnat de France de première division ?', 'La Ligue 1', 'La Liga', 'La Serie A', 'La Premier League'],
['foot', 'Quel joueur peut toucher le ballon avec les mains dans sa surface ?', 'Le gardien', 'Le capitaine', 'Le libéro', 'L’arrière droit'],
]);
Q(2, [
['foot', 'En quelle année la France a-t-elle gagné sa première Coupe du monde ?', '1998', '2002', '1986', '2006'],
['foot', 'Qui a marqué deux buts de la tête en finale de la Coupe du monde 1998 ?', 'Zinédine Zidane', 'Thierry Henry', 'Emmanuel Petit', 'Lilian Thuram'],
['foot', 'Quel pays a organisé la Coupe du monde 2022 ?', 'Le Qatar', 'La Russie', 'L’Arabie saoudite', 'Les Émirats arabes unis'],
['foot', 'Quels pays organisent la Coupe du monde 2026 ?', 'États-Unis, Canada et Mexique', 'Espagne, Portugal et Maroc', 'Brésil et Argentine', 'Angleterre et Irlande'],
['foot', 'Quel club a remporté le plus de Ligues des champions ?', 'Le Real Madrid', 'Le Milan AC', 'Le Bayern Munich', 'Liverpool'],
['foot', 'Quel club anglais est surnommé les « Red Devils » ?', 'Manchester United', 'Liverpool', 'Arsenal', 'Manchester City'],
['foot', 'Quel club joue à Anfield ?', 'Liverpool', 'Everton', 'Chelsea', 'Tottenham'],
['foot', 'Quel est le surnom de l’équipe du Maroc ?', 'Les Lions de l’Atlas', 'Les Fennecs', 'Les Aigles de Carthage', 'Les Pharaons'],
['foot', 'Quel est le surnom de l’équipe d’Algérie ?', 'Les Fennecs', 'Les Lions de l’Atlas', 'Les Éléphants', 'Les Lions de la Teranga'],
['foot', 'Jusqu’où le Maroc est-il allé à la Coupe du monde 2022 ?', 'En demi-finale', 'En quart de finale', 'En finale', 'En huitième de finale'],
['foot', 'Quel entraîneur a mené la France au titre mondial en 2018 ?', 'Didier Deschamps', 'Laurent Blanc', 'Zinédine Zidane', 'Raymond Domenech'],
['foot', 'Quel gardien était capitaine de la France championne du monde 2018 ?', 'Hugo Lloris', 'Steve Mandanda', 'Fabien Barthez', 'Mike Maignan'],
['foot', 'Dans quel stade joue le Bayern Munich ?', 'L’Allianz Arena', 'Le Signal Iduna Park', 'L’Olympiastadion', 'La Veltins-Arena'],
['foot', 'À combien de mètres du but se tire un penalty ?', '11 mètres', '9 mètres', '16,5 mètres', '7 mètres'],
['foot', 'Quelle compétition réunit les meilleurs clubs d’Europe ?', 'La Ligue des champions', 'La Ligue Europa', 'La Copa América', 'La Coupe des confédérations'],
['foot', 'Quel joueur a remporté le plus de Ballons d’or ?', 'Lionel Messi', 'Cristiano Ronaldo', 'Michel Platini', 'Johan Cruyff'],
['foot', 'Quel joueur brésilien est surnommé « le Roi » ?', 'Pelé', 'Ronaldinho', 'Zico', 'Garrincha'],
['foot', 'Qui a marqué le but de la « main de Dieu » en 1986 ?', 'Diego Maradona', 'Pelé', 'Gabriel Batistuta', 'Mario Kempes'],
]);
Q(3, [
['foot', 'Quel pays a gagné l’Euro 2016, en finale contre la France ?', 'Le Portugal', 'L’Allemagne', 'L’Italie', 'L’Espagne'],
['foot', 'Quel pays a gagné l’Euro 2024 ?', 'L’Espagne', 'L’Angleterre', 'La France', 'L’Italie'],
['foot', 'Quel pays a gagné la toute première Coupe du monde, en 1930 ?', 'L’Uruguay', 'L’Argentine', 'Le Brésil', 'L’Italie'],
['foot', 'Qui est le meilleur buteur de l’histoire de la Coupe du monde ?', 'Miroslav Klose', 'Ronaldo Nazário', 'Just Fontaine', 'Lionel Messi'],
['foot', 'Combien de buts Just Fontaine a-t-il marqués à la Coupe du monde 1958 ?', '13', '10', '9', '15'],
['foot', 'Qui a marqué un triplé en finale de la Coupe du monde 2022 ?', 'Kylian Mbappé', 'Lionel Messi', 'Olivier Giroud', 'Julián Álvarez'],
['foot', 'Quel club français a gagné la Ligue des champions en 1993 ?', 'L’Olympique de Marseille', 'Le Paris Saint-Germain', 'L’AS Monaco', 'Les Girondins de Bordeaux'],
['foot', 'Quel pays a gagné la Coupe d’Afrique des nations 2021 (jouée en 2022) ?', 'Le Sénégal', 'L’Égypte', 'Le Cameroun', 'L’Algérie'],
['foot', 'Quel pays a gagné la Coupe d’Afrique des nations 2023 (jouée en 2024) ?', 'La Côte d’Ivoire', 'Le Nigeria', 'Le Maroc', 'L’Afrique du Sud'],
['foot', 'Quel joueur détient le record de buts en sélection masculine ?', 'Cristiano Ronaldo', 'Ali Daei', 'Lionel Messi', 'Pelé'],
]);
T(1, [
['foot', 'Quel pays a gagné la Coupe du monde 2018 ?', ['France']],
['foot', 'Combien de joueurs compte une équipe sur le terrain ?', ['11', 'onze']],
['foot', 'Quel club joue au Parc des Princes ?', ['PSG', 'Paris Saint-Germain', 'Paris SG', 'Paris']],
['foot', 'De quel pays vient Lionel Messi ?', ['Argentine']],
['foot', 'Quelle couleur de carton exclut un joueur ?', ['Rouge', 'Carton rouge']],
]);
T(2, [
['foot', 'Quel pays a organisé la Coupe du monde 2022 ?', ['Qatar']],
['foot', 'Qui était l’entraîneur de la France championne du monde 2018 ?', ['Didier Deschamps', 'Deschamps']],
['foot', 'Qui a gagné le plus de Ballons d’or ?', ['Lionel Messi', 'Messi']],
['foot', 'Qui a marqué le but de la « main de Dieu » ?', ['Diego Maradona', 'Maradona']],
['foot', 'Quel club joue au Camp Nou ?', ['FC Barcelone', 'Barcelone', 'Barça', 'Barca']],
['foot', 'De quel pays était Pelé ?', ['Brésil']],
]);
T(3, [
['foot', 'Quel pays a gagné la première Coupe du monde en 1930 ?', ['Uruguay']],
['foot', 'Qui est le meilleur buteur de l’histoire de la Coupe du monde ?', ['Miroslav Klose', 'Klose']],
['foot', 'Quel pays a battu la France en finale de l’Euro 2016 ?', ['Portugal']],
]);

// ---------- Pokémon (questions seulement, aucune image) ----------
Q(1, [
['poke', 'Quel Pokémon est la mascotte de la série ?', 'Pikachu', 'Évoli', 'Rondoudou', 'Miaouss'],
['poke', 'De quel type est Pikachu ?', 'Électrik', 'Feu', 'Normal', 'Fée'],
['poke', 'Comment s’appelle le héros du dessin animé Pokémon en français ?', 'Sacha', 'Pierre', 'Régis', 'Olga'],
['poke', 'Parmi les Pokémon de départ de Kanto, lequel est de type Feu ?', 'Salamèche', 'Bulbizarre', 'Carapuce', 'Germignon'],
['poke', 'Parmi les Pokémon de départ de Kanto, lequel est de type Eau ?', 'Carapuce', 'Psykokwak', 'Ptitard', 'Magicarpe'],
['poke', 'Avec quel objet capture-t-on les Pokémon ?', 'La Poké Ball', 'Le Pokédex', 'La Poké Flûte', 'Le Pokématos'],
['poke', 'Comment s’appelle l’encyclopédie électronique des Pokémon ?', 'Le Pokédex', 'Le Pokégear', 'La Poké Ball', 'Le Poké Radar'],
['poke', 'Quel Pokémon rose chante pour endormir ceux qui l’écoutent ?', 'Rondoudou', 'Mélofée', 'Leveinard', 'Ronflex'],
['poke', 'Quel Pokémon parle et accompagne Jessie et James de la Team Rocket ?', 'Miaouss', 'Abo', 'Smogo', 'Sabelette'],
['poke', 'Quel énorme Pokémon dort souvent en bloquant le passage ?', 'Ronflex', 'Lokhlass', 'Onix', 'Rhinoféros'],
['poke', 'En quoi évolue Magicarpe ?', 'Léviator', 'Lokhlass', 'Hypocéan', 'Tentacruel'],
['poke', 'Quel Pokémon peut évoluer en Aquali, Voltali ou Pyroli ?', 'Évoli', 'Pichu', 'Goupix', 'Caninos'],
['poke', 'En quoi évolue Pikachu ?', 'Raichu', 'Pichu', 'Électhor', 'Élektek'],
['poke', 'Quelle est la dernière évolution de Salamèche ?', 'Dracaufeu', 'Reptincel', 'Dracolosse', 'Arcanin'],
['poke', 'Quelle est la dernière évolution de Carapuce ?', 'Tortank', 'Carabaffe', 'Lokhlass', 'Tartard'],
['poke', 'Quelle est la dernière évolution de Bulbizarre ?', 'Florizarre', 'Herbizarre', 'Rafflesia', 'Empiflor'],
['poke', 'Quel jeu sorti en 2016 fait chercher des Pokémon dans la vraie rue avec son téléphone ?', 'Pokémon GO', 'Pokémon Snap', 'Pokémon Café', 'Pokémon Sleep'],
]);
Q(2, [
['poke', 'Quel type est super efficace contre le type Eau ?', 'Plante', 'Feu', 'Roche', 'Acier'],
['poke', 'Quel type est super efficace contre le type Feu ?', 'Eau', 'Plante', 'Glace', 'Insecte'],
['poke', 'Quel type n’est pas touché par les attaques de type Normal ?', 'Spectre', 'Psy', 'Ténèbres', 'Acier'],
['poke', 'Quel Pokémon porte le numéro 1 du Pokédex national ?', 'Bulbizarre', 'Pikachu', 'Mew', 'Salamèche'],
['poke', 'Quel Pokémon légendaire a été créé par des scientifiques à partir de Mew ?', 'Mewtwo', 'Lugia', 'Celebi', 'Deoxys'],
['poke', 'Quel Pokémon est la pré-évolution de Pikachu ?', 'Pichu', 'Pachirisu', 'Togepi', 'Mimitoss'],
['poke', 'Dans quelle région se déroulent les tout premiers jeux Pokémon ?', 'Kanto', 'Johto', 'Hoenn', 'Sinnoh'],
['poke', 'Comment s’appelle le professeur Pokémon de Kanto ?', 'Le professeur Chen', 'Le professeur Orme', 'Le professeur Seko', 'Le professeur Sorbier'],
['poke', 'Dans quelle région se déroulent Pokémon Or et Argent ?', 'Johto', 'Kanto', 'Hoenn', 'Kalos'],
['poke', 'Quel Pokémon légendaire est sur la jaquette de Pokémon Or ?', 'Ho-Oh', 'Lugia', 'Entei', 'Suicune'],
['poke', 'Quel Pokémon légendaire est sur la jaquette de Pokémon Argent ?', 'Lugia', 'Ho-Oh', 'Raikou', 'Celebi'],
['poke', 'De quelle ville vient Sacha ?', 'Bourg Palette', 'Jadielle', 'Azuria', 'Carmin sur Mer'],
['poke', 'Combien de badges faut-il pour défier la Ligue Pokémon dans les jeux classiques ?', '8', '6', '10', '12'],
['poke', 'Sur quelle console sont sortis les premiers jeux Pokémon ?', 'La Game Boy', 'La Nintendo 64', 'La Super Nintendo', 'La Game Boy Advance'],
['poke', 'Combien de Pokémon compte la première génération ?', '151', '150', '251', '100'],
['poke', 'Quel Pokémon violet, sans forme fixe, peut se transformer avec la capacité Morphing ?', 'Métamorph', 'Ectoplasma', 'Smogogo', 'Tadmorv'],
['poke', 'Quel est le type de Ronflex ?', 'Normal', 'Combat', 'Sol', 'Roche'],
['poke', 'Quel est l’oiseau légendaire de type Feu de Kanto ?', 'Sulfura', 'Artikodin', 'Électhor', 'Ho-Oh'],
['poke', 'Quelle championne d’arène d’Azuria utilise des Pokémon Eau ?', 'Ondine', 'Erika', 'Morgane', 'Jeannine'],
['poke', 'Quel champion d’Argenta utilise Onix ?', 'Pierre', 'Major Bob', 'Auguste', 'Koga'],
]);
Q(3, [
['poke', 'Combien existe-t-il de types depuis l’arrivée du type Fée ?', '18', '17', '16', '20'],
['poke', 'Dans quels jeux le type Fée est-il apparu ?', 'Pokémon X et Y', 'Pokémon Noir et Blanc', 'Pokémon Diamant et Perle', 'Pokémon Soleil et Lune'],
['poke', 'Quel numéro porte Mew dans le Pokédex national ?', '151', '150', '152', '100'],
['poke', 'Quel Pokémon légendaire des océans s’oppose à Groudon ?', 'Kyogre', 'Rayquaza', 'Palkia', 'Lugia'],
['poke', 'Dans quelle région se déroulent Pokémon Écarlate et Violet ?', 'Paldea', 'Galar', 'Alola', 'Kalos'],
['poke', 'Dans quelle région se déroulent Pokémon Épée et Bouclier ?', 'Galar', 'Paldea', 'Unys', 'Kalos'],
['poke', 'Dans quelle région se déroulent Pokémon Soleil et Lune ?', 'Alola', 'Hoenn', 'Galar', 'Sinnoh'],
['poke', 'Dans quelle région se déroulent Pokémon X et Y ?', 'Kalos', 'Unys', 'Alola', 'Johto'],
['poke', 'Quels sont les types d’Ectoplasma ?', 'Spectre et Poison', 'Spectre et Ténèbres', 'Poison et Psy', 'Spectre seul'],
['poke', 'Quels sont les types de Dracolosse ?', 'Dragon et Vol', 'Dragon seul', 'Dragon et Eau', 'Normal et Vol'],
['poke', 'En quelle année les premiers jeux Pokémon sont-ils sortis au Japon ?', '1996', '1999', '1994', '1998'],
['poke', 'Quel Pokémon dragon vert vit dans la couche d’ozone et calme Groudon et Kyogre ?', 'Rayquaza', 'Dialga', 'Giratina', 'Latios'],
]);
T(1, [
['poke', 'Quel est le Pokémon de Sacha ?', ['Pikachu']],
['poke', 'En quoi évolue Pikachu ?', ['Raichu']],
['poke', 'Comment s’appelle l’encyclopédie des Pokémon ?', ['Pokédex', 'Pokedex']],
['poke', 'Quelle est la dernière évolution de Salamèche ?', ['Dracaufeu']],
['poke', 'Quel Pokémon chat accompagne la Team Rocket ?', ['Miaouss']],
]);
T(2, [
['poke', 'Dans quelle région se déroulent les premiers jeux Pokémon ?', ['Kanto']],
['poke', 'Quel Pokémon porte le numéro 1 du Pokédex ?', ['Bulbizarre']],
['poke', 'Quelle est la dernière évolution de Carapuce ?', ['Tortank']],
['poke', 'Comment s’appelle le professeur de Kanto ?', ['Chen', 'Professeur Chen']],
['poke', 'Quel Pokémon évolue en Léviator ?', ['Magicarpe']],
['poke', 'Combien de Pokémon compte la première génération ?', ['151']],
]);
T(3, [
['poke', 'Quel Pokémon numéro 150 a été créé par des scientifiques ?', ['Mewtwo']],
['poke', 'De quelle ville vient Sacha ?', ['Bourg Palette']],
['poke', 'Combien existe-t-il de types de Pokémon aujourd’hui ?', ['18', 'dix-huit']],
]);

// ---------- Mangas et animés ----------
Q(1, [
['manga', 'Qui est le héros de One Piece ?', 'Monkey D. Luffy', 'Roronoa Zoro', 'Naruto Uzumaki', 'Son Goku'],
['manga', 'Quel est le rêve de Naruto ?', 'Devenir Hokage', 'Devenir roi des pirates', 'Devenir chasseur', 'Devenir le plus grand samouraï'],
['manga', 'Qui est le héros de Dragon Ball ?', 'Son Goku', 'Vegeta', 'Krilin', 'Piccolo'],
['manga', 'Combien de boules de cristal faut-il réunir dans Dragon Ball ?', '7', '5', '9', '12'],
['manga', 'De quel pays viennent les mangas ?', 'Le Japon', 'La Chine', 'La Corée du Sud', 'La Thaïlande'],
['manga', 'Dans quel sens se lit un manga traditionnel ?', 'De droite à gauche', 'De gauche à droite', 'De bas en haut', 'En colonnes de gauche'],
['manga', 'Quel pouvoir le fruit du démon donne-t-il à Luffy ?', 'Un corps élastique', 'Voler', 'Cracher du feu', 'Devenir invisible'],
['manga', 'Quel est le grand rival et ami de Naruto ?', 'Sasuke', 'Kakashi', 'Gaara', 'Rock Lee'],
['manga', 'Qui est le héros de Demon Slayer ?', 'Tanjiro Kamado', 'Zenitsu Agatsuma', 'Inosuke', 'Giyu Tomioka'],
['manga', 'Comment s’appelle la sœur de Tanjiro, devenue démon ?', 'Nezuko', 'Kanao', 'Shinobu', 'Mitsuri'],
['manga', 'Quel studio a créé Mon voisin Totoro ?', 'Le studio Ghibli', 'Toei Animation', 'Pixar', 'Madhouse'],
['manga', 'Quel sabreur fait partie de l’équipage de Luffy ?', 'Roronoa Zoro', 'Kenshin', 'Itachi', 'Livaï'],
]);
Q(2, [
['manga', 'Qui a créé Dragon Ball ?', 'Akira Toriyama', 'Eiichiro Oda', 'Masashi Kishimoto', 'Hayao Miyazaki'],
['manga', 'Qui est l’auteur de One Piece ?', 'Eiichiro Oda', 'Akira Toriyama', 'Tite Kubo', 'Hajime Isayama'],
['manga', 'Qui a créé Naruto ?', 'Masashi Kishimoto', 'Eiichiro Oda', 'Yoshihiro Togashi', 'Kohei Horikoshi'],
['manga', 'À quel peuple guerrier appartient Son Goku ?', 'Les Saiyans', 'Les Namekiens', 'Les Ninjas', 'Les Titans'],
['manga', 'Qui est le héros de Death Note ?', 'Light Yagami', 'L', 'Ryuk', 'Near'],
['manga', 'Qui est le héros de L’Attaque des Titans ?', 'Eren Jäger', 'Armin Arlert', 'Livaï', 'Reiner'],
['manga', 'Qui est le héros de My Hero Academia ?', 'Izuku Midoriya', 'Katsuki Bakugo', 'Shoto Todoroki', 'All Might'],
['manga', 'Qui est le héros de Jujutsu Kaisen ?', 'Yuji Itadori', 'Satoru Gojo', 'Megumi Fushiguro', 'Sukuna'],
['manga', 'Qui a réalisé Le Voyage de Chihiro ?', 'Hayao Miyazaki', 'Isao Takahata', 'Makoto Shinkai', 'Mamoru Hosoda'],
['manga', 'Sous quel nom le manga Captain Tsubasa est-il connu en France ?', 'Olive et Tom', 'Les Champions', 'Ballon d’or', 'Foot 2 rue'],
['manga', 'Qui est le héros de Hunter × Hunter ?', 'Gon', 'Killua', 'Kurapika', 'Leorio'],
['manga', 'Comment s’appelle le démon renard à neuf queues dans Naruto ?', 'Kyûbi', 'Shukaku', 'Gyûki', 'Matatabi'],
]);
Q(3, [
['manga', 'Quel film de Miyazaki a gagné l’Oscar du meilleur film d’animation ?', 'Le Voyage de Chihiro', 'Princesse Mononoké', 'Le Château ambulant', 'Ponyo sur la falaise'],
['manga', 'Qui est l’auteur de L’Attaque des Titans ?', 'Hajime Isayama', 'Tite Kubo', 'Gege Akutami', 'Koyoharu Gotouge'],
['manga', 'Qui est l’autrice de Demon Slayer ?', 'Koyoharu Gotouge', 'Rumiko Takahashi', 'Naoko Takeuchi', 'Hiromu Arakawa'],
['manga', 'Quel est le nom du vaisseau de l’équipage de Luffy après le Vogue Merry ?', 'Le Thousand Sunny', 'Le Red Force', 'Le Moby Dick', 'L’Oro Jackson'],
['manga', 'Comment s’appelle le dieu de la mort qui laisse tomber le Death Note ?', 'Ryuk', 'Rem', 'Sidoh', 'Gelus'],
]);
T(1, [
['manga', 'Qui est le héros de One Piece ?', ['Luffy', 'Monkey D. Luffy']],
['manga', 'Qui est le héros de Dragon Ball ?', ['Goku', 'Son Goku', 'Sangoku']],
['manga', 'Quel est le rival de Naruto ?', ['Sasuke', 'Sasuke Uchiha']],
]);
T(2, [
['manga', 'Qui a créé Dragon Ball ?', ['Akira Toriyama', 'Toriyama']],
['manga', 'Qui est le héros de Death Note ?', ['Light', 'Light Yagami']],
['manga', 'Quel studio a créé Mon voisin Totoro ?', ['Ghibli', 'Studio Ghibli']],
['manga', 'Qui est le héros de Demon Slayer ?', ['Tanjiro', 'Tanjiro Kamado']],
]);

// ---------- Questions en plus pour les autres thèmes ----------
Q(1, [
['geo', 'Quelle est la capitale de la Tunisie ?', 'Tunis', 'Sfax', 'Sousse', 'Bizerte'],
['geo', 'Quelle est la capitale du Sénégal ?', 'Dakar', 'Saint-Louis', 'Thiès', 'Bamako'],
['geo', 'Sur quel continent se trouve l’Égypte ?', 'L’Afrique', 'L’Asie', 'L’Europe', 'L’Océanie'],
['geo', 'Quelle est la capitale du Royaume-Uni ?', 'Londres', 'Manchester', 'Édimbourg', 'Dublin'],
['hist', 'Qui était le premier homme à marcher sur la Lune ?', 'Neil Armstrong', 'Buzz Aldrin', 'Youri Gagarine', 'Thomas Pesquet'],
['hist', 'Quel peuple a construit les pyramides de Gizeh ?', 'Les Égyptiens', 'Les Romains', 'Les Grecs', 'Les Mayas'],
['hist', 'Quel mur est tombé en 1989 ?', 'Le mur de Berlin', 'La Grande Muraille', 'Le mur d’Hadrien', 'Le mur des Lamentations'],
['sci', 'Quelle est la planète la plus proche du Soleil ?', 'Mercure', 'Vénus', 'Mars', 'La Terre'],
['sci', 'Quel gaz les plantes rejettent-elles le jour ?', 'L’oxygène', 'Le gaz carbonique', 'L’azote', 'L’hélium'],
['sci', 'Combien d’os a environ un adulte ?', '206', '150', '312', '98'],
['cine', 'Comment s’appelle le cow-boy de Toy Story ?', 'Woody', 'Buzz', 'Jessie', 'Rex'],
['cine', 'Quel plombier moustachu est la mascotte de Nintendo ?', 'Mario', 'Luigi', 'Wario', 'Link'],
['art', 'Qui a peint La Joconde ?', 'Léonard de Vinci', 'Michel-Ange', 'Raphaël', 'Picasso'],
['div', 'Combien de côtés a un hexagone ?', '6', '5', '7', '8'],
]);
Q(2, [
['geo', 'Quel fleuve traverse Le Caire ?', 'Le Nil', 'Le Congo', 'Le Niger', 'L’Euphrate'],
['geo', 'Quelle est la capitale de la Corée du Sud ?', 'Séoul', 'Busan', 'Pyongyang', 'Incheon'],
['geo', 'Quel est le plus haut sommet des Alpes ?', 'Le mont Blanc', 'Le Cervin', 'Le mont Rose', 'La Barre des Écrins'],
['hist', 'Quel pharaon est célèbre pour son tombeau retrouvé presque intact en 1922 ?', 'Toutânkhamon', 'Ramsès II', 'Khéops', 'Akhenaton'],
['hist', 'Qui était le premier président des États-Unis ?', 'George Washington', 'Abraham Lincoln', 'Thomas Jefferson', 'John Adams'],
['sci', 'Quel est le symbole chimique du fer ?', 'Fe', 'Fr', 'F', 'Ir'],
['sci', 'Quel organe filtre le sang pour fabriquer l’urine ?', 'Les reins', 'Le foie', 'Le cœur', 'Les poumons'],
['nat', 'Combien de cœurs a une pieuvre ?', '3', '1', '2', '8'],
['nat', 'Quel oiseau ne peut pas voler mais nage très bien ?', 'Le manchot', 'Le flamant rose', 'Le pélican', 'Le cormoran'],
['cine', 'Dans quel jeu vidéo construit-on avec des blocs dans un monde ouvert ?', 'Minecraft', 'Fortnite', 'Tetris', 'Roblox'],
['cine', 'Quel personnage de jeu vidéo est un hérisson bleu ?', 'Sonic', 'Crash', 'Spyro', 'Knuckles'],
['art', 'Quel compositeur était sourd à la fin de sa vie ?', 'Beethoven', 'Mozart', 'Bach', 'Chopin'],
]);
T(1, [
['sci', 'Quelle planète est surnommée la planète rouge ?', ['Mars']],
['nat', 'Quel animal est le roi de la savane ?', ['Lion', 'Le lion']],
['cine', 'Quel est le frère de Mario ?', ['Luigi']],
]);
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
// Mangas : photos libres de droits (auteurs et lieux réels, via Wikimédia Commons), jamais d'images d'animés
(function (P) {
const add = (l, list) => list.forEach(q => { P.QUIZ_PHOTO.push(q); P.QUIZ_LV.photo.push(l); });
add(1, [
['manga', 'Hayao Miyazaki', 'Qui est ce réalisateur de films d’animation japonais ?', ['Hayao Miyazaki', 'Miyazaki']],
['manga', 'Akira Toriyama', 'Qui est ce mangaka, créateur de Dragon Ball ?', ['Akira Toriyama', 'Toriyama']],
['manga', 'Akihabara', 'Quel quartier de Tokyo, paradis des mangas et des jeux vidéo, voit-on ici ?', ['Akihabara']],
]);
add(2, [
['manga', 'Eiichirō Oda', 'Qui est ce mangaka ?', ['Eiichiro Oda', 'Eiichirō Oda', 'Oda']],
['manga', 'Masashi Kishimoto', 'Qui est ce mangaka ?', ['Masashi Kishimoto', 'Kishimoto']],
['manga', 'Musée Ghibli', 'Quel musée consacré à un célèbre studio d’animation voit-on ici ?', ['Musée Ghibli', 'Ghibli', 'Studio Ghibli']],
]);
add(3, [
['manga', 'Osamu Tezuka', 'Qui est ce mangaka surnommé « le dieu du manga » ?', ['Osamu Tezuka', 'Tezuka']],
['manga', 'Isao Takahata', 'Qui est ce réalisateur, cofondateur du studio Ghibli ?', ['Isao Takahata', 'Takahata']],
]);
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
