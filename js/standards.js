/* =========================================================
   VMAX : standards de force publics (référence des rangs)
   ---------------------------------------------------------
   Source : Strength Level (strengthlevel.com/strength-standards),
   tableaux « By Bodyweight », colonne Elite (plus fort que 95 % des
   pratiquants), relevés le 27 novembre 2026.
   - Hommes : poids du corps de 50 à 140 kg, tous les 5 kg (19 valeurs)
   - Femmes : poids du corps de 40 à 120 kg, tous les 5 kg (17 valeurs)
   Entre deux poids, la valeur est calculée en ligne droite ;
   en dehors, on garde la valeur du bord.
   Unités : 1RM en kg (pour les haltères : le poids d'UN haltère),
   ou nombre de reps pour les exercices au poids du corps (reps: true).
   ========================================================= */

export const STANDARDS = {
  'bench-press':               { nom: 'Bench Press', h: [101,110,119,128,136,144,151,158,165,172,179,185,191,197,203,209,214,220,225], f: [68,74,79,84,88,92,96,100,104,107,111,114,117,120,123,126,128] },
  'dumbbell-bench-press':      { nom: 'Dumbbell Bench Press', h: [47,51,55,58,62,65,68,71,74,76,79,82,84,86,89,91,93,95,97], f: [30,32,34,36,38,39,41,42,44,45,46,47,48,50,51,52,53] },
  'incline-dumbbell-bench-press': { nom: 'Incline Dumbbell Bench Press', h: [42,46,49,53,56,59,62,65,68,71,73,76,78,81,83,85,87,89,91], f: [27,29,31,33,35,36,38,39,41,42,43,44,46,47,48,49,50] },
  'smith-machine-bench-press': { nom: 'Smith Machine Bench Press', h: [102,111,119,127,134,141,148,154,161,167,173,178,184,189,194,200,204,209,214], f: [65,70,75,79,83,87,91,94,98,101,104,107,109,112,115,117,119] },
  'chest-press':               { nom: 'Chest Press', h: [119,126,134,141,147,154,160,165,171,176,181,186,191,195,200,204,208,212,216], f: [66,69,71,73,75,77,79,81,82,84,85,87,88,89,90,92,93] },
  'machine-chest-fly':         { nom: 'Machine Chest Fly', h: [108,117,124,132,139,145,152,158,164,170,175,180,185,190,195,200,204,209,213], f: [58,62,66,70,74,77,80,83,85,88,91,93,95,98,100,102,104] },
  'cable-fly':                 { nom: 'Cable Fly', h: [60,65,69,73,77,81,84,88,91,95,98,101,104,106,109,112,114,117,119], f: [35,37,39,41,43,44,46,47,48,50,51,52,53,54,55,56,57] },
  'seated-dip-machine':        { nom: 'Seated Dip Machine', h: [142,151,159,167,174,181,188,194,201,206,212,218,223,228,233,238,242,247,251], f: [93,96,99,101,104,106,108,110,111,113,115,116,118,119,120,122,123] },
  'dips':                      { nom: 'Dips', reps: true, h: [47,47,46,45,44,43,42,41,40,39,38,37,36,35,34,33,32,32,31], f: [33,32,31,30,29,28,27,26,25,24,23,22,21,20,20,19,18] },
  'push-ups':                  { nom: 'Push Ups', reps: true, h: [102,99,95,92,89,87,84,81,79,77,74,72,70,68,67,65,63,62,60], f: [55,53,51,49,47,45,43,42,40,39,37,36,34,33,32,31,30] },
  'lat-pulldown':              { nom: 'Lat Pulldown', h: [101,107,113,118,123,128,133,137,142,146,150,154,157,161,164,167,171,174,177], f: [66,69,72,74,76,79,81,83,85,86,88,90,91,93,94,95,97] },
  'seated-cable-row':          { nom: 'Seated Cable Row', h: [101,108,115,122,128,134,140,145,150,155,160,165,170,174,178,182,186,190,194], f: [66,69,73,76,79,82,85,87,89,92,94,96,98,100,102,103,105] },
  'machine-row':               { nom: 'Machine Row', h: [131,141,151,159,168,176,184,191,198,205,211,218,224,230,236,241,247,252,257], f: [83,87,90,93,96,98,101,103,105,107,109,111,113,114,116,117,119] },
  'pull-ups':                  { nom: 'Pull Ups', reps: true, h: [34,34,33,32,31,30,29,28,27,26,25,24,23,23,22,21,20,20,19], f: [23,22,22,21,20,19,18,17,16,15,14,13,13,12,11,10,10] },
  'dumbbell-row':              { nom: 'Dumbbell Row', h: [52,57,61,65,69,73,76,80,83,86,89,92,95,98,100,103,106,108,111], f: [33,34,36,37,38,40,41,42,43,44,45,45,46,47,48,48,49] },
  'bent-over-row':             { nom: 'Bent Over Row', h: [94,103,111,119,127,134,141,147,154,160,166,172,178,183,188,194,199,203,208], f: [65,69,72,75,78,80,83,85,87,89,91,93,95,97,99,100,102] },
  'dumbbell-pullover':         { nom: 'Dumbbell Pullover', h: [46,49,53,56,59,62,65,67,70,72,75,77,79,81,83,85,87,89,91], f: [30,31,32,34,35,36,37,37,38,39,40,40,41,42,42,43,44] },
  'dumbbell-shrug':            { nom: 'Dumbbell Shrug', h: [60,64,69,73,77,81,84,88,91,94,97,100,103,106,109,112,114,117,119], f: [43,45,47,50,52,53,55,57,58,60,61,63,64,65,67,68,69] },
  'dumbbell-shoulder-press':   { nom: 'Dumbbell Shoulder Press', h: [36,40,43,46,48,51,54,56,59,61,63,65,67,69,71,73,75,77,79], f: [22,23,25,26,27,28,29,30,31,32,32,33,34,35,35,36,37] },
  'machine-shoulder-press':    { nom: 'Machine Shoulder Press', h: [100,108,116,124,131,138,145,152,158,164,170,175,181,186,191,196,201,206,211], f: [56,59,62,64,66,69,71,73,74,76,78,79,81,82,84,85,86] },
  'dumbbell-lateral-raise':    { nom: 'Dumbbell Lateral Raise', h: [26,28,29,31,32,33,34,35,37,38,39,40,40,41,42,43,44,45,46], f: [15,16,16,17,17,18,18,19,19,19,20,20,20,20,21,21,21] },
  'cable-lateral-raise':       { nom: 'Cable Lateral Raise', h: [31,32,34,35,37,38,39,40,41,43,44,45,46,47,47,48,49,50,51], f: [21,22,23,24,25,25,26,27,27,28,28,29,29,30,30,31,31] },
  'face-pull':                 { nom: 'Face Pull', h: [72,76,80,84,88,91,95,98,101,104,107,110,112,115,117,120,122,125,127], f: [54,57,60,62,65,67,69,71,73,75,77,78,80,81,83,84,86] },
  'dumbbell-reverse-fly':      { nom: 'Dumbbell Reverse Fly', h: [31,33,35,37,39,41,42,44,45,47,48,49,51,52,53,54,56,57,58], f: [19,19,20,21,21,22,22,23,23,23,24,24,25,25,25,26,26] },
  'tricep-rope-pushdown':      { nom: 'Tricep Rope Pushdown', h: [65,69,74,78,82,85,89,92,96,99,102,105,108,110,113,116,118,121,123], f: [40,42,45,47,49,50,52,54,55,57,58,59,61,62,63,64,65] },
  'tricep-pushdown':           { nom: 'Tricep Pushdown', h: [78,83,89,93,98,102,107,111,115,118,122,125,129,132,135,138,141,144,147], f: [47,50,53,56,59,61,63,65,67,69,71,73,75,76,78,80,81] },
  'lying-tricep-extension':    { nom: 'Lying Tricep Extension', h: [50,55,60,64,68,72,76,80,83,87,90,93,96,100,103,105,108,111,114], f: [33,35,37,38,40,41,43,44,45,46,48,49,50,51,52,52,53] },
  'diamond-push-ups':          { nom: 'Diamond Push Ups', reps: true, h: [59,58,57,56,55,53,52,51,50,48,47,46,45,44,43,42,41,40,39], f: [33,33,33,33,33,32,32,31,30,30,29,28,27,27,26,25,25] },
  'preacher-curl':             { nom: 'Preacher Curl', h: [58,62,66,69,72,76,78,81,84,87,89,91,94,96,98,100,102,104,106], f: [36,39,41,44,46,48,50,52,54,55,57,59,60,62,63,64,66] },
  'hammer-curl':               { nom: 'Hammer Curl', h: [30,32,34,37,39,41,42,44,46,48,49,51,52,54,55,57,58,59,61], f: [18,19,20,21,22,23,24,25,25,26,26,27,28,28,29,29,30] },
  'cable-hammer-curl':         { nom: 'Cable Hammer Curl', h: [67,71,74,77,80,83,85,88,90,92,95,97,99,101,102,104,106,108,109], f: [42,44,46,48,49,51,52,54,55,56,57,59,60,61,62,63,64] },
  'ez-bar-curl':               { nom: 'EZ Bar Curl', h: [55,59,62,66,69,72,75,78,80,83,85,88,90,92,95,97,99,101,103], f: [35,38,40,43,45,47,49,51,53,54,56,57,59,60,62,63,64] },
  'cable-bicep-curl':          { nom: 'Cable Bicep Curl', h: [74,79,83,87,91,94,98,101,104,107,110,113,116,118,121,123,126,128,130], f: [43,46,48,50,51,53,55,56,57,59,60,61,62,64,65,66,67] },
  'reverse-barbell-curl':      { nom: 'Reverse Barbell Curl', h: [53,57,61,65,69,73,76,80,83,86,89,92,95,98,100,103,105,108,110], f: [37,39,40,41,42,43,44,45,46,47,48,48,49,50,50,51,52] },
  'hanging-leg-raise':         { nom: 'Hanging Leg Raise', reps: true, h: [43,43,42,41,40,39,39,38,37,36,35,34,33,32,31,31,30,29,28], f: [35,35,35,34,33,33,32,31,30,29,28,27,26,26,25,24,23] },
  'cable-crunch':              { nom: 'Cable Crunch', h: [104,109,113,118,122,126,130,133,136,140,143,146,149,151,154,157,159,162,164], f: [82,86,89,93,95,98,101,103,105,107,109,111,113,115,116,118,120] },
  'squat':                     { nom: 'Squat', h: [137,150,162,174,185,196,206,216,226,235,244,253,261,270,278,285,293,300,307], f: [102,110,116,123,129,134,140,145,149,154,158,162,166,170,174,177,181] },
  'sled-leg-press':            { nom: 'Sled Leg Press', h: [275,298,319,339,359,377,395,412,429,444,460,475,489,503,516,529,542,554,567], f: [223,238,252,265,277,288,299,309,319,328,337,345,353,361,369,376,383] },
  'leg-extension':             { nom: 'Leg Extension', h: [142,149,156,163,169,175,180,186,191,196,201,205,209,214,218,222,225,229,233], f: [101,105,109,112,115,118,121,124,126,128,131,133,135,137,138,140,142] },
  'seated-leg-curl':           { nom: 'Seated Leg Curl', h: [111,117,123,128,134,139,144,148,152,157,161,164,168,172,175,179,182,185,188], f: [77,80,83,86,88,90,93,95,97,98,100,102,103,105,106,108,109] },
  'romanian-deadlift':         { nom: 'Romanian Deadlift', h: [140,152,163,174,184,194,203,213,221,230,238,246,254,261,268,275,282,289,295], f: [101,105,109,113,116,119,122,125,128,130,132,135,137,139,141,143,145] },
  'dumbbell-lunge':            { nom: 'Dumbbell Lunge', h: [46,49,52,55,57,59,62,64,66,68,70,71,73,75,77,78,80,81,83], f: [35,36,37,38,39,40,40,41,42,42,43,44,44,45,45,46,46] },
  'machine-calf-raise':        { nom: 'Machine Calf Raise', h: [210,223,236,249,260,271,282,292,302,311,320,329,337,345,353,360,368,375,382], f: [159,168,176,183,190,197,203,209,215,220,225,230,234,239,243,247,251] },
  'hip-thrust':                { nom: 'Hip Thrust', h: [193,210,227,242,257,272,285,298,311,324,335,347,358,369,379,390,400,409,419], f: [174,181,187,194,199,204,209,214,218,222,226,230,234,237,240,244,247] },
};

