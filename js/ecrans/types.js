/* =========================================================
   VMAX : séances types
   ---------------------------------------------------------
   - En haut de Séance : la séance en cours (Reprendre / Terminer)
     et tes séances types (Démarrer, Modifier, Nouvelle séance type)
   - #seance-type (E3) : la liste des exercices de la séance, cochés au fur
     et à mesure, avec la dernière fois et le conseil « Essaie +2,5 kg »
   - #modele : créer ou modifier une séance type
   ========================================================= */

import { lireTout, lireReglage } from '../donnees.js';
import { listeParGroupe, trouverExercice } from '../exercices.js';
import { meilleure, decrireSerie, conseilProgression, formatDuree } from '../calculs.js';
import { afficherMessage, echapper, jourCourt, cleDuJour, formatPoids, pluriel } from '../outils.js';
import { UNITE } from '../unite.js';
import {
  seanceEnCours, demarrerSeanceType, seriesDeLaSeance, seancesTypes,
  enregistrerSeanceType, supprimerSeanceType, terminerSeance,
} from '../seances.js';
import { ouvrirExercice } from './seance.js';
import { PROGRAMMES } from '../programmes.js';
import { montrerResume } from './resume.js';

const $ = (id) => document.getElementById(id);
const CHEVRON = '<svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const FLECHE_HAUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
const CRAYON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';

let allerA = () => {};
let profil = 'p_main';
let seance = null;        // la séance en cours
let types = [];           // les séances types du profil

async function chargerBase() {
  profil = await lireReglage('profilActif');
  [seance, types] = await Promise.all([seanceEnCours(profil), seancesTypes(profil)]);
}

/* =========================================================
   EN HAUT DE L'ÉCRAN SÉANCE
   ========================================================= */
export async function afficherAccueilTypes() {
  await chargerBase();
  const series = (await lireTout('series')).filter((s) => s.profil === profil);

  // Séance en cours
  const bloc = $('seanceActive');
  const faites = seance ? seriesDeLaSeance(seance, series) : [];
  bloc.hidden = !seance || (!seance.typeId && !faites.length);
  if (!bloc.hidden) {
    const duree = formatDuree(Date.now() - new Date(seance.debut));
    if (seance.typeId) {
      const finis = seance.exercices.filter((e) => faites.some((s) => s.groupe === e.groupe && s.exercice === e.nom)).length;
      $('seanceActiveTitre').textContent = seance.nom;
      $('seanceActiveDetail').textContent = `${finis} exercice${finis > 1 ? 's' : ''} sur ${seance.exercices.length} · ${duree}`;
      $('seanceActiveBouton').textContent = 'Reprendre';
    } else {
      $('seanceActiveTitre').textContent = 'Séance en cours';
      $('seanceActiveDetail').textContent = `${pluriel(faites.length, 'série')} · ${duree}`;
      $('seanceActiveBouton').textContent = 'Terminer';
    }
  }

  // Séances types
  $('listeTypes').innerHTML = types.map((t) => {
    const quand = t.derniereFois ? jourCourt(t.derniereFois) : 'jamais faite';
    const active = seance && seance.typeId === t.id;
    return `<div class="type-carte">
      <button class="type-modifier" type="button" data-modifier="${echapper(t.id)}" aria-label="Modifier ${echapper(t.nom)}">${CRAYON}</button>
      <span class="type-nom">${echapper(t.nom)}</span>
      <span class="type-infos">${pluriel(t.exercices.length, 'exercice')} · ${echapper(quand)}</span>
      <button class="type-demarrer" type="button" data-demarrer="${echapper(t.id)}">${active ? 'Reprendre' : 'Démarrer'}</button>
    </div>`;
  }).join('') + `<button class="type-nouveau" type="button" id="typeNouveau"><span aria-hidden="true">+</span>Nouvelle séance type</button>`;

  // Programmes tout faits : « Ajouté » quand toutes leurs séances sont déjà dans les séances types
  $('listeProgrammes').innerHTML = PROGRAMMES.map((p) => {
    const ajoute = p.seances.every((s) => types.some((t) => t.nom === s.nom));
    return `<div class="ligne programme-ligne">
      <span class="ligne-texte"><span class="ligne-titre">${echapper(p.nom)}</span><span class="ligne-sous-titre">${echapper(p.detail)}</span></span>
      <button class="mini-bouton" type="button" data-programme="${echapper(p.id)}"${ajoute ? ' disabled' : ''}>${ajoute ? 'Ajouté' : 'Ajouter'}</button>
    </div>`;
  }).join('');
}

