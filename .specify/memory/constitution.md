<!--
Sync Impact Report
==================
- Version change : (template) → 1.0.0
- Principes ajoutés : I. Statique sans compilation ; II. Hors connexion d'abord (cache
  incémenté) ; III. Source unique de vérité pédagogique ; IV. Interface en français ;
  V. Persistance locale et portabilité des données
- Sections ajoutées : Contraintes techniques ; Workflow de développement
- Sections supprimées : aucune
- TODOs différés : aucun
-->

# Objectif Jap Constitution

## Core Principles

### I. Statique sans compilation

L'application est du HTML, CSS et des modules JavaScript sans dépendance de
compilation ni bundler. Chaque fonctionnalité MUST rester exécutable en ouvrant
`docs/` tel quel, avec `python3 -m http.server 8000 --directory docs` pour le
développement local. Toute introduction d'un outil de build, d'une dépendance
npm ou d'un framework MUST être justifiée explicitement dans la spécification de
la feature et acceptée avant l'implémentation.

**Raison** : le site est servi par GitHub Pages sans étape de build ; garder zéro
outillage garantit que le projet reste modifiable et vérifiable par tout
agent ou contributeur, sans installation.

### II. Hors connexion d'abord (cache incémenté)

Toute mise à jour du site publié MUST incrémenter la version du cache dans
`docs/sw.js` dans le même commit, puis vérifier après déploiement que le site en
ligne sert bien les fichiers mis à jour. Les ressources utilisées hors connexion
(polices incluses) MUST être hébergées localement dans `docs/`, jamais depuis un
CDN.

**Raison** : le carnet est utilisé hors connexion (Android, trajets) ; un cache
non incémenté laisse les utilisateurs avec une version obsolète indefinitely.

### III. Source unique de vérité pédagogique

`programme.md` est l'unique source de vérité du contenu pédagogique (58 semaines,
objectifs, cibles, référentiel). Les données et le référentiel HTML servis par le
site MUST être régénérés depuis cette source via `python3 scripts/prepare.py`,
jamais modifiés à la main dans `docs/`. Toute évolution du contenu passe par la
source, puis la régénération, dans le même commit.

**Raison** : éditer directement les données générées crée deux sources divergentes
et casse la reconstruction future.

### IV. Interface en français

Tous les textes de l'interface, des messages et de la documentation MUST être en
français, y compris les libellés accessibles (ARIA, attributs `lang`). Le ton
s'adresse à un apprenant autonome unique (Red) ; pas de terminologie jargonneuse
ni de sur-ingénierie UX pour un public inconnu.

**Raison** : le projet est un carnet personnel francophone ; la cohérence
langue-réponse facilite l'usage quotidien et la lecture du code.

### V. Persistance locale et portabilité des données

Les données de l'utilisateur (notes, cases cochées, reports, résultats des
flashcards) MUST rester stockées dans le navigateur (localStorage) avec une
clé de stockage stable. Tout changement de schéma de données MUST conserver un
chemin de migration ou d'import JSON : l'export/import JSON MUST continuer à
fonctionner et à rester compréhensible entre versions. Ne jamais casser les
données existantes sans plan de reprise documenté.

**Raison** : le suivi de l'apprenant est précieux et non récupérable ; la
portabilité JSON est le filet de sécurité unique.

## Contraintes techniques

- Stack : HTML/CSS/JS modules vanilla ; aucun framework, aucun bundler (voir
  principe I).
- Hébergement : GitHub Pages sert le dossier `docs/` de la branche `main`.
- Navigation : en haut sur ordinateur, en bas sur mobile ; thème sombre par
  défaut, choix de thème mémorisé.
- Polices DM Sans et Source Serif 4 hébergées localement, licences SIL OFL
  conservées dans `docs/assets`.
- Cibles pédagogique et calendaires définies par `programme.md` ; le code ne
  MUST pas dupliquer ces valeurs en dur quand elles peuvent être régénérées.

## Workflow de développement

- Chaque tâche qui modifie le projet se termine par un commit des fichiers
  concernés, poussé sur la branche de travail.
- Nouvelle fonctionnalité : création d'une branche `bionic/*` à partir de
  `main`, puis retour à `main` par merge une fois la tâche validée.
- Toute mise à jour du site suit le principe II (version du cache `docs/sw.js`
  incrémentée avant commit) et la vérification post-déploiement du site en ligne.
- Les instructions pour les agents de codage sont dans `AGENTS.md`
  (fichier de référence : `AGENTS.md`).

## Governance

La présente constitution prime sur toute autre pratique de développement du
projet. En cas de conflit, elle est appliquée en premier ; une dérogation MUST
être explicite, documentée dans la spécification de la feature et migrée ou
résorbée rapidement.

- **Procédure d'amendement** : toute modification passe par la commande Spec Kit
  `speckit.constitution`, qui met à jour ce fichier avec un Sync Impact Report,
  puis par commit documenté.
- **Politique de versionnement** : sémantique — MAJOR pour un principe retiré ou
  redéfini de façon incompatible, MINOR pour un nouveau principe ou une section,
  PATCH pour une clarification.
- **Revue de conformité** : chaque spécification (`speckit.specify`), plan
  (`speckit.plan`) et implémentation (`speckit.implement`) MUST vérifier la
  conformité à ces principes ; la complexité ajoutée MUST être justifiée.
- **Guide de référence** : `AGENTS.md` contient les instructions de
  publication et de vérification à la volée.

**Version** : 1.0.0 | **Ratifiée** : 2026-12-16 | **Dernière amendment** : 2026-12-16