# Feature Specification: Kanji — apprendre, pratiquer, tester

**Feature Branch**: `001-kanji-pratique`

**Created**: 2026-12-17

**Status**: Clarifiée (Q1=B, Q2=B) — prête pour `/speckit.plan`

**Input**: User description: "Un moyen d'enregistrer les Kanjis que j'ai appris et pouvoir pratiquer leur dessin à tout moment, tout en me testant dessus via des flashcards."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enregistrer un kanji appris (Priority: P1)

Red apprend un kanji (en lisant le programme, un manuel Genki ou une leçon). Il l'ajoute à son registre personnel des kanji appris, en saisissant le caractère, ses lectures, sa sens principale et au moins un mot fréquent. Le kanji enregistré apparaît aussitôt dans son registre et reste disponible hors connexion.

**Why this priority**: C'est le socle de la feature : sans registre des kanji appris, ni la pratique du dessin ni les flashcards n'ont de matière. Chaque kanji ajouté vaut immédiatement (il rejoint les révisions).

**Independent Test**: Ajouter un kanji via le formulaire, le retrouver dans le registre, recharger la page (et couper le réseau) : il est toujours là.

**Acceptance Scenarios**:

1. **Given** aucun kanji enregistré, **When** Red saisit un caractère avec ses lectures, son sens et un mot, puis valide, **Then** le kanji apparaît dans le registre avec sa date d'ajout.
2. **Given** un kanji déjà enregistré, **When** Red tries d'enregistrer le même caractère, **Then** le système le reconnaît comme un doublon et ne crée pas deux entrées.
3. **Given** un registre non vide, **When** Red recharge l'application hors connexion, **Then** son registre est intact.

---

### User Story 2 - Pratiquer le dessin des kanjis (Priority: P2)

À tout moment, Red ouvre l'espace de pratique et choisit un kanji appris (ou une sélection). Il entraîne son écriture du caractère : le caractère modèle est affiché avec ses guidelines, et Red peut tracer le dessin à la main pour s'exercer, sans être obligé de se connecter ni d'avoir du réseau.

**Why this priority**: La production manuscrite est une cible pédagogique explicite du programme (reconnaissance vs production manuscrite à noter séparément). Elle est précieuse mais dépend du registre (P1) ; le registre seul vaut déjà comme carnet.

**Independent Test**: Avec au moins un kanji au registre, ouvrir la pratique, tracer un caractère à la main et l'effacer/redoer ; rien n'est perdu au rechargement.

**Acceptance Scenarios**:

1. **Given** des kanjis au registre, **When** Red choisit un kanji dans la pratique, **Then** le caractère modèle s'affiche avec les guidelines de composition, et une zone de tracé libre est disponible.
2. **Given** une pratique en cours, **When** Red efface ou change de kanji, **Then** le tracé précédent est effacé sans affecter le registre.
3. **Given** un kanji disposant de données de traits, **When** Red lance son tracé, **Then** l'ordre des traits est guidé (damier pas à pas / tracé animé), et l'ensemble fonctionne hors connexion. Si un kanji n'a pas encore de données de traits, le système MUST dégrader proprement vers un cadre quadrillé avec tracé libre.

---

### User Story 3 - Se tester en flashcards (Priority: P2)

Red révise les kanjis appris via des flashcards, dans le même esprit que les flashcards de kana existantes : il voit un kanji et retrouve sa lecture/sens, et dans l'autre sens (lecture/sens → retrouver le caractère à écrire). Les résultats de révision sont comptabilisés comme ceux des kana.

**Why this priority**: Le test actif consolide la rétention ; il réutilise directement le mécanisme de flashcards déjà en place pour les kana, donc l'effort est modéré une fois le registre (P1) en place.

**Independent Test**: Avec des kanjis au registre, lancer une session de flashcards, répondre à plusieurs cartes, constater la progression et la persistance des résultats.

**Acceptance Scenarios**:

1. **Given** des kanjis au registre, **When** Red lance une session de flashcards kanji, **Then** les cartes proviennent uniquement des kanjis enregistrés, avec les deux sens d'énoncé disponibles.
2. **Given** une session terminée, **When** Red revient plus tard, **Then** ses résultats de révision sont conservés, comme pour les kana.
3. **Given** un registre vide, **When** Red ouvre les flashcards kanji, **Then** un message l'invite à enregistrer d'abord des kanjis, sans erreur.

---

### User Story 4 - Suivre la progression par rapport au programme (Priority: P3)

Le registre affiche le nombre de kanjis appris face aux cibles cumulées du programme (10 kanji en pré-rentrée, 150 à mi-parcours, 350 en fin de parcours), pour que Red visualise son avance réelle par semaine.

**Why this priority**: Apport de motivation et de pilotage, mais non bloquant : le suivi brut (P1) suffit à l'usage quotidien. Les cibles proviennent de `programme.md` (source unique de vérité, principe III) et ne doivent pas être recopiées en dur.

**Independent Test**: Enregistrer N kanjis et vérifier que le compteur affiché correspond, y compris après rechargement.

**Acceptance Scenarios**:

1. **Given** des kanjis enregistrés, **When** Red consulte le registre, **Then** le nombre appris est affiché et mis à jour à chaque ajout.
2. **Given** la semaine courante du programme, **When** Red consulte l'avancement, **Then** la cible cumulée de la période en cours est visible à côté du compteur.

### Edge Cases

