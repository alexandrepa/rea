# Notes de rétro-ingénierie — choix des exercices

Analyse statique de l'XAPK GOWOD **5.13.0** (`eu.gowod`, versionCode 600000034).
Le paquet a été fourni dans le commit `0df7a52ed` de `main`.

Légende :
- **Observé** : présent tel quel dans le paquet.
- **Déduit** : conclusion tirée d'indices indirects.
- **Inconnu** : non visible depuis l'APK.

## Méthode

- L'app est faite avec Expo et React Native. Le JavaScript est compilé en bytecode
  Hermes v98, dans `assets/index.android.bundle` (12,3 Mo).
- La table de chaînes du bytecode a été extraite par lecture brute : ASCII et UTF-16.
  On y trouve les requêtes GraphQL complètes (Apollo `gql`), les clés i18n et les
  textes de l'interface.
- Le bytecode n'a pas été décompilé : l'installation d'un décompilateur tiers a été
  bloquée par l'environnement. On voit donc *quelles* données circulent, pas les
  fonctions qui les traitent.

## 1. La génération des protocoles est faite sur le serveur

**Observé.** Une seule requête sert à générer un protocole :

```graphql
mutation GenerateProtocolV5($protoData: ProtoInputV5) {
  generateProtocolV5(protoData: $protoData) {
    exercise {
      id isScalable name unilateral impact type idTheragunG4 gears zones new
      isTheragun grip scaleup scaledown area backup backupDailyWithTools
    }
    time
  }
}
```

- Le serveur renvoie une **liste ordonnée de paires `{ exercise, time }`**. Il fixe donc
  à la fois le choix des exercices, leur ordre et la durée de chacun.
- Le bundle ne contient aucune logique de sélection locale ni de génération hors ligne.
  Une recherche de `offline…` et `generateLocal…` ne donne rien.
- Le bundle 5.13 contient 65 opérations GraphQL nommées (le rapport 5.11.4 en compte
  62). Une première lecture de la table de chaînes n'en avait relevé que 17 : la liste
  complète et celles qui touchent au choix des exercices sont en section 8.

### Attributs d'un exercice renvoyés par le serveur

| Champ | Interprétation (déduite) |
|---|---|
| `zones`, `area`, `type` | zones ciblées, région du corps, type (mobilité, activation, massage…) |
| `gears` | équipement requis |
| `unilateral` | exercice à faire de chaque côté |
| `impact`, `grip` | contraintes : impact, préhension |
| `isScalable`, `scaleup`, `scaledown` | variantes plus dures ou plus faciles du même exercice |
| `backup`, `backupDailyWithTools` | exercice de remplacement, par exemple quand l'équipement manque |
| `isTheragun`, `idTheragunG4` | auto-massage au pistolet de massage (Theragun G4) |
| `new` | badge « nouveau » |

## 2. Données qui alimentent probablement le choix

### Résultat du test de mobilité (observé, stocké sur le serveur)

```graphql
fragment MobilityResultFragment on MobilityResult {
  id
  responses { id archetype name unilateral coeff
              responses { points left right } response { points left right } }
  score priority1 priority2 percentage userId createdAt
  priorities { shoulders { percentage } overhead { percentage } hips { percentage }
               postchain { percentage } ankles { percentage } }
}
```

- Chaque réponse du test porte un `archetype`, un **coefficient** et des points
  gauche/droite. L'APK 2.0.5 embarque les 10 questions et le maximum par zone, qui
  vaut exactement la somme points max × coefficient (× 2 côtés) : le score d'une zone
  est donc une somme pondérée (**observé**). Le passage aux pourcentages se fait sur le
  serveur (**déduit**). Voir le README, section « Score du test ».
- `priority1` et `priority2` forment le « Focus de mobilité ».
- `priorities.*.percentage` correspond aux « X % de vos protocoles » affichés pour
  5 zones. Le thorax n'en fait pas partie (**observé**).

### Règles par sport (observé, renvoyées par le serveur)

