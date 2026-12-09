# Objectif Jap

[Carnet de japonais en ligne](https://redthefoxx.github.io/objectif-jap/) pour le programme personnel de novembre 2026 à décembre 2027.

Le tableau de bord ouvre la semaine en cours (heure de Paris). Chaque objectif peut être coché et reporté par semaine, seul ou avec les objectifs encore ouverts à partir de la semaine affichée. L’examen des kana du 13 décembre 2026 conserve son rendez-vous fixe. La validation annuelle compte les semaines du programme dont tous les objectifs d’origine ont été validés, même après un report.

Le programme inclut les 58 semaines, les cibles mensuelles, les TD récurrents et le référentiel intégral. Les flashcards proposent les 46 kana de base de chaque syllabaire, leurs variantes et les combinaisons usuelles. Le carnet permet de prendre des notes par semaine et d’exporter ou importer son suivi en JSON. Les données personnelles restent dans le stockage local du navigateur.

## Sur Android

Ouvrir le site dans Chrome, puis utiliser « Installer l’application » ou « Ajouter à l’écran d’accueil » dans le menu. Après le premier chargement en ligne et la mise en cache, l’application fonctionne hors connexion.

## Développement

Application statique en HTML, CSS et modules JavaScript, sans dépendance de compilation. Pour la lancer localement, exécuter `python3 -m http.server 8000 --directory docs` et ouvrir `http://localhost:8000`. GitHub Pages sert le répertoire `docs` de la branche `main`.

La source pédagogique fournie est dans `programme.md`. Après modification, exécuter `python3 scripts/prepare.py` pour reconstruire les données et le référentiel HTML. Incrémenter la version du cache dans `docs/sw.js` lors des mises à jour du site.