- Que se passe-t-il si le registre contient des centaines de kanjis ? La saisie, la recherche et les flashcards doivent rester utilisables (groupement/filtrage par statut ou semaine).
- Doublon d'entrée (même caractère saisi deux fois avec des lectures différentes) : fusion ou refus, à trancher par la règle de doublon du registre.
- Export/import JSON avec un registre vide ou d'un format inconnu : l'import doit refuser proprement sans perdre les données existantes (principe V).
- Pratique du dessin sur mobile (écran tactile) vs ordinateur (souris/stylus) : le tracé doit fonctionner sur les deux.
- Kanji de l'inventaire curé sans données de traits disponibles localement : dégradation propre vers un cadre quadrillé (jamais de blocage).
- Volume et licence des données de traits : les données MUST tenir dans `docs/` sans dégrader le chargement initial, et leur licence MUST être compatible avec un site statique public (à vérifier et documenter au plan).
- Un kanji enregistré sans lecture ni sens : le système doit l'accepter ou demander le minimum vital, sans planter les flashcards.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Le système MUST permettre de marquer un kanji de l'inventaire curé comme appris, en renseignant au minimum sa date d'ajout ; les lectures, le sens et les mots d'exemple sont complétés au fil de la découverte.
- **FR-002**: L'inventaire des kanjis candidats MUST être une liste curée d'environ 350 caractères issue du parcours Genki, ajoutée à `programme.md` (source unique de vérité, principe III) puis régénérée dans les données du site par `scripts/prepare.py` ; aucun kanji candidat n'est codé en dur dans le code du site.
- **FR-003**: Le système MUST prévenir les doublons d'enregistrement d'un même caractère.
- **FR-004**: Le système MUST offrir une vue de pratique du dessin pour tout kanji enregistré, avec tracé à la main et guidelines de composition, utilisable hors connexion.
- **FR-005**: Le système MUST proposer des flashcards kanji dans les deux sens (caractère → lecture/sens ; lecture/sens → caractère), limitées aux kanjis enregistrés.
- **FR-006**: Les données du registre et les résultats des flashcards kanji MUST être sauvegardées dans le navigateur (clé de stockage stable), survivre au rechargement et fonctionner hors connexion.
- **FR-007**: L'export/import JSON existant MUST continuer à inclure le registre des kanjis appris et ses résultats, sans casser les carnets existants (migration documentée si schéma changé).
- **FR-008**: Tous les textes de l'interface MUST être en français (principe IV).
- **FR-009**: Le système MUST afficher l'avancement (kanjis appris vs cible cumulée du programme), les cibles étant issues de `programme.md` via la régénération, jamais codées en dur.
- **FR-010**: La feature MUST fonctionner sans réseau une fois chargée (principe II) et n'introduire AUCUNE ressource externe (pas de CDN, pas de données de traits distantes).

### Key Entities

- **Kanji appris**: le caractère, ses lectures, son sens, un ou plusieurs mots d'exemple, la date d'ajout, la semaine du programme d'origine, un statut (reconnu / maîtrisé à l'écrit — le programme distingue reconnaissance et production manuscrite).
- **Inventaire des kanji candidats**: liste curée d'environ 350 caractères du parcours Genki, définie dans `programme.md` et régénérée dans les données du site ; Red y marque ce qu'il a appris.
- **Résultat de flashcard**: par kanji et par sens de carte, le suivi des bonnes/mauvaises réponses, cohérent avec celui des flashcards de kana.
- **Données de traits**: par kanji, la séquence ordonnée des traits utilisées pour le guidage du tracé ; embarquées localement dans `docs/`, jamais distantes.
- **Séance de pratique du dessin**: trace locale éventuelle par kanji.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Red peut enregistrer un nouveau kanji (caractère + informations minimales) en moins de 30 secondes.
- **SC-002**: Le registre, les tracés de pratique et les résultats de flashcards sont intacts après rechargement de la page, y compris hors connexion.
- **SC-003**: Une session de flashcards kanji peut être lancée en moins de 3 clics depuis l'accueil, sans registre vide inextricable (message d'aide si vide).
- **SC-004**: L'export JSON contient le registre kanji et permet un aller-retour export/import complet sans perte.
- **SC-005**: Le compteur d'avancement reste exact quel que soit le nombre de kanjis enregistrés (testé jusqu'à 350 entrées sans dégradation visible).
- **SC-006**: L'ensemble de la feature est utilisable quotidiennement depuis un mobile Android hors connexion, sans régression des fonctionnalités existantes (kana, ma semaine, notes).

## Assumptions

- Utilisateur unique (Red), pas d'authentification ni de synchronisation multi-appareils au-delà de l'export/import JSON existant.
- La stack reste HTML/CSS/JS modules vanilla sans build (principe I) ; aucune dépendance npm introduite.
- Les flashcards kanji réutilisent le mécanisme et l'ergonomie des flashcards de kana existantes (deux sens, progression propre par sens).
- Les cibles de kanji par semaine proviennent de `programme.md` et sont régénérées dans les données du site, jamais dupliquées en dur.
- La pratique du dessin est guidée par l'ordre des traits (Q2=B) : les données de traits sont produites ou acquises, vérifiées pour leur licence, puis embarquées localement dans `docs/` (principe II). Le plan déterminera la source et le volume exact.
- L'inventaire curé des kanji (Q1=B) est ajouté à `programme.md` et régénéré par `scripts/prepare.py` ; aucune liste de kanji n'existe dans deux endroits.
- Pas de reconnaissance de l'écriture manuscrite automatique (correction automatique du tracé) dans cette feature ; l'auto-évaluation reste humaine.