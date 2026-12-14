/* =========================================================
   VMAX : démarrage de l'app
   - navigation entre les écrans (barre d'onglets + adresse #ecran)
   - thèmes (choix + thème automatique en mode sombre)
   - réglages de la sauvegarde et de ce qui est rangé sur le téléphone
   - installation hors connexion (service worker)
   ========================================================= */

import { LANGUES, LANGUE, LOCALE, t } from './langue.js';
import { UNITE } from './unite.js';
import { lire, compter, ecrireReglage, lireReglage, lireTousLesReglages, donneesProtegees } from './donnees.js';
import { brancherSauvegarde, afficherRappel, preparerFichier } from './sauvegarde.js';
import { afficherMessage, dateLisible } from './outils.js';
import { VERSION } from './version.js';
import { EXERCICES, mettreAJourCatalogue } from './exercices.js';
import { brancherSeance, afficherChoix, afficherSaisie, titreSaisie, retourSaisie } from './ecrans/seance.js';
import { brancherMinuteur, afficherMinuteur, afficherReglagesMinuteur, changementEcran } from './ecrans/minuteur.js';
import { brancherTypes, afficherAccueilTypes, afficherSeanceType, titreSeanceType, afficherModele, titreModele } from './ecrans/types.js';
import { brancherResume, afficherResume } from './ecrans/resume.js';
import { brancherProgres, afficherProgres } from './ecrans/progres.js';
import { brancherRanked, afficherRanked } from './ecrans/ranked.js';
import { RANGS_ACTIFS } from './rangs.js';
import { estPremium, estVerrouille, statutCourt, brancherPremium, afficherPremium, ECRANS_PREMIUM, THEMES_GRATUITS } from './premium.js';
import { brancherSupplements, afficherSupplements } from './ecrans/supplements.js';
import { brancherReglages, afficherReglagesComplets, afficherExercices } from './ecrans/reglages.js';
import { exempleCharge, chargerExemple, retirerExemple } from './exemple.js';

/* ---------- Les 9 thèmes (les couleurs sont dans css/themes.css) ---------- */
export const THEMES = [
  { id: 'rouge',    nom: 'Rouge',         fond: '#FFFFFF', accent: '#FF3B30' },
  { id: 'nuit',     nom: 'Nuit rouge',    fond: '#0E0E10', accent: '#FF453A' },
  { id: 'ocean',    nom: 'Océan',         fond: '#FFFFFF', accent: '#0A66FF' },
  { id: 'graphite', nom: 'Graphite',      fond: '#FFFFFF', accent: '#111111' },
  { id: 'sunset',   nom: 'Sunset',        fond: '#08070A', accent: '#FF9F0A' },
  { id: 'orange',   nom: 'Orange course', fond: '#FFFFFF', accent: '#FC4C02' },
  { id: 'studio',   nom: 'Studio vert',   fond: '#121212', accent: '#1DB954' },
  { id: 'anneaux',  nom: 'Anneaux',       fond: '#000000', accent: '#FA114F' },
  { id: 'volt',     nom: 'Volt',          fond: '#0B0B0B', accent: '#D4FF3A' },
];

/* ---------- Les écrans ----------
   titre    le grand titre en haut (texte, ou fonction qui le donne)
   onglet   l'onglet allumé en bas (par défaut : l'écran lui-même)
   retour   pour un sous-écran : fonction qui donne { texte du bouton retour, écran où il ramène }
   petit    grand titre en plus petit (pour un nom d'exercice ou de séance)
   afficher ce qu'il faut recharger quand l'écran s'affiche */
const RETOUR_SEANCE = () => ({ texte: 'Séance', ecran: 'seance' });
const ECRANS = {
  seance:        { titre: 'Séance', afficher: () => Promise.all([afficherRappel(), afficherAccueilTypes(), afficherChoix()]) },
  saisie:        { titre: titreSaisie, onglet: 'seance', petit: true, retour: retourSaisie, afficher: () => afficherSaisie() },
  'seance-type': { titre: titreSeanceType, onglet: 'seance', petit: true, retour: RETOUR_SEANCE, afficher: () => afficherSeanceType() },
  modele:        { titre: titreModele, onglet: 'seance', petit: true, retour: RETOUR_SEANCE, afficher: () => afficherModele() },
  resume:        { titre: 'Séance terminée', onglet: 'seance', afficher: () => afficherResume() },
  progres:       { titre: 'Progrès', afficher: () => afficherProgres() },
  ranked:        { titre: 'Ranked', afficher: () => afficherRanked() },
  minuteur:    { titre: 'Minuteur', afficher: () => afficherMinuteur() },
  supplements:   { titre: 'Suppléments', afficher: () => afficherSupplements() },
  // App verrouillée (pas encore de code d'accès) : pas de bouton retour, l'écran du code est le seul accessible
  premium:       { titre: () => (estVerrouille() ? 'VMAX' : 'Premium'), get retour() { return estVerrouille() ? null : () => ({ texte: 'Réglages', ecran: 'reglages' }); }, afficher: () => afficherPremium() },
  reglages:      { titre: 'Réglages', afficher: () => Promise.all([afficherReglagesComplets(), afficherReglagesMinuteur(), afficherReglagesDonnees()]) },
  exercices:     { titre: 'Exercices', retour: () => ({ texte: 'Réglages', ecran: 'reglages' }), afficher: () => afficherExercices() },
};
const ECRAN_PAR_DEFAUT = 'seance';

