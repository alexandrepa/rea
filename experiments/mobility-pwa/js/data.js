// Static domain data for the Flowmo study app.
// All names and instructions are original wording written for this study.

export const ZONES = {
  cou: { label: "Cou", focus: "thorax" },
  epaules: { label: "Épaules", focus: "epaules" },
  poignets: { label: "Poignets", focus: "overhead" },
  thorax: { label: "Thorax", focus: "thorax" },
  basdos: { label: "Bas du dos", focus: "chaine" },
  hanches: { label: "Hanches", focus: "hanches" },
  fessiers: { label: "Fessiers", focus: "hanches" },
  adducteurs: { label: "Adducteurs", focus: "hanches" },
  ischios: { label: "Ischios", focus: "chaine" },
  quadris: { label: "Quadriceps", focus: "hanches" },
  genoux: { label: "Genoux", focus: "chevilles" },
  mollets: { label: "Mollets", focus: "chevilles" },
  chevilles: { label: "Chevilles", focus: "chevilles" },
};

export const ZONE_SHORTCUTS = [
  { id: "haut", label: "Haut du corps", zones: ["cou", "epaules", "poignets", "thorax"] },
  { id: "bas", label: "Bas du corps", zones: ["hanches", "fessiers", "adducteurs", "ischios", "quadris", "genoux", "mollets", "chevilles"] },
  { id: "tronc", label: "Tronc", zones: ["thorax", "basdos", "hanches"] },
  { id: "tout", label: "Tout le corps", zones: ["cou", "epaules", "thorax", "basdos", "hanches", "ischios", "quadris", "mollets", "chevilles"] },
];

// The six focus areas of the engine. The mobility test measures five of them (not the thorax).
export const FOCUS = {
  chevilles: { label: "Chevilles", short: "Chev." },
  hanches: { label: "Hanches", short: "Hanch." },
  chaine: { label: "Chaîne postérieure", short: "Chaîne" },
  epaules: { label: "Épaules", short: "Épaul." },
  overhead: { label: "Bras au-dessus de la tête", short: "Overh." },
  thorax: { label: "Rotation du thorax", short: "Thorax" },
};

export const EQUIPMENT = {
  band: { label: "Élastique", icon: "〰" },
  stick: { label: "Bâton / manche", icon: "│" },
  roller: { label: "Rouleau de massage", icon: "◍" },
  ball: { label: "Balle de massage", icon: "●" },
  box: { label: "Banc / box", icon: "▭" },
  kb: { label: "Kettlebell", icon: "♁" },
  wall: { label: "Mur", icon: "▮" },
};

export const GOALS = [
  { id: "mobilite", label: "Améliorer ma mobilité et ma souplesse" },
  { id: "perf", label: "Être plus performant dans mes sports" },
  { id: "blessures", label: "Réduire mes risques de blessure" },
  { id: "recup", label: "Mieux récupérer" },
  { id: "corps", label: "Me sentir mieux dans mon corps" },
  { id: "regularite", label: "Être régulier dans mon travail de mobilité" },
  { id: "bienetre", label: "Améliorer mon bien-être global" },
];

