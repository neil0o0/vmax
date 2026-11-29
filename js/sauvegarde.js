/* =========================================================
   VMAX : sauvegarde (import, export et rappel)
   ---------------------------------------------------------
   1. Lire un fichier de sauvegarde (ancienne app ou nouvelle)
   2. Importer : ajoute ce qui manque, n'efface jamais rien
   3. Exporter : crée un fichier .json à garder ou à envoyer
   4. Rappel : propose d'exporter toutes les 2 semaines
   5. Ce qu'on voit à l'écran (fenêtre d'import, carte de rappel)
   ========================================================= */

import { t } from './langue.js';
import {
  lireTout, ecrireEnUneFois, ecrireReglage, lireReglage, lireTousLesReglages,
  protegerDonnees, numeroModification, PROFIL_PAR_DEFAUT, REGLAGES_PAR_DEFAUT,
} from './donnees.js';
import { afficherMessage, echapper, cleDuJour, dateLisible, joursEntre, pluriel } from './outils.js';
import { VERSION } from './version.js';
import { serieAJour, persoAJour, masquesAJour } from './exercices.js';

const FORMAT = 4;                 // format des fichiers de cette app (l'ancienne app était au format 3)
const JOURS_ENTRE_RAPPELS = 14;   // rappel de sauvegarde toutes les 2 semaines
const JOURS_PLUS_TARD = 3;        // « Plus tard » repousse le rappel de 3 jours
const COULEURS_PROFILS = ['#FF3B30', '#0A66FF', '#1E9E57', '#FF9F0A', '#AF52DE', '#FF2D55', '#5AC8FA'];

/* =========================================================
   1. LIRE UN FICHIER DE SAUVEGARDE
   ---------------------------------------------------------
   Formats acceptés (reconnus d'après leur contenu, pas d'après leur numéro de version) :
   A. cette app        { app:'vmax', series, complements, reglages, … }
   B. l'ancienne app   { app:'vmax', logs, deletedIds, supplements, settings }
                       (la liste « logs » peut aussi être rangée un niveau plus bas)
   C. une liste de séries seule : [ { muscle, exercise, weight, reps, date }, … ]
   D. une copie de la mémoire de l'ancienne app : { forge_gym_logs_v1: …, vmax_settings_v1: …, … }
   Dans les séries, les noms anglais (muscle, exercise, weight…) et français
   (groupe, exercice, poids…) sont acceptés partout.
   Renvoie une « analyse » : les données converties au format de cette app.
   ========================================================= */
export function analyserSauvegarde(texte) {
  let contenu;
  try { contenu = JSON.parse(texte); } catch (e) { throw new Error('illisible'); }
  const analyse = lireContenu(contenu);
  analyse.series = dedoublonner(analyse.series); // une même série présente deux fois dans le fichier ne compte qu'une fois
  // Pour comprendre un fichier où aucune série n'est trouvée
  analyse.cles = Array.isArray(contenu) ? [] : Object.keys(contenu);
  return analyse;
}

