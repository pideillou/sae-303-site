/* Remplit le tube d'eau des curseurs jusqu'à la valeur choisie (variable CSS --part, de 0 à 1). */

(function () {
  "use strict";

  function remplir(curseur) {
    const min = Number(curseur.min) || 0;
    const max = Number(curseur.max) || 100;
    const part = (Number(curseur.value) - min) / (max - min);
    curseur.style.setProperty("--part", part.toFixed(4));
  }

  document.querySelectorAll('.curseur input[type="range"]').forEach((curseur) => {
    remplir(curseur);
    curseur.addEventListener("input", () => remplir(curseur));
  });
}());
