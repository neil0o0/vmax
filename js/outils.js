/* =========================================================
   VMAX : petits outils utilisés partout dans l'app
   ========================================================= */

import { LOCALE, t } from './langue.js';
import { enUnite } from './unite.js';

/* ---------- Message en bas de l'écran ---------- */
let minuterieMessage;
export function afficherMessage(texte, duree = 2600) {
  const el = document.getElementById('message');
  el.textContent = texte;
  el.classList.add('visible');
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => el.classList.remove('visible'), duree);
}

/* ---------- Vibration (Android ; l'iPhone ne vibre pas depuis une app web) ---------- */
export function vibrer(motif) {
  // Le navigateur refuse tant que la personne n'a pas encore touché l'app
  const autorise = !navigator.userActivation || navigator.userActivation.hasBeenActive;
  if (navigator.vibrate && autorise) navigator.vibrate(motif);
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
  return d.toLocaleDateString(LOCALE, options);
}

// Nombre de jours entiers entre deux dates
export function joursEntre(debut, fin = new Date()) {
  return Math.floor((new Date(fin) - new Date(debut)) / 86400000);
}

// « aujourd'hui », « hier », « mardi » (cette semaine), sinon « 24 nov. »
export function jourCourt(date) {
  const ecart = joursCalendaires(date);
  if (ecart === 0) return t("aujourd'hui");
  if (ecart === 1) return t('hier');
  const d = new Date(date);
  if (ecart < 7) return d.toLocaleDateString(LOCALE, { weekday: 'long' });
  const options = { day: 'numeric', month: 'short' };
  if (d.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
  return d.toLocaleDateString(LOCALE, options);
}

// « aujourd'hui », « hier », sinon « mardi 24 nov. »
export function jourLong(date) {
  const ecart = joursCalendaires(date);
  if (ecart === 0) return t("aujourd'hui");
  if (ecart === 1) return t('hier');
  const d = new Date(date);
  const options = { weekday: 'long', day: 'numeric', month: 'short' };
  if (d.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
  return d.toLocaleDateString(LOCALE, options);
}

// Nombre de jours du calendrier entre une date et aujourd'hui (0 = aujourd'hui)
function joursCalendaires(date) {
  const debut = new Date(date); debut.setHours(0, 0, 0, 0);
  const fin = new Date(); fin.setHours(0, 0, 0, 0);
  return Math.round((fin - debut) / 86400000);
}

/* ---------- Nombres ---------- */
// 80 → « 80,0 » ; 82,25 → « 82,25 » (converti en lb si c'est l'unité choisie)
export function formatPoids(kg) {
  return enUnite(kg).toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

// 6.5 → « 6,5 » ; 30 → « 30 »
export function formatNombre(n, decimales = 2) {
  return n.toLocaleString(LOCALE, { maximumFractionDigits: decimales });
}

// Lit un nombre tapé à la française (« 82,5 ») ; NaN si ce n'en est pas un
export function lireNombre(texte) {
  const propre = String(texte).trim().replace(/\s/g, '').replace(',', '.');
  return propre === '' ? NaN : Number(propre);
}

// « 1 série », « 342 séries » (les mots sont traduits dans la langue de l'app)
export function pluriel(nombre, mot, motPluriel = mot + 's') {
  return nombre.toLocaleString(LOCALE) + ' ' + t(nombre > 1 ? motPluriel : mot);
}
