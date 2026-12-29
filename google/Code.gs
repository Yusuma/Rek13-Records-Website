/* =====================================================================
   REK13 RECORDS — SCRIPT DU BACK-OFFICE (Google Apps Script)
   ---------------------------------------------------------------------
   À coller dans : ton Google Sheets → Extensions → Apps Script.
   Suis le guide de connexion étape par étape.

   ⚠ Remplis les deux lignes ci-dessous UNIQUEMENT dans la copie collée
     dans Google, jamais dans le fichier qui est sur GitHub.
   ===================================================================== */

const DISCORD_CLIENT_ID = "";      // Discord Developer Portal → ton application → OAuth2 → Client ID
const DISCORD_CLIENT_SECRET = "";  // Discord Developer Portal → ton application → OAuth2 → Client Secret

/* ---------------------------------------------------------------------
   Rien à modifier en dessous de cette ligne.
   --------------------------------------------------------------------- */

// Numéro de version : visible en ouvrant l'URL /exec dans le navigateur, et dans le back-office
const VERSION_SCRIPT = "2026-12-29 · featurings";

const ONGLET_MEMBRES = "Membres";
const COLONNES_MEMBRES = ["Pseudo Discord", "Nom affiché", "Rôle", "Fiche artiste", "ID Discord (auto)", "Avatar (auto)", "Dernière connexion (auto)", "Ajouté le (auto)", "Photo perso (auto)"];
const C = { pseudo: 0, nom: 1, role: 2, artiste: 3, id: 4, avatar: 5, vu: 6, ajoute: 7, photo: 8 };
const ROLES = ["Patron", "Staff", "Artiste", "En attente"];
const DUREE_SESSION_JOURS = 7;

/* =====================================================================
   1) INSTALLATION — à lancer UNE FOIS depuis l'éditeur (bouton Exécuter)
   ===================================================================== */
function installer() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let f = ss.getSheetByName(ONGLET_MEMBRES);
  if (!f) {
    f = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0] : ss.insertSheet();
    f.setName(ONGLET_MEMBRES);
  }
  if (f.getLastRow() === 0) f.appendRow(COLONNES_MEMBRES);
  const entete = f.getRange(1, 1, 1, COLONNES_MEMBRES.length);
  entete.setValues([COLONNES_MEMBRES]).setFontWeight("bold").setFontColor("#ffffff").setBackground("#800303");
  f.setFrozenRows(1);
  f.setColumnWidths(1, 4, 170);
  f.setColumnWidths(5, 5, 190);
  f.getRange(2, C.role + 1, 500, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(ROLES, true).setAllowInvalid(false).build()
  );
  f.getRange(2, C.id + 1, 500, 5).setFontColor("#888888");
  dossierImages();
  installerContact(SpreadsheetApp.getActiveSpreadsheet());
  // Clé secrète qui signe les sessions (générée une seule fois)
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("CLE_SESSIONS")) props.setProperty("CLE_SESSIONS", Utilities.getUuid() + Utilities.getUuid());
  installerCompta(ss);
  const ok = DISCORD_CLIENT_ID && DISCORD_CLIENT_SECRET;
  Logger.log("✅ Onglets « Membres », « Artistes », « Titres » et « Réglages » prêts.");
  Logger.log(ok ? "✅ Identifiants Discord présents." : "⚠ Il manque DISCORD_CLIENT_ID ou DISCORD_CLIENT_SECRET en haut du script.");
}

/* =====================================================================
   2) POINT D'ENTRÉE DU SITE
   ===================================================================== */
function doGet() {
  return json({ ok: true, message: "API Rek13 Records en ligne", version: VERSION_SCRIPT });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const actions = { connexion, moi, membres_liste, membre_ajouter, membre_modifier, membre_supprimer, changer_mon_nom,
      public_titres, public_site, artistes_liste, titres_liste, titre_enregistrer, titre_supprimer, tableau,
      image_envoyer, image_retirer, contact_lire, contact_enregistrer, artiste_enregistrer, artiste_supprimer };
    const fn = actions[req.action];
    if (!fn) return json({ ok: false, erreur: "Action inconnue" });
    return json(fn(req));
  } catch (err) {
    return json({ ok: false, erreur: err && err.message ? err.message : String(err) });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* =====================================================================
   3) CONNEXION DISCORD
   ===================================================================== */
function connexion(req) {
  if (!DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET) throw new Error("Identifiants Discord manquants dans le script.");
  if (!req.code || !req.redirect_uri) throw new Error("Requête de connexion incomplète.");
  // a) Échanger le code Discord contre un accès temporaire
  const jeton = UrlFetchApp.fetch("https://discord.com/api/oauth2/token", {
    method: "post",
    muteHttpExceptions: true,
    payload: {
      client_id: DISCORD_CLIENT_ID,
      client_secret: DISCORD_CLIENT_SECRET,
      grant_type: "authorization_code",
      code: String(req.code),
      redirect_uri: String(req.redirect_uri)
    }
  });
  if (jeton.getResponseCode() !== 200) throw new Error("Discord a refusé la connexion. Réessaie depuis la page Espace membres.");
  const acces = JSON.parse(jeton.getContentText()).access_token;
  // b) Demander à Discord qui est connecté
  const rep = UrlFetchApp.fetch("https://discord.com/api/users/@me", { headers: { Authorization: "Bearer " + acces }, muteHttpExceptions: true });
  if (rep.getResponseCode() !== 200) throw new Error("Impossible de lire ton profil Discord.");
  const u = JSON.parse(rep.getContentText());
  const avatar = u.avatar ? "https://cdn.discordapp.com/avatars/" + u.id + "/" + u.avatar + ".png?size=128" : "";
  // c) Retrouver (ou créer « En attente ») la ligne du membre
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = feuille();
    const lignes = lireMembres(f);
    let m = lignes.find((l) => l.id && l.id === String(u.id)) || lignes.find((l) => !l.id && normPseudo(l.pseudo) === normPseudo(u.username));
    const maintenant = new Date();
    if (!m) {
      f.appendRow([u.username, u.global_name || u.username, "En attente", "", "'" + u.id, avatar, maintenant, maintenant]);
      m = lireMembres(f).find((l) => l.id === String(u.id));
    } else {
      const r = m.ligne;
      f.getRange(r, C.id + 1).setValue("'" + u.id);
      f.getRange(r, C.pseudo + 1).setValue(u.username);
      if (!m.nom) f.getRange(r, C.nom + 1).setValue(u.global_name || u.username);
      f.getRange(r, C.avatar + 1).setValue(avatar);
      f.getRange(r, C.vu + 1).setValue(maintenant);
      if (!m.ajoute) f.getRange(r, C.ajoute + 1).setValue(maintenant);
      m = lireMembres(f).find((l) => l.id === String(u.id));
    }
    return { ok: true, jeton: signer({ id: String(u.id), exp: Date.now() + DUREE_SESSION_JOURS * 864e5 }), profil: profilPublic(m) };
  } finally {
    lock.releaseLock();
  }
}

