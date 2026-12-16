---
name: spec-kit
display-name: Spec Kit
description: Workflow de développement piloté par spécifications (Spec Kit). Utiliser quand l'utilisateur demande une étape speckit (constitution, specify, plan, tasks, implement, clarify, analyze, checklist, converge) ou un workflow spec-driven.
---

# Spec Kit

Ce projet est équipé du harness Spec Kit. Les instructions complètes de chaque commande sont dans les fichiers `.agent/commands/speckit.<commande>.md` à la racine du projet.

## Comment exécuter une commande Spec Kit

1. Identifier la commande demandée (ex. « speckit.plan » ou simplement « planifie la feature X »).
2. Lire le fichier correspondant : `.agent/commands/speckit.<commande>.md`.
3. Exécuter les instructions de ce fichier à la lettre. Ils servent de source de vérité ; ne pas les résumer ni les improviser.
4. Remplacer les placeholders du fichier par le contexte réel :
   - `$ARGUMENTS` : le texte fourni par l'utilisateur pour la commande.
   - Chemins de templates : `.specify/templates/`.
   - Scripts : `.specify/scripts/bash/` (ex. `create-new-feature.sh`, `check-prerequisites.sh`, `setup-plan.sh`, `setup-tasks.sh`, `resolve-template.sh`).
5. Si un script bash échoue, lire le script pour comprendre ses prérequis avant d'insister.

## Commandes disponibles

| Commande | Fichier | Rôle |
|---|---|---|
| constitution | `.agent/commands/speckit.constitution.md` | Établir/mettre à jour les principes du projet dans `.specify/memory/constitution.md` |
| specify | `.agent/commands/speckit.specify.md` | Créer/mettre à jour la spécification d'une feature |
| clarify | `.agent/commands/speckit.clarify.md` | Poser des questions pour lever les ambiguïtés (avant plan) |
| plan | `.agent/commands/speckit.plan.md` | Créer le plan d'implémentation technique |
| tasks | `.agent/commands/speckit.tasks.md` | Générer les tâches actionnables |
| analyze | `.agent/commands/speckit.analyze.md` | Rapport de cohérence inter-artefacts (après tasks) |
| checklist | `.agent/commands/speckit.checklist.md` | Générer des checklists qualité (après plan) |
| implement | `.agent/commands/speckit.implement.md` | Exécuter le plan |
| converge | `.agent/commands/speckit.converge.md` | Évaluer le code existant et ajouter le travail restant en tâches |

## Ordre du workflow typique

1. `constitution` (une seule fois, au démarrage du projet)
2. `specify` → (optionnel `clarify`) → `plan` → `checklist` (optionnel) → `tasks` → (optionnel `analyze`) → `implement`
3. `converge` pour un projet existant

Respecter les enchaînements indiqués dans le front matter (`handoffs`) de chaque fichier de commande.

## État du projet

- `.specify/memory/constitution.md` : constitution du projet (encore au template ; à remplir via `speckit.constitution`).
- Les artefacts de feature (specs, plans, tâches) sont créés par les scripts dans les répertoires de feature sous `specs/`.
- `.specify/feature.json` pointe vers la feature courante ; il est réécrit par `create-new-feature.sh`.