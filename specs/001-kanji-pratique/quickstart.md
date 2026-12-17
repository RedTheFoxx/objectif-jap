# Quickstart: validation de la feature Kanji

Guide de validation bout-en-bout (Phase 1 de `/speckit.plan`). À rejouer à la fin de l'implémentation ; chaque scénario référence les contrats et le modèle de données plutôt que de les dupliquer.

## Prérequis

- Python 3 (scripts de génération), aucun npm ni bundler (principe I).
- Navigateur desktop + un appareil Android avec Chrome (PWA).
- Repo propre sur la branche de feature ; `programme.md` contient la section « Inventaire des kanji » (format : [contracts/programme-kanji.md](./contracts/programme-kanji.md)).

## Setup et génération

```sh
python3 scripts/prepare.py     # régénère docs/data.js, docs/reference.html ET docs/kanji-data.js
python3 scripts/strokes.py     # génère docs/kanji-strokes.js (cache local scripts/.cache/)
python3 -m http.server 8000 --directory docs
# ouvrir http://localhost:8000
```

Attentes : `prepare.py` échoue bruyamment (assert) si l'inventaire viole le contrat ; `strokes.py` est idempotent et n'utilise le réseau qu'au premier lancement (puis cache).

## Scénarios de validation

### V1 — Registre (US1, FR-001/002/003)

1. Ouvrir la vue « Kanji ». L'inventaire curé (~350 entrées) est listé, groupé/filtrable par leçon Genki.
2. Marquer 日 comme appris → il apparaît dans « Appris » avec sa date et sa semaine ; le compteur d'avancement s'incrémente.
3. Tenter de marquer 日 deux fois → aucune entrée dupliquée (clé = caractère).
4. Recharger la page → le marquage persiste.

### V2 — Pratique du tracé (US2, FR-004/010)

1. Choisir un kanji disposant de traits → le guide d'ordre des traits s'anime trait par trait, hors connexion (activer le mode avion après premier chargement).
2. Tracer à la main (souris puis tactile Android) dans le damier → le tracé suit le pointeur ; gomme/réinit efface sans toucher au registre.
3. Changer de kanji → le tracé précédent disparaît.
4. Cas de dégradation : retirer temporairement un caractère du cache de traits → le damier simple s'affiche, pas d'erreur console.

### V3 — Flashcards (US3, FR-005)

1. Lancer une session « Kanji (appris) » → seules des cartes d'kanjis marqués appris apparaissent.
2. Sens direct (caractère → lectures/sens) puis sens inversé (lectures/sens → caractère) : progression séparée, compteur affiché comme pour les kana.
3. Registre vide → message d'invitation en français, pas d'erreur (edge case spec).
4. Recharger → les résultats persistent (schéma : [contracts/storage.md](./contracts/storage.md)).

### V4 — Avancement (US4, FR-009)

1. Marquer N kanji → le compteur « N / cible » correspond aux cibles mensuelles régénérées depuis `programme.md` (aucune cible en dur dans le code : `grep -rn "350\|150 kanji" docs/*.js` ne doit rien révéler de codé en dur).

### V5 — Persistance et portabilité (FR-006/007, principe V)

1. Exporter le suivi → fichier `{version: 2, …}` contenant `kanjiLearned`, `kanjiKnown`, `kanjiKnownReverse`.
2. Importer ce fichier sur un navigateur vierge → registre et résultats restaurés à l'identique.
3. Importer un export `version: 1` (ancien format) → champs kanji initialisés vides, reste du carnet intact.
4. Importer un JSON malformé → refus propre avec toast en français, état courant non écrasé.

### V6 — Hors connexion et Android (FR-010, SC-006)

1. Charger le site en ligne une fois, puis couper le réseau : registre, tracé, flashcards fonctionnent.
2. Installer la PWA sur Android, rejouer V1–V3 hors connexion.
3. Vérifier la console : aucune requête externe (zéro CDN).

### V7 — Régression et déploiement (SC-006, principe II, AGENTS.md)

1. Parcourir « Ma semaine », « Programme », « Échéances », « Flashcards » kana, « Notes » : aucune régression.
2. Commit avec `docs/sw.js` en `objectif-jap-shell-v8` ; pousser ; après déploiement, vérifier que [le site en ligne](https://redthefoxx.github.io/objectif-jap/) sert bien les nouveaux fichiers (onglet réseau : `kanji-data.js`, `kanji-strokes.js` en 200 depuis le cache v8).

## Critères de succès mesurables (spec)

SC-001 à SC-006 de [spec.md](./spec.md) sont couverts par V1–V7 ci-dessus.