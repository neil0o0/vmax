/* =========================================================
   VMAX : écran Séance
   ---------------------------------------------------------
   E1 « choisir » (#seance) : les groupes, puis les exercices du groupe
                              avec ta dernière série
   E2 « saisir » (#saisie)  : la dernière fois et ton record, le poids et
                              les reps (ou le cardio), le record en direct,
                              les séries du jour
   ========================================================= */

import { LOCALE, t } from '../langue.js';
import { UNITE, enUnite, enKg } from '../unite.js';
import { lireTout, ecrire, supprimer, lireReglage, protegerDonnees } from '../donnees.js';
import { listeParGroupe, trouverExercice, cle } from '../exercices.js';
import { creerSelecteur, creerChamp } from '../regle.js';
import { note, meilleure, decrireSerie, forceEstimee, conseilProgression } from '../calculs.js';
import { noterSerie } from '../seances.js';
import { contexteRangs, rangExercice, notePoidsParCote } from '../rangs.js';
import { montrerMontee } from './ranked.js';
import { afficherMessage, echapper, jourCourt, jourLong, cleDuJour, vibrer, formatPoids } from '../outils.js';

const CHEVRON = '<svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// Valeurs proposées quand un exercice n'a encore aucune série
const DEPART = {
  charge: { poids: 20, reps: 10 },
  corps: { poids: 0, reps: 10 },
  cardio: { duree: 20, distance: 0, vitesse: 0, inclinaison: 0 },
};

/* ---------- État de l'écran ---------- */
let profil = 'p_main';
let mesSeries = [];                       // séries du profil actif, la plus récente d'abord
let reglages = { exercicesPerso: [], exercicesMasques: [] };
let groupeChoisi = null;
let exercice = lireExerciceGarde();       // { groupe, nom, mode, detail, depuis }
let exercicePrepare = null;               // exercice dont les sélecteurs sont déjà remplis
let selecteurs = null;                    // créés au premier affichage de la saisie
let allerA = () => {};

const $ = (id) => document.getElementById(id);

// L'exercice ouvert est gardé le temps de la visite, pour survivre à un rechargement
function lireExerciceGarde() {
  try { return JSON.parse(sessionStorage.getItem('vmax_exercice')) || null; } catch (e) { return null; }
}
function garderExercice() {
  try { sessionStorage.setItem('vmax_exercice', JSON.stringify(exercice)); } catch (e) { /* pas grave */ }
}

async function charger() {
  const [series, profilActif, perso, masques] = await Promise.all([
    lireTout('series'), lireReglage('profilActif'), lireReglage('exercicesPerso'), lireReglage('exercicesMasques'),
  ]);
  profil = profilActif;
  reglages = { exercicesPerso: perso, exercicesMasques: masques };
  mesSeries = series.filter((s) => s.profil === profil).sort((a, b) => (a.date < b.date ? 1 : -1));
}

function seriesDe(groupe, nom) {
  return mesSeries.filter((s) => s.groupe === groupe && s.exercice === nom);
}

function estAujourdhui(serie) {
  return cleDuJour(serie.date) === cleDuJour();
}

/* =========================================================
   E1 : CHOISIR
   ========================================================= */
export async function afficherChoix() {
  await charger();
  const groupes = listeParGroupe(reglages);
  if (!groupeChoisi || !groupes.some((g) => g.groupe === groupeChoisi)) {
    // Par défaut : le groupe de ta dernière série
    const derniere = mesSeries[0];
    groupeChoisi = derniere && groupes.some((g) => g.groupe === derniere.groupe) ? derniere.groupe : groupes[0].groupe;
  }

  $('listeGroupes').innerHTML = groupes.map((g) =>
    `<button class="groupe-bouton" type="button" aria-pressed="${g.groupe === groupeChoisi}" data-groupe="${echapper(g.groupe)}">${echapper(g.groupe)}</button>`).join('');

  afficherExercicesDuGroupe(groupes.find((g) => g.groupe === groupeChoisi));
}

function afficherExercicesDuGroupe(g) {
  const derniere = new Map();
  mesSeries.forEach((s) => { const k = cle(s.groupe, s.exercice); if (!derniere.has(k)) derniere.set(k, s); });

  $('titreGroupe').textContent = g.groupe;
  $('listeExercices').innerHTML = g.exercices.map((e) => {
    const s = derniere.get(cle(e.groupe, e.nom));
    const morceaux = [];
    if (e.detail) morceaux.push(e.detail);
    if (notePoidsParCote(cle(e.groupe, e.nom))) morceaux.push('Poids par côté');
    morceaux.push(s ? `${decrireSerie(s, e.mode)} · ${jourCourt(s.date)}` : 'Pas encore fait');
    const perso = e.perso ? '<span class="marque-perso">Perso</span>' : '';
    return `<button class="ligne ligne-exercice" type="button" data-groupe="${echapper(e.groupe)}" data-nom="${echapper(e.nom)}">
      <span class="ligne-texte"><span class="ligne-titre">${echapper(e.nom)}${perso}</span><span class="ligne-sous-titre nombre">${echapper(morceaux.join(' · '))}</span></span>${CHEVRON}</button>`;
  }).join('');
}

