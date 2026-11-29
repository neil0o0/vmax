/* =========================================================
   VMAX : sélecteur avec règle graduée (poids, reps)
   ---------------------------------------------------------
   - Le grand chiffre en haut : on peut le toucher pour taper la valeur.
   - La règle : on la fait glisser, la valeur est lue sous le trait du milieu.
   - Les boutons − et + : un pas à la fois.
   Pour rester fluide, la règle est un simple défilement du navigateur
   (avec aimantation sur chaque trait) et la valeur n'est lue qu'une fois
   par image affichée.
   ========================================================= */

import { lireNombre } from './outils.js';
import { LOCALE } from './langue.js';

const MOINS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

/**
 * conteneur   l'élément où dessiner le sélecteur
 * nom         « Poids », « Répétitions »… (lu par les lecteurs d'écran)
 * unite       « kg », « reps »
 * min, max, pas
 * largeur     écart en pixels entre deux traits
 * grandTous   un grand trait avec son chiffre toutes les N unités (5 → 5, 10, 15…)
 * decimales   nombre de décimales affichées dans le grand chiffre
 * auChangement(valeur)   appelé à chaque changement
 */
export function creerSelecteur({ conteneur, nom, unite, min, max, pas, largeur, grandTous, decimales = 0, auChangement = () => {} }) {
  const nombreTraits = Math.round((max - min) / pas);
  const moyenTous = grandTous / 2;
  let traits = '';
  for (let i = 0; i <= nombreTraits; i++) {
    const v = arrondir(min + i * pas);
    const grand = Math.abs(v / grandTous - Math.round(v / grandTous)) < 1e-9;
    const moyen = !grand && Math.abs(v / moyenTous - Math.round(v / moyenTous)) < 1e-9;
    traits += grand ? `<span class="trait grand"><em>${v}</em></span>` : `<span class="trait${moyen ? ' moyen' : ''}"></span>`;
  }

  conteneur.classList.add('selecteur');
  conteneur.style.setProperty('--largeur-trait', largeur + 'px');
  conteneur.innerHTML = `
    <div class="selecteur-valeur">
      <input class="selecteur-chiffre nombre" type="text" inputmode="decimal" autocomplete="off" aria-label="${nom} en ${unite}">
      <span class="selecteur-unite">${unite}</span>
    </div>
    <div class="regle" role="slider" tabindex="0" aria-label="${nom}" aria-valuemin="${min}" aria-valuemax="${max}">
      <div class="regle-piste"><div class="regle-traits">${traits}</div></div>
      <span class="regle-repere" aria-hidden="true"></span>
    </div>
    <div class="selecteur-pas">
      <button class="selecteur-bouton" type="button" data-sens="-1" aria-label="Moins ${String(pas).replace('.', ',')} ${unite}">${MOINS}</button>
      <button class="selecteur-bouton" type="button" data-sens="1" aria-label="Plus ${String(pas).replace('.', ',')} ${unite}">${PLUS}</button>
    </div>`;

  const chiffre = conteneur.querySelector('.selecteur-chiffre');
  const regle = conteneur.querySelector('.regle');
  const piste = conteneur.querySelector('.regle-piste');
  const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');

  let valeur = min;
  let suitLeDoigt = false; // vrai seulement quand c'est la personne qui fait glisser la règle
  let image = 0;

  function arrondir(v) { return Math.round(v * 100) / 100; }
  function borner(v) { return Math.min(max, Math.max(min, v)); }
  function texte(v) { return v.toLocaleString(LOCALE, { minimumFractionDigits: decimales, maximumFractionDigits: Math.max(decimales, 2) }); }

  // Le champ prend la largeur de son texte, pour que l'unité reste collée au chiffre
  function ajusterLargeur() { chiffre.style.width = (Math.max(1, chiffre.value.length) + 0.3) + 'ch'; }

  function afficher() {
    chiffre.value = texte(valeur);
    ajusterLargeur();
    regle.setAttribute('aria-valuenow', String(valeur));
    regle.setAttribute('aria-valuetext', `${texte(valeur)} ${unite}`);
  }

  // Place la règle sur la valeur, sans déclencher la lecture du défilement
  function placer(anime) {
    suitLeDoigt = false;
    const gauche = Math.round((valeur - min) / pas) * largeur;
    piste.scrollTo({ left: gauche, behavior: anime && !mouvementReduit.matches ? 'smooth' : 'auto' });
  }

  function definir(v, anime = false) {
    if (!Number.isFinite(v)) { afficher(); return; }
    valeur = arrondir(borner(v));
    afficher();
    placer(anime);
    auChangement(valeur);
  }

  // Lecture de la règle pendant qu'on la fait glisser
  ['pointerdown', 'touchstart', 'wheel'].forEach((type) => piste.addEventListener(type, () => { suitLeDoigt = true; }, { passive: true }));
  piste.addEventListener('scroll', () => {
    if (!suitLeDoigt || image) return;
    image = requestAnimationFrame(() => {
      image = 0;
      const v = arrondir(borner(min + Math.round(piste.scrollLeft / largeur) * pas));
      if (v !== valeur) { valeur = v; afficher(); auChangement(valeur); }
    });
  }, { passive: true });

  // Un pas en plus ou en moins, en se recalant sur la graduation
  function pasSuivant(sens) {
    const position = valeur / pas;
    const cale = sens > 0 ? Math.floor(position + 1e-9) : Math.ceil(position - 1e-9);
    return (cale + sens) * pas;
  }
  conteneur.querySelectorAll('.selecteur-bouton').forEach((b) => {
    b.addEventListener('click', () => definir(pasSuivant(Number(b.dataset.sens)), true));
  });

  // Clavier sur la règle (accessibilité)
  regle.addEventListener('keydown', (e) => {
    const actions = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (e.key in actions) { e.preventDefault(); definir(valeur + actions[e.key] * pas, true); }
    else if (e.key === 'Home') { e.preventDefault(); definir(min, true); }
    else if (e.key === 'End') { e.preventDefault(); definir(max, true); }
  });

  // Valeur tapée dans le grand chiffre
  chiffre.addEventListener('input', ajusterLargeur);
  chiffre.addEventListener('focus', () => chiffre.select());
  chiffre.addEventListener('keydown', (e) => { if (e.key === 'Enter') chiffre.blur(); });
  chiffre.addEventListener('change', () => definir(lireNombre(chiffre.value)));
  chiffre.addEventListener('blur', () => afficher());

  return {
    get valeur() { return valeur; },
    definir,
    // À appeler quand le sélecteur redevient visible : la règle ne peut se placer que si elle est affichée
    recaler() { placer(false); },
  };
}