/* ---------- Préférences (thème) ----------
   Rangées dans la base du téléphone, avec les autres réglages.
   Une copie est gardée dans le petit stockage du navigateur : c'est la seule
   que index.html peut lire instantanément, avant l'affichage. */
const CLE_COPIE = 'vmax_preferences';
// langue : absente tant que la personne n'en a pas choisi (l'app suit alors le téléphone, voir js/langue.js)
const PREFERENCES_DE_DEPART = { theme: 'rouge', themeAuto: true, logoTheme: true };

function lireCopie() {
  try {
    return Object.assign({}, PREFERENCES_DE_DEPART, JSON.parse(localStorage.getItem(CLE_COPIE) || '{}'));
  } catch (e) {
    return { ...PREFERENCES_DE_DEPART };
  }
}
function ecrireCopie() {
  try { localStorage.setItem(CLE_COPIE, JSON.stringify(preferences)); } catch (e) { /* stockage indisponible : on continue sans */ }
}

let preferences = lireCopie();

// Lit les préférences dans la base. La première fois, y range celles de la copie.
async function chargerPreferences() {
  const ligne = await lire('reglages', 'preferences');
  if (ligne) preferences = Object.assign({}, PREFERENCES_DE_DEPART, ligne.valeur);
  else await ecrireReglage('preferences', preferences);
  ecrireCopie();
  appliquerTheme();
}

function enregistrerPreferences() {
  ecrireCopie();
  ecrireReglage('preferences', preferences).catch(() => afficherMessage("Le réglage n'a pas pu être enregistré"));
}

const modeSombre = window.matchMedia('(prefers-color-scheme: dark)');

/* ---------- Thème ---------- */
function themeEffectif() {
  if (preferences.themeAuto && modeSombre.matches) return 'nuit';
  // Un thème Premium n'est affiché que pendant l'essai ou avec un code
  return (THEMES_GRATUITS.includes(preferences.theme) || estPremium()) ? preferences.theme : 'rouge';
}

function appliquerTheme() {
  const id = themeEffectif();
  const theme = THEMES.find(t => t.id === id) || THEMES[0];
  document.documentElement.setAttribute('data-theme', theme.id);
  // Couleur de la barre d'état du téléphone
  document.querySelector('meta[name="theme-color"]').setAttribute('content', theme.fond);
  // Logo : couleur du thème, ou rouge-orange d'origine
  document.documentElement.classList.toggle('logo-theme', preferences.logoTheme !== false);
  afficherPastilles();
}

function afficherPastilles() {
  const conteneur = document.getElementById('pastilles');
  const actif = preferences.theme;
  conteneur.innerHTML = THEMES.map(t => `
    <button class="pastille" type="button" role="radio" aria-checked="${t.id === actif}" data-theme-id="${t.id}">
      <span class="pastille-couleur" style="background: linear-gradient(135deg, ${t.fond} 50%, ${t.accent} 50%)" aria-hidden="true"></span>
      ${t.nom}
    </button>`).join('');
  document.getElementById('themeAuto').checked = preferences.themeAuto;
  document.getElementById('logoTheme').checked = preferences.logoTheme !== false;
}

document.getElementById('pastilles').addEventListener('click', (e) => {
  const bouton = e.target.closest('[data-theme-id]');
  if (!bouton) return;
  if (!THEMES_GRATUITS.includes(bouton.dataset.themeId) && !estPremium()) { allerA('premium'); return; }
  preferences.theme = bouton.dataset.themeId;
  enregistrerPreferences();
  appliquerTheme();
  const nom = THEMES.find(t => t.id === preferences.theme).nom;
  if (preferences.themeAuto && modeSombre.matches) {
    afficherMessage(`Thème ${nom} choisi. Ton téléphone est en mode sombre : Nuit rouge reste affiché tant que « Automatique » est activé.`);
  } else {
    afficherMessage(`Thème ${nom}`);
  }
});