// Demand of each sport on the six focus areas (0..3).
export const SPORTS = [
  ["crosstraining", "Cross-training", { chevilles: 3, hanches: 3, chaine: 3, epaules: 2, overhead: 3, thorax: 2 }],
  ["halterophilie", "Haltérophilie", { chevilles: 3, hanches: 3, chaine: 2, epaules: 2, overhead: 3, thorax: 1 }],
  ["musculation", "Musculation", { chevilles: 1, hanches: 2, chaine: 2, epaules: 3, overhead: 2, thorax: 2 }],
  ["course", "Course à pied", { chevilles: 3, hanches: 3, chaine: 3, epaules: 0, overhead: 0, thorax: 1 }],
  ["trail", "Trail", { chevilles: 3, hanches: 3, chaine: 3, epaules: 0, overhead: 0, thorax: 1 }],
  ["velo", "Cyclisme", { chevilles: 1, hanches: 3, chaine: 3, epaules: 1, overhead: 0, thorax: 2 }],
  ["natation", "Natation", { chevilles: 2, hanches: 1, chaine: 1, epaules: 3, overhead: 3, thorax: 3 }],
  ["triathlon", "Triathlon", { chevilles: 3, hanches: 3, chaine: 3, epaules: 2, overhead: 2, thorax: 2 }],
  ["escalade", "Escalade", { chevilles: 1, hanches: 3, chaine: 2, epaules: 3, overhead: 3, thorax: 2 }],
  ["yoga", "Yoga", { chevilles: 2, hanches: 3, chaine: 3, epaules: 2, overhead: 2, thorax: 2 }],
  ["football", "Football", { chevilles: 3, hanches: 3, chaine: 3, epaules: 0, overhead: 0, thorax: 1 }],
  ["rugby", "Rugby", { chevilles: 2, hanches: 3, chaine: 2, epaules: 3, overhead: 1, thorax: 2 }],
  ["basket", "Basketball", { chevilles: 3, hanches: 2, chaine: 2, epaules: 1, overhead: 2, thorax: 1 }],
  ["handball", "Handball", { chevilles: 2, hanches: 2, chaine: 1, epaules: 3, overhead: 3, thorax: 3 }],
  ["volley", "Volley-ball", { chevilles: 3, hanches: 2, chaine: 1, epaules: 3, overhead: 3, thorax: 2 }],
  ["tennis", "Tennis", { chevilles: 2, hanches: 2, chaine: 1, epaules: 3, overhead: 2, thorax: 3 }],
  ["padel", "Padel", { chevilles: 2, hanches: 2, chaine: 1, epaules: 3, overhead: 2, thorax: 3 }],
  ["golf", "Golf", { chevilles: 1, hanches: 3, chaine: 2, epaules: 2, overhead: 0, thorax: 3 }],
  ["ski", "Ski", { chevilles: 3, hanches: 3, chaine: 2, epaules: 0, overhead: 0, thorax: 2 }],
  ["surf", "Surf", { chevilles: 2, hanches: 2, chaine: 2, epaules: 3, overhead: 2, thorax: 3 }],
  ["boxe", "Boxe", { chevilles: 2, hanches: 2, chaine: 1, epaules: 3, overhead: 1, thorax: 3 }],
  ["artsmartiaux", "Arts martiaux", { chevilles: 2, hanches: 3, chaine: 3, epaules: 2, overhead: 1, thorax: 2 }],
  ["danse", "Danse", { chevilles: 3, hanches: 3, chaine: 3, epaules: 2, overhead: 2, thorax: 2 }],
  ["gym", "Gymnastique", { chevilles: 2, hanches: 3, chaine: 3, epaules: 3, overhead: 3, thorax: 2 }],
  ["aviron", "Aviron", { chevilles: 2, hanches: 3, chaine: 3, epaules: 2, overhead: 0, thorax: 2 }],
  ["randonnee", "Randonnée", { chevilles: 2, hanches: 2, chaine: 2, epaules: 0, overhead: 0, thorax: 0 }],
  ["pilates", "Pilates", { chevilles: 1, hanches: 2, chaine: 3, epaules: 1, overhead: 1, thorax: 2 }],
  ["hockey", "Hockey", { chevilles: 2, hanches: 3, chaine: 2, epaules: 1, overhead: 0, thorax: 3 }],
  ["badminton", "Badminton", { chevilles: 2, hanches: 2, chaine: 1, epaules: 3, overhead: 3, thorax: 2 }],
  ["fitnessrace", "Course fitness (stations)", { chevilles: 3, hanches: 3, chaine: 3, epaules: 2, overhead: 1, thorax: 1 }],
].map(([id, label, demand]) => ({ id, label, demand }));

export const sportById = (id) => SPORTS.find((s) => s.id === id);