/* =========================================================
   Petit champ chiffré avec − et + (utilisé pour le cardio)
   ========================================================= */
export function creerChamp({ conteneur, nom, unite, min, max, pas, decimales = 0, auChangement = () => {} }) {
  const id = 'champ-' + Math.random().toString(36).slice(2, 8);
  conteneur.classList.add('champ');
  conteneur.innerHTML = `
    <label class="champ-nom" for="${id}">${nom}</label>
    <div class="champ-ligne">
      <button class="champ-bouton" type="button" data-sens="-1" aria-label="${nom} : moins ${String(pas).replace('.', ',')} ${unite}">${MOINS}</button>
      <span class="champ-valeur"><input class="champ-chiffre nombre" id="${id}" type="text" inputmode="decimal" autocomplete="off"><span class="champ-unite">${unite}</span></span>
      <button class="champ-bouton" type="button" data-sens="1" aria-label="${nom} : plus ${String(pas).replace('.', ',')} ${unite}">${PLUS}</button>
    </div>`;
  const chiffre = conteneur.querySelector('input');
  let valeur = min;

  const arrondir = (v) => Math.round(v * 100) / 100;
  const texte = (v) => v.toLocaleString(LOCALE, { maximumFractionDigits: Math.max(decimales, 2) });
  function definir(v) {
    if (Number.isFinite(v)) {
      valeur = arrondir(Math.min(max, Math.max(min, v)));
      auChangement(valeur);
    }
    chiffre.value = texte(valeur);
  }
  conteneur.querySelectorAll('.champ-bouton').forEach((b) => {
    b.addEventListener('click', () => {
      const sens = Number(b.dataset.sens);
      const position = valeur / pas;
      const cale = sens > 0 ? Math.floor(position + 1e-9) : Math.ceil(position - 1e-9);
      definir((cale + sens) * pas);
    });
  });
  chiffre.addEventListener('focus', () => chiffre.select());
  chiffre.addEventListener('keydown', (e) => { if (e.key === 'Enter') chiffre.blur(); });
  chiffre.addEventListener('change', () => definir(lireNombre(chiffre.value)));
  chiffre.addEventListener('blur', () => { chiffre.value = texte(valeur); });

  return { get valeur() { return valeur; }, definir };
}
