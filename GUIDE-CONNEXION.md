# Rek13 Records — Mise en place de la connexion Discord

À faire une seule fois, environ 20 minutes. Ensuite, tu ajoutes un membre en tapant son pseudo Discord dans ton Google Sheets.
(Le même guide existe en version document, avec un schéma.)

**Ce qu'il te faut :** ton compte GitHub (le site déjà en ligne), un compte Google, un compte Discord.
Compte GitHub : `Yusuma`. Adresse du site : `https://yusuma.github.io/Rek13-Records-Website/` (en minuscules, comme l'affiche le navigateur : Discord exige l'adresse exacte).

## Comment ça marche
- **Le site** (GitHub) : ce que tout le monde voit, plus la page Espace membres.
- **Discord** : confirme l'identité de la personne. Personne ne crée de mot de passe.
- **Le script Google** : le gardien. Il vérifie la connexion auprès de Discord, lit le rôle dans le Sheets et ne laisse passer que ce que ce rôle autorise.
- **Le Google Sheets** : la base de données. L'onglet « Membres » liste qui a accès, et avec quel rôle.

## Étape 1 — Mettre le site à jour sur GitHub
1. Dans ton dépôt, **Add file → Upload files**, glisse tout le contenu du dossier du site, puis **Commit changes**.
2. S'il reste un dossier `supabase` d'une version précédente, supprime-le.

## Étape 2 — Créer le Google Sheets
1. Sur sheets.google.com, crée une feuille vierge nommée `Rek13 Records — Back-office`.
2. Ne la partage qu'avec les patrons : toute personne qui peut la modifier peut changer les rôles.

## Étape 3 — Créer l'application Discord
1. Sur discord.com/developers/applications : **New Application**, nomme-la `Rek13 Records`, puis **Create**.
2. Menu **OAuth2** : copie le **Client ID**. Clique sur **Reset Secret** et copie le **Client Secret** (il ne s'affiche qu'une fois).
3. Dans **Redirects** → **Add Redirect** : `https://yusuma.github.io/Rek13-Records-Website/espace.html`, puis **Save Changes**.

## Étape 4 — Coller le script
1. Dans le Sheets : **Extensions → Apps Script**. Renomme le projet `Rek13 Back-office`.
2. Efface le contenu de `Code.gs`, puis colle tout le fichier `google/Code.gs` du dossier du site.
3. Tout en haut, remplis `DISCORD_CLIENT_ID` et `DISCORD_CLIENT_SECRET`. Enregistre (Ctrl+S).
   ⚠ Le Client Secret ne doit être écrit que dans cette copie, chez Google, jamais dans les fichiers sur GitHub.

