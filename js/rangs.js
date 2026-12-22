/* =========================================================
   VMAX : calcul des rangs
   ---------------------------------------------------------
   - Paliers : ceux de l'ancienne app, en % de la référence.
   - Référence 100 % : le niveau élite (Strength Level) pour ton poids du
     corps et ton sexe (voir js/standards.js), × la difficulté choisie.
   - Exercices avec charge : ta force estimée (poids × (1 + reps ÷ 30)).
   - Poids du corps : tes reps ; avec un lest, converties en reps sans lest
     grâce à la force estimée.
   - Rang global : la moyenne de tes exercices classés (100 % au plus chacun).
   ========================================================= */

import { STANDARDS, REFERENCES, niveauElite } from './standards.js';
import { forceEstimee } from './calculs.js';
import { formatNombre } from './outils.js';
import { UNITE, enUnite } from './unite.js';
import { lireReglage } from './donnees.js';

/* INTERRUPTEUR DES RANGS (30 nov. 2026) : false = les rangs sont coupés (onglet Ranked caché,
   aucun rang calculé). Ils sont coupés le temps d'obtenir une licence écrite de Strength Level
   (voir founder/competitors.md). Les tableaux de force ont été retirés de js/standards.js :
   remettre true ne suffit pas, il faut aussi des standards que tu as le droit d'utiliser. */
export const RANGS_ACTIFS = true;

export const PALIERS = [5, 10, 16, 23, 31, 39, 47, 55, 63, 71, 78, 85, 90, 94, 97];
export const NIVEAUX = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
export const DIFFICULTES = { souple: 0.8, standard: 1, strict: 1.3 };
// parCote : le poids noté est celui d'un seul côté ; charge réelle = 2 × poids noté + la barre
export const POIDS_BARRE = 11;
export const notePoidsParCote = (cleExercice) => !!(REFERENCES[cleExercice] && REFERENCES[cleExercice].parCote);
export const PROFIL_FORCE_PAR_DEFAUT = { poidsCorps: 80, sexe: 'h' };

// Les images des rangs (découpées dans l'image choisie le 27 nov. 2026)
export const IMAGES = {
  Bronze: 'images/rangs/rang-bronze.webp',
  Silver: 'images/rangs/rang-silver.webp',
  Gold: 'images/rangs/rang-gold.webp',
  Platinum: 'images/rangs/rang-platinium.webp',
  Diamond: 'images/rangs/rang-diamond.webp',
  'Boss Mafia': 'images/rangs/rang-boss.webp',
};
export const COULEURS = { Bronze: '#CD7F32', Silver: '#B8BDC4', Gold: '#E8B800', Platinum: '#4DB8A6', Diamond: '#3FB4F0', 'Boss Mafia': '#FF453A' };

/* ---------- Rang à partir d'un pourcentage ----------
   index : -1 non classé, 0 = Bronze 3 … 14 = Diamond 1, 15 = Boss Mafia */
export function rangPour(pct) {
  if (pct >= 100) return { index: 15, niveau: 'Boss Mafia', palier: null, pct };
  let index = -1;
  PALIERS.forEach((p, i) => { if (pct >= p) index = i; });
  if (index < 0) return { index, niveau: null, palier: null, pct };
  return { index, niveau: NIVEAUX[Math.floor(index / 3)], palier: 3 - (index % 3), pct };
}

export function nomRang(rang) {
  if (!rang || !rang.niveau) return 'Non classé';
  return rang.palier ? `${rang.niveau} ${rang.palier}` : rang.niveau;
}

// Le rang suivant et le % à atteindre (null au sommet)
export function rangSuivant(rang) {
  if (rang.index >= 15) return null;
  const i = rang.index + 1;
  const pct = i === 15 ? 100 : PALIERS[i];
  return { pct, rang: rangPour(pct) };
}

/* ---------- Référence d'un exercice ----------
   Renvoie { valeur, reps } (valeur en kg de force estimée, ou en reps), ou null.
   Un exercice perso utilise la référence de l'exercice choisi comme modèle. */
