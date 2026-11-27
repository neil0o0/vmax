/* =========================================================
   VMAX : la liste des exercices
   ---------------------------------------------------------
   GROUPES      l'ordre des groupes dans l'app
   EXERCICES    chaque exercice avec :
                  groupe  son groupe principal (celui où ses séries sont rangées)
                  nom     son nom affiché
                  mode    'charge' : poids + reps
                          'corps'  : poids du corps + reps (avec lest éventuel)
                          'cardio' : durée, distance, vitesse, inclinaison
                  aussi   (facultatif) d'autres groupes où il apparaît, avec le même historique
                  detail  (facultatif) petit texte affiché sous le nom
   RENOMMAGES   les anciens noms et leur nouveau nom : tes séries suivent automatiquement

   Pour ajouter un exercice : ajoute une ligne dans EXERCICES.
   Pour renommer un exercice qui a déjà des séries : change son nom dans
   EXERCICES, ajoute l'ancien nom dans RENOMMAGES, puis augmente VERSION_CATALOGUE.
   ========================================================= */

import { lireTout, lireReglage, ecrireEnUneFois } from './donnees.js';

export const VERSION_CATALOGUE = 1;

export const GROUPES = ['Pecs', 'Dos', 'Épaules', 'Triceps', 'Biceps', 'Avant bras', 'Jambes', 'Abdos', 'Cardio'];