function estObjet(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function lireContenu(contenu) {
  if (Array.isArray(contenu)) return lireAncienFormat({ logs: contenu }, 'Liste de séries');
  if (!estObjet(contenu)) throw new Error('inconnu');

  // A. Cette app : la liste s'appelle « series »
  if (Array.isArray(contenu.series)) return lireNouveauFormat(contenu);

  // B. L'ancienne app : la liste s'appelle « logs », au premier niveau ou juste en dessous
  if (Array.isArray(contenu.logs)) return lireAncienFormat(contenu, "Sauvegarde de l'ancienne app");
  const dessous = Object.values(contenu).find((v) => estObjet(v) && Array.isArray(v.logs));
  if (dessous) return lireAncienFormat({ exportedAt: contenu.exportedAt, ...dessous }, "Sauvegarde de l'ancienne app");

  // D. Copie de la mémoire de l'ancienne app
  if ('forge_gym_logs_v1' in contenu) {
    // Les valeurs peuvent être du texte JSON (copie brute) ou déjà des objets
    const valeur = (cle) => {
      const v = contenu[cle];
      if (typeof v !== 'string') return v;
      try { return JSON.parse(v); } catch (e) { return undefined; }
    };
    return lireAncienFormat({
      logs: valeur('forge_gym_logs_v1'),
      deletedIds: valeur('forge_gym_deleted_v1'),
      supplements: valeur('forge_gym_supplements_v1'),
      settings: valeur('vmax_settings_v1'),
      rankDifficulty: valeur('forge_gym_rankdiff_v1'),
    }, "Mémoire de l'ancienne app");
  }

  // Fichier marqué VMAX mais sans liste de séries reconnue : on l'ouvre quand même,
  // l'aperçu dira ce qu'il contient
  if (contenu.app === 'vmax') return lireNouveauFormat(contenu);
  throw new Error('inconnu');
}

// Une série brute, avec des noms anglais (ancienne app) ou français (cette app)
function serieDepuis(brute) {
  if (!estObjet(brute)) return null;
  const choisir = (...noms) => noms.map((n) => brute[n]).find((v) => v !== undefined && v !== null);
  return serieValide({
    id: choisir('id'),
    profil: choisir('profil', 'profileId'),
    groupe: choisir('groupe', 'muscle'),
    exercice: choisir('exercice', 'exercise'),
    poids: choisir('poids', 'weight'),
    reps: choisir('reps'),
    date: choisir('date'),
  });
}

// Un nombre, ou NaN si la valeur est vide ou n'est pas un nombre
function nombre(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '') return Number(v.replace(',', '.'));
  return NaN;
}

// Vérifie une série et la met au format de cette app. Renvoie null si elle est abîmée.
function serieValide({ id, profil, groupe, exercice, poids, reps, date }) {
  if (typeof groupe !== 'string' || !groupe.trim() || typeof exercice !== 'string' || !exercice.trim()) return null;
  poids = nombre(poids);
  reps = nombre(reps);
  if (!Number.isFinite(poids) || !Number.isFinite(reps) || poids < 0 || reps < 0) return null;
  const quand = new Date(date);
  if (!date || isNaN(quand)) return null;
  profil = profil ? String(profil) : PROFIL_PAR_DEFAUT;
  const iso = quand.toISOString();
  groupe = groupe.trim();
  exercice = exercice.trim();
  // Sans identifiant, on en fabrique un à partir du contenu : importer deux fois le même fichier ne crée pas de doublon
  id = (id !== undefined && id !== null && id !== '') ? String(id) : [profil, groupe, exercice, poids, reps, iso].join('|');
  return { id, profil, groupe, exercice, poids, reps, date: iso };
}

// Une case cochée par complément : { 'Créatine': true }
function cochesValides(coches) {
  const vraies = {};
  if (coches && typeof coches === 'object') {
    Object.keys(coches).forEach((nom) => { if (coches[nom] === true) vraies[nom] = true; });
  }
  return vraies;
}

function listeDeTextes(liste) {
  return Array.isArray(liste) ? liste.filter((x) => typeof x === 'string' && x.trim()) : undefined;
}

