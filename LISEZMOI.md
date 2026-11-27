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

## Tester sur l'ordinateur

Depuis ce dossier, lance :

```
python -m http.server 5173
```

Ouvre ensuite http://localhost:5173 dans Chrome. Pour voir l'app comme sur un téléphone : touche F12, puis l'icône téléphone.

## Publier une nouvelle version

1. Dans `sw.js` et `js/app.js`, augmente le numéro `VERSION` (par exemple 0.1.0 devient 0.2.0).
   Sans ça, les téléphones gardent l'ancienne version en mémoire.
2. Envoie les fichiers sur GitHub. GitHub Pages met le site à jour en une ou deux minutes.

## Installer l'app sur un téléphone

- **iPhone** : ouvre le lien dans Safari, touche le bouton Partager, puis « Sur l'écran d'accueil ».
- **Android** : ouvre le lien dans Chrome, touche le menu ⋮, puis « Installer l'application ».
