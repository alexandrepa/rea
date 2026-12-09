# Flowmo — étude PWA d'une app de mobilité

Prototype éducatif : reproduire en **PWA** les parcours et écrans d'une app native
de mobilité / stretching (GOWOD 5.13.0, Android), pour mesurer ce que le web permet
et ce qu'il ne permet pas.

Ce qui est repris : l'**expérience utilisateur** (parcours, structure des écrans,
étapes, mécaniques de progression).
Ce qui ne l'est pas : nom, logo, polices, vidéos, photos, textes marketing, API
backend, authentification et gestion de compte. Les textes et les exercices ont été
réécrits pour l'étude. Le nom « Flowmo » et l'icône sont originaux.

## Lancer

```sh
cd experiments/mobility-pwa
python3 -m http.server 8765
# http://localhost:8765 (mode mobile du navigateur, ou téléphone sur le même réseau)
```

Il n'y a ni build ni dépendances : HTML, CSS et modules ES. Les capteurs et
l'installation exigent HTTPS en dehors de `localhost`. Pour tester sur téléphone,
servez le dossier en HTTPS, par exemple avec un tunnel.

## Méthode de rétro-ingénierie

L'émulation Android n'était pas possible ici : le conteneur n'a pas de KVM et l'APK
ne contient que des binaires `arm64-v8a`. L'analyse est donc **statique**, à partir
de l'XAPK fourni :

| Observation | Source |
|---|---|
| App Expo / React Native avec le moteur Hermes (bytecode v98) | `lib/arm64-v8a/libhermesvm.so`, `libexpo-modules-core.so`, `assets/index.android.bundle` |
| Interface en Skia, Reanimated et Filament (3D) | `librnskia.so`, `libreanimated.so`, `libreact-native-filament.so` |
| Cartographie des écrans et des fonctions | clés i18n du bundle (`onboarding.*`, `protocolBuilder.step*`, `mobilityTest.*`, `challenge.*`, `reminders.*`, `personalProtocol.*`…) |
| Textes FR des écrans | chaînes UTF-16 du bundle |
| Structure visuelle | images RN empaquetées (`res/drawable-*/assets_images_*`), dont des maquettes d'écrans (`featurespresentation_*`) |

Mise à jour (déc. 2026) : le bytecode Hermes a été décompilé avec `hermes-dec`, ce qui
donne les groupes de navigation et leurs écrans (`ProtocolsGroup`, `DashboardGroup`,
`LibraryGroup`, `MobilityTestGroup`, `ChallengeGroup`, `ReminderGroup`, `SettingsGroup`,
`RewardGroup`…) et la barre d'onglets (Accueil, Programme, Tableau de bord, Profil).
L'app a aussi tourné dans un émulateur Android x86_64 sans accélération (traduction
ARM, plus de 15 min de démarrage) : seuls l'écran de bienvenue et son carrousel ont pu
être observés, la suite exige un compte sur le serveur d'origine.

## Cartographie UX (app d'origine → Flowmo)