/* =====================================================================
   4) ACTIONS DU BACK-OFFICE
   ===================================================================== */
function moi(req) {
  const m = membreConnecte(req, null);
  return { ok: true, profil: profilPublic(m) };
}

function membres_liste(req) {
  membreConnecte(req, ["Patron"]);
  return { ok: true, membres: lireMembres(feuille()).map(profilPublic) };
}

function membre_ajouter(req) {
  membreConnecte(req, ["Patron"]);
  const pseudo = normPseudo(req.pseudo);
  if (!pseudo) throw new Error("Indique le pseudo Discord.");
  if (ROLES.indexOf(req.role) < 0) throw new Error("Rôle invalide.");
  return avecVerrou(() => {
    const f = feuille();
    if (lireMembres(f).some((l) => normPseudo(l.pseudo) === pseudo)) throw new Error("Ce pseudo est déjà dans la liste.");
    f.appendRow([pseudo, String(req.nom || pseudo).slice(0, 60), req.role, String(req.artiste || ""), "", "", "", new Date()]);
    return { ok: true };
  });
}

function membre_modifier(req) {
  const moiM = membreConnecte(req, ["Patron"]);
  if (ROLES.indexOf(req.role) < 0) throw new Error("Rôle invalide.");
  return avecVerrou(() => {
    const f = feuille();
    const m = trouverParCle(lireMembres(f), req.cle);
    if (m.cle === moiM.cle && req.role !== "Patron") throw new Error("Tu ne peux pas retirer ton propre rôle de patron.");
    f.getRange(m.ligne, C.role + 1).setValue(req.role);
    f.getRange(m.ligne, C.artiste + 1).setValue(String(req.artiste || ""));
    if (req.nom && String(req.nom).trim()) f.getRange(m.ligne, C.nom + 1).setValue(String(req.nom).trim().slice(0, 60));
    return { ok: true };
  });
}

function membre_supprimer(req) {
  const moiM = membreConnecte(req, ["Patron"]);
  return avecVerrou(() => {
    const f = feuille();
    const m = trouverParCle(lireMembres(f), req.cle);
    if (m.cle === moiM.cle) throw new Error("Tu ne peux pas te supprimer toi-même.");
    f.deleteRow(m.ligne);
    return { ok: true };
  });
}

function changer_mon_nom(req) {
  const m = membreConnecte(req, ["Patron", "Staff", "Artiste"]);
  const nom = String(req.nom || "").trim();
  if (nom.length < 2) throw new Error("Nom trop court.");
  return avecVerrou(() => {
    const f = feuille();
    const actuel = trouverParCle(lireMembres(f), m.cle);
    f.getRange(actuel.ligne, C.nom + 1).setValue(nom.slice(0, 60));
    return { ok: true };
  });
}

/* =====================================================================
   5) OUTILS
   ===================================================================== */
function feuille() {
  const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_MEMBRES);
  if (!f) throw new Error("Onglet « Membres » introuvable : lance la fonction installer().");
  return f;
}

