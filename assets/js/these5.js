/* Thèse 5 : part des épisodes de forte pluie selon le jour du plus haut niveau de la Vienne.
   Les données viennent de donnees/these5.json, version allégée du fichier produit par scripts/these5_pluie_niveau.py. */

(function () {
  "use strict";

  const SOURCE = "donnees/these5.json";
  const PARTS = [
    { nom: "Jour même", delais: [0], classe: "part--jour-meme" },
    { nom: "Lendemain", delais: [1], classe: "part--lendemain" },
    { nom: "2 jours après", delais: [2], classe: "part--deux-jours" },
    { nom: "De 3 à 5 jours après", delais: [3, 4, 5], classe: "part--plus-tard" }
  ];

  const zone = document.getElementById("graphique");
  const liste = document.getElementById("camembert-parts");
  const curseur = document.getElementById("seuil");
  const sortieSeuil = document.getElementById("seuil-valeur");
  const repere = document.getElementById("seuil-repere");

  const nombre = (valeur, decimales) =>
    valeur.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const pourcent = (part) => nombre(part * 100, 1);

  function remplir(nom, texte) {
    document.querySelectorAll('[data-valeur="' + nom + '"]').forEach((element) => {
      element.textContent = texte;
    });
  }

  /* Arrondi au plus fort reste : chaque part reçoit la partie entière de son pourcentage,
     puis les points qui manquent pour arriver à 100 vont aux parts qui ont les plus grandes décimales. */
  function arrondirA100(effectifs) {
    const total = effectifs.reduce((somme, n) => somme + n, 0);
    const exacts = effectifs.map((n) => (n / total) * 100);
    const arrondis = exacts.map(Math.floor);
    const manque = 100 - arrondis.reduce((somme, n) => somme + n, 0);
    exacts
      .map((valeur, i) => ({ i: i, reste: valeur - Math.floor(valeur) }))
      .sort((a, b) => b.reste - a.reste || a.i - b.i)
      .slice(0, manque)
      .forEach((element) => {
        arrondis[element.i] += 1;
      });
    return arrondis;
  }

  function preparer(g) {
    const effectifs = PARTS.map((p) => p.delais.reduce((somme, d) => somme + (g.delais[String(d)] || 0), 0));
    const pourcents = arrondirA100(effectifs);
    return PARTS.map((p, i) => ({ nom: p.nom, classe: p.classe, n: effectifs[i], pourcent: pourcents[i], total: g.episodes }));
  }

  function dessiner(parts) {
    const largeur = Math.min(Math.max(zone.clientWidth, 260), 420);
    const rayon = largeur / 2 - 18;
    const angle = d3.pie().sort(null).value((p) => p.n)(parts);
    const arc = d3.arc().innerRadius(0).outerRadius(rayon);
    const arcTexte = d3.arc().innerRadius(rayon * 0.5).outerRadius(rayon * 0.92);

    zone.textContent = "";
    const svg = d3.select(zone).append("svg")
      .attr("viewBox", [-largeur / 2, -largeur / 2, largeur, largeur].join(" "))
      .attr("width", largeur).attr("height", largeur)
      .attr("role", "img").attr("aria-labelledby", "camembert-titre");
    svg.append("title").attr("id", "camembert-titre")
      .text("Part des épisodes selon le jour du plus haut niveau : " +
        parts.map((p) => p.nom.toLowerCase() + " " + p.n + " sur " + p.total + " (" + p.pourcent + " %)").join(", ") + ".");

    const tranches = svg.append("g").selectAll("g").data(angle).join("g")
      .attr("class", (d) => "part " + d.data.classe)
      .attr("transform", (d) => {
        if (d.data.classe !== "part--lendemain") {
          return null;
        }
        const [x, y] = d3.arc().innerRadius(0).outerRadius(12).centroid(d);
        return "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")";
      });
    tranches.append("path").attr("d", arc);

    /* Le texte n'est écrit dans la part que s'il y tient (au moins 15 % du cercle) ; sinon il reste dans la liste à côté. */
    tranches.filter((d) => d.endAngle - d.startAngle >= 0.15 * 2 * Math.PI)
      .append("text")
      .attr("class", "part__texte")
      .attr("transform", (d) => "translate(" + arcTexte.centroid(d).map((v) => v.toFixed(1)).join(",") + ")")
      .attr("text-anchor", "middle")
      .call((texte) => {
        texte.append("tspan").attr("x", 0).attr("dy", "-0.5em").attr("class", "part__nom").text((d) => d.data.nom);
        texte.append("tspan").attr("x", 0).attr("dy", "1.3em")
          .text((d) => (rayon < 150 ? d.data.pourcent + " %" : d.data.n + " sur " + d.data.total + " · " + d.data.pourcent + " %"));
      });
  }

  function remplirListe(parts) {
    liste.textContent = "";
    parts.forEach((p) => {
      const element = document.createElement("li");
      element.className = "camembert__part " + p.classe;
      const nom = document.createElement("span");
      nom.className = "camembert__nom";
      nom.textContent = p.nom;
      const valeur = document.createElement("span");
      valeur.className = "camembert__valeur";
      valeur.textContent = p.n + " sur " + p.total + " · " + p.pourcent + " %";
      element.append(nom, " ", valeur);
      liste.appendChild(element);
    });
  }

  function choix(etat) {
    return etat.grille[etat.station].find((g) => g.seuil_mm === etat.seuil);
  }

  function appliquer(etat) {
    const g = choix(etat);
    const parts = preparer(g);
    sortieSeuil.textContent = etat.seuil;
    repere.hidden = !(etat.seuil === 20 && etat.station === "bellegarde");
    remplir("seuil", etat.seuil);
    remplir("episodes", g.episodes);
    remplir("lendemain", g.delais["1"] || 0);
    remplir("fortes-pluies", g.fortes_pluies);
    remplir("part", pourcent(g.part_lendemain));
    remplir("fourchette", pourcent(g.fourchette_lendemain[0]) + " et " + pourcent(g.fourchette_lendemain[1]));
    remplir("verdict", g.verdict_regle_d56);
    remplir("avertissement", g.assez_d_episodes ? "" : " Attention : moins de 30 épisodes, ce résultat est fragile.");
    remplir("ecart-isolement", g.ecartes["autre forte pluie à 5 jours"]);
    remplir("ecart-sec", g.ecartes["pluie à J+1 ou J+2"]);
    remplir("ecart-donnees", g.ecartes["pluie absente"] + g.ecartes["hauteur absente"]);
    remplir("ecart-montee", g.ecartes["pas de montée"]);
    remplirListe(parts);
    dessiner(parts);
    etat.parts = parts;
  }

  function erreur() {
    zone.textContent = "";
    const message = document.createElement("p");
    message.className = "graphique__attente";
    message.textContent = "Les données n'ont pas pu être chargées. Ouvrez la page depuis le site en ligne ou un serveur local (par exemple « py -m http.server »), pas en double-cliquant sur le fichier.";
    zone.appendChild(message);
  }

  if (!zone || !liste || !curseur || typeof d3 === "undefined") {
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
      const etat = { grille: resume.grille, station: resume.principale, seuil: resume.seuil_mm };
      const principal = choix(etat);
      remplir("part-principale", pourcent(principal.part_lendemain));
      remplir("part-principale-texte", pourcent(principal.part_lendemain));
      remplir("episodes-principal", principal.episodes);
      remplir("lendemain-principal", principal.delais["1"]);
      remplir("fourchette-principale", pourcent(principal.fourchette_lendemain[0]) + " et " + pourcent(principal.fourchette_lendemain[1]));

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
          dessiner(etat.parts);
        }
      }).observe(zone);
    })
    .catch(erreur);
}());
