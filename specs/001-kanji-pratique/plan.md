# Implementation Plan: Kanji — apprendre, pratiquer, tester

**Branch**: `001-kanji-pratique` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

La feature ajoute trois surfaces cohérentes au carnet existant :

1. **Inventaire curé** : une section « Inventaire des kanji » du parcours est ajoutée à `programme.md` (~350 kanji Genki I+II + complémentaires, avec lectures, sens, mot d'exemple, leçon Genki, semaine cible). `scripts/prepare.py` la parse et régénère `docs/kanji-data.js` (principe III : une seule source de vérité).
2. **Données de traits embarquées** : un nouveau script `scripts/strokes.py` extrait, pour uniquement les caractères de l'inventaire, les données de traits du paquet `hanzi-writer-data@2.0.1` (Make Me a Hanzi, licence Arphic publique — permissive, redistribuable avec attribution) via jsDelivr, avec cache local, et génère `docs/kanji-strokes.js`. Aucune ressource externe à l'exécution (principe II).
3. **Interface** : une nouvelle vue « Kanji » (registre + pratique du tracé guidé de l'ordre des traits) et un troisième paquet « Kanji » dans la vue Flashcards existante (deux sens, résultats persistés comme les kana). État localStorage additif, export JSON passerelle `version: 2` avec import rétrocompatible `version: 1`.

## Technical Context

**Language/Version**: HTML/CSS/JS ES modules vanilla, sans build ni bundler (principe I) ; Python 3 pour les scripts de génération (déjà utilisé par `prepare.py`).

**Primary Dependencies**: aucune à l'exécution. Génération (machine de build uniquement) : `hanzi-writer-data@2.0.1` récupéré via jsDelivr par `scripts/strokes.py` (urllib), avec cache local versionné par étagère. Pas de npm.

**Storage**: localStorage, clé existante `objectif-jap-v1`, champs additifs (voir contracts/storage.md) ; export JSON `{version: 2, ...state}`, import acceptant `version: 1`.

**Testing**: pas de framework (principe I). Assertions dans `prepare.py` (nombre de kanji, unicité, colonnes), scénarios de validation manuels dans [quickstart.md](./quickstart.md), vérification post-déploiement du site en ligne (AGENTS.md).

**Target Platform**: site statique GitHub Pages ; Chrome Android (PWA) et desktop ; hors connexion via `docs/sw.js` (cache incémenté v7 → v8).

**Project Type**: web application statique (carnet personnel à utilisateur unique).

**Performance Goals**: payload initial ajouté ≤ ~300 Ko compressé (données de traits compactées : contours seuls, coordonnées entières, un seul module) ; registre de 350 entrées filtrable sans saccade (liste simple + filtre, pas de virtualisation).

**Constraints**: hors connexion d'abord ; zéro CDN à l'exécution ; interface en français ; données de traits régénérables par script, jamais éditées à la main ; cibles kanji des semaines issues de `programme.md`.

**Scale/Scope**: ~350 kanji, 1 nouvelle vue, 1 paquet flashcards, 2 nouveaux modules générés, 1 nouveau script de génération, incréments dans app.js/model.js/style.css/sw.js.

## Constitution Check

*GATE: vérifié avant Phase 0 et re-vérifié après Phase 1 — aucune violation.*

| Principe | Verdict | Traitemement dans le plan |
|----------|---------|---------------------------|
| I. Statique sans compilation | ✅ PASS | Vanilla JS modules ; `strokes.py` est un script Python de génération (comme `prepare.py`), pas un outil de build JS ; aucune dépendance npm à l'exécution |
| II. Hors connexion d'abord | ✅ PASS | Données de traits générées dans `docs/kanji-strokes.js`, cache `sw.js` v7 → v8 dans le même commit ; licence Arphic incluse dans `docs/assets/` ; aucun CDN à l'exécution |
| III. Source unique de vérité | ✅ PASS | L'inventaire des ~350 kanji vit dans `programme.md` ; `docs/kanji-data.js` est entièrement régénéré ; les données de traits sont un artefact généré (script + source externe épinglée), jamais édité à la main |
| IV. Interface en français | ✅ PASS | Libellés, ARIA et documentation en français |
| V. Persistance locale et portabilité | ✅ PASS | Champs localStorage additifs sous la même clé ; export `{version: 2}` ; import acceptant v1 et v2 sans perte ; migration documentée dans contracts/storage.md |

Aucune dérogation nécessaire ; Complexity Tracking vide.

## Project Structure

### Documentation (this feature)

```text
specs/001-kanji-pratique/
├── plan.md              # ce fichier
├── research.md           # Phase 0 : décisions et alternatives
├── data-model.md         # Phase 1 : entités et règles de validation
├── quickstart.md         # Phase 1 : guide de validation bout-en-bout
├── contracts/            # Phase 1 : contrats d'interface
│   ├── programme-kanji.md    # format de la table source dans programme.md
│   ├── storage.md            # schéma localStorage v2 + export/import
│   └── generated-modules.md  # formes de kanji-data.js et kanji-strokes.js
└── tasks.md              # Phase 2 (/speckit.tasks — pas créé ici)
```

### Source Code (repository root)

```text
programme.md                  # + section « Inventaire des kanji » (table ~350 lignes)
scripts/
├── prepare.py                # + parsing de l'inventaire → docs/kanji-data.js (+ asserts)
└── strokes.py                # NOUVEAU : hanzi-writer-data épinglé → docs/kanji-strokes.js (cache local)
docs/
├── kanji.js                  # NOUVEAU : paquets flashcards kanji + aides registre (decks, shuffle, studyCards-like)
├── kanji-data.js             # GÉNÉRÉ : inventaire curé (caractère, lectures, sens, mot, leçon, semaine)
├── kanji-strokes.js          # GÉNÉRÉ : traits par caractère (contours SVG compacts)
├── data.js                   # régénéré (inchangé de forme)
├── app.js                    # + vue « Kanji » (registre/onglets), + paquet kanji dans « Flashcards », + état
├── model.js                  # + aides de progression (compteur appris vs cibles mensuelles)
├── style.css                 # + styles registre, damier de tracé, canvas
└── sw.js                     # cache v7 → v8, + les 3 nouveaux fichiers dans la liste
```

**Structure Decision**: application statique mono-dossier existante conservée ; aucun nouveau répertoire applicatif. Les deux modules générés vivent à côté de `data.js` ; le script de génération vit à côté de `prepare.py`.

## Complexity Tracking

Aucune violation de constitution ; section volontairement vide.