/* =========================================================
   VMAX : écran Progrès (E5)
   ---------------------------------------------------------
   - Exercice suivi (liste des exercices où tu as des séries)
   - Mois par mois (‹ ›) ou « Tout »
   - Record, dernière série, nombre de séances
   - Graphique : un point par séance (ta meilleure série du jour),
     placé à sa vraie date, avec l'échelle des valeurs.
     Courbes : Poids, Reps ou Force estimée (cardio : Durée, Distance, Vitesse)
   - Les séries de la période, avec suppression
   - Objectif de l'exercice avec sa barre de progression
   - Calendrier de régularité : tes jours d'entraînement du mois
   ========================================================= */

import { LOCALE, t } from '../langue.js';
import { UNITE, enUnite, enKg } from '../unite.js';
import { lireTout, lireReglage, ecrire, supprimer } from '../donnees.js';
import { trouverExercice, GROUPES, cle } from '../exercices.js';
import { meilleure, forceEstimee, decrireSerie } from '../calculs.js';
import { afficherMessage, echapper, cleDuJour, jourLong, formatPoids, formatNombre, lireNombre, pluriel } from '../outils.js';

const $ = (id) => document.getElementById(id);
// Noms des mois et initiales des jours (lundi en premier), dans la langue de l'app
const MOIS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString(LOCALE, { month: 'long' }));
const JOURS = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE, { weekday: 'narrow' }));

/* Les courbes possibles selon le type d'exercice */
const COURBES = {
  charge: [['poids', 'Poids'], ['reps', 'Reps'], ['force', 'Force']],
  corps: [['reps', 'Reps'], ['poids', 'Lest']],
  cardio: [['duree', 'Durée'], ['distance', 'Distance'], ['vitesse', 'Vitesse']],
};

/* ---------- État ---------- */
let profil = 'p_main';
let mesSeries = [];          // séries du profil, de la plus ancienne à la plus récente
let perso = [];
let objectifs = [];
let choix = lireChoix();     // { cle: 'Groupe||Exercice', mois: 'AAAA-MM' ou 'tout', courbe }
let pointsAffiches = [];     // pour afficher le détail d'un point touché
let toutesLesSeriesVisibles = false;

function lireChoix() {
  try { return JSON.parse(sessionStorage.getItem('vmax_progres')) || {}; } catch (e) { return {}; }
}
function garderChoix() {
  try { sessionStorage.setItem('vmax_progres', JSON.stringify(choix)); } catch (e) { /* pas grave */ }
}