// Ouvre la saisie d'un exercice. depuis : le texte du bouton retour ; retour : l'écran où il ramène
export async function ouvrirExercice(groupe, nom, depuis, retour = 'seance') {
  const perso = await lireReglage('exercicesPerso');
  const infos = trouverExercice(groupe, nom, perso) || { groupe, nom, mode: 'charge' };
  exercice = { groupe, nom, mode: infos.mode || 'charge', detail: infos.detail || '', depuis, retour };
  exercicePrepare = null;
  garderExercice();
  allerA('saisie');
}

/* =========================================================
   E2 : SAISIR
   ========================================================= */

// Pour la barre du haut (voir js/app.js)
export function titreSaisie() { return exercice ? exercice.nom : 'Séance'; }
export function retourSaisie() {
  return exercice ? { texte: exercice.depuis, ecran: exercice.retour || 'seance' } : { texte: 'Séance', ecran: 'seance' };
}

function creerSelecteurs() {
  if (selecteurs) return;
  selecteurs = {
    poids: selecteurPoids(),
    reps: creerSelecteur({ conteneur: $('selecteurReps'), nom: 'Répétitions', unite: 'reps', min: 1, max: 60, pas: 1, largeur: 17, grandTous: 5, auChangement: mettreAJourDirect }),
    duree: creerChamp({ conteneur: $('champDuree'), nom: 'Durée', unite: 'min', min: 0, max: 300, pas: 1 }),
    distance: creerChamp({ conteneur: $('champDistance'), nom: 'Distance', unite: 'km', min: 0, max: 100, pas: 0.1, decimales: 1 }),
    vitesse: creerChamp({ conteneur: $('champVitesse'), nom: 'Vitesse', unite: 'km/h', min: 0, max: 30, pas: 0.5, decimales: 1 }),
    inclinaison: creerChamp({ conteneur: $('champInclinaison'), nom: 'Inclinaison', unite: '%', min: 0, max: 20, pas: 0.5, decimales: 1 }),
  };
}

// La règle affiche l'unité choisie ; le reste de l'écran lit et donne des kg
function selecteurPoids() {
  const lb = UNITE === 'lb';
  const regle = creerSelecteur({ conteneur: $('selecteurPoids'), nom: 'Poids', unite: UNITE, min: 0, max: lb ? 550 : 250, pas: lb ? 1 : 0.5, largeur: 11, grandTous: 5, decimales: 1, auChangement: mettreAJourDirect });
  return {
    get valeur() { return enKg(regle.valeur); },
    definir: (kg, anime) => regle.definir(Math.round(enUnite(kg) * (lb ? 1 : 2)) / (lb ? 1 : 2), anime),
    recaler: () => regle.recaler(),
  };
}

export async function afficherSaisie() {
  if (!exercice) { allerA('seance'); return; }
  creerSelecteurs();
  await charger();
  const { groupe, nom, mode } = exercice;
  const toutes = seriesDe(groupe, nom);

  basculerMode(mode);
  // Nouvel exercice : on reprend ta dernière série (ou des valeurs de départ)
  const k = cle(groupe, nom);
  if (exercicePrepare !== k) {
    preremplir(toutes[0], mode);
    exercicePrepare = k;
  } else if (mode !== 'cardio') {
    selecteurs.poids.recaler();
    selecteurs.reps.recaler();
  }
  afficherDerniereFois(toutes, mode);
  afficherSeriesDuJour(toutes, mode);
  mettreAJourDirect();
}

function basculerMode(mode) {
  const cardio = mode === 'cardio';
  $('saisieForce').hidden = cardio;
  $('saisieCardio').hidden = !cardio;
  const corps = mode === 'corps';
  const nomPoids = corps ? 'Lest' : notePoidsParCote(cle(exercice.groupe, exercice.nom)) ? 'Poids par côté' : 'Poids';
  $('etiquettePoids').textContent = nomPoids;
  $('notePoids').hidden = !corps;
  $('selecteurPoids').querySelector('input').setAttribute('aria-label', `${nomPoids} en ${UNITE}`);
}

