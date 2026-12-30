// Fait marcher les animaux du site avec les planches du jeu (js/marches.js).
// Mêmes règles que scripts/animal.gd et scripts/trajet.gd : la foulée donne la vitesse (les pattes ne glissent pas),
// un trajet fait un nombre entier de cycles, départ et arrêt se font sur l'image « arret ».
(function () {
  "use strict";

  var FICHES = window.MARCHES || {};
  var ALLURE = 0.5;          // vitesse de marche du jeu, en hauteurs d'animal par seconde
  var CASE = 200;            // hauteur d'une salle dans l'unité des tailles du jeu
  var DEMI_TOUR = 0.28;      // secondes
  var PAUSE = [0.8, 3.2];
  var CYCLES_MAX = 3;
  var FOULEE_MIN = 0.8;      // salle étroite : foulée raccourcie au plus à 80 %, les pattes glissent à peine
  var JEU = 0.01;            // arrondi toléré, en cycles : un trajet aller doit pouvoir se refaire au retour
  var PAS_DE_TEMPS_MAX = 0.1;
  var DENSITE_MAX = 2;
  var NOUVEL_ESSAI = 1500;   // millisecondes

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var images = {};
  var zones = [];
  var avant = 0;
  var enCours = false;

  function hasard(a, b) { return a + Math.random() * (b - a); }

  function adresse(nom) { return "img/marche/" + nom + ".webp"; }

  function image(nom) {
    if (!images[nom]) {
      images[nom] = new Image();
      images[nom].decoding = "async";
      images[nom].addEventListener("error", function () {   // réseau faible : une seconde tentative
        setTimeout(function () { images[nom].src = adresse(nom) + "?2"; }, NOUVEL_ESSAI);
      }, { once: true });
      images[nom].src = adresse(nom);
    }
    return images[nom];
  }

  // ---------- Un animal ----------

  function Animal(zone, nom, reglages) {
    this.nom = nom;
    this.f = FICHES[nom];
    this.zone = zone;
    this.r = reglages;
    this.sens = reglages.sens || (Math.random() < 0.5 ? -1 : 1);
    this.regard = this.sens;
    this.phase = 0;
    this.pause = hasard(0, 1.5);
    this.reste = 0;
    this.x = null;
    this.dessinee = -1;
    this.haut = Math.max.apply(null, this.f.appuis);
    this.toile = document.createElement("canvas");
    this.toile.className = "marcheur";
    this.toile.setAttribute("aria-hidden", "true");
    zone.el.appendChild(this.toile);
    this.ctx = this.toile.getContext("2d");
  }

  // Taille à l'écran : celle du jeu, rapportée à la hauteur d'une salle (`unite`, en pixels).
  Animal.prototype.mesurer = function (unite) {
    var f = this.f;
    this.h = unite * f.taille / CASE * (this.r.echelle || 1);
    var s = this.h / f.corps;
    var bas = this.haut - Math.min.apply(null, f.appuis);
    this.s = s;
    this.largeur = f.w * s;
    var hauteur = (f.h + bas) * s;
    var d = Math.min(DENSITE_MAX, window.devicePixelRatio || 1);
    this.d = d;
    this.toile.width = Math.ceil(this.largeur * d);
    this.toile.height = Math.ceil(hauteur * d);
    this.toile.style.width = this.largeur + "px";
    this.toile.style.height = hauteur + "px";
    this.toile.style.bottom = (this.zone.pied - (hauteur - this.haut * s)) + "px";
    this.foulee = f.foulee * this.h;
    this.vitesse = ALLURE * f.vitesse * this.h;
    this.dessinee = -1;
  };

  Animal.prototype.dessiner = function () {
    var f = this.f, img = image(this.nom);
    if (!img.complete || !img.naturalWidth) return;
    var i = (f.arret + Math.floor(this.phase * f.n)) % f.n;
    if (i !== this.dessinee) {
      this.dessinee = i;
      var k = this.s * this.d;
      this.ctx.clearRect(0, 0, this.toile.width, this.toile.height);
      this.ctx.drawImage(img, (i % f.cols) * f.w, Math.floor(i / f.cols) * f.h, f.w, f.h,
        0, (this.haut - f.appuis[i]) * k, f.w * k, f.h * k);
    }
    var r = Math.abs(this.regard) < 0.08 ? 0.08 * this.sens : this.regard;
    this.toile.style.transform = "translate3d(" + (this.x - this.largeur / 2).toFixed(2) + "px,0,0) scaleX(" + r.toFixed(3) + ")";
  };

  Animal.prototype.avancer = function (px) {
    this.phase = (this.phase + px / this.foulee) % 1;
  };

  // Une foulée entière doit tenir d'un côté au moins, sinon l'animal se retournerait sans fin sur place :
  // au besoin il part du bord le plus proche, et sa foulée raccourcit un peu dans une salle étroite.
  Animal.prototype.caler = function (largeur, marge) {
    var libre = Math.max(0, largeur - 2 * marge);
    this.x = Math.min(marge + libre, Math.max(marge, this.x));
    if (libre < this.foulee && libre >= this.foulee * FOULEE_MIN) this.foulee = libre;
    var gauche = this.x - marge;
    if (Math.max(gauche, libre - gauche) < this.foulee) this.x = gauche < libre / 2 ? marge : marge + libre;
    this.immobile = libre < this.foulee;   // pas la place : il reste sur sa pose d'arrêt
    this.cale = true;
  };

  // Dans une salle : quelques cycles entiers, une pause, un demi-tour quand la place manque.
  Animal.prototype.vivre = function (dt, largeur) {
    var marge = this.largeur / 2 + 2;
    if (this.x === null) this.x = marge + Math.max(0, largeur - 2 * marge) * (this.r.depart === undefined ? Math.random() : this.r.depart);
    if (!this.cale) this.caler(largeur, marge);
    if (this.immobile && this.regard === this.sens) return;
    if (this.regard !== this.sens) {
      var pas = 2 * dt / DEMI_TOUR * this.sens;
      this.regard = this.sens > 0 ? Math.min(1, this.regard + pas) : Math.max(-1, this.regard + pas);
      return;
    }
    if (this.reste > 0) {
      var px = Math.min(this.reste, this.vitesse * dt);
      this.reste -= px;
      this.x += px * this.sens;
      this.avancer(px);
      if (this.reste <= 0.001) { this.reste = 0; this.phase = 0; this.pause = hasard(PAUSE[0], PAUSE[1]); }
      return;
    }
    this.pause -= dt;
    if (this.pause > 0) return;
    var place = this.sens > 0 ? largeur - marge - this.x : this.x - marge;
    var cycles = Math.floor(place / this.foulee + JEU);
    if (cycles < 1) { this.sens = -this.sens; this.pause = hasard(0.2, 0.8); return; }
    this.reste = this.foulee * Math.ceil(Math.random() * Math.min(cycles, CYCLES_MAX));
  };

  // Dans la rue : traverse sans s'arrêter, puis revient par l'autre bout.
  Animal.prototype.traverser = function (dt, largeur) {
    var bord = this.largeur / 2 + 20;
    if (this.x === null) this.x = (this.r.depart || 0) * largeur;
    this.x += this.vitesse * dt * this.sens;
    this.avancer(this.vitesse * dt);
    if (this.sens > 0 && this.x > largeur + bord) this.x = -bord - hasard(0, 160);
    if (this.sens < 0 && this.x < -bord) this.x = largeur + bord + hasard(0, 160);
  };

  // ---------- Une zone (salle, rue ou défilé) ----------

  function Zone(el, mode, reglages) {
    this.el = el;
    this.mode = mode;
    this.pied = reglages.pied || 0;
    this.unite = reglages.unite || function () { return el.clientHeight; };
    this.vitesse = reglages.vitesse || 0;
    this.espace = reglages.espace || 0;
    this.animaux = [];
    this.visible = false;
    this.largeur = 0;
    this.decalage = 0;
  }

  Zone.prototype.mesurer = function () {
    var z = this, ancienne = this.largeur, unite = this.unite();
    this.largeur = this.el.clientWidth;
    this.animaux.forEach(function (a) {
      a.mesurer(unite);
      if (a.x !== null && ancienne) a.x *= z.largeur / ancienne;
      if (z.mode === "salle") { a.reste = 0; a.phase = 0; a.cale = false; }
    });
    if (this.mode !== "defile") return;
    this.longueur = 0;
    this.animaux.forEach(function (a) { a.base = z.longueur + a.largeur / 2; z.longueur += a.largeur + z.espace; });
    if (calme) this.el.style.width = this.longueur + "px";
  };

  Zone.prototype.avancer = function (dt) {
    var z = this;
    if (this.mode === "defile") this.decalage += this.vitesse * dt;
    this.animaux.forEach(function (a) {
      if (z.mode === "defile") {
        // Tous avancent ensemble : chacun règle son pas sur l'allure du groupe.
        a.x = (a.base + z.decalage) % z.longueur - a.largeur / 2;
        a.avancer(z.vitesse * dt);
        if (a.legende) a.legende.style.transform = "translate3d(" + a.x.toFixed(1) + "px,0,0) translateX(-50%)";
        if (a.x - a.largeur / 2 > z.largeur && !calme) return;
      } else if (z.mode === "rue") a.traverser(dt, z.largeur);
      else a.vivre(dt, z.largeur);
      a.dessiner();
    });
  };

  // ---------- Boucle ----------

  function boucle(t) {
    var dt = Math.min(PAS_DE_TEMPS_MAX, (t - avant) / 1000 || 0);
    var actives = zones.filter(function (z) { return z.visible; });
    avant = t;
    actives.forEach(function (z) { z.avancer(dt); });
    enCours = actives.length > 0;
    if (enCours) requestAnimationFrame(boucle);
  }

  function reveiller() {
    if (calme || enCours) return;
    enCours = true;
    avant = performance.now();
    requestAnimationFrame(boucle);
  }

  // Mouvements réduits : chaque animal reste sur sa pose d'arrêt.
  function figer(z) {
    z.avancer(0);
    z.animaux.forEach(function (a) { image(a.nom).addEventListener("load", function () { a.dessiner(); }); });
  }

  function montrer(z, visible) {
    z.visible = visible;
    if (!visible) return;
    z.animaux.forEach(function (a) { image(a.nom); });
    if (calme) figer(z); else reveiller();
  }

  var oeil = "IntersectionObserver" in window ? new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      zones.forEach(function (z) { if (z.el === e.target) montrer(z, e.isIntersecting); });
    });
  }, { rootMargin: "200px 0px" }) : null;

  var regle = "ResizeObserver" in window ? new ResizeObserver(function (entrees) {
    entrees.forEach(function (e) {
      zones.forEach(function (z) {
        if (z.el !== e.target || z.el.clientWidth === z.largeur) return;
        z.mesurer();
        if (calme) figer(z);
      });
    });
  }) : null;

  // el : élément positionné ; mode : « salle », « rue » ou « defile » ; animaux : [{nom, echelle, sens, depart}].
  window.Marche = {
    calme: calme,
    fiche: function (nom) { return FICHES[nom]; },
    zone: function (el, mode, animaux, reglages) {
      var z = new Zone(el, mode, reglages || {});
      animaux.forEach(function (a) { if (FICHES[a.nom]) z.animaux.push(new Animal(z, a.nom, a)); });
      zones.push(z);
      z.mesurer();
      if (oeil) oeil.observe(el); else montrer(z, true);
      if (regle) regle.observe(el);
      return z;
    }
  };
})();