export function referenceDe(cleExercice, profilForce, difficulte, exercicePerso) {
  const ref = REFERENCES[cleExercice] || (exercicePerso && exercicePerso.reference && REFERENCES[exercicePerso.reference]);
  if (!ref) return null;
  const multiple = DIFFICULTES[difficulte] || 1;
  if (ref.fixe) return { valeur: ref.fixe * multiple, reps: false };
  const { poidsCorps, sexe } = { ...PROFIL_FORCE_PAR_DEFAUT, ...profilForce };
  const parCote = notePoidsParCote(cleExercice);
  return { valeur: niveauElite(ref.standard, poidsCorps, sexe) * multiple, reps: !!STANDARDS[ref.standard].reps, parCote };
}

// Reps « sans lest » équivalentes : même force estimée avec seulement le poids du corps
export function repsEquivalentes(serie, poidsCorps) {
  if (!serie.poids) return serie.reps;
  return 30 * (((poidsCorps + serie.poids) / poidsCorps) * (1 + serie.reps / 30) - 1);
}

export function scoreDe(serie, reference, poidsCorps) {
  if (reference.reps) return repsEquivalentes(serie, poidsCorps);
  return forceEstimee(reference.parCote ? serie.poids * 2 + POIDS_BARRE : serie.poids, serie.reps);
}

/* ---------- Classement d'un exercice ----------
   series : toutes les séries de cet exercice pour le profil
   Renvoie { rang, meilleure, manque } ou null si l'exercice n'a pas de référence */
export function classerExercice(series, reference, profilForce) {
  if (!reference || !series.length) return null;
  const poidsCorps = { ...PROFIL_FORCE_PAR_DEFAUT, ...profilForce }.poidsCorps;
  let meilleure = null;
  let meilleurScore = -1;
  series.forEach((s) => {
    const sc = scoreDe(s, reference, poidsCorps);
    if (sc > meilleurScore) { meilleurScore = sc; meilleure = s; }
  });
  const pct = Math.min(140, (meilleurScore / reference.valeur) * 100);
  const rang = rangPour(pct);
  return { rang, meilleure, manque: ceQuilManque(rang, meilleure, reference, poidsCorps) };
}

// « +2,5 kg × 8 pour Gold 1 » ou « +3 reps pour Silver 2 »
function ceQuilManque(rang, meilleure, reference, poidsCorps) {
  const suivant = rangSuivant(rang);
  if (!suivant) return null;
  const cible = (reference.valeur * suivant.pct) / 100;
  const pour = `pour ${nomRang(suivant.rang)}`;
  if (reference.reps) {
    const manque = Math.max(1, Math.ceil(cible - repsEquivalentes(meilleure, poidsCorps) - 1e-9));
    return `+${manque} rep${manque > 1 ? 's' : ''} ${pour}`;
  }
  // Même nombre de reps, poids à atteindre arrondi au demi-kilo supérieur
  let total = cible / (1 + meilleure.reps / 30);
  if (reference.parCote) total = (total - POIDS_BARRE) / 2; // ramené au poids par côté, comme il est noté
  const poids = Math.ceil(total * 2 - 1e-9) / 2;
  const ecart = Math.max(0.5, poids - meilleure.poids);
  return `+${formatNombre(enUnite(ecart), 1)} ${UNITE} × ${meilleure.reps} ${pour}`;
}

/* ---------- Ce qu'il faut pour classer : profil, difficulté, exercices perso ---------- */
export async function contexteRangs() {
  const [profils, actif, difficulte, perso] = await Promise.all([
    lireReglage('profils'), lireReglage('profilActif'), lireReglage('difficulteRang'), lireReglage('exercicesPerso'),
  ]);
  const profil = profils.find((p) => p.id === actif) || profils[0];
  return {
    profil,
    connu: !!(profil.poidsCorps && profil.sexe), // poids et sexe déjà indiqués ?
    profilForce: { poidsCorps: profil.poidsCorps || PROFIL_FORCE_PAR_DEFAUT.poidsCorps, sexe: profil.sexe || PROFIL_FORCE_PAR_DEFAUT.sexe },
    difficulte: DIFFICULTES[difficulte] ? difficulte : 'standard',
    perso,
  };
}

// Le rang d'un exercice à partir de ses séries (null si pas classable)
export function rangExercice(groupe, nom, series, contexte) {
  const perso = contexte.perso.find((e) => e.groupe === groupe && e.nom === nom);
  const reference = referenceDe(groupe + '||' + nom, contexte.profilForce, contexte.difficulte, perso);
  const classement = classerExercice(series, reference, contexte.profilForce);
  return classement ? classement.rang : null;
}