// Workout movements used by the "Activation" builder step.
export const MOVEMENTS = [
  ["squat", "Squat", ["hanches", "chevilles", "quadris", "fessiers"]],
  ["deadlift", "Soulevé de terre", ["ischios", "basdos", "fessiers"]],
  ["press", "Développé au-dessus de la tête", ["epaules", "thorax", "poignets"]],
  ["snatch", "Arraché", ["epaules", "poignets", "hanches", "chevilles"]],
  ["clean", "Épaulé", ["poignets", "hanches", "chevilles"]],
  ["pullup", "Traction", ["epaules", "thorax"]],
  ["pushup", "Pompes", ["epaules", "poignets"]],
  ["lunge", "Fentes", ["hanches", "quadris", "chevilles"]],
  ["run", "Course", ["mollets", "chevilles", "ischios", "hanches"]],
  ["row", "Rameur", ["hanches", "basdos", "ischios"]],
  ["bike", "Vélo", ["hanches", "quadris"]],
  ["jump", "Sauts / pliométrie", ["chevilles", "mollets", "genoux"]],
  ["wallball", "Lancer de médecine-ball", ["hanches", "epaules", "chevilles"]],
  ["swing", "Swing kettlebell", ["ischios", "fessiers", "basdos"]],
  ["throw", "Lancer / frappe", ["epaules", "thorax"]],
].map(([id, label, zones]) => ({ id, label, zones }));

