/* =========================================================
   VMAX : programmes tout faits
   ---------------------------------------------------------
   Chaque programme ajoute plusieurs séances types d'un coup
   (écran Séance, sous « Tes séances types »).
   Les noms sont écrits en français : ils sont traduits à l'affichage
   (une ligne par texte dans js/traductions.js).
   Les exercices doivent exister dans js/exercices.js (même groupe, même nom).
   ========================================================= */

const E = (groupe, nom) => ({ groupe, nom });

export const PROGRAMMES = [
  {
    id: 'fullbody3',
    nom: 'Full body débutant',
    detail: '3 séances par semaine · 3 séries de 8 à 12 répétitions',
    seances: [
      { nom: 'Full body A', exercices: [E('Jambes', 'Squat barre'), E('Pecs', 'Développé couché barre'), E('Dos', 'Rowing barre'), E('Épaules', 'Élévations latérales'), E('Abdos', 'Relevé de jambes')] },
      { nom: 'Full body B', exercices: [E('Jambes', 'RDL'), E('Épaules', 'Développé militaire haltères'), E('Dos', 'Tirage vertical'), E('Jambes', 'Fentes haltères'), E('Biceps', 'Barre EZ')] },
      { nom: 'Full body C', exercices: [E('Jambes', 'Presse à cuisses'), E('Pecs', 'Développé incliné haltères'), E('Dos', 'Rowing haltères'), E('Jambes', 'Hip thrust'), E('Triceps', 'Extension Triceps corde')] },
    ],
  },
  {
    id: 'hautbas4',
    nom: 'Haut / Bas',
    detail: '4 séances par semaine · 3 à 4 séries de 6 à 12 répétitions',
    seances: [
      { nom: 'Haut A', exercices: [E('Pecs', 'Développé couché barre'), E('Dos', 'Rowing barre'), E('Épaules', 'Développé militaire haltères'), E('Dos', 'Tirage vertical'), E('Biceps', 'Barre EZ'), E('Triceps', 'Extension Triceps corde')] },
      { nom: 'Bas A', exercices: [E('Jambes', 'Squat barre'), E('Jambes', 'RDL'), E('Jambes', 'Leg extension'), E('Jambes', 'Leg curl'), E('Jambes', 'Mollets machine'), E('Abdos', 'Relevé de jambes')] },
      { nom: 'Haut B', exercices: [E('Pecs', 'Développé incliné haltères'), E('Dos', 'Tractions'), E('Épaules', 'Élévations latérales'), E('Dos', 'Tirage horizontal poulie'), E('Biceps', 'Marteau haltères'), E('Triceps', 'Barre au front')] },
      { nom: 'Bas B', exercices: [E('Jambes', 'Presse à cuisses'), E('Jambes', 'Hip thrust'), E('Jambes', 'Fentes haltères'), E('Jambes', 'Leg curl'), E('Jambes', 'Mollets machine'), E('Abdos', 'Machine crunch torse')] },
    ],
  },
  {
    id: 'ppl6',
    nom: 'Push / Pull / Legs',
    detail: '6 séances par semaine (chaque séance 2 fois) · 3 séries de 8 à 12 répétitions',
    seances: [
      { nom: 'Push', exercices: [E('Pecs', 'Développé couché barre'), E('Épaules', 'Développé militaire haltères'), E('Pecs', 'Développé incliné haltères'), E('Épaules', 'Élévations latérales'), E('Triceps', 'Extension Triceps corde'), E('Pecs', 'Dips')] },
      { nom: 'Pull', exercices: [E('Dos', 'Tractions'), E('Dos', 'Rowing barre'), E('Dos', 'Tirage horizontal poulie'), E('Épaules', 'Poulies arrière épaules'), E('Biceps', 'Barre EZ'), E('Biceps', 'Marteau haltères')] },
      { nom: 'Legs', exercices: [E('Jambes', 'Squat barre'), E('Jambes', 'RDL'), E('Jambes', 'Presse à cuisses'), E('Jambes', 'Leg curl'), E('Jambes', 'Mollets machine'), E('Abdos', 'Relevé de jambes')] },
    ],
  },
  {
    id: 'force12',
    nom: '12 semaines de progression',
    detail: '3 séances par semaine · ajoute du poids quand VMAX te dit « Essaie » · semaine plus légère toutes les 4 semaines',
    seances: [
      { nom: '12 semaines · Jour 1', exercices: [E('Jambes', 'Squat barre'), E('Pecs', 'Développé couché barre'), E('Dos', 'Rowing barre'), E('Triceps', 'Extension Triceps corde')] },
      { nom: '12 semaines · Jour 2', exercices: [E('Jambes', 'RDL'), E('Épaules', 'Développé militaire haltères'), E('Dos', 'Tractions'), E('Biceps', 'Barre EZ')] },
      { nom: '12 semaines · Jour 3', exercices: [E('Jambes', 'Presse à cuisses'), E('Pecs', 'Développé incliné haltères'), E('Dos', 'Tirage horizontal poulie'), E('Épaules', 'Élévations latérales'), E('Jambes', 'Hip thrust')] },
    ],
  },
];