function lireMembres(f) {
  const n = f.getLastRow() - 1;
  if (n < 1) return [];
  return f.getRange(2, 1, n, COLONNES_MEMBRES.length).getValues()
    .map((v, i) => ({
      ligne: i + 2,
      pseudo: String(v[C.pseudo] || "").trim(),
      nom: String(v[C.nom] || "").trim(),
      role: ROLES.indexOf(String(v[C.role]).trim()) >= 0 ? String(v[C.role]).trim() : "En attente",
      artiste: String(v[C.artiste] || "").trim(),
      id: String(v[C.id] || "").replace(/^'/, "").trim(),
      avatar: String(v[C.avatar] || ""),
      vu: v[C.vu] instanceof Date ? v[C.vu].toISOString() : "",
      ajoute: v[C.ajoute] instanceof Date ? v[C.ajoute].toISOString() : "",
      photo: String(v[C.photo] || "")
    }))
    .filter((m) => m.pseudo || m.id)
    .map((m) => Object.assign(m, { cle: m.id ? "id:" + m.id : "pseudo:" + normPseudo(m.pseudo) }));
}

function trouverParCle(lignes, cle) {
  const m = lignes.find((l) => l.cle === cle);
  if (!m) throw new Error("Membre introuvable (la liste a peut-être changé : recharge la page).");
  return m;
}

function profilPublic(m) {
  return { cle: m.cle, pseudo: m.pseudo.replace(/^@/, ""), nom: m.nom || m.pseudo, role: m.role, artiste: m.artiste, avatar: m.photo || m.avatar, photoPerso: !!m.photo, vu: m.vu, ajoute: m.ajoute, relie: !!m.id };
}

function normPseudo(p) {
  return String(p || "").trim().replace(/^@/, "").toLowerCase();
}

function avecVerrou(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// Vérifie la session et le rôle. roles = null : tout membre, même « En attente ».
function membreConnecte(req, roles) {
  const s = verifier(req.jeton);
  if (!s) throw new Error("SESSION_EXPIREE");
  const m = lireMembres(feuille()).find((l) => l.id === s.id);
  if (!m) throw new Error("SESSION_EXPIREE");
  if (roles && roles.indexOf(m.role) < 0) throw new Error("Accès refusé pour ton rôle.");
  return m;
}

/* Sessions signées : impossibles à fabriquer sans la clé secrète du script */
function cle() {
  const k = PropertiesService.getScriptProperties().getProperty("CLE_SESSIONS");
  if (!k) throw new Error("Installation incomplète : lance la fonction installer().");
  return k;
}
function b64(octets) { return Utilities.base64EncodeWebSafe(octets).replace(/=+$/, ""); }
function signature(texte) { return b64(Utilities.computeHmacSha256Signature(texte, cle())); }
function signer(donnees) {
  const corps = b64(Utilities.newBlob(JSON.stringify(donnees)).getBytes());
  return corps + "." + signature(corps);
}
function verifier(jeton) {
  if (!jeton || typeof jeton !== "string" || jeton.indexOf(".") < 0) return null;
  const [corps, sig] = jeton.split(".");
  if (signature(corps) !== sig) return null;
  try {
    const rembourre = corps + "===".slice((corps.length + 3) % 4);
    const d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(rembourre)).getDataAsString());
    return d.exp > Date.now() ? d : null;
  } catch (e) { return null; }
}

/* =====================================================================
   6) COMPTA : ARTISTES, TITRES, RÉGLAGES
   ===================================================================== */
const ONGLET_ARTISTES = "Artistes";
const COLONNES_ARTISTES = ["ID fiche", "Nom", "% artiste", "Notes", "Photo (auto)", "Bannière (auto)", "Rôle", "Style", "Vrai nom", "Bio", "Réseaux", "Visible sur le site"];
const A = { id: 0, nom: 1, pct: 2, notes: 3, photo: 4, banniere: 5, role: 6, style: 7, vraiNom: 8, bio: 9, reseaux: 10, visible: 11 };
const ONGLET_TITRES = "Titres";
const COLONNES_TITRES = ["ID (auto)", "Titre", "Artiste (ID fiche)", "Date de sortie", "Lien YouTube", "En ligne", "Achats", "Valeur d'un achat", "% artiste", "Valeur totale", "Part artistes", "Part label", "Ajouté le (auto)", "Featurings", "% featurings (auto)"];
const T = { id: 0, titre: 1, artiste: 2, date: 3, youtube: 4, enLigne: 5, achats: 6, prix: 7, pct: 8, valeur: 9, partArt: 10, partLab: 11, ajoute: 12, feats: 13, pctFeats: 14 };
const MAX_FEATURINGS = 8;
const ONGLET_REGLAGES = "Réglages";

function installerCompta(ss) {
  const entete = (f, cols) => {
    if (f.getLastRow() === 0) f.appendRow(cols);
    f.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight("bold").setFontColor("#ffffff").setBackground("#800303");
    f.setFrozenRows(1);
  };
  // Artistes : un contrat par ligne (pré-rempli avec ceux du tableur de départ)
  let a = ss.getSheetByName(ONGLET_ARTISTES);
  const nouveauA = !a;
  if (!a) a = ss.insertSheet(ONGLET_ARTISTES);
  entete(a, COLONNES_ARTISTES);
  if (nouveauA && a.getLastRow() === 1) {
    [["jaze", "Jaze", 0, ""], ["timmy-turner", "Timmy Turner", 0, ""], ["murphy-le3z", "Murphy ft Le3z", 0, "Projet du label"],
     ["shonyg", "ShonyG", 0.7, ""], ["jahseh", "Jahseh", 0.7, ""], ["jayjay", "JayJay", 0.7, ""]].forEach((r) => a.appendRow(r));
  }
  a.getRange(2, 3, 300, 1).setNumberFormat("0%");
  a.getRange(2, A.visible + 1, 300, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["Oui", "Non"], true).build());
  a.setColumnWidths(1, COLONNES_ARTISTES.length, 160);
  // Réglages
  let g = ss.getSheetByName(ONGLET_REGLAGES);
  if (!g) {
    g = ss.insertSheet(ONGLET_REGLAGES);
    g.appendRow(["Réglage", "Valeur"]);
    g.appendRow(["Valeur d'un achat", 3000]);
    g.appendRow(["Symbole monétaire", ""]);
  }
  entete(g, ["Réglage", "Valeur"]);
  g.setColumnWidths(1, 2, 180);
  // Titres (pré-remplis avec les 4 titres du tableur de départ, artiste à choisir)
  let t = ss.getSheetByName(ONGLET_TITRES);
  const nouveauT = !t;
  if (!t) t = ss.insertSheet(ONGLET_TITRES);
  entete(t, COLONNES_TITRES);
  if (nouveauT && t.getLastRow() === 1) {
    [["Kiss", 6], ["Drippin in Cheques", 10], ["A l'idée", 18], ["Bootl33g", 17]].forEach(([titre, achats]) =>
      ajouterLigneTitre(t, { titre, artiste: "", date: "", youtube: "", enLigne: false, achats, prix: 3000, pct: "" }));
  }
  t.getRange(2, T.enLigne + 1, 1000, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["Oui", "Non"], true).build());
  t.getRange(2, T.artiste + 1, 1000, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(a.getRange("A2:A300"), true).setAllowInvalid(true).build());
  t.getRange(2, T.pct + 1, 1000, 1).setNumberFormat("0%");
  t.getRange(2, T.valeur + 1, 1000, 3).setNumberFormat("#,##0").setFontColor("#555555");
  t.getRange(2, T.pctFeats + 1, 1000, 1).setNumberFormat("0%").setFontColor("#555555");
  t.setColumnWidths(1, COLONNES_TITRES.length, 130);
  // Met à jour les formules de toutes les lignes (elles comptent aussi les featurings)
  if (t.getLastRow() > 1) {
    const n = t.getLastRow() - 1;
    t.getRange(2, T.valeur + 1, n, 3).setFormulas(Array.from({ length: n }, (_, i) => formulesTitre(i + 2)));
  }
}

