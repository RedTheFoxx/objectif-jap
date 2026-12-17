# Tasks: Kanji — apprendre, pratiquer, tester

**Input**: Design documents from `specs/001-kanji-pratique/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: la spec ne demande pas de TDD ; la validation est manuelle via [quickstart.md](./quickstart.md) (scénarios V1–V7), intégrée en tâches de validation par user story.

**Organization**: tâches groupées par user story (US1 registre P1, US2 pratique du tracé P2, US3 flashcards P2, US4 avancement P3) pour permettre une livraison incrémentale.

## Format: `[ID] [P?] [Story] Description`

- **[P]** : parallélisable — fichiers différents, pas de dépendance non résolue
- **[Story]**: user story propriétaire de la tâche (US1–US4) ; absente pour Setup/Foundational/Polish
- Chemins exacts inclus dans chaque tâche ; citations `data-model.md · Entité.campt` pour les champs contraints

## Phase 1: Setup

- [X] T001 [P] Créer le `.gitignore` racine (entrée `scripts/.cache/`) et déposer `docs/assets/arphic-pl-LICENSE.txt` (texte integral de la Arphic Public License, même traitement que `docs/assets/dm-sans-LICENSE.txt`)
- [X] T002 [P] Créer le squelette `scripts/kanji-stroke-fixups.md` (fichier de correctifs d'ordre des traits japonais, vide + en-tête expliquant le format, cf. research.md R1-bis)

**Checkpoint**: rien ne casse ; aucun fichier de cache ne sera versionné.

## Phase 2: Foundational (BLOQUANT — prerequisite à toutes les stories)

- [X] T003 Constituer la section `## Inventaire des kanji` de `programme.md` : table ~350 kanji (Genki I+II + complémentaires) aux colonnes exactes du contrat [contracts/programme-kanji.md](./contracts/programme-kanji.md) ; contrôler visuellement l'ordre des traits japonais des caractères divergents (research.md R1-bis) et consigner les écarts dans `scripts/kanji-stroke-fixups.md`
- [X] T004 Étendre `scripts/prepare.py` : parser la table « Inventaire des kanji » avec les asserts du contrat (unicité de `KanjiCandidat.char`, `KanjiCandidat.week` ∈ 1–58, motif strict de `KanjiCandidat.lesson`, nombre total ≥ 300) et écrire `docs/kanji-data.js` (forme de [contracts/generated-modules.md](./contracts/generated-modules.md)) ; exécuter et valider la régénération complète (data.js, reference.html inchangés de forme)
- [X] T005 Créer `scripts/strokes.py` : récupérer `hanzi-writer-data@2.0.1` (épinglé) via jsDelivr avec cache `scripts/.cache/`, filtrer aux caractères de l'inventaire, compacter (contours seuls, coordonnées entières boîte 1024), appliquer `scripts/kanji-stroke-fixups.md`, écrire `docs/kanji-strokes.js` ; mesurer la taille et, si > 1 Mo brut, découper par leçon Genki (research.md R7) ; script idempotent, réseau seulement au premier run
- [X] T006 Étendre l'état dans `docs/app.js` selon [contracts/storage.md](./contracts/storage.md) : `empty()` + `kanjiLearned`/`kanjiKnown`/`kanjiKnownReverse` (champs contraints : data-model.md · KanjiAppris.w/.date/.written et KanjiFlashcard), export `{version: 2}`, import acceptant v1 et v2 avec sanitisation (purga des clés flashcards non apprises, toast pour les `kanjiLearned` orphelins) ; vérifier qu'un état v1 existant est chargé sans perte

**Checkpoint**: `python3 scripts/prepare.py && python3 scripts/strokes.py` produit les deux modules générés ; l'app existante tourne toujours sans régression.

## Phase 3: User Story 1 — Enregistrer un kanji appris (P1)