```graphql
fragment SportCommonPropsFragment on Sport {
  key index
  activitiesChoice { multipleChoice activitiesAndExcludedFocuses { activity excludedFocuses } }
  surfacesChoice   { multipleChoice activitiesAndExcludedFocuses { activity excludedFocuses } }
  activityName activateDurations recoverDurations essentialEnabled essentialCategory
  level { ...MobilityLevelFragment }
}
```

- Pour chaque activité ou surface d'un sport, une liste de **zones exclues**
  (`excludedFocuses`).
- Chaque sport a ses durées proposées pour l'Activation et la Récupération, ainsi
  qu'un flow « Essentiel » associé.
- `level` : niveau de mobilité par sport. Des messages de debug du type « Your
  weakness for this sport is negative » laissent penser à un écart entre l'exigence
  du sport et le score de l'utilisateur (**déduit**).

### Mouvements de l'entraînement (observé)

- `GetWodMoves` renvoie `moves { id name }` ainsi que des listes `benchmarks`, `opens`
  et `girls`. Ce sont des séances de référence avec leurs mouvements.
- Texte de l'app : « Your Recover protocol takes into account your workout movements.
  Please add movements. »

### Contenu probable de `protoData` (déduit)

La définition de `ProtoInputV5` n'est pas dans le bundle. Les noms de variables
trouvés à proximité de la requête suggèrent les champs suivants :
`timeAllowed`, `dailyTime`, `essentialTime`, `dailyIntensity`, `availableGears`,
`selectedActivities`, `selectedMovements`, `excludedFocuses`,
`activityRecoverOptionValues`, `protoByChallengeGoal`, `durationThreshold`.

## 3. Adaptations visibles dans l'app

- **Exercices avec mur** (observé) : la clé `equipment_without-wall-keep-wall-exercises`
  et les textes « Remplacer tous les exercices avec mur par des équivalents » /
  « Remplace les exercices avec mur par des alternatives sans mur équivalentes ».
- **Suggestions de niveau** (observé) : `DismissLevelSuggestion` et
  `SetLevelSuggestionOptOut` (paramètre `RecoSuggestionDirection`), avec les textes
  « Vous en faites plus que votre niveau » et « Ne plus suggérer ».
- **Intensité Calme / Standard / Dynamique** (déduit) : probablement appliquée via
  `scaleup` / `scaledown`.
- **Inconnu** : la pondération entre priorités, sport, équipement et durée, et le
  calcul du temps par exercice. Tout cela se passe sur le serveur.

## 4. Anciennes versions (Uptodown)

Pour vérifier si la sélection se faisait dans l'app auparavant, il faut comparer avec
d'anciens paquets. Le nom `GenerateProtocolV5` suggère des versions V1 à V4 de cette
requête, mais leur emplacement (client ou serveur) n'est pas établi.

- La liste est accessible : `https://gowod.fr.uptodown.com/android/versions`, plus la
  pagination `…/android/apps/1343532/versions/{page}` (JSON, pages 1 à 5).
- 97 fichiers sont disponibles (95 numéros de version distincts, certains publiés deux fois), de la 1.7.0 à la 6.0.0.
- Le **téléchargement est protégé par Cloudflare Turnstile**. Il n'a pas été contourné :
  les fichiers doivent être récupérés manuellement dans un navigateur.

Versions prioritaires à analyser :

| Version | ID Uptodown | Type | Pourquoi |
|---|---|---|---|
| 1.7.0 | 1065935263 | apk | plus ancienne disponible |
| 3.3.4 | 79960258 | apk | dernière 3.x |
| 4.4.4 | 123166554 | apk | début de la 4.x |
| 4.23.1 | 1063280302 | xapk | dernière 4.x avant la 5.0.0 |
| 5.0.0 | 1066787234 | xapk | première 5.x |

Les dates d'Uptodown sont des dates de mise en ligne sur le site, pas des dates de
sortie. Plusieurs anciennes versions ont été ajoutées après coup.

<details><summary>Liste complète (version — ID Uptodown — type)</summary>

