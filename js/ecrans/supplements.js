/* =========================================================
   VMAX : écran Suppléments (E8)
   ---------------------------------------------------------
   - Les compléments du jour, rangés par moment (matin, avant la séance, soir)
   - L'anneau : cochés / total, vert quand tout est coché
   - Jours d'affilée : les jours complets qui se suivent jusqu'à aujourd'hui
   - Le mois : jours complets en vert
   - « Modifier la liste » : ajouter, retirer, changer le moment
   Un jour est « complet » quand tous les compléments de la liste actuelle sont cochés.
   ========================================================= */

import { LOCALE, t } from '../langue.js';
import { lireTout, lire, ecrire, ecrireTout, lireReglage, ecrireReglage } from '../donnees.js';
import { afficherMessage, echapper, cleDuJour, pluriel } from '../outils.js';

const $ = (id) => document.getElementById(id);
const MOMENTS = [['matin', 'Matin'], ['seance', 'Avant la séance'], ['soir', 'Soir']];
const CIRCONFERENCE = 2 * Math.PI * 52;
// Noms des mois et initiales des jours (lundi en premier), dans la langue de l'app
const MOIS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString(LOCALE, { month: 'long' }));
const JOURS = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE, { weekday: 'narrow' }));
const COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let profil = 'p_main';
let liste = [];
let moments = {};
let enModification = false;

// Moment par défaut d'un complément : « soir » si son nom le dit, sinon le matin
function momentDe(nom) {
  return moments[nom] || (/soir/i.test(nom) ? 'soir' : 'matin');
}

const cleJour = (jour) => `${profil}|${jour}`;
// Un jour est complet quand tout ce qui était prévu ce jour-là est coché :
// aujourd'hui, la liste actuelle ; un jour passé, la liste gardée ce jour-là
// (sinon la liste actuelle, pour les jours importés de l'ancienne app)
function complet(jour, fiche) {
  const prevus = jour === cleDuJour() || !fiche || !fiche.prevus ? liste : fiche.prevus;
  return prevus.length > 0 && !!fiche && prevus.every((nom) => fiche.coches[nom]);
}

/* =========================================================
   AFFICHAGE
   ========================================================= */
export async function afficherSupplements() {
  [profil, liste, moments] = await Promise.all([lireReglage('profilActif'), lireReglage('listeComplements'), lireReglage('momentsComplements')]);
  const jours = (await lireTout('complements')).filter((c) => c.profil === profil);
  const parJour = new Map(jours.map((c) => [c.jour, c]));
  const aujourdhui = cleDuJour();
  const coches = (parJour.get(aujourdhui) || { coches: {} }).coches;

  // Anneau
  const faits = liste.filter((nom) => coches[nom]).length;
  const part = liste.length ? faits / liste.length : 0;
  $('anneauComplements').style.strokeDashoffset = (CIRCONFERENCE * (1 - part)).toFixed(1);
  $('anneauComplements').classList.toggle('complet', part >= 1);
  $('compteComplements').textContent = `${faits}/${liste.length}`;
  $('complementsMessage').textContent = !liste.length ? 'Ajoute tes compléments avec « Modifier la liste ».'
    : part >= 1 ? 'Tout est coché pour aujourd\'hui.' : "L'anneau passe au vert quand tout est coché.";

  // Jours d'affilée (aujourd'hui compte s'il est complet ; sinon on part d'hier)
  let serie = 0;
  const d = new Date();
  if (!complet(aujourdhui, parJour.get(aujourdhui))) d.setDate(d.getDate() - 1);
  while (complet(cleDuJour(d), parJour.get(cleDuJour(d)))) { serie++; d.setDate(d.getDate() - 1); }
  $('serieComplements').hidden = serie === 0;
  $('serieComplementsTexte').textContent = `${pluriel(serie, "jour d'affilée", "jours d'affilée")}`;

  // Liste du jour, par moment
  $('complementsJour').innerHTML = MOMENTS.map(([id, titre]) => {
    const noms = liste.filter((nom) => momentDe(nom) === id);
    if (!noms.length) return '';
    return `<div class="etiquette">${titre}</div><div class="carte">${noms.map((nom) => `
      <button class="ligne ligne-complement" type="button" role="checkbox" aria-checked="${!!coches[nom]}" data-complement="${echapper(nom)}">
        <span class="ligne-titre">${echapper(nom)}</span><span class="coche${coches[nom] ? ' faite' : ''}" aria-hidden="true">${coches[nom] ? COCHE : ''}</span>
      </button>`).join('')}</div>`;
  }).join('');

  dessinerModification();
  dessinerMois(parJour);
}

