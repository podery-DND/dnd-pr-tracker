# Dumb n Dumbbell · PR Tracker (PWA)

Application web installable sur iPhone. Données stockées sur le téléphone seulement (IndexedDB).

## Fichiers
- `index.html`, `styles.css`, `app.js` : l'application
- `manifest.webmanifest`, `sw.js` : installation sur l'écran d'accueil et usage hors ligne
- `assets/` : logo, sceau de cire, sceau ligne (filigrane), portrait de Monseigneur Dropset, pochettes
- `audio/` : trame sonore réencodée à 128 kb/s (Theme Song, L'appel du dumbbell)
- `fonts/` : Bangers (titres BD) et Anton (chiffres), licence OFL, incluses localement pour le hors ligne
- `icons/` : icône de l'app = sceau de cire
- `LOGO/` : fichiers sources (non utilisés par l'app, ne pas mettre en ligne)

## Thème
Toutes les couleurs et polices sont dans le bloc `:root` en haut de `styles.css`.
Les paroles de Monseigneur Dropset sont dans `SERMONS` et `BLESSINGS` au début de `app.js`.

## Trame sonore
- iOS bloque l'audio tant que l'utilisateur n'a pas touché l'écran : la musique part au premier toucher (réglable).
- La lecture s'arrête quand l'app passe en arrière-plan ou que l'écran se verrouille (limite d'iOS pour les PWA).
- Lancer la musique de l'app coupe Spotify / Apple Music.
- Ajouter une piste : déposer le MP3 dans `audio/`, une pochette carrée dans `assets/`, puis ajouter une ligne dans `TRACKS` (app.js).

## Mettre en ligne (HTTPS obligatoire pour l'installation)
Option la plus simple : GitHub Pages.
1. Créer un dépôt GitHub (ex. `dnd-pr-tracker`) et y téléverser le contenu de ce dossier.
2. Settings > Pages > Source : branche `main`, dossier `/ (root)`.
3. L'adresse sera `https://<compte>.github.io/dnd-pr-tracker/`.

Autre option : glisser le dossier sur https://app.netlify.com/drop.

## Installer sur l'iPhone
1. Ouvrir l'adresse dans **Safari** (pas Chrome).
2. Bouton Partager > **Sur l'écran d'accueil**.
3. Lancer l'app depuis l'icône (plein écran, fonctionne hors ligne).

## Mise à jour
Après une modification, incrémenter `VERSION` dans `sw.js` pour forcer le rafraîchissement du cache.

## Sauvegarde
Réglages > Exporter : crée un fichier JSON avec les photos. À faire régulièrement :
si l'app est supprimée de l'écran d'accueil ou que les données Safari sont effacées, les PR disparaissent.

## Test local sur PC
Dans ce dossier : `python -m http.server 8000`, puis ouvrir http://localhost:8000