function preremplir(derniere, mode) {
  if (mode === 'cardio') {
    const d = derniere && (derniere.duree || derniere.distance) ? derniere : DEPART.cardio;
    ['duree', 'distance', 'vitesse', 'inclinaison'].forEach((champ) => selecteurs[champ].definir(d[champ] || 0));
    return;
  }
  const d = derniere || DEPART[mode] || DEPART.charge;
  selecteurs.poids.definir(d.poids);
  selecteurs.reps.definir(d.reps);
}

// « La dernière fois » : ta meilleure série de la dernière séance (avant aujourd'hui), et ton record
function afficherDerniereFois(toutes, mode) {
  const avant = toutes.filter((s) => !estAujourdhui(s));
  if (avant.length) {
    const jour = cleDuJour(avant[0].date);
    const seance = avant.filter((s) => cleDuJour(s.date) === jour);
    const top = mode === 'cardio' ? seance[0] : meilleure(seance, mode);
    $('derniereQuand').textContent = `La dernière fois · ${jourLong(top.date)}`;
    $('derniereValeur').textContent = decrireSerie(top, mode);
  } else {
    $('derniereQuand').textContent = 'La dernière fois';
    $('derniereValeur').textContent = toutes.length ? "Seulement aujourd'hui" : 'Première fois';
  }
  const record = mode === 'cardio' ? null : meilleure(toutes, mode);
  $('blocRecord').hidden = !record;
  if (record) $('recordValeur').textContent = decrireSerie(record, mode);

  // Conseil : 12 reps atteintes la dernière fois → essaie 2,5 kg de plus
  const conseil = conseilProgression(avant, mode);
  $('conseil').hidden = conseil == null;
  if (conseil != null) {
    $('conseil').dataset.poids = String(conseil);
    $('conseilTexte').textContent = `Essaie ${formatPoids(conseil)} ${UNITE}`;
  }
}

function afficherSeriesDuJour(toutes, mode) {
  const duJour = toutes.filter(estAujourdhui);
  $('blocAujourdhui').hidden = !duJour.length;
  $('seriesDuJour').innerHTML = duJour.map((s, i) => {
    const heure = new Date(s.date).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
    return `<div class="ligne">
      <span class="ligne-texte"><span class="ligne-titre nombre">${echapper(decrireSerie(s, mode))}</span><span class="ligne-sous-titre nombre">Série ${duJour.length - i} · ${heure}</span></span>
      <button class="lien-supprimer" type="button" data-supprimer="${echapper(s.id)}" aria-label="Supprimer la série ${duJour.length - i}">Supprimer</button>
    </div>`;
  }).join('');
}

// Record en direct : ce que donnerait la série si tu la valides maintenant
function mettreAJourDirect() {
  const bandeau = $('recordDirect');
  if (!exercice || !selecteurs || exercice.mode === 'cardio') { bandeau.hidden = true; return; }
  const { groupe, nom, mode } = exercice;
  const record = meilleure(seriesDe(groupe, nom), mode);
  if (!record) { bandeau.hidden = true; return; }

  const essai = { poids: selecteurs.poids.valeur, reps: selecteurs.reps.valeur };
  const bat = note(essai, mode) > note(record, mode) + 1e-9;
  const un = (n) => n.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  let titre;
  let detail;
  if (mode === 'corps') {
    titre = bat ? 'Nouveau record si tu valides' : `Ton record : ${decrireSerie(record, mode)}`;
    detail = bat ? `${decrireSerie(essai, mode)}, contre ${decrireSerie(record, mode)}` : 'Le record se compte en reps';
  } else {
    const force = forceEstimee(essai.poids, essai.reps);
    const forceRecord = forceEstimee(record.poids, record.reps);
    titre = bat ? 'Nouveau record si tu valides' : `Force estimée ${un(enUnite(force))} ${UNITE}`;
    detail = bat ? `Force estimée ${un(enUnite(force))} ${UNITE}, contre ${un(enUnite(forceRecord))} ${UNITE}` : `Ton record : ${un(enUnite(forceRecord))} ${UNITE} (${decrireSerie(record, mode)})`;
  }
  bandeau.hidden = false;
  bandeau.classList.toggle('record', bat);
  $('directTitre').textContent = titre;
  $('directDetail').textContent = detail;
}

