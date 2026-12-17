# Contract: stockage local et export/import

Contrat de persistance (principe V). Clé localStorage existante : `objectif-jap-v1`.

## Schéma d'état v2

```js
{
  done: {},            // existant — inchangé
  moves: {},           // existant — inchangé
  notes: {},           // existant — inchangé
  known: {},           // existant — kana, sens direct — inchangé
  knownReverse: {},    // existant — kana, sens inversé — inchangé
  kanjiLearned: {},    // NOUVEAU — {caractère: {w: int, date: 'YYYY-MM-DD', written: bool}}
  kanjiKnown: {},      // NOUVEAU — flashcards kanji, sens direct {caractère: bool}
  kanjiKnownReverse: {}// NOUVEAU — flashcards kanji, sens inversé {caractère: bool}
}
```

Règles :

- `kanjiLearned` : valeur normalisée à l'écriture (`{w, date, written}`) ; un caractère absent = non appris.
- `kanjiKnown` / `kanjiKnownReverse` : même sémantique que `known`/`knownReverse` ; la sanitisation à l'import ne conserve que les clés présentes dans `kanjiLearned` (motif existant pour `known`).
- Aucun champ existant n'est renommé ni supprimé ; un état v1 chargé est complété par défaut (champs kanji vides).

## Export

```json
{ "version": 2, "done": {}, "moves": {}, "notes": {}, "known": {}, "knownReverse": {}, "kanjiLearned": {}, "kanjiKnown": {}, "kanjiKnownReverse": {} }
```

- Le numéro de version passe de 1 à 2 dans le même commit que l'implémentation.
- L'export reste un fichier JSON lisible (`JSON.stringify(..., null, 2)`), nom `objectif-jap-suivi.json` inchangé.

## Import

- Accepte `version: 1` (champs kanji initialisés vides) et `version: 2`.
- Refuse proprement un JSON malformé ou d'une version inconnue (>= 3) sans écraser l'état courant — comportement existant conservé, toast d'erreur en français.
- Sanitisation : `kanjiKnown`/`kanjiKnownReverse` purgés des caractères non appris ; `kanjiLearned` conservé même si le caractère a disparu de l'inventaire régénéré (signalé par un toast, jamais supprimé silencieusement — principe V « ne jamais casser les données sans plan de reprise »).

## hors connexion

- Le stockage passe par la fonction `save()` existante ; si localStorage est indisponible, le toast existant couvre déjà le risque ; l'écran Kanji n'introduit aucun nouveau chemin de sauvegarde.