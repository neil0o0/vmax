/* =========================================================
   VMAX : calculs sur les séries (force estimée, records)
   ---------------------------------------------------------
   Une seule règle pour les records, partout dans l'app :
   - exercices avec charge : la force estimée (formule d'Epley,
     la même que l'ancienne app) = poids × (1 + reps ÷ 30)
   - exercices au poids du corps : le plus de reps (à égalité, le plus de lest)
   - cardio : pas de record
   ========================================================= */

import { formatPoids, formatNombre } from './outils.js';

export function forceEstimee(poids, reps) {
  return reps > 0 ? poids * (1 + reps / 30) : 0;
}

// Note d'une série pour la comparer aux autres : plus elle est haute, meilleure est la série
export function note(serie, mode) {
  if (mode === 'cardio') return 0;
  if (mode === 'corps') return serie.reps + serie.poids / 1000;
  return forceEstimee(serie.poids, serie.reps);
}

// La meilleure série d'une liste (ou null)
export function meilleure(series, mode) {
  let top = null;
  series.forEach((s) => { if (!top || note(s, mode) > note(top, mode)) top = s; });
  return top;
}

// Texte d'une série : « 80,0 kg × 8 », « 12 reps + 10,0 kg », « 30 min · 3,2 km »
export function decrireSerie(serie, mode) {
  if (mode === 'cardio' && (serie.duree || serie.distance)) {
    const morceaux = [];
    if (serie.duree) morceaux.push(`${formatNombre(serie.duree, 1)} min`);
    if (serie.distance) morceaux.push(`${formatNombre(serie.distance)} km`);
    if (serie.vitesse) morceaux.push(`${formatNombre(serie.vitesse, 1)} km/h`);
    if (serie.inclinaison) morceaux.push(`${formatNombre(serie.inclinaison, 1)} %`);
    return morceaux.join(' · ');
  }
  if (mode === 'corps') {
    const reps = `${serie.reps} rep${serie.reps > 1 ? 's' : ''}`;
    return serie.poids > 0 ? `${reps} + ${formatPoids(serie.poids)} kg` : reps;
  }
  return `${formatPoids(serie.poids)} kg × ${serie.reps}`;
}
