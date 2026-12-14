/* =========================================================
   VMAX : écran Ranked (E6)
   ---------------------------------------------------------
   - Rang global (moyenne des exercices classés) et ce qu'il manque
   - Ton profil de force : poids du corps et sexe (pour la référence)
   - Difficulté : souple, standard, strict
   - Chaque exercice fait : meilleure série, rang, ce qu'il manque
   - Exercices perso : tu choisis l'exercice de la liste qui sert de modèle
   - Montée de rang : une fenêtre de félicitations après la série
   - « Partager mon rang » : une image à envoyer
   ========================================================= */

import { LOCALE, t } from '../langue.js';
import { UNITE, enUnite, enKg } from '../unite.js';
import { lireTout, lireReglage, ecrireReglage } from '../donnees.js';
import { listeParGroupe, EXERCICES, cle } from '../exercices.js';
import { decrireSerie } from '../calculs.js';
import { afficherMessage, echapper, lireNombre, formatNombre } from '../outils.js';
import {
  IMAGES, COULEURS, rangPour, rangSuivant, nomRang, referenceDe, classerExercice, contexteRangs,
} from '../rangs.js';

const $ = (id) => document.getElementById(id);
let rangGlobal = null;
let nombreClasses = 0;
let profilNom = '';

// Petite image d'un rang (ou un rond vide pour « Non classé »)
export function imageRang(rang, taille, classe = '') {
  if (!rang || !rang.niveau) return `<span class="rang-vide ${classe}" style="width:${taille}px;height:${taille}px" aria-hidden="true"></span>`;
  return `<img class="rang-image ${classe}" src="${IMAGES[rang.niveau]}" width="${taille}" height="${taille}" alt="" aria-hidden="true">`;
}

/* =========================================================
   AFFICHAGE
   ========================================================= */