// [id, name, kind, zones, equipment|null, seconds, eachSide, level, steps]
// kind: mob = étirement/mobilité, act = activation, mas = auto-massage
const RAW = [
  ["pigeon", "Pigeon au sol", "mob", ["hanches", "fessiers"], null, 60, true, 1, ["Jambe avant pliée devant vous, tibia en travers", "Jambe arrière allongée, hanches face au sol", "Descendez le buste vers l'avant en gardant le dos long"]],
  ["9090", "Assise 90/90", "mob", ["hanches", "fessiers", "adducteurs"], null, 60, true, 2, ["Assis, les deux genoux pliés à 90°", "Redressez le buste au-dessus de la jambe avant", "Penchez-vous légèrement vers l'avant en expirant"]],
  ["9090switch", "Bascules 90/90", "act", ["hanches"], null, 45, false, 3, ["Assis en 90/90, mains derrière vous", "Basculez les deux genoux de l'autre côté", "Gardez le buste haut, mouvement contrôlé"]],
  ["couch", "Étirement du canapé", "mob", ["quadris", "hanches"], "wall", 60, true, 2, ["Genou arrière contre le mur, tibia vertical", "Pied avant au sol, genou à 90°", "Serrez le fessier et redressez le buste"]],
  ["lowlunge", "Fente basse", "mob", ["hanches", "quadris"], null, 45, true, 1, ["Genou arrière au sol, pied avant loin devant", "Poussez le bassin vers l'avant et le bas", "Bras au-dessus de la tête pour intensifier"]],
  ["worldgreatest", "Fente avec rotation", "act", ["hanches", "thorax", "ischios"], null, 45, true, 3, ["En fente, main opposée au sol", "Ouvrez l'autre bras vers le plafond", "Suivez la main du regard puis revenez"]],
  ["frog", "Grenouille", "mob", ["adducteurs", "hanches"], null, 60, false, 2, ["À quatre pattes, genoux écartés au maximum", "Pieds dans l'alignement des genoux", "Reculez lentement le bassin vers les talons"]],
  ["cossack", "Squat latéral", "act", ["adducteurs", "hanches", "chevilles"], null, 45, false, 3, ["Pieds très écartés", "Descendez sur une jambe, l'autre tendue", "Alternez de chaque côté sans vous relever"]],
  ["deepsquat", "Squat profond tenu", "mob", ["hanches", "chevilles", "basdos"], null, 60, false, 1, ["Pieds largeur d'épaules, descendez au plus bas", "Coudes à l'intérieur des genoux", "Poussez les genoux vers l'extérieur, buste droit"]],
  ["squatpry", "Squat profond actif", "act", ["hanches", "chevilles"], "kb", 45, false, 2, ["Tenez la kettlebell contre la poitrine", "Descendez en squat profond", "Bougez doucement d'un côté à l'autre"]],
  ["hamstringfold", "Flexion avant debout", "mob", ["ischios", "basdos", "mollets"], null, 45, false, 1, ["Debout, pieds joints", "Enroulez le dos vers l'avant", "Relâchez la tête et les bras"]],
  ["pike", "Pince assise", "mob", ["ischios", "basdos"], null, 60, false, 2, ["Assis, jambes tendues devant vous", "Penchez le buste depuis les hanches", "Cherchez à allonger le dos plutôt qu'à arrondir"]],
  ["singleleghinge", "Charnière sur une jambe", "act", ["ischios", "fessiers"], null, 45, true, 3, ["Debout sur une jambe", "Basculez le buste en avant, jambe libre vers l'arrière", "Revenez en serrant le fessier"]],
  ["bandham", "Ischios à l'élastique", "mob", ["ischios", "mollets"], "band", 60, true, 1, ["Allongé sur le dos, élastique sous le pied", "Montez la jambe tendue vers le plafond", "Tirez doucement, l'autre jambe reste au sol"]],
  ["jeffcurl", "Enroulement lesté", "act", ["basdos", "ischios"], "kb", 45, false, 3, ["Debout sur une box, kettlebell en main", "Enroulez la colonne vertèbre par vertèbre", "Déroulez lentement pour remonter"]],
  ["catcow", "Chat-vache", "act", ["basdos", "thorax"], null, 45, false, 1, ["À quatre pattes", "Creusez le dos en inspirant", "Arrondissez en expirant, lentement"]],
  ["childpose", "Posture de l'enfant", "mob", ["basdos", "epaules"], null, 60, false, 1, ["Genoux au sol, fesses sur les talons", "Bras tendus loin devant", "Respirez dans le bas du dos"]],
  ["cobra", "Cobra", "mob", ["basdos", "thorax"], null, 45, false, 1, ["Allongé sur le ventre, mains sous les épaules", "Poussez pour lever le buste", "Bassin au sol, épaules basses"]],
  ["openbook", "Livre ouvert", "mob", ["thorax", "epaules"], null, 45, true, 1, ["Allongé sur le côté, genoux pliés", "Ouvrez le bras du dessus vers l'autre côté", "Le regard suit la main, genoux collés"]],
  ["threadneedle", "Passage d'aiguille", "act", ["thorax", "epaules"], null, 45, true, 2, ["À quatre pattes", "Glissez un bras sous le corps", "Puis ouvrez-le vers le plafond"]],
  ["seatedrot", "Rotation assise au bâton", "act", ["thorax"], "stick", 45, false, 2, ["Assis, bâton sur les épaules", "Tournez le buste d'un côté puis de l'autre", "Bassin immobile"]],
  ["thoracicroll", "Massage du haut du dos", "mas", ["thorax"], "roller", 60, false, 1, ["Rouleau sous le haut du dos", "Mains derrière la tête", "Roulez lentement entre les omoplates"]],
  ["wallangel", "Anges au mur", "act", ["epaules", "thorax"], "wall", 45, false, 2, ["Dos, tête et bras contre le mur", "Montez et descendez les bras", "Gardez le contact avec le mur"]],
  ["passthrough", "Passages d'épaules", "act", ["epaules", "overhead"], "stick", 45, false, 2, ["Bâton tenu large devant vous", "Passez-le au-dessus de la tête jusque derrière", "Revenez, bras tendus"]],
  ["sleeper", "Rotation interne d'épaule", "mob", ["epaules"], null, 45, true, 2, ["Allongé sur le côté, bras du dessous à 90°", "Avec l'autre main, poussez le poignet vers le sol", "Sans forcer, épaule collée au sol"]],
  ["doorpec", "Pectoraux à l'encadrement", "mob", ["epaules", "thorax"], "wall", 45, true, 1, ["Avant-bras contre le montant, coude à hauteur d'épaule", "Avancez d'un pas", "Tournez légèrement le buste à l'opposé"]],
  ["latstretch", "Grand dorsal sur banc", "mob", ["epaules", "thorax"], "box", 60, false, 2, ["À genoux, coudes posés sur le banc", "Mains jointes derrière la tête", "Descendez la poitrine vers le sol"]],
  ["bandlat", "Dorsal à l'élastique", "mob", ["epaules", "overhead"], "band", 45, true, 2, ["Élastique accroché en hauteur, autour du poignet", "Reculez et poussez les hanches en arrière", "Laissez le bras s'allonger"]],
  ["wallslide", "Glissés au mur", "act", ["overhead", "epaules"], "wall", 45, false, 2, ["Face au mur, avant-bras contre le mur", "Glissez vers le haut", "Décollez légèrement en haut, redescendez"]],
  ["wristrock", "Bascules des poignets", "act", ["poignets"], null, 45, false, 1, ["À quatre pattes, doigts vers l'avant", "Basculez le poids vers l'avant puis l'arrière", "Puis doigts vers les genoux"]],
  ["wriststretch", "Étirement des avant-bras", "mob", ["poignets"], null, 45, true, 1, ["Bras tendu, paume vers le haut", "Tirez doucement les doigts vers le bas", "Puis paume vers le bas"]],
  ["neckside", "Inclinaison du cou", "mob", ["cou"], null, 30, true, 1, ["Assis droit", "Inclinez l'oreille vers l'épaule", "Épaule opposée basse"]],
  ["chintuck", "Rentré de menton", "act", ["cou"], null, 30, false, 1, ["Assis ou debout, regard droit", "Reculez le menton sans baisser la tête", "Tenez 2 secondes, relâchez"]],
  ["kneewall", "Genou au mur", "act", ["chevilles", "mollets"], "wall", 45, true, 1, ["Face au mur, pied à quelques centimètres", "Avancez le genou vers le mur", "Talon au sol en permanence"]],
  ["calfwall", "Mollet au mur", "mob", ["mollets"], "wall", 45, true, 1, ["Mains au mur, une jambe tendue derrière", "Talon arrière au sol", "Avancez le bassin"]],
  ["ankleband", "Cheville à l'élastique", "act", ["chevilles"], "band", 45, true, 2, ["Élastique autour de la cheville, tiré vers l'arrière", "En fente, avancez le genou", "Gardez le talon au sol"]],
  ["ankleheelsit", "Assis sur les talons", "mob", ["chevilles", "quadris"], null, 45, false, 1, ["À genoux, dessus des pieds au sol", "Asseyez-vous sur les talons", "Penchez-vous en arrière si possible"]],
  ["calfraise", "Montées sur pointes", "act", ["mollets", "chevilles"], "box", 45, false, 2, ["Avant-pied sur une marche", "Descendez le talon lentement", "Montez sur la pointe"]],
  ["tibialisraise", "Relevés de pointe", "act", ["chevilles", "genoux"], "wall", 45, false, 2, ["Dos au mur, pieds avancés", "Relevez les pointes de pied", "Redescendez lentement"]],
  ["glutebridge", "Pont fessier", "act", ["fessiers", "basdos"], null, 45, false, 1, ["Allongé, genoux pliés", "Montez le bassin", "Serrez les fessiers en haut"]],
  ["clamshell", "Coquillage à l'élastique", "act", ["fessiers", "hanches"], "band", 45, true, 1, ["Allongé sur le côté, élastique aux genoux", "Ouvrez le genou du dessus", "Pieds collés"]],
  ["butterfly", "Papillon", "mob", ["adducteurs"], null, 45, false, 1, ["Assis, plantes des pieds jointes", "Laissez descendre les genoux", "Penchez légèrement le buste"]],
  ["rollquad", "Massage des quadriceps", "mas", ["quadris"], "roller", 60, true, 1, ["Allongé sur le ventre, rouleau sous la cuisse", "Roulez de la hanche au genou", "Pause sur les points sensibles"]],
  ["rollham", "Massage des ischios", "mas", ["ischios"], "roller", 60, true, 1, ["Assis, rouleau sous l'arrière de la cuisse", "Roulez lentement", "Tournez la jambe vers l'intérieur et l'extérieur"]],
  ["rollcalf", "Massage des mollets", "mas", ["mollets"], "roller", 60, true, 1, ["Rouleau sous le mollet, autre jambe croisée", "Soulevez le bassin", "Roulez de la cheville au genou"]],
  ["rolladd", "Massage des adducteurs", "mas", ["adducteurs"], "roller", 60, true, 1, ["Sur le ventre, jambe pliée sur le côté", "Rouleau sous l'intérieur de la cuisse", "Roulez lentement"]],
  ["ballglute", "Massage des fessiers à la balle", "mas", ["fessiers", "hanches"], "ball", 60, true, 1, ["Assis sur la balle, cheville sur le genou opposé", "Cherchez les points sensibles", "Petits cercles lents"]],
  ["ballfoot", "Massage de la voûte plantaire", "mas", ["chevilles"], "ball", 45, true, 1, ["Debout, balle sous le pied", "Roulez du talon aux orteils", "Pression progressive"]],
  ["ballshoulder", "Massage de l'épaule à la balle", "mas", ["epaules"], "ball", 60, true, 1, ["Balle entre l'épaule et le mur", "Faites rouler en vous déplaçant", "Bras relâché"]],
  ["ballpec", "Massage des pectoraux à la balle", "mas", ["epaules", "thorax"], "ball", 45, true, 1, ["Balle sous la clavicule contre le mur", "Petits mouvements circulaires", "Respirez lentement"]],
  ["rolllat", "Massage du grand dorsal", "mas", ["epaules"], "roller", 60, true, 1, ["Allongé sur le côté, rouleau sous l'aisselle", "Bras tendu au-dessus de la tête", "Roulez vers la taille"]],
  ["ballback", "Massage du bas du dos", "mas", ["basdos"], "ball", 60, false, 1, ["Allongé, balle à côté de la colonne", "Genoux pliés", "Roulez doucement le long des lombaires"]],
  ["supinetwist", "Torsion allongée", "mob", ["basdos", "thorax", "fessiers"], null, 45, true, 1, ["Allongé sur le dos", "Ramenez un genou de l'autre côté", "Épaules au sol, regard opposé"]],
  ["happybaby", "Bébé heureux", "mob", ["hanches", "adducteurs", "basdos"], null, 45, false, 1, ["Sur le dos, attrapez vos pieds", "Genoux vers les aisselles", "Bercez doucement"]],
  ["legsupwall", "Jambes au mur", "mob", ["ischios", "basdos"], "wall", 90, false, 1, ["Allongé, jambes contre le mur", "Bras relâchés", "Respiration lente et profonde"]],
  ["breathing", "Respiration ventrale", "mob", ["thorax"], null, 60, false, 1, ["Allongé, une main sur le ventre", "Inspirez 4 s en gonflant le ventre", "Expirez 6 s"]],
  ["sunsalute", "Salutation dynamique", "act", ["ischios", "thorax", "epaules"], null, 60, false, 3, ["Bras au ciel, puis flexion avant", "Planche, cobra, chien tête en bas", "Remontez et recommencez"]],
  ["downdog", "Chien tête en bas", "mob", ["ischios", "mollets", "epaules"], null, 45, false, 1, ["Mains et pieds au sol, bassin haut", "Poussez le sol loin de vous", "Pédalez doucement avec les talons"]],
  ["armcircles", "Cercles de bras", "act", ["epaules"], null, 30, false, 2, ["Debout, bras tendus sur les côtés", "Petits cercles qui grandissent", "Changez de sens à mi-temps"]],
  ["legswing", "Balancés de jambe", "act", ["hanches", "ischios"], "wall", 45, true, 3, ["Une main au mur", "Balancez la jambe d'avant en arrière", "Amplitude progressive"]],
  ["hipcar", "Cercles de hanche", "act", ["hanches"], null, 45, true, 2, ["À quatre pattes", "Dessinez un grand cercle avec le genou", "Le reste du corps immobile"]],
];

