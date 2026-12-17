# Contract: modules générés et service worker

Contrats des artefacts générés (principe III : jamais édités à la main) et de leur cache hors connexion (principe II).

## `docs/kanji-data.js` (généré par `scripts/prepare.py`)

```js
export const kanji = [ /* KanjiCandidat — voir data-model.md, trié par semaine puis caractère */ ];
```

- Contenu entièrement dérivé de la table « Inventaire des kanji » de `programme.md`.
- Asserts `prepare.py` : unicité des caractères, semaine 1–58, motif de leçon, nombre total attendu (seuil documenté dans le script, ex. ≥ 300).

## `docs/kanji-strokes.js` (généré par `scripts/strokes.py`)

```js
export const strokes = {
  "日": ["M...", "...Z"],  // un tableau de contours SVG (chemin `d`) par trait, dans l'ordre d'écriture
  // … uniquement les caractères de l'inventaire
};
```

- Source : `hanzi-writer-data@2.0.1` (Make Me a Hanzi / Arphic Public License), récupéré via jsDelivr, épinglé dans le script ; cache local `scripts/.cache/hanzi-writer-data@2.0.1/`.
- Transformation : contour seul (médianes écartées), coordonnées en boîte 1024, arrondies à l'entier ; clés = caractères de l'inventaire ; ordre des traits = ordre d'écriture.
- Correctifs japonais ponctuels éventuels documentés dans `scripts/kanji-stroke-fixups.md` et appliqués par le script (R1-bis de research.md).
- Licence Arphic : fichier `docs/assets/arphic-pl-LICENSE.txt` + mention dans le README (même traitement que les licences de polices).
- Si le module dépasse ~1 Mo brut, découper en `docs/kanji-strokes-<leçon>.js` (R7 de research.md) — la liste du cache sw.js suit.

## `docs/sw.js`

- `cacheName` : `objectif-jap-shell-v7` → **`objectif-jap-shell-v8`** dans le même commit que l'implémentation (principe II).
- Liste `files` : ajouter `./kanji.js`, `./kanji-data.js`, `./kanji-strokes.js` (+ les éventuels morceaux découpés).
- Le mécanisme cache-first existant suffit ; pas de stratégie de fetch nouvelle.

## `docs/app.js` / `docs/model.js` (interfaces internes)

- `app.js` : nouvelle entrée de vue `kanji: ['Kanji', …]` dans `views` (navigation existante) ; état `empty()` étendu selon contracts/storage.md ; actions `data-act` préfixées `kanji:` pour le registre et `kcard:` pour les flashcards, dans le style existant.
- `model.js` : exporteurs purs dérivés (pas de nouvel état global) : compteur d'kanji appris et cible cumulée mensuelle depuis `data.js` export `months`.
- `docs/kanji.js` : construit les paquets flashcards kanji depuis `kanji-data.js` ∩ `kanjiLearned`, réutilise `shuffle` de `kana.js`.

## README

- Section « Développement » : mention de `scripts/strokes.py` (à relancer quand l'inventaire change) et de la licence Arphic dans `docs/assets`.