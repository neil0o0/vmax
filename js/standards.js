/* =========================================================
   VMAX : standards de force (référence des rangs) : VIDE
   ---------------------------------------------------------
   Les tableaux de Strength Level ont été retirés le 30 novembre 2026,
   le temps de demander une licence écrite (leur page « Data Licensing »
   l'exige pour tout produit, même gratuit). Les rangs sont coupés
   (voir RANGS_ACTIFS dans js/rangs.js).

   Sans standards, aucun exercice n'a de référence : aucun rang n'est
   calculé nulle part dans l'app.

   Pour des standards à toi, remplis STANDARDS et REFERENCES avec des
   données que tu as le droit d'utiliser (même forme qu'avant : un tableau
   de valeurs par poids du corps, pour les hommes « h » et les femmes « f »).
   ========================================================= */

export const STANDARDS = {};

export const REFERENCES = {};

// Le niveau élite (kg ou reps) pour un poids du corps et un sexe : aucune donnée, donc rien
export function niveauElite() {
  return null;
}

export function lienSource(standard) {
  return `https://strengthlevel.com/strength-standards/${standard}/kg`;
}