export const EXERCISES = RAW.map(([id, name, kind, zones, equip, sec, side, lvl, steps]) => ({ id, name, kind, zones, equip, sec, side, lvl, steps }));
export const exById = (id) => EXERCISES.find((e) => e.id === id);

export const KIND_LABEL = { mob: "Mobilité", act: "Activation", mas: "Auto-massage" };
export const INTENSITIES = [
  { id: 1, label: "Calme", hint: "Mouvements lents, postures tenues" },
  { id: 2, label: "Standard", hint: "Équilibre entre maintien et mouvement" },
  { id: 3, label: "Dynamique", hint: "Mouvements actifs, rythme soutenu" },
];
export const DURATIONS = [5, 10, 15, 20, 30];

// Fixed themed flows ("flows classiques").
export const CLASSIC_FLOWS = [
  { id: "matin", title: "Réveil du matin", sub: "Démarrez la journée en douceur", hue: 34, ids: ["catcow", "sunsalute", "lowlunge", "openbook", "hamstringfold", "armcircles", "deepsquat"] },
  { id: "bureau", title: "Pause bureau", sub: "Contre la position assise", hue: 205, ids: ["chintuck", "neckside", "doorpec", "seatedrot", "lowlunge", "wriststretch", "hamstringfold"] },
  { id: "basdos", title: "Bien-être du bas du dos", sub: "Relâcher les lombaires", hue: 160, ids: ["catcow", "childpose", "supinetwist", "glutebridge", "happybaby", "cobra", "pigeon"] },
  { id: "rotation", title: "Rotation", sub: "Retrouver l'amplitude de rotation", hue: 265, ids: ["openbook", "threadneedle", "seatedrot", "worldgreatest", "supinetwist", "9090"] },
  { id: "sommeil", title: "Avant de dormir", sub: "Préparer un sommeil réparateur", hue: 240, ids: ["breathing", "childpose", "butterfly", "supinetwist", "happybaby", "legsupwall"] },
  { id: "voyage", title: "Après un voyage", sub: "Délier le corps après le transport", hue: 12, ids: ["calfwall", "lowlunge", "hamstringfold", "openbook", "neckside", "deepsquat", "catcow"] },
];

