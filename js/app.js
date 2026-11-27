/* =========================================================
   VMAX : démarrage de l'app
   - navigation entre les écrans (barre d'onglets + adresse #ecran)
   - thèmes (choix + thème automatique en mode sombre)
   - installation hors connexion (service worker)
   ========================================================= */

export const VERSION = '0.1.0';

/* ---------- Les 9 thèmes (les couleurs sont dans css/themes.css) ---------- */
export const THEMES = [
  { id: 'rouge',    nom: 'Rouge',         fond: '#FFFFFF', accent: '#FF3B30' },
  { id: 'nuit',     nom: 'Nuit rouge',    fond: '#0E0E10', accent: '#FF453A' },
  { id: 'ocean',    nom: 'Océan',         fond: '#FFFFFF', accent: '#0A66FF' },
  { id: 'graphite', nom: 'Graphite',      fond: '#FFFFFF', accent: '#111111' },
  { id: 'sunset',   nom: 'Sunset',        fond: '#08070A', accent: '#FF9F0A' },
  { id: 'orange',   nom: 'Orange course', fond: '#FFFFFF', accent: '#FC4C02' },
  { id: 'studio',   nom: 'Studio vert',   fond: '#121212', accent: '#1DB954' },
  { id: 'anneaux',  nom: 'Anneaux',       fond: '#000000', accent: '#FA114F' },
  { id: 'volt',     nom: 'Volt',          fond: '#0B0B0B', accent: '#D4FF3A' },
];

/* ---------- Les écrans ---------- */
const ECRANS = {
  seance:      'Séance',
  progres:     'Progrès',
  ranked:      'Ranked',
  minuteur:    'Minuteur',
  supplements: 'Suppléments',
  reglages:    'Réglages',
};
const ECRAN_PAR_DEFAUT = 'seance';

/* ---------- Préférences ----------
   Gardées pour l'instant dans le petit stockage du navigateur.
   À l'étape 2, elles rejoindront la base de données du téléphone. */
const CLE_PREFERENCES = 'vmax_preferences';

function lirePreferences() {
  try {
    return Object.assign({ theme: 'rouge', themeAuto: true }, JSON.parse(localStorage.getItem(CLE_PREFERENCES) || '{}'));
  } catch (e) {
    return { theme: 'rouge', themeAuto: true };
  }
}
function enregistrerPreferences(prefs) {
  try { localStorage.setItem(CLE_PREFERENCES, JSON.stringify(prefs)); } catch (e) { /* stockage indisponible : on continue sans */ }
}

let preferences = lirePreferences();
const modeSombre = window.matchMedia('(prefers-color-scheme: dark)');

/* ---------- Thème ---------- */
function themeEffectif() {
  return (preferences.themeAuto && modeSombre.matches) ? 'nuit' : preferences.theme;
}

function appliquerTheme() {
  const id = themeEffectif();
  const theme = THEMES.find(t => t.id === id) || THEMES[0];
  document.documentElement.setAttribute('data-theme', theme.id);
  // Couleur de la barre d'état du téléphone
  document.querySelector('meta[name="theme-color"]').setAttribute('content', theme.fond);
  afficherPastilles();
}

function afficherPastilles() {
  const conteneur = document.getElementById('pastilles');
  const actif = preferences.theme;
  conteneur.innerHTML = THEMES.map(t => `
    <button class="pastille" type="button" role="radio" aria-checked="${t.id === actif}" data-theme-id="${t.id}">
      <span class="pastille-couleur" style="background: linear-gradient(135deg, ${t.fond} 50%, ${t.accent} 50%)" aria-hidden="true"></span>
      ${t.nom}
    </button>`).join('');
  document.getElementById('themeAuto').checked = preferences.themeAuto;
}

document.getElementById('pastilles').addEventListener('click', (e) => {
  const bouton = e.target.closest('[data-theme-id]');
  if (!bouton) return;
  preferences.theme = bouton.dataset.themeId;
  enregistrerPreferences(preferences);
  appliquerTheme();
  const nom = THEMES.find(t => t.id === preferences.theme).nom;
  if (preferences.themeAuto && modeSombre.matches) {
    afficherMessage(`Thème ${nom} choisi. Ton téléphone est en mode sombre : Nuit rouge reste affiché tant que « Automatique » est activé.`);
  } else {
    afficherMessage(`Thème ${nom}`);
  }
});

document.getElementById('themeAuto').addEventListener('change', (e) => {
  preferences.themeAuto = e.target.checked;
  enregistrerPreferences(preferences);
  appliquerTheme();
});

modeSombre.addEventListener('change', appliquerTheme);

/* ---------- Navigation ---------- */
function ecranDepuisAdresse() {
  const nom = location.hash.replace('#', '');
  return ECRANS[nom] ? nom : ECRAN_PAR_DEFAUT;
}

function afficherEcran(nom) {
  document.querySelectorAll('.ecran').forEach(el => el.classList.toggle('actif', el.id === 'ecran-' + nom));
  document.querySelectorAll('.onglet').forEach(b => {
    if (b.dataset.ecran === nom) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  const reglages = document.getElementById('boutonReglages');
  if (nom === 'reglages') reglages.setAttribute('aria-current', 'page');
  else reglages.removeAttribute('aria-current');
  document.getElementById('titre').textContent = ECRANS[nom];
  document.title = nom === ECRAN_PAR_DEFAUT ? 'VMAX' : `${ECRANS[nom]} · VMAX`;
  window.scrollTo(0, 0);
}

function allerA(nom) {
  if (location.hash !== '#' + nom) location.hash = nom; // déclenche hashchange
  else afficherEcran(nom);
}

document.querySelector('.onglets').addEventListener('click', (e) => {
  const bouton = e.target.closest('[data-ecran]');
  if (bouton) allerA(bouton.dataset.ecran);
});
document.getElementById('boutonReglages').addEventListener('click', () => allerA('reglages'));
document.getElementById('boutonProfil').addEventListener('click', () => allerA('reglages'));
window.addEventListener('hashchange', () => afficherEcran(ecranDepuisAdresse()));

/* ---------- Barre du haut : trait quand on fait défiler ---------- */
const barreHaut = document.getElementById('barreHaut');
window.addEventListener('scroll', () => {
  barreHaut.classList.toggle('defile', window.scrollY > 8);
}, { passive: true });

/* ---------- Date du jour ---------- */
const aujourdhui = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
document.getElementById('date').textContent = aujourdhui.charAt(0).toUpperCase() + aujourdhui.slice(1);

/* ---------- Message en bas de l'écran ---------- */
let minuterieMessage;
export function afficherMessage(texte) {
  const el = document.getElementById('message');
  el.textContent = texte;
  el.classList.add('visible');
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => el.classList.remove('visible'), 2600);
}

/* ---------- Hors connexion ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* l'app marche quand même, sans le mode hors connexion */ });
  });
}

/* ---------- Démarrage ---------- */
document.getElementById('version').textContent = VERSION;
appliquerTheme();
afficherEcran(ecranDepuisAdresse());
