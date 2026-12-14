/* =========================================================
   VMAX : Réglages (E9) et gestion des exercices (#exercices)
   ---------------------------------------------------------
   - Profils : choisir le profil actif, ajouter, renommer, supprimer
   - Toi : poids du corps et sexe (pour les rangs)
   - Contenu : exercices, séances types, compléments
   - Exercices : ajouter, renommer (les séries suivent), masquer, réafficher
   Le thème, le minuteur et la sauvegarde sont gérés dans js/app.js,
   js/ecrans/minuteur.js et js/sauvegarde.js.
   ========================================================= */

import { LOCALE, t } from '../langue.js';
import { UNITE, enUnite, enKg } from '../unite.js';
import { lireTout, lireReglage, ecrireReglage, ecrireEnUneFois, supprimerTout } from '../donnees.js';
import { listeParGroupe, EXERCICES, GROUPES, cle } from '../exercices.js';
import { afficherMessage, echapper, lireNombre, formatNombre, pluriel } from '../outils.js';

const $ = (id) => document.getElementById(id);
const COULEURS_PROFILS = ['#FF3B30', '#0A66FF', '#1E9E57', '#FF9F0A', '#AF52DE', '#FF2D55', '#5AC8FA'];
let allerA = () => {};
let profilsEnModification = false;
let groupeExercices = null;

const prevenir = () => document.dispatchEvent(new CustomEvent('vmax:donnees'));

// Un second toucher confirme (pour tout ce qui supprime)
function confirmer(bouton, texte, action) {
  if (bouton.dataset.confirmer === 'oui') { action(); return; }
  const avant = bouton.textContent;
  bouton.dataset.confirmer = 'oui';
  bouton.textContent = texte;
  bouton.classList.add('a-confirmer');
  setTimeout(() => {
    if (!bouton.isConnected) return;
    bouton.dataset.confirmer = '';
    bouton.textContent = avant;
    bouton.classList.remove('a-confirmer');
  }, 3000);
}

/* =========================================================
   ÉCRAN RÉGLAGES
   ========================================================= */
