// Animations de la page d'accueil. Sans ce script, la page reste complète (seul le défilé manque).
(function () {
  "use strict";

  var RANGS = { commun: "--commun", peu_commun: "--insolite", rare: "--rare", legendaire: "--legendaire" };
  var HAUTEUR_MIN = 64;
  var HAUTEUR_MAX = 170;
  var ECHELLE = 1.3;
  var SECONDES_PAR_ANIMAL = 3.2;

  // Chiffres du jeu (générés depuis scripts/data.gd par tools/site_images.py).
  function chiffres() {
    var especes = window.ESPECES;
    if (!especes) return;
    var dizaine = Math.floor(especes.total / 10) * 10;
    document.querySelectorAll("[data-especes]").forEach(function (el) {
      el.textContent = el.textContent.indexOf("plus de") === 0 ? "plus de " + dizaine : dizaine + "+";
    });
    document.querySelectorAll("[data-rang]").forEach(function (el) {
      var n = especes.rangs[el.getAttribute("data-rang")];
      if (n) el.textContent = n;
    });
  }

  // Le défilé : chaque animal à sa taille du jeu, la liste doublée pour boucler sans à-coup.
  function defile() {
    var cortege = document.getElementById("cortege");
    var colocs = window.COLOCATAIRES;
    if (!cortege || !colocs) return;
    var ordre = colocs.slice().sort(function (a, b) { return a.id.length % 3 - b.id.length % 3 || (a.id < b.id ? -1 : 1); });
    var fragments = document.createDocumentFragment();
    for (var tour = 0; tour < 2; tour++) {
      ordre.forEach(function (c, i) {
        var h = Math.round(Math.min(HAUTEUR_MAX, Math.max(HAUTEUR_MIN, c.taille * ECHELLE)));
        var li = document.createElement("li");
        li.className = "coloc";
        li.style.setProperty("--h", h + "px");
        li.style.setProperty("--c", "var(" + (RANGS[c.rang] || "--commun") + ")");
        li.style.setProperty("--dec", (-(i % 7) * 0.13) + "s");
        if (tour === 1) li.setAttribute("aria-hidden", "true");
        var fig = document.createElement("figure");
        fig.style.margin = "0";
        var img = document.createElement("img");
        img.src = "img/animaux/" + c.id + ".webp";
        img.alt = tour === 0 ? c.nom : "";
        img.width = Math.round(h * c.ratio);
        img.height = h;
        img.loading = "lazy";
        var nom = document.createElement("figcaption");
        nom.textContent = c.nom;
        fig.appendChild(img);
        fig.appendChild(nom);
        li.appendChild(fig);
        fragments.appendChild(li);
      });
    }
    cortege.appendChild(fragments);
    cortege.style.setProperty("--duree", Math.round(ordre.length * SECONDES_PAR_ANIMAL) + "s");
  }

  // Flèches de la galerie des salles.
  function galerie() {
    var ruban = document.getElementById("ruban");
    if (!ruban) return;
    document.querySelectorAll("[data-defile]").forEach(function (b) {
      b.addEventListener("click", function () {
        var carte = ruban.querySelector(".salle");
        var pas = carte ? carte.getBoundingClientRect().width + 22 : 400;
        ruban.scrollBy({ left: pas * Number(b.getAttribute("data-defile")), behavior: "smooth" });
      });
    });
  }

  // Le lot de saison en cours reçoit l'étiquette « En ce moment ».
  function saisonEnCours() {
    var maintenant = new Date();
    var jour = String(maintenant.getMonth() + 1).padStart(2, "0") + "-" + String(maintenant.getDate()).padStart(2, "0");
    document.querySelectorAll(".saison[data-du]").forEach(function (s) {
      var du = s.getAttribute("data-du");
      var au = s.getAttribute("data-au");
      var dedans = du <= au ? jour >= du && jour <= au : jour >= du || jour <= au;
      if (!dedans) return;
      var etiquette = document.createElement("span");
      etiquette.className = "maintenant";
      etiquette.textContent = "En ce moment";
      s.appendChild(etiquette);
    });
  }

  // Apparition douce des blocs au défilement.
  function apparitions() {
    var blocs = document.querySelectorAll(".apparait");
    if (!("IntersectionObserver" in window)) {
      blocs.forEach(function (b) { b.classList.add("vu"); });
      return;
    }
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("vu");
        obs.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    blocs.forEach(function (b) { obs.observe(b); });
  }

  chiffres();
  defile();
  galerie();
  saisonEnCours();
  apparitions();
})();
