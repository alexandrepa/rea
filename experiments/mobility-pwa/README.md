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

Limite : je n'ai pas décompilé le bytecode Hermes. L'installation d'un décompilateur
tiers a été bloquée par l'environnement. L'enchaînement exact des écrans est donc
**déduit** des clés i18n et des maquettes. Il n'a pas été observé en exécution.

## Cartographie UX (app d'origine → Flowmo)

| Parcours d'origine (clés observées) | Écran Flowmo |
|---|---|
| `onboarding.goalsSelection` → `addSports` → `classifySports` (2 sports principaux) → `equipmentsSelection` → `successOnboarding` | `#/welcome` (6 étapes) |
| Accueil : salutation selon l'heure (`goodMorning/Afternoon/Evening`), flow quotidien, Activation / Récupération, Par zones du corps, Flows classiques (matin, bureau, bas du dos, rotation, sommeil, voyage) | `#/home` |
| Flow quotidien avec durée et intensité « Calme / Standard / Dynamique », adapté aux sports principaux et au Focus de mobilité | `#/daily` |
| `protocolBuilder` : activité → mouvements de l'entraînement → zones (carte du corps + raccourcis) → durée → équipement (modale « équipement requis » pour la Récupération) → récapitulatif | `#/build/activate`, `#/build/recover`, `#/build/zones` |
| Détail d'un protocole : équipement nécessaire, **Démarrer** + **Mélanger**, liste d'exercices avec menu ⋮ | `#/protocol/:id` |
| Lecteur : « Chaque côté », changement de côté, transitions, consignes, PiP | lecteur plein écran (`js/player.js`) |
| Test de mobilité en 6 zones, mesuré par les capteurs du téléphone (rotation, boussole), avec saisie manuelle de secours (`mobilityTest.backup.*`) | `#/test` |
| Résultats : score global, score par zone, Focus de mobilité (2 priorités en %), projection, partage d'image | `#/score` |
| Favoris, protocoles personnels (créer, éditer, dupliquer, partager ; « le partage crée une copie ») | `#/library?tab=perso`, `#/pick/:id`, `#/import?d=…` |
| Temps de mobilisation hebdo / mensuel / annuel, répartition par zone, médailles (1 h → 1000 h) | `#/progress` |
| Challenge sur 30 jours (« Combien d'heures… »), trophées de bronze à diamant noir, annulation confirmée | `#/challenge` |
| Rappels : jours, heure, suppression | `#/reminders` |

## Limites PWA constatées

Elles sont aussi détectées en direct dans l'app, à l'écran `#/pwa`.

- **Test de mobilité** : `DeviceOrientationEvent` fonctionne, mais iOS exige une
  permission explicite après un geste de l'utilisateur. La boussole absolue dépend
  de l'appareil (`deviceorientationabsolute`, `webkitCompassHeading`). Le repli
  manuel est indispensable, comme dans l'app native.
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

Les règles de score du test (angles mesurés → %), la projection à 30 jours et
l'algorithme de sélection des exercices sont des **inventions plausibles**. Ils ne
reproduisent pas les algorithmes d'origine, qui n'ont pas été analysés.

Analyse détaillée du choix des exercices et des anciennes versions : [RESEARCH.md](RESEARCH.md).
