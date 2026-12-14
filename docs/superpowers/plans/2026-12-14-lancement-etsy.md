# Lancement de VMAX sur Etsy : plan

> **Pour l'agent qui exécute :** utiliser superpowers:executing-plans, tâche par tâche. Cocher `- [ ]` au fur et à mesure.
> Chaque tâche dit **qui** la fait : **Toi** (Neil) ou **Claude**.

**But :** environ 500 €/mois avec VMAX vendue sur Etsy (en anglais), en ne demandant à Neil qu'environ 5 minutes par mois une fois lancée.

**Approche :** l'app existe déjà (v1.6.0, code d'accès). On ouvre la boutique Etsy et l'annonce. Ensuite, des vidéos qui montrent l'écran de l'app, publiées par lots mensuels. La pub ne vient qu'une fois que les vidéos ont prouvé qu'elles font vendre.

**Outils :** GitHub Pages (l'app), Etsy (vente), Playwright + Remotion (vidéos), ElevenLabs (voix, en option), vidIQ (idées et programmation des posts), tâches planifiées (relance mensuelle).

**Décisions prises en conversation :**
- vidéos montrant seulement l'écran de l'app, sans visage ;
- publication sans Neil, mais avec un seul « oui » par lot mensuel ;
- fabrication des vidéos : approche A, c'est-à-dire enregistrement de la vraie app + montage Remotion. Choix de Claude, Neil ne l'a pas tranché.

## Les chiffres

Frais pour un vendeur en France (vérifiés le 14/12/2026 sur etsy.com/legal/fees et dans l'aide Etsy) :
- 0,20 $ par annonce, à repayer tous les 4 mois et après chaque vente ;
- 6,5 % de commission ;
- 4 % + 0,30 € de frais de paiement ;
- 1,14 % de « Regulatory Operating Fee » ;
- 20 % de TVA appliquée sur tous ces frais ;
- des frais d'ouverture de boutique sont possibles, affichés à l'inscription.

| Prix | Reste par vente (env.) | Ventes / mois pour 500 € |
|---|---|---|
| 5,99 $ | 4,30 € | ~115 |
| 7,99 $ | 5,90 € | ~85 |

Si une vente vient d'une Offsite Ad (pub d'Etsy hors du site), Etsy prend en plus 15 % de cette vente.

## Règles valables pour tout le plan

- L'annonce, les vidéos et les légendes sont en anglais. Les messages échangés avec Neil sont en français.
- Prix : 5,99 $ au lancement, 7,99 $ à partir d'environ 10 avis.
- Claude ne publie rien, ne dépense rien et ne valide aucun formulaire sans un « oui » de Neil donné dans le chat.
- Claude ne saisit jamais de mot de passe, de pièce d'identité, d'IBAN ni de carte bancaire : c'est Neil qui le fait.
- Les vidéos montrent le mode exemple : c'est une démo. Ne jamais dire « mes résultats » ni inventer des avis.
- Le PDF de l'acheteur contient le code du mois. On le remplace sur Etsy à chaque fois qu'on change de code.

## Ce qui risque le plus de coincer (à surveiller)

1. **Acheteur sur iPhone qui ouvre le lien dans une autre app que Safari :** il ne peut pas installer l'app. Le PDF doit dire « Open in Safari ». C'est vérifié à la tâche 2.
2. **Etsy refuse l'annonce parce qu'elle se résume à un lien et un code :** le PDF doit contenir du vrai contenu (les programmes). C'est fait à la tâche 5.
3. **Acheteur qui change de téléphone avec un code expiré :** préparer une réponse type qui lui donne le code du mois (tâche 9).
4. **Pub qui coûte plus cher que ce qu'une vente rapporte :** règle d'arrêt à la tâche 15.
5. **Mois où le code change mais pas le PDF sur Etsy :** les nouveaux acheteurs auraient un code qui meurt trop tôt. Le rappel mensuel de la tâche 14 couvre les deux.

---

## Étape 0 : finir côté app

### Tâche 1 : fusionner la rotation du code (Toi, 2 min)
- [ ] Ouvrir https://github.com/neil0o0/vmax/pull/new/claude/changes, cliquer sur « Create pull request », puis sur « Merge ».
- [ ] **Claude** vérifie que https://neil0o0.github.io/vmax répond et que `outils/nouveau-code.mjs` est bien sur `main`.

### Tâche 2 : test sur un vrai téléphone (Toi, 10 min ; Claude corrige)
- [ ] Ouvrir le lien du PDF sur ton téléphone, dans Safari (iPhone) ou Chrome (Android).
- [ ] Entrer le code de décembre en minuscules : il doit être accepté.
- [ ] Installer l'app sur l'écran d'accueil, la fermer, la rouvrir : le code est toujours retenu et l'app marche sans réseau.
- [ ] Faire une vraie séance de bout en bout. Noter tout ce qui gêne.
- [ ] **Claude** corrige chaque problème (skill superpowers:systematic-debugging), une PR par correction.

## Étape 1 : la boutique et l'annonce

### Tâche 3 : rassembler ce qui existe déjà (Toi, 2 min)
- [ ] Mettre dans le dossier de cette session : le PDF de l'acheteur, la fiche en anglais et les captures. Ils ne sont pas dans le dépôt.

### Tâche 4 : étudier la concurrence et les mots-clés (Claude)
- **Outil :** Firecrawl / Alexandria `etsy-search listings/search` (classement Etsy vu des États-Unis, prix, avis, badges).
- [ ] Chercher au moins : `workout tracker app`, `gym log`, `workout planner digital`, `fitness tracker printable`, `strength training program`.
- [ ] Livrer un tableau : les 10 premières annonces de chaque recherche (prix, avis, mots du titre) + 13 tags proposés (20 caractères max chacun).
- **Résultat attendu :** une fourchette de prix des concurrents et la liste des tags.

### Tâche 5 : améliorer le PDF de l'acheteur (Claude)
- **Skill :** anthropic-skills:pdf.
- [ ] Ajouter 1 à 2 pages utiles : le résumé des 4 programmes et comment progresser.
- [ ] Ajouter « iPhone : open this link in Safari ».
- [ ] Garder le lien, le code du mois et les étapes d'installation.
- **Résultat attendu :** un PDF de 3 à 4 pages, lisible sur téléphone, envoyé à Neil.

### Tâche 6 : les images de l'annonce (Claude)
- **Outils :** Playwright (captures de l'app en mode exemple, format téléphone), Canva MCP ou le skill ui-ux-pro-max:banner-design pour les mettre en page.
- [ ] Faire 7 à 10 images en 4:3, d'au moins 2000 px de large :
  - une couverture ;
  - Séance, Progrès, Rangs, Minuteur, Programmes ;
  - « What you get » ;
  - « How it works » en 3 étapes.
- **Résultat attendu :** un dossier d'images envoyé à Neil, qui valide ou corrige.

### Tâche 7 : le texte de l'annonce (Claude)
- **Skill :** humanizer, pour que le texte ne sonne pas comme écrit par une IA.
- [ ] Un titre de 140 caractères max, qui commence par les mots-clés de la tâche 4.
- [ ] Les 13 tags.
- [ ] Une description qui dit en 3 lignes ce qu'on reçoit, puis les fonctions, puis les questions fréquentes (iPhone/Android, hors ligne, pas d'abonnement, données gardées dans le téléphone).
- **Résultat attendu :** le texte prêt à coller, validé par Neil.

### Tâche 8 : ouvrir la boutique Etsy (Toi)
- [ ] Créer le compte vendeur. Tu fais toi-même : pièce d'identité, IBAN, carte pour d'éventuels frais d'ouverture, acceptation des conditions.
- [ ] Choisir le nom de la boutique, le logo (icône de l'app) et les règles (« digital item, no returns, message me if the code doesn't work »).
- [ ] Offsite Ads : **les laisser activées** (choix de Claude). On ne paie que sur les ventes qu'elles amènent.

### Tâche 9 : publier l'annonce (Toi, ou Claude dans le navigateur avec ton « oui »)
- [ ] Type « Digital » ; fichier = le PDF de la tâche 5 ; prix 5,99 $ ; quantité 999 ; renouvellement automatique activé.
- [ ] Coller le texte de la tâche 7 et ajouter les images de la tâche 6.
- [ ] **Claude** écrit 3 réponses types en anglais : code qui ne marche pas, changement de téléphone (avec le code du mois), installation sur iPhone.
- **Résultat attendu :** l'annonce est en ligne ; Neil envoie le lien à Claude, qui vérifie la page publique.

## Étape 2 : les vidéos (approche A)

### Tâche 10 : la chaîne de fabrication des vidéos (Claude)
- **Skills :** remotion:remotion-create, remotion:remotion-best-practices, remotion:remotion-render.
- **Outils :**
  - Playwright pour enregistrer l'app en 1080×1920 en mode exemple ;
  - ElevenLabs `creative_generate_speech` pour la voix, seulement si Neil la veut (coûte des crédits) ;
  - vidIQ `vidiq_generate_music` ou de la musique libre de droits.
- **Fichiers :** dossier `videos/` séparé de l'app, dans un dépôt à part ou ignoré par GitHub Pages. L'app ne doit jamais charger ces fichiers.
- [ ] Une commande produit une vidéo MP4 de 15 à 30 s à partir d'un petit fichier texte (le script de la vidéo : texte par plan + écran à enregistrer).
- [ ] Produire 3 vidéos test (Rangs, saisie d'une série, Programmes) et les envoyer à Neil.
- **Résultat attendu :** Neil valide le style. Ensuite, on ne change plus que les scripts.

### Tâche 11 : les comptes de réseaux sociaux (Toi, une seule fois)
- [ ] Créer les comptes TikTok, Instagram (compte professionnel) et YouTube.
- [ ] Mettre le lien de l'annonce Etsy dans la bio de chacun.
- [ ] Relier les comptes à vidIQ (`vidiq_social_account_connect`). C'est toi qui te connectes.

### Tâche 12 : premier lot de vidéos (Claude, puis un « oui » de toi)
- **Outils :** vidIQ `vidiq_instagram_tiktok_outlier_search` (voir ce qui marche dans la niche gym/app), `vidiq_generate_titles`, `vidiq_social_post_draft_create`.
- [ ] 12 vidéos (3 par semaine), chacune avec sa légende, ses hashtags et sa date de publication.
- [ ] Envoyer le lot à Neil ; après son « oui », programmer toutes les publications.
- **Résultat attendu :** 12 posts programmés, visibles dans vidIQ.

### Tâche 13 : bilan de la semaine (Claude, chaque lundi)
- **Outils :** vidIQ `vidiq_tiktok_my_account_analytics`, `vidiq_instagram_my_account_analytics`, `vidiq_channel_analytics`. Pour Etsy, Neil envoie une capture des stats, car il n'y a pas d'outil Etsy connecté.
- [ ] 5 lignes : vues, clics vers Etsy, ventes, la meilleure vidéo, ce qu'on change dans le prochain lot.

### Tâche 14 : la relance mensuelle (Claude)
- **Outil :** tâches planifiées (`create_scheduled_task`), le 1er de chaque mois.
- [ ] La tâche lance `node outils/nouveau-code.mjs`, met le nouveau code dans le PDF, prépare le lot de vidéos du mois, puis envoie à Neil : le PDF à remplacer sur Etsy + les vidéos à valider.
- [ ] Elle ne publie rien et ne pousse rien sur GitHub sans le « oui » de Neil.
- **Résultat attendu :** chaque mois, un seul message à valider.

## Étape 3 : la pub (seulement après des preuves)

### Tâche 15 : tester la pub (Claude prépare, Toi tu dis oui au budget)
- **Pour commencer :** au moins 4 semaines de vidéos ET au moins 10 ventes ET une vidéo nettement au-dessus des autres.
- **Skill :** small-business:ad-manager. **Outils :** Etsy Ads (dans Etsy, c'est toi qui règles), ou TikTok for Business (`smart_plus_campaign_create`, connecté) pour mettre en avant la meilleure vidéo.
- [ ] Budget de départ : 3 €/jour pendant 7 jours, après ton « oui » sur le montant.
- [ ] **Règle d'arrêt :** si le coût par vente dépasse ce qu'il reste par vente (4,30 € à 5,99 $), on coupe.
- [ ] **Règle de hausse :** si une vente coûte moins de la moitié de ce qu'il reste par vente, on double le budget, toujours avec ton « oui ».

### Tâche 16 : passer à 7,99 $ (Toi, 1 min)
- [ ] Dès qu'on a environ 10 avis, changer le prix dans l'annonce.

## Idées gardées pour plus tard (hors de ce plan)
Export CSV, revue hebdomadaire dans l'app, une annonce par programme. On n'y touche que si les ventes montrent que ça manque.
