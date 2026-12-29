/* =====================================================================
   REK13 RECORDS — MOTEUR DU SITE
   Pas besoin de toucher ce fichier : le contenu est dans contenu.js
   ===================================================================== */
(function () {
  const $ = (s) => document.querySelector(s);
  const C = typeof REK13 !== "undefined" ? REK13 : null;
  if (!C) {
    $("#contenu").innerHTML = `<div style="max-width:640px;margin:60px auto;padding:24px;font:17px/1.6 sans-serif;background:#fff;color:#400">
      <b>Le contenu du site n'a pas pu être lu.</b><br>Il y a sûrement une virgule ou un guillemet en trop ou en moins dans <code>contenu.js</code>.
      Vérifie ta dernière modification, ou reviens à la version précédente dans l'historique du fichier sur GitHub.</div>`;
    return;
  }
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const page = document.body.dataset.page;

  /* ---------- Outils ---------- */
  const dateFr = (d, court) => {
    if (!d) return "";
    const x = new Date(d + "T12:00:00");
    if (isNaN(x)) return esc(d);
    return x.toLocaleDateString("fr-FR", court ? { day: "2-digit", month: "short", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" });
  };
  const idYoutube = (url) => {
    if (!url) return "";
    const m = String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(url) ? url : "");
  };
  const initiales = (nom) => esc(String(nom || "?").replace(/[^A-Za-z0-9À-ÿ ]/g, " ").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase());
  const visuel = (photo, nom) => photo
    ? `<img src="${esc(photo)}" alt="${esc(nom)}" loading="lazy" referrerpolicy="no-referrer">`
    : `<div class="monogramme" aria-hidden="true"><span>${initiales(nom)}</span></div>`;
  const lecteur = (url, titre) => {
    const id = idYoutube(url);
    if (!id) return `<div class="lecteur" aria-hidden="true"></div>`;
    return `<button class="lecteur" data-yt="${id}" aria-label="Écouter ${esc(titre)}">
      <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="play"></span></button>`;
  };
  const artiste = (id) => C.artistes.find((a) => a.id === id);
  const lienArtiste = (id) => `artiste.html#${encodeURIComponent(id)}`;
  // Un son en featuring est sur la page de chaque artiste, mais une seule fois dans les dernières sorties (chez l'artiste principal)
  const tousLesSons = () => C.artistes.flatMap((a) => (a.sons || []).filter((s) => s.principal !== false).map((s) => ({ ...s, artiste: a })))
    .filter((s) => idYoutube(s.youtube))
    .filter((s, i, l) => l.findIndex((x) => idYoutube(x.youtube) === idYoutube(s.youtube)) === i)
    .sort((x, y) => String(y.date || "").localeCompare(String(x.date || "")));
  // « Jaze feat. Nova Léa & Kilo »
  const credits = (noms) => { const l = (noms || []).filter(Boolean); if (l.length < 2) return ""; const f = l.slice(1); return l[0] + " feat. " + (f.length > 1 ? f.slice(0, -1).join(", ") + " & " + f.at(-1) : f[0]); };

  /* ---------- En-tête et pied de page (communs) ---------- */
  const liens = [["index.html", "Accueil", "accueil"], ["label.html", "Le label", "label"], ["artistes.html", "Artistes", "artistes"], ["actus.html", "Actus", "actus"], ["contact.html", "Contact", "contact"]];
  const actif = page === "artiste" ? "artistes" : page;
  $("#entete").innerHTML = `<header class="entete"><div class="wrap">
    <a class="marque" href="index.html"><img src="assets/img/logo-small.png" alt=""><span>${esc(C.label.nom)}</span></a>
    <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span></button>
    <nav class="menu" id="menu">${liens.map(([h, t, k]) => `<a href="${h}" class="${k === actif ? "actif" : ""}">${t}</a>`).join("")}
      <a href="membres.html" class="membres ${page === "membres" || page === "espace" ? "actif" : ""}">Espace membres</a></nav>
  </div></header>`;
  const burger = $(".burger");
  burger.addEventListener("click", () => {
    const o = $("#menu").classList.toggle("ouvert");
    burger.setAttribute("aria-expanded", o);
  });
  $("#pied").innerHTML = `<footer class="pied"><div class="wrap">
    <div><a class="marque" href="index.html"><img src="assets/img/logo-small.png" alt=""><span>${esc(C.label.nom)}</span></a>
      <p style="margin-top:14px;max-width:42ch">${esc(C.label.slogan)}</p></div>
    <nav>${liens.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}<a href="membres.html">Espace membres</a></nav>
    <div class="mention">© ${new Date().getFullYear()} ${esc(C.label.nom)} · ${esc(C.label.ville)} · Label fictif, univers RP.</div>
  </div></footer>`;

  /* Lecteurs : la vidéo YouTube ne se charge qu'au clic (page plus rapide) */
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".lecteur[data-yt]");
    if (!b) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.allow = "autoplay; encrypted-media; picture-in-picture";
    f.allowFullscreen = true;
    f.title = b.getAttribute("aria-label") || "Lecteur";
    const boite = document.createElement("div");
    boite.className = "lecteur";
    boite.appendChild(f);
    b.replaceWith(boite);
  });

  /* ---------- Blocs réutilisables ---------- */
  const carteArtiste = (a) => `<a class="carte-artiste" href="${lienArtiste(a.id)}">
    <div class="photo">${visuel(a.photo, a.nom)}</div>
    <div class="infos"><div class="nom">${esc(a.nom)}</div><div class="role">${esc([a.role, a.style].filter(Boolean).join(" · "))}</div></div></a>`;
  const carteSon = (s, avecArtiste) => `<article class="son">${lecteur(s.youtube, s.titre)}
    <h3>${esc(s.titre)}</h3>${s.credits ? `<div class="feat">${esc(s.credits)}</div>` : ""}<div class="date">${avecArtiste ? `<a href="${lienArtiste(s.artiste.id)}">${esc(s.artiste.nom)}</a>${s.date ? " · " : ""}` : ""}${dateFr(s.date, true)}</div></article>`;
  const blocActu = (a) => {
    const art = a.artiste && artiste(a.artiste);
    return `<article class="actu"><div class="quand">${dateFr(a.date, true)}</div><div>
      <h3>${esc(a.titre)}</h3><p>${esc(a.texte)}</p>
      ${art ? `<a class="lien" href="${lienArtiste(art.id)}">Voir ${esc(art.nom)}</a>` : ""}
      ${a.image ? `<div class="media"><img src="${esc(a.image)}" alt="" loading="lazy"></div>` : ""}
      ${idYoutube(a.youtube) ? `<div class="media">${lecteur(a.youtube, a.titre)}</div>` : ""}</div></article>`;
  };
  const actusTriees = () => [...C.actus].sort((x, y) => String(y.date).localeCompare(String(x.date)));
  const appel = `<section class="band appel motif"><div class="wrap">
    <h2>Booking, feat, envie de signer ?</h2><a class="btn" href="contact.html">Nous contacter</a></div></section>`;

  /* ---------- Pages ---------- */
  const main = $("#contenu");
  const pages = {
    accueil() {
      const sons = tousLesSons().slice(0, 3);
      main.innerHTML = `<section class="heros motif"><div class="wrap">
        <div><div class="ville">${esc(C.label.ville)}</div><h1>${esc(C.label.nom)}</h1>
          <p class="slogan">${esc(C.label.slogan)}</p>
          <div class="actions"><a class="btn" href="artistes.html">Découvrir les artistes</a><a class="btn contour" href="label.html">Le label</a></div></div>
        <img class="embleme" src="assets/img/logo.png" alt="Logo ${esc(C.label.nom)}"></div></section>
      ${sons.length ? `<section class="band"><div class="wrap"><div class="titre-section"><div><div class="surtitre">Dernières sorties</div><h2>À écouter maintenant</h2></div></div>
        <div class="discographie">${sons.map((s) => carteSon(s, true)).join("")}</div></div></section>` : ""}
      <section class="band" ${sons.length ? 'style="padding-top:0"' : ""}><div class="wrap"><div class="titre-section"><div><div class="surtitre">Le roster</div><h2>Nos artistes</h2></div><a class="btn contour" href="artistes.html">Tous les artistes</a></div>
        <div class="grille">${C.artistes.slice(0, 8).map(carteArtiste).join("")}</div></div></section>
      ${C.actus.length ? `<section class="band" style="padding-top:0"><div class="wrap"><div class="titre-section"><div><div class="surtitre">Actus</div><h2>Ça bouge au label</h2></div><a class="btn contour" href="actus.html">Toutes les actus</a></div>
        <div class="actus">${actusTriees().slice(0, 3).map(blocActu).join("")}</div></div></section>` : ""}
      ${appel}`;
    },
    label() {
      main.innerHTML = `<section class="bandeau motif"><div class="wrap"><div class="surtitre" style="color:#fff">${esc(C.label.ville)}</div><h1>Le label</h1><p>${esc(C.label.slogan)}</p></div></section>
      <section class="band"><div class="wrap histoire">${C.label.histoire.map((p) => `<p>${esc(p)}</p>`).join("")}</div></section>
      <section class="band" style="padding-top:0"><div class="wrap"><div class="titre-section"><div><div class="surtitre">La direction</div><h2>Les patrons</h2></div></div>
        <div class="patrons">${C.patrons.map((p) => `<article class="patron cadre">
          <div class="photo">${visuel(p.photo, p.alias || p.nom)}</div>
          <div><h3>${esc(p.nom)}</h3>${p.alias ? `<div class="alias">aka ${esc(p.alias)}</div>` : ""}<div class="role">${esc(p.role)}</div>
          <p>${esc(p.bio)}</p>${p.artiste && artiste(p.artiste) ? `<a class="btn contour" href="${lienArtiste(p.artiste)}">Écouter ${esc(p.alias || p.nom)}</a>` : ""}</div></article>`).join("")}</div></div></section>
      ${appel}`;
    },
    artistes() {
      main.innerHTML = `<section class="bandeau motif"><div class="wrap"><h1>Artistes</h1><p>Le rap d'abord, mais pas que. Clique sur un artiste pour écouter sa discographie.</p></div></section>
      <section class="band"><div class="wrap"><div class="grille">${C.artistes.map(carteArtiste).join("")}</div></div></section>${appel}`;
    },
    artiste() {
      const id = decodeURIComponent(location.hash.slice(1));
      const a = artiste(id);
      if (!a && document.body.dataset.attente) {
        main.innerHTML = `<section class="band"><div class="wrap"><div class="vide">Chargement de l'artiste…</div></div></section>`;
        return;
      }
      if (!a) {
        main.innerHTML = `<section class="band"><div class="wrap"><h1 style="font-size:44px">Artiste introuvable</h1><p class="sous-titre" style="margin:16px 0 24px">Ce lien ne correspond à aucun artiste du label.</p><a class="btn" href="artistes.html">Voir tous les artistes</a></div></section>`;
        return;
      }
      document.title = `${a.nom} — ${C.label.nom}`;
      const sons = [...(a.sons || [])].sort((x, y) => String(y.date || "").localeCompare(String(x.date || "")));
      const autres = C.artistes.filter((x) => x.id !== a.id).slice(0, 4);
      main.innerHTML = `<section class="artiste-tete motif${a.banniere ? " avec-banniere" : ""}"${a.banniere ? ` style="--banniere:url('${esc(a.banniere)}')"` : ""}><div class="wrap">
        <div class="portrait cadre">${visuel(a.photo, a.nom)}</div>
        <div><h1>${esc(a.nom)}</h1>
          <div class="etiquettes">${[a.role, a.style, a.vraiNom && "Alias de " + a.vraiNom].filter(Boolean).map((t) => `<span class="etiquette">${esc(t)}</span>`).join("")}</div>
          <p style="max-width:58ch;font-size:18px">${esc(a.bio)}</p>
          ${(a.reseaux || []).length ? `<div class="reseaux">${a.reseaux.map((r) => `<a href="${esc(r.lien)}" target="_blank" rel="noopener">${esc(r.nom)}</a>`).join("")}</div>` : ""}</div></div></section>
      <section class="band"><div class="wrap"><div class="titre-section"><div><div class="surtitre">Discographie</div><h2>${sons.length} son${sons.length > 1 ? "s" : ""}</h2></div></div>
        ${sons.length ? `<div class="discographie">${sons.map((s) => carteSon(s, false)).join("")}</div>` : `<div class="vide">Les sons de ${esc(a.nom)} arrivent bientôt.</div>`}</div></section>
      ${autres.length ? `<section class="band" style="padding-top:0"><div class="wrap"><div class="titre-section"><div><div class="surtitre">Le roster</div><h2>Autres artistes</h2></div></div><div class="grille">${autres.map(carteArtiste).join("")}</div></div></section>` : ""}`;
      window.scrollTo(0, 0);
    },
    actus() {
      main.innerHTML = `<section class="bandeau motif"><div class="wrap"><h1>Actus</h1><p>Sorties, signatures, événements : toutes les nouvelles de ${esc(C.label.nom)}.</p></div></section>
      <section class="band"><div class="wrap">${C.actus.length ? `<div class="actus">${actusTriees().map(blocActu).join("")}</div>` : `<div class="vide">Pas encore d'actu.</div>`}</div></section>`;
    },
    contact() {
      const k = C.contact;
      const studio = k.studio || { texte: "", images: [] };
      main.innerHTML = `<section class="bandeau motif"><div class="wrap"><h1>Contact</h1><p>${esc(k.intro)}</p></div></section>
      <section class="band"><div class="wrap"><div class="contacts">${k.telephones.map((t) => `<div class="contact cadre"><div class="surtitre">${esc(t.nom)}</div><div class="num">${esc(t.numero)}</div></div>`).join("")}</div>
        ${k.ligneDirecte ? `<div class="ligne-directe">${esc(k.ligneDirecte)}</div>` : ""}</div></section>
      ${studio.texte || studio.images.length ? `<section class="band" style="padding-top:0"><div class="wrap">
        <div class="titre-section"><div><div class="surtitre">Le studio</div><h2>Où nous trouver</h2></div></div>
        ${studio.texte ? `<p class="sous-titre" style="margin-bottom:26px">${esc(studio.texte)}</p>` : ""}
        <div class="galerie">${studio.images.map((u, i) => `<button class="galerie-img" data-src="${esc(u)}" aria-label="Agrandir la capture ${i + 1}"><img src="${esc(u)}" alt="Capture ${i + 1} : emplacement du studio" loading="lazy" referrerpolicy="no-referrer"></button>`).join("")}</div>
      </div></section>` : ""}`;
      document.querySelectorAll(".galerie-img").forEach((b) => (b.onclick = () => {
        const ov = document.createElement("div");
        ov.className = "visionneuse";
        ov.innerHTML = `<img src="${esc(b.dataset.src)}" alt="" referrerpolicy="no-referrer"><button aria-label="Fermer">✕</button>`;
        const fermer = () => { ov.remove(); document.removeEventListener("keydown", echap); };
        const echap = (e) => { if (e.key === "Escape") fermer(); };
        ov.onclick = fermer; document.addEventListener("keydown", echap);
        document.body.appendChild(ov);
      }));
    },
    introuvable() {
      main.innerHTML = `<section class="band motif"><div class="wrap"><div class="bientot cadre"><h2>Page introuvable</h2>
        <p class="sous-titre" style="margin:0 auto 24px">Cette page n'existe pas ou a été déplacée.</p><a class="btn" href="index.html">Retour à l'accueil</a></div></div></section>`;
    },
    membres() {},
    espace() {}
  };
  (pages[page] || pages.accueil)();
  if (page === "artiste") window.addEventListener("hashchange", pages.artiste);

  /* ---------- Données du back-office (Google Sheets) ----------
     Les titres « En ligne » avec un lien YouTube s'ajoutent à ceux de contenu.js,
     et les photos / bannières choisies dans le back-office remplacent celles de contenu.js.
     Une copie est gardée dans le navigateur pour un affichage immédiat. */
  const CNX = typeof REK13_CONNEXION !== "undefined" ? REK13_CONNEXION : null;
  if (!CNX || !CNX.script || !["accueil", "artiste", "artistes", "contact", "label"].includes(page)) return;
  // Copie de contenu.js telle quelle, pour repartir de zéro à chaque mise à jour
  const base = JSON.parse(JSON.stringify(C.artistes));
  const contactOrigine = JSON.parse(JSON.stringify(C.contact));
  const appliquer = (donnees) => {
    const titres = Array.isArray(donnees) ? donnees : donnees.titres || [];
    const fiches = Array.isArray(donnees) ? [] : donnees.artistes || [];
    // Contact : ce qui est rempli dans le back-office remplace contenu.js
    const k = (!Array.isArray(donnees) && donnees.contact) || {};
    C.contact = {
      intro: k.intro || contactOrigine.intro,
      telephones: k.telephones && k.telephones.length ? k.telephones : contactOrigine.telephones,
      ligneDirecte: k.ligneDirecte || contactOrigine.ligneDirecte,
      studio: k.studio || { texte: "", images: [] }
    };
    // Artistes : l'ordre et les fiches du Google Sheets d'abord, puis ceux de contenu.js absents du Sheets.
    // Un champ vide dans le Sheets garde la valeur de contenu.js ; « Visible : Non » retire l'artiste du site.
    const liste = [];
    fiches.forEach((f) => {
      if (!f.visible) return;
      const a = JSON.parse(JSON.stringify(base.find((x) => x.id === f.id) || { id: f.id, sons: [], reseaux: [] }));
      ["nom", "role", "style", "vraiNom", "bio", "photo"].forEach((c) => { if (f[c]) a[c] = f[c]; });
      if (f.reseaux && f.reseaux.length) a.reseaux = f.reseaux;
      a.banniere = f.banniere || "";
      a.nom = a.nom || f.id;
      liste.push(a);
    });
    base.forEach((a) => { if (!fiches.some((f) => f.id === a.id)) liste.push(JSON.parse(JSON.stringify(a))); });
    liste.forEach((a) => {
      a.sons = a.sons || [];
      const deja = new Set(a.sons.map((s) => idYoutube(s.youtube)));
      a.sons = a.sons.concat(titres.filter((t) => (t.artiste === a.id || (t.feats || []).some((f) => f.id === a.id)) && !deja.has(idYoutube(t.youtube)))
        .map((t) => ({ titre: t.titre, date: t.date, youtube: t.youtube, principal: t.artiste === a.id,
          credits: credits([t.artisteNom || (liste.find((x) => x.id === t.artiste) || {}).nom, ...(t.feats || []).map((f) => (liste.find((x) => x.id === f.id) || {}).nom || f.nom)]) })));
    });
    C.artistes = liste;
  };
  const rendre = () => {
    const y = window.scrollY;
    const scroll = window.scrollTo; window.scrollTo = () => {};
    try { (pages[page] || pages.accueil)(); } finally { window.scrollTo = scroll; }
    window.scrollTo(0, y);
  };
  let cache = null;
  try { cache = localStorage.getItem("rek13_titres"); } catch (e) {}
  if (cache) { try { appliquer(JSON.parse(cache)); rendre(); } catch (e) { cache = null; } }
  if (!cache) { document.body.dataset.attente = "1"; rendre(); }
  const finAttente = () => { if (document.body.dataset.attente) { delete document.body.dataset.attente; rendre(); } };
  fetch(CNX.script, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "public_site" }) })
    .then((r) => r.json())
    .then((j) => {
      if (!j.ok) return finAttente();
      const neuf = JSON.stringify({ titres: j.titres, artistes: j.artistes, contact: j.contact });
      try { localStorage.setItem("rek13_titres", neuf); } catch (e) {}
      if (neuf !== cache) { appliquer(JSON.parse(neuf)); delete document.body.dataset.attente; rendre(); } else finAttente();
    })
    .catch(finAttente);
})();
