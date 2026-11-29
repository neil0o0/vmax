/* =========================================================
   VMAX : langue de l'app
   ---------------------------------------------------------
   L'app est écrite en français. Dans une autre langue, chaque texte
   affiché est traduit au moment où il apparaît à l'écran, grâce à la
   table de js/traductions.js (une ligne par texte, une colonne par langue).

   Langue utilisée :
     1. celle choisie dans Réglages (rangée avec les préférences) ;
     2. sinon celle du téléphone, si VMAX la parle ;
     3. sinon l'anglais.

   Pour ajouter une langue : ajoute-la dans LANGUES (même ordre que les
   colonnes de js/traductions.js), puis une colonne dans la table.
   ========================================================= */

import { TEXTES } from './traductions.js';

// L'ordre suit les colonnes de la table de traductions
export const LANGUES = [
  { id: 'fr', nom: 'Français', locale: 'fr-FR' },
  { id: 'en', nom: 'English', locale: 'en-GB' },
  { id: 'nl', nom: 'Nederlands', locale: 'nl-NL' },
  { id: 'it', nom: 'Italiano', locale: 'it-IT' },
  { id: 'tr', nom: 'Türkçe', locale: 'tr-TR' },
];
const IDS = LANGUES.map((l) => l.id);

function langueChoisie() {
  try {
    const p = JSON.parse(localStorage.getItem('vmax_preferences') || '{}');
    if (IDS.includes(p.langue)) return p.langue;
  } catch (e) { /* stockage indisponible : langue du téléphone */ }
  const duTelephone = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  for (const l of duTelephone) {
    const code = String(l).slice(0, 2).toLowerCase();
    if (IDS.includes(code)) return code;
  }
  return 'en';
}

export const LANGUE = langueChoisie();
// Format des dates et des nombres (« 82,5 » en français, « 82.5 » en anglais)
export const LOCALE = LANGUES.find((l) => l.id === LANGUE).locale;

/* ---------- Préparation de la table ----------
   Un texte sans {…} se traduit tel quel.
   Un texte avec {…} est un modèle : « Thème {nom} » traduit « Thème Océan ».
   {n} (ou {n2}…) n'accepte qu'un nombre ; les autres acceptent n'importe quel texte,
   lui-même traduit s'il est dans la table (nom d'exercice, de groupe…). */
const COLONNE = IDS.indexOf(LANGUE);
const exacts = new Map();
const enMinuscules = new Map();
const modeles = [];

function compiler(fr, traduction) {
  const noms = [];
  let poids = 0;
  const source = fr.split(/(\{\w+\})/).map((morceau) => {
    const p = morceau.match(/^\{(\w+)\}$/);
    if (p) {
      noms.push(p[1]);
      return /^n\d*$/.test(p[1]) ? '([+\\-−]?\\d[\\d\\s.,\\u00a0\\u202f]*)' : '(.+?)';
    }
    poids += morceau.length;
    return morceau.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('');
  return { re: new RegExp('^' + source + '$'), noms, traduction, poids };
}

if (COLONNE > 0) {
  TEXTES.forEach((ligne) => {
    const fr = ligne[0];
    const traduction = ligne[COLONNE];
    if (!traduction) return;
    if (/\{\w+\}/.test(fr)) modeles.push(compiler(fr, traduction));
    else {
      exacts.set(fr, traduction);
      enMinuscules.set(fr.toLowerCase(), traduction);
    }
  });
  // Les modèles les plus précis (le plus de texte fixe) passent en premier
  modeles.sort((a, b) => b.poids - a.poids);
}

function traduireCoeur(texte, profondeur) {
  if (exacts.has(texte)) return exacts.get(texte);
  // Un nom écrit en minuscules au milieu d'une phrase (« au développé couché barre »)
  if (texte === texte.toLowerCase() && enMinuscules.has(texte)) return enMinuscules.get(texte).toLocaleLowerCase(LOCALE);
  if (profondeur > 4) return null;
  for (const m of modeles) {
    const r = texte.match(m.re);
    if (!r) continue;
    let sortie = m.traduction;
    m.noms.forEach((nom, i) => {
      const valeur = r[i + 1];
      const traduite = /^n\d*$/.test(nom) ? valeur : (traduireCoeur(valeur, profondeur + 1) ?? valeur);
      sortie = sortie.split('{' + nom + '}').join(traduite);
    });
    return sortie;
  }
  return null;
}

// Traduit un texte écrit en français (rendu tel quel s'il n'est pas dans la table)
export function t(texte) {
  if (COLONNE <= 0 || !texte) return texte;
  const m = String(texte).match(/^(\s*)([\s\S]*?)(\s*)$/);
  const coeur = m[2];
  if (!coeur || !/\p{L}/u.test(coeur)) return texte;
  let r = traduireCoeur(coeur, 0);
  if (r == null) return texte;
  // Une phrase qui commençait par une majuscule en garde une (« kasım… » → « Kasım… »)
  const premiere = coeur[0];
  if (premiere !== premiere.toLowerCase() && r[0] === r[0].toLocaleLowerCase(LOCALE)) {
    r = r[0].toLocaleUpperCase(LOCALE) + r.slice(1);
  }
  return m[1] + r + m[3];
}

/* ---------- Traduction de la page, au fil des affichages ---------- */
const ATTRIBUTS = ['aria-label', 'placeholder', 'title', 'label'];
const posesTexte = new WeakMap();   // texte posé par la traduction, pour ne pas le retraduire
const posesAttribut = new WeakMap();

function traduireNoeudTexte(noeud) {
  const parent = noeud.parentNode;
  if (!parent || parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE') return;
  if (posesTexte.get(noeud) === noeud.data) return;
  const r = t(noeud.data);
  if (r !== noeud.data) { posesTexte.set(noeud, r); noeud.data = r; }
}

function traduireAttributs(el) {
  let poses = posesAttribut.get(el);
  ATTRIBUTS.forEach((a) => {
    if (!el.hasAttribute(a)) return;
    const v = el.getAttribute(a);
    if (poses && poses[a] === v) return;
    const r = t(v);
    if (r === v) return;
    if (!poses) { poses = {}; posesAttribut.set(el, poses); }
    poses[a] = r;
    el.setAttribute(a, r);
  });
}

function parcourir(racine) {
  if (racine.nodeType === Node.TEXT_NODE) { traduireNoeudTexte(racine); return; }
  if (racine.nodeType !== Node.ELEMENT_NODE) return;
  traduireAttributs(racine);
  const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while ((n = marcheur.nextNode())) {
    if (n.nodeType === Node.TEXT_NODE) traduireNoeudTexte(n);
    else traduireAttributs(n);
  }
}

function demarrer() {
  const html = document.documentElement;
  html.lang = LANGUE;
  if (COLONNE > 0) {
    parcourir(html);
    new MutationObserver((changements) => {
      changements.forEach((c) => {
        if (c.type === 'characterData') traduireNoeudTexte(c.target);
        else if (c.type === 'attributes') traduireAttributs(c.target);
        else c.addedNodes.forEach(parcourir);
      });
    }).observe(html, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTS });
  }
  // index.html cache la page le temps de la traduire (pas de flash en français)
  html.classList.remove('traduction');
}

demarrer();
