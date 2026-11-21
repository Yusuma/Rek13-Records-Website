/* =====================================================================
   REK13 RECORDS — CONTENU DU SITE
   ---------------------------------------------------------------------
   C'est le SEUL fichier à modifier pour mettre le site à jour.
   Règles simples :
   - Le texte se met entre guillemets "comme ceci".
   - Si ton texte contient des guillemets, mets un \ devant : "Il a dit \"go\""
   - Chaque élément d'une liste est entre { } et suivi d'une virgule.
   - Une ligne qui commence par // est un commentaire : le site l'ignore.
   - Laisse "" (vide) pour ce que tu n'as pas encore : le site le masque.
   - Photos : dépose l'image dans assets/img/ puis écris son chemin,
     par exemple "assets/img/jaze.jpg". Format conseillé : portrait, 800×1000.
   - Sons YouTube : colle simplement le lien complet de la vidéo,
     par exemple "https://www.youtube.com/watch?v=XXXXXXXXXXX"
   ===================================================================== */

const REK13 = {

  /* ---------- LE LABEL ---------- */
  label: {
    nom: "Rek13 Records",
    ville: "Los Santos",
    slogan: "Label indépendant de Los Santos. La musique avant tout.",
    // Texte de la page « Le label ». Un paragraphe par ligne de la liste.
    histoire: [
      "Rek13 Records est un label indépendant né à Los Santos, fondé par Rudy Lowry, alias Jaze, et Timothy Turner, alias Timmy Turner.",
      "Une grosse partie de nos artistes viennent du rap, mais la porte est ouverte à tous les styles : ce qui compte, c'est le talent et l'envie de bosser.",
      "À compléter : votre histoire, votre vision, ce qui rend Rek13 différent."
    ]
  },

  /* ---------- LES PATRONS (page « Le label ») ---------- */
  // "artiste" : l'identifiant de sa fiche dans la liste des artistes plus bas
  // (laisser "" si le patron n'a pas de fiche artiste).
  patrons: [
    {
      nom: "Rudy Lowry",
      alias: "Jaze",
      role: "Patron · Artiste",
      photo: "",
      bio: "À compléter : une ou deux phrases sur Rudy.",
      artiste: "jaze"
    },
    {
      nom: "Timothy Turner",
      alias: "Timmy Turner",
      role: "Co-patron · Producteur · Beatmaker",
      photo: "",
      bio: "À compléter : une ou deux phrases sur Timothy.",
      artiste: "timmy-turner"
    }
  ],

  /* ---------- LES ARTISTES ---------- */
  // id      : identifiant unique, sans espace ni accent (sert dans l'adresse de la page)
  // style   : "Rap", "R&B", "Pop"… (laisser "" si pas encore défini)
  // reseaux : liste de liens { nom: "Instagram", lien: "https://..." }
  // sons    : la discographie, du plus récent au plus ancien
  artistes: [
    {
      id: "jaze",
      nom: "Jaze",
      vraiNom: "Rudy Lowry",
      role: "Patron · Artiste",
      style: "",
      photo: "",
      bio: "À compléter.",
      reseaux: [],
      sons: [
        // Exemple à recopier :
        // { titre: "Nom du titre", date: "2026-11-01", youtube: "https://www.youtube.com/watch?v=XXXXXXXXXXX" },
      ]
    },
    {
      id: "timmy-turner",
      nom: "Timmy Turner",
      vraiNom: "Timothy Turner",
      role: "Co-patron · Producteur · Beatmaker",
      style: "",
      photo: "",
      bio: "À compléter.",
      reseaux: [],
      sons: []
    },
    {
      id: "murphy-le3z",
      nom: "Murphy ft Le3z",
      vraiNom: "",
      role: "Artiste",
      style: "",
      photo: "",
      bio: "À compléter.",
      reseaux: [],
      sons: []
    },
    {
      id: "shonyg",
      nom: "ShonyG",
      vraiNom: "",
      role: "Artiste",
      style: "",
      photo: "",
      bio: "À compléter.",
      reseaux: [],
      sons: []
    },
    {
      id: "jahseh",
      nom: "Jahseh",
      vraiNom: "",
      role: "Artiste",
      style: "",
      photo: "",
      bio: "À compléter.",
      reseaux: [],
      sons: []
    },
    {
      id: "jayjay",
      nom: "JayJay",
      vraiNom: "",
      role: "Artiste",
      style: "",
      photo: "",
      bio: "À compléter.",
      reseaux: [],
      sons: []
    }
  ],

  /* ---------- ACTUS ---------- */
  // date au format "AAAA-MM-JJ". youtube et image sont facultatifs.
  // "artiste" : l'id d'un artiste pour faire un lien vers sa page (facultatif).
  actus: [
    {
      date: "2026-11-21",
      titre: "Le site de Rek13 Records est en ligne",
      texte: "Retrouvez ici nos artistes, leurs sons et toutes les nouvelles du label.",
      youtube: "",
      image: "",
      artiste: ""
    }
  ],

  /* ---------- CONTACT ---------- */
  contact: {
    intro: "Booking, collaboration, envie de rejoindre le label : contactez-nous.",
    telephones: [
      { nom: "Jaze — Patron", numero: "À compléter" },
      { nom: "Timmy Turner — Co-patron", numero: "À compléter" }
    ],
    // Ligne directe via l'application Service du téléphone
    ligneDirecte: "Ligne directe via l'application Service : détails à compléter."
  }
};
