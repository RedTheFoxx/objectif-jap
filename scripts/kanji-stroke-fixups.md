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

## Lacunes connues (absence de données de traits)

Les 33 caractères suivants sont des formes japonais (shinjitai/kunei) absentes de
`hanzi-writer-data@2.0.1` (source sino-chinoise). L'app dégrade proprement
côté tracé (caractère texte + damier vide, edge case prévu par la spec) ; le
registre et les flashcards restent pleinement fonctionnels pour eux.

気 帰 毎 読 売 働 悪 乗 広 楽 転 歳 発 歩 図 験 姉 様 両 対 絶 続 経 遅 説 駅 黒 顔 変 査 営 済 軽

(Si une source japonaise permissive est identifiée plus tard, ces caractères
pourraient y être ajoutés sans changer le format de `docs/kanji-strokes.js`.)