document.getElementById('themeAuto').addEventListener('change', (e) => {
  preferences.themeAuto = e.target.checked;
  enregistrerPreferences();
  appliquerTheme();
});

document.getElementById('logoTheme').addEventListener('change', (e) => {
  preferences.logoTheme = e.target.checked;
  enregistrerPreferences();
  appliquerTheme();
});

modeSombre.addEventListener('change', appliquerTheme);

/* ---------- Langue ----------
   Les noms des langues restent écrits dans leur propre langue.
   Changer de langue recharge l'app, pour que tout l'écran suive. */
const COCHE = '<svg class="coche-profil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function afficherLangues() {
  document.getElementById('listeLangues').innerHTML = LANGUES.map((l) => `
    <button class="ligne" type="button" role="radio" aria-checked="${l.id === LANGUE}" data-langue="${l.id}" lang="${l.id}">
      <span class="ligne-titre">${l.nom}</span>${l.id === LANGUE ? COCHE : ''}
    </button>`).join('');
}

document.getElementById('listeLangues').addEventListener('click', async (e) => {
  const bouton = e.target.closest('[data-langue]');
  if (!bouton || bouton.dataset.langue === LANGUE) return;
  preferences.langue = bouton.dataset.langue;
  ecrireCopie();
  // On attend l'écriture dans la base avant de recharger, sinon l'ancienne langue reviendrait
  try { await ecrireReglage('preferences', preferences); } catch (err) { /* la copie suffit pour recharger */ }
  location.reload();
});

/* ---------- Unité de poids (kg ou lb, voir js/unite.js) ----------
   Comme la langue : changer d'unité recharge l'app. */
function afficherUnites() {
  document.getElementById('listeUnites').innerHTML = [['kg', 'Kilogrammes (kg)'], ['lb', 'Livres (lb)']].map(([id, nom]) => `
    <button class="ligne" type="button" role="radio" aria-checked="${id === UNITE}" data-unite="${id}">
      <span class="ligne-titre">${nom}</span>${id === UNITE ? COCHE : ''}
    </button>`).join('');
  document.querySelectorAll('.unite-poids').forEach((e) => { e.textContent = UNITE; });
}

document.getElementById('listeUnites').addEventListener('click', async (e) => {
  const bouton = e.target.closest('[data-unite]');
  if (!bouton || bouton.dataset.unite === UNITE) return;
  preferences.unite = bouton.dataset.unite;
  ecrireCopie();
  try { await ecrireReglage('preferences', preferences); } catch (err) { /* la copie suffit pour recharger */ }
  location.reload();
});

/* ---------- Profil actif (bouton rond en haut) ---------- */
async function afficherProfilActif() {
  const [profils, actif] = await Promise.all([lireReglage('profils'), lireReglage('profilActif')]);
  const profil = profils.find(p => p.id === actif) || profils[0];
  const bouton = document.getElementById('boutonProfil');
  bouton.textContent = (profil.nom.trim()[0] || '?').toUpperCase();
  bouton.setAttribute('aria-label', `Profil actif : ${profil.nom}`);
}

/* ---------- Réglages : sauvegarde et données du téléphone ---------- */
async function afficherReglagesDonnees() {
  const [reglages, nombreSeries, protegees] = await Promise.all([lireTousLesReglages(), compter('series'), donneesProtegees()]);
  document.getElementById('boutonExemple').textContent = (await exempleCharge()) ? "Retirer l'exemple" : 'Charger un exemple';

  document.getElementById('rappelActif').checked = reglages.sauvegarde.rappel;
  document.getElementById('derniereSauvegarde').textContent = reglages.sauvegarde.derniere
    ? `Dernière sauvegarde : ${dateLisible(reglages.sauvegarde.derniere)}.`
    : "Aucune sauvegarde pour l'instant.";

  document.getElementById('nombreSeries').textContent = nombreSeries.toLocaleString(LOCALE);
  document.getElementById('listeProfils').textContent = reglages.profils.map(p => p.nom).join(', ');
  const perso = reglages.exercicesPerso.length;
  document.getElementById('nombreExercices').textContent = EXERCICES.length + (perso ? ` + ${perso} perso` : '');
  document.getElementById('protectionValeur').textContent = protegees ? 'Activée' : 'Pas encore';
  document.getElementById('protectionTexte').textContent = protegees
    ? "Le téléphone n'effacera pas tes données tout seul."
    : "Le téléphone pourrait effacer tes données s'il manque de place. Exporte une sauvegarde de temps en temps.";

  // Prépare le fichier de sauvegarde, pour que le bouton Exporter réagisse tout de suite
  preparerFichier().catch(() => { /* il sera préparé au moment du toucher */ });
}

