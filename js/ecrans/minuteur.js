/* =========================================================
   VMAX : minuteur de repos
   ---------------------------------------------------------
   - L'anneau se vide pendant le repos ; −15 s / +15 s ; durées 1 min à 3 min.
   - Après une série (si « Repos auto » est activé), le repos démarre tout seul.
   - Une pastille « Repos 01:42 » flotte au-dessus des onglets sur les autres écrans.
   - Fin du repos : 3 bips (si le son est activé), une vibration sur Android,
     et un message.
   - Pendant le repos, l'écran reste allumé (si le téléphone le permet).
   Limite : quand l'app est fermée ou l'écran verrouillé, le téléphone met
   l'app en pause ; aucun son ne peut alors retentir sur iPhone.
   ========================================================= */

import { lireReglage, ecrireReglage, REGLAGES_PAR_DEFAUT } from '../donnees.js';
import { afficherMessage, vibrer } from '../outils.js';

const CIRCONFERENCE = 2 * Math.PI * 88; // l'anneau a un rayon de 88
const CLE_ETAT = 'vmax_minuteur';       // l'état est gardé pour survivre à un rechargement de l'app

const $ = (id) => document.getElementById(id);

/* ---------- État ---------- */
let reglage = { ...REGLAGES_PAR_DEFAUT.minuteur };
let total = reglage.duree;  // durée du repos en cours, en secondes
let finA = null;            // heure de fin (en millisecondes) quand le repos tourne
let resteEnPause = null;    // secondes restantes quand il est en pause
let termine = false;        // le dernier repos est allé jusqu'au bout
let intervalle = null;
let ecranActuel = null;
let allerA = () => {};

function garderEtat() {
  try { localStorage.setItem(CLE_ETAT, JSON.stringify({ total, finA, resteEnPause })); } catch (e) { /* pas grave */ }
}
function lireEtat() {
  try {
    const e = JSON.parse(localStorage.getItem(CLE_ETAT));
    if (e && typeof e.total === 'number') { total = e.total; finA = e.finA; resteEnPause = e.resteEnPause; }
  } catch (e) { /* pas grave */ }
}

async function chargerReglage() {
  reglage = { ...REGLAGES_PAR_DEFAUT.minuteur, ...(await lireReglage('minuteur')) };
}
async function enregistrerReglage() {
  await ecrireReglage('minuteur', reglage);
}

function reste() {
  if (finA) return Math.max(0, Math.ceil((finA - Date.now()) / 1000));
  if (resteEnPause != null) return resteEnPause;
  return total;
}
const enCours = () => !!finA;
const enPause = () => !finA && resteEnPause != null;

