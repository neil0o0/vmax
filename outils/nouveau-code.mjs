// VMAX : nouveau code d'accès Etsy du mois (à lancer une fois par mois : node outils/nouveau-code.mjs)
// - crée un code VMAX-XXXX-XXXX au hasard et l'affiche (à mettre dans le PDF de l'acheteur) ;
// - dans js/premium.js, garde le code promo, le code Etsy du mois d'avant et ajoute le nouveau :
//   les codes plus vieux ne marchent plus, donc un code partagé meurt au bout de deux mois au plus ;
// - augmente la version (sw.js et js/version.js) pour que les téléphones prennent la nouvelle liste.
// Les acheteurs qui ont déjà entré un code gardent l'accès : il est retenu dans leur téléphone.
import { createHash, randomInt } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
// Fins de ligne : on travaille en \n et on remet celles du fichier (\r\n sous Windows) à l'écriture
const crlf = {};
const lireF = (f) => { const t = readFileSync(new URL(f, racine), 'utf8'); crlf[f] = t.includes('\r\n'); return t.replace(/\r\n/g, '\n'); };
const ecrireF = (f, t) => writeFileSync(new URL(f, racine), crlf[f] ? t.replace(/\n/g, '\r\n') : t);

// Pas de 0/O ni de 1/I/L : le code est recopié à la main depuis le PDF
const LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const bloc = () => Array.from({ length: 4 }, () => LETTRES[randomInt(LETTRES.length)]).join('');
const code = `VMAX-${bloc()}-${bloc()}`;
// Même calcul que empreinte() dans js/premium.js
const hash = createHash('sha256').update(code.replace(/\s/g, '').toUpperCase()).digest('hex');
const mois = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

// 1. Liste CODES
const premium = lireF('js/premium.js');
const [avant, reste] = premium.split('const CODES = [\n');
const [liste, apres] = reste.split('\n];');
const lignes = liste.split('\n');
const etsy = lignes.filter((l) => l.includes('// code Etsy'));
if (etsy.some((l) => l.includes(`// code Etsy, ${mois}`))) throw new Error(`Il y a déjà un code Etsy pour ${mois}.`);
const nouvelles = [
  ...lignes.filter((l) => !l.includes('// code Etsy')),
  ...etsy.slice(-1),
  `  '${hash}', // code Etsy, ${mois}`,
];
ecrireF('js/premium.js', `${avant}const CODES = [\n${nouvelles.join('\n')}\n];${apres}`);

// 2. Version : 1.6.0 devient 1.6.1
const v = lireF('js/version.js').match(/VERSION = '(\d+)\.(\d+)\.(\d+)'/);
const ancienne = `${v[1]}.${v[2]}.${v[3]}`;
const version = `${v[1]}.${v[2]}.${Number(v[3]) + 1}`;
for (const f of ['js/version.js', 'sw.js']) {
  const t = lireF(f);
  if (!t.includes(`VERSION = '${ancienne}'`)) throw new Error(`${f} n'a pas la version ${ancienne} : corrige-la à la main d'abord.`);
  ecrireF(f, t.replace(`VERSION = '${ancienne}'`, `VERSION = '${version}'`));
}

// Vérification
const fin = lireF('js/premium.js');
console.assert(fin.includes(hash), 'empreinte absente');
console.assert((fin.match(/\/\/ code Etsy/g) || []).length <= 2, 'trop de codes Etsy');
console.assert(lireF('sw.js').includes(`'${version}'`) && lireF('js/version.js').includes(`'${version}'`), 'versions différentes');

console.log(`\nNouveau code Etsy (${mois}) : ${code}`);
console.log(`Version ${ancienne} -> ${version}`);
console.log('À faire : mettre ce code dans le PDF, remplacer le fichier sur Etsy, puis envoyer les changements sur GitHub.');
