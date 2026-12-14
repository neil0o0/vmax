/* =========================================================
   VMAX : unité de poids (kg ou lb)
   ---------------------------------------------------------
   Tout est rangé en kg dans la base, comme avant. L'unité ne change
   que ce qui est affiché et ce qui est tapé : on convertit à l'entrée
   (enKg) et à l'affichage (enUnite).

   Unité utilisée :
     1. celle choisie dans Réglages (rangée avec les préférences) ;
     2. sinon lb pour un téléphone réglé en anglais des États-Unis ;
     3. sinon kg.
   Changer d'unité recharge l'app, comme pour la langue.
   ========================================================= */

export const LB_PAR_KG = 2.20462262;

function uniteChoisie() {
  try {
    const p = JSON.parse(localStorage.getItem('vmax_preferences') || '{}');
    if (p.unite === 'kg' || p.unite === 'lb') return p.unite;
  } catch (e) { /* stockage indisponible : unité du téléphone */ }
  return /^en-us$/i.test(navigator.language || '') ? 'lb' : 'kg';
}

export const UNITE = uniteChoisie();
export const enUnite = (kg) => (UNITE === 'lb' ? kg * LB_PAR_KG : kg);
export const enKg = (v) => (UNITE === 'lb' ? v / LB_PAR_KG : v);

console.assert(Math.abs(135 / LB_PAR_KG - 61.235) < 0.001, 'unite.js : 135 lb ≈ 61,235 kg');
