# Data Model: Kanji — apprendre, pratiquer, tester

Phase 1 de `/speckit.plan`. Les règles de validation viennent de la spec ([spec.md](./spec.md)) et des contrats dans [contracts/](./contracts/).

## Entités

### KanjiCandidat (inventaire curé — généré, lecture seule côté site)

Défini dans `programme.md` (table « Inventaire des kanji »), régénéré dans `docs/kanji-data.js`.

| Champ | Type | Règles |
|-------|------|--------|
| `char` | string (1 caractère) | Unique dans l'inventaire (assert `prepare.py`) ; CJK unifié |
| `reads` | string[] | 0+ lectures (on/kun/romaji simplifié) ; vide toléré (edge case spec) |
| `meaning` | string | Sens principal en français ; vide toléré |
| `word` | string | Mot fréquent d'exemple (kana/kanji inclus) ; vide toléré |
| `lesson` | string | Leçon Genki (« L1 »…« L12 », « Compl. ») — sert au regroupement/filtrage |
| `week` | int 1–58 | Semaine cible du programme ; cohérente avec les tables S1–S58 |

### KanjiAppris (état utilisateur — localStorage)

Map `state.kanjiLearned` : clé = caractère ; valeur :

| Champ | Type | Règles |
|-------|------|--------|
| `w` | int | Semaine du programme à laquelle Red l'a réellement appris (défaut : semaine courante au moment du marquage) |
| `date` | string ISO (YYYY-MM-DD) | Date d'ajout (principe V : traçabilité) |
| `written` | bool | Maîtrise à l'écrit confirmée par Red (auto-évaluation humaine, pas de reconnaissance automatique) |

Règles : un caractère appris doit exister dans l'inventaire curé (FR-002/FR-003 ; doublons impossibles par construction since la clé est le caractère) ; si l'inventaire change (caractère retiré), l'entrée orpheline est conservée mais signalée à l'import (migration documentée dans contracts/storage.md).

### KanjiFlashcard (résultats de révision — localStorage)

Maps `state.kanjiKnown` / `state.kanjiKnownReverse` : clé = caractère, valeur = booléen. Même sémantique que `known`/`knownReverse` des kana : progression **par sens de carte**, séparée. Nettoyage à l'import : seuls les caractères réellement appris sont conservés (motif existant de sanitisation de `known`).

### Tracé de pratique (éphémère)

Le canvas de tracé n'est **pas persisté** (spec : « trace locale éventuelle » — décision : non persisté en v1 ; le damier se réinitialise au changement de kanji, edge case déjà couvert par le scénario d'acceptance US2-2).

## Relations

```
KanjiCandidat (programme.md → kanji-data.js)
   │ 1                n
   │  (marquage)       (flashcards limitées aux appris)
   └── KanjiAppris (kanjiLearned) ──┬── KanjiFlashcard sens direct (kanjiKnown)
                                     └── KanjiFlashcard sens inversé (kanjiKnownReverse)
```

- Les flashcards kanji ne puisent que dans `kanjiLearned` ∩ inventaire (FR-005).
- Le compteur d'avancement (US4) compare `count(kanjiLearned)` aux cibles cumulées mensuelles déjà régénérées (`data.js` export `months`).

## Transitions d'état

- **Non appris → appris** : Red coche le caractère dans le registre (date + semaine enregistrées).
- **appris → appris (écrit confirmé)** : Red passe `written` à vrai depuis la vue Kanji (auto-évaluation).
- **appris → non appris** : décochage autorisé (annulation d'erreur) ; les résultats flashcards du caractère sont alors orphelins et purgés au prochain chargement/import (règle de sanitisation existante).
- Aucune transition vers un état « validé par le système » : la validation reste humaine (hypothèse spec).

## Migration et rétrocompatibilité

- Clé localStorage inchangée (`objectif-jap-v1`) ; nouveaux champs additifs, état existant intact (principe V).
- Export passe à `{version: 2, ...state}` ; l'import accepte v1 (champs kanji initialisés vides) et v2 (voir contracts/storage.md).