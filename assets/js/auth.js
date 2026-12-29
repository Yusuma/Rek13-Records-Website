/* =====================================================================
   REK13 RECORDS — CONNEXION DISCORD ET ESPACE MEMBRES
   Les données sont dans ton Google Sheets, via le script Google.
   Pas besoin de toucher ce fichier : les réglages sont dans config.js
   ===================================================================== */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const main = $("#contenu");
  const page = document.body.dataset.page;
  const CFG = typeof REK13_CONNEXION !== "undefined" ? REK13_CONNEXION : {};
  const ARTISTES_SITE = typeof REK13 !== "undefined" ? REK13.artistes : [];
  let ARTISTES = ARTISTES_SITE.slice(); // remplacée par la liste du Google Sheets dès qu'elle est chargée
  const chargerArtistes = async () => { try { const l = (await api("artistes_liste")).artistes; if (l.length) ARTISTES = l.map((a) => Object.assign({}, a, { nom: a.nom || (ARTISTES_SITE.find((x) => x.id === a.id) || {}).nom || a.id })); } catch (e) {} return ARTISTES; };
  const ROLES = ["Patron", "Staff", "Artiste", "En attente"];
  const CLE_JETON = "rek13_session";
  const urlEspace = () => new URL("espace.html", location.href).href.split("#")[0].split("?")[0];

  const carte = (contenu) => `<section class="band motif connexion-fond"><div class="wrap"><div class="bientot cadre">${contenu}</div></div></section>`;
  const logoDiscord = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18.2 18.2 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.8 19.8 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>`;

  if (!CFG.script || !CFG.discord) {
    main.innerHTML = carte(`<img src="assets/img/logo-small.png" alt=""><h2>Espace membres</h2>
      <p class="sous-titre" style="margin:0 auto">La connexion n'est pas encore branchée : il faut remplir <code>config.js</code> (voir le guide de connexion).</p>`);
    return;
  }

  /* ---------- Outils ---------- */
  const stock = {
    lire: () => { try { return localStorage.getItem(CLE_JETON) || ""; } catch (e) { return ""; } },
    ecrire: (v) => { try { v ? localStorage.setItem(CLE_JETON, v) : localStorage.removeItem(CLE_JETON); } catch (e) {} }
  };
  const toast = (m) => {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 3200);
  };
  class Expiree extends Error {}
  async function api(action, donnees = {}) {
    let rep;
    try {
      rep = await fetch(CFG.script, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // évite le blocage CORS de Google
        body: JSON.stringify({ action, jeton: stock.lire(), ...donnees })
      });
    } catch (e) { throw new Error("Le script Google ne répond pas. Vérifie ta connexion ou l'URL dans config.js."); }
    let j;
    try { j = await rep.json(); } catch (e) { throw new Error("Réponse illisible du script Google : vérifie qu'il est déployé en « Application Web » accessible à « Tout le monde »."); }
    if (!j.ok) {
      if (j.erreur === "SESSION_EXPIREE") { stock.ecrire(""); if (action !== "moi") versConnexion("Ta session a expiré, reconnecte-toi."); throw new Expiree("Session expirée"); }
      throw new Error(j.erreur || "Erreur inconnue");
    }
    return j;
  }
  const versConnexion = (msg) => location.replace("membres.html" + (msg ? "#erreur=" + encodeURIComponent(msg) : ""));

  /* =====================================================================
     PAGE CONNEXION (membres.html)
     ===================================================================== */
  function pageConnexion() {
    if (stock.lire()) { location.replace("espace.html"); return; }
    const err = new URLSearchParams(location.hash.slice(1)).get("erreur");
    main.innerHTML = carte(`<img src="assets/img/logo-small.png" alt="">
      <h2>Espace membres</h2>
      <p class="sous-titre" style="margin:0 auto 26px">Réservé aux patrons, au staff et aux artistes du label. Connecte-toi avec ton compte Discord.</p>
      ${err ? `<p class="alerte">${esc(err)}</p>` : ""}
      <button class="btn btn-discord" id="discord">${logoDiscord}<span>Se connecter avec Discord</span></button>
      <p class="note-petite">Ton pseudo Discord doit être enregistré par un patron. Sinon, ta demande apparaîtra « en attente » et un patron pourra la valider.</p>`);
    $("#discord").onclick = () => {
      const etat = Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { sessionStorage.setItem("rek13_etat", etat); } catch (e) {}
      const p = new URLSearchParams({ client_id: CFG.discord, response_type: "code", redirect_uri: urlEspace(), scope: "identify", state: etat });
      $("#discord").disabled = true;
      $("#discord span").textContent = "Redirection vers Discord…";
      location.href = "https://discord.com/oauth2/authorize?" + p.toString();
    };
  }

  /* =====================================================================
     ESPACE MEMBRES (espace.html)
     ===================================================================== */
  const S = { profil: null };
  const MODULES = [
    { id: "accueil", nom: "Accueil", roles: ["Artiste", "Staff", "Patron"] },
    { id: "tableau", nom: "Tableau de bord", roles: ["Artiste", "Staff", "Patron"] },
    { id: "titres", nom: "Titres & sons", roles: ["Staff", "Patron"] },
    { id: "artistes", nom: "Artistes", roles: ["Artiste", "Staff", "Patron"] },
    { id: "actus", nom: "Actus", roles: ["Staff", "Patron"], bientot: true },
    { id: "label", nom: "Label & contact", roles: ["Patron"] },
    { id: "membres", nom: "Membres", roles: ["Patron"] },
    { id: "compte", nom: "Mon compte", roles: ["Artiste", "Staff", "Patron"] }
  ];
  const classeRole = (r) => "role-" + String(r).toLowerCase().replace(/\s+/g, "_");
  const avatar = (p, t = 44) => {
    const lettre = esc((p.nom || p.pseudo || "?")[0].toUpperCase());
    return p.avatar
      ? `<img class="avatar" src="${esc(p.avatar)}" alt="" width="${t}" height="${t}" style="width:${t}px;height:${t}px" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;avatar vide-av&quot; style=&quot;width:${t}px;height:${t}px&quot;>${lettre}</span>'">`
      : `<span class="avatar vide-av" style="width:${t}px;height:${t}px">${lettre}</span>`;
  };
  const erreurBloquante = (titre, texte) => {
    main.innerHTML = carte(`<h2>${esc(titre)}</h2><p class="sous-titre" style="margin:0 auto 22px">${esc(texte)}</p>
      <div class="actions-centre"><button class="btn" id="reessayer">Réessayer</button><button class="btn contour" id="deco">Se déconnecter</button></div>`);
    $("#reessayer").onclick = () => location.reload();
    $("#deco").onclick = deconnexion;
  };

  async function pageEspace() {
    main.innerHTML = carte(`<h2>Connexion…</h2><p class="sous-titre" style="margin:0 auto">Un instant, on vérifie ton compte.</p>`);
    const q = new URLSearchParams(location.search);
    // Retour de Discord
    if (q.get("error")) { history.replaceState(null, "", "espace.html"); return versConnexion("Connexion annulée sur Discord."); }
    if (q.get("code")) {
      let attendu = "";
      try { attendu = sessionStorage.getItem("rek13_etat") || ""; sessionStorage.removeItem("rek13_etat"); } catch (e) {}
      const code = q.get("code");
      history.replaceState(null, "", "espace.html");
      if (!attendu || attendu !== q.get("state")) return versConnexion("La connexion n'a pas pu être vérifiée. Recommence depuis cette page.");
      try {
        const r = await api("connexion", { code, redirect_uri: urlEspace() });
        stock.ecrire(r.jeton);
        S.profil = r.profil;
      } catch (e) { return versConnexion(e.message); }
    } else {
      if (!stock.lire()) return versConnexion();
      try { S.profil = (await api("moi")).profil; }
      catch (e) {
        if (e instanceof Expiree) return versConnexion("Ta session a expiré, reconnecte-toi.");
        return erreurBloquante("Connexion impossible", e.message);
      }
    }
    if (S.profil.role === "En attente") return enAttente();
    coquille();
  }

  function enAttente() {
    const p = S.profil;
    main.innerHTML = carte(`${avatar(p, 84)}<h2 style="margin-top:16px">Bienvenue ${esc(p.nom)}</h2>
      <p class="sous-titre" style="margin:0 auto 22px">Ton compte Discord est bien relié. Il est <b>en attente de validation</b> : un patron du label doit te donner un rôle. Reviens ici une fois que c'est fait.</p>
      <div class="actions-centre"><button class="btn" id="verif">Vérifier à nouveau</button><button class="btn contour" id="deco">Se déconnecter</button></div>`);
    $("#verif").onclick = () => location.reload();
    $("#deco").onclick = deconnexion;
  }

  function deconnexion() {
    stock.ecrire("");
    location.replace("membres.html");
  }

  function coquille() {
    const p = S.profil;
    const mods = MODULES.filter((m) => m.roles.includes(p.role));
    main.innerHTML = `<section class="admin"><div class="wrap admin-grille">
      <aside class="admin-cote">
        <div class="moi">${avatar(p)}<div><b>${esc(p.nom)}</b><span class="role-tag ${classeRole(p.role)}">${esc(p.role)}</span></div></div>
        <nav class="admin-nav" id="adminNav">${mods.map((m) => `<a href="#${m.id}" data-m="${m.id}">${esc(m.nom)}${m.bientot ? "<small>bientôt</small>" : ""}${m.id === "membres" ? '<span class="pastille" id="pastille" hidden></span>' : ""}</a>`).join("")}</nav>
        <button class="btn contour btn-plein" id="deco">Se déconnecter</button>
      </aside>
      <div class="admin-zone" id="zone"></div></div></section>`;
    $("#deco").onclick = deconnexion;
    if (!coquille.ok) { window.addEventListener("hashchange", () => S.profil && $("#zone") && route()); coquille.ok = true; }
    route();
    if (p.role === "Patron") api("membres_liste").then((r) => majPastille(r.membres)).catch(() => {});
  }
  function majPastille(membres) {
    const n = membres.filter((m) => m.role === "En attente").length;
    const b = $("#pastille");
    if (b) { b.hidden = !n; b.textContent = n || ""; }
  }

  function route() {
    const mods = MODULES.filter((m) => m.roles.includes(S.profil.role));
    let id = location.hash.slice(1);
    if (!mods.some((m) => m.id === id)) id = "accueil";
    document.querySelectorAll("#adminNav a").forEach((a) => a.classList.toggle("actif", a.dataset.m === id));
    const m = mods.find((x) => x.id === id);
    const zone = $("#zone");
    if (m.bientot) { zone.innerHTML = `<h1 class="admin-titre">${esc(m.nom)}</h1><div class="vide">Ce module arrive à la prochaine étape.</div>`; return; }
    ({ accueil: vueAccueil, membres: vueMembres, compte: vueCompte, titres: vueTitres, tableau: vueTableau, artistes: vueArtistes, label: vueLabel })[id](zone);
  }

  async function vueAccueil(zone) {
    const p = S.profil;
    if (p.artiste) await chargerArtistes();
    const art = p.artiste && ARTISTES.find((a) => a.id === p.artiste);
    zone.innerHTML = `<h1 class="admin-titre">Salut ${esc(p.nom)}</h1>
      <p class="sous-titre">Tu es connecté en tant que <b>${esc(p.role)}</b>${art ? `, lié à la fiche de <b>${esc(art.nom)}</b>` : ""}.</p>
      <div class="tuiles">${MODULES.filter((m) => m.roles.includes(p.role) && m.id !== "accueil").map((m) => `<a class="tuile" href="#${m.id}"><b>${esc(m.nom)}</b><span>${m.bientot ? "Bientôt disponible" : "Ouvrir"}</span></a>`).join("")}</div>`;
  }

  const optsRole = (r) => ROLES.map((k) => `<option ${k === r ? "selected" : ""}>${k}</option>`).join("");
  const optsArt = (id) => `<option value="">— Aucune —</option>` + ARTISTES.map((a) => `<option value="${esc(a.id)}" ${a.id === id ? "selected" : ""}>${esc(a.nom)}</option>`).join("");

  async function vueMembres(zone) {
    chargement(zone, "Membres");
    await chargerArtistes();
    zone.innerHTML = `<h1 class="admin-titre">Membres</h1>
      <p class="sous-titre">Pré-enregistre les pseudos Discord, choisis les rôles et relie les artistes à leur fiche. Tout est aussi visible dans l'onglet « Membres » de ton Google Sheets.</p>
      <form class="panneau ajout" id="ajout">
        <h3>Ajouter un membre</h3>
        <div class="ajout-grille">
          <label>Pseudo Discord<input id="nPseudo" placeholder="ex. jaze_rp" required autocomplete="off"></label>
          <label>Rôle<select id="nRole">${optsRole("Artiste")}</select></label>
          <label>Fiche artiste<select id="nArt">${optsArt("")}</select></label>
          <button class="btn">Ajouter</button>
        </div>
        <p class="note-petite" style="text-align:left;margin:0">Le pseudo, c'est l'identifiant Discord unique (celui sous le nom, sans le @). La personne pourra se connecter tout de suite.</p>
      </form>
      <div id="liste" class="vide" style="margin-top:22px">Chargement…</div>`;
    $("#ajout").onsubmit = async (e) => {
      e.preventDefault();
      const b = e.submitter || $("#ajout button"); b.disabled = true;
      try { await api("membre_ajouter", { pseudo: $("#nPseudo").value, role: $("#nRole").value, artiste: $("#nArt").value }); toast("Membre ajouté"); vueMembres(zone); }
      catch (err) { toast(err.message); b.disabled = false; }
    };
    let membres;
    try { membres = (await api("membres_liste")).membres; }
    catch (e) { $("#liste").textContent = e.message; return; }
    majPastille(membres);
    const ordre = { "En attente": 0, Patron: 1, Staff: 2, Artiste: 3 };
    membres.sort((a, b) => ordre[a.role] - ordre[b.role] || String(a.nom).localeCompare(String(b.nom), "fr"));
    $("#liste").className = "membres-liste";
    $("#liste").innerHTML = membres.map((m) => {
      const moi = m.cle === S.profil.cle;
      const etat = m.relie ? (m.vu ? "Vu le " + new Date(m.vu).toLocaleDateString("fr-FR") : "Relié à Discord") : "Jamais connecté";
      return `<div class="membre ${m.role === "En attente" ? "attente" : ""}" data-cle="${esc(m.cle)}">
        <div class="membre-id">${avatar(m)}<div><b>${esc(m.nom)}${moi ? " (toi)" : ""}</b><span>@${esc(m.pseudo)}</span><span>${etat}</span></div></div>
        <label>Rôle<select class="r" ${moi ? "disabled" : ""}>${optsRole(m.role)}</select></label>
        <label>Fiche artiste<select class="a">${optsArt(m.artiste)}</select></label>
        <div class="membre-actions"><button class="btn enr">Enregistrer</button>${moi ? "" : '<button class="btn contour danger sup">Retirer</button>'}</div></div>`;
    }).join("") || `<div class="vide">Aucun membre.</div>`;
    document.querySelectorAll(".membre").forEach((el) => {
      const cle = el.dataset.cle;
      el.querySelector(".enr").onclick = async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try { await api("membre_modifier", { cle, role: el.querySelector(".r").value, artiste: el.querySelector(".a").value }); toast("Membre mis à jour"); vueMembres(zone); }
        catch (err) { toast(err.message); b.disabled = false; }
      };
      const sup = el.querySelector(".sup");
      if (sup) sup.onclick = () => {
        const nom = el.querySelector("b").textContent;
        const box = el.querySelector(".membre-actions");
        box.innerHTML = `<span class="confirm">Retirer ${esc(nom)} ? Il ne pourra plus se connecter.</span><button class="btn danger oui">Oui, retirer</button><button class="btn contour non">Annuler</button>`;
        box.querySelector(".non").onclick = () => vueMembres(zone);
        box.querySelector(".oui").onclick = async (ev) => {
          ev.currentTarget.disabled = true;
          try { await api("membre_supprimer", { cle }); toast("Membre retiré"); vueMembres(zone); }
          catch (err) { toast(err.message); vueMembres(zone); }
        };
      };
    });
  }

  function vueCompte(zone) {
    const p = S.profil;
    zone.innerHTML = `<h1 class="admin-titre">Mon compte</h1>
      <div class="panneau"><div class="moi grand">${avatar(p, 72)}<div><b>${esc(p.nom)}</b><span>@${esc(p.pseudo)}</span><span class="role-tag ${classeRole(p.role)}">${esc(p.role)}</span></div></div>
      <div class="photo-actions"><button type="button" class="btn contour" id="avChanger">Changer ma photo de profil</button>${p.photoPerso ? '<button type="button" class="btn-lien" id="avDiscord">Revenir à mon avatar Discord</button>' : ""}</div>
      <form id="fNom" class="form-ligne"><label>Nom affiché<input id="nom" value="${esc(p.nom)}" maxlength="60" required></label><button class="btn">Enregistrer</button></form>
      <p class="note-petite" style="text-align:left;margin:0">Tu te connectes avec Discord : pas de mot de passe ici. Ta session dure 7 jours. Ton rôle ne peut être changé que par un patron.</p></div>`;
    $("#fNom").onsubmit = async (e) => {
      e.preventDefault();
      try { await api("changer_mon_nom", { nom: $("#nom").value }); S.profil = (await api("moi")).profil; toast("Nom mis à jour"); coquille(); location.hash = "compte"; }
      catch (err) { toast(err.message); }
    };
    const rafraichir = async (msg) => { S.profil = (await api("moi")).profil; toast(msg); coquille(); location.hash = "compte"; };
    $("#avChanger").onclick = (ev) => envoyerImage(ev.currentTarget, { cible: "avatar" }, { carre: 256 }, () => rafraichir("Photo de profil mise à jour"));
    if ($("#avDiscord")) $("#avDiscord").onclick = async (ev) => {
      ev.currentTarget.disabled = true;
      try { await api("image_retirer", { cible: "avatar" }); await rafraichir("Avatar Discord rétabli"); } catch (err) { toast(err.message); ev.currentTarget.disabled = false; }
    };
  }

  /* =====================================================================
     COMPTA : outils communs
     ===================================================================== */
  const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
  let DEVISE = "";
  const argent = (v) => (v === null || v === undefined || v === "") ? "–" : nf.format(Math.round(v)) + (DEVISE ? "\u202f" + DEVISE : "");
  const pct = (v) => (v === null || v === undefined || v === "") ? "–" : Math.round(v * 1000) / 10 + "\u202f%";
  const dateCourte = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "–";
  const somme = (l, k) => l.reduce((t, x) => t + (Number(x[k]) || 0), 0);
  // « Jaze feat. Nova Léa & Kilo »
  const credits = (noms) => { const l = (noms || []).filter(Boolean); if (l.length < 2) return l[0] || ""; const f = l.slice(1); return l[0] + " feat. " + (f.length > 1 ? f.slice(0, -1).join(", ") + " & " + f.at(-1) : f[0]); };
  const idYt = (u) => { const m = String(u || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ""; };
  const chargement = (zone, titre) => { zone.innerHTML = `<h1 class="admin-titre">${esc(titre)}</h1><div class="vide">Chargement…</div>`; };
  const echec = (zone, titre, e) => { zone.innerHTML = `<h1 class="admin-titre">${esc(titre)}</h1><div class="vide">${esc(e.message)}</div>`; };
  const kpis = (liste) => `<div class="kpis">${liste.map(([l, v, cl]) => `<div class="kpi ${cl || ""}"><span>${esc(l)}</span><b>${v}</b></div>`).join("")}</div>`;
  const barre = (a, l, u) => { const t = a + l + u || 1; return `<div class="partage" aria-hidden="true"><i class="p-art" style="width:${a / t * 100}%"></i><i class="p-lab" style="width:${l / t * 100}%"></i><i class="p-non" style="width:${u / t * 100}%"></i></div>`; };

  /* =====================================================================
     TABLEAU DE BORD
     ===================================================================== */
  async function vueTableau(zone) {
    chargement(zone, "Tableau de bord");
    let d;
    try { d = await api("tableau"); } catch (e) { return echec(zone, "Tableau de bord", e); }
    DEVISE = d.reglages.devise || "";
    if (d.vue === "artiste") {
      if (!d.relie) { zone.innerHTML = `<h1 class="admin-titre">Tableau de bord</h1><div class="vide">Ton compte n'est pas encore relié à une fiche d'artiste. Demande à un patron de le faire dans « Membres ».</div>`; return; }
      const t = d.titres;
      zone.innerHTML = `<h1 class="admin-titre">${esc(d.artiste.nom)}</h1>
        <p class="sous-titre">Ton contrat : ${pct(d.artiste.pct)} pour toi, ${pct(1 - d.artiste.pct)} pour le label.</p>
        ${kpis([["Ta part au total", argent(somme(t, "partArtiste")), "fort"], ["Valeur générée", argent(somme(t, "valeur"))], ["Achats", nf.format(somme(t, "achats"))], ["Titres", t.length]])}
        ${t.length ? `<div class="scroll"><table class="tab stack"><thead><tr><th>Titre</th><th>Rôle</th><th>Sortie</th><th class="n">Achats</th><th class="n">Valeur</th><th class="n">Ton %</th><th class="n">Ta part</th><th class="n">Part label</th></tr></thead><tbody>
          ${t.map((x) => `<tr><td><b>${esc(x.titre)}</b>${(x.credits || []).length > 1 ? `<small class="credits">${esc(credits(x.credits))}</small>` : ""}</td><td>${x.role === "Featuring" ? '<span class="badge">Featuring</span>' : "Principal"}</td><td>${dateCourte(x.date)}</td><td class="n">${nf.format(x.achats)}</td><td class="n">${argent(x.valeur)}</td><td class="n">${pct(x.pct)}</td><td class="n">${argent(x.partArtiste)}</td><td class="n">${argent(x.partLabel)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="vide">Pas encore de titre à ton nom.</div>`}`;
      return;
    }
    const t = d.titres, nonRep = t.filter((x) => x.partArtiste === null);
    const A = somme(t, "partArtiste"), L = somme(t, "partLabel"), U = somme(nonRep, "valeur");
    // Un artiste compte chaque titre où il apparaît (principal ou featuring) ; sa part = la somme de SES parts
    const lignes = d.artistes.map((a) => {
      const s = t.filter((x) => (x.participants || []).some((p) => p.id === a.id));
      const mien = (x) => x.participants.find((p) => p.id === a.id);
      return { a, n: s.length, feats: s.filter((x) => !mien(x).principal).length, achats: somme(s, "achats"), v: somme(s, "valeur"), pa: s.reduce((tot, x) => tot + (mien(x).part || 0), 0) };
    });
    const max = Math.max(1, ...lignes.map((l) => l.v));
    zone.innerHTML = `<h1 class="admin-titre">Tableau de bord</h1>
      <p class="sous-titre">Valeur d'un titre = achats × ${argent(d.reglages.prix)}, partagée selon le contrat de l'artiste.</p>
      ${kpis([["Valeur totale (avant partage)", argent(somme(t, "valeur")), "fort"], ["Part des artistes", argent(A)], ["Part du label", argent(L)], ["Achats · " + t.length + " titre" + (t.length > 1 ? "s" : ""), nf.format(somme(t, "achats"))]].concat(U ? [["Pas encore réparti", argent(U), "alerte-kpi"]] : []))}
      ${barre(A, L, U)}
      <div class="legende-partage"><span><i class="p-art"></i>Artistes</span><span><i class="p-lab"></i>Label</span>${U ? '<span><i class="p-non"></i>Sans artiste</span>' : ""}</div>
      ${nonRep.length ? `<p class="alerte" style="margin:18px 0 0;max-width:none">${nonRep.length} titre${nonRep.length > 1 ? "s" : ""} sans artiste : ${nonRep.map((x) => esc(x.titre)).join(", ")}. Attribue-les dans <a href="#titres">Titres & sons</a> pour calculer les parts.</p>` : ""}
      <h2 class="admin-sous">Par artiste</h2>
      <div class="scroll"><table class="tab stack"><thead><tr><th>Artiste</th><th class="n">% contrat</th><th class="n">Titres</th><th class="n">Dont feat.</th><th class="n">Valeur des titres</th><th></th><th class="n">Sa part</th></tr></thead><tbody>
        ${lignes.map((l) => `<tr><td><b>${esc(l.a.nom)}</b></td><td class="n">${pct(l.a.pct)}</td><td class="n">${l.n}</td><td class="n">${l.feats || "–"}</td><td class="n">${argent(l.v)}</td><td class="mini-cel"><span class="mini"><i style="width:${l.v / max * 100}%"></i></span></td><td class="n">${argent(l.pa)}</td></tr>`).join("")}
      </tbody><tfoot><tr><td>Total label</td><td></td><td class="n">${t.length}</td><td></td><td class="n">${argent(somme(t, "valeur"))}</td><td></td><td class="n">${argent(A)}</td></tr></tfoot></table></div>
      <p class="note-petite" style="text-align:left;margin-top:14px">Un titre en featuring compte pour chacun de ses artistes : la colonne « Valeur des titres » peut donc dépasser le total. « Sa part » ne compte que ce qui revient à l'artiste. Chaque titre garde les % en vigueur quand il a été saisi.</p>`;
  }

  /* =====================================================================
     TITRES & SONS
     ===================================================================== */
  const TS = { titres: [], artistes: [], reglages: { prix: 3000, devise: "" }, filtre: "", artiste: "" };
  async function vueTitres(zone) {
    chargement(zone, "Titres & sons");
    try {
      const [l, a] = await Promise.all([api("titres_liste"), api("artistes_liste")]);
      TS.titres = l.titres; TS.artistes = a.artistes; TS.reglages = l.reglages; DEVISE = l.reglages.devise || "";
      // Le script Google à jour renvoie les participants (artiste principal + featurings) de chaque titre
      TS.version = l.version || "";
      TS.scriptAJour = !!TS.version || !TS.titres.length || TS.titres.every((t) => Array.isArray(t.participants));
    } catch (e) { return echec(zone, "Titres & sons", e); }
    const patron = S.profil.role === "Patron";
    zone.innerHTML = `<div class="titre-ligne"><div><h1 class="admin-titre">Titres & sons</h1>
        <p class="sous-titre">Un titre « en ligne » avec un lien YouTube apparaît sur la page de l'artiste.${patron ? "" : " Les chiffres sont gérés par les patrons."}</p></div>
        <button class="btn" id="nouveau">+ Nouveau titre</button></div>
      <div class="outils"><input id="cherche" type="search" placeholder="Chercher un titre" value="${esc(TS.filtre)}"><select id="filtreArt"><option value="">Tous les artistes</option><option value="__aucun">Sans artiste</option>${TS.artistes.map((a) => `<option value="${esc(a.id)}">${esc(a.nom)}</option>`).join("")}</select></div>
      ${TS.scriptAJour ? "" : `<p class="alerte" style="max-width:none;margin:0 0 16px">Le script Google publié n'est pas à jour : les <b>featurings ne sont pas enregistrés</b> et les parts ne comptent que l'artiste principal. Colle le nouveau <code>Code.gs</code> dans Apps Script, relance <b>installer</b>, puis <b>Déployer → Gérer les déploiements → ✏️ → Nouvelle version</b>. Ensuite, rouvre chaque titre concerné et ajoute ses featurings.<br><small>Pour vérifier : ouvre l'URL <code>/exec</code> de ton script dans le navigateur. Elle doit afficher <code>"version":"2026-12-29 · featurings"</code> (ou plus récent). Script actuellement utilisé par le site : ${TS.version ? esc(TS.version) : "ancienne version, sans numéro"}.</small></p>`}
      <div id="formZone"></div><div id="liste"></div>`;
    $("#filtreArt").value = TS.artiste;
    $("#nouveau").onclick = () => formTitre(null);
    $("#cherche").oninput = (e) => { TS.filtre = e.target.value; listeTitres(); };
    $("#filtreArt").onchange = (e) => { TS.artiste = e.target.value; listeTitres(); };
    listeTitres();
  }
  function listeTitres() {
    const q = TS.filtre.trim().toLowerCase();
    const l = TS.titres.filter((t) => (!q || t.titre.toLowerCase().includes(q)) && (!TS.artiste || (TS.artiste === "__aucun" ? !t.artisteNom : t.artiste === TS.artiste || (t.participants || []).some((p) => p.id === TS.artiste))))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.titre.localeCompare(b.titre, "fr"));
    if (!TS.titres.length) { $("#liste").innerHTML = `<div class="vide">Aucun titre pour l'instant : ajoute le premier avec « Nouveau titre ».</div>`; return; }
    $("#liste").innerHTML = `<div class="scroll"><table class="tab stack"><thead><tr><th>Titre</th><th>Artiste</th><th>Sortie</th><th>Site</th><th class="n">Achats</th><th class="n">Valeur</th><th class="n">Part artistes</th><th class="n">Part label</th><th></th></tr></thead><tbody>
      ${l.map((t) => `<tr><td><b>${esc(t.titre)}</b></td><td>${t.artisteNom ? esc(credits((t.participants || []).map((p) => p.nom)) || t.artisteNom) : '<span class="badge attente-b">À attribuer</span>'}${(t.participants || []).length > 1 ? `<span class="detail-parts">${t.participants.map((p) => `<span>${esc(p.nom)} : ${pct(p.pct)} → <b>${argent(p.part)}</b></span>`).join("")}</span>` : ""}</td><td>${dateCourte(t.date)}</td>
        <td>${t.enLigne && idYt(t.youtube) && t.artisteNom ? '<span class="badge ok-b">En ligne</span>' : t.enLigne ? '<span class="badge attente-b" title="Il manque le lien YouTube ou l\'artiste">Incomplet</span>' : '<span class="badge">Masqué</span>'}</td>
        <td class="n">${nf.format(t.achats)}</td><td class="n">${argent(t.valeur)}</td>
        <td class="n">${argent(t.partArtiste)}</td><td class="n">${argent(t.partLabel)}</td>
        <td class="n"><button class="btn-lien" data-id="${esc(t.id)}">Modifier</button></td></tr>`).join("") || `<tr><td colspan="9">Aucun titre ne correspond.</td></tr>`}
      </tbody></table></div>`;
    document.querySelectorAll("#liste [data-id]").forEach((b) => (b.onclick = () => formTitre(TS.titres.find((t) => t.id === b.dataset.id))));
  }
  function formTitre(t) {
    const patron = S.profil.role === "Patron";
    const neuf = !t;
    const pctDe = (id) => { const a = TS.artistes.find((x) => x.id === id); return a && a.pct !== undefined ? a.pct : 0; };
    const nomDe = (id) => { const a = TS.artistes.find((x) => x.id === id); return a ? a.nom : id; };
    t = t || { titre: "", artiste: "", date: new Date().toISOString().slice(0, 10), youtube: "", enLigne: true, achats: 0, prix: TS.reglages.prix, pct: null, participants: [] };
    const p0 = t.pct !== null && t.pct !== undefined ? t.pct : pctDe(t.artiste);
    const feats0 = (t.participants || []).filter((p) => !p.principal).map((p) => ({ artiste: p.id, pct: p.pct }));
    const enPct = (v) => Math.round((Number(v) || 0) * 1000) / 10;
    const optsArtistes = (choisi, vide) => `<option value="">${vide}</option>` + TS.artistes.map((a) => `<option value="${esc(a.id)}" ${a.id === choisi ? "selected" : ""}>${esc(a.nom)}</option>`).join("");
    const fz = $("#formZone");
    fz.innerHTML = `<form class="panneau form-titre" id="fTitre">
      <h3>${neuf ? "Nouveau titre" : "Modifier « " + esc(t.titre) + " »"}</h3>
      <div class="grille-form">
        <label>Titre<input id="tTitre" required maxlength="120" value="${esc(t.titre)}"></label>
        <label>Date de sortie<input id="tDate" type="date" value="${esc(t.date)}"></label>
        <label class="case"><input id="tLigne" type="checkbox" ${t.enLigne ? "checked" : ""}> Afficher sur le site</label>
        <label class="large">Lien YouTube<input id="tYt" type="url" placeholder="https://www.youtube.com/watch?v=…" value="${esc(t.youtube)}"><small id="ytEtat"></small></label>
      </div>
      <h4>Artistes du morceau${patron ? "" : " <small>(les % sont fixés par les patrons)</small>"}</h4>
      <div class="participants">
        <div class="participant principal"><label>Artiste principal<select id="tArt">${optsArtistes(t.artiste, "— À attribuer —")}</select></label>
          <label>% sur le titre<input id="tPct" type="number" min="0" max="100" step="0.1" value="${enPct(p0)}" ${patron ? "" : "disabled"}></label><span class="part-calc" id="partPrincipal"></span></div>
        <div id="feats"></div>
      </div>
      <button type="button" class="btn contour" id="ajFeat">+ Ajouter un featuring</button>${TS.scriptAJour ? "" : `<p class="ko-t" style="margin:0">Mets d'abord à jour le script Google : sinon les featurings seraient perdus à l'enregistrement.</p>`}
      <h4>Compta${patron ? "" : " <small>(réservé aux patrons)</small>"}</h4>
      <div class="grille-form">
        <label>Nombre d'achats<input id="tAch" type="number" min="0" step="1" value="${esc(t.achats)}" ${patron ? "" : "disabled"}></label>
        <label>Valeur d'un achat<input id="tPrix" type="number" min="0" step="1" value="${esc(t.prix)}" ${patron ? "" : "disabled"}></label>
      </div>
      <div class="calcul" id="tCalc"></div>
      <div class="actions-form">${!neuf && patron ? '<button type="button" class="btn contour danger" id="tSup">Supprimer</button>' : ""}<span class="espace"></span><button type="button" class="btn contour" id="tAnn">Annuler</button><button class="btn" id="tEnr">Enregistrer</button></div>
    </form>`;
    const lireFeats = () => [...document.querySelectorAll("#feats .participant")].map((r) => ({ artiste: r.querySelector(".f-art").value, pct: (+r.querySelector(".f-pct").value || 0) / 100 }));
    const dessinerFeats = (l) => {
      $("#feats").innerHTML = l.map((f, i) => `<div class="participant"><label>Featuring ${i + 1}<select class="f-art">${optsArtistes(f.artiste, "— Choisir un artiste —")}</select></label>
        <label>% sur le titre<input class="f-pct" type="number" min="0" max="100" step="0.1" value="${enPct(f.pct)}" ${patron ? "" : "disabled"}></label>
        <span class="part-calc"></span><button type="button" class="icone danger-i" data-i="${i}" aria-label="Retirer ce featuring">✕</button></div>`).join("");
      document.querySelectorAll("#feats [data-i]").forEach((b) => (b.onclick = () => { const x = lireFeats(); x.splice(+b.dataset.i, 1); dessinerFeats(x); calc(); }));
      document.querySelectorAll("#feats select, #feats input").forEach((el) => (el.oninput = calc));
    };
    const calc = () => {
      const v = (+$("#tAch").value || 0) * (+$("#tPrix").value || 0);
      const principal = $("#tArt").value, pp = (+$("#tPct").value || 0) / 100, feats = lireFeats();
      const total = (principal ? pp : 0) + feats.reduce((s, f) => s + f.pct, 0);
      $("#partPrincipal").textContent = principal ? "→ " + argent(v * pp) : "";
      document.querySelectorAll("#feats .participant").forEach((r, i) => (r.querySelector(".part-calc").textContent = "→ " + argent(v * feats[i].pct)));
      const ids = [principal, ...feats.map((f) => f.artiste)].filter(Boolean);
      const doublon = ids.length !== new Set(ids).size;
      const lignes = principal ? [[nomDe(principal), v * pp], ...feats.filter((f) => f.artiste).map((f) => [nomDe(f.artiste), v * f.pct])] : [];
      $("#tCalc").innerHTML = !principal ? `Valeur <b>${argent(v)}</b> · choisis l'artiste principal pour calculer les parts`
        : `Valeur <b>${argent(v)}</b> → ${lignes.map(([n, x]) => `${esc(n)} <b>${argent(x)}</b>`).join(" · ")} · label <b>${argent(v - v * total)}</b> <span class="total-pct ${total > 1.00001 ? "ko-t" : ""}">(artistes : ${enPct(total)} %, label : ${enPct(1 - total)} %)</span>`
          + (total > 1.00001 ? `<br><span class="ko-t">Le total des % des artistes dépasse 100 %.</span>` : "")
          + (doublon ? `<br><span class="ko-t">Un même artiste apparaît deux fois.</span>` : "");
      $("#ajFeat").disabled = !principal || !TS.scriptAJour;
      const id = idYt($("#tYt").value);
      $("#ytEtat").textContent = $("#tYt").value ? (id ? "Lien YouTube reconnu ✓" : "Ce lien n'est pas reconnu comme une vidéo YouTube") : "";
      $("#ytEtat").className = id ? "ok-t" : "ko-t";
    };
    dessinerFeats(feats0);
    $("#tArt").onchange = () => { $("#tPct").value = enPct(pctDe($("#tArt").value)); calc(); };
    ["tAch", "tPrix", "tPct", "tYt"].forEach((i) => ($("#" + i).oninput = calc));
    $("#ajFeat").onclick = () => { const x = lireFeats(); x.push({ artiste: "", pct: 0 }); dessinerFeats(x); calc(); document.querySelector("#feats .participant:last-child .f-art").focus(); };
    calc();
    fz.scrollIntoView({ behavior: "smooth", block: "start" });
    $("#tTitre").focus({ preventScroll: true });
    $("#tAnn").onclick = () => (fz.innerHTML = "");
    if ($("#tSup")) $("#tSup").onclick = () => {
      const box = $("#fTitre .actions-form");
      box.innerHTML = `<span class="confirm">Supprimer « ${esc(t.titre)} » définitivement (achats compris) ?</span><button type="button" class="btn danger" id="oui">Oui, supprimer</button><button type="button" class="btn contour" id="non">Annuler</button>`;
      $("#non").onclick = () => formTitre(t);
      $("#oui").onclick = async () => { try { await api("titre_supprimer", { id: t.id }); toast("Titre supprimé"); vueTitres($("#zone")); } catch (e) { toast(e.message); } };
    };
    $("#fTitre").onsubmit = async (e) => {
      e.preventDefault();
      $("#tEnr").disabled = true;
      const donnees = { id: neuf ? "" : t.id, titre: $("#tTitre").value, artiste: $("#tArt").value, date: $("#tDate").value, youtube: $("#tYt").value.trim(), enLigne: $("#tLigne").checked, feats: lireFeats() };
      if (patron) Object.assign(donnees, { achats: $("#tAch").value, prix: $("#tPrix").value, pct: $("#tPct").value === "" ? "" : +$("#tPct").value / 100 });
      try { await api("titre_enregistrer", { titre: donnees }); toast(neuf ? "Titre ajouté" : "Titre mis à jour"); vueTitres($("#zone")); }
      catch (err) { toast(err.message); $("#tEnr").disabled = false; }
    };
  }

  /* =====================================================================
     IMAGES : choix, redimensionnement dans le navigateur, envoi au script
     ===================================================================== */
  // Ouvre le sélecteur de fichier, réduit l'image (JPEG) puis l'envoie.
  // format : { carre: 256 } recadre en carré ; { max: 1200 } garde les proportions.
  function envoyerImage(bouton, cible, format, ensuite) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/gif";
    input.onchange = async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type)) return toast("Ce fichier n'est pas une image.");
      if (f.size > 25 * 1024 * 1024) return toast("Image trop lourde (25 Mo maximum).");
      const texte = bouton.textContent;
      bouton.disabled = true; bouton.textContent = "Envoi en cours…";
      try {
        const donnees = await reduireImage(f, format);
        await api("image_envoyer", Object.assign({ donnees }, cible));
        ensuite();
      } catch (e) { toast(e.message || "Envoi impossible."); bouton.disabled = false; bouton.textContent = texte; }
    };
    input.click();
  }
  function reduireImage(fichier, format) {
    return new Promise((ok, ko) => {
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => {
        let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight, w, h;
        if (format.carre) {
          const c = Math.min(sw, sh); sx = (sw - c) / 2; sy = (sh - c) / 2; sw = sh = c;
          w = h = Math.min(format.carre, c);
        } else {
          const r = Math.min(1, format.max / Math.max(sw, sh)); w = Math.round(sw * r); h = Math.round(sh * r);
        }
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        const cx = cv.getContext("2d"); cx.fillStyle = "#160203"; cx.fillRect(0, 0, w, h);
        cx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        URL.revokeObjectURL(url);
        ok(cv.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("Image illisible.")); };
      img.src = url;
    });
  }

  /* ---------- Fiche artiste : créer / modifier / supprimer ---------- */
  const VA = { liste: [] };
  const slug = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  function formArtiste(a, zone) {
    const p = S.profil, neuf = !a, artiste = p.role === "Artiste", patron = p.role === "Patron";
    a = a || { nom: "", role: "Artiste", style: "", vraiNom: "", bio: "", reseaux: [], pct: 0.7, visible: true };
    const fz = $("#ficheZone");
    fz.innerHTML = `<form class="panneau form-titre" id="fArt">
      <h3>${neuf ? "Nouvel artiste" : "Fiche de " + esc(a.nom)}</h3>
      <div class="grille-form">
        <label>Nom d'artiste<input id="aNom" required maxlength="60" value="${esc(a.nom)}" ${artiste ? "disabled" : ""}></label>
        <label>Rôle<input id="aRole" maxlength="60" placeholder="Artiste, Producteur…" value="${esc(a.role)}" ${artiste ? "disabled" : ""}></label>
        <label>Style<input id="aStyle" maxlength="60" placeholder="Rap, R&B, Pop…" value="${esc(a.style)}"></label>
        <label>Vrai nom (personnage)<input id="aVrai" maxlength="60" value="${esc(a.vraiNom)}"></label>
        ${neuf ? `<label>Identifiant de la page<input id="aId" maxlength="40" placeholder="auto" value=""><small id="aIdAide"></small></label>` : `<label>Identifiant de la page<input value="${esc(a.id)}" disabled><small>Ne change pas une fois créé.</small></label>`}
        <label>% artiste<input id="aPct" type="number" min="0" max="100" step="0.1" value="${Math.round((Number(a.pct) || 0) * 1000) / 10}" ${patron ? "" : "disabled"}>${patron ? "" : "<small>Réservé aux patrons.</small>"}</label>
        <label class="large">Bio<textarea id="aBio" rows="4" maxlength="1500" placeholder="Quelques phrases sur l'artiste, son parcours, son univers.">${esc(a.bio)}</textarea></label>
        <label class="case"><input id="aVis" type="checkbox" ${a.visible !== false ? "checked" : ""} ${artiste ? "disabled" : ""}> Afficher sur le site</label>
      </div>
      <h4>Réseaux</h4>
      <div id="aRes" class="tels"></div>
      <button type="button" class="btn contour" id="aAjRes">+ Ajouter un lien</button>
      <div class="actions-form">${!neuf && patron ? '<button type="button" class="btn contour danger" id="aSup">Supprimer l\'artiste</button>' : ""}<span class="espace"></span><button type="button" class="btn contour" id="aAnn">Annuler</button><button class="btn" id="aEnr">${neuf ? "Créer l'artiste" : "Enregistrer"}</button></div>
    </form>`;
    const lireRes = () => [...document.querySelectorAll("#aRes .tel")].map((r) => ({ nom: r.querySelector(".r-nom").value, lien: r.querySelector(".r-lien").value }));
    const dessinerRes = (l) => {
      $("#aRes").innerHTML = l.map((r, i) => `<div class="tel"><label>Réseau<input class="r-nom" maxlength="40" placeholder="Instagram" value="${esc(r.nom)}"></label>
        <label>Lien<input class="r-lien" type="url" maxlength="300" placeholder="https://…" value="${esc(r.lien)}"></label>
        <div class="t-actions"><button type="button" class="icone danger-i" data-i="${i}" aria-label="Retirer ce lien">✕</button></div></div>`).join("") || `<p class="note-petite" style="text-align:left;margin:0">Aucun lien pour l'instant.</p>`;
      document.querySelectorAll("#aRes [data-i]").forEach((b) => (b.onclick = () => { const x = lireRes(); x.splice(+b.dataset.i, 1); dessinerRes(x); }));
    };
    dessinerRes((a.reseaux || []).map((r) => ({ nom: r.nom, lien: r.lien })));
    $("#aAjRes").onclick = () => { const x = lireRes(); x.push({ nom: "", lien: "" }); dessinerRes(x); };
    if (neuf) {
      const aide = () => { const id = slug($("#aId").value || $("#aNom").value); $("#aIdAide").textContent = id ? "Adresse : artiste.html#" + id : ""; };
      $("#aNom").oninput = aide; $("#aId").oninput = aide; aide();
    }
    fz.scrollIntoView({ behavior: "smooth", block: "start" });
    (neuf ? $("#aNom") : $("#aBio")).focus({ preventScroll: true });
    $("#aAnn").onclick = () => (fz.innerHTML = "");
    if ($("#aSup")) $("#aSup").onclick = () => {
      const box = $("#fArt .actions-form");
      const supprimer = async (confirme) => {
        try { await api("artiste_supprimer", { id: a.id, confirme }); toast("Artiste supprimé"); vueArtistes(zone); }
        catch (e) {
          if (e.message !== "TITRES_LIES") return toast(e.message);
          box.innerHTML = `<span class="confirm">${esc(a.nom)} a des titres enregistrés. Ils resteront dans la compta, mais « à attribuer ». Supprimer quand même ?</span><button type="button" class="btn danger" id="oui2">Oui, supprimer</button><button type="button" class="btn contour" id="non2">Annuler</button>`;
          $("#non2").onclick = () => formArtiste(a, zone);
          $("#oui2").onclick = () => supprimer(true);
        }
      };
      box.innerHTML = `<span class="confirm">Supprimer la fiche de ${esc(a.nom)} ? Sa page disparaîtra du site, avec sa photo et sa bannière.</span><button type="button" class="btn danger" id="oui">Oui, supprimer</button><button type="button" class="btn contour" id="non">Annuler</button>`;
      $("#non").onclick = () => formArtiste(a, zone);
      $("#oui").onclick = () => supprimer(false);
    };
    $("#fArt").onsubmit = async (e) => {
      e.preventDefault(); $("#aEnr").disabled = true;
      const d = { id: neuf ? "" : a.id, nom: $("#aNom").value, role: $("#aRole").value, style: $("#aStyle").value, vraiNom: $("#aVrai").value, bio: $("#aBio").value, reseaux: lireRes(), visible: $("#aVis").checked };
      if (neuf) d.idSouhaite = $("#aId").value;
      if (patron) d.pct = (+$("#aPct").value || 0) / 100;
      try { const r = await api("artiste_enregistrer", { artiste: d }); toast(neuf ? "Artiste créé : il apparaît sur le site" : "Fiche enregistrée"); await chargerArtistes(); vueArtistes(zone); }
      catch (err) { toast(err.message); $("#aEnr").disabled = false; }
    };
  }

  /* =====================================================================
     ARTISTES : photo (tuile + page) et bannière (haut de la page artiste)
     ===================================================================== */
  async function vueArtistes(zone) {
    chargement(zone, "Artistes");
    let liste;
    try { liste = (await api("artistes_liste")).artistes; } catch (e) { return echec(zone, "Artistes", e); }
    const p = S.profil;
    if (p.role === "Artiste") liste = liste.filter((a) => a.id === p.artiste);
    // Les champs encore vides dans le Sheets reprennent ceux de contenu.js
    liste = liste.map((a) => { const c = ARTISTES_SITE.find((x) => x.id === a.id) || {}; const o = Object.assign({}, a);
      ["nom", "role", "style", "vraiNom", "bio"].forEach((k) => { if (!o[k] && c[k] && c[k] !== "À compléter.") o[k] = c[k]; });
      if (!(o.reseaux || []).length && (c.reseaux || []).length) o.reseaux = c.reseaux; return o; });
    VA.liste = liste;
    const nomSite = (id) => { const a = ARTISTES_SITE.find((x) => x.id === id); return a ? a.nom : ""; };
    zone.innerHTML = `<div class="titre-ligne"><div><h1 class="admin-titre">${p.role === "Artiste" ? "Ma fiche" : "Artistes"}</h1>
      <p class="sous-titre">Les fiches s'affichent dans l'onglet Artistes du site. La <b>photo</b> va sur la tuile et en haut de la page de l'artiste ; la <b>bannière</b> sert de fond au haut de sa page.</p></div>
      ${p.role !== "Artiste" ? '<button class="btn" id="nouvelArtiste">+ Nouvel artiste</button>' : ""}</div>
      <div id="ficheZone"></div>
      ${!liste.length ? `<div class="vide">${p.role === "Artiste" ? "Ton compte n'est pas encore relié à une fiche d'artiste. Demande à un patron de le faire dans « Membres »." : "Aucun artiste dans l'onglet « Artistes » du Google Sheets."}</div>` : ""}
      <div class="visuels">${liste.map((a) => `<article class="visuel" data-id="${esc(a.id)}">
        <div class="v-banniere" ${a.banniere ? `style="background-image:url('${esc(a.banniere)}')"` : ""}>${a.banniere ? "" : "<span>Pas de bannière</span>"}</div>
        <div class="v-corps">
          <div class="v-photo">${a.photo ? `<img src="${esc(a.photo)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc((a.nom || "?")[0].toUpperCase())}</span>`}</div>
          <div class="v-infos"><b>${esc(a.nom || nomSite(a.id))}</b><span>${esc([a.role, a.style].filter(Boolean).join(" · ") || a.id)}${a.visible === false ? ' · <em class="masque">masqué du site</em>' : ""}</span>
            <span class="v-liens"><button type="button" class="btn-lien v-fiche">Modifier la fiche</button><a class="btn-lien" href="artiste.html#${encodeURIComponent(a.id)}" target="_blank" rel="noopener">Voir sa page</a></span></div>
        </div>
        <div class="v-actions">
          <button type="button" class="btn contour v-photo-btn">${a.photo ? "Changer la photo" : "Ajouter une photo"}</button>
          ${a.photo ? '<button type="button" class="btn-lien v-photo-sup">Retirer la photo</button>' : ""}
          <button type="button" class="btn contour v-ban-btn">${a.banniere ? "Changer la bannière" : "Ajouter une bannière"}</button>
          ${a.banniere ? '<button type="button" class="btn-lien v-ban-sup">Retirer la bannière</button>' : ""}
        </div></article>`).join("")}</div>
      <p class="note-petite" style="text-align:left;margin-top:16px">Conseils : photo en portrait (le haut du corps), bannière en paysage large. Les images sont réduites automatiquement avant l'envoi. Une image remplacée est mise à la corbeille du Drive. Sur le site public, la mise à jour peut prendre quelques secondes.</p>`;
    if ($("#nouvelArtiste")) $("#nouvelArtiste").onclick = () => formArtiste(null, zone);
    document.querySelectorAll(".visuel").forEach((el) => {
      const id = el.dataset.id;
      el.querySelector(".v-fiche").onclick = () => formArtiste(VA.liste.find((x) => x.id === id), zone);
      const fin = (m) => () => { toast(m); vueArtistes(zone); };
      el.querySelector(".v-photo-btn").onclick = (ev) => envoyerImage(ev.currentTarget, { cible: "photo", artiste: id }, { max: 1000 }, fin("Photo mise à jour"));
      el.querySelector(".v-ban-btn").onclick = (ev) => envoyerImage(ev.currentTarget, { cible: "banniere", artiste: id }, { max: 1800 }, fin("Bannière mise à jour"));
      const retirer = (cible, msg) => async (ev) => {
        ev.currentTarget.disabled = true;
        try { await api("image_retirer", { cible, artiste: id }); fin(msg)(); } catch (e) { toast(e.message); ev.currentTarget.disabled = false; }
      };
      if (el.querySelector(".v-photo-sup")) el.querySelector(".v-photo-sup").onclick = retirer("photo", "Photo retirée");
      if (el.querySelector(".v-ban-sup")) el.querySelector(".v-ban-sup").onclick = retirer("banniere", "Bannière retirée");
    });
  }

  /* =====================================================================
     LABEL & CONTACT : contacts, ligne directe, captures du studio
     ===================================================================== */
  async function vueLabel(zone) {
    chargement(zone, "Label & contact");
    let c;
    try { c = (await api("contact_lire")).contact; } catch (e) { return echec(zone, "Label & contact", e); }
    const tels = c.telephones.length ? c.telephones.slice() : [{ nom: "", numero: "" }];
    zone.innerHTML = `<h1 class="admin-titre">Label & contact</h1>
      <p class="sous-titre">Ce que tu enregistres ici remplace la page Contact du site. Tout est aussi visible dans les onglets « Contacts » et « Réglages » du Google Sheets.</p>
      <form id="fContact" class="panneau panneau-large">
        <h3>Contacts</h3>
        <div id="tels" class="tels"></div>
        <button type="button" class="btn contour" id="ajTel">+ Ajouter un contact</button>
        <label>Texte d'introduction<textarea id="cIntro" rows="2" maxlength="500" placeholder="Booking, collaboration, envie de rejoindre le label : contactez-nous.">${esc(c.intro)}</textarea></label>
        <label>Ligne directe<input id="cLigne" maxlength="300" placeholder="Ligne directe via l'application Service : …" value="${esc(c.ligne)}"></label>
        <h3 style="margin-top:8px">Le studio</h3>
        <label>Où nous trouver<textarea id="cStudio" rows="3" maxlength="600" placeholder="Ex. : au sud de Vinewood, à côté du parking. Sonnez à la porte rouge.">${esc(c.studioTexte)}</textarea></label>
        <div class="captures">${[1, 2, 3].map((i) => { const u = c["studio" + i]; return `<div class="capture" data-i="${i}">
          <div class="cap-img">${u ? `<img src="${esc(u)}" alt="Capture ${i}" referrerpolicy="no-referrer">` : `<span>Capture ${i}</span>`}</div>
          <button type="button" class="btn contour cap-btn">${u ? "Changer" : "Ajouter"} la capture ${i}</button>
          ${u ? `<button type="button" class="btn-lien cap-sup">Retirer</button>` : ""}</div>`; }).join("")}</div>
        <p class="note-petite" style="text-align:left;margin:0">Les captures s'envoient tout de suite (pas besoin d'enregistrer). Les textes et les contacts, eux, s'enregistrent avec le bouton ci-dessous.</p>
        <div class="actions-form"><span class="espace"></span><a class="btn contour" href="contact.html" target="_blank" rel="noopener">Voir la page Contact</a><button class="btn" id="cEnr">Enregistrer</button></div>
      </form>`;
    const lireTels = () => [...document.querySelectorAll("#tels .tel")].map((r) => ({ nom: r.querySelector(".t-nom").value, numero: r.querySelector(".t-num").value }));
    const dessiner = (liste) => {
      $("#tels").innerHTML = liste.map((t, i) => `<div class="tel">
        <label>Nom<input class="t-nom" maxlength="80" placeholder="ex. Jaze — Patron" value="${esc(t.nom)}"></label>
        <label>Numéro<input class="t-num" maxlength="40" placeholder="ex. 555-0134" value="${esc(t.numero)}"></label>
        <div class="t-actions"><button type="button" class="icone" data-a="haut" data-i="${i}" aria-label="Monter" ${i === 0 ? "disabled" : ""}>↑</button><button type="button" class="icone" data-a="bas" data-i="${i}" aria-label="Descendre" ${i === liste.length - 1 ? "disabled" : ""}>↓</button><button type="button" class="icone danger-i" data-a="sup" data-i="${i}" aria-label="Supprimer">✕</button></div></div>`).join("") || `<div class="vide">Aucun contact.</div>`;
      document.querySelectorAll("#tels [data-a]").forEach((b) => (b.onclick = () => {
        const l = lireTels(), i = +b.dataset.i;
        if (b.dataset.a === "sup") l.splice(i, 1);
        if (b.dataset.a === "haut" && i > 0) [l[i - 1], l[i]] = [l[i], l[i - 1]];
        if (b.dataset.a === "bas" && i < l.length - 1) [l[i + 1], l[i]] = [l[i], l[i + 1]];
        dessiner(l);
      }));
    };
    dessiner(tels);
    $("#ajTel").onclick = () => { const l = lireTels(); l.push({ nom: "", numero: "" }); dessiner(l); document.querySelector("#tels .tel:last-child .t-nom").focus(); };
    // Les textes non enregistrés sont gardés si on envoie une capture entre-temps
    const brouillon = () => ({ tels: lireTels(), intro: $("#cIntro").value, ligne: $("#cLigne").value, studio: $("#cStudio").value });
    const recharger = async (msg, b) => {
      toast(msg); await vueLabel(zone);
      if (b) { dessiner(b.tels); $("#cIntro").value = b.intro; $("#cLigne").value = b.ligne; $("#cStudio").value = b.studio; }
    };
    document.querySelectorAll(".capture").forEach((el) => {
      const cible = "studio" + el.dataset.i;
      el.querySelector(".cap-btn").onclick = (ev) => { const b = brouillon(); envoyerImage(ev.currentTarget, { cible }, { max: 1600 }, () => recharger("Capture enregistrée", b)); };
      const sup = el.querySelector(".cap-sup");
      if (sup) sup.onclick = async () => { const b = brouillon(); sup.disabled = true; try { await api("image_retirer", { cible }); recharger("Capture retirée", b); } catch (e) { toast(e.message); sup.disabled = false; } };
    });
    $("#fContact").onsubmit = async (e) => {
      e.preventDefault(); $("#cEnr").disabled = true;
      try {
        await api("contact_enregistrer", { contact: { telephones: lireTels(), intro: $("#cIntro").value, ligne: $("#cLigne").value, studioTexte: $("#cStudio").value } });
        recharger("Page Contact mise à jour");
      } catch (err) { toast(err.message); $("#cEnr").disabled = false; }
    };
  }

  // Sur mobile, chaque cellule de tableau affiche le nom de sa colonne
  new MutationObserver(() => {
    for (const c of document.querySelectorAll(".stack td:not([data-l])")) {
      let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan;
      const h = c.closest("table").querySelector("thead tr");
      c.dataset.l = h && h.cells[i] ? h.cells[i].textContent : "";
    }
  }).observe(document.body, { childList: true, subtree: true });

  // Les erreurs de session pendant l'utilisation renvoient vers la connexion
  window.addEventListener("unhandledrejection", (e) => { if (e.reason instanceof Expiree) versConnexion("Ta session a expiré, reconnecte-toi."); });
  (page === "espace" ? pageEspace : pageConnexion)();
})();