/* ---------- B, C, D : l'ancienne app ---------- */
function lireAncienFormat(ancien, source) {
  const supprimees = new Set((Array.isArray(ancien.deletedIds) ? ancien.deletedIds : []).map(String));
  let abimees = 0;

  const lignes = Array.isArray(ancien.logs) ? ancien.logs : [];
  const series = [];
  lignes.forEach((l) => {
    const s = serieDepuis(l);
    if (!s) { abimees++; return; }
    if (!supprimees.has(s.id)) series.push(s);
  });

  // Compléments : la clé est 'AAAA-MM-JJ' pour le profil principal, 'profil|AAAA-MM-JJ' pour les autres
  const complements = [];
  const anciensComplements = ancien.supplements && typeof ancien.supplements === 'object' ? ancien.supplements : {};
  Object.keys(anciensComplements).forEach((cle) => {
    const morceaux = cle.split('|');
    const jour = morceaux.pop();
    const profil = morceaux.join('|') || PROFIL_PAR_DEFAUT;
    const coches = cochesValides(anciensComplements[cle]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(jour) && Object.keys(coches).length) {
      complements.push({ cle: profil + '|' + jour, profil, jour, coches });
    }
  });

  // Réglages (l'ancien thème n'est pas repris : les thèmes ont changé)
  const reglages = {};
  const s = ancien.settings && typeof ancien.settings === 'object' ? ancien.settings : null;
  if (s) {
    if (Array.isArray(s.profiles)) {
      reglages.profils = s.profiles
        .filter((p) => p && p.id && p.name)
        .map((p, i) => ({ id: String(p.id), nom: String(p.name), couleur: p.color || COULEURS_PROFILS[i % COULEURS_PROFILS.length] }));
    }
    if (s.activeProfile) reglages.profilActif = String(s.activeProfile);
    if (s.timer && typeof s.timer === 'object') {
      reglages.minuteur = { reposAuto: s.timer.autoStart !== false, duree: Number(s.timer.defaultSec) || 120 };
    }
    if (Array.isArray(s.customExercises)) {
      reglages.exercicesPerso = s.customExercises
        .filter((c) => c && c.muscle && c.name)
        .map((c) => ({ groupe: String(c.muscle), nom: String(c.name), mode: c.mode === 'bodyweight' ? 'corps' : 'charge' }));
    }
    if (listeDeTextes(s.hiddenExercises)) reglages.exercicesMasques = listeDeTextes(s.hiddenExercises);
    if (listeDeTextes(s.supplementsList)) reglages.listeComplements = listeDeTextes(s.supplementsList);
  }
  if (['souple', 'standard', 'strict'].includes(ancien.rankDifficulty)) reglages.difficulteRang = ancien.rankDifficulty;

  return {
    source, exporteLe: ancien.exportedAt || null, series, complements, reglages, seancesTypes: [], objectifs: [], abimees,
    exemple: estObjet(lignes[0]) ? Object.keys(lignes[0]) : [],
  };
}

/* ---------- A : cette app ---------- */
function lireNouveauFormat(c) {
  let abimees = 0;
  const lignes = Array.isArray(c.series) ? c.series : [];
  const series = [];
  lignes.forEach((brute) => {
    const s = serieDepuis(brute);
    // On garde aussi les champs en plus (par exemple ceux du cardio)
    if (s) series.push({ ...brute, ...s });
    else abimees++;
  });

  const complements = [];
  (Array.isArray(c.complements) ? c.complements : []).forEach((x) => {
    const coches = x && cochesValides(x.coches);
    if (x && /^\d{4}-\d{2}-\d{2}$/.test(x.jour) && Object.keys(coches).length) {
      const profil = x.profil ? String(x.profil) : PROFIL_PAR_DEFAUT;
      const fiche = { cle: profil + '|' + x.jour, profil, jour: x.jour, coches };
      if (listeDeTextes(x.prevus)) fiche.prevus = listeDeTextes(x.prevus); // la liste prévue ce jour-là
      complements.push(fiche);
    }
  });

  // Seuls les réglages connus sont repris (sauf la version de la liste d'exercices, propre à chaque téléphone)
  const reglages = {};
  const bruts = c.reglages && typeof c.reglages === 'object' ? c.reglages : {};
  Object.keys(REGLAGES_PAR_DEFAUT).forEach((nom) => {
    if (bruts[nom] !== undefined && nom !== 'versionCatalogue') reglages[nom] = bruts[nom];
  });

  const avecId = (liste) => (Array.isArray(liste) ? liste.filter((x) => x && typeof x === 'object' && x.id) : []);
  return {
    source: 'Sauvegarde VMAX', exporteLe: c.exporteLe || c.exportedAt || null, series, complements, reglages,
    seancesTypes: avecId(c.seancesTypes), objectifs: avecId(c.objectifs), abimees,
    exemple: estObjet(lignes[0]) ? Object.keys(lignes[0]) : [],
  };
}

/* =========================================================
   2. IMPORTER
   ---------------------------------------------------------
   Règle simple : rien n'est jamais effacé.
   - Les séries déjà présentes (même identifiant) ne sont pas recopiées.
   - Les compléments cochés s'ajoutent à ceux du téléphone.
   - Si l'app est vide, elle reprend tous les réglages du fichier.
     Sinon, elle ajoute seulement les profils, exercices et compléments qui manquent.
   ========================================================= */