/* =========================================================
   E3 : SÉANCE TYPE EN COURS (#seance-type)
   ========================================================= */
export function titreSeanceType() { return seance && seance.nom ? seance.nom : 'Séance type'; }

export async function afficherSeanceType() {
  await chargerBase();
  if (!seance || !seance.typeId) { allerA('seance'); return; }
  // Le titre n'est connu qu'une fois la séance chargée
  $('titre').textContent = seance.nom;
  document.title = `${seance.nom} · VMAX`;
  const [toutes, perso] = await Promise.all([lireTout('series'), lireReglage('exercicesPerso')]);
  const mesSeries = toutes.filter((s) => s.profil === profil).sort((a, b) => (a.date < b.date ? 1 : -1));
  const faites = seriesDeLaSeance(seance, mesSeries);
  const aujourdhui = cleDuJour();

  let courantTrouve = false;
  let finis = 0;
  const lignes = seance.exercices.map((e) => {
    const infos = trouverExercice(e.groupe, e.nom, perso) || { mode: 'charge' };
    const mode = infos.mode;
    const dansSeance = faites.filter((s) => s.groupe === e.groupe && s.exercice === e.nom);
    const fait = dansSeance.length > 0;
    if (fait) finis++;
    const courant = !fait && !courantTrouve;
    if (courant) courantTrouve = true;

    let sousTitre;
    let conseil = '';
    if (fait) {
      const top = meilleure(dansSeance, mode) || dansSeance[0];
      sousTitre = `${pluriel(dansSeance.length, 'série')} · ${dansSeance.length > 1 ? 'meilleure ' : ''}${decrireSerie(top, mode)}`;
    } else {
      const avant = mesSeries.filter((s) => s.groupe === e.groupe && s.exercice === e.nom && cleDuJour(s.date) !== aujourdhui);
      if (avant.length) {
        const jour = cleDuJour(avant[0].date);
        const derniere = avant.filter((s) => cleDuJour(s.date) === jour);
        const top = mode === 'cardio' ? derniere[0] : meilleure(derniere, mode);
        sousTitre = `Dernière fois : ${decrireSerie(top, mode)} · ${jourCourt(top.date)}`;
        const poids = conseilProgression(avant, mode);
        if (poids != null) conseil = `<span class="conseil-petit">${FLECHE_HAUT}Essaie ${formatPoids(poids)} ${UNITE}</span>`;
      } else {
        sousTitre = 'Pas encore fait';
      }
    }
    const coche = `<span class="coche${fait ? ' faite' : courant ? ' courante' : ''}" aria-hidden="true">${fait ? COCHE : ''}</span>`;
    const fin = courant ? '<span class="mini-bouton">Remplir</span>' : CHEVRON;
    const etat = fait ? 'fait' : courant ? 'à faire maintenant' : 'à faire';
    return `<button class="ligne ligne-type${courant ? ' en-cours' : ''}" type="button" data-groupe="${echapper(e.groupe)}" data-nom="${echapper(e.nom)}" aria-label="${echapper(e.nom)}, ${etat}">
      <span class="ligne-gauche">${coche}<span class="ligne-texte"><span class="ligne-titre">${echapper(e.nom)}</span><span class="ligne-sous-titre nombre">${echapper(sousTitre)}</span>${conseil}</span></span>${fin}</button>`;
  });
  $('typeExercices').innerHTML = lignes.join('');

  // Exercices faits en plus de la séance type
  const enPlus = [];
  faites.forEach((s) => {
    if (seance.exercices.some((e) => e.groupe === s.groupe && e.nom === s.exercice)) return;
    if (!enPlus.some((e) => e.groupe === s.groupe && e.nom === s.exercice)) enPlus.push({ groupe: s.groupe, nom: s.exercice });
  });
  $('typeBlocEnPlus').hidden = !enPlus.length;
  $('typeEnPlus').innerHTML = enPlus.map((e) => {
    const n = faites.filter((s) => s.groupe === e.groupe && s.exercice === e.nom).length;
    return `<button class="ligne ligne-type" type="button" data-groupe="${echapper(e.groupe)}" data-nom="${echapper(e.nom)}">
      <span class="ligne-gauche"><span class="coche faite" aria-hidden="true">${COCHE}</span><span class="ligne-texte"><span class="ligne-titre">${echapper(e.nom)}</span><span class="ligne-sous-titre">${pluriel(n, 'série')}</span></span></span>${CHEVRON}</button>`;
  }).join('');

  const total = seance.exercices.length;
  $('typeAvancement').textContent = `${finis} exercice${finis > 1 ? 's' : ''} sur ${total} · ${formatDuree(Date.now() - new Date(seance.debut))}`;
  $('typeBarre').style.width = (total ? (finis / total) * 100 : 0) + '%';
}