function ajouterLigneTitre(f, d) {
  const feats = ecrireFeats(d.feats);
  f.appendRow([Utilities.getUuid().slice(0, 8), d.titre, d.artiste, d.date ? "'" + d.date : "", d.youtube, d.enLigne ? "Oui" : "Non", d.achats, d.prix, d.pct, "", "", "", new Date(), feats.texte, feats.total]);
  const r = f.getLastRow();
  f.getRange(r, T.valeur + 1, 1, 3).setFormulas([formulesTitre(r)]);
}

// Formules visibles dans le Sheets (le site refait le calcul de son côté).
// Part artistes = valeur × (% de l'artiste principal + total des % des featurings).
function formulesTitre(r) {
  return [
    `=IF(G${r}="","",G${r}*H${r})`,
    `=IF(OR(J${r}="",C${r}=""),"",J${r}*(IF(I${r}="",IFERROR(VLOOKUP(C${r},Artistes!A:C,3,FALSE),0),I${r})+N(O${r})))`,
    `=IF(OR(J${r}="",K${r}=""),"",J${r}-K${r})`
  ];
}

// Featurings : « id=pourcentage » séparés par « ; » (ex. « nova-lea=0.2; kilo=0.1 »)
function lireFeats(v) {
  return String(v || "").split(";").map((x) => {
    const i = x.indexOf("=");
    const id = (i >= 0 ? x.slice(0, i) : x).trim();
    const pct = i >= 0 ? pctLu(x.slice(i + 1).trim()) : null;
    return { id, pct: pct === null ? 0 : pct };
  }).filter((x) => x.id);
}
function ecrireFeats(liste) {
  const l = (Array.isArray(liste) ? liste : []).filter((x) => x && x.id);
  return { texte: l.map((x) => x.id + "=" + (Math.round(x.pct * 10000) / 10000)).join("; "), total: l.length ? l.reduce((t, x) => t + x.pct, 0) : "" };
}

function lireReglages() {
  const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_REGLAGES);
  const o = { prix: 3000, devise: "" };
  if (!f || f.getLastRow() < 2) return o;
  f.getRange(2, 1, f.getLastRow() - 1, 2).getValues().forEach(([k, v]) => {
    const cle = String(k).toLowerCase();
    if (cle.indexOf("valeur") === 0 && Number(v) >= 0 && v !== "") o.prix = Number(v);
    if (cle.indexOf("symbole") === 0) o.devise = String(v || "").trim().slice(0, 4);
  });
  return o;
}

function pctLu(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(String(v).replace("%", "").replace(",", "."));
  if (isNaN(n)) return null;
  return n > 1 ? n / 100 : n;
}

function dateLue(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
  const s = String(v || "").replace(/^'/, "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}

function lireArtistes() {
  const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_ARTISTES);
  if (!f || f.getLastRow() < 2) return [];
  return f.getRange(2, 1, f.getLastRow() - 1, COLONNES_ARTISTES.length).getValues()
    .map((v, i) => ({
      ligne: i + 2, id: String(v[A.id] || "").trim(), nom: String(v[A.nom] || "").trim(), pct: pctLu(v[A.pct]) || 0,
      photo: String(v[A.photo] || ""), banniere: String(v[A.banniere] || ""),
      role: String(v[A.role] || "").trim(), style: String(v[A.style] || "").trim(), vraiNom: String(v[A.vraiNom] || "").trim(),
      bio: String(v[A.bio] || "").trim(), reseaux: lireReseaux(v[A.reseaux]),
      visible: String(v[A.visible] || "").trim().toLowerCase() !== "non"
    }))
    .filter((a) => a.id);
}

function feuilleTitres() {
  const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_TITRES);
  if (!f) throw new Error("Onglet « Titres » introuvable : relance la fonction installer().");
  return f;
}

