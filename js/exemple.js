/* =========================================================
   VMAX : données d'exemple
   ---------------------------------------------------------
   « Charger un exemple » (Réglages > Contenu) remplit l'app avec
   8 semaines de séances du programme Full body débutant, pour voir
   les graphiques, les rangs et les records sans rien saisir.
   Tout ce qui est créé porte exemple: true, donc « Retirer l'exemple »
   l'enlève sans toucher aux vraies séries.
   ========================================================= */

import { lireTout, lireReglage, ecrireReglage, ecrireEnUneFois, supprimerTout } from './donnees.js';
import { PROGRAMMES } from './programmes.js';
import { trouverExercice } from './exercices.js';

const SEMAINES = 8;
// Charge de départ (kg) et hausse toutes les 2 semaines (rowing barre : par côté, voir parCote)
const DEPART = {
  'Squat barre': [60, 5], 'Développé couché barre': [50, 2.5], 'Rowing barre': [17.5, 1.25], 'Élévations latérales': [8, 1],
  'RDL': [60, 5], 'Développé militaire haltères': [16, 2], 'Tirage vertical': [45, 2.5], 'Fentes haltères': [14, 2], 'Barre EZ': [25, 2.5],
  'Presse à cuisses': [120, 10], 'Développé incliné haltères': [20, 2], 'Rowing haltères': [22, 2], 'Hip thrust': [70, 10], 'Extension Triceps corde': [20, 2.5],
};

export async function exempleCharge() {
  return (await lireTout('series')).some((s) => s.exemple);
}

export async function chargerExemple() {
  const profil = await lireReglage('profilActif');
  const programme = PROGRAMMES.find((p) => p.id === 'fullbody3');
  const series = [];
  const complements = [];
  const liste = await lireReglage('listeComplements');
  const aujourdhui = new Date();
  aujourdhui.setHours(18, 0, 0, 0);
  // Lundi, mercredi, vendredi des 8 dernières semaines (avant aujourd'hui)
  const lundi = new Date(aujourdhui);
  lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7) - 7 * SEMAINES);
  let n = 0;
  for (let semaine = 0; semaine < SEMAINES; semaine++) {
    programme.seances.forEach((seance, i) => {
      const jour = new Date(lundi);
      jour.setDate(lundi.getDate() + semaine * 7 + i * 2);
      if (jour >= aujourdhui) return;
      seance.exercices.forEach((e, k) => {
        const mode = (trouverExercice(e.groupe, e.nom, []) || { mode: 'charge' }).mode;
        const [depart, pas] = DEPART[e.nom] || [0, 0];
        const poids = mode === 'corps' ? 0 : depart + pas * Math.floor(semaine / 2);
        for (let s = 0; s < 3; s++) {
          const date = new Date(jour.getTime() + (k * 9 + s * 3) * 60000);
          const reps = mode === 'corps' ? 12 + (semaine % 3) : 8 + ((semaine + s) % 3);
          series.push({ id: `ex_${n++}`, profil, groupe: e.groupe, exercice: e.nom, poids, reps, date: date.toISOString(), exemple: true });
        }
      });
    });
  }
  // Compléments cochés les 10 derniers jours
  for (let j = 1; j <= 10; j++) {
    const d = new Date(aujourdhui);
    d.setDate(d.getDate() - j);
    const cle = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    complements.push({ cle: `${profil}|${cle}`, profil, jour: cle, coches: Object.fromEntries(liste.slice(0, 3).map((c) => [c, true])), exemple: true });
  }
  // Séances types du programme, si elles n'existent pas déjà
  const types = (await lireTout('seancesTypes')).filter((t) => (t.profil || 'p_main') === profil);
  const seancesTypes = programme.seances.filter((s) => !types.some((t) => t.nom === s.nom)).map((s, i) => ({
    id: `ex_st_${i}`, profil, nom: s.nom, exercices: s.exercices, creeLe: new Date(lundi.getTime() + i).toISOString(), derniereFois: null, exemple: true,
  }));
  const dejaCoches = new Set((await lireTout('complements')).map((c) => c.cle));
  await ecrireEnUneFois({ series, complements: complements.filter((c) => !dejaCoches.has(c.cle)), seancesTypes });
  return series.length;
}

export async function retirerExemple() {
  const [series, complements, types] = await Promise.all([lireTout('series'), lireTout('complements'), lireTout('seancesTypes')]);
  await supprimerTout('series', series.filter((s) => s.exemple).map((s) => s.id));
  await supprimerTout('complements', complements.filter((c) => c.exemple).map((c) => c.cle));
  await supprimerTout('seancesTypes', types.filter((t) => t.exemple).map((t) => t.id));
  // Une séance en cours lancée depuis une séance type d'exemple s'arrête aussi
  const enCours = await lireReglage('seanceEnCours');
  if (enCours && String(enCours.typeId || '').startsWith('ex_st_')) await ecrireReglage('seanceEnCours', null);
}