document.getElementById('rappelActif').addEventListener('change', async (e) => {
  const sauvegarde = await lireReglage('sauvegarde');
  sauvegarde.rappel = e.target.checked;
  sauvegarde.repousseeJusqua = null;
  await ecrireReglage('sauvegarde', sauvegarde);
  afficherMessage(e.target.checked ? 'Rappel activé' : 'Rappel désactivé');
});

/* ---------- Navigation ---------- */
function ecranDepuisAdresse() {
  const nom = location.hash.replace('#', '');
  if (nom === 'ranked' && !RANGS_ACTIFS) return ECRAN_PAR_DEFAUT; // rangs coupés : l'ancienne adresse #ranked ramène à Séance
  if (estVerrouille()) return 'premium'; // app payante sans code : seul l'écran du code d'accès
  if (ECRANS_PREMIUM.includes(nom) && !estPremium()) return 'premium'; // écran réservé : on montre l'offre Premium
  return ECRANS[nom] ? nom : ECRAN_PAR_DEFAUT;
}

// Rangs coupés : l'onglet Ranked et les réglages qui ne servent qu'aux rangs disparaissent
if (!RANGS_ACTIFS) {
  document.querySelector('.onglet[data-ecran="ranked"]').hidden = true;
  document.getElementById('blocToi').hidden = true;
}

let ecranAffiche = null;
let precedent = null; // l'écran d'avant, pour que le bouton retour revienne en arrière dans l'historique

function afficherEcran(nom) {
  const ecran = ECRANS[nom];
  precedent = ecranAffiche;
  ecranAffiche = nom;
  const onglet = ecran.onglet || nom;
  document.body.classList.toggle('verrouille', estVerrouille()); // cache les onglets et les réglages
  document.querySelectorAll('.ecran').forEach(el => el.classList.toggle('actif', el.id === 'ecran-' + nom));
  document.querySelectorAll('.onglet').forEach(b => {
    if (b.dataset.ecran === onglet) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  const reglages = document.getElementById('boutonReglages');
  if (nom === 'reglages') reglages.setAttribute('aria-current', 'page');
  else reglages.removeAttribute('aria-current');

  // Grand titre (plus petit pour un sous-écran, où il porte un nom d'exercice)
  const titre = typeof ecran.titre === 'function' ? ecran.titre() : ecran.titre;
  const elTitre = document.getElementById('titre');
  elTitre.textContent = titre;
  elTitre.classList.toggle('petit', !!ecran.petit);
  document.title = nom === ECRAN_PAR_DEFAUT ? 'VMAX' : `${titre} · VMAX`;

  // Bouton retour à la place de la date
  document.getElementById('marque').hidden = !!ecran.retour;
  document.getElementById('boutonRetour').hidden = !ecran.retour;
  if (ecran.retour) document.getElementById('retourTexte').textContent = ecran.retour().texte;

  window.scrollTo(0, 0);
  changementEcran(nom);
  rafraichirEcran(nom);
}

// Met à jour ce qui dépend des données sur l'écran affiché
function rafraichirEcran(nom) {
  const ecran = ECRANS[nom];
  if (ecran && ecran.afficher) ecran.afficher().catch(() => { /* base indisponible : déjà signalé au démarrage */ });
}

function allerA(nom) {
  if (location.hash !== '#' + nom) location.hash = nom; // déclenche hashchange
  else afficherEcran(nom);
}

// Retour : on revient dans l'historique si on vient de l'écran parent (le geste retour d'Android suit),
// sinon on y va directement
document.getElementById('boutonRetour').addEventListener('click', () => {
  const ecran = ECRANS[ecranAffiche];
  if (!ecran || !ecran.retour) return;
  const cible = ecran.retour().ecran;
  if (precedent === cible) history.back();
  else allerA(cible);
});

document.querySelector('.onglets').addEventListener('click', (e) => {
  const bouton = e.target.closest('[data-ecran]');
  if (bouton) allerA(bouton.dataset.ecran);
});
document.getElementById('boutonReglages').addEventListener('click', () => allerA('reglages'));
document.getElementById('boutonProfil').addEventListener('click', () => allerA('reglages'));
window.addEventListener('hashchange', () => afficherEcran(ecranDepuisAdresse()));

/* ---------- Les données ont changé (import, export…) ---------- */
document.addEventListener('vmax:donnees', () => {
  chargerPreferences().catch(() => {});
  afficherProfilActif().catch(() => {});
  rafraichirEcran(ecranDepuisAdresse());
});

/* ---------- Barre du haut : trait quand on fait défiler ---------- */
const barreHaut = document.getElementById('barreHaut');
window.addEventListener('scroll', () => {
  barreHaut.classList.toggle('defile', window.scrollY > 8);
}, { passive: true });

/* ---------- Date du jour ---------- */
const aujourdhui = new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
document.getElementById('date').textContent = aujourdhui.charAt(0).toUpperCase() + aujourdhui.slice(1);

/* ---------- Hors connexion et mises à jour ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* l'app marche quand même, sans le mode hors connexion */ });
  });

  // Une nouvelle version vient de s'installer : on recharge une fois pour l'afficher tout de suite
  const dejaInstallee = !!navigator.serviceWorker.controller;
  let rechargee = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!dejaInstallee || rechargee) return;
    rechargee = true;
    location.reload();
  });

  // Quand on revient dans l'app (sans la relancer), on regarde s'il y a une nouvelle version
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
  });
}