function dessinerMois(parJour) {
  const maintenant = new Date();
  const a = maintenant.getFullYear();
  const m = maintenant.getMonth();
  const nbJours = new Date(a, m + 1, 0).getDate();
  const decalage = (new Date(a, m, 1).getDay() + 6) % 7;
  const aujourdhui = cleDuJour();
  let cases = JOURS.map((j) => `<span class="cal-tete" aria-hidden="true">${j}</span>`).join('');
  for (let i = 0; i < decalage; i++) cases += '<span class="cal-jour hors-mois" aria-hidden="true"></span>';
  let complets = 0;
  for (let j = 1; j <= nbJours; j++) {
    const jour = `${a}-${String(m + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
    const fiche = parJour.get(jour);
    const estComplet = complet(jour, fiche);
    if (estComplet) complets++;
    const partiel = !estComplet && fiche && Object.keys(fiche.coches).length > 0;
    const classes = ['cal-jour', estComplet ? 'complet' : partiel ? 'partiel' : '', jour === aujourdhui ? 'aujourdhui' : ''].join(' ').trim();
    cases += `<span class="${classes}"${estComplet ? ` aria-label="${j}, tout coché"` : ''}>${j}</span>`;
  }
  $('complementsMoisTitre').textContent = MOIS[m].charAt(0).toUpperCase() + MOIS[m].slice(1);
  $('complementsMois').innerHTML = cases;
  $('complementsMoisInfos').textContent = `${pluriel(complets, 'jour complet', 'jours complets')} ce mois-ci`;
}

/* ---------- Modifier la liste ---------- */
function dessinerModification() {
  $('complementsModifier').textContent = enModification ? 'Terminé' : 'Modifier la liste';
  $('complementsEdition').hidden = !enModification;
  if (!enModification) return;
  $('complementsEditionListe').innerHTML = liste.map((nom) => `
    <div class="ligne ligne-edition-complement">
      <span class="ligne-titre">${echapper(nom)}</span>
      <span class="edition-actions">
        <select data-moment="${echapper(nom)}" aria-label="Moment pour ${echapper(nom)}">${MOMENTS.map(([id, titre]) => `<option value="${id}"${momentDe(nom) === id ? ' selected' : ''}>${titre}</option>`).join('')}</select>
        <button type="button" data-retirer="${echapper(nom)}" aria-label="Retirer ${echapper(nom)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </span>
    </div>`).join('');
}

// Avant de changer la liste : les jours passés gardent la liste d'avant,
// pour que leurs jours complets ne soient pas effacés
async function figerHistorique() {
  const aujourdhui = cleDuJour();
  const aFiger = (await lireTout('complements'))
    .filter((c) => c.profil === profil && c.jour !== aujourdhui && !c.prevus)
    .map((c) => ({ ...c, prevus: [...liste] }));
  if (aFiger.length) await ecrireTout('complements', aFiger);
}

/* =========================================================
   BRANCHEMENTS
   ========================================================= */
export function brancherSupplements() {
  // Cocher / décocher un complément du jour
  $('complementsJour').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-complement]');
    if (!b) return;
    const jour = cleDuJour();
    const existant = (await lire('complements', cleJour(jour))) || { cle: cleJour(jour), profil, jour, coches: {} };
    const nom = b.dataset.complement;
    if (existant.coches[nom]) delete existant.coches[nom];
    else existant.coches[nom] = true;
    existant.prevus = [...liste]; // la liste prévue ce jour-là, pour les jours d'affilée
    await ecrire('complements', existant);
    const toutFait = complet(jour, existant);
    await afficherSupplements();
    if (toutFait && existant.coches[nom]) afficherMessage('Tous tes compléments sont pris');
  });

  $('complementsModifier').addEventListener('click', () => { enModification = !enModification; dessinerModification(); });

  $('complementsEditionListe').addEventListener('change', async (e) => {
    const choix = e.target.closest('[data-moment]');
    if (!choix) return;
    moments = { ...moments, [choix.dataset.moment]: choix.value };
    await ecrireReglage('momentsComplements', moments);
    afficherSupplements();
  });
  $('complementsEditionListe').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-retirer]');
    if (!b) return;
    await figerHistorique();
    liste = liste.filter((nom) => nom !== b.dataset.retirer);
    await ecrireReglage('listeComplements', liste);
    afficherMessage(`${b.dataset.retirer} retiré`);
    afficherSupplements();
  });
  $('complementsAjouter').addEventListener('click', async () => {
    const nom = $('complementsNouveau').value.trim();
    if (!nom) return;
    if (liste.includes(nom)) { afficherMessage('Ce complément est déjà dans la liste'); return; }
    await figerHistorique();
    liste = [...liste, nom];
    moments = { ...moments, [nom]: $('complementsNouveauMoment').value };
    await Promise.all([ecrireReglage('listeComplements', liste), ecrireReglage('momentsComplements', moments)]);
    $('complementsNouveau').value = '';
    afficherSupplements();
  });
  $('complementsNouveau').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('complementsAjouter').click(); });
}
