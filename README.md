# Eau et climat à Limoges

Site du récit de données de la SAÉ 3.03 (BUT MMI, IUT du Limousin, décembre 2026), par Justine Segrestan et Paul Pideill.

Le site est statique : HTML, CSS et JavaScript avec D3 v7.9.0 (copié dans `assets/vendor/`, licence ISC dans `d3-LICENSE.txt`). Il est publié avec GitHub Pages depuis la racine de la branche `main`.

## Contenu

- `index.html` : accueil et liste des thèses.
- `these-3.html` : thèse 3, débit d'hiver et d'été de la Vienne.
- `donnees/these3.json` : résultats de la thèse 3, copiés depuis le dépôt de travail (sortie de `scripts/these3_hiver_ete.py`).

## Tester en local

Depuis ce dossier, lancer `py -m http.server` puis ouvrir http://localhost:8000. Un double-clic sur le fichier HTML ne charge pas les données.

## Sources des données

- Hub'Eau, données du Service central Vigicrues, téléchargées le 8 décembre 2026. Licence Ouverte 2.0.
- Météo-France, données climatologiques de base, téléchargées le 8 décembre 2026. Licence Ouverte 2.0.
- Geod'air (Ineris, LCSQA), mesures Atmo Nouvelle-Aquitaine, extraites le 7 décembre 2026. Licence Ouverte.
