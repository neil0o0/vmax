/* =========================================================
   VMAX : résumé de fin de séance (E4, #resume)
   - durée, nombre de séries, total soulevé, records battus
   - après une séance libre : « Enregistrer comme séance type »
   (La montée de rang s'ajoutera à l'étape 8, avec l'écran Ranked.)
   ========================================================= */

import { LOCALE, t } from '../langue.js';
import { UNITE, enUnite, enKg } from '../unite.js';
import { lireReglage } from '../donnees.js';
import { decrireSerie, forceEstimee, formatDuree } from '../calculs.js';
import { afficherMessage, echapper, pluriel } from '../outils.js';
import { enregistrerSeanceType } from '../seances.js';
import { nomRang } from '../rangs.js';
import { imageRang } from './ranked.js';

const $ = (id) => document.getElementById(id);
const CLE = 'vmax_resume'; // gardé le temps de la visite, pour survivre à un rechargement

let resume = null;
let allerA = () => {};

// Appelé quand une séance se termine
export function montrerResume(r) {
  resume = r;
  try { sessionStorage.setItem(CLE, JSON.stringify(r)); } catch (e) { /* pas grave */ }
  allerA('resume');
}

export async function afficherResume() {
  if (!resume) { try { resume = JSON.parse(sessionStorage.getItem(CLE)); } catch (e) { resume = null; } }
  if (!resume) { allerA('seance'); return; }
  const r = resume;

  const jour = new Date(r.date).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  $('resumeQuand').textContent = (r.nom ? `${r.nom} · ` : '') + jour;
  $('resumeDuree').textContent = formatDuree(r.duree);
  $('resumeSeries').textContent = String(r.nombreSeries);
  $('resumeTotal').textContent = `${Math.round(enUnite(r.total)).toLocaleString(LOCALE)} ${UNITE}`;
  $('resumeRecords').textContent = String(r.records.length);

  // Montées de rang
  const montees = r.montees || [];
  $('resumeBlocRangs').hidden = !montees.length;
  $('resumeRangs').innerHTML = montees.map((m) => `<div class="ligne">
      <span class="ligne-gauche">${imageRang(m.apres, 40)}<span class="ligne-texte"><span class="ligne-titre">${m.avant && m.avant.niveau ? `${nomRang(m.avant)} → ` : ''}${nomRang(m.apres)}</span><span class="ligne-sous-titre">${echapper(m.nom)}</span></span></span>
    </div>`).join('');

  // Records battus
  $('resumeBlocRecords').hidden = !r.records.length;
  $('resumeListeRecords').innerHTML = r.records.map((x) => {
    const un = (n) => n.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const detail = x.mode === 'corps'
      ? `+${x.serie.reps - x.ancien.reps} rep${x.serie.reps - x.ancien.reps > 1 ? 's' : ''}`
      : `Force estimée ${un(enUnite(forceEstimee(x.serie.poids, x.serie.reps)))} ${UNITE}`;
    return `<div class="ligne">
      <span class="ligne-texte"><span class="ligne-titre">${echapper(x.nom)}</span><span class="ligne-sous-titre nombre">${echapper(detail)}</span></span>
      <span class="valeur-forte nombre">${echapper(decrireSerie(x.serie, x.mode))}</span>
    </div>`;
  }).join('');

  // Séance libre : la garder comme séance type
  const libre = !r.typeId && r.exercices.length > 0 && !r.modeleEnregistre;
  $('resumeBlocModele').hidden = !libre;
  if (libre) {
    $('resumeExercicesModele').textContent = `${pluriel(r.exercices.length, 'exercice')} : ${r.exercices.map((e) => e.nom).join(', ')}.`;
    $('resumeEnregistrerModele').disabled = !$('resumeNomModele').value.trim();
  }
}

export function brancherResume(navigation) {
  allerA = navigation.allerA;

  $('resumeFermer').addEventListener('click', () => {
    resume = null;
    try { sessionStorage.removeItem(CLE); } catch (e) { /* pas grave */ }
    $('resumeNomModele').value = '';
    allerA('seance');
  });

  $('resumeNomModele').addEventListener('input', () => {
    $('resumeEnregistrerModele').disabled = !$('resumeNomModele').value.trim();
  });

  $('resumeEnregistrerModele').addEventListener('click', async () => {
    const nom = $('resumeNomModele').value.trim();
    if (!nom || !resume) return;
    const profil = await lireReglage('profilActif');
    await enregistrerSeanceType({ profil, nom, exercices: resume.exercices });
    resume.modeleEnregistre = true;
    try { sessionStorage.setItem(CLE, JSON.stringify(resume)); } catch (e) { /* pas grave */ }
    $('resumeBlocModele').hidden = true;
    afficherMessage(`Séance type « ${nom} » créée`);
  });
}
