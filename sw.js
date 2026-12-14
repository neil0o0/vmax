/* =========================================================
   VMAX hors connexion (service worker)
   ---------------------------------------------------------
   - Au premier lancement, les fichiers de l'app sont gardés en mémoire.
   - Ensuite, l'app s'ouvre depuis cette mémoire (instantané, même sans réseau)
     et se met à jour en arrière-plan quand il y a du réseau.
   À CHAQUE NOUVELLE VERSION : change le numéro ci-dessous, sinon les
   téléphones garderont l'ancienne version.
   ========================================================= */

const VERSION = '1.7.0'; // le même numéro que dans js/version.js
const CACHE = 'vmax-' + VERSION;
const CACHE_POLICES = 'vmax-polices';

const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/themes.css',
  './css/base.css',
  './css/seance.css',
  './css/minuteur.css',
  './css/types.css',
  './css/progres.css',
  './css/ranked.css',
  './css/supplements.css',
  './css/reglages.css',
  './js/app.js',
  './js/version.js',
  './js/langue.js',
  './js/unite.js',
  './js/premium.js',
  './js/traductions.js',
  './js/outils.js',
  './js/donnees.js',
  './js/sauvegarde.js',
  './js/exercices.js',
  './js/programmes.js',
  './js/exemple.js',
  './js/calculs.js',
  './js/regle.js',
  './js/ecrans/seance.js',
  './js/ecrans/minuteur.js',
  './js/seances.js',
  './js/ecrans/types.js',
  './js/ecrans/resume.js',
  './js/ecrans/progres.js',
  './js/standards.js',
  './js/rangs.js',
  './js/ecrans/ranked.js',
  './js/ecrans/supplements.js',
  './js/ecrans/reglages.js',
  './images/rangs/rang-bronze.webp',
  './images/rangs/rang-silver.webp',
  './images/rangs/rang-gold.webp',
  './images/rangs/rang-platinium.webp',
  './images/rangs/rang-diamond.webp',
  './images/rangs/rang-boss.webp',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' : on va chercher les fichiers sur le serveur, jamais une copie
  // gardée par le navigateur, sinon la nouvelle version pourrait garder d'anciens fichiers
  const requetes = FICHIERS.map((f) => new Request(f, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requetes)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Supprime les anciennes versions gardées en mémoire
  event.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith('vmax-') && n !== CACHE && n !== CACHE_POLICES).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const requete = event.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);

  // Police Archivo : gardée en mémoire après le premier chargement
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(CACHE_POLICES).then((cache) =>
        cache.match(requete).then((enMemoire) => enMemoire || fetch(requete).then((reponse) => {
          cache.put(requete, reponse.clone());
          return reponse;
        }))
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Fichiers de l'app : réponse immédiate depuis la mémoire, mise à jour en arrière-plan
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(requete, { ignoreSearch: true }).then((enMemoire) => {
        const reseau = fetch(requete).then((reponse) => {
          if (reponse.ok) cache.put(requete, reponse.clone());
          return reponse;
        }).catch(() => (requete.mode === 'navigate' ? cache.match('./index.html') : undefined));
        return enMemoire || reseau;
      })
    )
  );
});