**Goal**: marquer/démarquer des kanji de l'inventaire curé, avec persistance et compteur.
**Independent test**: quickstart V1 (marquage, doublon impossible par clé, persistance après rechargement).

- [X] T007 [US1] Créer `docs/kanji.js` : construit la liste de l'inventaire depuis `kanji-data.js` (groupement par `KanjiCandidat.lesson`, filtre texte), expose les aides de registre (ensemble des appris, marquage/démarquage normalisés `{w, date, written}` — data-model.md · KanjiAppris)
- [X] T008 [US1] Ajouter la vue « Kanji » dans `docs/app.js` : entrée `views`, navigation, panneau registre (liste filtrable, bascule appris/non-appris avec date+semaine auto, compteur « X appris », état vide explicite en français) ; actions `data-act` préfixées `kanji:`
- [X] T009 [US1] Styles du registre dans `docs/style.css` (liste, filtres, badge appris, responsive mobile)
- [ ] T010 [US1] Valider le scénario V1 de [quickstart.md](./quickstart.md) (marquage, absence de doublon, persistance hors connexion)

**Checkpoint**: US1 fonctionne seule — MVP candidate.

## Phase 4: User Story 2 — Pratiquer le dessin des kanjis (P2)

**Goal**: guide d'ordre des traits animé + tracé libre au damier, hors connexion, tactile et souris.
**Independent test**: quickstart V2 (animation, tracé Point Events, changement de kanji, dégradation propre).

- [X] T011 [US2] Tracé libre dans `docs/kanji.js` : canvas + Pointer Events (tactif/souris), damier 田 + guidelines, gomme/réinitialisation, réinit au changement de kanji (scénario US2-2 de la spec)
- [X] T012 [US2] Guide d'ordre des traits dans `docs/kanji.js` : affichage séquentiel des contours de `docs/kanji-strokes.js` (un contour par trait, ordre d'écriture), lecture/pause/rejeu ; dégradation propre (caractère texte + damier vide) si le caractère est absent des traits (edge case spec)
- [X] T013 [US2] Intégrer la pratique dans la vue « Kanji » de `docs/app.js` : sélecteur de kanji appris, bascule guide/tracé, zone de pratique
- [X] T014 [US2] Styles de la pratique dans `docs/style.css` (damier, canvas tactile `touch-action: none`, contrôles du guide)
- [ ] T015 [US2] Valider le scénario V2 de [quickstart.md](./quickstart.md) (animation hors connexion, tracé mobile, dégradation)

**Checkpoint**: US2 ajoute de la valeur sans casser US1.

## Phase 5: User Story 3 — Se tester en flashcards (P2)

**Goal**: paquet « Kanji (appris) » dans la vue Flashcards, deux sens, résultats persistés.
**Independent test**: quickstart V3 (cartes limitées aux appris, deux sens, registre vide).

- [X] T016 [US3] Paquets kanji dans `docs/kanji.js` : construit les deux decks (caractère → lectures/sens ; lectures/sens → caractère) depuis `kanji-data.js` ∩ appris, filtre par leçon/semaine, réutilise `shuffle` de `docs/kana.js` (cf. research.md R5)
- [X] T017 [US3] Étendre la vue « Flashcards » de `docs/app.js` : troisième paquet « Kanji (appris) », sélection du sens, progression par sens (`kanjiKnown`/`kanjiKnownReverse` — data-model.md · KanjiFlashcard), message d'invitation si registre vide, compteur connu/total comme les kana
- [ ] T018 [US3] Valider le scénario V3 de [quickstart.md](./quickstart.md) (deux sens, persistance des résultats, registre vide)

**Checkpoint**: US3 fonctionnelle ; révision kanji complète.

## Phase 6: User Story 4 — Suivre la progression (P3)

**Goal**: compteur appris vs cible cumulée du programme, sans cible codée en dur.
**Independent test**: quickstart V4 (compteur exact, grep anti-cible-en-dur).

