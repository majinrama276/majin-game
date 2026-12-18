// Majin Game · L'Intrus : grande liste de paires de mots, rangées par thèmes (18/12)
(function (P) {
const T = (s) => s.trim().split('\n').map(l => l.split('/').map(x => x.trim())).filter(x => x.length === 2 && x[0] && x[1]);
P.INTRUS_THEMES = {
  animaux: { n: 'Animaux', p: T(`
Chat / Chien
Lion / Tigre
Requin / Dauphin
Abeille / Guêpe
Papillon / Libellule
Cheval / Âne
Vache / Chèvre
Poule / Canard
Serpent / Lézard
Loup / Renard
Ours / Panda
Girafe / Zèbre
Éléphant / Rhinocéros
Singe / Gorille
Hibou / Chouette
Aigle / Faucon
Pingouin / Manchot
Crocodile / Alligator
Tortue / Escargot
Lapin / Lièvre
Souris / Rat
Hérisson / Porc-épic
Baleine / Orque
Pieuvre / Calamar
Crabe / Homard
Grenouille / Crapaud
Mouton / Lama
Cochon / Sanglier
Perroquet / Toucan
Kangourou / Koala
Fourmi / Termite
Moustique / Mouche
Écureuil / Castor
Guépard / Léopard
Chameau / Dromadaire
Flamant rose / Cigogne
Méduse / Étoile de mer
Hamster / Cochon d’Inde
Phoque / Otarie
Corbeau / Pie`) },
  nourriture: { n: 'Nourriture', p: T(`
Pizza / Burger
Café / Thé
Pomme / Poire
Croissant / Pain au chocolat
Banane / Mangue
Chocolat / Caramel
Fromage / Yaourt
Crêpe / Gaufre
Sushi / Maki
Kebab / Tacos
Frites / Chips
Glace / Sorbet
Jus d’orange / Limonade
Miel / Confiture
Sel / Poivre
Ketchup / Mayonnaise
Riz / Pâtes
Soupe / Salade
Couscous / Tajine
Lasagnes / Gratin
Fraise / Framboise
Citron / Orange
Pastèque / Melon
Cerise / Raisin
Donut / Muffin
Macaron / Meringue
Omelette / Œuf au plat
Steak / Poulet
Saumon / Thon
Carotte / Navet
Tomate / Poivron
Brocoli / Chou-fleur
Popcorn / Barbe à papa
Coca / Ice tea
Lait / Chocolat chaud
Nutella / Beurre de cacahuète
Raclette / Fondue
Baguette / Brioche
Tarte / Gâteau
Hot-dog / Sandwich
Ramen / Pho
Paella / Risotto`) },
  pays: { n: 'Pays et villes', p: T(`
Paris / Londres
Marseille / Lyon
Maroc / Algérie
Espagne / Portugal
New York / Los Angeles
Japon / Chine
Italie / Grèce
Brésil / Argentine
Canada / États-Unis
Allemagne / Autriche
Belgique / Suisse
Tunisie / Égypte
Dubaï / Qatar
Rome / Venise
Barcelone / Madrid
Tokyo / Séoul
Mexique / Colombie
Australie / Nouvelle-Zélande
Sénégal / Côte d’Ivoire
Russie / Ukraine
Inde / Pakistan
Turquie / Liban
Nice / Cannes
Bordeaux / Toulouse
Lille / Strasbourg
Amsterdam / Bruxelles
Miami / Las Vegas
Thaïlande / Vietnam
Islande / Norvège
Suède / Finlande
Pérou / Chili
Irlande / Écosse
Corse / Sardaigne
Hawaï / Tahiti
Istanbul / Athènes`) },
  sport: { n: 'Sport', p: T(`
Football / Rugby
Basket / Volley
Tennis / Badminton
Ski / Snowboard
Boxe / Karaté
Natation / Plongée
Course / Marathon
Judo / Lutte
Golf / Mini-golf
Handball / Water-polo
Cyclisme / VTT
Surf / Bodyboard
Escalade / Alpinisme
Patinage / Hockey
Formule 1 / Rallye
Ping-pong / Squash
Baseball / Cricket
Danse / Gymnastique
Arbitre / Entraîneur
Stade / Gymnase
Médaille / Coupe
Penalty / Coup franc
But / Panier
Skate / Roller
Équitation / Polo
Tir à l’arc / Fléchettes
Bowling / Pétanque
MMA / Catch
Yoga / Pilates
Musculation / Crossfit`) },
  cine: { n: 'Cinéma et séries', p: T(`
Netflix / Disney+
Harry Potter / Le Seigneur des anneaux
Star Wars / Star Trek
Batman / Superman
Spider-Man / Iron Man
Titanic / Avatar
La Casa de papel / Lupin
Stranger Things / Wednesday
Game of Thrones / Vikings
Les Simpson / Les Griffin
Shrek / L’Âge de glace
Le Roi lion / Le Livre de la jungle
La Reine des neiges / Raiponce
Toy Story / Cars
Avengers / X-Men
Joker / Le Pingouin
Breaking Bad / Narcos
Squid Game / Alice in Borderland
Friends / How I Met Your Mother
James Bond / Mission impossible
Pirates des Caraïbes / Indiana Jones
Jurassic Park / King Kong
Fast and Furious / Taxi
Astérix / Obélix
Dracula / Frankenstein
Pop-corn / Ticket de cinéma
Acteur / Réalisateur
Oscar / César
Comédie / Film d’horreur
Dessin animé / Manga`) },
  jeux: { n: 'Jeux vidéo', p: T(`
Mario / Sonic
Fortnite / Minecraft
PlayStation / Xbox
Manette / Clavier
Nintendo Switch / Game Boy
FIFA / PES
Call of Duty / Battlefield
GTA / Red Dead Redemption
Pokémon / Digimon
Zelda / Final Fantasy
Tetris / Pac-Man
League of Legends / Valorant
Roblox / Among Us
Clash Royale / Clash of Clans
Candy Crush / Subway Surfers
Rocket League / Fall Guys
Street Fighter / Tekken
Luigi / Wario
Pikachu / Évoli
Link / Kirby
Donkey Kong / Bowser
Twitch / YouTube Gaming
Casque gaming / Micro
Sauvegarde / Checkpoint
Boss / Monstre
Mode histoire / Multijoueur
Console / Ordinateur
Jeu de cartes / Jeu de société
Échecs / Dames
Monopoly / Scrabble`) },
  perso: { n: 'Personnalités', p: T(`
Zinédine Zidane / Thierry Henry
Kylian Mbappé / Neymar
Lionel Messi / Cristiano Ronaldo
Michael Jackson / Elvis Presley
Beyoncé / Rihanna
Booba / Kaaris
Jul / Soprano
Aya Nakamura / Angèle
Omar Sy / Jamel Debbouze
Napoléon / Louis XIV
Einstein / Newton
Elon Musk / Bill Gates
Steve Jobs / Mark Zuckerberg
Mozart / Beethoven
Picasso / Van Gogh
Usain Bolt / Teddy Riner
Mohamed Ali / Mike Tyson
Tony Parker / LeBron James
Eminem / 50 Cent
Drake / The Weeknd
Shakira / Jennifer Lopez
Squeezie / Inoxtag
Charlie Chaplin / Mr Bean
Victor Hugo / Molière
Jules César / Cléopâtre
Marie Curie / Simone Veil
Messi / Maradona
Gims / Dadju
Stromae / Orelsan
Brad Pitt / Leonardo DiCaprio`) },
  objets: { n: 'Objets du quotidien', p: T(`
Fourchette / Cuillère
Téléphone / Tablette
Lit / Canapé
Douche / Baignoire
Frigo / Congélateur
Four / Micro-ondes
Lampe / Bougie
Fenêtre / Porte
Stylo / Crayon
Cahier / Classeur
Ciseaux / Couteau
Clé / Cadenas
Montre / Horloge
Sac à dos / Valise
Lunettes / Lentilles
Chapeau / Casquette
Chaussette / Chaussure
Pyjama / Peignoir
Parapluie / Imperméable
Brosse à dents / Peigne
Savon / Shampoing
Oreiller / Couette
Télécommande / Manette
Chaise / Tabouret
Tasse / Verre
Assiette / Bol
Aspirateur / Balai
Miroir / Vitre
Écharpe / Bonnet
Gant / Moufle
Ceinture / Bretelles
Casque audio / Écouteurs
Chargeur / Batterie externe
Bouteille / Gourde
Poubelle / Carton`) },
  metiers: { n: 'Métiers', p: T(`
Docteur / Infirmier
Boulanger / Pâtissier
Pompier / Policier
Professeur / Directeur
Chanteur / Danseur
Président / Roi
Magicien / Clown
Pilote / Hôtesse de l’air
Cuisinier / Serveur
Avocat / Juge
Dentiste / Opticien
Plombier / Électricien
Coiffeur / Barbier
Journaliste / Présentateur
Footballeur / Basketteur
Vétérinaire / Éleveur
Architecte / Maçon
Facteur / Livreur
Caissier / Vendeur
Pharmacien / Chimiste
Astronaute / Pilote de chasse
Agriculteur / Jardinier
Peintre / Sculpteur
Youtubeur / Streamer
Militaire / Garde du corps
Boucher / Poissonnier
Chauffeur de taxi / Chauffeur de bus
Mécanicien / Carrossier
Banquier / Comptable
Photographe / Caméraman`) },
  nature: { n: 'Nature', p: T(`
Soleil / Lune
Montagne / Colline
Neige / Glace
Mer / Océan
Pluie / Orage
Forêt / Jungle
Désert / Savane
Rivière / Lac
Volcan / Geyser
Plage / Falaise
Arbre / Buisson
Rose / Tulipe
Sapin / Palmier
Arc-en-ciel / Aurore boréale
Étoile / Planète
Tornade / Ouragan
Nuage / Brouillard
Cascade / Fontaine
Grotte / Tunnel
Île / Presqu’île
Sable / Gravier
Feuille / Pétale
Champignon / Mousse
Éclair / Tonnerre
Printemps / Été
Automne / Hiver
Lever de soleil / Coucher de soleil
Coquillage / Galet
Marée / Vague
Tremblement de terre / Tsunami`) },
  marques: { n: 'Marques', p: T(`
Nike / Adidas
Coca-Cola / Pepsi
McDonald’s / Burger King
Apple / Samsung
Instagram / TikTok
Netflix / YouTube
Snapchat / WhatsApp
Amazon / Zalando
Ikea / Conforama
Lacoste / Ralph Lauren
Puma / Reebok
Zara / H&M
Carrefour / Leclerc
Renault / Peugeot
Ferrari / Lamborghini
Mercedes / BMW
Tesla / Porsche
KFC / Popeyes
Starbucks / Costa Coffee
Google / Bing
Spotify / Deezer
Uber / Bolt
Lego / Playmobil
Haribo / Kinder
Nutella / Kinder Bueno
Red Bull / Monster
Gucci / Louis Vuitton
Air France / Ryanair
Sony / Nintendo
Rolex / Casio`) },
  culture: { n: 'Culture générale', p: T(`
Château / Palais
Pirate / Corsaire
Prison / Commissariat
Mariage / Anniversaire
Noël / Nouvel An
Vampire / Zombie
Sorcière / Fée
Robot / Cyborg
Fusée / Satellite
Hôpital / Pharmacie
École / Université
Rêve / Cauchemar
Fantôme / Esprit
Ange / Démon
Dragon / Dinosaure
Licorne / Pégase
Trésor / Coffre-fort
Halloween / Carnaval
Vacances / Week-end
Camping / Hôtel
Restaurant / Fast-food
Banque / Distributeur
Piano / Orgue
Rap / Rock
Guitare / Violon
Livre / Magazine
Cinéma / Théâtre
Musée / Galerie
Pyramide / Sphinx
Tour Eiffel / Arc de triomphe
Chevalier / Samouraï
Roi / Empereur
Révolution / Guerre
Ramadan / Aïd
Bibliothèque / Librairie
Mathématiques / Physique
Histoire / Géographie
Train / Métro
Avion / Hélicoptère
Voiture / Moto
Bateau / Sous-marin
Taxi / Bus
Vélo / Trottinette
Wi-Fi / Bluetooth
Email / SMS`) },
};
})(typeof module !== 'undefined' && module.exports ? require('./party.js') : window.MajinParty);
