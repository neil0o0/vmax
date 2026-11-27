/* =========================================================
   VMAX : séances (la séance en cours, les séances types, le résumé)
   ---------------------------------------------------------
   Séance en cours (réglage « seanceEnCours ») :
     { profil, debut, derniereActivite, typeId, nom, exercices: [{ groupe, nom }] }
   - Elle commence avec « Démarrer » sur une séance type,
     ou toute seule à ta première série (séance libre).
   - Toutes tes séries depuis « debut » en font partie.
   - Sans série pendant 6 heures, elle est oubliée (tu as fini sans toucher Terminer).

   Séance type (tiroir « seancesTypes ») :
     { id, profil, nom, exercices: [{ groupe, nom }], creeLe, derniereFois }
   ========================================================= */

import { lireReglage, ecrireReglage, lireTout, ecrire, supprimer, lire } from './donnees.js';
import { trouverExercice } from './exercices.js';
import { note, meilleure, totalSouleve } from './calculs.js';
import { contexteRangs, rangExercice } from './rangs.js';

const INACTIVITE_MAX = 6 * 3600 * 1000;

/* ---------- Séance en cours ---------- */
export async function seanceEnCours(profil) {
  const s = await lireReglage('seanceEnCours');
  if (!s || s.profil !== profil) return null;
  if (Date.now() - new Date(s.derniereActivite || s.debut).getTime() > INACTIVITE_MAX) {
    await ecrireReglage('seanceEnCours', null);
    return null;
  }
  return s;
}

// « Démarrer » une séance type. Si tu as déjà commencé une séance, tes séries sont gardées.
export async function demarrerSeanceType(type, profil) {
  const actuelle = await seanceEnCours(profil);
  const maintenant = new Date().toISOString();
  const seance = {
    profil,
    debut: actuelle ? actuelle.debut : maintenant,
    derniereActivite: maintenant,
    typeId: type.id,
    nom: type.nom,
    exercices: type.exercices.map((e) => ({ groupe: e.groupe, nom: e.nom })),
  };
  await ecrireReglage('seanceEnCours', seance);
  return seance;
}

// Après chaque série enregistrée : la séance en cours continue, ou une séance libre commence
export async function noterSerie(serie) {
  const s = (await seanceEnCours(serie.profil)) || { profil: serie.profil, debut: serie.date, typeId: null, nom: null, exercices: [] };
  s.derniereActivite = serie.date;
  await ecrireReglage('seanceEnCours', s);
}

export function seriesDeLaSeance(seance, series) {
  return series.filter((s) => s.profil === seance.profil && s.date >= seance.debut);
}

// Arrêter sans résumé (aucune série)
export async function abandonnerSeance() {
  await ecrireReglage('seanceEnCours', null);
}

/* ---------- Résumé de fin de séance ---------- */
export async function terminerSeance(profil) {
  const seance = await seanceEnCours(profil);
  if (!seance) return null;
  const toutes = (await lireTout('series')).filter((s) => s.profil === profil);
  const faites = seriesDeLaSeance(seance, toutes).sort((a, b) => (a.date < b.date ? -1 : 1));
  await ecrireReglage('seanceEnCours', null);
  if (!faites.length) return null;

  const perso = await lireReglage('exercicesPerso');
  // Les exercices faits, dans l'ordre où tu les as commencés
  const exercices = [];
  faites.forEach((s) => {
    if (!exercices.some((e) => e.groupe === s.groupe && e.nom === s.exercice)) exercices.push({ groupe: s.groupe, nom: s.exercice });
  });

  // Records battus : la meilleure série de la séance contre la meilleure d'avant
  const avant = toutes.filter((s) => s.date < seance.debut);
  const records = [];
  exercices.forEach(({ groupe, nom }) => {
    const infos = trouverExercice(groupe, nom, perso);
    const mode = infos ? infos.mode : 'charge';
    if (mode === 'cardio') return;
    const dansSeance = meilleure(faites.filter((s) => s.groupe === groupe && s.exercice === nom), mode);
    const ancien = meilleure(avant.filter((s) => s.groupe === groupe && s.exercice === nom), mode);
    if (ancien && note(dansSeance, mode) > note(ancien, mode) + 1e-9) records.push({ groupe, nom, mode, serie: dansSeance, ancien });
  });

  // Montées de rang pendant la séance : rang avant la séance → rang après
  const contexte = await contexteRangs();
  const montees = [];
  exercices.forEach(({ groupe, nom }) => {
    const avantExo = avant.filter((s) => s.groupe === groupe && s.exercice === nom);
    const rangAvant = rangExercice(groupe, nom, avantExo, contexte);
    const rangApres = rangExercice(groupe, nom, toutes.filter((s) => s.groupe === groupe && s.exercice === nom), contexte);
    if (rangApres && (!rangAvant || rangApres.index > rangAvant.index)) montees.push({ nom, avant: rangAvant, apres: rangApres });
  });

  // Une séance type faite : on note la date
  if (seance.typeId) {
    const type = await lire('seancesTypes', seance.typeId);
    if (type) await ecrire('seancesTypes', { ...type, derniereFois: new Date().toISOString() });
  }

  return {
    nom: seance.nom,
    typeId: seance.typeId,
    date: faites[0].date,
    duree: new Date(faites[faites.length - 1].date) - new Date(seance.debut),
    nombreSeries: faites.length,
    total: totalSouleve(faites),
    records,
    montees,
    exercices,
  };
}

/* ---------- Séances types ---------- */
export async function seancesTypes(profil) {
  return (await lireTout('seancesTypes'))
    .filter((t) => (t.profil || 'p_main') === profil)
    .sort((a, b) => (a.creeLe < b.creeLe ? -1 : 1));
}

export async function enregistrerSeanceType({ id, profil, nom, exercices }) {
  const existante = id ? await lire('seancesTypes', id) : null;
  const type = {
    ...(existante || {}),
    id: id || 'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    profil,
    nom: nom.trim(),
    exercices: exercices.map((e) => ({ groupe: e.groupe, nom: e.nom })),
    creeLe: existante ? existante.creeLe : new Date().toISOString(),
    derniereFois: existante ? existante.derniereFois || null : null,
  };
  await ecrire('seancesTypes', type);
  return type;
}

export async function supprimerSeanceType(id) {
  await supprimer('seancesTypes', id);
}