// Mobility test (self-assessment), reconstructed from the 2.0.5 Android bundle.
// Observed in the bundle: question ids, zone ("archetype"), unilateral flag,
// coefficient, points of each answer and the max score of each zone.
// Names, instructions and answer labels are rewritten for this study.
// A zone score is the sum of points x coeff; a unilateral question adds the
// points of the left and right sides.
export const ARCHETYPES = {
  shoulders: { focus: "epaules", label: "Épaules", scoreMax: 18 },
  overhead: { focus: "overhead", label: "Bras au-dessus de la tête", scoreMax: 18 },
  hips: { focus: "hanches", label: "Hanches", scoreMax: 20 },
  postchain: { focus: "chaine", label: "Chaîne postérieure", scoreMax: 16 },
  ankles: { focus: "chevilles", label: "Chevilles", scoreMax: 4 },
};

const answers = (points, labels) => points.map((p, i) => ({ points: p, label: labels[i] }));

export const MOBILITY_TEST = [
  { id: "232320648", archetype: "shoulders", unilateral: true, coeff: 3, name: "Rotation d'épaule sur le côté",
    steps: ["Allongez-vous sur le côté testé, l'épaule bien en appui au sol.", "Bras à 90° du buste, coude plié à 90°.", "Laissez l'avant-bras basculer vers le sol sans que l'épaule ne quitte sa place."],
    goal: "Main et poignet posés à plat au sol.",
    answers: answers([0, 0.5, 1, 1.5], ["Avant-bras vertical (0°)", "Environ 30°", "Le bout des doigts touche le sol", "Main à plat au sol"]) },
  { id: "232320710", archetype: "shoulders", coeff: 3, name: "Chandelier contre le mur",
    steps: ["Dos, nuque et bas du dos collés au mur, genoux fléchis, pieds à plat.", "Bras écartés et coudes pliés à 90°, coudes contre le mur.", "Basculez les avant-bras vers l'arrière sans décoller épaules ni coudes."],
    goal: "Dos des mains et poignets à plat contre le mur.",
    answers: answers([0, 1, 2, 3], ["Avant-bras vertical (0°)", "Environ 45°", "Le bout des doigts touche le mur", "Mains et poignets contre le mur"]) },
  { id: "232320911", archetype: "overhead", coeff: 3, name: "Bras levés contre le mur",
    steps: ["Dos, nuque et bas du dos collés au mur, genoux fléchis, pieds à plat.", "Bras tendus devant vous, paumes vers le bas.", "Montez les bras tendus jusqu'au mur sans creuser le bas du dos."],
    goal: "Dos des mains et poignets à plat contre le mur.",
    answers: answers([0, 1, 2, 3], ["Bras à l'horizontale (0°)", "Environ 45° de plus", "Le bout des doigts touche le mur", "Mains et poignets contre le mur"]) },
  { id: "232321055", archetype: "overhead", coeff: 3, name: "Squat face au mur",
    steps: ["Face au mur, pieds parallèles, poids sur les talons, poitrine ouverte.", "Bras tendus au-dessus de la tête, largeur d'épaules, paumes vers le mur.", "Descendez en squat complet sans que les mains ou le buste touchent le mur."],
    goal: "Réussir le squat avec les pieds le plus près possible du mur.",
    answers: answers([0, 1, 2, 3], ["Pieds à 15 cm ou plus", "Pieds à 10 cm", "Pieds à 5 cm", "Orteils contre le mur"]) },
  { id: "232320738", archetype: "hips", unilateral: true, coeff: 3, name: "Jambe croisée allongée",
    steps: ["Allongé sur le côté, la jambe du dessous à plat au sol.", "Posez la cheville de la jambe du dessus juste au-dessus du genou du dessous.", "Laissez descendre le genou du dessus sans que le pied ne glisse."],
    goal: "Jambe du dessus entièrement posée sur la jambe du dessous.",
    answers: answers([0, 0.5, 1, 1.5], ["Position impossible", "Genou du dessus loin de la jambe du dessous", "Genou presque posé", "Jambe entièrement posée"]) },
  { id: "232320813", archetype: "hips", unilateral: true, coeff: 3, name: "Genou vers la poitrine",
    steps: ["Allongé sur le dos, tête et jambe opposée bien au sol.", "Attrapez le genou à deux mains, épaules relâchées.", "Tirez-le vers vous et arrêtez-vous avant que l'autre genou ne se lève."],
    goal: "Cuisse en contact avec le buste.",
    answers: answers([0, 0.5, 1, 1.5], ["Cuisse verticale (0°)", "Environ 15° de plus", "Environ 30° de plus", "Cuisse contre le buste"]) },
  { id: "232320853", archetype: "hips", unilateral: true, coeff: 1, name: "Rotation de hanche à genoux",
    steps: ["Bras tendus, buste droit, bassin dans l'axe du buste.", "Le genou sert de pivot : faites tourner le pied vers l'extérieur.", "Le bassin ne bouge pas."],
    goal: "Ouvrir au maximum sans décaler le bassin.",
    answers: answers([0, 0.5, 1], ["Aucun mouvement", "Environ 15°", "30° ou plus"]) },
  { id: "232321013", archetype: "postchain", coeff: 2, name: "Flexion avant dos rond",
    steps: ["Debout, pieds serrés, jambes tendues.", "Enroulez le dos et descendez les mains le plus bas possible.", "Tenez la position basse 5 secondes."],
    goal: "Paumes des mains au sol.",
    answers: answers([0, 1, 2, 3, 4], ["Doigts à mi-tibia", "Doigts aux chevilles", "Bout des doigts au sol", "Dos des doigts au sol", "Paumes au sol"]) },
  { id: "232320678", archetype: "postchain", coeff: 2, name: "Flexion avant dos droit",
    steps: ["Debout, pieds serrés, jambes tendues.", "Penchez-vous en gardant le dos parfaitement droit.", "Tenez la position basse 5 secondes."],
    goal: "Toucher le sol du bout des doigts.",
    answers: answers([0, 1, 2, 3, 4], ["Doigts au-dessus de la rotule", "Doigts sous la rotule", "Doigts à mi-tibia", "Doigts aux chevilles", "Bout des doigts au sol"]) },
  { id: "232320947", archetype: "ankles", unilateral: true, coeff: 2, name: "Genou au mur",
    steps: ["Pied à plat, perpendiculaire au mur.", "Avancez le genou jusqu'au mur, dans l'axe du pied.", "Le talon reste au sol. Reculez le pied tant que le genou touche encore."],
    goal: "Toucher le mur avec le pied le plus loin possible (notation inverse du squat face au mur).",
    answers: answers([0, 0.5, 1], ["Orteils contre le mur", "Pied à 5 cm", "Pied à 10 cm ou plus"]) },
];

export const MEDALS = [1, 5, 10, 15, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000];

export const TROPHY_TIERS = [
  { id: "bronze", label: "Bronze", from: 1, color: "#c98a53" },
  { id: "argent", label: "Argent", from: 5, color: "#c4ccd6" },
  { id: "or", label: "Or", from: 10, color: "#e8c25a" },
  { id: "platine", label: "Platine", from: 15, color: "#8fe3d6" },
  { id: "diamant", label: "Diamant", from: 20, color: "#7fb4ff" },
  { id: "noir", label: "Diamant noir", from: 25, color: "#9a8cff" },
];
export const tierFor = (h) => [...TROPHY_TIERS].reverse().find((t) => h >= t.from) ?? TROPHY_TIERS[0];
