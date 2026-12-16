/* Thèse 2 : trois petits graphiques, un par polluant, concentration par tranche de température.
   Les données viennent de donnees/these2.json, copie du fichier produit par scripts/these2_chaleur_pollution.py. */

(function () {
  "use strict";

  const SOURCE = "donnees/these2.json";
  const POLLUANTS = [
    { cle: "O3", titre: "Ozone (O₃)", mesure: "Maximum horaire du jour" },
    { cle: "NO2", titre: "Dioxyde d'azote (NO₂)", mesure: "Moyenne du jour" },
    { cle: "PM2.5", titre: "Particules fines (PM2,5)", mesure: "Moyenne du jour" }
  ];
  const PERIODES = { annee: "toute l'année", hiver: "l'hiver", printemps: "le printemps", "été": "l'été", automne: "l'automne" };
  const CLASSES = { monte: "monte avec la chaleur", baisse: "baisse avec la chaleur", "pas de lien net": "pas de lien net" };

  const zone = document.getElementById("graphiques");
  const infobulle = document.getElementById("infobulle");
  const choix = document.querySelectorAll('input[name="periode"]');

  const nombre = (valeur, decimales) =>
    valeur.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

  function remplir(nom, texte) {
    document.querySelectorAll('[data-valeur="' + nom + '"]').forEach((element) => {
      element.textContent = texte;
    });
  }

  function periodeChoisie() {
    const coche = document.querySelector('input[name="periode"]:checked');
    return coche ? coche.value : "annee";
  }

  function dessinerPanneau(conteneur, polluant, resultat, periode, largeur) {
    const tranches = resultat.tranches[periode];
    const hauteur = 240;
    const marges = { haut: 26, droite: 10, bas: 34, gauche: 40 };
    const yMax = d3.max(Object.values(resultat.tranches).flat(), (t) => t.q3_ug_m3);
    const x = d3.scaleLinear().domain([0, 36]).range([marges.gauche, largeur - marges.droite]);
    const y = d3.scaleLinear().domain([0, yMax]).nice().range([hauteur - marges.bas, marges.haut]);
    const milieu = (t) => x(t.de_c + (t.a_c - t.de_c) / 2);

    const figure = document.createElement("div");
    figure.className = "panneau";
    figure.style.width = largeur + "px";
    const titre = document.createElement("h3");
    titre.className = "panneau__titre";
    titre.textContent = polluant.titre;
    const sousTitre = document.createElement("p");
    sousTitre.className = "panneau__note";
    const lienPeriode = periode === "annee" ? resultat.brut_annee : resultat.brut_par_saison[periode];
    sousTitre.textContent = polluant.mesure + ". " + (periode === "annee"
      ? "Lien brut avec la température, saisons comprises : "
      : "Lien avec la température sur " + PERIODES[periode] + " : ") + nombre(lienPeriode.spearman, 2) + ".";
    figure.append(titre, sousTitre);
    conteneur.appendChild(figure);

    const svg = d3.select(figure).append("svg")
      .attr("viewBox", "0 0 " + largeur + " " + hauteur)
      .attr("width", largeur)
      .attr("height", hauteur)
      .attr("role", "img")
      .attr("aria-label", polluant.titre + " selon la température maximale, sur " + PERIODES[periode] +
        ". Les valeurs sont dans le tableau sous les graphiques.");

    svg.append("g").attr("class", "grille")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(5).tickSize(-(largeur - marges.gauche - marges.droite)).tickFormat(""));
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(6).tickFormat((v) => (v === 0 ? "" : nombre(v, 0))))
      .call((g) => g.select(".domain").remove());
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(0," + (hauteur - marges.bas) + ")")
      .call(d3.axisBottom(x).tickValues([0, 10, 20, 30]).tickFormat((v) => v + " °C").tickSize(4));
    svg.append("text").attr("class", "axe-titre").attr("x", largeur - marges.droite).attr("y", hauteur - 2)
      .attr("text-anchor", "end").text("Température maximale du jour");
    svg.append("text").attr("class", "axe-titre").attr("x", 0).attr("y", 12).text("µg/m³");

    if (!tranches.length) {
      return;
    }
    svg.append("path").datum(tranches).attr("class", "bande-quartiles")
      .attr("d", d3.area().x(milieu).y0((t) => y(t.q1_ug_m3)).y1((t) => y(t.q3_ug_m3)));
    svg.append("path").datum(tranches).attr("class", "ligne-mediane")
      .attr("d", d3.line().x(milieu).y((t) => y(t.mediane_ug_m3)));
    const points = svg.append("g").selectAll("circle").data(tranches).join("circle")
      .attr("class", "point-mediane").attr("cx", milieu).attr("cy", (t) => y(t.mediane_ug_m3)).attr("r", 3);

    const pas = x(2) - x(0);
    svg.append("g").selectAll("rect").data(tranches).join("rect")
      .attr("class", "cible-tranche")
      .attr("x", (t) => x(t.de_c)).attr("width", pas)
      .attr("y", marges.haut).attr("height", hauteur - marges.haut - marges.bas)
      .on("pointerenter", (evenement, t) => {
        points.classed("est-active", (p) => p === t);
        infobulle.textContent = polluant.titre + ", de " + nombre(t.de_c, 0) + " à " + nombre(t.a_c, 0) + " °C, sur " +
          PERIODES[periode] + " : " + t.jours + " jours, médiane " + nombre(t.mediane_ug_m3, 1) +
          " µg/m³. La moitié des jours est entre " + nombre(t.q1_ug_m3, 1) + " et " + nombre(t.q3_ug_m3, 1) + " µg/m³.";
      });
    svg.on("pointerleave", () => points.classed("est-active", false));
  }

  function remplirTableau(donnees, periode) {
    const corps = document.getElementById("tableau-corps");
    corps.textContent = "";
    POLLUANTS.forEach((polluant) => {
      donnees.polluants[polluant.cle].tranches[periode].forEach((t) => {
        const ligne = corps.insertRow();
        const entete = document.createElement("th");
        entete.scope = "row";
        entete.textContent = polluant.titre;
        ligne.appendChild(entete);
        ligne.insertCell().textContent = nombre(t.de_c, 0) + " à " + nombre(t.a_c, 0) + " °C";
        ligne.insertCell().textContent = t.jours;
        ligne.insertCell().textContent = nombre(t.mediane_ug_m3, 1);
        ligne.insertCell().textContent = nombre(t.q1_ug_m3, 1);
        ligne.insertCell().textContent = nombre(t.q3_ug_m3, 1);
      });
    });
  }

  function dessiner(donnees) {
    const periode = periodeChoisie();
    zone.textContent = "";
    infobulle.textContent = "";
    const largeurZone = Math.max(zone.clientWidth, 280);
    const colonnes = largeurZone >= 900 ? 3 : 1;
    const ecart = 24;
    const largeur = Math.floor((largeurZone - ecart * (colonnes - 1)) / colonnes) - 1;
    POLLUANTS.forEach((polluant) => dessinerPanneau(zone, polluant, donnees.polluants[polluant.cle], periode, largeur));
    remplir("periode", PERIODES[periode]);
    remplirTableau(donnees, periode);
  }

  function erreur() {
    zone.textContent = "";
    const texte = document.createElement("p");
    texte.className = "graphique__attente";
    texte.textContent = "Les données n'ont pas pu être chargées. Ouvrez la page depuis le site en ligne ou un serveur local (par exemple « py -m http.server »), pas en double-cliquant sur le fichier.";
    zone.appendChild(texte);
  }

  if (!zone || typeof d3 === "undefined") {
    return;
  }

  fetch(SOURCE)
    .then((reponse) => {
      if (!reponse.ok) {
        throw new Error("HTTP " + reponse.status);
      }
      return reponse.json();
    })
    .then((json) => {
      const donnees = json.resume;
      POLLUANTS.forEach((polluant) => {
        const r = donnees.polluants[polluant.cle];
        remplir("rho-" + polluant.cle, nombre(r.ecarts.spearman, 2));
        remplir("classe-" + polluant.cle, CLASSES[r.classe] || r.classe);
        remplir("brut-" + polluant.cle, nombre(r.brut_annee.spearman, 2));
      });
      dessiner(donnees);
      choix.forEach((bouton) => bouton.addEventListener("change", () => dessiner(donnees)));

      let largeurPrecedente = zone.clientWidth;
      new ResizeObserver(() => {
        if (Math.abs(zone.clientWidth - largeurPrecedente) > 20) {
          largeurPrecedente = zone.clientWidth;
          dessiner(donnees);
        }
      }).observe(zone);
    })
    .catch(erreur);
}());