## Étape 5 — Lancer l'installation (une fois)
1. Choisis la fonction **installer** dans la liste, puis clique sur **Exécuter**.
2. **Examiner les autorisations** → ton compte. À l'écran « Google n'a pas validé cette application » (normal : c'est ton script) : **Paramètres avancés → Accéder à Rek13 Back-office (non sécurisé) → Autoriser**.
3. Le journal doit afficher ✅ « Onglet Membres prêt » et ✅ « Identifiants Discord présents ».

## Étape 6 — Publier en application Web
1. **Déployer → Nouveau déploiement** → roue dentée → **Application Web**.
2. **Exécuter en tant que : Moi** · **Qui a accès : Tout le monde** → **Déployer**.
3. Copie l'URL qui se termine par `/exec`. Ouvre-la dans un onglet : tu dois voir « API Rek13 Records en ligne ».
   « Tout le monde » permet au site de parler au script ; le script refuse quand même toute demande sans connexion Discord valide.

## Étape 7 — Brancher le site
Sur GitHub, modifie `config.js` : l'URL `/exec` dans `script`, le Client ID dans `discord`. **Commit changes**.

## Étape 8 — T'inscrire comme premier patron
1. Ton pseudo Discord = le nom en minuscules sous ton nom affiché (clic sur ton avatar dans Discord).
2. Onglet **Membres**, ligne 2 : pseudo en A, nom en B, **Patron** en C (en D, la fiche artiste : `jaze`, `timmy-turner`…). Pareil pour Timmy.
3. Laisse vides les colonnes « (auto) ».

## Étape 9 — Tester
Site → **Espace membres** → **Se connecter avec Discord** → **Autoriser**. Tu arrives dans le back-office en Patron.

## Au quotidien
- **Ajouter / valider / retirer un membre** : depuis la page Membres du site, ou directement dans l'onglet Membres du Sheets.
- **Rôles** : Patron (tout, gestion des membres) · Staff (back-office sans les membres) · Artiste (son espace) · En attente (rien).
- Quelqu'un qui n'est pas dans la liste et se connecte est ajouté « En attente ». Une session dure 7 jours.
- **Nouvelle version du script** : colle-la (remets tes 2 valeurs Discord), Ctrl+S, **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → Déployer**. L'URL ne change pas. Ne refais pas « Nouveau déploiement ».

## Mise à jour : titres, sons et compta
Si les étapes 1 à 9 sont déjà faites :
1. Envoie les nouveaux fichiers du site sur GitHub.
2. Colle le nouveau `google/Code.gs` dans Apps Script (remets tes 2 valeurs Discord), Ctrl+S.
3. Relance **installer** : il ajoute les onglets **Artistes**, **Titres** et **Réglages** sans toucher à Membres.
4. Publie une nouvelle version (voir « Au quotidien »).

- **Artistes** : un contrat par ligne (ID de fiche, nom, % artiste). Pré-rempli avec les 6 artistes.
- **Titres** : un titre par ligne. Pré-rempli avec Kiss, Drippin in Cheques, A l'idée et Bootl33g (artiste à choisir). Valeur totale, part artiste et part label se calculent seules.
- **Réglages** : valeur d'un achat (3000) et symbole monétaire.
- Un titre s'affiche sur la page de l'artiste s'il a un artiste, un lien YouTube et « En ligne : Oui ». Les chiffres ne sont jamais envoyés au site public.

## Mise à jour : photos et visuels des artistes
1. Envoie les nouveaux fichiers du site sur GitHub.
2. Colle le nouveau `google/Code.gs` dans Apps Script (remets tes 2 valeurs Discord), Ctrl+S.
3. Relance **installer** : Google demande une nouvelle autorisation pour **Google Drive**. Accepte-la (Paramètres avancés → Accéder à Rek13 Back-office → Autoriser).
4. Publie une nouvelle version (voir « Au quotidien »).

- **Mon compte** : chaque membre peut changer sa photo de profil ou revenir à son avatar Discord.
- **Artistes** : photo (tuile + page) et bannière (haut de la page) ; Patron et Staff pour tous, un artiste pour sa fiche.
- Les images vont dans le dossier Drive « Rek13 Records — Images » (créé automatiquement). Ne le supprime pas.

## Mise à jour : Label & contact
1. Envoie les nouveaux fichiers du site sur GitHub.
2. Colle le nouveau `google/Code.gs` dans Apps Script (remets tes 2 valeurs Discord), Ctrl+S.
3. Relance **installer** : il ajoute l'onglet **Contacts**.
4. Publie une nouvelle version (voir « Au quotidien »).

- **Label & contact** (patrons) : contacts et numéros, texte d'introduction, ligne directe, et jusqu'à 3 captures pour montrer où est le studio.
- Tant que rien n'est enregistré dans ce module, la page Contact garde les numéros de `contenu.js`.

## Mise à jour : ajouter des artistes
1. Envoie les nouveaux fichiers du site sur GitHub.
2. Colle le nouveau `google/Code.gs` dans Apps Script (remets tes 2 valeurs Discord), Ctrl+S.
3. Relance **installer** : il ajoute les colonnes Rôle, Style, Vrai nom, Bio, Réseaux et Visible sur le site à l'onglet Artistes.
4. Publie une nouvelle version (voir « Au quotidien »).

- **Artistes** (back-office) : « + Nouvel artiste » et « Modifier la fiche ». Patron : tout, dont le % et la suppression. Staff : créer et modifier. Artiste : style, vrai nom, bio et réseaux de sa fiche.
- La liste du site vient de l'onglet Artistes du Sheets. Une case vide garde le texte de `contenu.js`. « Visible sur le site : Non » cache l'artiste.

## Mise à jour : featurings
1. Pousse les nouveaux fichiers du site sur GitHub (déjà fait si Claude l'a poussé pour toi).
2. Colle le nouveau `google/Code.gs` dans Apps Script (remets tes 2 valeurs Discord), Ctrl+S.
3. Relance **installer** : il ajoute les colonnes « Featurings » et « % featurings (auto) » à l'onglet Titres et met à jour les formules.
4. Publie une nouvelle version (voir « Au quotidien »).

- **Titres & sons** → un titre a un **artiste principal** et autant de **featurings** que tu veux (8 maximum), chacun avec **son %** sur le titre.
- Le total des % des artistes ne peut pas dépasser 100 % ; le reste revient au label.
- Patron : fixe tous les %. Staff : ajoute ou retire des featurings, mais leur % reste à 0 % jusqu'à ce qu'un patron le fixe.
- Tableau de bord : chaque artiste voit sa part, qu'il soit principal ou en featuring. Sur le site, le son apparaît sur la page de chaque artiste du morceau (« Jaze feat. Nova Léa »).
- Dans le Sheets, la colonne « Featurings » s'écrit `id=pourcentage` séparés par `;` (ex. `nova-lea=0.2; kilo=0.1`).

## Dépannage
| Ce que tu vois | Solution |
|---|---|
| « La connexion n'est pas encore branchée » | Étape 7 |
| Discord : « redirect_uri invalide » | Étape 3.3, adresse exacte |
| « Discord a refusé la connexion » | Client ID / Secret dans le script, puis nouvelle version |
| « Réponse illisible du script Google » | Étape 6 : « Tout le monde » et l'URL en `/exec` |
| « Onglet Membres introuvable » | Renomme l'onglet `Membres` ou relance `installer` |
| Tu restes « En attente » | Rôle en colonne C ; le pseudo = identifiant Discord, pas le nom affiché |
| Une modif du script ne change rien | Publie une nouvelle version |