```
5.13.0   1249888307  xapk
5.12.1   1246949961  xapk
5.12.0   1237186443  xapk
6.0.0    1229277297  apk
5.11.4   1219318469  xapk
5.11.3   1218437632  xapk
5.11.0   1198056659  xapk
5.10.3   1195873707  xapk
5.10.2   1187557792  xapk
5.10.1   1185137922  xapk
5.10.0   1181463942  xapk
5.9.1    1182370105  xapk
5.8.5    1175652506  xapk
5.8.3    1172344600  xapk
5.8.2    1172375771  xapk
5.8.1    1164721933  xapk
5.8.0    1165564743  xapk
5.7.0    1162727103  xapk
5.6.2    1161838407  xapk
5.6.1    1156166658  xapk
5.6.0    1152958671  xapk
5.5.8    1152157710  xapk
5.5.7    1150998300  xapk
5.5.6    1148277281  xapk
5.5.5    1146192935  xapk
5.5.4    1145149865  xapk
5.5.3    1144833671  xapk
5.5.2    1145391449  xapk
5.5.1    1143423117  xapk
5.5.0    1140560772  xapk
5.4.4    1140108628  xapk
5.4.3    1138743104  xapk
5.4.2    1135598756  xapk
5.4.1    1134292741  xapk
5.4.0    1133704057  xapk
5.3.1    1127293373  xapk
5.3.0    1139521521  xapk
5.2.8    1122036009  xapk
5.2.7    1117099315  xapk
5.2.6    1123534544  xapk
5.2.5    1144364106  xapk
5.2.4    1108780586  xapk
5.2.3    1185330374  xapk
5.2.2    1106523633  xapk
5.2.2    1100508327  xapk
5.2.1    1099558639  xapk
5.2.0    1098357523  xapk
5.1.8    1096389564  xapk
5.1.7    1092456935  xapk
5.1.6    1087910752  xapk
5.1.5    1119539024  xapk
5.1.4    1120921338  xapk
5.1.3    1120386489  xapk
5.1.2    1084019907  xapk
5.1.1    1157241599  xapk
5.1.0    1121149932  xapk
5.0.5    1120712859  xapk
5.0.4    1077584642  xapk
5.0.3    1073715595  xapk
5.0.2    1090945205  xapk
5.0.1    1069416644  xapk
5.0.0    1066787234  xapk
4.23.1   1063280302  xapk
4.23.0   1163772389  xapk
4.23.0   1123235606  xapk
4.22.0   1058167466  xapk
4.20.4   1023288304  apk
4.20.1   1013178292  apk
4.18.4   1000736814  apk
4.18.3   1022278321  apk
4.18.1   1137377201  apk
4.17.0   122531042   apk
4.15.3   114755589   apk
4.12.2   1094754361  apk
4.11.2   1229699832  apk
4.11.1   1029554399  apk
4.10.3   106859848   apk
4.10.2   114608966   apk
4.7.0    1088395106  apk
4.6.1    1062597759  apk
4.5.2    92552756    apk
4.4.4    123166554   apk
3.3.4    79960258    apk
3.2.9    42587297    apk
3.1.4    54325893    apk
3.1.3    56368385    apk
3.1.2    29589124    apk
3.1.1    24645226    apk
3.1.0    27668997    apk
3.0.7    20622728    apk
3.0.6    22555618    apk
3.0.4    23497646    apk
2.8.0    15199403    apk
2.0.6    33581587    apk
2.0.5    13643864    apk
2.0.4    33569192    apk
1.7.0    1065935263  apk
```
</details>

Pour chaque version, la vérification portera sur trois points :
1. une requête de génération (`GenerateProtocol…`) ou, à l'inverse, du code de
   sélection local avec un catalogue d'exercices embarqué ;
2. un calcul du score du test fait sur l'appareil ;
3. le format du code : bundle JS lisible, Hermes ou Java/Kotlin.

## 5. Anciennes versions 1.7.0 à 4.18.1 (fichiers du projet)

- **Observé (2.0.5, JS lisible)** : `POST /proto` avec `{ moves, timeAllowed, postwod,
  userArchetype, maintenance, userId, counter }`. La réponse est une liste d'ids
  (pré/post-WOD) ou un objet id → durée (entretien). La sélection est donc déjà
  sur le serveur.