export async function afficherRanked() {
  const contexte = await contexteRangs();
  const [series, masques] = await Promise.all([lireTout('series'), lireReglage('exercicesMasques')]);
  const mes = series.filter((s) => s.profil === contexte.profil.id);
  profilNom = contexte.profil.nom;

  // Profil de force
  const p = contexte.profilForce;
  $('forceResume').textContent = contexte.connu
    ? `${p.sexe === 'f' ? 'Femme' : 'Homme'} · ${formatNombre(enUnite(p.poidsCorps), 1)} ${UNITE}`
    : `Homme · ${formatNombre(enUnite(80), 0)} ${UNITE} (par défaut)`;
  $('forceAvertissement').hidden = contexte.connu;
  $('forcePoids').value = contexte.connu ? String(Math.round(enUnite(p.poidsCorps) * 10) / 10).replace('.', ',') : '';
  document.querySelectorAll('#forceSexe [data-sexe]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.sexe === p.sexe)));
  if (!contexte.connu) $('forceFormulaire').hidden = false;

  // Difficulté
  document.querySelectorAll('#difficulteRang [data-difficulte]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.difficulte === contexte.difficulte)));

  // Exercices faits, groupe par groupe (chaque exercice dans son groupe principal ; pas de cardio)
  const groupes = listeParGroupe({ exercicesPerso: contexte.perso, exercicesMasques: masques });
  const pourcentages = [];
  let html = '';
  groupes.forEach(({ groupe, exercices }) => {
    const lignes = exercices.filter((e) => !e.partage && e.mode !== 'cardio').map((e) => {
      const liste = mes.filter((s) => s.groupe === e.groupe && s.exercice === e.nom);
      if (!liste.length) return '';
      const reference = referenceDe(cle(e.groupe, e.nom), contexte.profilForce, contexte.difficulte, e.perso ? e : null);
      const classement = classerExercice(liste, reference, contexte.profilForce);
      if (classement) pourcentages.push(Math.min(100, classement.rang.pct));
      const meilleure = classement ? classement.meilleure : liste[liste.length - 1];
      const perso = e.perso ? '<span class="marque-perso">Perso</span>' : '';
      const modele = e.perso
        ? `<span class="ligne-modele-perso">${e.reference ? 'Modèle : ' + echapper(e.reference.split('||')[1]) : 'Pas encore classé'} ·
            <label class="lien-choisir">Choisir un modèle<select data-modele="${echapper(cle(e.groupe, e.nom))}" aria-label="Exercice modèle pour ${echapper(e.nom)}">${optionsModele(e.reference)}</select></label></span>`
        : '';
      const manque = classement && classement.manque ? `<span class="manque nombre">${echapper(classement.manque)}</span>` : '';
      const badge = classement
        ? `<span class="badge-rang" style="--couleur-rang:${COULEURS[classement.rang.niveau] || 'var(--texte-2)'}">${imageRang(classement.rang, 22)}${nomRang(classement.rang)}</span>`
        : '<span class="badge-rang hors">Hors classement</span>';
      return `<div class="ligne ligne-rang">
        <span class="ligne-texte"><span class="ligne-titre">${echapper(e.nom)}${perso}</span>
          <span class="ligne-sous-titre nombre">${echapper(decrireSerie(meilleure, e.mode))}</span>${manque}${modele}</span>${badge}</div>`;
    }).join('');
    if (lignes) html += `<div class="etiquette">${echapper(groupe)}</div><div class="carte">${lignes}</div>`;
  });
  $('rangsExercices').innerHTML = html;
  $('rangsVide').hidden = !!html;

  // Rang global
  nombreClasses = pourcentages.length;
  const moyenne = nombreClasses ? pourcentages.reduce((a, b) => a + b, 0) / nombreClasses : 0;
  rangGlobal = nombreClasses ? rangPour(moyenne) : null;
  $('rangGlobalImage').innerHTML = imageRang(rangGlobal, 112, 'grande');
  $('rangGlobalNom').textContent = nomRang(rangGlobal);
  $('rangGlobalDetail').textContent = nombreClasses
    ? `Rang global · ${nombreClasses} exercice${nombreClasses > 1 ? 's' : ''} classé${nombreClasses > 1 ? 's' : ''}`
    : 'Enregistre des séries pour débloquer ton rang';
  $('rangGlobalBarre').style.width = Math.min(100, moyenne) + '%';
  $('rangGlobalBarre').style.background = rangGlobal && rangGlobal.niveau ? COULEURS[rangGlobal.niveau] : 'var(--accent)';
  const suivant = rangGlobal ? rangSuivant(rangGlobal) : null;
  $('rangGlobalNote').textContent = !nombreClasses ? '' : suivant
    ? `Encore ${formatNombre(Math.max(0.1, suivant.pct - moyenne), 1)} % pour ${nomRang(suivant.rang)}`
    : 'Tu es au sommet.';
  $('partagerRang').hidden = !nombreClasses;
}

// Liste des exercices de l'app pouvant servir de modèle à un exercice perso
function optionsModele(choisi) {
  const parGroupe = {};
  EXERCICES.filter((e) => e.mode !== 'cardio').forEach((e) => { (parGroupe[e.groupe] = parGroupe[e.groupe] || []).push(e); });
  return '<option value="">Aucun</option>' + Object.entries(parGroupe).map(([g, liste]) =>
    `<optgroup label="${echapper(g)}">${liste.map((e) => { const k = cle(e.groupe, e.nom); return `<option value="${echapper(k)}"${k === choisi ? ' selected' : ''}>${echapper(e.nom)}</option>`; }).join('')}</optgroup>`).join('');
}

/* =========================================================
   MONTÉE DE RANG : fenêtre de félicitations
   ========================================================= */
export function montrerMontee(nomExercice, avant, apres) {
  $('monteeImage').innerHTML = imageRang(apres, 140, 'grande');
  $('monteeTitre').textContent = nomRang(apres);
  $('monteeTexte').textContent = avant && avant.niveau
    ? `${nomRang(avant)} → ${nomRang(apres)} au ${nomExercice.toLowerCase()}.`
    : `Ton premier rang au ${nomExercice.toLowerCase()}.`;
  $('fenetreMontee').showModal();
}

/* =========================================================
   IMAGE À PARTAGER
   ========================================================= */
async function creerImage() {
  const toile = document.createElement('canvas');
  toile.width = 1080;
  toile.height = 1350;
  const c = toile.getContext('2d');
  const fond = c.createLinearGradient(0, 0, 0, 1350);
  fond.addColorStop(0, '#1C1D22');
  fond.addColorStop(1, '#0B0B0D');
  c.fillStyle = fond;
  c.fillRect(0, 0, 1080, 1350);

  await document.fonts.load('800 96px Archivo').catch(() => {});
  const image = new Image();
  image.src = IMAGES[rangGlobal.niveau];
  await image.decode();
  // L'emblème dans un carré arrondi, comme dans l'app
  c.save();
  c.beginPath();
  c.roundRect(220, 200, 640, 640, 64);
  c.clip();
  c.drawImage(image, 220, 200, 640, 640);
  c.restore();

  c.textAlign = 'center';
  c.fillStyle = '#FFFFFF';
  c.font = '800 104px Archivo, sans-serif';
  c.fillText(t(nomRang(rangGlobal)).toLocaleUpperCase(LOCALE), 540, 980);
  c.fillStyle = COULEURS[rangGlobal.niveau];
  c.font = '700 40px Archivo, sans-serif';
  // Le dessin n'est pas une page : ses textes sont traduits ici
  c.fillText(t(`Rang global · ${nombreClasses} exercice${nombreClasses > 1 ? 's' : ''}`).toLocaleUpperCase(LOCALE), 540, 1050);
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.font = '600 36px Archivo, sans-serif';
  c.fillText(`${profilNom} · ${new Date().toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })}`, 540, 1110);
  c.fillStyle = '#FF3B30';
  c.font = '800 48px Archivo, sans-serif';
  c.fillText('VMAX', 540, 1260);

  const blob = await new Promise((ok) => toile.toBlob(ok, 'image/png'));
  return new File([blob], 'vmax-rang.png', { type: 'image/png' });
}

async function partager() {
  if (!rangGlobal) return;
  const fichier = await creerImage();
  const tactile = window.matchMedia('(pointer: coarse)').matches;
  if (tactile && navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: t('Mon rang VMAX') }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const adresse = URL.createObjectURL(fichier);
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = fichier.name;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(adresse), 10000);
  afficherMessage('Image téléchargée');
}

/* =========================================================
   BRANCHEMENTS
   ========================================================= */
export function brancherRanked() {
  $('forceModifier').addEventListener('click', () => { $('forceFormulaire').hidden = !$('forceFormulaire').hidden; });
  $('forceSexe').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sexe]');
    if (!b) return;
    document.querySelectorAll('#forceSexe [data-sexe]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  });
  $('forceEnregistrer').addEventListener('click', async () => {
    const poids = enKg(lireNombre($('forcePoids').value));
    const choix = document.querySelector('#forceSexe [aria-checked="true"]');
    if (!Number.isFinite(poids) || poids < 30 || poids > 250) { afficherMessage(`Indique ton poids du corps en ${UNITE}`); return; }
    if (!choix) { afficherMessage('Choisis homme ou femme'); return; }
    const [profils, actif] = await Promise.all([lireReglage('profils'), lireReglage('profilActif')]);
    await ecrireReglage('profils', profils.map((p) => (p.id === actif ? { ...p, poidsCorps: poids, sexe: choix.dataset.sexe } : p)));
    $('forceFormulaire').hidden = true;
    afficherMessage('Profil enregistré : rangs recalculés');
    afficherRanked();
  });

  $('difficulteRang').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-difficulte]');
    if (!b) return;
    await ecrireReglage('difficulteRang', b.dataset.difficulte);
    afficherRanked();
  });

  // Exercice perso : choisir son modèle
  $('rangsExercices').addEventListener('change', async (e) => {
    const liste = e.target.closest('[data-modele]');
    if (!liste) return;
    const [groupe, nom] = liste.dataset.modele.split('||');
    const perso = await lireReglage('exercicesPerso');
    await ecrireReglage('exercicesPerso', perso.map((x) => (x.groupe === groupe && x.nom === nom ? { ...x, reference: liste.value || null } : x)));
    afficherRanked();
  });

  $('partagerRang').addEventListener('click', () => partager().catch(() => afficherMessage("L'image n'a pas pu être créée")));
  $('monteeFermer').addEventListener('click', () => $('fenetreMontee').close());
}
