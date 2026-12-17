# Correctifs d'ordre des traits (japonais)

Fichier de correctifs appliqués par `scripts/strokes.py` (cf. research.md R1-bis).

## Contexte

La source `hanzi-writer-data@2.0.1` (Make Me a Hanzi, extrait des polices Arphic) suit
l'ordre des traits **chinois** (simplifié/traditionnel). Pour la majorité des shinjitai
du programme Genki, l'ordre japonais coïncide, mais quelques caractères divergent.
Chaque écart relevé visuellement doit être consigné ici puis appliqué par le script
(plutôt que d'introduire une seconde source de données).

## Format

Une ligne par correctif, dans une liste markdown :

```markdown
- 直 : ordre chinois [1,2,...] → ordre japonais [1,3,2,...] — commentaire bref
```

- `caractère` : le caractère concerné de l'inventaire.
- La description indique l'ordre des traits chinois (source) et l'ordre japonais attendu,
  sous forme de permutations d'indices de traits (1 = premier trait de la source).
- Le script parse ces lignes et réordonne les contours correspondants dans
  `docs/kanji-strokes.js`. Les lignes non vides qui ne se parsent pas doivent faire
  échouer `strokes.py` bruyamment.

## Correctifs

_Aucun correctif pour l'instant. La vérification visuelle des ~350 caractères
(quickstart, scénario V2) alimentera cette liste au fil de l'apprentissage._