let enregistrementEnCours = false;
async function enregistrer() {
  if (!exercice || !selecteurs || enregistrementEnCours) return;
  const { groupe, nom, mode } = exercice;
  const serie = {
    id: Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    profil, groupe, exercice: nom,
    poids: mode === 'cardio' ? 0 : selecteurs.poids.valeur,
    reps: mode === 'cardio' ? 0 : selecteurs.reps.valeur,
    date: new Date().toISOString(),
  };
  if (mode === 'cardio') {
    ['duree', 'distance', 'vitesse', 'inclinaison'].forEach((champ) => { serie[champ] = selecteurs[champ].valeur; });
    if (!serie.duree && !serie.distance) { afficherMessage('Indique au moins une durée ou une distance'); return; }
  }
  const ancienRecord = mode === 'cardio' ? null : meilleure(seriesDe(groupe, nom), mode);
  const record = !!ancienRecord && note(serie, mode) > note(ancienRecord, mode) + 1e-9;
  // Rang de l'exercice avant la série (pour fêter une montée de rang)
  const contexte = mode === 'cardio' ? null : await contexteRangs().catch(() => null);
  const rangAvant = contexte ? rangExercice(groupe, nom, seriesDe(groupe, nom), contexte) : null;

  enregistrementEnCours = true;
  $('boutonEnregistrer').disabled = true;
  try {
    await ecrire('series', serie);
  } catch (e) {
    afficherMessage("La série n'a pas pu être enregistrée. Réessaie.", 3200);
    enregistrementEnCours = false;
    $('boutonEnregistrer').disabled = false;
    return;
  }
  const premiere = mesSeries.length === 0;
  mesSeries.unshift(serie);
  if (premiere) protegerDonnees();
  await noterSerie(serie).catch(() => { /* la série est enregistrée, seule la séance en cours n'est pas suivie */ });
  vibrer(record ? [30, 60, 30, 60, 140] : 12);
  afficherMessage(record ? `Nouveau record : ${decrireSerie(serie, mode)}` : `Série enregistrée : ${decrireSerie(serie, mode)}`, record ? 3200 : 2200);
  // Pour le minuteur de repos (étape 5) et le résumé de séance (étape 6)
  document.dispatchEvent(new CustomEvent('vmax:serie', { detail: { serie, record } }));

  const toutes = seriesDe(groupe, nom);
  afficherDerniereFois(toutes, mode);
  afficherSeriesDuJour(toutes, mode);
  mettreAJourDirect();
  enregistrementEnCours = false;
  $('boutonEnregistrer').disabled = false;

  // Montée de rang sur cet exercice (pas pour sa toute première série)
  if (rangAvant) {
    const rangApres = rangExercice(groupe, nom, toutes, contexte);
    if (rangApres && rangApres.index > rangAvant.index) montrerMontee(nom, rangAvant, rangApres);
  }
}

/* =========================================================
   BRANCHEMENTS (une seule fois au démarrage)
   ========================================================= */
export function brancherSeance(navigation) {
  allerA = navigation.allerA;

  $('listeGroupes').addEventListener('click', (e) => {
    const bouton = e.target.closest('[data-groupe]');
    if (!bouton) return;
    groupeChoisi = bouton.dataset.groupe;
    $('listeGroupes').querySelectorAll('[data-groupe]').forEach((b) => b.setAttribute('aria-pressed', String(b === bouton)));
    afficherExercicesDuGroupe(listeParGroupe(reglages).find((g) => g.groupe === groupeChoisi));
  });

  $('listeExercices').addEventListener('click', (e) => {
    const ligne = e.target.closest('[data-nom]');
    if (ligne) ouvrirExercice(ligne.dataset.groupe, ligne.dataset.nom, groupeChoisi);
  });

  $('boutonEnregistrer').addEventListener('click', enregistrer);

  // Toucher le conseil met le poids proposé sur la règle
  $('conseil').addEventListener('click', () => {
    if (selecteurs) selecteurs.poids.definir(Number($('conseil').dataset.poids), true);
  });

  // Supprimer une série du jour : un premier toucher demande confirmation
  $('seriesDuJour').addEventListener('click', async (e) => {
    const bouton = e.target.closest('[data-supprimer]');
    if (!bouton) return;
    if (bouton.dataset.confirmer !== 'oui') {
      bouton.dataset.confirmer = 'oui';
      bouton.textContent = 'Confirmer';
      bouton.classList.add('a-confirmer');
      setTimeout(() => {
        if (!bouton.isConnected) return;
        bouton.dataset.confirmer = '';
        bouton.textContent = 'Supprimer';
        bouton.classList.remove('a-confirmer');
      }, 3000);
      return;
    }
    const id = bouton.dataset.supprimer;
    try {
      await supprimer('series', id);
    } catch (err) {
      afficherMessage("La série n'a pas pu être supprimée");
      return;
    }
    mesSeries = mesSeries.filter((s) => s.id !== id);
    const toutes = seriesDe(exercice.groupe, exercice.nom);
    afficherDerniereFois(toutes, exercice.mode);
    afficherSeriesDuJour(toutes, exercice.mode);
    mettreAJourDirect();
    afficherMessage('Série supprimée');
  });
}