// Compare le fichier avec le téléphone, sans rien écrire (pour l'aperçu)
export async function comparer(analyse) {
  const ids = new Set((await lireTout('series')).map((s) => s.id));
  const nouvelles = analyse.series.filter((s) => !ids.has(s.id));
  return { nouvelles: nouvelles.length, dejaLa: analyse.series.length - nouvelles.length, appVide: ids.size === 0 };
}

function dedoublonner(series) {
  const vues = new Set();
  return series.filter((s) => (vues.has(s.id) ? false : vues.add(s.id)));
}

// Ajoute à une liste les éléments qui n'y sont pas encore
function ajouterManquants(actuels, venus, cle = (x) => x) {
  const connus = new Set(actuels.map(cle));
  return actuels.concat(venus.filter((x) => !connus.has(cle(x)) && connus.add(cle(x))));
}

export async function importer(analyse) {
  const [seriesActuelles, complementsActuels, actuels, seancesActuelles, objectifsActuels] = await Promise.all([
    lireTout('series'), lireTout('complements'), lireTousLesReglages(), lireTout('seancesTypes'), lireTout('objectifs'),
  ]);
  const appVide = seriesActuelles.length === 0;

  // Séries, avec les noms d'exercices à jour (un fichier ancien garde les anciens noms)
  const ids = new Set(seriesActuelles.map((s) => s.id));
  const nouvelles = analyse.series.filter((s) => !ids.has(s.id)).map(serieAJour);

  // Compléments
  const parCle = new Map(complementsActuels.map((c) => [c.cle, c]));
  const complements = [];
  analyse.complements.forEach((c) => {
    const actuel = parCle.get(c.cle);
    if (!actuel) { complements.push(c); return; }
    const coches = { ...actuel.coches, ...c.coches };
    if (Object.keys(coches).length > Object.keys(actuel.coches).length) complements.push({ ...actuel, coches });
  });

  // Réglages, avec les noms d'exercices à jour
  const venus = { ...analyse.reglages };
  if (venus.exercicesPerso) venus.exercicesPerso = persoAJour(venus.exercicesPerso);
  if (venus.exercicesMasques) venus.exercicesMasques = masquesAJour(venus.exercicesMasques);
  const reglages = {};
  if (appVide) {
    Object.keys(venus).forEach((nom) => { if (nom !== 'sauvegarde') reglages[nom] = venus[nom]; });
  } else {
    if (venus.profils) reglages.profils = ajouterManquants(actuels.profils, venus.profils, (p) => p.id);
    if (venus.exercicesPerso) reglages.exercicesPerso = ajouterManquants(actuels.exercicesPerso, venus.exercicesPerso, (e) => e.groupe + '||' + e.nom);
    if (venus.exercicesMasques) reglages.exercicesMasques = ajouterManquants(actuels.exercicesMasques, venus.exercicesMasques);
    if (venus.listeComplements) reglages.listeComplements = ajouterManquants(actuels.listeComplements, venus.listeComplements);
  }

  // Chaque série doit avoir un profil existant : le profil principal, puis ceux utilisés par les séries
  let profils = (reglages.profils || actuels.profils).slice();
  if (!profils.some((p) => p.id === PROFIL_PAR_DEFAUT)) profils.unshift(structuredClone(REGLAGES_PAR_DEFAUT.profils[0]));
  new Set(nouvelles.map((s) => s.profil)).forEach((id) => {
    if (!profils.some((p) => p.id === id)) {
      profils.push({ id, nom: 'Profil ' + (profils.length + 1), couleur: COULEURS_PROFILS[profils.length % COULEURS_PROFILS.length] });
    }
  });
  const profilsAjoutes = profils.length - actuels.profils.length;
  if (profilsAjoutes || reglages.profils) reglages.profils = profils;
  const profilActif = reglages.profilActif || actuels.profilActif;
  if (!profils.some((p) => p.id === profilActif)) reglages.profilActif = PROFIL_PAR_DEFAUT;

  // Date de la dernière sauvegarde : le fichier importé compte comme une sauvegarde
  const sauvegarde = { ...actuels.sauvegarde };
  if (appVide && venus.sauvegarde && typeof venus.sauvegarde.rappel === 'boolean') sauvegarde.rappel = venus.sauvegarde.rappel;
  if (analyse.exporteLe && !isNaN(new Date(analyse.exporteLe)) &&
      (!sauvegarde.derniere || new Date(analyse.exporteLe) > new Date(sauvegarde.derniere))) {
    sauvegarde.derniere = new Date(analyse.exporteLe).toISOString();
  }
  reglages.sauvegarde = sauvegarde;

  // Séances types et objectifs (seulement depuis un fichier de cette app)
  const seancesTypes = ajouterManquants([], analyse.seancesTypes.filter((x) => !seancesActuelles.some((a) => a.id === x.id)), (x) => x.id);
  const objectifs = ajouterManquants([], analyse.objectifs.filter((x) => !objectifsActuels.some((a) => a.id === x.id)), (x) => x.id);

  // Écriture, en une seule fois : si quelque chose coince, rien n'est modifié
  await ecrireEnUneFois({
    series: nouvelles,
    complements,
    seancesTypes,
    objectifs,
    reglages: Object.keys(reglages).map((nom) => ({ cle: nom, valeur: reglages[nom] })),
  });
  await protegerDonnees();

  return {
    ajoutees: nouvelles.length,
    dejaLa: analyse.series.length - nouvelles.length,
    joursComplements: complements.length,
    profilsAjoutes: Math.max(0, profilsAjoutes),
    reglagesRepris: appVide && Object.keys(venus).length > 0,
  };
}