function formater(secondes) {
  const m = Math.floor(secondes / 60);
  const s = secondes % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

/* =========================================================
   AFFICHAGE
   ========================================================= */
function afficher() {
  const r = reste();
  $('tempsRestant').textContent = formater(r);
  const part = total ? Math.min(1, r / total) : 0;
  $('anneauPlein').style.strokeDashoffset = (CIRCONFERENCE * (1 - part)).toFixed(1);

  $('etatMinuteur').textContent = enCours() ? 'Repos en cours' : enPause() ? 'En pause' : termine ? 'Repos terminé' : 'Prêt';
  $('boutonMinuteurTexte').textContent = enCours() ? 'Pause' : enPause() ? 'Reprendre' : 'Démarrer';
  // (les icônes sont des dessins SVG : on passe par l'attribut hidden)
  $('iconeLecture').toggleAttribute('hidden', enCours());
  $('iconePause').toggleAttribute('hidden', !enCours());

  // Durées : celle du repos choisie est cochée
  document.querySelectorAll('#dureesRepos [data-secondes]').forEach((b) => {
    b.setAttribute('aria-checked', String(Number(b.dataset.secondes) === total));
  });

  // Son et écran
  $('optionSon').setAttribute('aria-pressed', String(reglage.son));
  $('optionSonTexte').textContent = reglage.son ? 'Son activé' : 'Son coupé';
  $('optionEcran').hidden = !('wakeLock' in navigator);
  $('optionEcran').setAttribute('aria-pressed', String(reglage.ecranAllume));
  $('optionEcranTexte').textContent = reglage.ecranAllume ? 'Écran allumé' : 'Écran normal';

  // Pastille flottante sur les autres écrans
  const visible = (enCours() || enPause()) && ecranActuel !== 'minuteur';
  $('reposFlottant').hidden = !visible;
  document.body.classList.toggle('avec-repos', visible);
  $('reposFlottantTemps').textContent = formater(r);
  $('reposFlottant').classList.toggle('en-pause', enPause());
}

function lancerTic() {
  if (!intervalle) intervalle = setInterval(tic, 250);
}
function arreterTic() {
  clearInterval(intervalle);
  intervalle = null;
}

function tic() {
  if (finA && Date.now() >= finA) {
    const retard = Date.now() - finA;
    finA = null;
    resteEnPause = null;
    termine = true;
    arreterTic();
    garderEtat();
    garderEcranAllume(false);
    // Le son seulement si la fin vient d'arriver (pas en revenant dans l'app bien plus tard)
    if (retard < 3000) {
      if (reglage.son) jouerBips();
      vibrer([200, 100, 200, 100, 200]);
    }
    afficherMessage('Repos terminé, série suivante', 3200);
  }
  afficher();
}

/* =========================================================
   COMMANDES
   ========================================================= */
export function demarrer() {
  const secondes = enPause() ? resteEnPause : total;
  finA = Date.now() + secondes * 1000;
  resteEnPause = null;
  termine = false;
  garderEtat();
  lancerTic();
  garderEcranAllume(reglage.ecranAllume);
  afficher();
}

function mettreEnPause() {
  resteEnPause = reste();
  finA = null;
  arreterTic();
  garderEtat();
  garderEcranAllume(false);
  afficher();
}

function reinitialiser() {
  finA = null;
  resteEnPause = null;
  termine = false;
  total = reglage.duree;
  arreterTic();
  garderEtat();
  garderEcranAllume(false);
  afficher();
}

// Un repos tout neuf (après une série)
function demarrerRepos(secondes) {
  finA = null;
  resteEnPause = null;
  total = secondes;
  demarrer();
}

function ajuster(delta) {
  if (enCours()) {
    finA = Math.max(Date.now() + 1000, finA + delta * 1000);
    total = Math.max(total, reste());
  } else if (enPause()) {
    resteEnPause = Math.max(1, resteEnPause + delta);
    total = Math.max(total, resteEnPause);
  } else {
    total = Math.max(15, total + delta);
    termine = false;
  }
  garderEtat();
  afficher();
}

/* =========================================================
   SON (3 bips fabriqués par le téléphone, sans fichier)
   Sur iPhone, le son doit être « débloqué » par un toucher :
   chaque toucher dans l'app le prépare.
   ========================================================= */
let audio = null;
function preparerSon() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) { audio = null; }
}

function jouerBips() {
  if (!audio) return;
  try {
    const debut = audio.currentTime + 0.05;
    [0, 0.28, 0.56].forEach((decalage, i) => {
      const oscillateur = audio.createOscillator();
      const volume = audio.createGain();
      oscillateur.type = 'sine';
      oscillateur.frequency.value = i === 2 ? 1320 : 880;
      volume.gain.setValueAtTime(0.0001, debut + decalage);
      volume.gain.exponentialRampToValueAtTime(0.5, debut + decalage + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, debut + decalage + 0.22);
      oscillateur.connect(volume).connect(audio.destination);
      oscillateur.start(debut + decalage);
      oscillateur.stop(debut + decalage + 0.25);
    });
  } catch (e) { /* pas de son possible */ }
}

/* =========================================================
   ÉCRAN ALLUMÉ (Screen Wake Lock)
   ========================================================= */
let verrou = null;
async function garderEcranAllume(oui) {
  if (!('wakeLock' in navigator)) return;
  try {
    if (oui && !verrou && document.visibilityState === 'visible') {
      verrou = await navigator.wakeLock.request('screen');
      verrou.addEventListener('release', () => { verrou = null; });
    } else if (!oui && verrou) {
      const v = verrou;
      verrou = null;
      await v.release();
    }
  } catch (e) {
    verrou = null; // refusé (batterie faible…) : le repos continue quand même
  }
}