async function terminer() {
  const resume = await terminerSeance(profil);
  if (!resume) {
    afficherMessage('Séance arrêtée : aucune série enregistrée');
    allerA('seance');
    return;
  }
  montrerResume(resume);
}

/* =========================================================
   CRÉER OU MODIFIER UNE SÉANCE TYPE (#modele)
   ========================================================= */
let modele = { id: null, nom: '', exercices: [] };
let groupeModele = null;
let catalogue = [];

export function titreModele() { return modele.id ? 'Modifier la séance' : 'Nouvelle séance type'; }

function ouvrirModele(type) {
  modele = type
    ? { id: type.id, nom: type.nom, exercices: type.exercices.map((e) => ({ ...e })) }
    : { id: null, nom: '', exercices: [] };
  groupeModele = null;
  try { sessionStorage.setItem('vmax_modele', JSON.stringify(modele)); } catch (e) { /* pas grave */ }
  allerA('modele');
}

export async function afficherModele() {
  try { const garde = JSON.parse(sessionStorage.getItem('vmax_modele')); if (garde) modele = garde; } catch (e) { /* pas grave */ }
  const [perso, masques] = await Promise.all([lireReglage('exercicesPerso'), lireReglage('exercicesMasques')]);
  catalogue = listeParGroupe({ exercicesPerso: perso, exercicesMasques: masques });
  if (!groupeModele) groupeModele = catalogue[0].groupe;
  $('modeleNom').value = modele.nom;
  $('modeleSupprimer').hidden = !modele.id;
  dessinerModele();
}

function garderModele() {
  try { sessionStorage.setItem('vmax_modele', JSON.stringify(modele)); } catch (e) { /* pas grave */ }
}

function dessinerModele() {
  const n = modele.exercices.length;
  $('modeleCompte').textContent = n ? `(${n})` : '';
  $('modeleVide').hidden = n > 0;
  $('modeleListe').hidden = n === 0;
  $('modeleListe').innerHTML = modele.exercices.map((e, i) => `
    <div class="ligne ligne-modele">
      <span class="ligne-texte"><span class="ligne-titre">${echapper(e.nom)}</span><span class="ligne-sous-titre">${echapper(e.groupe)}</span></span>
      <span class="actions-modele">
        <button type="button" data-monter="${i}" aria-label="Monter ${echapper(e.nom)}" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg></button>
        <button type="button" data-descendre="${i}" aria-label="Descendre ${echapper(e.nom)}" ${i === n - 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10l6 6 6-6"/></svg></button>
        <button type="button" data-retirer="${i}" aria-label="Retirer ${echapper(e.nom)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </span>
    </div>`).join('');

  $('modeleGroupes').innerHTML = catalogue.map((g) =>
    `<button class="groupe-bouton" type="button" aria-pressed="${g.groupe === groupeModele}" data-groupe="${echapper(g.groupe)}">${echapper(g.groupe)}</button>`).join('');

  const groupe = catalogue.find((g) => g.groupe === groupeModele) || catalogue[0];
  $('modeleChoix').innerHTML = groupe.exercices.map((e) => {
    const choisi = modele.exercices.some((x) => x.groupe === e.groupe && x.nom === e.nom);
    return `<button class="ligne ligne-choix" type="button" aria-pressed="${choisi}" data-groupe="${echapper(e.groupe)}" data-nom="${echapper(e.nom)}">
      <span class="ligne-titre">${echapper(e.nom)}</span><span class="pastille-choix" aria-hidden="true">${choisi ? COCHE : '+'}</span></button>`;
  }).join('');

  $('modeleEnregistrer').disabled = !modele.nom.trim() || !n;
}

/* =========================================================
   BRANCHEMENTS
   ========================================================= */