export const EXERCICES = [
  // Pecs
  { groupe: 'Pecs', nom: 'Développé couché barre', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Développé couché haltères', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Développé incliné smith', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Développé incliné haltères', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Machine pecs convergente', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Écarté poulie basse', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Écarté poulie haute', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Machine à dips', mode: 'charge', aussi: ['Triceps'] },
  { groupe: 'Pecs', nom: 'Pec fly', mode: 'charge' },
  { groupe: 'Pecs', nom: 'Dips', mode: 'corps', aussi: ['Triceps'] },
  { groupe: 'Pecs', nom: 'Pompes', mode: 'corps' },

  // Dos
  { groupe: 'Dos', nom: 'Tirage vertical', mode: 'charge' },
  { groupe: 'Dos', nom: 'Tirage vertical convergent', mode: 'charge' },
  { groupe: 'Dos', nom: 'Tirage horizontal poulie', mode: 'charge' },
  { groupe: 'Dos', nom: 'Tirage Neil', mode: 'charge' },
  { groupe: 'Dos', nom: 'Tractions', mode: 'corps' },
  { groupe: 'Dos', nom: 'Rowing haltères', mode: 'charge' },
  { groupe: 'Dos', nom: 'Rowing barre', mode: 'charge' },
  { groupe: 'Dos', nom: 'Lombaires', mode: 'charge' },
  { groupe: 'Dos', nom: 'Pull over', mode: 'charge' },
  { groupe: 'Dos', nom: 'Trapèzes', mode: 'charge' },

  // Épaules
  { groupe: 'Épaules', nom: 'Développé militaire haltères', mode: 'charge' },
  { groupe: 'Épaules', nom: 'Développé militaire machine', mode: 'charge' },
  { groupe: 'Épaules', nom: 'Élévations latérales', mode: 'charge' },
  { groupe: 'Épaules', nom: 'Élévations latérales poulie', mode: 'charge' },
  { groupe: 'Épaules', nom: 'Poulies arrière épaules', mode: 'charge' },
  { groupe: 'Épaules', nom: 'Poulies arrière épaules fly', mode: 'charge' },
  { groupe: 'Épaules', nom: 'Oiseaux', mode: 'charge' },

  // Triceps (Machine à dips et Dips y apparaissent aussi, voir Pecs)
  { groupe: 'Triceps', nom: 'Extension Triceps corde', mode: 'charge' },
  { groupe: 'Triceps', nom: 'Extension Triceps V', mode: 'charge' },
  { groupe: 'Triceps', nom: 'Extension Triceps barre', mode: 'charge' },
  { groupe: 'Triceps', nom: 'Extension Triceps unilatéral', mode: 'charge' },
  { groupe: 'Triceps', nom: 'Barre au front', mode: 'charge' },
  { groupe: 'Triceps', nom: 'Pompes serrées', mode: 'corps' },

  // Biceps
  { groupe: 'Biceps', nom: 'Curl pupitre', mode: 'charge' },
  { groupe: 'Biceps', nom: 'Marteau haltères', mode: 'charge' },
  { groupe: 'Biceps', nom: 'Marteau poulie', mode: 'charge' },
  { groupe: 'Biceps', nom: 'Barre EZ', mode: 'charge' },
  { groupe: 'Biceps', nom: 'Curl barre poulie', mode: 'charge' },

  // Avant bras
  { groupe: 'Avant bras', nom: 'Curl inversé', mode: 'charge' },
  { groupe: 'Avant bras', nom: 'Poulie basse barre', mode: 'charge' },

  // Jambes
  { groupe: 'Jambes', nom: 'Squat barre', mode: 'charge' },
  { groupe: 'Jambes', nom: 'Presse à cuisses', mode: 'charge' },
  { groupe: 'Jambes', nom: 'Leg extension', mode: 'charge' },
  { groupe: 'Jambes', nom: 'Leg curl', mode: 'charge' },
  { groupe: 'Jambes', nom: 'RDL', mode: 'charge', detail: 'Soulevé de terre' },
  { groupe: 'Jambes', nom: 'Fentes haltères', mode: 'charge' },
  { groupe: 'Jambes', nom: 'Mollets machine', mode: 'charge' },
  { groupe: 'Jambes', nom: 'Hip thrust', mode: 'charge' },

  // Abdos
  { groupe: 'Abdos', nom: 'Machine crunch torse', mode: 'charge' },
  { groupe: 'Abdos', nom: 'Machine crunch bras', mode: 'charge' },
  { groupe: 'Abdos', nom: 'Relevé de jambes', mode: 'corps' },
  { groupe: 'Abdos', nom: 'Russian twist', mode: 'charge' },

  // Cardio
  { groupe: 'Cardio', nom: 'Marche inclinée', mode: 'cardio' },
  { groupe: 'Cardio', nom: 'Course', mode: 'cardio' },
];

/* Anciens noms (Groupe||Exercice) → nouveaux noms */
export const RENOMMAGES = {
  // Doublons fusionnés
  'Triceps||Dips': 'Pecs||Dips',
  'Triceps||Machines à dips': 'Pecs||Machine à dips',
  'Biceps||Curl inversé': 'Avant bras||Curl inversé',
  'Avant bras||Curl inversé avant bras': 'Avant bras||Curl inversé',
  'Avant bras||Curl avant bras': 'Avant bras||Curl inversé',
  // Fautes corrigées
  'Pecs||Machines pecs convergente': 'Pecs||Machine pecs convergente',
  'Dos||Tirage verticale': 'Dos||Tirage vertical',
  'Dos||Tirage verticale convergent': 'Dos||Tirage vertical convergent',
  'Triceps||Pompes serrés': 'Triceps||Pompes serrées',
  'Abdos||Machines crunch torse': 'Abdos||Machine crunch torse',
  'Abdos||Machines crunch bras': 'Abdos||Machine crunch bras',
  'Cardio||Marche incliné': 'Cardio||Marche inclinée',
  'Cardio||Courses': 'Cardio||Course',
};

/* ---------- Petits outils ---------- */
export function cle(groupe, nom) {
  return groupe + '||' + nom;
}

// Donne le nom à jour d'un exercice (ou le même s'il n'a pas changé)
export function renommer(groupe, nom) {
  const nouvelle = RENOMMAGES[cle(groupe, nom)];
  if (!nouvelle) return { groupe, nom };
  const [g, n] = nouvelle.split('||');
  return { groupe: g, nom: n };
}

// Une série avec le nom d'exercice à jour
export function serieAJour(serie) {
  const { groupe, nom } = renommer(serie.groupe, serie.exercice);
  return (groupe === serie.groupe && nom === serie.exercice) ? serie : { ...serie, groupe, exercice: nom };
}

const PAR_CLE = new Map(EXERCICES.map((e) => [cle(e.groupe, e.nom), e]));

// Exercices perso : noms à jour, sans doublon avec la liste de l'app ni entre eux
export function persoAJour(perso) {
  const vus = new Set();
  return (perso || []).map((e) => ({ ...e, ...renommer(e.groupe, e.nom) })).filter((e) => {
    const k = cle(e.groupe, e.nom);
    if (PAR_CLE.has(k) || vus.has(k)) return false;
    vus.add(k);
    return true;
  });
}

// Exercices masqués : noms à jour, sans doublon
export function masquesAJour(masques) {
  return [...new Set((masques || []).map((k) => {
    const [groupe, nom] = k.split('||');
    const r = renommer(groupe, nom);
    return cle(r.groupe, r.nom);
  }))];
}

/* ---------- La liste complète, groupe par groupe ----------
   Renvoie [{ groupe, exercices: [{ groupe, nom, mode, detail, perso, partage }] }]
   - groupe d'un exercice : son groupe principal (celui de ses séries)
   - partage : true quand il est affiché ici mais rangé dans un autre groupe */
export function listeParGroupe({ exercicesPerso = [], exercicesMasques = [] } = {}) {
  const masques = new Set(exercicesMasques);
  const groupes = [...GROUPES];
  exercicesPerso.forEach((e) => { if (!groupes.includes(e.groupe)) groupes.push(e.groupe); });

  const visible = (e) => !masques.has(cle(e.groupe, e.nom));
  return groupes.map((groupe) => {
    // D'abord les exercices du groupe, puis ceux partagés avec un autre groupe, puis les perso
    const propres = EXERCICES.filter((e) => e.groupe === groupe && visible(e)).map((e) => ({ ...e, perso: false, partage: false }));
    const partages = EXERCICES.filter((e) => (e.aussi || []).includes(groupe) && visible(e)).map((e) => ({ ...e, perso: false, partage: true }));
    const perso = exercicesPerso.filter((e) => e.groupe === groupe && visible(e)).map((e) => ({ ...e, perso: true, partage: false }));
    return { groupe, exercices: [...propres, ...partages, ...perso] };
  }).filter((g) => g.exercices.length);
}

// Retrouve un exercice (de l'app ou perso) d'après son groupe principal et son nom
export function trouverExercice(groupe, nom, exercicesPerso = []) {
  return PAR_CLE.get(cle(groupe, nom)) || exercicesPerso.find((e) => e.groupe === groupe && e.nom === nom) || null;
}

/* ---------- Mise à jour des données déjà sur le téléphone ----------
   Une seule fois par version de la liste : renomme les séries, les exercices
   perso et masqués. Renvoie le nombre de séries renommées. */
export async function mettreAJourCatalogue() {
  const version = await lireReglage('versionCatalogue');
  if (version >= VERSION_CATALOGUE) return 0;

  const [series, perso, masques, types] = await Promise.all([
    lireTout('series'), lireReglage('exercicesPerso'), lireReglage('exercicesMasques'), lireTout('seancesTypes'),
  ]);
  const renommees = series.map(serieAJour).filter((s, i) => s !== series[i]);
  // Les séances types suivent aussi les nouveaux noms
  const typesAJour = types.map((t) => ({ ...t, exercices: t.exercices.map((e) => ({ ...e, ...renommer(e.groupe, e.nom) })) }));

  await ecrireEnUneFois({
    series: renommees,
    seancesTypes: typesAJour,
    reglages: [
      { cle: 'exercicesPerso', valeur: persoAJour(perso) },
      { cle: 'exercicesMasques', valeur: masquesAJour(masques) },
      { cle: 'versionCatalogue', valeur: VERSION_CATALOGUE },
    ],
  });
  return renommees.length;
}
