# La Quête du Bâtisseur : mode d'emploi pour Claude

Ce dépôt héberge un jeu de rôle en pixels, servi par GitHub Pages :
https://freedomlyforx-glitch.github.io/quete-batisseur/

Le joueur l'a installé sur son téléphone. Dans ce jeu, chaque monstre est une action à faire dans la vraie vie. Le joueur raconte dans sa conversation avec Claude ce qu'il a fait, et Claude met le jeu à jour en modifiant le fichier `sage.json`, puis en l'envoyant ici.

## Règles

- **Ce dépôt est public.** N'y écris jamais rien de personnel sur le joueur (nom de famille, âge, ville, métier, état d'esprit, difficultés, chiffres), ni le nom d'une personne, ni de coordonnées. Les noms d'entreprises à démarcher sont acceptés. Tout ce contexte reste dans la conversation, pas ici.
- Une étape n'est marquée vaincue que si le joueur dit avoir réellement fait l'action.
- Textes du jeu : français simple, tutoiement, pas d'anglicismes, pas d'émoticônes, guillemets droits, ton d'un sage de jeu de rôle.

## Mettre le jeu à jour : `sage.json`

Le jeu relit ce fichier au lancement, à chaque retour dans l'appli et toutes les 45 secondes. Après un `git push`, GitHub Pages met environ une minute à publier. Le jeu affiche alors le message du sage, puis la liste des nouveautés avec les points gagnés.

```json
{
  "message": {"id": "m2", "texte": "Bien joué pour ce premier refus. Demain, pousse la porte suivante."},
  "refus": 1,
  "faits": ["d0s0", "d0s1"],
  "monstres": [
    {"id": "c1", "donjon": 1, "type": "monstre", "nom": "Le lutin du rappel", "action": "Rappelle l'agence jeudi matin.", "allure": "gobelin"}
  ],
  "textes": {"d0s4": {"nom": "Le loup de l'agence", "action": "Contacte l'agence immobilière de ta rue."}}
}
```