const moisActuel = () => cleDuJour().slice(0, 7);
function decalerMois(mois, n) {
  const [a, m] = mois.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
function nomMois(mois) {
  const [a, m] = mois.split('-').map(Number);
  const nom = MOIS[m - 1];
  return nom.charAt(0).toUpperCase() + nom.slice(1) + ' ' + a;
}

function modeDe(groupe, nom) {
  const e = trouverExercice(groupe, nom, perso);
  return e ? e.mode : 'charge';
}

/* =========================================================
   AFFICHAGE
   ========================================================= */
export async function afficherProgres() {
  profil = await lireReglage('profilActif');
  const [series, p, objs] = await Promise.all([lireTout('series'), lireReglage('exercicesPerso'), lireTout('objectifs')]);
  perso = p;
  mesSeries = series.filter((s) => s.profil === profil).sort((a, b) => (a.date < b.date ? -1 : 1));
  objectifs = objs.filter((o) => (o.profil || 'p_main') === profil);

  remplirListeExercices();
  if (!choix.mois) choix.mois = moisActuel();
  dessiner();
  dessinerCalendrier();
}

// La liste déroulante : les exercices où tu as des séries, rangés par groupe
function remplirListeExercices() {
  const compte = new Map();
  mesSeries.forEach((s) => { const k = cle(s.groupe, s.exercice); compte.set(k, (compte.get(k) || 0) + 1); });
  const vide = compte.size === 0;
  $('progresVide').hidden = !vide;
  $('progresContenu').hidden = vide;
  if (vide) return;

  // Par défaut : l'exercice de ta dernière série
  if (!choix.cle || !compte.has(choix.cle)) {
    const derniere = mesSeries[mesSeries.length - 1];
    choix.cle = cle(derniere.groupe, derniere.exercice);
    choix.courbe = null;
  }
  const groupes = [...GROUPES];
  [...compte.keys()].forEach((k) => { const g = k.split('||')[0]; if (!groupes.includes(g)) groupes.push(g); });
  $('progresExercice').innerHTML = groupes.map((g) => {
    const options = [...compte.keys()].filter((k) => k.startsWith(g + '||')).sort()
      .map((k) => `<option value="${echapper(k)}"${k === choix.cle ? ' selected' : ''}>${echapper(k.split('||')[1])} (${compte.get(k)})</option>`);
    return options.length ? `<optgroup label="${echapper(g)}">${options.join('')}</optgroup>` : '';
  }).join('');
  $('progresExerciceNom').textContent = choix.cle.split('||')[1];
}

function dessiner() {
  if (!choix.cle) return;
  const [groupe, nom] = choix.cle.split('||');
  const mode = modeDe(groupe, nom);
  const courbes = COURBES[mode] || COURBES.charge;
  if (!choix.courbe || !courbes.some(([id]) => id === choix.courbe)) choix.courbe = courbes[0][0];
  garderChoix();

  // Mois
  const tout = choix.mois === 'tout';
  $('progresMois').textContent = tout ? 'Tous les mois' : nomMois(choix.mois);
  $('moisSuivant').disabled = tout || choix.mois >= moisActuel();
  $('moisPrecedent').disabled = tout;
  $('moisTout').setAttribute('aria-pressed', String(tout));

  // Séries de l'exercice sur la période
  const series = mesSeries.filter((s) => s.groupe === groupe && s.exercice === nom && (tout || cleDuJour(s.date).slice(0, 7) === choix.mois));
  const jours = new Map();
  series.forEach((s) => { const j = cleDuJour(s.date); if (!jours.has(j)) jours.set(j, []); jours.get(j).push(s); });

  // Chiffres
  const toutesExercice = mesSeries.filter((s) => s.groupe === groupe && s.exercice === nom);
  const record = mode === 'cardio' ? meilleureCardio(toutesExercice) : meilleure(toutesExercice, mode);
  const derniere = toutesExercice[toutesExercice.length - 1];
  $('statRecord').textContent = record ? court(record, mode) : '—';
  $('statDerniere').textContent = derniere ? court(derniere, mode) : '—';
  $('statSeances').textContent = String(jours.size);

  // Choix de la courbe
  $('progresCourbes').innerHTML = courbes.map(([id, texte]) =>
    `<button type="button" role="radio" aria-checked="${id === choix.courbe}" data-courbe="${id}">${texte}</button>`).join('');

  // Un point par séance : la meilleure série du jour
  const points = [...jours.entries()].map(([jour, liste]) => {
    const top = mode === 'cardio' ? meilleureCardio(liste, choix.courbe) : meilleure(liste, mode);
    return { jour, serie: top, valeur: valeurDe(top, choix.courbe) };
  }).filter((p) => p.valeur != null);
  $('progresSansSerie').hidden = points.length > 0;
  $('progresSansSerie').textContent = tout ? 'Aucune série pour cet exercice.' : `Aucune série en ${nomMois(choix.mois).toLowerCase()} pour cet exercice.`;
  $('progresGraphique').hidden = !points.length;
  if (points.length) dessinerGraphique(points, mode, tout);
  $('progresPoint').textContent = '';

  dessinerListeSeries(series, mode);
  dessinerObjectif(groupe, nom, mode, toutesExercice);
}

// Cardio : la plus longue distance (ou durée, ou vitesse) de la liste
function meilleureCardio(liste, courbe = 'distance') {
  let top = null;
  liste.forEach((s) => { if (!top || (valeurDe(s, courbe) || 0) > (valeurDe(top, courbe) || 0)) top = s; });
  if (top && !valeurDe(top, courbe) && courbe === 'distance') return meilleureCardio(liste, 'duree');
  return top;
}

function valeurDe(s, courbe) {
  switch (courbe) {
    case 'poids': return enUnite(s.poids);
    case 'reps': return s.reps;
    case 'force': return Math.round(enUnite(forceEstimee(s.poids, s.reps)) * 10) / 10;
    case 'duree': return s.duree || null;
    case 'distance': return s.distance || null;
    case 'vitesse': return s.vitesse || null;
    default: return null;
  }
}

function texteValeur(v, courbe) {
  switch (courbe) {
    case 'poids': case 'force': return `${formatNombre(v)} ${UNITE}`; // v est déjà dans l'unité choisie
    case 'reps': return `${v} reps`;
    case 'duree': return `${formatNombre(v, 1)} min`;
    case 'distance': return `${formatNombre(v)} km`;
    case 'vitesse': return `${formatNombre(v, 1)} km/h`;
    default: return String(v);
  }
}

// Version courte pour les chiffres du haut : « 82,5 × 8 », « 12 reps », « 25 min »
function court(s, mode) {
  if (mode === 'cardio') return s.distance ? `${formatNombre(s.distance)} km` : s.duree ? `${formatNombre(s.duree, 1)} min` : '—';
  if (mode === 'corps') return s.poids > 0 ? `${s.reps} + ${formatPoids(s.poids)} ${UNITE}` : `${s.reps} reps`;
  return `${formatPoids(s.poids)} × ${s.reps}`;
}

/* ---------- Graphique (SVG dessiné à la main, sans bibliothèque) ---------- */
const L = 320, H = 180, GAUCHE = 40, DROITE = 14, HAUT = 16, BAS = 28;

// Graduations « rondes » pour l'échelle des valeurs
function echelle(min, max) {
  if (min === max) { min -= 1; max += 1; }
  const brut = (max - min) / 3;
  const pas = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((p) => p >= brut) || 1000;
  const bas = Math.max(0, Math.floor(min / pas) * pas);
  const haut = Math.ceil(max / pas) * pas;
  const graduations = [];
  for (let v = bas; v <= haut + 1e-9; v += pas) graduations.push(Math.round(v * 100) / 100);
  return { bas, haut: haut === bas ? bas + pas : haut, graduations };
}

function dessinerGraphique(points, mode, tout) {
  pointsAffiches = points;
  const temps = points.map((p) => new Date(p.jour + 'T12:00:00').getTime());
  // Domaine des dates : le mois choisi, ou de la première à la dernière séance
  let debut;
  let fin;
  if (tout) {
    debut = temps[0]; fin = temps[temps.length - 1];
  } else {
    const [a, m] = choix.mois.split('-').map(Number);
    debut = new Date(a, m - 1, 1, 12).getTime();
    fin = new Date(a, m, 0, 12).getTime();
  }
  const largeur = L - GAUCHE - DROITE;
  const x = (t) => (fin === debut ? GAUCHE + largeur / 2 : GAUCHE + ((t - debut) / (fin - debut)) * largeur);

  const valeurs = points.map((p) => p.valeur);
  const { bas, haut, graduations } = echelle(Math.min(...valeurs), Math.max(...valeurs));
  const hauteur = H - HAUT - BAS;
  const y = (v) => HAUT + hauteur - ((v - bas) / (haut - bas)) * hauteur;

  const grille = graduations.map((g) => `<line class="grille" x1="${GAUCHE}" y1="${y(g).toFixed(1)}" x2="${L - DROITE}" y2="${y(g).toFixed(1)}"/>
    <text class="axe" x="${GAUCHE - 6}" y="${(y(g) + 4).toFixed(1)}" text-anchor="end">${formatNombre(g, 1)}</text>`).join('');

  const coords = points.map((p, i) => [x(temps[i]), y(p.valeur)]);
  const ligne = coords.map(([cx, cy], i) => `${i ? 'L' : 'M'}${cx.toFixed(1)} ${cy.toFixed(1)}`).join(' ');
  const aire = points.length > 1
    ? `<path class="aire" d="${ligne} L${coords[coords.length - 1][0].toFixed(1)} ${(HAUT + hauteur).toFixed(1)} L${coords[0][0].toFixed(1)} ${(HAUT + hauteur).toFixed(1)} Z"/>` : '';
  const dernier = coords.length - 1;
  const ronds = coords.map(([cx, cy], i) => `<circle class="point${i === dernier ? ' dernier' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i === dernier ? 6 : 4}"/>`).join('');
  // Zones de toucher plus grandes que les points
  const zones = coords.map(([cx, cy], i) => `<circle class="zone-point" data-point="${i}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="16"/>`).join('');
  const [dx, dy] = coords[dernier];
  const etiquette = `<text class="valeur-derniere" x="${Math.min(dx, L - DROITE).toFixed(1)}" y="${Math.max(12, dy - 11).toFixed(1)}" text-anchor="${dx > L - 60 ? 'end' : 'middle'}">${formatNombre(valeurs[dernier], 1)}</text>`;

  // Dates en bas : début, deux repères au milieu, fin
  const dates = [0, 1 / 3, 2 / 3, 1].map((part) => {
    const t = debut + part * (fin - debut);
    const d = new Date(t);
    const bord = part === 0 || part === 1;
    const texte = bord ? d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }) : String(d.getDate());
    const ancre = part === 0 ? 'start' : part === 1 ? 'end' : 'middle';
    return fin === debut && !bord ? '' : `<text class="axe" x="${(GAUCHE + part * largeur).toFixed(1)}" y="${H - 8}" text-anchor="${ancre}">${texte}</text>`;
  }).join('');

  const courbe = (COURBES[mode] || COURBES.charge).find(([id]) => id === choix.courbe)[1];
  const premier = points[0];
  // « le mardi 3 nov. », mais « aujourd'hui » et « hier » sans « le »
  const leJour = (jour) => { const j = jourLong(jour + 'T12:00:00'); return j === t("aujourd'hui") || j === t('hier') ? j : 'le ' + j; };
  const resume = `${courbe} de ta meilleure série par séance : ${points.length} séance${points.length > 1 ? 's' : ''}, de ${texteValeur(premier.valeur, choix.courbe)} ${leJour(premier.jour)} à ${texteValeur(valeurs[dernier], choix.courbe)} ${leJour(points[dernier].jour)}`;
  $('progresGraphique').innerHTML = `<svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${echapper(resume)}">${grille}${aire}<path class="trait-courbe" d="${ligne}"/>${ronds}${etiquette}${dates}${zones}</svg>`;
}