- [X] T019 [US4] Aides de progression dans `docs/model.js` : compte des appris vs cibles mensuelles cumulées issues de `data.js` export `months` (research.md R6) ; affichage dans la vue « Kanji » de `docs/app.js`
- [ ] T020 [US4] Valider le scénario V4 de [quickstart.md](./quickstart.md) (compteur exact, aucune cible kanji codée en dur dans `docs/*.js`)

**Checkpoint**: feature complète fonctionnellement.

## Phase 7: Polish & Cross-Cutting

- [X] T021 [P] Mettre à jour `README.md` : section « Développement » (rôle de `scripts/strokes.py`, cache, correctifs de traits), mention de la licence Arphic dans `docs/assets`, description de la vue Kanji et du paquet flashcards
- [X] T022 Incrémenter `docs/sw.js` : `cacheName` → `objectif-jap-shell-v8` et compléter la liste `files` (`./kanji.js`, `./kanji-data.js`, `./kanji-strokes.js` + morceaux éventuels) — À FAIRE EN DERNIER, une fois tous les fichiers présents (sinon `addAll` échoue à l'install)
- [ ] T023 Valider les scénarios V5–V7 de [quickstart.md](./quickstart.md) (aller-retour export/import v1↔v2, hors connexion, Android PWA, régressions des vues existantes), puis commit/push et vérification post-déploiement du site en ligne (AGENTS.md)

**Checkpoint**: feature livrée, déployée et vérifiée en ligne.

## Dependencies

```
Setup (T001–T002)
   └─> Foundational (T003 → T004/T005/T006)
          ├─> US1 (T007 → T008 → T009 → T010)   [registre, MVP]
          │      └─> US2 (T011–T015)  [pratique : a besoin du registre pour choisir un kanji appris]
          │      └─> US3 (T016–T018)  [flashcards : a besoin du registre]
          │             └─> US4 (T019–T020)  [avancement : réutilise le registre]
          └─> Polish (T021–T023)  [T022 après tous les fichiers ; T023 en dernier]
```

- T003 bloque T004/T005 (contenu source) ; T006 est indépendant de T004/T005 mais nécessaire aux stories.
- US2 et US3 sont indépendantes l'une de l'autre une fois US1 terminé ; US4 dépend du registre (US1) et de la vue Kanji.
- T022 dépend de l'existence de tous les modules (fin des phases 3 à 6).

## Parallel execution examples

```
Phase 1 (Setup) : T001 ∥ T002 (fichiers différents)
Phase 2 : T004 ∥ T005 ∥ T006 après T003 (fichiers différents : prepare.py / strokes.py / app.js)
Phase 3+ : US1 → puis (US2 ∥ US3) si deux contributeurs ; US4 ensuite
Polish : T021 ∥ (T022 après les fichiers finaux) ; T023 toujours en dernier
```

## Implementation Strategy

### MVP First (User Story 1 seule)

1. Setup + Foundational (T001–T006)
2. US1 (T007–T010) → **STOP et valider** (quickstart V1) : registre persistant = déjà utile au quotidien
3. Déployable si voulu (T022–T023 avec sw v8)

### Incremental Delivery

1. Foundational → base prête
2. US1 → MVP (registre + compteur)
3. US2 → pratique du tracé guidé
4. US3 → flashcards kanji
5. US4 → avancement vs cibles
6. Polish → documentation, cache v8, validation complète, déploiement vérifié

Chaque story est un incrément testable indépendamment via son scénario quickstart.

## Notes

- [P] = fichiers différents, sans dépendance non résolue
- Citations `data-model.md · Entité.campt` = contrainte canonique ; ne pas les dupliquer en prose
- Commit après chaque tâche ou groupe logique (AGENTS.md) ; incrémentation du cache `sw.js` (T022) avant le commit de mise en ligne, vérification post-déploiement ensuite
- Pas de framework de test JS (principe I) ; validation manuelle guidée par quickstart.md