| Parcours d'origine (clés observées) | Écran Flowmo |
|---|---|
| `onboarding.goalsSelection` → `addSports` → `classifySports` (2 sports principaux) → `equipmentsSelection` → `successOnboarding` | `#/welcome` (6 étapes) |
| Onglets 5.x : Accueil (protocoles), Programme (`Recommendation`), Tableau de bord (`Dashboard`), Profil | barre d'onglets |
| Accueil : « Bonjour, prénom », avatar vers le profil, 4 grandes cartes Quotidien / Activation / Récupération / Bibliothèque (`protocol-card-*`), Essentiels par sport | `#/home` |
| Quotidien : Flow personnalisé, Par zones du corps, Essentiels (routine par sport), Flows classiques (réveil, bureau, bas du dos, rotation, sommeil, voyage) | `#/daily` |
| Flow personnalisé : durée 8 / 15 / 22 min, intensité « Calme / Standard / Dynamique », équipement | `#/flow` |
| Essentiels : routine à la maison ciblée sur les zones que le sport sollicite le plus | `#/essentials/:sport` |
| Programme (`recommendation.*`) : objectif principal et secondaire, jours à la maison, niveau Léger / Standard / Pro, jours d'entraînement par sport → semaine jour par jour (durées, « Obligatoire », Repos, semaine de décharge, Reconfigurer). Les règles de remplissage tournaient sur le serveur : celles de `js/program.js` sont les nôtres | `#/program` |
| Tableau de bord (`dashboard.*`) : membre depuis, Score de mobilité, Temps de mobilité, Focus de mobilité par sport principal, Niveaux de mobilité par sport (Risqué → Optimal) | `#/dashboard` |
| `protocolBuilder` : activité → mouvements de l'entraînement → zones (carte du corps + raccourcis) → durée → équipement (modale « équipement requis » pour la Récupération) → récapitulatif | `#/build/activate`, `#/build/recover`, `#/build/zones` |
| Détail d'un protocole : équipement nécessaire, **Démarrer** + **Mélanger**, liste d'exercices avec menu ⋮ | `#/protocol/:id` |
| Lecteur : « Chaque côté », changement de côté, transitions, consignes, PiP | lecteur plein écran (`js/player.js`) |
| Test de mobilité : 10 positions notées par l'utilisateur, 5 zones, score calculé sur l'appareil avec les points, coefficients et maxima de l'APK 2.0.5 (voir [Score du test](#score-du-test)) | `#/test` |
| Résultats : score global, score par zone, point faible ou profil équilibré, Focus de mobilité (2 priorités en %), projection, partage d'image | `#/score` |
| Favoris, protocoles personnels (créer, éditer, dupliquer, partager ; « le partage crée une copie ») | `#/library?tab=perso`, `#/pick/:id`, `#/import?d=…` |
| Temps de mobilisation hebdo / mensuel / annuel, répartition par zone, médailles (1 h → 1000 h), ouvert depuis le tableau de bord | `#/progress` |
| Challenge sur 30 jours (« Combien d'heures… »), trophées de bronze à diamant noir, annulation confirmée | `#/challenge` |
| Rappels : jours, heure, suppression | `#/reminders` |

## Limites PWA constatées

Elles sont aussi détectées en direct dans l'app, à l'écran `#/pwa`.

- **Test de mobilité** : le test actuel est un questionnaire, il n'utilise pas les
  capteurs. Une mesure par `DeviceOrientationEvent` reste possible, mais iOS exige
  une permission après un geste de l'utilisateur et la boussole absolue dépend de
  l'appareil.
- **Rappels** : sans serveur de push, aucune notification programmée ne se déclenche
  app fermée. Il n'existe pas d'équivalent web aux alarmes exactes. Sur iOS, les
  notifications exigent une PWA installée.
- **Lecteur** : Wake Lock OK. `navigator.vibrate` est absent sur iOS. La synthèse
  vocale est OK.
- **Absents** : achats intégrés, Apple Santé / Health Connect, apps montre, Cast.
  Le stockage local peut être purgé (iOS : après 7 jours sans visite).
- **Hors-ligne** : complet après la première visite (service worker, stratégie
  stale-while-revalidate).

## Choix de modélisation (non issus de l'app)

Le **catalogue** (115 exercices, 26 zones, 4 outils, 3 catégories, 134 mouvements) suit
le modèle de données de l'APK 2.0.5, avec des noms et des consignes réécrits ; les zones
sollicitées par chaque mouvement sont notre estimation (détails : RESEARCH.md, section 7).

Les règles de score du test (angles mesurés → %), la projection à 30 jours et
l'algorithme de sélection des exercices sont des **inventions plausibles**. Ils ne
reproduisent pas les algorithmes d'origine, qui n'ont pas été analysés.

Analyse détaillée du choix des exercices et des anciennes versions : [RESEARCH.md](RESEARCH.md).

## Score du test

Calculé sur l'appareil par `js/score.js`. Tests : `node --test experiments/mobility-pwa/tests/score.test.mjs`.

**Observé dans l'APK 2.0.5** (bundle JS en clair, modules 1076 et 1077) : 10 questions,
leur zone, le côté (gauche et droite pour 5 d'entre elles), le coefficient, les points
de chaque réponse et le maximum par zone (épaules 18, overhead 18, hanches 20, chaîne
postérieure 16, chevilles 4, soit 76). Score d'une zone = somme des points × coefficient,
les deux côtés s'additionnant. Ces maxima se retrouvent exactement à partir des
questions.

**Déduit** : l'app 2.0.5 envoyait les réponses au serveur (`POST /results/v2`), qui
renvoyait les pourcentages et le point faible. Ces règles ne sont pas dans l'APK.
Flowmo prend :
- pourcentage d'une zone = points / maximum ;
- score global = total des points / 76. Les chevilles pèsent donc peu (4 points sur 76) ;
- point faible = la zone au plus faible pourcentage, ou « Équilibré » si l'écart entre
  la meilleure et la moins bonne zone est inférieur à 10 points ;
- priorités du moteur = exigence des sports principaux × (0,4 + manque de mobilité),
  ramenées à 100 %. Le thorax, que le test ne mesure pas, reçoit le manque moyen des
  zones testées.

Les intitulés, consignes et libellés de réponses sont réécrits. L'app d'origine
illustrait chaque réponse par une photo, que Flowmo n'a pas.