- `userArchetype` vaut la faiblesse prioritaire du dernier test, `normal` sans test.
  Le texte de résultat dit que les protocoles **PRÉ-WOD et ENTRETIEN** en tiennent
  compte : le post-WOD suit seulement les mouvements.
- `counter` est le `maintenanceCounter` de l'utilisateur, incrémenté à chaque entretien
  validé et remis à 1 après 66 : une rotation de 66 séances.
- Catalogue embarqué (114 exercices) : tous sont `preWOD`, seuls 49 sont `postWOD`
  (37 auto-massages sur 38, 11 étirements sur 60, 1 élastique sur 16).
- Durées : pré-WOD affiché 10 / 15 min pour 8 / 12 min de travail, post-WOD 8 / 12,
  entretien 8 / 15 / 22. Hors entretien, 1 min par exercice et par côté.
- **Observé (4.18.1, Hermes)** : `generateProtocolNew(protoData: ProtoInput!)` renvoie
  `{ exercise, time }`, l'exercice portant `targetarea` (17 muscles). Le pré-WOD a deux
  modes, par mouvements et par zones (`prewodPerMovements`, `prewodPerBodyZones`).
  `excludeGearsFromProtocol` remplace après coup les exercices dont l'équipement manque.

## 6. Calibrage sur de vraies séances (export de données personnelles)

Source : un export RGPD d'un compte, avec 17 séances « daily » (entretien) générées
par le serveur entre septembre et octobre 2026. Seuls des agrégats sont repris ici ;
l'export lui-même n'est pas dans le dépôt.

- **Observé** : chaque exercice dure 1 ou 2 min (`timeSpent`), 3 min une seule fois.
  Un exercice unilatéral fait 2 min. La somme est égale à la durée choisie (8, 15
  ou 22 min), à 1 min près. Aucun temps de transition n'est déduit.
- 8 min : 4 à 6 exercices (5,2 en moyenne), moitié de 1 min, moitié de 2 min.
  15 et 22 min : 8 et 12 à 14 exercices, deux tiers de 2 min.
- Le même exercice peut durer 1, 2 ou 3 min d'une séance à l'autre : le serveur
  allonge des étirements pour remplir la durée.
- Le serveur garde un niveau **par sport** (`sportsV5.*.level.byFocus` : score et
  drapeau optimal / good / passable / limiting / risky) et un focus par sport. Les
  séances portent ces focus (`sports[].metadata.focus`).
- Répartition du temps (2 sports) : chaîne postérieure ~40 %, épaules et overhead
  ~31 %, hanches ~19 %, thorax ~10 %, chevilles 0 % (score 100). Un modèle
  « exigence du sport × manque de mobilité, sans plancher, + 20 % pour la zone la
  plus faible de chaque sport », calculé par sport puis moyenné, retrouve 40 / 31 /
  17 / 12 / 0.
- `scaled` : environ 2 exercices sur 5 sont servis en version facilitée. Ce sont ceux
  que l'utilisateur a passés en version facile (`scaledExercises`).
- Équipement exclu dans `excludedGears` : sans matériel, aucun auto-massage.

## 7. Modèle du catalogue (APK 2.0.5)

Le bundle 2.0.5 embarque le catalogue complet (module 1071). `js/data.js` le reprend
champ pour champ, avec des noms et des consignes **réécrits** en français.

| 2.0.5 | Flowmo | Contenu |
|---|---|---|
| `id` | `ref` | identifiant d'origine, gardé pour la traçabilité (`id` Flowmo = slug) |
| `name` | `name`, `steps` | réécrits ; la 2.0.5 n'a pas de consignes (vidéos) |
| `category` | `cat` | `selfmassage` 38 → `massage`, `stretch` 61 → `etirement`, `bandstretch` 16 → `elastique` |
| `tool[]` | `tools[]` | `ball` 25 → `balle`, `foam` 14 → `rouleau`, `band` 16 → `elastique`, `barbell` 1 → `barre` (un exercice demande balle + rouleau) |
| `unilateral` | `side` | 83 sur 115 |
| `preWOD` / `postWOD` | `pre` / `post` | tous `pre` ; 49 aussi `post` (surtout massages) |
| `zone[]` | `groups[]` + `zones[]` | 26 zones : 4 groupes (`upperlimb`, `lowerlimb`, `chest`, `back`) et 22 zones précises |
| `impact` | — | vaut 2 partout : sans information, pas repris (`lvl` reste 2 pour le moteur) |

