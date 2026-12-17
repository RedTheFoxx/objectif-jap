# Research: Kanji — apprendre, pratiquer, tester

Phase 0 de `/speckit.plan` — résout les inconnues techniques et de contenu.

## R1. Source des données de ordre des traits (~350 kanji, hors connexion)

**Decision**: `hanzi-writer-data@2.0.1` (dérivé de Make Me a Hanzi, lui-même extrait des polices Arphic PL KaitiM GB / UKai), licence **Arphic Public License** (permissive, redistribution/modified authorisée avec attribution). Récupération par `scripts/strokes.py` via jsDelivr (version épinglée), cache local dans `scripts/.cache/`, sortie compactée vers `docs/kanji-strokes.js`. Licence Arphic déposée dans `docs/assets/` à côté des licences de polices existantes.

**Rationale**: format par caractère très simple (contours SVG + médianes), volume maîtrisable une fois filtré à l'inventaire, licence permissive compatible d'un site statique public, données déjà utilisées par un projet de référence (Hanzi Writer) donc fiables et complètes pour les shinjitai courants.

**Alternatives considered**:
- **KanjiVG** (CC BY-SA 3.0) : ShareAlike sur les données dérivées — contamination licencieuse à éviter pour un site public ; XML plus lourd à compacter. Rejeté.
- **animCJK** (variantes japonais `Ja`) : ordre des traits spécifiquement japonais, mais licence du dépôt à clarifier et mélange de licences Complex. Conservé en fallback ponctuel (voir R1-bis).
- **Reconnaissance d'écriture manuscrite** (comparer le tracé de Red aux traits) : hors périmètre (hypothèse de la spec), complexité disproportionnée. Rejeté.

**R1-bis (ordre des traits japonais vs chinois)**: Make Me a Hanzi est d'origine chinoise (simplifié/traditionnel). Pour la majorité des kanji Genki (shinjitai), l'ordre des traits japonais coïncide ; quelques caractères divergent (ex. 直, 博, 曜…). Décision : vérifier visuellement les ~350 caractères pendant la constitution de l'inventaire (scénario de validation du quickstart) et, si des divergences japonaises sont relevées, les corriger manuellement dans un fichier de correctifs local `scripts/kanji-stroke-fixups.md` (documenté, régénéré par le script) plutôt que d'introduire une seconde source.

## R2. Inventaire curé des kanji candidats

**Decision**: section markdown « Inventaire des kanji » de `programme.md` : une table d'environ 350 lignes, colonnes `Kanji | Lectures | Sens | Mot fréquent | Leçon Genki | Semaine cible`. `prepare.py` la parse (mêmes garde-fous assert que les tables de semaines existantes : unicité des caractères, count attendu) et écrit `docs/kanji-data.js`.

**Rationale**: principe III (source unique de vérité pédagogique) ; les cibles hebdomadaires de kanji existent déjà dans les tables S1–S58, la colonne « Semaine cible » relie chaque caractère à sa semaine du programme sans dupliquer les cibles.

**Alternatives considered**: liste en dur dans `docs/kanji.js` (violerait III) ; fichier JSON séparé hors `programme.md` (deux sources). Rejetés.

## R3. Schéma de persistance

**Decision**: champs additifs sous la clé `objectif-jap-v1` existante : `kanjiLearned` (map caractère → `{w, date, written}`), `kanjiKnown` / `kanjiKnownReverse` (map caractère → booléen, même motif que `known`/`knownReverse` des kana). Export `{version: 2, ...state}` ; l'import accepte v1 (champs kanji initialisés vides) et v2. Détail dans contracts/storage.md.

**Rationale**: principe V (migration sans casse) ; réutilise exactement le motif de progression flashcard déjà éprouvé.

**Alternatives considered**: nouvelle clé de stockage séparée (fragmente la sauvegarde et l'export) ; incrémentation de clé `objectif-jap-v2` (orpheline l'ancien état). Rejetés.

## R4. Pratique du tracé (Q2=B : ordre des traits guidé)

**Decision**: canvas HTML + Pointer Events (tactif et souris). Deux modes dans la vue Kanji :
1. **Guide d'ordre des traits** : le caractère modèle est affiché trait par trait (contours SVG du module généré), animation séquentielle (chaque contour révélé dans l'ordre, puis stabilisé), avec numérotation optionnelle.
2. **Tracé libre** : canvas quadrillé (damier 田 + guidelines) où Red dessine à la main, gomme/réinitialisation.

Pas de score automatique (hypothèse spec). Si un caractère n'a pas de traits (inventaire modifié sans régénération), dégradation propre : affichage du caractère texte + damier vide (edge case de la spec).

**Rationale**: zéro dépendance JS, fonctionne hors connexion, tactile mobile natif ; les contours SVG des données Arphic suffisent au guidage sans médianes (contours seuls → volume réduit).

**Alternatives considered**: embarquer la bibliothèque Hanzi Writer (violerait I : dépendance externe) ; médianes animées seules (moins fidèle à la forme du trait). Rejetés / écartés.

## R5. Intégration des flashcards kanji

**Decision**: extension de la vue « Flashcards » existante avec un troisième paquet « Kanji (appris) », alimenté par `state.kanjiLearned` ; deux sens (caractère → lectures/sens ; lectures/sens → caractère) avec progression séparée par sens (`kanjiKnown`, `kanjiKnownReverse`), exactement comme les kana. Nouveau module `docs/kanji.js` (construction des paquets, filtre par leçon Genki / semaine, réutilisation de `shuffle`).

**Rationale**: ergonomie déjà validée par l'usage des flashcards kana ; séparation par sens conforme à la spec FR-005.

**Alternatives considered**: paquet kanji dans `kana.js` (mélange des domaines) ; vue dédiée séparée (double navigation). Rejetés.

## R6. Avancement vs cibles (US4)

**Decision**: le compteur « X kanji appris / cible » s'appuie sur les cibles mensuelles déjà régénérées depuis `programme.md` (`data.js` export `months`, colonne Kanji) ; aucune cible codée en dur. Affichage dans la vue Kanji (et rappel dans « Ma semaine » non requis).

**Rationale**: principe III ; réutilise des données existantes.

## R7. Volume et performance

**Decision**: `docs/kanji-strokes.js` ne conserve que les contours (pas les médianes), coordonnées en boîte 1024, nombres arrondis à l'entier, un seul objet map `{caractère: [chemins SVG]}` ; GitHub Pages compresse en transport (gzip/brotli). Estimation : ~1–2 Ko/caractère brut → ~0,4–0,7 Mo brut, largement < 300 Ko compressé. À mesurer à l'implémentation ; si le module dépasse 1 Mo brut, découper par leçon Genki (plusieurs fichiers dans la liste du cache sw.js).

**Rationale**: principe II (tout est pré-caché, usage hors connexion) ; le premier chargement en ligne paie une fois, puis tout est local.

## R8. Test et validation

**Decision**: asserts Python dans `prepare.py` (unicité, nombre, colonnes attendues) + guide de validation manuel [quickstart.md](./quickstart.md) (registre, doublons, persistance, tracé, flashcards deux sens, aller-retour export/import, hors connexion, Android, post-déploiement). Pas de framework de test JS (principe I, cohérent avec l'existant).