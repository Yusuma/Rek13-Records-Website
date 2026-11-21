# Rek13 Records — site du label

Site vitrine du label fictif Rek13 Records (Los Santos, univers RP). Il fonctionne sur GitHub Pages sans aucune installation.

## Mettre le site en ligne (une seule fois)

1. Sur GitHub, crée un dépôt public nommé `Rek13-Records-Website`.
2. Clique sur **Add file → Upload files** et glisse **tout le contenu** de ce dossier : les fichiers `.html`, `contenu.js`, le dossier `assets` et `.nojekyll`.
   - Le fichier `.nojekyll` est caché sur Mac et Windows. S'il n'est pas envoyé, le site fonctionne quand même.
3. Clique sur **Commit changes**.
4. Va dans **Settings → Pages**. Dans *Source*, choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`. Clique sur **Save**.
5. Après 1 à 2 minutes, le site est en ligne à l'adresse `https://yusuma.github.io/Rek13-Records-Website/`.

## Mettre à jour le contenu

Tout se passe dans **`contenu.js`**. Sur GitHub, ouvre ce fichier, clique sur le crayon ✏️, modifie, puis clique sur **Commit changes**. Le site se met à jour en 1 à 2 minutes.

- **Ajouter un son** : dans la fiche de l'artiste, ajoute une ligne dans `sons` :
  ```js
  { titre: "Nom du titre", date: "2026-11-01", youtube: "https://www.youtube.com/watch?v=XXXXXXXXXXX" },
  ```
  Colle le lien YouTube tel quel. Les sons les plus récents apparaissent automatiquement en page d'accueil.
- **Ajouter une photo** : envoie l'image dans `assets/img/` (Add file → Upload files), puis écris son chemin dans `photo`, par exemple `"assets/img/jaze.jpg"`. Les photos en portrait (environ 800×1000) rendent le mieux. Sans photo, le site affiche les initiales dans le cadre du logo.
- **Ajouter un artiste** : copie un bloc `{ id: ... }` entier dans `artistes`, colle-le à la suite (n'oublie pas la virgule entre deux blocs) et change l'`id` (sans espace ni accent).
- **Ajouter une actu** : ajoute un bloc dans `actus`. Elles sont triées par date automatiquement.

**Si le site devient vide après une modification**, il manque presque toujours une virgule ou un guillemet dans `contenu.js`. Compare avec les blocs voisins, ou reviens à la version précédente dans l'historique du fichier sur GitHub.

## Structure

| Fichier | Rôle |
|---|---|
| `contenu.js` | **Tout le contenu** (textes, artistes, sons, actus, contacts) |
| `index.html`, `label.html`, `artistes.html`, `artiste.html`, `actus.html`, `contact.html`, `membres.html` | Les pages (pas besoin d'y toucher) |
| `assets/css/style.css` | Couleurs et mise en page (les couleurs sont en haut du fichier) |
| `assets/js/site.js` | Le moteur qui affiche le contenu |
| `assets/img/` | Logo et photos |
| `config.js` | Réglages de la connexion (URL du script Google + Client ID Discord) |
| `espace.html`, `assets/js/auth.js` | Connexion Discord et back-office |
| `google/Code.gs` | Le script à coller dans ton Google Sheets (voir `GUIDE-CONNEXION.md`) |

## Espace membres

La connexion se fait avec Discord, et les membres sont gérés dans un Google Sheets. Pour la brancher, suis **`GUIDE-CONNEXION.md`** (une seule fois, environ 20 minutes).