export function brancherTypes(navigation) {
  allerA = navigation.allerA;

  // Séance en cours : Reprendre (séance type) ou Terminer (séance libre)
  $('seanceActiveBouton').addEventListener('click', async () => {
    await chargerBase();
    if (seance && seance.typeId) allerA('seance-type');
    else terminer();
  });

  // Programmes tout faits : ajoute les séances types qui manquent (même nom = déjà là)
  $('listeProgrammes').addEventListener('click', async (e) => {
    const bouton = e.target.closest('[data-programme]');
    if (!bouton || bouton.disabled) return;
    const programme = PROGRAMMES.find((p) => p.id === bouton.dataset.programme);
    if (!programme) return;
    bouton.disabled = true;
    await chargerBase();
    const manquantes = programme.seances.filter((s) => !types.some((t) => t.nom === s.nom));
    for (const s of manquantes) {
      await enregistrerSeanceType({ profil, nom: s.nom, exercices: s.exercices });
      await new Promise((r) => setTimeout(r, 2)); // dates de création différentes : les séances restent dans l'ordre
    }
    afficherMessage(`Programme ajouté : ${pluriel(manquantes.length, 'séance type', 'séances types')}`);
    await afficherAccueilTypes();
  });

  // Cartes des séances types
  $('listeTypes').addEventListener('click', async (e) => {
    const demarrer = e.target.closest('[data-demarrer]');
    const modifier = e.target.closest('[data-modifier]');
    if (e.target.closest('#typeNouveau')) { ouvrirModele(null); return; }
    if (modifier) { ouvrirModele(types.find((t) => t.id === modifier.dataset.modifier)); return; }
    if (demarrer) {
      const type = types.find((t) => t.id === demarrer.dataset.demarrer);
      if (!type) return;
      if (!(seance && seance.typeId === type.id)) seance = await demarrerSeanceType(type, profil);
      allerA('seance-type');
    }
  });

  // E3 : toucher un exercice ouvre la saisie, avec retour sur la séance
  const ouvrir = (e) => {
    const ligne = e.target.closest('[data-nom]');
    if (ligne) ouvrirExercice(ligne.dataset.groupe, ligne.dataset.nom, seance ? seance.nom : 'Séance', 'seance-type');
  };
  $('typeExercices').addEventListener('click', ouvrir);
  $('typeEnPlus').addEventListener('click', ouvrir);
  $('typeTerminer').addEventListener('click', terminer);

  // Éditeur
  $('modeleNom').addEventListener('input', () => {
    modele.nom = $('modeleNom').value;
    garderModele();
    $('modeleEnregistrer').disabled = !modele.nom.trim() || !modele.exercices.length;
  });
  $('modeleGroupes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-groupe]');
    if (!b) return;
    groupeModele = b.dataset.groupe;
    dessinerModele();
  });
  $('modeleChoix').addEventListener('click', (e) => {
    const b = e.target.closest('[data-nom]');
    if (!b) return;
    const i = modele.exercices.findIndex((x) => x.groupe === b.dataset.groupe && x.nom === b.dataset.nom);
    if (i >= 0) modele.exercices.splice(i, 1);
    else modele.exercices.push({ groupe: b.dataset.groupe, nom: b.dataset.nom });
    garderModele();
    dessinerModele();
  });
  $('modeleListe').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const liste = modele.exercices;
    if (b.dataset.retirer != null) liste.splice(Number(b.dataset.retirer), 1);
    else if (b.dataset.monter != null) { const i = Number(b.dataset.monter); [liste[i - 1], liste[i]] = [liste[i], liste[i - 1]]; }
    else if (b.dataset.descendre != null) { const i = Number(b.dataset.descendre); [liste[i + 1], liste[i]] = [liste[i], liste[i + 1]]; }
    garderModele();
    dessinerModele();
  });
  $('modeleEnregistrer').addEventListener('click', async () => {
    if (!modele.nom.trim() || !modele.exercices.length) return;
    const p = await lireReglage('profilActif');
    await enregistrerSeanceType({ ...modele, profil: p });
    afficherMessage(modele.id ? 'Séance type modifiée' : `Séance type « ${modele.nom.trim()} » créée`);
    sessionStorage.removeItem('vmax_modele');
    allerA('seance');
  });

  // Supprimer : un second toucher confirme
  $('modeleSupprimer').addEventListener('click', async () => {
    const b = $('modeleSupprimer');
    if (b.dataset.confirmer !== 'oui') {
      b.dataset.confirmer = 'oui';
      b.textContent = 'Touche encore pour supprimer';
      setTimeout(() => { b.dataset.confirmer = ''; b.textContent = 'Supprimer cette séance type'; }, 3000);
      return;
    }
    await supprimerSeanceType(modele.id);
    afficherMessage('Séance type supprimée');
    sessionStorage.removeItem('vmax_modele');
    allerA('seance');
  });
}