/* Pour chaque exercice de VMAX : le standard utilisé.
   proche : pas de standard exact, on prend le plus proche (indiqué dans l'app)
   fixe   : aucun standard public adapté, on garde la référence de l'ancienne app */
export const REFERENCES = {
  'Pecs||Développé couché barre': { standard: 'bench-press' },
  'Pecs||Développé couché haltères': { standard: 'dumbbell-bench-press' },
  'Pecs||Développé incliné smith': { parCote: true, standard: 'smith-machine-bench-press', proche: 'développé couché à la Smith (à plat)' },
  'Pecs||Développé incliné haltères': { standard: 'incline-dumbbell-bench-press' },
  'Pecs||Machine pecs convergente': { standard: 'chest-press', proche: 'chest press (machine)' },
  'Pecs||Écarté poulie basse': { standard: 'cable-fly' },
  'Pecs||Écarté poulie haute': { standard: 'cable-fly' },
  'Pecs||Machine à dips': { standard: 'seated-dip-machine' },
  'Pecs||Pec fly': { standard: 'machine-chest-fly' },
  'Pecs||Dips': { standard: 'dips' },
  'Pecs||Pompes': { standard: 'push-ups' },
  'Dos||Tirage vertical': { standard: 'lat-pulldown' },
  'Dos||Tirage vertical convergent': { standard: 'lat-pulldown', proche: 'tirage vertical classique' },
  'Dos||Tirage horizontal poulie': { standard: 'seated-cable-row' },
  'Dos||Tirage Neil': { standard: 'machine-row', proche: 'rowing à la machine' },
  'Dos||Tractions': { standard: 'pull-ups' },
  'Dos||Rowing haltères': { standard: 'dumbbell-row' },
  'Dos||Rowing barre': { parCote: true, standard: 'bent-over-row' },
  'Dos||Lombaires': { fixe: 110 },
  'Dos||Pull over': { fixe: 100 },
  'Dos||Trapèzes': { standard: 'dumbbell-shrug' },
  'Épaules||Développé militaire haltères': { standard: 'dumbbell-shoulder-press' },
  'Épaules||Développé militaire machine': { standard: 'machine-shoulder-press' },
  'Épaules||Élévations latérales': { standard: 'dumbbell-lateral-raise' },
  'Épaules||Élévations latérales poulie': { standard: 'cable-lateral-raise' },
  'Épaules||Poulies arrière épaules': { standard: 'face-pull', proche: 'face pull' },
  'Épaules||Poulies arrière épaules fly': { fixe: 32 },
  'Épaules||Oiseaux': { standard: 'dumbbell-reverse-fly' },
  'Triceps||Extension Triceps corde': { standard: 'tricep-rope-pushdown' },
  'Triceps||Extension Triceps V': { standard: 'tricep-pushdown' },
  'Triceps||Extension Triceps barre': { standard: 'tricep-pushdown' },
  'Triceps||Extension Triceps unilatéral': { fixe: 40 },
  'Triceps||Barre au front': { standard: 'lying-tricep-extension' },
  'Triceps||Pompes serrées': { standard: 'diamond-push-ups', proche: 'pompes diamant' },
  'Biceps||Curl pupitre': { standard: 'preacher-curl' },
  'Biceps||Marteau haltères': { standard: 'hammer-curl' },
  'Biceps||Marteau poulie': { standard: 'cable-hammer-curl' },
  'Biceps||Barre EZ': { standard: 'ez-bar-curl' },
  'Biceps||Curl barre poulie': { standard: 'cable-bicep-curl' },
  'Avant bras||Curl inversé': { standard: 'reverse-barbell-curl' },
  'Avant bras||Poulie basse barre': { fixe: 45 },
  'Jambes||Squat barre': { standard: 'squat' },
  'Jambes||Presse à cuisses': { standard: 'sled-leg-press' },
  'Jambes||Leg extension': { standard: 'leg-extension' },
  'Jambes||Leg curl': { standard: 'seated-leg-curl' },
  'Jambes||RDL': { standard: 'romanian-deadlift' },
  'Jambes||Fentes haltères': { standard: 'dumbbell-lunge' },
  'Jambes||Mollets machine': { standard: 'machine-calf-raise' },
  'Jambes||Hip thrust': { standard: 'hip-thrust' },
  'Abdos||Machine crunch torse': { standard: 'cable-crunch', proche: 'crunch à la poulie' },
  'Abdos||Machine crunch bras': { standard: 'cable-crunch', proche: 'crunch à la poulie' },
  'Abdos||Relevé de jambes': { standard: 'hanging-leg-raise' },
  'Abdos||Russian twist': { fixe: 25 },
};

// Le niveau élite (kg ou reps) pour un poids du corps et un sexe ('h' ou 'f')
export function niveauElite(standard, poidsCorps, sexe) {
  const s = STANDARDS[standard];
  if (!s) return null;
  const valeurs = sexe === 'f' ? s.f : s.h;
  const depart = sexe === 'f' ? 40 : 50;
  const position = (poidsCorps - depart) / 5;
  if (position <= 0) return valeurs[0];
  if (position >= valeurs.length - 1) return valeurs[valeurs.length - 1];
  const i = Math.floor(position);
  return valeurs[i] + (valeurs[i + 1] - valeurs[i]) * (position - i);
}

export function lienSource(standard) {
  return `https://strengthlevel.com/strength-standards/${standard}/kg`;
}