- `message` : affiché une seule fois, quand `id` change. Donne un nouvel `id` à chaque message (m2, m3...). 600 caractères au plus. Finis par l'action précise à faire aujourd'hui.
- `refus` : total des refus encaissés. Le jeu garde le plus grand des deux compteurs (le sien et celui-ci) et donne 25 XP par refus ajouté. Ne le baisse jamais.
- `faits` : identifiants des étapes accomplies. Le jeu les marque vaincues et donne les points (énigme 20, monstre 30, gardien 100). Retirer un identifiant ne fait pas revenir le monstre.
- `monstres` : étapes ajoutées par Claude. `id` unique commençant par "c" et jamais réutilisé, `donjon` de 1 à 4, `type` "monstre" ou "enigme", `nom` (48 caractères au plus), `action` (l'action réelle, 240 au plus), `allure` facultative parmi : gobelin, crapaud, loup, gargouille, corbeau, nuee, troll, chevalier, sorciere, spectre, golem, hydre, dragon. Retirer de la liste un monstre non vaincu le fait disparaître. Si le donjon visé est déjà conquis, le jeu le place dans le suivant. Leurs identifiants vont aussi dans `faits` une fois l'action faite.
- `textes` : remplace le nom ou l'action d'une étape de base, pour la préciser.
- Le fichier doit rester du JSON valide : vérifie avec `python3 -m json.tool sage.json` avant d'envoyer.

Envoi : `git add -A && git commit -m "..." && git push` sur la branche `main`.

## Étapes de base

Donjon 1, La Grotte du Premier Pas
- `d0s0` L'énigme de l'accroche : écrire sa phrase d'accroche et la dire 3 fois à voix haute
- `d0s1` Le gobelin de la porte voisine : pousser la porte de Camif Habitat
- `d0s2` Le crapaud du fournisseur : contacter Calipage
- `d0s3` L'énigme de la troisième porte : trouver la troisième entreprise à démarcher
- `d0s4` Le loup des voisins : contacter cette troisième entreprise
- `d0s5` Le Spectre du Jugement (gardien) : obtenir un premier rendez-vous de dix minutes

Donjon 2, La Tour de la Vitrine
- `d1s0` L'énigme des trois chiffres : écrire son cas, avant et après, avec 3 chiffres
- `d1s1` L'énigme du nom : choisir le nom de la marque
- `d1s2` La gargouille de la page : créer une page web simple
- `d1s3` Le corbeau de la caméra : tourner une vidéo d'une minute
- `d1s4` Le Golem du Perfectionnisme (gardien) : montrer la page à 3 personnes

Donjon 3, Les Marais du Refus
- `d2s0` Les sangsues du premier cercle : contacter 5 nouvelles entreprises
- `d2s1` Le troll des cinq refus : 5 refus au total
- `d2s2` La nuée du second cercle : contacter 10 entreprises de plus
- `d2s3` Le troll des dix refus : 10 refus au total
- `d2s4` Le roi des marais : 20 refus au total
- `d2s5` L'Hydre du Doute (gardien) : faire 3 audits gratuits de trente minutes

Donjon 4, Le Château du Premier Trésor
- `d3s0` L'énigme du prix : préparer une proposition chiffrée
- `d3s1` Le chevalier de la présentation : la présenter de vive voix
- `d3s2` La sorcière des objections : répondre aux objections
- `d3s3` Le Dragon de l'Hésitation (gardien) : signer le premier client payant

Fonctionnement : dans un donjon, les épreuves se battent dans l'ordre que le joueur veut. Le gardien reste derrière un sceau tant qu'il reste une épreuve. Quand tout est vaincu, le joueur ouvre lui-même le coffre dans le jeu (150 XP), et le donjon suivant s'ouvre. Le joueur peut aussi vaincre un monstre directement dans le jeu.

## La Pierre du Cap

Au milieu du village, sous le sage, une pierre gravée rappelle le cap de la quête. Ses textes sont dans `PIERRE` (`source/world.js`), une page par phrase, sans aucun chiffre. Le joueur la lit en marchant contre elle.

## Ce que le joueur peut coller dans la conversation

Le bouton "Copier mon état" de la fiche du sage produit une ligne "État de mon jeu..." avec son niveau, ses refus et les identifiants vaincus sur son téléphone. Ajoute alors à `faits` ceux qui manquent, et monte `refus` si son compteur est plus haut.

## Le rappel du matin (notification sur le téléphone)

Dans la fiche du sage, le joueur peut activer une notification par jour, entre 8 h et 9 h : le nom de l'épreuve du jour, son action, puis où il en est (donjon, refus, jours restants).

- Le texte est écrit sur le téléphone, par `sw.js` (fonction `composer` de `source/sw.js`). Il part de la partie que le jeu range dans la réserve `qb-notif` (`notifSync()` dans `source/main.js`) et de `sage.json` : une épreuve ajoutée à `faits`, un `refus` de plus ou un texte précisé dans `textes` comptent dès le rappel suivant, même si le jeu n'a pas été rouvert. Une épreuve ajoutée dans `monstres`, elle, n'entre dans le rappel qu'après une ouverture du jeu.
- Pour que le rappel se lise bien, l'`action` d'une épreuve commence par un verbe à l'impératif et tient en une phrase courte ("Rappelle l'agence jeudi matin.").
- Un site sans serveur ne peut pas envoyer de notification : l'envoi passe par un petit service à part, dont l'adresse est dans `source/main.js` (`NF.url`) et dont le code vit dans un autre dépôt, privé. Il ne reçoit que l'adresse de notification du téléphone, après un code que le joueur tape une seule fois, et n'envoie qu'un signal "c'est le matin" avec un texte de secours. Le code n'est écrit nulle part dans ce dépôt, et ne doit jamais l'être.
- Le rappel ne valide rien : comme le reste du jeu, il ne fait que dire ce qui reste à faire.

## Les images, les musiques et les polices

Tout le jeu est dessiné avec des images fines (dossier `img/`, format WebP), des musiques enregistrées (`musique/`) et des polices rangées dans le dépôt (`police/`). Le jeu compte en "unités" (une case de la carte = 16 unités) et une image a 4 pixels par unité : une image de 96 pixels de large occupe donc 24 unités.

- Combats : une image par monstre (`gobelin`, `crapaud`, `loup`, `gargouille`, `corbeau`, `nuee`, `troll`, `chevalier`, `sorciere`, `spectre`, `golem`, `hydre`, `dragon`, `enigme`), ses variantes (`roi`, `chauves`, `troll-2`, `enigme-bleue`, `-rose`, `-verte`, `-violette`), le héros (`heros`, `heros-attaque`) et un décor par donjon (`fond-0` à `fond-3`). Le choix se fait dans `imgMon()` (`source/main.js`). Les monstres regardent vers la droite, le héros vers la gauche, les pieds au bord bas de l'image, fond transparent. Les mêmes images de monstres servent dans les donjons.
- Carte du monde : `carte-sol` (toute la carte peinte, 1920 x 2944) et `carte-haut` (ce qui passe devant le héros : cimes, toits). Elles sont peintes d'après le plan `OW0` de `source/world.js` : si le plan change, il faut les repeindre, ou les retirer (le jeu dessine alors la carte par le code). `HAUT` (`source/hd.js`) donne le haut de chaque entrée de donjon.
- Personnages : `marche` (le héros : 4 pas en colonnes ; de face, de dos, de profil gauche en lignes), `sage`, `stele`.
- Donjons : `donjons` (4 colonnes ; sols en haut, murs en bas, raccordables) et les objets `coffre`, `coffre-ouvert`, `brasero`, `torche`, `cristaux`, `stalagmites`, `bibliotheque`, `vitrail`, `banniere`, `champignons`, `souche`, `statue`. Leur place et leur taille sont dans `source/hd.js` (`OBJD`, `TAID`, `MURD`).
- `titre` : l'écran-titre, sur lequel la vue glisse lentement.
- `musique/` : `titre.mp3` (l'écran-titre et le thème du sage), `monde.mp3`, `donjon.mp3`, `combat.mp3`, `gardien.mp3`. La table `MUS` de `source/main.js` donne pour chacune son volume. À la victoire, la musique se tait pour laisser la fanfare.
- `police/` : `texte` et `texte-gras` (tout le texte), `titre` (noms et titres). Licences dans `police/LICENCES.txt`.
- Rien de cela n'est obligatoire : tant qu'une image n'est pas arrivée, le jeu dessine la sienne (`art.js`) ; si une musique manque, le petit synthé joue son air. Les valeurs acceptées dans `sage.json` ne changent pas : `allure` reste l'un des treize monstres.
- `source/build.py` inscrit dans le jeu la liste de ces fichiers avec l'empreinte de leur contenu. Le téléphone garde chaque fichier (réserve `qb-medias` de `sw.js`) et ne le retélécharge que si son contenu change. Pour remplacer ou ajouter un fichier : dépose-le, relance `python3 source/build.py`, envoie.
- Les images ont été créées avec ChatGPT (planches sur fond magenta uni, style jeu de rôle 16 bits très détaillé), puis découpées avec `source/outils/decoupe_hd.py`. Les musiques ont été créées avec Suno (formule payante, qui permet de les utiliser ici). Ce sont des créations faites pour ce jeu : ne mets jamais dans ce dépôt une image ou une musique venue d'un autre jeu, d'un film ou d'un artiste.
- Claude ne peut pas écouter : le volume se règle aux mesures (à la sortie du jeu, les crêtes des musiques sont environ 9 décibels sous celles de la fanfare de victoire, et juste sous celles du coup d'épée) et à l'avis du joueur.

## Les écritures

Le joueur veut lire sans effort. Aucun texte sous 16 pixels ; texte courant entre 18 et 20 ; fonds opaques derrière les textes ; clair sur sombre ou sombre sur clair, jamais de texte pâle ou transparent. Les couleurs et les polices sont en tête de `source/head.html`.

## Modifier le jeu lui-même

Les sources sont dans `source/` :
- `head.html` : la page et les styles
- `art.js` : les dessins faits par le code, utilisés seulement quand une image de `img/` manque
- `hd.js` : l'affichage en haute définition (finesse de l'écran, ombres, repères, donjons peints à partir des textures)
- `world.js` : les données (`DJ`, les étapes), la carte du monde, les donjons
- `main.js` : le son et les musiques, le moteur, les images des combats, les combats, le carnet, le lien avec `sage.json`, le réglage du rappel du matin
- `sw.js` : le programme d'arrière-plan du téléphone (jeu hors connexion, garde des images et des musiques, affichage du rappel du matin)

Après une modification, lance `python3 source/build.py` : il régénère `index.html`, `sw.js` et `version.json` à la racine. Envoie ensuite tous les fichiers. Ne modifie jamais à la main `index.html` ni le `sw.js` de la racine. Garde les identifiants des étapes stables : la progression du joueur est enregistrée sur son téléphone (clé `jeu/v2`). Le téléphone prend la nouvelle version au lancement suivant.

Avant d'envoyer un changement du code, lance les essais (ils ne font rien partir vers un vrai téléphone) :
- `node source/essais/essai_sw.mjs` : le texte du rappel, cas par cas, et la garde des images et des musiques sur le téléphone
- `node source/essais/essai_page.mjs` : le rappel du matin dans le jeu entier, ouvert dans un navigateur sans écran (réglages en tête du fichier)
- `node source/essais/essai_medias.mjs` : les images et les musiques dans le jeu entier (la bonne musique au bon moment, une image par épreuve, rien de retéléchargé, le jeu sans ces fichiers)
