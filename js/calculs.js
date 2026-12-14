/* =========================================================
   VMAX : calculs sur les séries (force estimée, records)
   ---------------------------------------------------------
   Une seule règle pour les records, partout dans l'app :
   - exercices avec charge : la force estimée (formule d'Epley,
     la même que l'ancienne app) = poids × (1 + reps ÷ 30)
   - exercices au poids du corps : le plus de reps (à égalité, le plus de lest)
   - cardio : pas de record
   ========================================================= */

import { formatPoids, formatNombre, cleDuJour } from './outils.js';
import { UNITE, enKg } from './unite.js';

/* Conseil de progression (exercices avec charge) :
   si, à ta dernière séance, tu as fait au moins 12 reps à ton poids le plus lourd,
   l'app te propose d'ajouter 2,5 kg. */
export const REPS_POUR_MONTER = 12;
// En lb : +5 lb, la plus petite paire de disques courante
export const PAS_PROGRESSION = UNITE === 'lb' ? enKg(5) : 2.5;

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

// Le poids à essayer (ou null) d'après les séries d'avant aujourd'hui, de la plus récente à la plus ancienne
export function conseilProgression(seriesAvant, mode) {
  if (mode !== 'charge' || !seriesAvant.length) return null;
  const jour = cleDuJour(seriesAvant[0].date);
  const seance = seriesAvant.filter((s) => cleDuJour(s.date) === jour);
  const plusLourd = Math.max(...seance.map((s) => s.poids));
  const repsMax = Math.max(...seance.filter((s) => s.poids === plusLourd).map((s) => s.reps));
  return repsMax >= REPS_POUR_MONTER ? plusLourd + PAS_PROGRESSION : null;
}

// Total soulevé : poids × reps (avec le lest pour le poids du corps ; pas le cardio)
export function totalSouleve(series) {
  return series.reduce((somme, s) => somme + (s.duree || s.distance ? 0 : s.poids * s.reps), 0);
}

// « 34 min », « 1 h 04 »
export function formatDuree(millisecondes) {
  const minutes = Math.max(0, Math.round(millisecondes / 60000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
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
    return serie.poids > 0 ? `${reps} + ${formatPoids(serie.poids)} ${UNITE}` : reps;
  }
  return `${formatPoids(serie.poids)} ${UNITE} × ${serie.reps}`;
}
