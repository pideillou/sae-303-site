/* Thèse 4 : frise des crues de la Vienne et nombre de crues par an, avec un curseur de seuil.
   Les données viennent de donnees/these4.json, copie du fichier produit par scripts/these4_crues.py. */

(function () {
  "use strict";

  const SOURCE = "donnees/these4.json";
  const MOITIES = [[1970, 1997], [1998, 2025]];
  const REPERES = {
    p98: "seuil de vérification (2 % des jours)",
    p99: "seuil du verdict (1 % des jours)",
    p995: "seuil de vérification (0,5 % des jours)"
  };

  const zone = document.getElementById("graphique");
  const infobulle = document.getElementById("infobulle");
  const curseur = document.getElementById("seuil");
  const sortieSeuil = document.getElementById("seuil-valeur");
  const repere = document.getElementById("seuil-repere");

  const nombre = (valeur, decimales) =>
    valeur.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const jour = (iso) => new Date(iso + "T12:00:00Z");
  const dateLongue = (iso) => jour(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const duree = (e) => Math.round((jour(e.fin) - jour(e.debut)) / 86400000) + 1;

  function remplir(nom, texte) {
    document.querySelectorAll('[data-valeur="' + nom + '"]').forEach((element) => {
      element.textContent = texte;
    });
  }

  function tendance(mk) {
    if (mk.S > 0) {
      return "Hausse";
    }
    return mk.S < 0 ? "Baisse" : "Aucune";
  }

  function noteTendance(mk) {
    const p = "(p = " + nombre(mk.p, 3) + ")";
    return mk.p < 0.05 ? "nette : le hasard l'explique mal " + p : "peut venir du hasard " + p;
  }

  function phraseTendance(mk) {
    const p = "(p = " + nombre(mk.p, 3) + ")";
    if (mk.S === 0) {
      return "Sur 56 ans, le nombre de crues ne change pas " + p + ".";
    }
    const sens = mk.S > 0 ? "augmente" : "baisse";
    return mk.p < 0.05
      ? "Sur 56 ans, le nombre de crues " + sens + " nettement : le hasard l'explique mal " + p + "."
      : "Sur 56 ans, le nombre de crues " + sens + ", mais cela peut venir du hasard " + p + ".";
  }

  function dessiner(etat) {
    const largeur = Math.max(zone.clientWidth, 300);
    const etroit = largeur < 600;
    const marges = { haut: 30, droite: 10, gauche: etroit ? 34 : 44 };
    const hauteurFrise = etroit ? 230 : 300;
    const ecartBas = 46;
    const hauteurBarres = etroit ? 80 : 100;
    const hauteur = marges.haut + hauteurFrise + ecartBas + hauteurBarres + 26;
    const basFrise = marges.haut + hauteurFrise;
    const hautBarres = basFrise + ecartBas;
    const basBarres = hautBarres + hauteurBarres;

    const x = d3.scaleUtc().domain([jour("1970-01-01"), jour("2026-01-01")]).range([marges.gauche, largeur - marges.droite]);
    const y = d3.scaleLinear().domain([0, etat.hauteurMax]).nice().range([basFrise, marges.haut]);
    const yb = d3.scaleLinear().domain([0, etat.comptesMax]).nice().range([basBarres, hautBarres]);
    const xa = (annee) => x(jour(annee + "-01-01"));

    zone.textContent = "";
    const svg = d3.select(zone).append("svg")
      .attr("viewBox", "0 0 " + largeur + " " + hauteur)
      .attr("width", largeur)
      .attr("height", hauteur)
      .attr("role", "img")
      .attr("aria-labelledby", "graphique-titre graphique-desc");
    svg.append("title").attr("id", "graphique-titre")
      .text("Crues de la Vienne au Palais-sur-Vienne, de 1970 à 2025, et nombre de crues par an");
    svg.append("desc").attr("id", "graphique-desc")
      .text("En haut, un point par crue, placé à sa date et à la hauteur de son pic, avec la ligne du seuil. En bas, le nombre de crues de chaque année et la moyenne de chaque moitié. Les crues sont plus nombreuses avant 1998 qu'après. La liste des crues est dans le tableau sous le graphique.");

    svg.append("g").attr("class", "grille")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(-(largeur - marges.gauche - marges.droite)).tickFormat(""));
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(6).tickFormat((v) => nombre(v, 1)))
      .call((g) => g.select(".domain").remove());
    svg.append("text").attr("class", "axe-titre").attr("x", 0).attr("y", 12).text("Hauteur du pic (m)");

    const annees = etroit ? [1980, 2000, 2020] : d3.range(1980, 2030, 10);
    [basFrise, basBarres].forEach((base) => {
      svg.append("g").attr("class", "axe")
        .attr("transform", "translate(0," + base + ")")
        .call(d3.axisBottom(x).tickValues(annees.map((a) => jour(a + "-01-01"))).tickFormat(d3.utcFormat("%Y")).tickSize(4));
    });

    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(yb).ticks(3).tickSize(0).tickPadding(6).tickFormat(d3.format("d")))
      .call((g) => g.select(".domain").remove());
    svg.append("text").attr("class", "axe-titre").attr("x", marges.gauche).attr("y", hautBarres - 10).text("Nombre de crues par an");

    const coupure = xa(1998);
    svg.append("line").attr("class", "ligne-coupure")
      .attr("x1", coupure).attr("x2", coupure).attr("y1", marges.haut).attr("y2", basBarres);
    svg.append("text").attr("class", "etiquette-moitie").attr("x", (xa(1970) + coupure) / 2).attr("y", marges.haut + 12).attr("text-anchor", "middle").text("1970-1997");
    svg.append("text").attr("class", "etiquette-moitie").attr("x", (coupure + xa(2026)) / 2).attr("y", marges.haut + 12).attr("text-anchor", "middle").text("1998-2025");

    etat.calques = {
      seuil: svg.append("g"),
      points: svg.append("g"),
      barres: svg.append("g"),
      moyennes: svg.append("g")
    };
    etat.echelles = { x, y, yb, xa, largeur, rayon: etroit ? 3.5 : 4.5 };
    mettreAJour(etat);
  }

  function mettreAJour(etat) {
    const r = etat.grille[Number(curseur.value)];
    const cle = Object.keys(etat.principaux).find((c) => etat.principaux[c].seuil_m === r.seuil_m);

    sortieSeuil.textContent = nombre(r.seuil_m, 2) + " m";
    curseur.setAttribute("aria-valuetext", nombre(r.seuil_m, 2) + " mètre" + (cle ? ", " + REPERES[cle] : ""));
    repere.textContent = cle ? REPERES[cle] : "";
    remplir("seuil", nombre(r.seuil_m, 2));
    remplir("moitie-1", nombre(r.premiere_moitie.crues_par_an, 2));
    remplir("moitie-2", nombre(r.seconde_moitie.crues_par_an, 2));
    remplir("crues-1", r.premiere_moitie.crues);
    remplir("crues-2", r.seconde_moitie.crues);
    remplir("crues-total", r.crues);
    remplir("tendance", tendance(r.mann_kendall));
    remplir("tendance-note", noteTendance(r.mann_kendall));
    remplir("tendance-phrase", phraseTendance(r.mann_kendall));
    remplirTableau(r.evenements);

    if (!etat.calques) {
      return;
    }
    const { x, y, yb, xa, largeur, rayon } = etat.echelles;
    const c = etat.calques;

    c.seuil.selectAll("*").remove();
    c.seuil.append("line").attr("class", "ligne-seuil")
      .attr("x1", etat.echelles.x.range()[0]).attr("x2", largeur - 10)
      .attr("y1", y(r.seuil_m)).attr("y2", y(r.seuil_m));
    ["etiquette-halo", "etiquette-seuil"].forEach((classe) => {
      c.seuil.append("text").attr("class", classe)
        .attr("x", etat.echelles.x.range()[0] + 4).attr("y", y(r.seuil_m) + 20)
        .text("Seuil " + nombre(r.seuil_m, 2) + " m");
    });

    c.points.selectAll("circle").data(r.evenements, (e) => e.pic).join("circle")
      .attr("class", "forme-crue")
      .attr("cx", (e) => x(jour(e.pic)))
      .attr("cy", (e) => y(e.hauteur_pic_m))
      .attr("r", rayon)
      .on("pointerenter", (evenement, e) => {
        const d = duree(e);
        infobulle.textContent = "Crue du " + dateLongue(e.pic) + " : pic à " + nombre(e.hauteur_pic_m, 2) +
          " m. L'épisode a duré " + d + (d > 1 ? " jours" : " jour") + ".";
      });

    const pas = xa(1971) - xa(1970);
    c.barres.selectAll("rect").data(etat.annees.map((a, i) => ({ annee: a, n: r.comptes[i] }))).join("rect")
      .attr("class", "barre-annee")
      .attr("x", (d) => xa(d.annee) + 1)
      .attr("width", Math.max(pas - 2, 1))
      .attr("y", (d) => yb(d.n))
      .attr("height", (d) => yb(0) - yb(d.n));

    const moyennes = [r.premiere_moitie.crues_par_an, r.seconde_moitie.crues_par_an];
    c.moyennes.selectAll("*").remove();
    MOITIES.forEach(([debut, fin], i) => {
      c.moyennes.append("line").attr("class", "ligne-moyenne")
        .attr("x1", xa(debut)).attr("x2", xa(fin + 1))
        .attr("y1", yb(moyennes[i])).attr("y2", yb(moyennes[i]));
      ["etiquette-halo", "etiquette-moyenne"].forEach((classe) => {
        c.moyennes.append("text").attr("class", classe)
          .attr("x", xa(fin + 1) - 4).attr("y", yb(moyennes[i]) - 5).attr("text-anchor", "end")
          .text(nombre(moyennes[i], 2) + " par an");
      });
    });
  }

  function remplirTableau(evenements) {
    const corps = document.getElementById("tableau-corps");
    corps.textContent = "";
    evenements.forEach((e) => {
      const ligne = corps.insertRow();
      const entete = document.createElement("th");
      entete.scope = "row";
      entete.textContent = jour(e.pic).toLocaleDateString("fr-FR", { timeZone: "UTC" });
      ligne.appendChild(entete);
      ligne.insertCell().textContent = nombre(e.hauteur_pic_m, 2);
      ligne.insertCell().textContent = jour(e.debut).toLocaleDateString("fr-FR", { timeZone: "UTC" });
      ligne.insertCell().textContent = jour(e.fin).toLocaleDateString("fr-FR", { timeZone: "UTC" });
      ligne.insertCell().textContent = duree(e);
    });
  }

  function erreur(message) {
    zone.textContent = "";
    const texte = document.createElement("p");
    texte.className = "graphique__attente";
    texte.textContent = message || "Les données n'ont pas pu être chargées. Ouvrez la page depuis le site en ligne ou un serveur local (par exemple « py -m http.server »), pas en double-cliquant sur le fichier.";
    zone.appendChild(texte);
  }

  if (!zone || !curseur || typeof d3 === "undefined") {
    return;
  }

  fetch(SOURCE)
    .then((reponse) => {
      if (!reponse.ok) {
        throw new Error("HTTP " + reponse.status);
      }
      return reponse.json();
    })
    .then((donnees) => {
      const resume = donnees.resume;
      const grille = resume.grille.slice().sort((a, b) => a.seuil_m - b.seuil_m);
      const principal = resume.seuils[resume.principal];
      const etat = {
        annees: resume.annees,
        principaux: resume.seuils,
        grille,
        hauteurMax: d3.max(grille[0].evenements, (e) => e.hauteur_pic_m),
        comptesMax: d3.max(grille[0].comptes),
        calques: null
      };

      remplir("seuil-principal", nombre(principal.seuil_m, 2));
      remplir("seuil-p98", nombre(resume.seuils.p98.seuil_m, 2));
      remplir("seuil-p995", nombre(resume.seuils.p995.seuil_m, 2));
      remplir("moitie-1-principal", nombre(principal.premiere_moitie.crues_par_an, 2));
      remplir("moitie-2-principal", nombre(principal.seconde_moitie.crues_par_an, 2));
      remplir("seuil-min", nombre(grille[0].seuil_m, 2) + " m");
      remplir("seuil-max", nombre(grille[grille.length - 1].seuil_m, 2) + " m");

      curseur.max = String(grille.length - 1);
      curseur.value = String(grille.findIndex((r) => r.seuil_m === principal.seuil_m));

      dessiner(etat);
      curseur.addEventListener("input", () => mettreAJour(etat));

      let largeurPrecedente = zone.clientWidth;
      new ResizeObserver(() => {
        if (Math.abs(zone.clientWidth - largeurPrecedente) > 20) {
          largeurPrecedente = zone.clientWidth;
          dessiner(etat);
        }
      }).observe(zone);
    })
    .catch(() => erreur());
}());
