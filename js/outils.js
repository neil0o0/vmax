/* =========================================================
   VMAX : petits outils utilisés partout dans l'app
   ========================================================= */

/* ---------- Message en bas de l'écran ---------- */
let minuterieMessage;
export function afficherMessage(texte, duree = 2600) {
  const el = document.getElementById('message');
  el.textContent = texte;
  el.classList.add('visible');
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => el.classList.remove('visible'), duree);
}

/* ---------- Texte sans danger dans le HTML ----------
   À utiliser pour tout texte tapé par quelqu'un (nom d'exercice, de profil…) */
export function echapper(texte) {
  return String(texte).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- Dates ---------- */
// Le jour au format 2026-11-27, à l'heure du téléphone
export function cleDuJour(date = new Date()) {
  const d = new Date(date);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// « 13 novembre », ou « 13 novembre 2025 » si ce n'est pas l'année en cours
export function dateLisible(date) {
  const d = new Date(date);
  const options = { day: 'numeric', month: 'long' };
  if (d.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
  return d.toLocaleDateString('fr-FR', options);
}

// Nombre de jours entiers entre deux dates
export function joursEntre(debut, fin = new Date()) {
  return Math.floor((new Date(fin) - new Date(debut)) / 86400000);
}

// « 1 série », « 342 séries »
export function pluriel(nombre, mot, motPluriel = mot + 's') {
  return nombre.toLocaleString('fr-FR') + ' ' + (nombre > 1 ? motPluriel : mot);
}
