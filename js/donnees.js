/* =========================================================
   VMAX : les données, rangées dans la base du téléphone (IndexedDB)
   ---------------------------------------------------------
   Tout reste sur le téléphone : rien n'est envoyé sur Internet.
   La base a 5 tiroirs :

     series        une ligne par série
                   { id, profil, groupe, exercice, poids, reps, date }
     complements   une ligne par jour et par profil
                   { cle: 'p_main|2026-11-27', profil, jour, coches: { 'Créatine': true } }
     reglages      les réglages, rangés par nom
                   { cle: 'profils', valeur: [...] }
     seancesTypes  les séances types (construites à l'étape 6)
     objectifs     les objectifs (construits à l'étape 7)
   ========================================================= */

const NOM_BASE = 'vmax';
const VERSION_BASE = 1; // à augmenter seulement si on ajoute un tiroir

export const PROFIL_PAR_DEFAUT = 'p_main'; // le même identifiant que dans l'ancienne app

/* ---------- Les réglages de départ ----------
   Utilisés tant que rien n'a été enregistré. */
export const REGLAGES_PAR_DEFAUT = {
  preferences: { theme: 'rouge', themeAuto: true },
  profils: [{ id: PROFIL_PAR_DEFAUT, nom: 'Moi', couleur: '#FF3B30' }],
  profilActif: PROFIL_PAR_DEFAUT,
  minuteur: { reposAuto: true, duree: 120, son: true, ecranAllume: true }, // durée en secondes
  exercicesPerso: [],                                  // { groupe, nom, mode: 'charge' ou 'corps' }
  exercicesMasques: [],                                // 'Groupe||Exercice'
  listeComplements: ['Créatine', 'Collagène', 'Magnésium', 'Oméga-3', 'Whey (matin)', 'Whey (soir)'],
  momentsComplements: {},                              // { 'Créatine': 'matin' | 'seance' | 'soir' }
  difficulteRang: 'standard',                          // 'souple', 'standard' ou 'strict'
  sauvegarde: { derniere: null, rappel: true, repousseeJusqua: null },
  versionCatalogue: 0,                                 // version de la liste d'exercices déjà appliquée (voir js/exercices.js)
  seanceEnCours: null,                                 // la séance en cours (voir js/seances.js)
};

/* ---------- Ouverture de la base ---------- */
let baseOuverte = null;

function ouvrirBase() {
  if (baseOuverte) return baseOuverte;
  baseOuverte = new Promise((reussite, echec) => {
    const demande = indexedDB.open(NOM_BASE, VERSION_BASE);

    // Création des tiroirs, la première fois seulement
    demande.onupgradeneeded = () => {
      const base = demande.result;
      if (!base.objectStoreNames.contains('series')) {
        const series = base.createObjectStore('series', { keyPath: 'id' });
        series.createIndex('profil', 'profil');
      }
      if (!base.objectStoreNames.contains('complements')) base.createObjectStore('complements', { keyPath: 'cle' });
      if (!base.objectStoreNames.contains('reglages')) base.createObjectStore('reglages', { keyPath: 'cle' });
      if (!base.objectStoreNames.contains('seancesTypes')) base.createObjectStore('seancesTypes', { keyPath: 'id' });
      if (!base.objectStoreNames.contains('objectifs')) base.createObjectStore('objectifs', { keyPath: 'id' });
    };
    demande.onsuccess = () => reussite(demande.result);
    demande.onerror = () => echec(demande.error);
  });
  return baseOuverte;
}

// Transforme une demande IndexedDB en promesse
function attendre(demande) {
  return new Promise((reussite, echec) => {
    demande.onsuccess = () => reussite(demande.result);
    demande.onerror = () => echec(demande.error);
  });
}

// Ouvre un tiroir en lecture ('readonly') ou en écriture ('readwrite')
async function tiroir(nom, mode = 'readonly') {
  const base = await ouvrirBase();
  return base.transaction(nom, mode).objectStore(nom);
}

/* ---------- Compteur de modifications ----------
   Augmente à chaque écriture. Sert à savoir si un fichier de sauvegarde
   préparé à l'avance est encore à jour. */
let modifications = 0;
export function numeroModification() { return modifications; }

/* ---------- Lire et écrire ---------- */
export async function lireTout(nom) {
  return attendre((await tiroir(nom)).getAll());
}

export async function lire(nom, cle) {
  return attendre((await tiroir(nom)).get(cle));
}

export async function compter(nom) {
  return attendre((await tiroir(nom)).count());
}

export async function ecrire(nom, objet) {
  modifications++;
  return attendre((await tiroir(nom, 'readwrite')).put(objet));
}

export async function supprimer(nom, cle) {
  modifications++;
  return attendre((await tiroir(nom, 'readwrite')).delete(cle));
}

// Écrit dans plusieurs tiroirs d'un coup : soit tout est enregistré, soit rien.
// Exemple : ecrireEnUneFois({ series: [...], reglages: [{ cle: 'profils', valeur: [...] }] })
export async function ecrireEnUneFois(changements) {
  const noms = Object.keys(changements).filter((nom) => changements[nom].length);
  if (!noms.length) return;
  modifications++;
  const base = await ouvrirBase();
  return new Promise((reussite, echec) => {
    const transaction = base.transaction(noms, 'readwrite');
    noms.forEach((nom) => {
      const t = transaction.objectStore(nom);
      changements[nom].forEach((objet) => t.put(objet));
    });
    transaction.oncomplete = () => reussite();
    transaction.onerror = () => echec(transaction.error);
    transaction.onabort = () => echec(transaction.error);
  });
}

// Supprime plusieurs lignes d'un tiroir d'un coup
export async function supprimerTout(nom, cles) {
  if (!cles.length) return;
  modifications++;
  const base = await ouvrirBase();
  return new Promise((reussite, echec) => {
    const transaction = base.transaction(nom, 'readwrite');
    const t = transaction.objectStore(nom);
    cles.forEach((c) => t.delete(c));
    transaction.oncomplete = () => reussite();
    transaction.onerror = () => echec(transaction.error);
  });
}

// Écrit plusieurs lignes dans un tiroir : soit tout est enregistré, soit rien
export async function ecrireTout(nom, objets) {
  return ecrireEnUneFois({ [nom]: objets });
}

/* ---------- Réglages ---------- */
export async function lireReglage(nom) {
  const ligne = await lire('reglages', nom);
  if (ligne) return ligne.valeur;
  // Copie du réglage de départ, pour ne jamais le modifier par erreur
  return structuredClone(REGLAGES_PAR_DEFAUT[nom]);
}

export async function ecrireReglage(nom, valeur) {
  return ecrire('reglages', { cle: nom, valeur });
}

// Tous les réglages d'un coup, sous la forme { profils: [...], minuteur: {...}, … }
export async function lireTousLesReglages() {
  const reglages = structuredClone(REGLAGES_PAR_DEFAUT);
  (await lireTout('reglages')).forEach((ligne) => { reglages[ligne.cle] = ligne.valeur; });
  return reglages;
}

/* ---------- Protection des données ----------
   Demande au téléphone de ne jamais effacer la base, même s'il manque de place.
   Le téléphone décide seul : la réponse peut être oui ou non. */
export async function protegerDonnees() {
  if (!navigator.storage || !navigator.storage.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch (e) {
    return false;
  }
}

export async function donneesProtegees() {
  if (!navigator.storage || !navigator.storage.persisted) return false;
  try { return await navigator.storage.persisted(); } catch (e) { return false; }
}