/* =========================================================
   3. EXPORTER
   ---------------------------------------------------------
   Sur téléphone : la feuille de partage s'ouvre (Enregistrer dans Fichiers,
   WhatsApp, e-mail…). Sur ordinateur : le fichier est téléchargé.
   Le fichier est préparé à l'avance, parce que l'iPhone n'ouvre la feuille de
   partage que si elle est demandée tout de suite après le toucher.
   ========================================================= */
let fichierPret = null;          // le fichier préparé
let fichierPretNumero = -1;      // l'état des données au moment de la préparation

export async function preparerFichier() {
  const numero = numeroModification();
  const [series, complements, lignesReglages, seancesTypes, objectifs] = await Promise.all([
    lireTout('series'), lireTout('complements'), lireTout('reglages'), lireTout('seancesTypes'), lireTout('objectifs'),
  ]);
  const reglages = {};
  lignesReglages.forEach((l) => { reglages[l.cle] = l.valeur; });
  const contenu = { app: 'vmax', version: FORMAT, exporteLe: new Date().toISOString(), series, complements, reglages, seancesTypes, objectifs };
  fichierPret = new File([JSON.stringify(contenu, null, 2)], 'vmax-sauvegarde-' + cleDuJour() + '.json', { type: 'application/json' });
  fichierPretNumero = numero;
  return fichierPret;
}

function telecharger(fichier) {
  const adresse = URL.createObjectURL(fichier);
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = fichier.name;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(adresse), 10000);
}

// À appeler directement depuis un toucher sur un bouton
export async function exporter() {
  // Fichier pas prêt ou plus à jour : on le prépare maintenant
  const fichier = (fichierPret && fichierPretNumero === numeroModification()) ? fichierPret : await preparerFichier();

  const tactile = window.matchMedia('(pointer: coarse)').matches;
  let envoye = false;
  if (tactile && navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: 'Sauvegarde VMAX' });
      envoye = true;
    } catch (e) {
      if (e.name === 'AbortError') return false; // fermé sans rien choisir
      // Partage refusé par le téléphone : on passe au téléchargement
    }
  }
  if (!envoye) telecharger(fichier);

  const sauvegarde = await lireReglage('sauvegarde');
  sauvegarde.derniere = new Date().toISOString();
  sauvegarde.repousseeJusqua = null;
  await ecrireReglage('sauvegarde', sauvegarde);
  afficherMessage(envoye ? 'Sauvegarde envoyée' : 'Sauvegarde téléchargée');
  document.dispatchEvent(new CustomEvent('vmax:donnees'));
  return true;
}