/* ---------- Séries de la période ---------- */
function dessinerListeSeries(series, mode) {
  const recentes = [...series].reverse();
  const visibles = toutesLesSeriesVisibles ? recentes : recentes.slice(0, 8);
  $('progresBlocSeries').hidden = !recentes.length;
  $('progresSeries').innerHTML = visibles.map((s) => {
    const heure = new Date(s.date).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
    return `<div class="ligne">
      <span class="ligne-texte"><span class="ligne-titre nombre">${echapper(decrireSerie(s, mode))}</span><span class="ligne-sous-titre">${echapper(jourLong(s.date))} · ${heure}</span></span>
      <button class="lien-supprimer" type="button" data-supprimer="${echapper(s.id)}">Supprimer</button>
    </div>`;
  }).join('');
  const reste = recentes.length - visibles.length;
  $('progresVoirTout').hidden = reste <= 0;
  $('progresVoirTout').textContent = `Voir les ${recentes.length} séries`;
}

/* ---------- Objectif ---------- */
function dessinerObjectif(groupe, nom, mode, toutesExercice) {
  const objectif = objectifs.find((o) => o.groupe === groupe && o.exercice === nom);
  const possible = mode !== 'cardio';
  $('progresBlocObjectif').hidden = !possible;
  if (!possible) return;
  $('objectifFormulaire').hidden = true;
  $('objectifCarte').hidden = !objectif;
  $('objectifAjouter').hidden = !!objectif;
  if (!objectif) return;

  // Ce qui compte : le poids le plus lourd soulevé (ou le plus de reps au poids du corps)
  const enReps = mode === 'corps';
  const actuel = toutesExercice.reduce((m, s) => Math.max(m, enReps ? s.reps : s.poids), 0);
  const part = Math.min(1, actuel / objectif.cible);
  const unite = (v) => (enReps ? `${v} reps` : `${formatNombre(enUnite(v), 1)} ${UNITE}`);
  $('objectifTitre').textContent = `Objectif : ${enReps ? objectif.cible + ' reps' : formatNombre(enUnite(objectif.cible), 1) + ' ' + UNITE}`;
  $('objectifEcheance').textContent = `${nom} · ${objectif.echeance ? "d'ici " + nomMois(objectif.echeance).toLowerCase() : 'sans date limite'}`;
  $('objectifBarre').style.width = (part * 100).toFixed(1) + '%';
  $('objectifCarte').classList.toggle('atteint', part >= 1);
  $('objectifActuel').textContent = `${enReps ? actuel : formatNombre(enUnite(actuel), 1)} / ${unite(objectif.cible)}`;
  $('objectifReste').textContent = part >= 1 ? 'Objectif atteint' : `Encore ${unite(Math.round((objectif.cible - actuel) * 100) / 100)}`;
}

