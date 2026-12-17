/* Thèse 5 : montée de la Vienne après chaque forte pluie isolée, et jour du plus haut niveau.
   Les données viennent de donnees/these5.json, version allégée du fichier produit par scripts/these5_pluie_niveau.py. */

(function () {
  "use strict";

  const SOURCE = "donnees/these5.json";
  const JOURS = ["veille", "jour de pluie", "lendemain", "J+2", "J+3", "J+4", "J+5"];
  const DELAIS = ["jour même", "lendemain", "J+2", "J+3", "J+4", "J+5"];

  const zone = document.getElementById("graphique");
  const zoneBarres = document.getElementById("barres");
  const infobulle = document.getElementById("infobulle");
  const curseur = document.getElementById("seuil");
  const sortieSeuil = document.getElementById("seuil-valeur");
  const repere = document.getElementById("seuil-repere");

  const nombre = (valeur, decimales) =>
    valeur.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const pourcent = (part) => nombre(part * 100, 1);
  const dateFr = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  function remplir(nom, texte) {
    document.querySelectorAll('[data-valeur="' + nom + '"]').forEach((element) => {
      element.textContent = texte;
    });
  }

  function choix(etat) {
    return etat.grille[etat.station].find((g) => g.seuil_mm === etat.seuil);
  }

  function remplirTableau(liste) {
    const corps = document.getElementById("tableau-corps");
    corps.textContent = "";
    liste.forEach((e) => {
      const ligne = corps.insertRow();
      const entete = document.createElement("th");
      entete.scope = "row";
      entete.textContent = dateFr(e.date);
      ligne.appendChild(entete);
      ligne.insertCell().textContent = nombre(e.pluie, 1);
      ligne.insertCell().textContent = nombre(e.veille, 2);
      ligne.insertCell().textContent = nombre(e.pic, 2);
      ligne.insertCell().textContent = DELAIS[e.delai];
    });
  }

  function dessinerCourbes(g) {
    const largeur = Math.max(zone.clientWidth, 300);
    const etroit = largeur < 600;
    const hauteur = etroit ? 300 : 400;
    const marges = { haut: 28, droite: 12, bas: 34, gauche: etroit ? 40 : 48 };
    const valeurs = g.liste.flatMap((e) => e.courbe);
    const x = d3.scalePoint().domain(d3.range(7)).range([marges.gauche, largeur - marges.droite]).padding(0.25);
    const y = d3.scaleLinear()
      .domain([Math.min(0, d3.min(valeurs)), Math.max(0.1, d3.max(valeurs))]).nice()
      .range([hauteur - marges.bas, marges.haut]);
    const ligne = d3.line().x((v, i) => x(i)).y((v) => y(v));

    zone.textContent = "";
    const svg = d3.select(zone).append("svg")
      .attr("viewBox", "0 0 " + largeur + " " + hauteur)
      .attr("width", largeur).attr("height", hauteur)
      .attr("role", "img").attr("aria-labelledby", "courbes-titre courbes-desc");
    svg.append("title").attr("id", "courbes-titre")
      .text("Montée de la Vienne au Pont-Neuf, de la veille à cinq jours après chaque forte pluie isolée");
    svg.append("desc").attr("id", "courbes-desc")
      .text("La plupart des courbes montent dès le jour de la pluie puis redescendent. Le plus haut niveau tombe le plus souvent le jour même, puis le lendemain. Les valeurs sont dans le tableau des épisodes.");

    svg.append("g").attr("class", "grille")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(-(largeur - marges.gauche - marges.droite)).tickFormat(""));
    svg.append("line").attr("class", "ligne-zero")
      .attr("x1", marges.gauche).attr("x2", largeur - marges.droite).attr("y1", y(0)).attr("y2", y(0));
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(6).tickFormat((v) => nombre(v, 1)))
      .call((a) => a.select(".domain").remove());
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(0," + (hauteur - marges.bas) + ")")
      .call(d3.axisBottom(x).tickSize(4).tickFormat((i) => (etroit ? ["J-1", "J", "J+1", "J+2", "J+3", "J+4", "J+5"][i] : JOURS[i])));
    svg.append("text").attr("class", "axe-titre").attr("x", 0).attr("y", 12).text("Montée (m)");

    const groupes = svg.append("g").selectAll("g").data(g.liste).join("g").attr("class", "episode");
    groupes.append("path").attr("class", "courbe-episode").attr("d", (e) => ligne(e.courbe));
    groupes.append("path").attr("class", "cible-episode").attr("d", (e) => ligne(e.courbe));
    svg.append("path").attr("class", "courbe-mediane").attr("d", ligne(g.courbe_mediane));

    const pics = svg.append("g");
    g.liste.forEach((e) => {
      const cx = x(e.delai + 1);
      const cy = y(e.courbe[e.delai + 1]);
      if (e.delai === 1) {
        pics.append("circle").attr("class", "pic-lendemain").attr("cx", cx).attr("cy", cy).attr("r", 3.5);
      } else {
        pics.append("rect").attr("class", "pic-autre").attr("x", cx - 3).attr("y", cy - 3).attr("width", 6).attr("height", 6);
      }
    });

    groupes.on("pointerenter", function (evenement, e) {
      groupes.classed("est-active", false);
      d3.select(this).classed("est-active", true).raise();
      infobulle.textContent = dateFr(e.date) + " : " + nombre(e.pluie, 1) + " mm de pluie. La Vienne monte de " +
        nombre(e.pic - e.veille, 2) + " m et culmine à " + nombre(e.pic, 2) + " m le " + DELAIS[e.delai] + ".";
    });
    svg.on("pointerleave", () => groupes.classed("est-active", false));
  }

  function dessinerBarres(g) {
    const largeur = Math.max(zoneBarres.clientWidth, 300);
    const etroit = largeur < 600;
    const hauteur = etroit ? 240 : 280;
    const marges = { haut: 24, droite: 12, bas: 34, gauche: etroit ? 40 : 48 };
    const total = g.episodes;
    const donnees = DELAIS.map((nom, i) => ({ nom: nom, i: i, part: (g.delais[String(i)] || 0) / total, n: g.delais[String(i)] || 0 }));
    const x = d3.scaleBand().domain(d3.range(6)).range([marges.gauche, largeur - marges.droite]).padding(0.28);
    const y = d3.scaleLinear().domain([0, 0.6]).range([hauteur - marges.bas, marges.haut]);

    zoneBarres.textContent = "";
    const svg = d3.select(zoneBarres).append("svg")
      .attr("viewBox", "0 0 " + largeur + " " + hauteur)
      .attr("width", largeur).attr("height", hauteur)
      .attr("role", "img").attr("aria-labelledby", "barres-titre");
    svg.append("title").attr("id", "barres-titre")
      .text("Part des épisodes selon le jour du plus haut niveau : " +
        donnees.map((d) => d.nom + " " + pourcent(d.part) + " %").join(", ") + ".");

    svg.append("g").attr("class", "grille")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(-(largeur - marges.gauche - marges.droite)).tickFormat(""));
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(" + marges.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(6).tickFormat((v) => Math.round(v * 100) + " %"))
      .call((a) => a.select(".domain").remove());
    svg.append("g").attr("class", "axe")
      .attr("transform", "translate(0," + (hauteur - marges.bas) + ")")
      .call(d3.axisBottom(x).tickSize(0).tickPadding(8).tickFormat((i) => (etroit ? ["J", "J+1", "J+2", "J+3", "J+4", "J+5"][i] : DELAIS[i])));

    svg.append("g").selectAll("rect").data(donnees).join("rect")
      .attr("class", (d) => (d.i === 1 ? "barre-delai barre-delai--lendemain" : "barre-delai"))
      .attr("x", (d) => x(d.i)).attr("width", x.bandwidth())
      .attr("y", (d) => y(d.part)).attr("height", (d) => y(0) - y(d.part));

    const centre = x(1) + x.bandwidth() / 2;
    const f = g.fourchette_lendemain;
    svg.append("line").attr("class", "trait-fourchette").attr("x1", centre).attr("x2", centre).attr("y1", y(f[0])).attr("y2", y(f[1]));
    [f[0], f[1]].forEach((v) => {
      svg.append("line").attr("class", "trait-fourchette").attr("x1", centre - 7).attr("x2", centre + 7).attr("y1", y(v)).attr("y2", y(v));
    });

    svg.append("line").attr("class", "ligne-seuil")
      .attr("x1", marges.gauche).attr("x2", largeur - marges.droite).attr("y1", y(0.5)).attr("y2", y(0.5));
    svg.append("text").attr("class", "etiquette-halo").attr("x", largeur - marges.droite).attr("y", y(0.5) - 6)
      .attr("text-anchor", "end").text("50 % : seuil de la thèse");
    svg.append("text").attr("class", "etiquette-seuil").attr("x", largeur - marges.droite).attr("y", y(0.5) - 6)
      .attr("text-anchor", "end").text("50 % : seuil de la thèse");

    svg.append("g").selectAll("text").data(donnees).join("text")
      .attr("class", "etiquette-barre")
      .attr("x", (d) => x(d.i) + (d.i === 1 ? x.bandwidth() / 2 + 10 : x.bandwidth() / 2))
      .attr("y", (d) => y(d.part) - 6)
      .attr("text-anchor", (d) => (d.i === 1 ? "start" : "middle"))
      .text((d) => (d.n ? Math.round(d.part * 100) + " %" : ""));
  }

  function appliquer(etat) {
    const g = choix(etat);
    sortieSeuil.textContent = etat.seuil;
    repere.hidden = !(etat.seuil === 20 && etat.station === "bellegarde");
    remplir("seuil", etat.seuil);
    remplir("episodes", g.episodes);
    remplir("fortes-pluies", g.fortes_pluies);
    remplir("part", pourcent(g.part_lendemain));
    remplir("fourchette", pourcent(g.fourchette_lendemain[0]) + " à " + pourcent(g.fourchette_lendemain[1]));
    remplir("part-jour-meme", pourcent((g.delais["0"] || 0) / g.episodes));
    remplir("part-j0-j1", pourcent(g.part_jour_meme_ou_lendemain));
    remplir("verdict", g.verdict_regle_d56);
    remplir("avertissement", g.assez_d_episodes ? "" : " Attention : moins de 30 épisodes, ce résultat est fragile.");
    remplirTableau(g.liste);
    infobulle.textContent = "";
    dessinerCourbes(g);
    dessinerBarres(g);
  }

  function erreur() {
    [zone, zoneBarres].forEach((z) => {
      z.textContent = "";
      const message = document.createElement("p");
      message.className = "graphique__attente";
      message.textContent = "Les données n'ont pas pu être chargées. Ouvrez la page depuis le site en ligne ou un serveur local (par exemple « py -m http.server »), pas en double-cliquant sur le fichier.";
      z.appendChild(message);
    });
  }

  if (!zone || !zoneBarres || !curseur || typeof d3 === "undefined") {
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
      const etat = { grille: donnees.grille, station: donnees.resume.principale, seuil: donnees.resume.seuil_mm };
      const principal = etat.grille[etat.station].find((g) => g.seuil_mm === etat.seuil);
      remplir("part-principale", pourcent(principal.part_lendemain));
      remplir("episodes-principal", principal.episodes);
      remplir("episodes-lendemain-principal", principal.delais["1"]);

      appliquer(etat);
      curseur.addEventListener("input", () => {
        etat.seuil = Number(curseur.value);
        appliquer(etat);
      });
      document.querySelectorAll('input[name="station"]').forEach((bouton) => {
        bouton.addEventListener("change", () => {
          etat.station = bouton.value;
          appliquer(etat);
        });
      });

      let largeurPrecedente = zone.clientWidth;
      new ResizeObserver(() => {
        if (Math.abs(zone.clientWidth - largeurPrecedente) > 20) {
          largeurPrecedente = zone.clientWidth;
          dessinerCourbes(choix(etat));
          dessinerBarres(choix(etat));
        }
      }).observe(zone);
    })
    .catch(erreur);
}());