/* =========================================================
   4. RAPPEL DE SAUVEGARDE
   ---------------------------------------------------------
   Affiché s'il y a des séries et que la dernière sauvegarde date d'au moins
   14 jours. Sans aucune sauvegarde, on compte depuis la première série.
   ========================================================= */
export async function rappelAAfficher() {
  const sauvegarde = await lireReglage('sauvegarde');
  if (!sauvegarde.rappel) return null;
  if (sauvegarde.repousseeJusqua && new Date(sauvegarde.repousseeJusqua) > new Date()) return null;
  const series = await lireTout('series');
  if (!series.length) return null;
  const depuis = sauvegarde.derniere || series.reduce((plusVieille, s) => (s.date < plusVieille ? s.date : plusVieille), series[0].date);
  const jours = joursEntre(depuis);
  return jours >= JOURS_ENTRE_RAPPELS ? { jours, jamais: !sauvegarde.derniere } : null;
}

export async function repousserRappel() {
  const sauvegarde = await lireReglage('sauvegarde');
  sauvegarde.repousseeJusqua = new Date(Date.now() + JOURS_PLUS_TARD * 86400000).toISOString();
  await ecrireReglage('sauvegarde', sauvegarde);
}

/* =========================================================
   5. À L'ÉCRAN
   ========================================================= */

// Carte de rappel en haut de l'écran Séance
export async function afficherRappel() {
  const carte = document.getElementById('rappelSauvegarde');
  const rappel = await rappelAAfficher();
  carte.hidden = !rappel;
  if (!rappel) return;
  document.getElementById('rappelTexte').textContent = rappel.jamais
    ? `Tu n'as encore jamais exporté tes séries. Garde un fichier pour ne rien perdre si tu changes de téléphone.`
    : `Ta dernière sauvegarde date d'il y a ${rappel.jours} jours. Exporte un fichier pour ne rien perdre.`;
  preparerFichier().catch(() => { /* il sera préparé au moment du toucher */ });
}

// Fenêtre d'aperçu avant l'import
function remplirApercu(analyse, comparaison, profilsActuels) {
  const series = analyse.series;
  const dates = series.map((s) => s.date).sort();
  const noms = new Map([...profilsActuels, ...(analyse.reglages.profils || [])].map((p) => [p.id, p.nom]));
  const parProfil = new Map();
  series.forEach((s) => parProfil.set(s.profil, (parProfil.get(s.profil) || 0) + 1));

  const lignes = [];
  lignes.push(['Séries', series.length
    ? `${pluriel(series.length, 'série')}, du ${dateLisible(dates[0])} au ${dateLisible(dates[dates.length - 1])}`
    : 'Aucune série']);
  if (parProfil.size) {
    lignes.push(['Profils', [...parProfil].map(([id, nb]) => `${echapper(noms.get(id) || 'Profil inconnu')} (${nb})`).join(', ')]);
  }
  if (analyse.complements.length) lignes.push(['Compléments', pluriel(analyse.complements.length, 'jour coché', 'jours cochés')]);
  if (analyse.reglages.exercicesPerso && analyse.reglages.exercicesPerso.length) {
    lignes.push(['Exercices perso', pluriel(analyse.reglages.exercicesPerso.length, 'exercice')]);
  }
  if (analyse.seancesTypes.length) lignes.push(['Séances types', String(analyse.seancesTypes.length)]);
  if (analyse.objectifs.length) lignes.push(['Objectifs', String(analyse.objectifs.length)]);
  // Aucune série trouvée : on montre ce que contient le fichier, pour pouvoir corriger la lecture
  if (!series.length) {
    if (analyse.cles.length) lignes.push(['Ce fichier contient', echapper(analyse.cles.join(', '))]);
    if (analyse.exemple.length) lignes.push(['Une ligne contient', echapper(analyse.exemple.join(', '))]);
    lignes.push(["Version de l'app", VERSION]);
  }

  document.getElementById('importSource').textContent = analyse.source +
    (analyse.exporteLe && !isNaN(new Date(analyse.exporteLe)) ? `, exportée le ${dateLisible(analyse.exporteLe)}.` : '.');
  document.getElementById('importContenu').innerHTML = lignes.map(([titre, valeur]) => `
    <div class="ligne"><span class="ligne-texte"><span class="ligne-sous-titre">${titre}</span><span class="ligne-titre">${valeur}</span></span></div>`).join('');

  const notes = series.length
    ? ["Rien n'est effacé : seules les séries qui manquent sont ajoutées."]
    : ["Aucune série trouvée dans ce fichier. La liste ci-dessus montre ce qu'il contient."];
  if (comparaison.dejaLa) notes.push(`${pluriel(comparaison.dejaLa, 'série est', 'séries sont')} déjà sur ce téléphone.`);
  if (comparaison.appVide && Object.keys(analyse.reglages).length) notes.push('Tes réglages (profils, minuteur, exercices, compléments) sont aussi repris.');
  if (analyse.abimees) notes.push(`${pluriel(analyse.abimees, 'ligne abîmée sera ignorée', 'lignes abîmées seront ignorées')}.`);
  // Plusieurs phrases dans un seul texte : chacune est traduite à part
  document.getElementById('importNote').textContent = notes.map(t).join(' ');

  document.getElementById('importValider').disabled =
    comparaison.nouvelles === 0 && !analyse.complements.length && !Object.keys(analyse.reglages).length;
}

