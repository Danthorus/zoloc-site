// La rue du site : la coloc et ses passants, le défilé, la Dinoloc et le Monde perdu à dégeler.
(function () {
  "use strict";

  var M = window.Marche;
  if (!M || !window.MARCHES) return;

  var DANS_SALLE = 0.72;        // un peu plus petits qu'en jeu : ils ont la place de marcher
  var GAIN = 250;               // zolocs par pièce ramassée
  var ATTENTE_PIECE = [4000, 9000];
  var ETAPES = 2;               // bûches pour réveiller un animal
  var TOTAL_BUCHES = 10;

  function $(id) { return document.getElementById(id); }
  function hauteur(id, sel) {
    return function () { return document.querySelector("#" + id + " " + sel).clientHeight; };
  }

  // ---------- Petits effets du jeu ----------

  function envoler(piece, src, x) {
    if (M.calme) return;
    var i = document.createElement("img");
    i.src = src;
    i.alt = "";
    i.className = "envol";
    i.style.left = x + "px";
    i.addEventListener("animationend", function () { i.remove(); });
    piece.appendChild(i);
  }

  // Une caresse : l'animal saute et un cœur s'envole.
  function caresser(zone) {
    zone.animaux.forEach(function (a) {
      a.toile.addEventListener("click", function () {
        envoler(zone.el, "img/batiments/coeur.webp", a.x);
        if (!M.calme && a.toile.animate) {
          a.toile.animate([{ translate: "0 0" }, { translate: "0 -16%", easing: "ease-in" }, { translate: "0 0" }], { duration: 420, easing: "ease-out" });
        }
      });
    });
  }

  // ---------- La coloc ----------

  function coloc() {
    var total = 0;
    document.querySelectorAll("#coloc .piece").forEach(function (piece, rang) {
      var noms = piece.getAttribute("data-animaux").split(" ");
      caresser(M.zone(piece, "salle", noms.map(function (n, i) {
        return { nom: n, echelle: DANS_SALLE, depart: noms.length > 1 ? 0.1 + 0.8 * i : 0.3 };
      }), { unite: hauteur("coloc", ".piece"), pied: 2 }));
      var bouton = piece.querySelector(".ramasse");
      setTimeout(function () { bouton.classList.add("prete"); }, 900 + rang * 700);
      bouton.addEventListener("click", function () {
        total += GAIN;
        $("zolocs").textContent = total.toLocaleString("fr-FR");
        envoler(piece, "img/batiments/piece.webp", bouton.offsetLeft + bouton.offsetWidth / 2);
        bouton.classList.remove("prete");
        setTimeout(function () { bouton.classList.add("prete"); }, ATTENTE_PIECE[0] + Math.random() * (ATTENTE_PIECE[1] - ATTENTE_PIECE[0]));
      });
    });
    M.zone($("passants"), "rue", [
      { nom: "chien", sens: 1, depart: 0.3 }, { nom: "elephant", sens: 1, depart: -0.1 },
      { nom: "capybara", sens: -1, depart: 0.8 }, { nom: "girafe", sens: -1, depart: 1.35 }
    ].map(function (a) { a.echelle = 0.8; return a; }), { unite: hauteur("coloc", ".piece"), pied: 6 });
  }

  // ---------- Le défilé ----------

  function defile() {
    var noms = ["lion", "lapin", "kitsune", "manchot", "zebre", "koala", "licorne", "poule", "panda", "flamant", "tigre", "capybara", "renard", "elephant"];
    var fiches = {};
    (window.COLOCATAIRES || []).forEach(function (c) { fiches[c.id] = c; });
    var z = M.zone($("cortege"), "defile", noms.map(function (n) { return { nom: n, sens: 1 }; }),
      { vitesse: 58, espace: 46, unite: function () { return 170; }, pied: 40 });
    z.animaux.forEach(function (a) {
      var l = document.createElement("span");
      l.className = "legende";
      l.textContent = (fiches[a.nom] || { nom: a.nom }).nom;
      a.legende = l;
      z.el.appendChild(l);
    });
    if (M.calme) z.avancer(0);
  }

  // ---------- La Dinoloc ----------

  function dinoloc() {
    var hall = $("hall-dinos");
    var etroit = window.matchMedia("(max-width: 700px)").matches;
    var noms = etroit ? ["compsognathus", "triceratops"] : ["compsognathus", "triceratops", "velociraptor", "parasaurolophus"];
    caresser(M.zone(hall, "salle", noms.map(function (n, i) {
      return { nom: n, echelle: 0.78, depart: (i + 0.5) / noms.length };
    }), { pied: 4 }));
    var rex = $("salle-rex");
    // Chambre de deux étages : l'unité est la moitié de sa hauteur.
    caresser(M.zone(rex, "salle", [{ nom: "tyrannosaure", echelle: 0.95, sens: 1, depart: 0.2 }],
      { pied: 4, unite: function () { return rex.clientHeight / 2; } }));
  }

  // ---------- Le Monde perdu ----------

  function monde() {
    var buches = TOTAL_BUCHES;
    var salles = Array.prototype.slice.call(document.querySelectorAll("#perdu .gelee"));
    var reveilles = 0;

    function dire(texte) { $("degel-etat").textContent = texte; }

    salles.forEach(function (salle) {
      var nom = salle.getAttribute("data-nom");
      var etape = 0;
      var zone = null;
      for (var g = 0; g < ETAPES + 1; g++) {
        var glace = document.createElement("img");
        glace.src = "img/givre/" + g + "_" + salle.getAttribute("data-cases") + ".webp";
        glace.alt = "";
        glace.loading = "lazy";
        glace.className = "glace glace--" + g;
        salle.appendChild(glace);
      }
      var dormeur = document.createElement("span");
      dormeur.className = "dormeur";
      salle.insertBefore(dormeur, salle.querySelector(".glace"));
      salle.setAttribute("data-etape", "0");
      salle.setAttribute("aria-label", "Salle gelée : y mettre une bûche");

      zone = M.zone(dormeur, "salle", [{ nom: salle.getAttribute("data-animal"), echelle: 0.8, depart: 0.5, sens: 1 }],
        { unite: hauteur("perdu", ".piece"), pied: 4 });
      var animal = zone.animaux[0];
      var vivre = animal.vivre;
      animal.vivre = function (dt, largeur) {
        if (etape < ETAPES) { if (animal.x === null) animal.x = largeur / 2; return; }
        vivre.call(animal, dt, largeur);
      };

      salle.addEventListener("click", function () {
        if (etape >= ETAPES) {
          envoler(salle, "img/batiments/coeur.webp", animal.x);
          return;
        }
        etape += 1;
        buches -= 1;
        $("buches").textContent = buches;
        salle.setAttribute("data-etape", String(etape));
        envoler(salle, "img/batiments/buche.webp", salle.clientWidth / 2);
        if (etape < ETAPES) { dire("Ça fond ! Encore une bûche ici."); return; }
        reveilles += 1;
        salle.setAttribute("aria-label", nom + " est réveillé");
        $("perdu").style.setProperty("--dehors", reveilles / salles.length);
        dire(reveilles < salles.length ? nom + " est réveillé." : "Tout le monde est debout. Il en reste 16 à réveiller dans le jeu.");
      });
    });
  }

  coloc();
  defile();
  dinoloc();
  monde();
})();