function lireTitres(f) {
  const n = f.getLastRow() - 1;
  if (n < 1) return [];
  const artistes = lireArtistes();
  const reg = lireReglages();
  return f.getRange(2, 1, n, COLONNES_TITRES.length).getValues().map((v, i) => {
    const art = artistes.find((a) => a.id === String(v[T.artiste] || "").trim()) || null;
    const achats = Number(v[T.achats]) || 0;
    const prix = v[T.prix] === "" ? reg.prix : Number(v[T.prix]) || 0;
    const pctLigne = pctLu(v[T.pct]);
    const pct = art ? (pctLigne === null ? art.pct : pctLigne) : null;
    const valeur = achats * prix;
    // Participants : l'artiste principal puis les featurings, chacun avec son % et sa part
    const feats = art ? lireFeats(v[T.feats]).filter((x) => x.id !== art.id) : [];
    const participants = art ? [{ id: art.id, nom: art.nom, pct, part: valeur * pct, principal: true }].concat(feats.map((x) => {
      const a = artistes.find((y) => y.id === x.id);
      return { id: x.id, nom: a ? a.nom : x.id, pct: x.pct, part: valeur * x.pct, principal: false };
    })) : [];
    const pctTotal = participants.reduce((t, x) => t + x.pct, 0);
    return {
      ligne: i + 2,
      id: String(v[T.id] || "").trim(),
      titre: String(v[T.titre] || "").trim(),
      artiste: art ? art.id : String(v[T.artiste] || "").trim(),
      artisteNom: art ? art.nom : "",
      date: dateLue(v[T.date]),
      youtube: String(v[T.youtube] || "").trim(),
      enLigne: String(v[T.enLigne]).trim().toLowerCase() === "oui",
      achats, prix, pct, valeur, participants, pctTotal: art ? pctTotal : null,
      partArtiste: art ? valeur * pctTotal : null,
      partLabel: art ? valeur - valeur * pctTotal : null
    };
  }).filter((t) => t.titre);
}

// Public : uniquement ce que le site affiche (aucun chiffre)
function public_titres() {
  const titres = lireTitres(feuilleTitres()).filter((t) => t.enLigne && t.youtube && t.artiste);
  return { ok: true, titres: titres.map((t) => ({ id: t.id, titre: t.titre, artiste: t.artiste, date: t.date, youtube: t.youtube,
    feats: t.participants.filter((x) => !x.principal).map((x) => ({ id: x.id, nom: x.nom })), artisteNom: t.artisteNom })) };
}

function artistes_liste(req) {
  const m = membreConnecte(req, ["Patron", "Staff", "Artiste"]);
  const voitPct = m.role !== "Artiste";
  return { ok: true, artistes: lireArtistes().map((a) => { const o = sansLigne(a); if (!voitPct) delete o.pct; return o; }), reglages: lireReglages() };
}

function titres_liste(req) {
  membreConnecte(req, ["Patron", "Staff"]);
  return { ok: true, titres: lireTitres(feuilleTitres()).map(sansLigne), reglages: lireReglages(), version: VERSION_SCRIPT };
}

function titre_enregistrer(req) {
  const m = membreConnecte(req, ["Patron", "Staff"]);
  const d = req.titre || {};
  const titre = String(d.titre || "").trim().slice(0, 120);
  if (!titre) throw new Error("Le titre est obligatoire.");
  const artistes = lireArtistes();
  const artiste = String(d.artiste || "").trim();
  if (artiste && !artistes.some((a) => a.id === artiste)) throw new Error("Artiste inconnu : vérifie l'onglet Artistes.");
  const date = d.date && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : "";
  const youtube = String(d.youtube || "").trim().slice(0, 300);
  if (youtube && !/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(youtube)) throw new Error("Le lien doit être un lien YouTube.");
  const patron = m.role === "Patron";
  const nombre = (v, nom) => { const n = Number(v); if (v === "" || v === null || v === undefined) return ""; if (isNaN(n) || n < 0) throw new Error(nom + " invalide."); return n; };
  const pourcent = (v, nom) => { const n = nombre(v, nom); if (n !== "" && n > 1) throw new Error(nom + " invalide (100 % maximum)."); return n; };
  // Featurings demandés : artistes connus, sans doublon, différents de l'artiste principal
  const demandes = Array.isArray(d.feats) ? d.feats : [];
  if (demandes.length && !artiste) throw new Error("Choisis d'abord l'artiste principal avant d'ajouter des featurings.");
  if (demandes.length > MAX_FEATURINGS) throw new Error("Trop de featurings (" + MAX_FEATURINGS + " maximum).");
  const vus = {};
  demandes.forEach((x) => {
    const id = String((x && x.artiste) || "").trim();
    if (!id) throw new Error("Un featuring n'a pas d'artiste : choisis-le ou retire la ligne.");
    if (!artistes.some((a) => a.id === id)) throw new Error("Artiste inconnu dans les featurings : vérifie l'onglet Artistes.");
    if (id === artiste) throw new Error("L'artiste principal ne peut pas être aussi en featuring.");
    if (vus[id]) throw new Error("Un même artiste est en double dans les featurings.");
    vus[id] = true;
  });
  return avecVerrou(() => {
    const f = feuilleTitres();
    const reg = lireReglages();
    const pctArtiste = (id) => { const a = artistes.find((x) => x.id === id); return a ? a.pct : ""; };
    const t = d.id ? lireTitres(f).find((x) => x.id === String(d.id)) : null;
    if (d.id && !t) throw new Error("Titre introuvable (la liste a peut-être changé : recharge la page).");
    // % de chaque featuring : fixé par un patron ; pour le staff, on garde le % déjà enregistré (0 % si nouveau)
    const anciens = t ? lireFeats(f.getRange(t.ligne, T.feats + 1).getValue()) : [];
    const feats = demandes.map((x) => {
      const id = String(x.artiste).trim();
      const ancien = anciens.find((y) => y.id === id);
      return { id, pct: patron ? (pourcent(x.pct, "Pourcentage du featuring") || 0) : (ancien ? ancien.pct : 0) };
    });
    // % de l'artiste principal
    let pctPrincipal;
    if (!artiste) pctPrincipal = "";
    else if (patron) pctPrincipal = (d.pct === "" || d.pct == null) ? pctArtiste(artiste) : pourcent(d.pct, "Pourcentage");
    else pctPrincipal = t && artiste === t.artiste ? t.pct : pctArtiste(artiste);
    const total = (Number(pctPrincipal) || 0) + feats.reduce((s, x) => s + x.pct, 0);
    if (total > 1.00001) throw new Error("Le total des pourcentages des artistes dépasse 100 % (" + Math.round(total * 1000) / 10 + " %).");
    const fe = ecrireFeats(feats);
    if (!t) {
      ajouterLigneTitre(f, {
        titre, artiste, date, youtube, enLigne: !!d.enLigne,
        achats: patron ? nombre(d.achats, "Nombre d'achats") || 0 : 0,
        prix: patron && d.prix !== "" && d.prix !== undefined ? nombre(d.prix, "Valeur d'un achat") : reg.prix,
        pct: pctPrincipal, feats
      });
      return { ok: true };
    }
    const r = t.ligne;
    f.getRange(r, T.titre + 1, 1, 5).setValues([[titre, artiste, date ? "'" + date : "", youtube, d.enLigne ? "Oui" : "Non"]]);
    if (patron) {
      f.getRange(r, T.achats + 1, 1, 3).setValues([[nombre(d.achats, "Nombre d'achats") || 0, (d.prix === "" || d.prix == null) ? reg.prix : nombre(d.prix, "Valeur d'un achat"), pctPrincipal]]);
    } else {
      f.getRange(r, T.pct + 1).setValue(pctPrincipal);
    }
    f.getRange(r, T.feats + 1, 1, 2).setValues([[fe.texte, fe.total]]);
    f.getRange(r, T.valeur + 1, 1, 3).setFormulas([formulesTitre(r)]);
    return { ok: true };
  });
}