function ouvrirFormulaireObjectif() {
  const [groupe, nom] = choix.cle.split('||');
  const mode = modeDe(groupe, nom);
  const objectif = objectifs.find((o) => o.groupe === groupe && o.exercice === nom);
  $('objectifUnite').textContent = mode === 'corps' ? 'reps' : UNITE;
  $('objectifCibleNom').textContent = mode === 'corps' ? 'Nombre de reps à atteindre' : 'Poids à soulever';
  $('objectifCible').value = objectif ? String(mode === 'corps' ? objectif.cible : Math.round(enUnite(objectif.cible) * 10) / 10).replace('.', ',') : '';
  $('objectifDate').value = objectif ? objectif.echeance || '' : '';
  $('objectifDate').min = moisActuel();
  $('objectifSupprimer').hidden = !objectif;
  $('objectifFormulaire').hidden = false;
  $('objectifCarte').hidden = true;
  $('objectifAjouter').hidden = true;
  $('objectifCible').focus();
}

/* ---------- Calendrier de régularité ---------- */
function dessinerCalendrier() {
  const mois = choix.mois === 'tout' || !choix.mois ? moisActuel() : choix.mois;
  const [a, m] = mois.split('-').map(Number);
  const premier = new Date(a, m - 1, 1);
  const nbJours = new Date(a, m, 0).getDate();
  const decalage = (premier.getDay() + 6) % 7; // lundi en premier
  const joursEntraines = new Set(mesSeries.filter((s) => cleDuJour(s.date).slice(0, 7) === mois).map((s) => cleDuJour(s.date)));
  const aujourdhui = cleDuJour();

  let cases = JOURS.map((j) => `<span class="cal-tete" aria-hidden="true">${j}</span>`).join('');
  for (let i = 0; i < decalage; i++) cases += '<span class="cal-jour hors-mois" aria-hidden="true"></span>';
  for (let j = 1; j <= nbJours; j++) {
    const cleJour = `${mois}-${String(j).padStart(2, '0')}`;
    const fait = joursEntraines.has(cleJour);
    const classes = ['cal-jour', fait ? 'fait' : '', cleJour === aujourdhui ? 'aujourdhui' : ''].join(' ').trim();
    cases += `<span class="${classes}"${fait ? ' aria-label="' + j + ', entraînement"' : ''}>${j}</span>`;
  }
  $('progresCalendrierTitre').textContent = nomMois(mois);
  $('progresCalendrier').innerHTML = cases;

  // Séances par semaine : sur les semaines déjà passées du mois
  const fin = mois === moisActuel() ? new Date().getDate() : nbJours;
  const semaines = Math.max(1, fin / 7);
  const parSemaine = joursEntraines.size / semaines;
  $('progresRegularite').textContent = `${pluriel(joursEntraines.size, 'séance')} ${mois === moisActuel() ? 'ce mois-ci' : 'ce mois-là'} · ${formatNombre(parSemaine, 1)} par semaine en moyenne`;
}