Chaque zone précise est reliée à un des six axes du moteur (choix Flowmo) : haut et
milieu du dos, cou → thorax ; flancs (grand dorsal), coudes, avant-bras, poignets →
overhead ; pectoraux, épaules, bras → épaules ; bas du dos, ischios → chaîne
postérieure ; hanches, fessiers, cuisses, quadriceps → hanches ; genoux, jambes,
tibias, mollets, chevilles, pieds → chevilles. Avec ce lien, l'entretien retrouve la
répartition calibrée de la section 6 à moins de 5 points près.

Le moteur lit aussi `kind` (dérivé de la catégorie : `mas`, `mob`, `act`) : le
pré-WOD ne garde que les exercices `pre`, le post-WOD que les `post`, et un exercice
n'est proposé que si **tous** ses outils sont cochés.

La carte du corps de la 2.0.5 (filtre de la bibliothèque) propose 15 points : pectoraux,
bras, avant-bras, hanche, poignet, quadriceps, tibia, cheville (face) ; épaule, haut,
milieu et bas du dos, fessiers, ischios, mollet (dos). Flowmo reprend ces zones et
ajoute cou, flancs, coudes, genoux, pieds et cuisses.

**Mouvements** (module 762) : 141 entrées, 134 identifiants (les doublons sont des
alias, par exemple HSPU / Handstand pushup). La 2.0.5 n'y associe **aucune zone** :
le lien mouvement → exercices était fait par le serveur. Les zones sollicitées de
chaque mouvement dans `MOVEMENTS` sont donc **notre estimation**. Les mouvements sont
classés en familles (gymnastique, haltérophilie, force, kettlebell, haltères, cardio,
course) pour l'écran de choix, avec une recherche.

Non repris : les listes de WOD de référence (modules 1648 à 1650), qui associent un
nom de WOD à ses mouvements.

## 8. Recoupement avec l'analyse 5.11.4 (rapport « GOWOD Reverse Engineering »)

Une analyse antérieure de la 5.11.4, faite avec un désassembleur Hermes, a été
comparée à ces notes, puis chaque point a été revérifié dans le bundle 5.13.

**Confirmé** : génération sur le serveur, réponse `{ exercise, time }`, champs de
l'exercice (`scaleup`, `scaledown`, `backup`, `backupDailyWithTools`, `gears`, `grip`,
`isTheragun`…), remplacement du matériel par un appel séparé.

**Corrigé** : il n'y a pas 17 opérations mais 65 en 5.13. Celles qui comptent pour
le choix des exercices (**observé**) :

| Opération | Ce qu'elle dit du fonctionnement |
|---|---|
| `GenerateProtocolV5(ProtoInputV5)` | génère la séance |
| `ExcludeGearsFromProtocolV5(ProtoExcludeGearsInputV5)` | remplace après coup les exercices dont le matériel manque, renvoie la liste `{ exercise, time }` |
| `ValidateProtocolV5(ValidateProtoInputV5)` | marque une séance comme faite (`validated`) |
| `AddScaledExercise` / `RemoveScaledExercise(exerciseId)` | liste d'exercices « facilités » **par utilisateur** ; renvoie le profil |
| `GetLastProtocolByTypeAndSport(type, sportKey)` | dernière séance d'un type pour un sport |
| `GetProtocols(limit, from)` | historique (`type`, `validated`, `specificArea`, `customFlowType`, `essentialCategory`) |
| `getSportsConfigurations` / `GetSportConfiguration` | `activitiesChoice` → `excludedFocuses`, poste sur le terrain, programme |
| `listPrograms` / `GetSubProgData` | programmes et sous-programmes |
| `CreateRecommendation` (5.13 seulement) | planning de la semaine : par date `type`, `duration`, `kind`, `zones`, `sport`, `deload`, `obligatoire` ; config `sport_primary/secondary`, `level`, `goal_primary/secondary`, `weak_points`, `training_sports` par jour, `home_days`. Erreurs `RECO_NOT_ENOUGH_HOME_DAYS`, `RECO_INVALID_WEAK_POINTS`… |

