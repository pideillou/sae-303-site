/* Thèse 3 : débit d'hiver et d'été de la Vienne, graphique et curseur du seuil.
   Les données viennent de donnees/these3.json, copie du fichier produit par scripts/these3_hiver_ete.py. */

(function () {
  "use strict";

  const SOURCE = "donnees/these3.json";
  const TROU = [1981.5, 1993.5];

  const zone = document.getElementById("graphique");
  const infobulle = document.getElementById("infobulle");
  const curseur = document.getElementById("seuil");
  const sortieSeuil = document.getElementById("seuil-valeur");

  const nombre = (valeur, decimales) =>
    valeur.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

  function remplir(nom, texte) {
    document.querySelectorAll('[data-valeur="' + nom + '"]').forEach((element) => {
      element.textContent = texte;
    });
  }

  function verdict(seuil, marge) {
    if (marge[0] >= seuil) {
      return "confirmée";
    }
    if (marge[1] < seuil) {
      return "réfutée";
    }
    return "nuancée";
  }

  function remplirTableau(annees) {
    const corps = document.getElementById("tableau-corps");
    corps.textContent = "";
    annees.forEach((a) => {
      const ligne = corps.insertRow();
      const entete = document.createElement("th");
      entete.scope = "row";
      entete.textContent = a.annee;
      ligne.appendChild(entete);
      ligne.insertCell().textContent = nombre(a.hiver_m3_s, 1);
      ligne.insertCell().textContent = nombre(a.ete_m3_s, 1);
      ligne.insertCell().textContent = nombre(a.rapport, 2);
    });
  }

  function dessiner(annees, etat) {
    const largeur = Math.max(zone.clientWidth, 300);
    const etroit = largeur < 600;
    const hauteur = etroit ? 300 : 420;
    const marges = { haut: 24, droite: 8, bas: 30, gauche: etroit ? 34 : 44 };

    const x = d3.scaleLinear().domain([1950, 2026]).range([marges.gauche, largeur - marges.droite]);
    const yMax = d3.max(annees, (a) => Math.max(a.hiver_m3_s, a.ete_m3_s));
    const y = d3.scaleLinear().domain([0, yMax]).nice().range([hauteur - marges.bas, marges.haut]);
    const rayon = etroit ? 3 : 4.5;
    const pas = x(1951) - x(1950);

    zone.textContent = "";
    const svg = d3.select(zone).append("svg")
      .attr("viewBox", "0 0 " + largeur + " " + hauteur)
      .attr("width", largeur)
      .attr("height", hauteur)
      .attr("role", "img")
      .attr("aria-labelledby", "graphique-titre graphique-desc");
    svg.append("title").attr("id", "graphique-titre")
      .text("Débit moyen d'hiver et d'été de la Vienne au Palais-sur-Vienne, de 1951 à 2025");
    svg.append("desc").attr("id", "graphique-desc")
      .text("Pour chaque année, un rond pour l'hiver et un carré pour l'été, reliés par un trait. Les hivers sont presque toujours bien au-dessus des étés. Les valeurs exactes sont dans le tableau sous le graphique.");

    svg.append("g").attr("class", "grille")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(-(largeur - marges.gauche - marges.droite)).tickFormat(""));

    const trou = svg.append("g").attr("class", "trou");
    trou.append("rect")
      .attr("x", x(TROU[0])).attr("y", marges.haut)
      .attr("width", x(TROU[1]) - x(TROU[0])).attr("height", hauteur - marges.haut - marges.bas);
    const milieu = (x(TROU[0]) + x(TROU[1])) / 2;
    trou.append("text").attr("x", milieu).attr("y", marges.haut + 16).attr("text-anchor", "middle").text("Pas de");
    trou.append("text").attr("x", milieu).attr("y", marges.haut + 31).attr("text-anchor", "middle").text("mesures");

    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(6))
      .call((g) => g.select(".domain").remove());
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(0," + (hauteur - marges.bas) + ")")
      .call(d3.axisBottom(x).tickValues(etroit ? [1960, 1980, 2000, 2020] : d3.range(1960, 2030, 10)).tickFormat(d3.format("d")).tickSize(4));
    svg.append("text").attr("class", "axe").attr("x", marges.gauche).attr("y", 12)
      .attr("text-anchor", "end").attr("fill", "#5e5e5e").attr("font-size", 12).text("m³/s");

    const groupes = svg.append("g").selectAll("g").data(annees).join("g").attr("class", "annee");
    etat.groupes = groupes;
    groupes.append("rect").attr("class", "cible")
      .attr("x", (a) => x(a.annee) - pas / 2).attr("width", pas)
      .attr("y", marges.haut).attr("height", hauteur - marges.haut - marges.bas);
    etat.traits = groupes.append("line")
      .attr("x1", (a) => x(a.annee)).attr("x2", (a) => x(a.annee))
      .attr("y1", (a) => y(a.hiver_m3_s)).attr("y2", (a) => y(a.ete_m3_s));
    groupes.append("rect").attr("class", "forme-ete")
      .attr("x", (a) => x(a.annee) - rayon * 0.85).attr("y", (a) => y(a.ete_m3_s) - rayon * 0.85)
      .attr("width", rayon * 1.7).attr("height", rayon * 1.7);
    groupes.append("circle").attr("class", "forme-hiver")
      .attr("cx", (a) => x(a.annee)).attr("cy", (a) => y(a.hiver_m3_s)).attr("r", rayon);

    groupes.on("pointerenter", function (evenement, a) {
      groupes.classed("est-active", false);
      d3.select(this).classed("est-active", true);
      infobulle.textContent = a.annee + " : hiver " + nombre(a.hiver_m3_s, 1) + " m³/s, été " +
        nombre(a.ete_m3_s, 1) + " m³/s, soit " + nombre(a.rapport, 2) + " fois plus en hiver.";
    });
    svg.on("pointerleave", () => {
      groupes.classed("est-active", false);
    });

    appliquerSeuil(etat);
  }

  const ECHELLE = [1, 4];
  const CLASSES_VERDICT = { "confirmée": "badge--confirmee", "nuancée": "badge--nuancee", "réfutée": "badge--refutee" };
  const position = (valeur) =>
    (Math.min(Math.max(valeur, ECHELLE[0]), ECHELLE[1]) - ECHELLE[0]) / (ECHELLE[1] - ECHELLE[0]) * 100 + "%";

  function placer(id, proprietes) {
    const element = document.getElementById(id);
    if (element) {
      Object.assign(element.style, proprietes);
    }
  }

  function placerEchelle(resume) {
    const bas = parseFloat(position(resume.marge_95[0]));
    const haut = parseFloat(position(resume.marge_95[1]));
    placer("zone-oui", { width: bas + "%" });
    placer("zone-peut-etre", { left: bas + "%", width: (haut - bas) + "%" });
    placer("repere-mediane", { left: position(resume.rapport_median) });
    placer("repere-fourchette", { left: (bas + haut) / 2 + "%" });
  }

  function appliquerSeuil(etat) {
    const seuil = Number(curseur.value);
    sortieSeuil.textContent = nombre(seuil, 1);
    remplir("seuil", nombre(seuil, 1));
    if (etat.traits) {
      etat.traits.attr("class", (a) => (a.rapport >= seuil ? "trait-atteint" : "trait-non-atteint"));
      etat.groupes.classed("sous-seuil", (a) => a.rapport < seuil);
    }
    remplir("annees-seuil", etat.annees.filter((a) => a.rapport >= seuil).length);
    const verdictSeuil = verdict(seuil, etat.marge);
    remplir("verdict-seuil", verdictSeuil);
    placer("repere-seuil", { left: position(seuil) });
    const pastille = document.getElementById("fourchette-verdict");
    if (pastille) {
      pastille.className = "badge " + CLASSES_VERDICT[verdictSeuil];
    }
  }

  function erreur() {
    zone.textContent = "";
    const message = document.createElement("p");
    message.className = "graphique__attente";
    message.textContent = "Les données n'ont pas pu être chargées. Ouvrez la page depuis le site en ligne ou un serveur local (par exemple « py -m http.server »), pas en double-cliquant sur le fichier.";
    zone.appendChild(message);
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
      if (!resume.marge_95) {
        throw new Error("these3.json ne contient pas la marge : relancez scripts/these3_hiver_ete.py");
      }
      const etat = {
        annees: donnees.annees.filter((a) => a.retenue),
        marge: resume.marge_95,
        traits: null,
        groupes: null
      };

      remplir("mediane", nombre(resume.rapport_median, 2));
      remplir("marge-bas", nombre(resume.marge_95[0], 2));
      remplir("marge-haut", nombre(resume.marge_95[1], 2));
      remplir("annees", etat.annees.length);
      remplir("ecart-hivers", nombre(resume.calibrage_seuil_d3_12.hivers_entre_eux_median, 2));
      remplirTableau(etat.annees);
      placerEchelle(resume);

      dessiner(etat.annees, etat);
      curseur.addEventListener("input", () => appliquerSeuil(etat));

      let largeurPrecedente = zone.clientWidth;
      new ResizeObserver(() => {
        if (Math.abs(zone.clientWidth - largeurPrecedente) > 20) {
          largeurPrecedente = zone.clientWidth;
          dessiner(etat.annees, etat);
        }
      }).observe(zone);
    })
    .catch(erreur);
}());
