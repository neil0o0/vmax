/* =========================================================
   VMAX : Premium (essai de 7 jours, code promo, écran de paiement)
   ---------------------------------------------------------
   - Gratuit : séances, progrès, minuteur, rangs, thèmes Rouge et Nuit rouge.
   - Premium : écran Suppléments et les autres thèmes (listes ci-dessous).
   - Essai : 7 jours à partir du toucher sur « Démarrer l'essai », sans carte.
   - Code promo : donne tout gratuit, sans limite. Seule son empreinte est dans ce fichier.
   - Paiement : le paiement passe par un lien d'un prestataire externe (PAIEMENT_URL).
     VMAX ne demande JAMAIS de numéro de carte. Tant que PAIEMENT_URL est vide, le bouton dit
     que le paiement n'est pas encore ouvert.

   shortcut : l'essai et le code sont gardés dans le téléphone (pas de serveur), donc contournables
   par quelqu'un qui sait lire le code ; suffisant pour un test entre amis, pas pour encaisser.
   Avant de vendre : un vrai serveur qui vérifie l'abonnement.
   ========================================================= */

import { afficherMessage } from './outils.js';

export const PREMIUM_ACTIF = true;                   // false = tout est gratuit, aucun verrou
// true = toute l'app est payante (vente sur Etsy) : sans code d'accès, seul l'écran du code s'affiche.
// Pas d'essai ni d'abonnement dans ce mode. false = ancien modèle (gratuit + Premium).
export const ACCES_TOTAL = true;
export const ESSAI_JOURS = 7;
export const PRIX = '4,99';
export const PAIEMENT_URL = '';                      // à remplir avec ton lien de paiement (ex. un lien Stripe)
export const ECRANS_PREMIUM = ['supplements'];       // écrans réservés au Premium
export const THEMES_GRATUITS = ['rouge', 'nuit'];    // les autres thèmes sont Premium
// Empreintes SHA-256 des codes promo valides (le code lui-même n'est pas dans le fichier)
// Code Etsy : un nouveau chaque mois avec `node outils/nouveau-code.mjs` (garde le code du mois d'avant,
// enlève les plus vieux). Les acheteurs qui ont déjà entré un ancien code gardent l'accès (retenu dans le téléphone).
const CODES = [
  '2f9661b5213d87203e22131ce0da831632ce95ece6863a80850453b7e76b71de', // code promo
  '16c7acbfadfc60700f6ff8ec1fb0aa9e9e466aead26770ed4c28b4dc1331ee60', // code Etsy, décembre 2026
];

const CLE = 'vmax_premium';
const JOUR = 86400000;
const $ = (id) => document.getElementById(id);

function lire() {
  try { return JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { return {}; }
}
function ecrire(etat) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { /* stockage indisponible */ }
}

// Jours d'essai restants (0 = fini, null = pas démarré)
function essaiRestant() {
  const { debut } = lire();
  if (!debut) return null;
  return Math.max(0, Math.ceil((new Date(debut).getTime() + ESSAI_JOURS * JOUR - Date.now()) / JOUR));
}

export function estPremium() {
  if (!PREMIUM_ACTIF) return true;
  if (ACCES_TOTAL) return !!lire().code;
  return !!lire().code || (essaiRestant() || 0) > 0;
}

// App payante et pas encore de code : tout est verrouillé sauf l'écran du code
export function estVerrouille() {
  return PREMIUM_ACTIF && ACCES_TOTAL && !lire().code;
}

// Texte court pour la ligne Premium des Réglages
export function statutCourt() {
  if (!PREMIUM_ACTIF) return '';
  if (ACCES_TOTAL) return lire().code ? 'Accès complet' : '';
  // Les textes sont traduits tout seuls à l'affichage (voir js/langue.js) : on les écrit en français
  if (lire().code) return 'Accès offert';
  const j = essaiRestant();
  if (j === null) return 'Essai gratuit 7 jours';
  return j > 0 ? `Essai : ${j} j restants` : 'Essai terminé';
}

async function empreinte(texte) {
  const octets = new TextEncoder().encode(texte.replace(/\s/g, '').toUpperCase());
  const hash = await crypto.subtle.digest('SHA-256', octets);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function afficherPremium() {
  const { code } = lire();
  if (ACCES_TOTAL) {
    $('accesCarte').hidden = !!code;
    $('premiumOffre').hidden = true;
    $('premiumPaiement').hidden = true;
    $('premiumCodeTitre').textContent = "Code d'accès";
    $('premiumEtat').textContent = code ? 'Accès complet : tout est débloqué.' : '';
    return Promise.resolve();
  }
  const j = essaiRestant();
  $('premiumEtat').textContent = code ? 'Accès offert avec ton code promo : tout est débloqué.'
    : j === null ? "Tu n'as pas encore démarré l'essai."
    : j > 0 ? `Essai en cours : ${j} jour${j > 1 ? 's' : ''} restant${j > 1 ? 's' : ''}.`
    : 'Ton essai est terminé. Pour garder le Premium, passe au paiement.';
  $('premiumEssai').hidden = !!code || j !== null;
  $('premiumPayer').hidden = !!code;
  $('premiumPrixLigne').textContent = `${PRIX} €`;
  return Promise.resolve();
}

export function brancherPremium({ apres }) {
  $('premiumEssai').addEventListener('click', () => {
    ecrire({ ...lire(), debut: new Date().toISOString() });
    afficherMessage('Essai de 7 jours démarré');
    afficherPremium();
    apres();
  });

  $('premiumCodeOk').addEventListener('click', async () => {
    const saisi = $('premiumCode').value;
    if (!saisi.trim()) { $('premiumCode').focus(); return; }
    if (CODES.includes(await empreinte(saisi))) {
      ecrire({ ...lire(), code: true });
      $('premiumCode').value = '';
      afficherMessage('Code accepté : tout est débloqué');
      afficherPremium();
      apres();
    } else {
      afficherMessage('Code invalide');
    }
  });

  $('premiumPayer').addEventListener('click', () => {
    if (PAIEMENT_URL) window.open(PAIEMENT_URL, '_blank', 'noopener');
    else afficherMessage("Le paiement n'est pas encore ouvert. Utilise l'essai ou un code promo.", 4200);
  });
}