/* =========================================================
   RÉGLAGES (section Minuteur de l'écran Réglages)
   ========================================================= */
function texteDuree(secondes) {
  const m = Math.floor(secondes / 60);
  const s = secondes % 60;
  if (!s) return `${m} min`;
  return m ? `${m} min ${s} s` : `${s} s`;
}

export async function afficherReglagesMinuteur() {
  await chargerReglage();
  $('reglageReposAuto').checked = reglage.reposAuto;
  $('reglageSon').checked = reglage.son;
  $('reglageEcran').checked = reglage.ecranAllume;
  $('ligneReglageEcran').hidden = !('wakeLock' in navigator);
  $('reglageDureeValeur').textContent = texteDuree(reglage.duree);
}

/* =========================================================
   ÉCRAN ET BRANCHEMENTS
   ========================================================= */
export async function afficherMinuteur() {
  await chargerReglage();
  if (!enCours() && !enPause() && !termine) total = reglage.duree;
  afficher();
}

// Appelé par js/app.js à chaque changement d'écran (pour la pastille flottante)
export function changementEcran(nom) {
  ecranActuel = nom;
  afficher();
}

export async function brancherMinuteur(navigation) {
  allerA = navigation.allerA;
  lireEtat();
  await chargerReglage().catch(() => {});
  if (!finA && resteEnPause == null) total = reglage.duree;
  if (finA) lancerTic();

  // Chaque toucher prépare le son (obligatoire sur iPhone)
  document.addEventListener('pointerdown', preparerSon, { passive: true });

  $('boutonMinuteur').addEventListener('click', () => (enCours() ? mettreEnPause() : demarrer()));
  $('boutonReinitialiser').addEventListener('click', reinitialiser);
  $('moins15').addEventListener('click', () => ajuster(-15));
  $('plus15').addEventListener('click', () => ajuster(15));
  $('reposFlottant').addEventListener('click', () => allerA('minuteur'));

  // Choisir une durée : elle devient ta durée de repos par défaut
  $('dureesRepos').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-secondes]');
    if (!b) return;
    reglage.duree = Number(b.dataset.secondes);
    await enregistrerReglage();
    if (enCours()) {
      afficherMessage(`Durée du repos : ${texteDuree(reglage.duree)}, dès le prochain repos`);
      return;
    }
    total = reglage.duree;
    resteEnPause = null;
    termine = false;
    garderEtat();
    afficher();
  });

  $('optionSon').addEventListener('click', async () => {
    reglage.son = !reglage.son;
    await enregistrerReglage();
    if (reglage.son) jouerBips(); // pour entendre le son tout de suite
    afficher();
  });
  $('optionEcran').addEventListener('click', async () => {
    reglage.ecranAllume = !reglage.ecranAllume;
    await enregistrerReglage();
    if (enCours()) garderEcranAllume(reglage.ecranAllume);
    afficher();
  });

  // Réglages : les mêmes options, sous forme d'interrupteurs
  const interrupteur = (id, champ) => $(id).addEventListener('change', async (e) => {
    reglage[champ] = e.target.checked;
    await enregistrerReglage();
    afficher();
  });
  interrupteur('reglageReposAuto', 'reposAuto');
  interrupteur('reglageSon', 'son');
  interrupteur('reglageEcran', 'ecranAllume');
  $('reglageDuree').addEventListener('click', () => allerA('minuteur'));

  // Une série vient d'être enregistrée : le repos démarre tout seul (sauf cardio)
  document.addEventListener('vmax:serie', (e) => {
    const { serie } = e.detail;
    if (!reglage.reposAuto || serie.duree || serie.distance) return;
    demarrerRepos(reglage.duree);
  });

  // Retour dans l'app : on remet l'écran à l'heure et on reprend l'écran allumé
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    tic();
    if (enCours()) garderEcranAllume(reglage.ecranAllume);
  });

  afficher();
}
