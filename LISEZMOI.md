# VMAX

Ton carnet de musculation : séries, progrès, rangs, minuteur et compléments.
C'est une app web installable : elle s'ajoute à l'écran d'accueil et marche sans connexion.
Les données de chaque personne restent sur son propre téléphone.

## Modifier l'app

| Ce que tu veux changer | Le fichier à ouvrir |
|---|---|
| Une couleur ou un thème | `css/themes.css` |
| La liste des thèmes proposés dans Réglages | `js/app.js`, la liste `THEMES` |
| La taille des arrondis, des marges ou des animations | `css/base.css`, le haut du fichier |
| Le texte d'un écran | `index.html` |
| Le stockage des données (base du téléphone) | `js/donnees.js` |
| L'import, l'export et le rappel de sauvegarde | `js/sauvegarde.js` |
| La liste des exercices et des groupes | `js/exercices.js` |
| Les données d'exemple (Réglages > Contenu) | `js/exemple.js` |
| Les programmes tout faits (écran Séance) | `js/programmes.js`, puis leurs textes dans `js/traductions.js` |
| Les standards de force (référence des rangs) | `js/standards.js` |
| Les paliers et le calcul des rangs | `js/rangs.js` |
| Les images des rangs | `images/rangs/` |
| Une traduction (anglais, néerlandais, italien, turc) | `js/traductions.js`, une ligne par texte |
| La liste des langues proposées dans Réglages | `js/langue.js`, la liste `LANGUES` |
| App payante (code d'accès Etsy) | `js/premium.js`, `ACCES_TOTAL` et la liste `CODES` |
| Nouveau code Etsy du mois | lance `node outils/nouveau-code.mjs` (voir plus bas) |
| Le logo (forme) | `index.html`, dans la barre du haut ; copie dans `icones/logo.svg` |
| Les icônes de l'écran d'accueil | `icones/` |

## Tester sur l'ordinateur

Depuis ce dossier, lance :

```
python -m http.server 5173
```

Ouvre ensuite http://localhost:5173 dans Chrome. Pour voir l'app comme sur un téléphone : touche F12, puis l'icône téléphone.

## Publier une nouvelle version

1. Dans `sw.js` et `js/version.js`, augmente le numéro `VERSION` (par exemple 0.2.2 devient 0.2.3).
   Les deux numéros doivent être identiques. Sans ça, les téléphones gardent l'ancienne version en mémoire.
   À l'ouverture suivante, l'app installe la nouvelle version et se recharge toute seule.
2. Envoie les fichiers sur GitHub. GitHub Pages met le site à jour en une ou deux minutes.

## Changer le code Etsy chaque mois

Le 1er du mois, depuis ce dossier, lance :

```
node outils/nouveau-code.mjs
```

Le script affiche le nouveau code et augmente la version tout seul. Ensuite :

1. Refais le PDF de l'acheteur avec ce code : `node outils/pdf-acheteur.mjs VMAX-XXXX-XXXX`.
   Ouvre le fichier `vmax-guide.html` créé (hors du dépôt), imprime-le en PDF (format Letter, sans marges, arrière-plans cochés),
   puis remplace le fichier de l'annonce sur Etsy.
2. Envoie les changements sur GitHub.

Le code du mois d'avant marche encore, pour les acheteurs qui n'ont pas encore ouvert leur PDF. Les plus vieux ne marchent plus.
Si un acheteur avec un ancien code t'écrit, envoie-lui le code du mois.

## Installer l'app sur un téléphone

- **iPhone** : ouvre le lien dans Safari, touche le bouton Partager, puis « Sur l'écran d'accueil ».
- **Android** : ouvre le lien dans Chrome, touche le menu ⋮, puis « Installer l'application ».