function titre_supprimer(req) {
  membreConnecte(req, ["Patron"]);
  return avecVerrou(() => {
    const f = feuilleTitres();
    const t = lireTitres(f).find((x) => x.id === String(req.id));
    if (!t) throw new Error("Titre introuvable.");
    f.deleteRow(t.ligne);
    return { ok: true };
  });
}

// Tableau de bord : tout pour Patron et Staff, seulement ses titres pour un artiste
function tableau(req) {
  const m = membreConnecte(req, ["Patron", "Staff", "Artiste"]);
  let titres = lireTitres(feuilleTitres());
  if (m.role === "Artiste") {
    if (!m.artiste) return { ok: true, vue: "artiste", relie: false, titres: [], reglages: lireReglages() };
    titres = titres.filter((t) => t.participants.some((x) => x.id === m.artiste));
    const a = lireArtistes().find((x) => x.id === m.artiste);
    return { ok: true, vue: "artiste", relie: true, artiste: a ? { id: a.id, nom: a.nom, pct: a.pct } : { id: m.artiste, nom: m.artiste, pct: 0 },
      // Pour un artiste : SON % et SA part sur chaque titre (principal ou featuring), sans le détail des autres
      titres: titres.map((t) => { const moi = t.participants.find((x) => x.id === m.artiste);
        return { titre: t.titre, date: t.date, achats: t.achats, valeur: t.valeur, pct: moi.pct, partArtiste: moi.part, partLabel: t.partLabel, enLigne: t.enLigne,
          role: moi.principal ? "Principal" : "Featuring", credits: t.participants.map((x) => x.nom) }; }),
      reglages: lireReglages() };
  }
  return { ok: true, vue: "label", titres: titres.map(sansLigne), artistes: lireArtistes().map(sansLigne), reglages: lireReglages() };
}

function sansLigne(t) {
  const o = Object.assign({}, t);
  delete o.ligne;
  return o;
}

/* =====================================================================
   7) IMAGES : photos de profil et visuels des artistes
   Les images sont rangées dans un dossier « Rek13 Records — Images »
   de ton Google Drive, visibles par lien (pour s'afficher sur le site).
   ===================================================================== */
const TAILLE_MAX_IMAGE = 3 * 1024 * 1024; // 3 Mo après compression

function dossierImages() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("DOSSIER_IMAGES");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const d = DriveApp.createFolder("Rek13 Records — Images");
  props.setProperty("DOSSIER_IMAGES", d.getId());
  return d;
}

function urlImage(fichierId) { return "https://lh3.googleusercontent.com/d/" + fichierId; }

function idDepuisUrl(url) {
  const m = String(url || "").match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : "";
}

function supprimerAncienne(url) {
  const id = idDepuisUrl(url);
  if (!id) return;
  try {
    const f = DriveApp.getFileById(id);
    const dossier = dossierImages().getId();
    const parents = f.getParents();
    while (parents.hasNext()) { if (parents.next().getId() === dossier) { f.setTrashed(true); return; } }
  } catch (e) {}
}

// Qui peut modifier quoi : son propre avatar ; les visuels d'un artiste = Patron, Staff, ou l'artiste lui-même
function cibleImage(req, m) {
  const cible = String(req.cible || "");
  if (cible === "avatar") return { cible };
  if (/^studio[123]$/.test(cible)) {
    if (m.role !== "Patron") throw new Error("Réservé aux patrons.");
    return { cible };
  }
  if (cible !== "photo" && cible !== "banniere") throw new Error("Type d'image inconnu.");
  const a = lireArtistes().find((x) => x.id === String(req.artiste || ""));
  if (!a) throw new Error("Artiste introuvable.");
  if (m.role === "Artiste" && m.artiste !== a.id) throw new Error("Tu ne peux modifier que ta propre fiche.");
  return { cible, artiste: a };
}