/* =========================================================
   BRANCHEMENTS
   ========================================================= */
export function brancherProgres() {
  $('progresExercice').addEventListener('change', () => {
    choix.cle = $('progresExercice').value;
    choix.courbe = null;
    toutesLesSeriesVisibles = false;
    $('progresExerciceNom').textContent = choix.cle.split('||')[1];
    dessiner();
  });
  $('moisPrecedent').addEventListener('click', () => { choix.mois = decalerMois(choix.mois, -1); dessiner(); dessinerCalendrier(); });
  $('moisSuivant').addEventListener('click', () => { if (choix.mois < moisActuel()) { choix.mois = decalerMois(choix.mois, 1); dessiner(); dessinerCalendrier(); } });
  $('moisTout').addEventListener('click', () => { choix.mois = choix.mois === 'tout' ? moisActuel() : 'tout'; dessiner(); dessinerCalendrier(); });
  $('progresCourbes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-courbe]');
    if (!b) return;
    choix.courbe = b.dataset.courbe;
    dessiner();
  });

  // Toucher un point : son détail sous le graphique
  $('progresGraphique').addEventListener('click', (e) => {
    const zone = e.target.closest('[data-point]');
    if (!zone) return;
    const p = pointsAffiches[Number(zone.dataset.point)];
    const [groupe, nom] = choix.cle.split('||');
    $('progresPoint').textContent = `${jourLong(p.serie.date)} : ${decrireSerie(p.serie, modeDe(groupe, nom))}`;
  });

  $('progresVoirTout').addEventListener('click', () => { toutesLesSeriesVisibles = true; dessiner(); });

  // Supprimer une série : un second toucher confirme
  $('progresSeries').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-supprimer]');
    if (!b) return;
    if (b.dataset.confirmer !== 'oui') {
      b.dataset.confirmer = 'oui';
      b.textContent = 'Confirmer';
      b.classList.add('a-confirmer');
      setTimeout(() => { if (b.isConnected) { b.dataset.confirmer = ''; b.textContent = 'Supprimer'; b.classList.remove('a-confirmer'); } }, 3000);
      return;
    }
    await supprimer('series', b.dataset.supprimer);
    afficherMessage('Série supprimée');
    afficherProgres();
  });

  // Objectif
  $('objectifAjouter').addEventListener('click', ouvrirFormulaireObjectif);
  $('objectifModifier').addEventListener('click', ouvrirFormulaireObjectif);
  $('objectifAnnuler').addEventListener('click', () => dessiner());
  $('objectifEnregistrer').addEventListener('click', async () => {
    const cible = lireNombre($('objectifCible').value);
    if (!Number.isFinite(cible) || cible <= 0) { afficherMessage("Indique l'objectif à atteindre"); return; }
    const [groupe, nom] = choix.cle.split('||');
    const existant = objectifs.find((o) => o.groupe === groupe && o.exercice === nom);
    await ecrire('objectifs', {
      id: existant ? existant.id : 'obj_' + Date.now(),
      profil, groupe, exercice: nom, cible: modeDe(groupe, nom) === 'corps' ? cible : enKg(cible),
      echeance: $('objectifDate').value || null,
      creeLe: existant ? existant.creeLe : new Date().toISOString(),
    });
    afficherMessage('Objectif enregistré');
    afficherProgres();
  });
  $('objectifSupprimer').addEventListener('click', async () => {
    const b = $('objectifSupprimer');
    if (b.dataset.confirmer !== 'oui') {
      b.dataset.confirmer = 'oui';
      b.textContent = 'Touche encore pour supprimer';
      setTimeout(() => { b.dataset.confirmer = ''; b.textContent = "Supprimer l'objectif"; }, 3000);
      return;
    }
    const [groupe, nom] = choix.cle.split('||');
    const existant = objectifs.find((o) => o.groupe === groupe && o.exercice === nom);
    if (existant) await supprimer('objectifs', existant.id);
    b.dataset.confirmer = '';
    b.textContent = "Supprimer l'objectif";
    afficherMessage('Objectif supprimé');
    afficherProgres();
  });
}
