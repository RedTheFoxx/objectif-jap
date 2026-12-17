# Contract: table « Inventaire des kanji » dans programme.md

Contrat d'entrée (source unique de vérité pédagogique, principe III). Ce format est parsé par `scripts/prepare.py` ; toute violation d'assertion casse la régénération (échec bruyant, pas de données partielles).

## Format

Une section de niveau 2 intitulée exactement `## 8. Inventaire des kanji` (numérotation following les sections existantes ; le parseur se base sur le titre, pas sur le numéro) contenant **une seule table markdown** dont l'en-tête est exactement :

```markdown
| Kanji | Lectures | Sens | Mot | Leçon Genki | Semaine |
|-------|------------|-------|-------|-------------|---------|
| 日 | ジツ、ニチ | soleil, jour | 日本 (にほん) | L1 | 4 |
```

## Règles de colonnes

| Colonne | Type | Règle de validation (assert `prepare.py`) |
|---------|------|------------------------------------------|
| Kanji | 1 caractère CJK unifié | Non vide, unique dans toute la table |
| Lectures | Chaîne libre, séparateurs `、` ou `/` | Peut être vide ; si non vide, sans espace en tête |
| Sens | Chaîne libre en français | Peut être vide |
| Mot | Chaîne libre (mot d'exemple) | Peut être vide |
| Leçon Genki | `L1`…`L12` ou `Compl.` | non vide, motif strict |
| Semaine | Entier 1–58 | Existe dans les tables de semaines S1–S58 |

## Output généré

`docs/kanji-data.js` :

```js
export const kanji = [
  {char: '日', reads: ['ジツ', 'ニチ'], meaning: 'soleil, jour', word: '日本 (にほん)', lesson: 'L1', week: 4},
  // … ~350 entrées, triées par semaine puis par caractère
];
```

## Évolution

- Ajouter un kanji = ajouter une ligne dans `programme.md`, puis `python3 scripts/prepare.py` (documenté README).
- Retirer un kanji : l'entrée `kanjiLearned` orpheline côté navigateur est conservée mais n'apparaît plus dans les flashcards ni le registre curé ; signalée dans le toast d'import (voir storage.md).