// Weekly mobility program (the « Programme » tab).
//
// The original app (5.x) added a tab that builds a week of protocols from a
// short configuration: main and secondary goal, days available at home, a
// commitment level (light / standard / pro) and the training days of each main
// sport. The week lists, day by day, the protocols to do, their duration, which
// ones are mandatory, the rest days and a lighter « deload » week. The rules that
// fill the week ran on the server and are not in the package: the ones below are ours.

import { GOALS, sportById, CLASSIC_FLOWS } from "./data.js";

export const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export const LEVELS = {
  light: { label: "Léger", homeMin: 8, minHomeDays: 2, sub: "Quelques minutes, 2 jours par semaine au minimum" },
  standard: { label: "Standard", homeMin: 15, minHomeDays: 3, sub: "Un vrai rendez-vous, 3 jours par semaine au minimum" },
  pro: { label: "Pro", homeMin: 22, minHomeDays: 4, sub: "Pour progresser vite, 4 jours par semaine au minimum" },
};

// Protocol types a day can hold, and where each one opens in the app.
export const TYPES = {
  daily: { label: "Flow personnalisé", route: () => "/flow" },
  perzone: { label: "Par zones du corps", route: () => "/build/zones" },
  essentials: { label: "Essentiels", route: (it) => `/essentials/${it.sport}` },
  sleep: { label: "Sommeil", route: () => "/protocol/classic-sommeil" },
  morning: { label: "Réveil", route: () => "/protocol/classic-matin" },
  lowerback: { label: "Bas du dos", route: () => "/protocol/classic-basdos" },
  rotation: { label: "Rotation", route: () => "/protocol/classic-rotation" },
  activate: { label: "Activation", route: (it) => `/build/activate${it.sport ? `?sport=${it.sport}` : ""}` },
  recover: { label: "Récupération", route: (it) => `/build/recover${it.sport ? `?sport=${it.sport}` : ""}` },
};

// Extra home protocol suggested by each goal, on top of the personalized flow.
const GOAL_EXTRA = {
  mobilite: "perzone",
  perf: "essentials",
  blessures: "lowerback",
  recup: "sleep",
  corps: "rotation",
  regularite: "morning",
  bienetre: "sleep",
};

const CLASSIC_MIN = Object.fromEntries(CLASSIC_FLOWS.map((f) => [f.id, f.ids.length]));

export function defaultConfig(profile) {
  const goals = profile.goals.filter((g) => GOAL_EXTRA[g]);
  const main = profile.mainSports.length ? profile.mainSports : profile.sports.slice(0, 2);
  return {
    goal1: goals[0] ?? "mobilite",
    goal2: goals[1] ?? null,
    homeDays: [0, 2, 4],
    level: "standard",
    training: Object.fromEntries(main.map((id) => [id, []])),
  };
}

export function configErrors(c) {
  const errs = [];
  if (!c.goal1) errs.push("Choisissez un objectif principal.");
  const min = LEVELS[c.level].minHomeDays;
  if (c.homeDays.length < min) errs.push(`Sélectionnez au moins ${min} jours à la maison pour le niveau ${LEVELS[c.level].label}.`);
  return errs;
}

// Monday of the week containing `date`, at 00:00 local time.
export function weekStart(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/**
 * Build one week. `weekIndex` counts the weeks since the program was generated:
 * every 4th week is a deload week (shorter home flows, no extra protocol).
 * Returns 7 days: { day, items: [{ type, minutes, mandatory, sport? }], rest }.
 */
export function generateWeek(c, { weekIndex = 0 } = {}) {
  const level = LEVELS[c.level] ?? LEVELS.standard;
  const deload = weekIndex % 4 === 3;
  const homeMin = deload ? Math.max(8, level.homeMin - 7) : level.homeMin;
  const sports = Object.keys(c.training ?? {});
  const extras = [GOAL_EXTRA[c.goal1], c.goal2 && GOAL_EXTRA[c.goal2]].filter(Boolean);
  let homeCount = 0;
  const days = DAYS.map((day, i) => {
    const items = [];
    const trainSports = sports.filter((s) => c.training[s].includes(i));
    for (const sport of trainSports) {
      items.push({ type: "activate", minutes: 10, mandatory: true, sport });
      items.push({ type: "recover", minutes: deload ? 8 : 12, mandatory: !deload && trainSports.length === 1, sport });
    }
    if (c.homeDays.includes(i)) {
      // The personalized flow is the backbone of every home day.
      items.push({ type: "daily", minutes: homeMin, mandatory: true });
      // One extra protocol every other home day, alternating between the goals.
      if (!deload && extras.length && homeCount % 2 === 1) {
        const type = extras[Math.floor(homeCount / 2) % extras.length];
        const it = { type, minutes: extraMinutes(type, level), mandatory: false };
        if (type === "essentials") {
          if (!sports.length) it.type = "perzone";
          else it.sport = sports[Math.floor(homeCount / 2) % sports.length];
        }
        items.push(it);
      }
      homeCount++;
    }
    return { day, index: i, items, rest: !items.length };
  });
  return { deload, days };
}

function extraMinutes(type, level) {
  const classic = { sleep: "sommeil", morning: "matin", lowerback: "basdos", rotation: "rotation" }[type];
  if (classic) return CLASSIC_MIN[classic] ?? 8;
  return Math.min(15, level.homeMin);
}

export const goalLabel = (id) => GOALS.find((g) => g.id === id)?.label ?? "—";
export const sportLabel = (id) => sportById(id)?.label ?? id;

export function itemTitle(it) {
  if (it.type === "essentials") return `Essentiels · ${sportLabel(it.sport)}`;
  if ((it.type === "activate" || it.type === "recover") && it.sport) return `${TYPES[it.type].label} · ${sportLabel(it.sport)}`;
  return TYPES[it.type].label;
}
