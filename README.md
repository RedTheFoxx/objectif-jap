# Objectif Jap

[Carnet de japonais en ligne](https://redthefoxx.github.io/objectif-jap/) pour le programme personnel de novembre 2026 à décembre 2027.

« Ma semaine » ouvre la semaine en cours (heure de Paris). Le titre indique le but de la semaine. Les onglets donnent accès aux objectifs, au planning et à la note hebdomadaire. Chaque objectif peut être coché et reporté par semaine, seul ou avec les objectifs encore ouverts à partir de la semaine affichée. L’examen des kana du 13 décembre 2026 conserve son rendez-vous fixe. La validation annuelle compte les semaines du programme dont tous les objectifs d’origine ont été validés, même après un report.

Dans « Ma semaine » et « Notes », la frise suit la pré-rentrée, le premier semestre, la transition et le second semestre. Sélectionner une période pour choisir une semaine par mois. La transition ouvre directement la semaine 32. Sur ordinateur, chaque point de la frise ouvre la semaine correspondante. Les flèches gauche et droite du clavier permettent de parcourir la frise. Une prolongation apparaît en cas de report après la semaine 58.

« Programme » regroupe les 58 semaines par mois de début. Les semaines de novembre et décembre 2026 forment la pré-rentrée. Chaque mois présente un objectif pratique et des cibles cumulées. Déplier une semaine pour consulter les consignes, puis « Travaux dirigés » pour les exercices récurrents. La vue annuelle permet de comparer les cibles et d’ouvrir directement la période choisie. Le référentiel complet reste consultable avec un sommaire.

La navigation est en haut sur ordinateur et en bas sur mobile. Le thème sombre est activé par défaut. Le bouton soleil ou lune mémorise le thème choisi.

Les flashcards proposent les 46 kana de base de chaque syllabaire, leurs variantes et les combinaisons usuelles. Le sens « Rōmaji → kana » permet de retrouver les caractères de tête avant de révéler la réponse. Chaque sens a sa propre progression.

Les notes, cases cochées, reports et résultats des flashcards sont sauvegardés automatiquement dans le navigateur, même hors connexion. Le carnet permet d’exporter ou d’importer son suivi en JSON pour le sauvegarder ou le transférer sur un autre appareil.

## Sur Android

Ouvrir le site dans Chrome, puis utiliser « Installer l’application » ou « Ajouter à l’écran d’accueil » dans le menu. Après le premier chargement en ligne et la mise en cache, l’application fonctionne hors connexion.

## Développement

Application statique en HTML, CSS et modules JavaScript, sans dépendance de compilation. Pour la lancer localement, exécuter `python3 -m http.server 8000 --directory docs` et ouvrir `http://localhost:8000`. GitHub Pages sert le répertoire `docs` de la branche `main`.

La source pédagogique fournie est dans `programme.md`. Après modification, exécuter `python3 scripts/prepare.py` pour reconstruire les données et le référentiel HTML. Incrémenter la version du cache dans `docs/sw.js` lors des mises à jour du site.

Les polices DM Sans et Source Serif 4 sont hébergées localement pour le fonctionnement hors connexion. Les licences SIL Open Font License sont incluses dans `docs/assets`.