function ecrireImage(m, c, url) {
  if (c.cible === "avatar") {
    const f = feuille();
    const actuel = trouverParCle(lireMembres(f), m.cle);
    const ancienne = actuel.photo;
    f.getRange(actuel.ligne, C.photo + 1).setValue(url);
    return ancienne;
  }
  if (/^studio[123]$/.test(c.cible)) {
    const cle = "studio" + c.cible.slice(-1);
    const ancienne = lireContact()[cle] || "";
    ecrireReglage(CLES_CONTACT[cle], url);
    return ancienne;
  }
  const a = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_ARTISTES);
  const col = c.cible === "photo" ? 5 : 6;
  const art = lireArtistes().find((x) => x.id === c.artiste.id);
  const ancienne = c.cible === "photo" ? art.photo : art.banniere;
  a.getRange(art.ligne, col).setValue(url);
  return ancienne;
}

function image_envoyer(req) {
  const m = membreConnecte(req, ["Patron", "Staff", "Artiste"]);
  const c = cibleImage(req, m);
  const donnees = String(req.donnees || "").replace(/^data:image\/[a-z]+;base64,/, "");
  if (!donnees) throw new Error("Aucune image reçue.");
  const octets = Utilities.base64Decode(donnees);
  if (octets.length > TAILLE_MAX_IMAGE) throw new Error("Image trop lourde (3 Mo maximum).");
  const nom = (c.cible === "avatar" ? "avatar-" + (m.id || "membre") : c.artiste ? c.cible + "-" + c.artiste.id : c.cible) + "-" + Date.now() + ".jpg";
  const fichier = dossierImages().createFile(Utilities.newBlob(octets, "image/jpeg", nom));
  fichier.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const url = urlImage(fichier.getId());
  const ancienne = avecVerrou(() => ecrireImage(m, c, url));
  supprimerAncienne(ancienne);
  return { ok: true, url };
}

function image_retirer(req) {
  const m = membreConnecte(req, ["Patron", "Staff", "Artiste"]);
  const c = cibleImage(req, m);
  const ancienne = avecVerrou(() => ecrireImage(m, c, ""));
  supprimerAncienne(ancienne);
  return { ok: true };
}

// Public : titres en ligne + visuels des artistes (aucun chiffre)
function public_site() {
  return {
    ok: true,
    titres: public_titres().titres,
    artistes: lireArtistes().map((a) => ({ id: a.id, nom: a.nom, role: a.role, style: a.style, vraiNom: a.vraiNom, bio: a.bio, reseaux: a.reseaux, photo: a.photo, banniere: a.banniere, visible: a.visible })),
    contact: contactPublic()
  };
}

/* =====================================================================
   8) LABEL & CONTACT
   Onglet « Contacts » : un contact par ligne (nom, numéro).
   Les textes et les 3 captures du studio sont dans l'onglet « Réglages ».
   ===================================================================== */
const ONGLET_CONTACTS = "Contacts";
const CLES_CONTACT = {
  intro: "Contact : introduction",
  ligne: "Contact : ligne directe",
  studioTexte: "Studio : description",
  studio1: "Studio : capture 1",
  studio2: "Studio : capture 2",
  studio3: "Studio : capture 3"
};

function installerContact(ss) {
  let f = ss.getSheetByName(ONGLET_CONTACTS);
  if (!f) {
    f = ss.insertSheet(ONGLET_CONTACTS);
    f.appendRow(["Nom", "Numéro"]);
  }
  f.getRange(1, 1, 1, 2).setValues([["Nom", "Numéro"]]).setFontWeight("bold").setFontColor("#ffffff").setBackground("#800303");
  f.setFrozenRows(1);
  f.setColumnWidths(1, 2, 220);
  f.getRange(2, 2, 300, 1).setNumberFormat("@");
}

function feuilleReglages() {
  const g = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_REGLAGES);
  if (!g) throw new Error("Onglet « Réglages » introuvable : relance la fonction installer().");
  return g;
}

function ecrireReglage(libelle, valeur) {
  const g = feuilleReglages();
  const n = g.getLastRow() - 1;
  const cles = n > 0 ? g.getRange(2, 1, n, 1).getValues().map((x) => String(x[0]).trim()) : [];
  const i = cles.indexOf(libelle);
  if (i >= 0) g.getRange(i + 2, 2).setValue(valeur);
  else g.appendRow([libelle, valeur]);
}

function lireContact() {
  const g = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_REGLAGES);
  const o = { intro: "", ligne: "", studioTexte: "", studio1: "", studio2: "", studio3: "" };
  if (g && g.getLastRow() > 1) {
    const inverse = {};
    Object.keys(CLES_CONTACT).forEach((k) => (inverse[CLES_CONTACT[k]] = k));
    g.getRange(2, 1, g.getLastRow() - 1, 2).getValues().forEach(([k, v]) => {
      const cle = inverse[String(k).trim()];
      if (cle) o[cle] = String(v || "");
    });
  }
  const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_CONTACTS);
  o.telephones = f && f.getLastRow() > 1
    ? f.getRange(2, 1, f.getLastRow() - 1, 2).getValues()
        .map((v) => ({ nom: String(v[0] || "").trim(), numero: String(v[1] || "").trim() }))
        .filter((t) => t.nom || t.numero)
    : [];
  return o;
}

function contactPublic() {
  const c = lireContact();
  return {
    intro: c.intro,
    ligneDirecte: c.ligne,
    telephones: c.telephones,
    studio: { texte: c.studioTexte, images: [c.studio1, c.studio2, c.studio3].filter(Boolean) }
  };
}

function contact_lire(req) {
  membreConnecte(req, ["Patron"]);
  return { ok: true, contact: lireContact() };
}