Une séance enregistrée (`GetLastProtocolByTypeAndSport`, **observé**) porte : `type`,
`validated`, `timeAllowed`, `excludedGears`, `specificArea`, `bodyZones`,
`customFlowType`, `exercises { exerciseId timeSpent scaled }` et
`sports { sportKey metadata { focus moves activities subProgId eventWodName } }`.

**Test V5** (**observé**, `MobilityResultV5Fragment` et `MobilityLevelFragment`) : dix
tests nommés, huit avec gauche et droite (`the_compass`, `the_freeze_test`,
`the_wizard`, `the_lotus`, `the_shield`, `standing_forward_bend_test`, `knee_to_wall`,
`rotation_test`) et deux sans côté (`the_wall_squat`, `vsit_test`). Les réponses sont des
positions illustrées (`the_compass_left_0` à `_14`, `vsit_test_0` à `_6`…), certaines
mesurées au téléphone (boussole, inclinaison). Le niveau a deux parties : `byExercise`
et `byFocus` sur **six** zones, thorax compris, chacune avec `score` et `flag`. Le calcul
du score et les seuils des drapeaux ne sont pas dans le bundle (**inconnu**).

**Ce qui contredit nos choix** :
- Le résultat 2.0.5 n'avait que cinq zones ; le V5 mesure aussi le **thorax**. Flowmo
  garde le questionnaire 2.0.5 (seul barème disponible), donc le thorax reste estimé à
  partir des autres zones.
- La rotation de l'entretien n'était pas branchée : l'écran quotidien passait une graine
  du jour et le compteur n'avançait jamais. Elle avance maintenant à chaque séance
  d'entretien terminée.

**Repris dans Flowmo** (`js/engine.js`) :
- `generateProtocol` renvoie un enregistrement au format 5.x (`type`, `timeAllowed`,
  `excludedGears`, `bodyZones`, `sports[].metadata`, `validated`, `scaled` par exercice).
- `validateProtocol` (appelé à la fin d'une séance) : historique local et compteur
  d'entretien 1 → 66.
- `lastProtocolByTypeAndSport`, `addScaledExercise`, `removeScaledExercise`.

**Pas repris** : variantes facilitées réelles (le catalogue 2.0.5 n'a pas de
`scaledown`), planning `CreateRecommendation`, zones exclues par activité.

## Conséquence pour Flowmo

Le moteur de `js/engine.js` (`generateProtocolNew`) est une **reconstruction
plausible**, pas l'algorithme d'origine. Il reprend les règles observées en section 5 :
catégories et durées, créneaux d'une minute, filtre post-WOD, priorités du test hors
post-WOD, rotation de l'entretien, remplacement d'équipement (`excludeGears`). Les tests
sont dans `tests/engine.test.mjs` (lancer `node --test experiments/mobility-pwa/tests/*.test.mjs`).

Le calibrage de la section 6 fixe les durées d'entretien (1 ou 2 min, durée remplie
exactement) et la répartition du temps (`sessionShares`). Le test de Flowmo donne un
seul score par zone : il ne peut pas reproduire les scores par sport du serveur.

Reste à faire pour se rapprocher du modèle observé :
- variantes plus faciles et plus dures par exercice (`scaleup`, `scaledown`) : le
  drapeau `scaled` est déjà stocké, il manque les variantes elles-mêmes ;
- planning de la semaine (`CreateRecommendation`, section 8) ;
- zones exclues par activité (`excludedFocuses`) ;
- poids par muscle (`targetarea`) à la place des zones simples.
