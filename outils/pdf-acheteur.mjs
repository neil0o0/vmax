// VMAX : prépare le guide de l'acheteur (le fichier livré sur Etsy), en anglais.
// Usage : node outils/pdf-acheteur.mjs VMAX-XXXX-XXXX [dossier]
// Écrit <dossier>/vmax-guide.html (par défaut ../etsy/pdf, hors du dépôt : le code ne doit pas être publié).
// Ensuite : ouvrir ce fichier dans Chrome et l'imprimer en PDF (format Letter, sans marges, arrière-plans activés).
// Les programmes viennent de js/programmes.js, traduits avec js/traductions.js : rien à recopier à la main.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const code = (process.argv[2] || '').trim().toUpperCase();
if (!/^VMAX-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) throw new Error('Donne le code du mois, par exemple : node outils/pdf-acheteur.mjs VMAX-AB12-CD34');
const racine = new URL('../', import.meta.url);
const dossier = new URL((process.argv[3] || '../etsy/pdf').replace(/\/?$/, '/'), racine);

// Les deux fichiers sont des modules du navigateur : on lit juste leur tableau
const charger = (f, nom) => new Function(readFileSync(new URL(f, racine), 'utf8').replace(/export const (\w+)/g, 'const $1') + `; return ${nom};`)();
const PROGRAMMES = charger('js/programmes.js', 'PROGRAMMES');
const EN = new Map(charger('js/traductions.js', 'TEXTES').map((l) => [l[0], l[1]]));
// Comme l'app (js/langue.js) : un texte absent de la table reste tel quel, « · » sépare des morceaux traduits un par un
// shortcut : seuls les modèles avec {n} en fin de texte (« Jour {n} ») sont gérés ; reprendre js/langue.js si un programme en utilise d'autres
const avecNombre = (t) => { const m = t.match(/^(.*?)(\d+)$/); const r = m && EN.get(m[1] + '{n}'); return r ? r.replace('{n}', m[2]) : undefined; };
const en = (t) => EN.get(t) ?? avecNombre(t) ?? t.split(' · ').map((m) => EN.get(m) ?? m).join(' · ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const manquants = new Set();
const tr = (t) => { const r = en(t); if (r === t && /[éèàçû]|séance|semaine|Jour/i.test(t)) manquants.add(t); return r; };

const programme = (p) => `
  <section class="prog">
    <h3>${esc(tr(p.nom))}</h3>
    <p class="detail">${esc(tr(p.detail))}</p>
    <div class="seances">${p.seances.map((s) => `
      <div class="seance"><b>${esc(tr(s.nom))}</b><ol>${s.exercices.map((e) => `<li>${esc(tr(e.nom))}</li>`).join('')}</ol></div>`).join('')}
    </div>
  </section>`;
const programmes = PROGRAMMES.map(programme);
if (manquants.size) throw new Error('Pas de traduction anglaise pour : ' + [...manquants].join(' | '));

const LIEN = 'https://neil0o0.github.io/vmax/';
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>VMAX · Your guide</title>
<style>
  @page { size: Letter; margin: 0; }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 8.5in; height: 11in; padding: 0.7in 0.75in; page-break-after: always; position: relative; overflow: hidden; }
  .page:last-child { page-break-after: auto; }
  .logo { font-weight: 900; letter-spacing: 4px; color: #e1251b; font-size: 18px; }
  h1 { font-size: 44px; font-weight: 900; text-transform: uppercase; line-height: 1.05; margin: 14px 0 10px; }
  h2 { font-size: 26px; font-weight: 900; text-transform: uppercase; margin: 0 0 14px; }
  h3 { font-size: 19px; font-weight: 800; }
  p { font-size: 14.5px; line-height: 1.5; margin: 8px 0; }
  .boite { background: #f3f2f5; border-radius: 16px; padding: 22px 24px; margin: 20px 0; }
  .etiquette { font-size: 12px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #666; }
  .lien { font-size: 24px; font-weight: 800; color: #e1251b; text-decoration: none; word-break: break-all; }
  .code { font-family: Consolas, "Courier New", monospace; font-size: 36px; font-weight: 800; letter-spacing: 3px; margin-top: 6px; }
  .note { font-size: 13px; color: #555; }
  .alerte { border-left: 5px solid #e1251b; padding: 10px 14px; background: #fff3f2; border-radius: 6px; font-size: 14px; margin: 14px 0; }
  ol.etapes { padding-left: 22px; } ol.etapes li { font-size: 14.5px; line-height: 1.5; margin: 7px 0; }
  .colonnes { display: flex; gap: 22px; } .colonnes > div { flex: 1; }
  .prog { margin-bottom: 18px; }
  .prog .detail { color: #555; font-size: 13px; margin: 2px 0 8px; }
  .seances { display: flex; flex-wrap: wrap; gap: 8px; }
  .seance { flex: 0 0 calc((100% - 16px) / 3); background: #f3f2f5; border-radius: 10px; padding: 8px 12px; font-size: 12.5px; }
  .seance ol { padding-left: 18px; margin-top: 3px; } .seance li { line-height: 1.35; }
  .pied { position: absolute; bottom: 0.45in; left: 0.75in; right: 0.75in; font-size: 11px; color: #888; display: flex; justify-content: space-between; }
</style></head><body>

<div class="page">
  <div class="logo">VMAX</div>
  <h1>Welcome to VMAX</h1>
  <p>Thanks for your order! VMAX is a workout tracker that lives on your phone. Log your sets, follow your progress and earn a strength rank for every lift.</p>
  <div class="boite">
    <div class="etiquette">1 · Open this link on your phone</div>
    <p><a class="lien" href="${LIEN}">${LIEN.replace('https://', '')}</a></p>
    <div class="etiquette" style="margin-top:18px">2 · Enter your access code</div>
    <div class="code">${code}</div>
    <p class="note">Type it with the dashes. Lowercase is fine.</p>
  </div>
  <div class="alerte"><b>On iPhone, use Safari.</b> If the link opens inside the Etsy app or another browser, copy it and paste it into Safari. Only Safari can add VMAX to your home screen.</div>
  <h2 style="margin-top:22px">3 · Add it to your home screen</h2>
  <div class="colonnes">
    <div><h3>iPhone (Safari)</h3><ol class="etapes"><li>Tap the Share button at the bottom of the screen.</li><li>Tap “Add to Home Screen”.</li><li>Tap “Add”. VMAX now opens like a normal app.</li></ol></div>
    <div><h3>Android (Chrome)</h3><ol class="etapes"><li>Tap the ⋮ menu at the top right.</li><li>Tap “Install app” (or “Add to Home screen”).</li><li>Confirm. VMAX now opens like a normal app.</li></ol></div>
  </div>
  <p class="note" style="margin-top:14px">You only enter the code once. After that, VMAX also works offline.</p>
  <div class="pied"><span>VMAX · Your guide</span><span>1</span></div>
</div>

<div class="page">
  <div class="logo">VMAX</div>
  <h2 style="margin-top:14px">Your first workout</h2>
  <ol class="etapes">
    <li><b>Set your profile.</b> On the Ranked screen, tap Edit and enter your bodyweight and sex. Ranks are calculated from them.</li>
    <li><b>Pick a program</b> (next pages). On the Workout screen, open “Ready-made programs” and tap Add. Its workouts appear under “Your routines”.</li>
    <li><b>Start a workout.</b> Tap Start on a routine, then log each set: weight and reps.</li>
    <li><b>Rest between sets</b> with the Timer screen (1 min, 1:30, 2 min or 3 min).</li>
    <li><b>Watch your progress</b> on the Progress screen: a chart and your record for every exercise.</li>
  </ol>
  <div class="boite">
    <h3>How to progress</h3>
    <p>Each program gives a range of reps, for example 8 to 12. Start with a weight you can lift for the low end of the range with good form. When you reach the top of the range on every set, add a little weight next time (about 2.5 kg for big lifts, 1 to 2 kg for small ones) and work back up.</p>
    <p>Warm up with one or two light sets before your first exercise. Stop a set when your form breaks down.</p>
  </div>
  <div class="boite">
    <h3>Keep your data safe</h3>
    <p>Your sets are saved on your phone only. Nothing is sent to a server. Every couple of weeks, open Settings and tap “Export my data” to keep a backup file. On a new phone, open the link, enter the code, then use “Import a backup”.</p>
  </div>
  <p class="note">Weights are in kilograms (kg). VMAX is a training log, not medical advice: check with a doctor before starting if you have any health condition.</p>
  <div class="pied"><span>VMAX · Your guide</span><span>2</span></div>
</div>

<div class="page">
  <div class="logo">VMAX</div>
  <h2 style="margin-top:14px">The 4 ready-made programs</h2>
  <p class="note" style="margin-bottom:14px">Each one is already in the app: add it in one tap from the Workout screen. Pick the one that fits the days you can train.</p>
  ${programmes.slice(0, 2).join('')}
  <div class="pied"><span>VMAX · Your guide</span><span>3</span></div>
</div>

<div class="page">
  <div class="logo">VMAX</div>
  <h2 style="margin-top:14px">The 4 ready-made programs (continued)</h2>
  ${programmes.slice(2).join('')}
  <div class="pied"><span>VMAX · Your guide</span><span>4</span></div>
</div>

<div class="page">
  <div class="logo">VMAX</div>
  <h2 style="margin-top:14px">Need help?</h2>
  <p><b>The code doesn't work.</b> Check the dashes and try again. If it still fails, send me a message on Etsy and I'll reply with a working code.</p>
  <p><b>I can't install it on iPhone.</b> Open the link in Safari (not in the Etsy app), then Share › Add to Home Screen.</p>
  <p><b>I changed phones.</b> Export your data on the old phone (Settings › Export my data), then import it on the new one. If your code no longer works, message me on Etsy.</p>
  <p><b>Something else?</b> Message me through Etsy, I usually answer within a day.</p>
  <div class="boite" style="margin-top:26px">
    <h3>Enjoying VMAX?</h3>
    <p>A short review on Etsy helps a small shop a lot. Thank you, and have a great workout!</p>
  </div>
  <div class="pied"><span>VMAX · Your guide</span><span>5</span></div>
</div>
</body></html>`;

mkdirSync(dossier, { recursive: true });
const sortie = new URL('vmax-guide.html', dossier);
writeFileSync(sortie, html);
console.assert(html.includes(code) && !html.includes('séance'), 'contenu inattendu');
console.log('Écrit : ' + decodeURIComponent(sortie.pathname).replace(/^\/(\w:)/, '$1'));