export async function afficherReglagesComplets() {
  const [profils, actif, series, types, liste] = await Promise.all([
    lireReglage('profils'), lireReglage('profilActif'), lireTout('series'), lireTout('seancesTypes'), lireReglage('listeComplements'),
  ]);

  // Profils
  $('profilsModifier').textContent = profilsEnModification ? 'Terminé' : 'Modifier';
  $('listeProfilsReglages').innerHTML = profils.map((p) => {
    const n = series.filter((s) => s.profil === p.id).length;
    const pastille = `<span class="pastille-profil" style="background:${p.couleur || '#FF3B30'}" aria-hidden="true">${echapper((p.nom.trim()[0] || '?').toUpperCase())}</span>`;
    if (profilsEnModification) {
      return `<div class="ligne">${pastille}
        <input class="champ-texte champ-profil" value="${echapper(p.nom)}" maxlength="24" data-renommer-profil="${p.id}" aria-label="Nom du profil ${echapper(p.nom)}">
        ${p.id === 'p_main' ? '<span class="ligne-sous-titre">Principal</span>' : `<button class="lien-supprimer" type="button" data-supprimer-profil="${p.id}">Supprimer</button>`}</div>`;
    }
    return `<button class="ligne" type="button" role="radio" aria-checked="${p.id === actif}" data-choisir-profil="${p.id}">
      <span class="ligne-gauche">${pastille}<span class="ligne-texte"><span class="ligne-titre">${echapper(p.nom)}</span><span class="ligne-sous-titre nombre">${pluriel(n, 'série')}</span></span></span>
      ${p.id === actif ? '<svg class="coche-profil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</button>`;
  }).join('');
  $('ajoutProfil').hidden = !profilsEnModification;

  // Toi : poids du corps et sexe du profil actif
  const moi = profils.find((p) => p.id === actif) || profils[0];
  $('reglagePoidsCorps').value = moi.poidsCorps ? String(Math.round(enUnite(moi.poidsCorps) * 10) / 10).replace('.', ',') : '';
  document.querySelectorAll('#reglageSexe [data-sexe]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.sexe === moi.sexe)));

  // Contenu
  const mesTypes = types.filter((t) => (t.profil || 'p_main') === actif).length;
  $('nombreSeancesTypes').textContent = String(mesTypes);
  $('nombreComplementsReglages').textContent = String(liste.length);
}

async function changerProfils(transformer) {
  const profils = await lireReglage('profils');
  await ecrireReglage('profils', transformer(profils));
}

async function supprimerProfil(id) {
  const [series, complements, types, objectifs, actif, seance] = await Promise.all([
    lireTout('series'), lireTout('complements'), lireTout('seancesTypes'), lireTout('objectifs'), lireReglage('profilActif'), lireReglage('seanceEnCours'),
  ]);
  await supprimerTout('series', series.filter((s) => s.profil === id).map((s) => s.id));
  await supprimerTout('complements', complements.filter((c) => c.profil === id).map((c) => c.cle));
  await supprimerTout('seancesTypes', types.filter((t) => t.profil === id).map((t) => t.id));
  await supprimerTout('objectifs', objectifs.filter((o) => o.profil === id).map((o) => o.id));
  await changerProfils((profils) => profils.filter((p) => p.id !== id));
  if (actif === id) await ecrireReglage('profilActif', 'p_main');
  if (seance && seance.profil === id) await ecrireReglage('seanceEnCours', null);
}

/* =========================================================
   GESTION DES EXERCICES (#exercices)
   ========================================================= */
export async function afficherExercices() {
  const [perso, masques, series] = await Promise.all([lireReglage('exercicesPerso'), lireReglage('exercicesMasques'), lireTout('series')]);
  const groupes = listeParGroupe({ exercicesPerso: perso, exercicesMasques: [] });
  if (!groupeExercices || !groupes.some((g) => g.groupe === groupeExercices)) groupeExercices = groupes[0].groupe;
  const masquesSet = new Set(masques);

  $('exercicesGroupes').innerHTML = groupes.map((g) =>
    `<button class="groupe-bouton" type="button" aria-pressed="${g.groupe === groupeExercices}" data-groupe="${echapper(g.groupe)}">${echapper(g.groupe)}</button>`).join('');

  const groupe = groupes.find((g) => g.groupe === groupeExercices);
  $('exercicesTitreGroupe').textContent = groupe.groupe;
  $('exercicesListe').innerHTML = groupe.exercices.filter((e) => !e.partage).map((e) => {
    const k = cle(e.groupe, e.nom);
    const masque = masquesSet.has(k);
    const n = series.filter((s) => s.groupe === e.groupe && s.exercice === e.nom).length;
    const etiquettes = [e.perso ? 'Perso' : '', e.mode === 'corps' ? 'Poids du corps' : e.mode === 'cardio' ? 'Cardio' : '', n ? pluriel(n, 'série') : '', masque ? 'Masqué' : '']
      .filter(Boolean).map((t) => `<span class="marque-perso">${t}</span>`).join('');
    return `<div class="ligne ligne-gestion${masque ? ' masque' : ''}">
      <span class="ligne-texte"><span class="ligne-titre">${echapper(e.nom)}</span><span class="etiquettes">${etiquettes}</span></span>
      <span class="actions-gestion">
        <button type="button" class="lien-modifier" data-renommer="${echapper(k)}">Renommer</button>
        <button type="button" class="lien-supprimer" data-masquer="${echapper(k)}">${masque ? 'Réafficher' : 'Masquer'}</button>
      </span></div>`;
  }).join('');

  $('exercicesMasquesInfo').textContent = masques.length ? `${pluriel(masques.length, 'exercice masqué', 'exercices masqués')} : ils n'apparaissent plus dans Séance.` : '';
  $('reafficherTout').hidden = !masques.length;

  // Ajout : la liste des groupes, plus « Nouveau groupe »
  const tousGroupes = [...new Set([...GROUPES, ...perso.map((e) => e.groupe)])];
  $('ajoutGroupe').innerHTML = tousGroupes.map((g) => `<option value="${echapper(g)}"${g === groupeExercices ? ' selected' : ''}>${echapper(g)}</option>`).join('') + '<option value="__nouveau__">Nouveau groupe…</option>';
  $('ajoutNouveauGroupe').hidden = true;
}

// Renommer un exercice : ses séries, séances types et objectifs suivent
async function renommerExercice(k, nouveauNom) {
  const [groupe, ancien] = k.split('||');
  nouveauNom = nouveauNom.trim();
  // Le champ montre le nom traduit : s'il n'a pas changé, il n'y a rien à faire
  if (!nouveauNom || nouveauNom === ancien || nouveauNom === t(ancien)) return;
  const [perso, masques, series, types, objectifs] = await Promise.all([
    lireReglage('exercicesPerso'), lireReglage('exercicesMasques'), lireTout('series'), lireTout('seancesTypes'), lireTout('objectifs'),
  ]);
  const existe = EXERCICES.some((e) => e.groupe === groupe && e.nom === nouveauNom) || perso.some((e) => e.groupe === groupe && e.nom === nouveauNom);
  if (existe) { afficherMessage('Un exercice porte déjà ce nom dans ce groupe'); return; }

  const duCatalogue = EXERCICES.find((e) => e.groupe === groupe && e.nom === ancien);
  let nouveauxPerso;
  let nouveauxMasques = masques;
  if (duCatalogue) {
    // Exercice de l'app : il est masqué et remplacé par un exercice perso qui garde son classement
    nouveauxMasques = [...new Set([...masques, k])];
    nouveauxPerso = [...perso, { groupe, nom: nouveauNom, mode: duCatalogue.mode, reference: k }];
  } else {
    nouveauxPerso = perso.map((e) => (e.groupe === groupe && e.nom === ancien ? { ...e, nom: nouveauNom } : e));
  }

  await ecrireEnUneFois({
    series: series.filter((s) => s.groupe === groupe && s.exercice === ancien).map((s) => ({ ...s, exercice: nouveauNom })),
    seancesTypes: types.filter((t) => t.exercices.some((e) => e.groupe === groupe && e.nom === ancien))
      .map((t) => ({ ...t, exercices: t.exercices.map((e) => (e.groupe === groupe && e.nom === ancien ? { ...e, nom: nouveauNom } : e)) })),
    objectifs: objectifs.filter((o) => o.groupe === groupe && o.exercice === ancien).map((o) => ({ ...o, exercice: nouveauNom })),
    reglages: [{ cle: 'exercicesPerso', valeur: nouveauxPerso }, { cle: 'exercicesMasques', valeur: nouveauxMasques }],
  });
  afficherMessage(`« ${ancien} » s'appelle maintenant « ${nouveauNom} »`);
}

/* =========================================================
   BRANCHEMENTS
   ========================================================= */
export function brancherReglages(navigation) {
  allerA = navigation.allerA;

  // --- Profils
  $('profilsModifier').addEventListener('click', () => { profilsEnModification = !profilsEnModification; afficherReglagesComplets(); });
  $('listeProfilsReglages').addEventListener('click', async (e) => {
    const choisir = e.target.closest('[data-choisir-profil]');
    if (choisir) {
      await ecrireReglage('profilActif', choisir.dataset.choisirProfil);
      afficherMessage(`Profil actif : ${choisir.querySelector('.ligne-titre').textContent}`);
      prevenir();
      return;
    }
    const sup = e.target.closest('[data-supprimer-profil]');
    if (sup) {
      confirmer(sup, 'Tout supprimer ?', async () => {
        await supprimerProfil(sup.dataset.supprimerProfil);
        afficherMessage('Profil supprimé, avec ses séries');
        prevenir();
      });
    }
  });
  $('listeProfilsReglages').addEventListener('change', async (e) => {
    const champ = e.target.closest('[data-renommer-profil]');
    if (!champ) return;
    const nom = champ.value.trim();
    if (!nom) { afficherReglagesComplets(); return; }
    await changerProfils((profils) => profils.map((p) => (p.id === champ.dataset.renommerProfil ? { ...p, nom } : p)));
    prevenir();
  });
  $('ajouterProfil').addEventListener('click', async () => {
    const nom = $('nouveauProfil').value.trim();
    if (!nom) { $('nouveauProfil').focus(); return; }
    await changerProfils((profils) => [...profils, {
      id: 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      nom,
      couleur: COULEURS_PROFILS[profils.length % COULEURS_PROFILS.length],
    }]);
    $('nouveauProfil').value = '';
    afficherMessage(`Profil « ${nom} » créé`);
    afficherReglagesComplets();
  });

  // --- Toi : poids du corps et sexe
  const enregistrerToi = async (changement) => {
    const actif = await lireReglage('profilActif');
    await changerProfils((profils) => profils.map((p) => (p.id === actif ? { ...p, ...changement } : p)));
  };
  $('reglagePoidsCorps').addEventListener('change', async () => {
    const poids = enKg(lireNombre($('reglagePoidsCorps').value));
    if (!Number.isFinite(poids) || poids < 30 || poids > 250) { afficherMessage(`Indique ton poids du corps en ${UNITE}`); return; }
    await enregistrerToi({ poidsCorps: poids });
    afficherMessage(`Poids du corps : ${formatNombre(enUnite(poids), 1)} ${UNITE}`);
  });
  $('reglageSexe').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sexe]');
    if (!b) return;
    await enregistrerToi({ sexe: b.dataset.sexe });
    afficherReglagesComplets();
  });

  // --- Contenu
  $('ouvrirExercices').addEventListener('click', () => allerA('exercices'));
  $('ouvrirSeancesTypes').addEventListener('click', () => allerA('seance'));
  $('ouvrirComplements').addEventListener('click', () => allerA('supplements'));

  // --- Gestion des exercices
  $('exercicesGroupes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-groupe]');
    if (!b) return;
    groupeExercices = b.dataset.groupe;
    afficherExercices();
  });
  $('exercicesListe').addEventListener('click', async (e) => {
    const renommer = e.target.closest('[data-renommer]');
    if (renommer) {
      // Le nom devient un champ modifiable
      const ligne = renommer.closest('.ligne');
      const titre = ligne.querySelector('.ligne-titre');
      const champ = document.createElement('input');
      champ.className = 'champ-texte champ-renommer';
      champ.value = titre.textContent;
      champ.maxLength = 40;
      champ.setAttribute('aria-label', 'Nouveau nom');
      titre.replaceWith(champ);
      champ.focus();
      champ.select();
      let fait = false;
      const valider = async () => { if (fait) return; fait = true; await renommerExercice(renommer.dataset.renommer, champ.value); afficherExercices(); };
      champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') champ.blur(); });
      champ.addEventListener('blur', valider);
      return;
    }
    const masquer = e.target.closest('[data-masquer]');
    if (masquer) {
      const k = masquer.dataset.masquer;
      const masques = await lireReglage('exercicesMasques');
      const deja = masques.includes(k);
      await ecrireReglage('exercicesMasques', deja ? masques.filter((x) => x !== k) : [...masques, k]);
      afficherMessage(`« ${k.split('||')[1]} » ${deja ? 'réaffiché' : 'masqué'}`);
      afficherExercices();
    }
  });
  $('reafficherTout').addEventListener('click', async () => {
    await ecrireReglage('exercicesMasques', []);
    afficherMessage('Tous les exercices sont réaffichés');
    afficherExercices();
  });
  $('ajoutGroupe').addEventListener('change', () => { $('ajoutNouveauGroupe').hidden = $('ajoutGroupe').value !== '__nouveau__'; });
  $('ajoutMode').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    document.querySelectorAll('#ajoutMode [data-mode]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  });
  $('ajouterExercice').addEventListener('click', async () => {
    const nom = $('ajoutNom').value.trim();
    const groupe = $('ajoutGroupe').value === '__nouveau__' ? $('ajoutNouveauGroupe').value.trim() : $('ajoutGroupe').value;
    if (!groupe) { $('ajoutNouveauGroupe').focus(); afficherMessage('Donne un nom au groupe'); return; }
    if (!nom) { $('ajoutNom').focus(); return; }
    const mode = document.querySelector('#ajoutMode [aria-checked="true"]').dataset.mode;
    const [perso, masques] = await Promise.all([lireReglage('exercicesPerso'), lireReglage('exercicesMasques')]);
    const k = cle(groupe, nom);
    if (masques.includes(k)) {
      await ecrireReglage('exercicesMasques', masques.filter((x) => x !== k));
    } else if (EXERCICES.some((e) => e.groupe === groupe && e.nom === nom) || perso.some((e) => e.groupe === groupe && e.nom === nom)) {
      afficherMessage('Cet exercice existe déjà');
      return;
    } else {
      await ecrireReglage('exercicesPerso', [...perso, { groupe, nom, mode }]);
    }
    $('ajoutNom').value = '';
    $('ajoutNouveauGroupe').value = '';
    groupeExercices = groupe;
    afficherMessage(`« ${nom} » ajouté à ${groupe}`);
    afficherExercices();
  });
}
