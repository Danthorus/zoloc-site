// Animations de la page d'accueil. Sans ce script, la page reste complète.
(function () {
  "use strict";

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

  // Flèches de la galerie des salles.
  function galerie() {
    var ruban = document.getElementById("ruban");
    if (!ruban) return;
    var boutons = document.querySelectorAll("[data-defile]");
    // Au bout du ruban, la flèche qui ne mène nulle part s'éteint.
    function etat() {
      var fin = ruban.scrollWidth - ruban.clientWidth;
      boutons.forEach(function (b) {
        b.disabled = b.getAttribute("data-defile") < 0 ? ruban.scrollLeft < 8 : ruban.scrollLeft > fin - 8;
      });
    }
    ruban.addEventListener("scroll", etat, { passive: true });
    window.addEventListener("resize", etat);
    etat();
    boutons.forEach(function (b) {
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

  // Sur iPhone et iPad, le bouton du haut mène à TestFlight et non à Google Play.
  function boutonDuHaut() {
    var apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);   // un iPad se présente comme un Mac
    var haut = document.querySelector(".haut .bouton");
    var iphone = document.querySelector(".bouton--iphone");
    if (apple && haut && iphone) haut.href = iphone.href;
  }

  chiffres();
  boutonDuHaut();
  galerie();
  saisonEnCours();
  apparitions();
})();