// Branche les boutons de la section Sauvegarde, la fenêtre d'import et la carte de rappel
export function brancherSauvegarde() {
  const choixFichier = document.getElementById('choixFichier');
  const fenetre = document.getElementById('fenetreImport');
  let analyseEnCours = null;

  document.getElementById('boutonExporter').addEventListener('click', () => exporter());
  document.getElementById('rappelExporter').addEventListener('click', () => exporter());
  document.getElementById('rappelPlusTard').addEventListener('click', async () => {
    await repousserRappel();
    document.getElementById('rappelSauvegarde').hidden = true;
    afficherMessage(`Rappel dans ${JOURS_PLUS_TARD} jours`);
  });

  document.getElementById('boutonImporter').addEventListener('click', () => choixFichier.click());
  choixFichier.addEventListener('change', async () => {
    const fichier = choixFichier.files && choixFichier.files[0];
    choixFichier.value = '';
    if (!fichier) return;
    try {
      analyseEnCours = analyserSauvegarde(await fichier.text());
    } catch (e) {
      afficherMessage("Ce fichier n'est pas une sauvegarde VMAX", 3200);
      return;
    }
    const [comparaison, profils] = await Promise.all([comparer(analyseEnCours), lireReglage('profils')]);
    remplirApercu(analyseEnCours, comparaison, profils);
    fenetre.showModal();
  });

  document.getElementById('importAnnuler').addEventListener('click', () => fenetre.close());
  // Toucher en dehors de la fenêtre : on ferme
  fenetre.addEventListener('click', (e) => { if (e.target === fenetre) fenetre.close(); });

  document.getElementById('importValider').addEventListener('click', async () => {
    if (!analyseEnCours) return;
    const bouton = document.getElementById('importValider');
    bouton.disabled = true;
    try {
      const bilan = await importer(analyseEnCours);
      fenetre.close();
      const morceaux = [bilan.ajoutees ? pluriel(bilan.ajoutees, 'série ajoutée', 'séries ajoutées') : 'Aucune nouvelle série'];
      if (bilan.joursComplements) morceaux.push(pluriel(bilan.joursComplements, 'jour de compléments', 'jours de compléments'));
      if (bilan.profilsAjoutes) morceaux.push(pluriel(bilan.profilsAjoutes, 'profil ajouté', 'profils ajoutés'));
      afficherMessage(morceaux.join(' · '), 3600);
      document.dispatchEvent(new CustomEvent('vmax:donnees'));
    } catch (e) {
      afficherMessage("L'import n'a pas marché. Rien n'a été modifié.", 3600);
      bouton.disabled = false;
    }
    analyseEnCours = null;
  });
}