/* ---------- Données d'exemple (Réglages > Contenu, voir js/exemple.js) ---------- */
document.getElementById('boutonExemple').addEventListener('click', async (e) => {
  const bouton = e.currentTarget;
  bouton.disabled = true;
  try {
    if (await exempleCharge()) {
      await retirerExemple();
      afficherMessage('Exemple retiré');
    } else {
      const n = await chargerExemple();
      afficherMessage(`Exemple chargé : ${n.toLocaleString(LOCALE)} séries`);
    }
  } catch (err) {
    afficherMessage("L'exemple n'a pas pu être chargé. Réessaie.", 3200);
  }
  bouton.disabled = false;
  afficherReglagesDonnees();
});

/* ---------- Sections repliables (écran Séance) ----------
   Chaque <details class="repliable" data-section="…"> garde son état ouvert/fermé
   dans le petit stockage du navigateur. */
const CLE_SECTIONS = 'vmax_sections';
function lireSections() {
  try { return JSON.parse(localStorage.getItem(CLE_SECTIONS) || '{}'); } catch (e) { return {}; }
}
document.querySelectorAll('details.repliable').forEach((d) => {
  const etat = lireSections()[d.dataset.section];
  if (typeof etat === 'boolean') d.open = etat;
  d.addEventListener('toggle', () => {
    try { localStorage.setItem(CLE_SECTIONS, JSON.stringify({ ...lireSections(), [d.dataset.section]: d.open })); } catch (e) { /* stockage indisponible */ }
  });
});

/* ---------- Démarrage ---------- */
document.getElementById('version').textContent = VERSION;
document.getElementById('premiumStatut').textContent = statutCourt();
document.getElementById('ouvrirPremium').addEventListener('click', () => allerA('premium'));
// Après un essai ou un code : on réaffiche l'écran demandé (et le thème)
brancherPremium({ apres: () => { appliquerTheme(); document.getElementById('premiumStatut').textContent = statutCourt(); if (location.hash === '#premium') history.replaceState(null, '', '#' + ECRAN_PAR_DEFAUT); afficherEcran(ecranDepuisAdresse()); } });
afficherLangues();
afficherUnites();
appliquerTheme();
brancherSauvegarde();
brancherSeance({ allerA });
brancherMinuteur({ allerA }).catch(() => {});
brancherTypes({ allerA });
brancherResume({ allerA });
brancherProgres();
brancherRanked();
brancherSupplements();
brancherReglages({ allerA });
afficherEcran(ecranDepuisAdresse());

Promise.all([chargerPreferences(), afficherProfilActif()]).catch(() => {
  afficherMessage("Le stockage du téléphone n'est pas disponible : tes séries ne pourront pas être enregistrées.", 6000);
});

// Nouvelle liste d'exercices : met à jour les noms des séries déjà enregistrées (une seule fois)
mettreAJourCatalogue().then((renommees) => {
  if (!renommees) return;
  afficherMessage(`Liste des exercices mise à jour : ${renommees} série${renommees > 1 ? 's' : ''} sous un nouveau nom`, 4000);
  rafraichirEcran(ecranDepuisAdresse());
}).catch(() => { /* réessayé au prochain lancement */ });