function contact_enregistrer(req) {
  membreConnecte(req, ["Patron"]);
  const d = req.contact || {};
  const texte = (v, max) => String(v || "").trim().slice(0, max);
  const telephones = (Array.isArray(d.telephones) ? d.telephones : []).slice(0, 30)
    .map((t) => ({ nom: texte(t && t.nom, 80), numero: texte(t && t.numero, 40) }))
    .filter((t) => t.nom || t.numero);
  return avecVerrou(() => {
    ecrireReglage(CLES_CONTACT.intro, texte(d.intro, 500));
    ecrireReglage(CLES_CONTACT.ligne, texte(d.ligne, 300));
    ecrireReglage(CLES_CONTACT.studioTexte, texte(d.studioTexte, 600));
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let f = ss.getSheetByName(ONGLET_CONTACTS);
    if (!f) { installerContact(ss); f = ss.getSheetByName(ONGLET_CONTACTS); }
    if (f.getLastRow() > 1) f.getRange(2, 1, f.getLastRow() - 1, 2).clearContent();
    if (telephones.length) f.getRange(2, 1, telephones.length, 2).setValues(telephones.map((t) => [t.nom, "'" + t.numero]));
    return { ok: true };
  });
}

/* =====================================================================
   9) FICHES ARTISTES
   Créer : Patron, Staff. Modifier : Patron, Staff (le % : Patron seulement),
   l'artiste lui-même pour sa bio, son style, son vrai nom et ses réseaux.
   Supprimer : Patron.
   ===================================================================== */
// Réseaux : une ligne par lien, « Nom | https://… » (ex. « Instagram | https://instagram.com/… »)
function lireReseaux(v) {
  return String(v || "").split(/\n+/).map((l) => {
    const i = l.indexOf("|");
    const nom = (i >= 0 ? l.slice(0, i) : "").trim();
    const lien = (i >= 0 ? l.slice(i + 1) : l).trim();
    return { nom: nom || "Lien", lien };
  }).filter((r) => /^https?:\/\//i.test(r.lien));
}
function ecrireReseaux(liste) {
  return (Array.isArray(liste) ? liste : []).slice(0, 10)
    .map((r) => ({ nom: String((r && r.nom) || "").replace(/[|\n]/g, " ").trim().slice(0, 40), lien: String((r && r.lien) || "").trim().slice(0, 300) }))
    .filter((r) => /^https?:\/\//i.test(r.lien))
    .map((r) => (r.nom || "Lien") + " | " + r.lien).join("\n");
}
function identifiant(nom) {
  return String(nom || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

function artiste_enregistrer(req) {
  const m = membreConnecte(req, ["Patron", "Staff", "Artiste"]);
  const d = req.artiste || {};
  const texte = (v, max) => String(v || "").trim().slice(0, max);
  return avecVerrou(() => {
    const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_ARTISTES);
    if (!f) throw new Error("Onglet « Artistes » introuvable : relance la fonction installer().");
    const tous = lireArtistes();
    const existant = d.id ? tous.find((a) => a.id === String(d.id)) : null;
    if (d.id && !existant) throw new Error("Artiste introuvable (la liste a peut-être changé : recharge la page).");
    if (!existant && m.role === "Artiste") throw new Error("Seuls les patrons et le staff peuvent ajouter un artiste.");
    if (existant && m.role === "Artiste" && m.artiste !== existant.id) throw new Error("Tu ne peux modifier que ta propre fiche.");
    const nom = texte(d.nom, 60);
    if (m.role !== "Artiste" && nom.length < 2) throw new Error("Le nom de l'artiste est obligatoire.");
    const commun = [texte(d.style, 60), texte(d.vraiNom, 60), texte(d.bio, 1500), ecrireReseaux(d.reseaux)];
    const lirePct = () => { const n = Number(d.pct); if (d.pct === "" || d.pct == null || isNaN(n) || n < 0 || n > 1) throw new Error("Pourcentage invalide."); return n; };
    // Tout est vérifié avant la première écriture : une erreur ne laisse jamais une fiche à moitié modifiée
    const pctVal = m.role === "Patron" && d.pct !== undefined ? lirePct() : null;
    if (!existant) {
      const id = identifiant(d.idSouhaite || nom);
      if (!id) throw new Error("Impossible de créer un identifiant à partir de ce nom.");
      if (tous.some((a) => a.id === id)) throw new Error("Un artiste utilise déjà l'identifiant « " + id + " ». Choisis un autre nom ou identifiant.");
      f.appendRow([id, nom, pctVal === null ? 0 : pctVal, "", "", "", texte(d.role, 60) || "Artiste", commun[0], commun[1], commun[2], commun[3], d.visible === false ? "Non" : "Oui"]);
      return { ok: true, id };
    }
    const r = existant.ligne;
    f.getRange(r, A.style + 1, 1, 4).setValues([commun]);
    if (m.role !== "Artiste") {
      f.getRange(r, A.nom + 1).setValue(nom);
      f.getRange(r, A.role + 1).setValue(texte(d.role, 60));
      f.getRange(r, A.visible + 1).setValue(d.visible === false ? "Non" : "Oui");
    }
    if (pctVal !== null) f.getRange(r, A.pct + 1).setValue(pctVal);
    return { ok: true, id: existant.id };
  });
}

function artiste_supprimer(req) {
  membreConnecte(req, ["Patron"]);
  let photos = [];
  const r = avecVerrou(() => {
    const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_ARTISTES);
    const a = lireArtistes().find((x) => x.id === String(req.id));
    if (!a) throw new Error("Artiste introuvable.");
    const titres = lireTitres(feuilleTitres()).filter((t) => t.participants.some((x) => x.id === a.id) || t.artiste === a.id).length;
    if (titres && !req.confirme) return { ok: false, erreur: "TITRES_LIES", titres };
    photos = [a.photo, a.banniere];
    f.deleteRow(a.ligne);
    return { ok: true };
  });
  photos.forEach(supprimerAncienne);
  return r;
}
