import { EXERCISES, FOCUS, ZONES, TESTS, sportById, exById, MOVEMENTS, CLASSIC_FLOWS, MEDALS } from "./data.js";

// ---------- Persistence (localStorage, single document) ----------
const KEY = "flowmo.v1";
const DEFAULT = () => ({
  profile: { name: "", goals: [], sports: [], mainSports: [], equipment: [], onboarded: false, createdAt: Date.now() },
  tests: [],
  sessions: [],
  favorites: [],
  protocols: [],
  challenge: null,
  trophies: [],
  reminders: [],
  settings: { voice: false, sound: true, haptics: true, prepSec: 5, transitionSec: 5 },
  seen: {},
});

let state;
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    state = parsed && typeof parsed === "object" ? { ...DEFAULT(), ...parsed, settings: { ...DEFAULT().settings, ...parsed.settings } } : DEFAULT();
  } catch {
    state = DEFAULT();
  }
  return state;
}
export const S = () => state;
export function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
export function update(fn) {
  fn(state);
  save();
}
export function resetAll() {
  state = DEFAULT();
  save();
}

export const uid = () => Math.random().toString(36).slice(2, 10);

// ---------- Mobility profile ----------
export const latestTest = () => state.tests.at(-1) ?? null;

export function scoreFromValue(test, value) {
  const t = (value - test.bad) / (test.good - test.bad);
  return Math.round(Math.max(0, Math.min(1, t)) * 100);
}

export function computeTestResult(measures) {
  // measures: { focus: { left?, right?, value? } } raw values
  const scores = {};
  for (const test of TESTS) {
    const m = measures[test.focus];
    if (!m) continue;
    const vals = test.sides ? [m.left, m.right].filter((v) => v != null) : [m.value];
    if (!vals.length) continue;
    const per = vals.map((v) => scoreFromValue(test, v));
    scores[test.focus] = { score: Math.round(per.reduce((a, b) => a + b, 0) / per.length), raw: m, asym: per.length === 2 ? Math.abs(per[0] - per[1]) : 0 };
  }
  const list = Object.values(scores).map((s) => s.score);
  const global = list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
  return { date: Date.now(), scores, global };
}

export function levelLabel(score) {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Très bon";
  if (score >= 55) return "Bon";
  if (score >= 40) return "Moyen";
  return "À travailler";
}

// Priorities = sport demand weighted by lack of mobility.
export function focusPriorities() {
  const t = latestTest();
  const main = state.profile.mainSports.length ? state.profile.mainSports : state.profile.sports.slice(0, 2);
  const out = {};
  for (const f of Object.keys(FOCUS)) {
    const demand = main.reduce((acc, id) => acc + (sportById(id)?.demand[f] ?? 1), 0) || 1;
    const lack = t?.scores[f] ? (100 - t.scores[f].score) / 100 : 0.5;
    out[f] = demand * (0.4 + lack);
  }
  const sum = Object.values(out).reduce((a, b) => a + b, 0);
  for (const f of Object.keys(out)) out[f] = Math.round((out[f] / sum) * 100);
  return out;
}

export function mobilityFocus() {
  const p = focusPriorities();
  return Object.entries(p)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([f]) => f);
}

// ---------- Protocol generation ----------
//
// Rebuilt from the flow observed in the old Android packages (2.0.5 to 4.18.1):
// the app chose a category and a duration, picked the workout movements (not for
// maintenance), and sent them with the mobility test result and the equipment.
// The answer was an ordered list of { exercise, time }. The original selection
// ran on a server and is not in the packages: the scoring below is our own.
//
// Observed rules this engine keeps:
// - Pre-WOD is offered as 10 / 15 min but holds 8 / 12 one-minute slots; the
//   rest of the time is transitions. Post-WOD is 8 / 12 min, Maintenance 8 / 15 / 22.
// - Outside maintenance every exercise lasts 1 min, on each side if unilateral.
// - Post-WOD uses only exercises flagged post-WOD: self-massage and passive
//   stretches, never activation. Pre-WOD may use everything.
// - Pre-WOD and maintenance take the test priorities into account; post-WOD
//   follows the workout movements only.
// - Maintenance rotates through a counter (1..66) so that consecutive sessions differ.
// - A missing piece of equipment is handled with a backup exercise.

export const CATEGORIES = {
  prewod: {
    label: "Pré-WOD",
    durations: [10, 15],
    work: { 10: 8, 15: 12 },
    kinds: ["mas", "mob", "act"],
    order: ["mas", "mob", "act"],
    massageShare: 0.25,
    movements: 1,
    priorities: 0.5,
  },
  postwod: {
    label: "Post-WOD",
    durations: [8, 12],
    work: { 8: 8, 12: 12 },
    kinds: ["mas", "mob"],
    order: ["mas", "mob"],
    massageShare: 0.5,
    movements: 1,
    priorities: 0,
  },
  entretien: {
    label: "Entretien",
    durations: [8, 15, 22],
    hold: { 8: 60, 15: 75, 22: 90 },
    kinds: ["mas", "mob", "act"],
    order: ["mas", "mob", "act"],
    massageShare: 0.3,
    movements: 0,
    priorities: 1,
  },
};

export const MAINTENANCE_ROTATION = 66;
const SLOT = 60;
const COVERED_DECAY = 0.45;
const ZONE_ORDER = Object.keys(ZONES);

// Work time in seconds for a category and a displayed duration.
export function workSeconds(category, minutes) {
  const c = CATEGORIES[category];
  if (c.work) return (c.work[minutes] ?? Math.round(minutes * 0.8)) * 60;
  return minutes * 60;
}

// Seconds per side for one exercise.
function holdFor(category, minutes, ex) {
  const c = CATEGORIES[category];
  if (!c.hold) return SLOT;
  if (ex.kind === "mas") return SLOT;
  return c.hold[minutes] ?? Math.min(90, Math.max(45, Math.round(minutes * 4)));
}

// Post-WOD only keeps calm work: massage and level 1-2 static stretches.
export function allowedIn(category, ex) {
  if (!CATEGORIES[category].kinds.includes(ex.kind)) return false;
  if (category === "postwod" && ex.kind === "mob" && ex.lvl > 2) return false;
  return true;
}

export function hasGear(ex, equipment = [], { noWall = false } = {}) {
  if (!ex.equip) return true;
  if (ex.equip === "wall") return !noWall;
  return equipment.includes(ex.equip);
}

/**
 * Zone weights (0..1) for the exercises to pick.
 * movements: workout movement ids; priorities: { focus: percentage };
 * zones: body zones picked by hand (the "par zones" mode of 4.x).
 */
export function targetWeights({ category, movements = [], priorities = null, zones = [] }) {
  const c = CATEGORIES[category];
  const w = Object.fromEntries(ZONE_ORDER.map((z) => [z, 0]));

  if (zones.length) {
    for (const z of zones) if (z in w) w[z] = 1;
  } else if (c.movements && movements.length) {
    for (const id of movements) for (const z of MOVEMENTS.find((m) => m.id === id)?.zones ?? []) w[z] += 1;
    const max = Math.max(...Object.values(w));
    for (const z of ZONE_ORDER) w[z] /= max || 1;
  }

  const usePrio = c.priorities > 0 || !Object.values(w).some((v) => v > 0);
  if (usePrio) {
    const share = c.priorities > 0 ? c.priorities : 1;
    const p = priorities && Object.keys(priorities).length ? priorities : null;
    const top = p ? Math.max(...Object.values(p)) || 1 : 1;
    for (const z of ZONE_ORDER) {
      const focus = ZONES[z].focus;
      const v = p ? (p[focus] ?? 0) / top : 0.5;
      w[z] += share * v;
    }
  }
  return w;
}

// The backup of an exercise: same kind, no missing gear, most shared zones.
export function backupFor(ex, { category = "entretien", equipment = [], noWall = false, exclude = [] } = {}) {
  let best = null;
  let bestScore = 0;
  for (const e of EXERCISES) {
    if (e.id === ex.id || exclude.includes(e.id)) continue;
    if (!allowedIn(category, e) || !hasGear(e, equipment, { noWall })) continue;
    const shared = e.zones.filter((z) => ex.zones.includes(z)).length;
    if (!shared) continue;
    const s = shared / Math.sqrt(e.zones.length) + (e.kind === ex.kind ? 1 : 0) - Math.abs(e.lvl - ex.lvl) * 0.1 + (!!e.side === !!ex.side ? 0.05 : 0);
    if (s > bestScore) [best, bestScore] = [e, s];
  }
  return best;
}

/**
 * Generate a protocol, like generateProtocolNew in the 4.x app.
 *
 * input: {
 *   category: "prewod" | "postwod" | "entretien",
 *   minutes: displayed duration (10/15, 8/12, 8/15/22),
 *   movements?: workout movement ids (pre/post-WOD),
 *   zones?: body zones chosen by hand, instead of movements,
 *   priorities?: { focus: percentage } from the mobility test,
 *   equipment?: gear the user has; noWall?: avoid wall exercises,
 *   intensity?: 1 calm, 2 standard, 3 dynamic,
 *   counter?: maintenance rotation (1..66), seed?: any number,
 * }
 * returns [{ exercise, time }] in playing order, time in seconds per side.
 */
export function generateProtocolNew(input) {
  const { category, minutes, movements = [], zones = [], priorities = null, equipment = [], noWall = false, intensity = 2 } = input;
  const c = CATEGORIES[category];
  if (!c) throw new Error(`Unknown category: ${category}`);
  const seed = input.seed ?? (category === "entretien" && input.counter != null ? input.counter * 7919 : Date.now());
  const rnd = mulberry(seed);

  const weights = targetWeights({ category, movements, priorities, zones });
  const budget = workSeconds(category, minutes);

  // Pool: allowed in the category, with the gear at hand. An exercise whose gear
  // is missing is left out: its backup is already in the pool.
  const pool = EXERCISES.filter((e) => allowedIn(category, e) && hasGear(e, equipment, { noWall }));
  const jitter = new Map(pool.map((e) => [e.id, 0.85 + rnd() * 0.3]));

  const fit = (e) => {
    let f = 1;
    if (category === "prewod" && e.kind === "act") f *= 1.3;
    if (category === "postwod" && e.kind === "mas") f *= 1.2;
    if (e.kind !== "mas") f *= 1 - Math.abs(e.lvl - intensity) * (category === "entretien" ? 0.3 : 0.15);
    return f;
  };

  const avgSlot = (category === "entretien" ? holdFor(category, minutes, { kind: "mob" }) : SLOT) * 1.5;
  const maxMassages = Math.max(1, Math.round((budget / avgSlot) * c.massageShare));

  const w = { ...weights };
  const picked = [];
  let used = 0;
  let massages = 0;
  for (;;) {
    let best = null;
    let bestScore = 0;
    for (const e of pool) {
      if (picked.some((p) => p.exercise.id === e.id)) continue;
      if (e.kind === "mas" && massages >= maxMassages) continue;
      const cost = holdFor(category, minutes, e) * (e.side ? 2 : 1);
      if (used + cost > budget) continue;
      // A unilateral exercise costs twice the time: it must be worth it.
      const s = (e.zones.reduce((a, z) => a + (w[z] ?? 0), 0) / Math.sqrt(e.zones.length)) * fit(e) * jitter.get(e.id) / (e.side ? Math.SQRT2 : 1);
      if (s > bestScore) [best, bestScore] = [e, s];
    }
    if (!best) break;
    const time = holdFor(category, minutes, best);
    picked.push({ exercise: best, time });
    used += time * (best.side ? 2 : 1);
    if (best.kind === "mas") massages++;
    for (const z of best.zones) w[z] *= COVERED_DECAY;
  }

  // Order: kind order of the category, then top of the body to the bottom.
  const firstZone = (e) => Math.min(...e.zones.map((z) => ZONE_ORDER.indexOf(z)));
  picked.sort((a, b) => c.order.indexOf(a.exercise.kind) - c.order.indexOf(b.exercise.kind) || firstZone(a.exercise) - firstZone(b.exercise));
  return picked;
}

// Seconds of a generated list, both sides counted.
export const listSeconds = (list) => list.reduce((a, { exercise, time }) => a + time * (exercise.side ? 2 : 1), 0);

// Replace the exercises whose gear is missing (excludeGearsFromProtocol in 4.x).
export function excludeGears(list, { category = "entretien", equipment = [], noWall = false } = {}) {
  const ids = list.map((x) => x.exercise.id);
  return list.map((x) => {
    if (hasGear(x.exercise, equipment, { noWall })) return x;
    const b = backupFor(x.exercise, { category, equipment, noWall, exclude: ids });
    if (b) ids.push(b.id);
    return b ? { exercise: b, time: x.time } : null;
  }).filter(Boolean);
}

// ---------- Bridge with the app's current screens ----------

const KIND_TO_CATEGORY = { activate: "prewod", recover: "postwod", daily: "entretien", zones: "entretien" };

/**
 * Build a protocol for the app.
 * opts: { kind: "daily"|"activate"|"recover"|"zones" or category, minutes, intensity, movements?, zones?, equipment?, seed? }
 */
export function generateProtocol(opts) {
  const category = CATEGORIES[opts.kind] ? opts.kind : KIND_TO_CATEGORY[opts.kind] ?? "entretien";
  const equipment = opts.equipment ?? state.profile.equipment;
  const list = generateProtocolNew({
    category,
    minutes: opts.minutes,
    movements: opts.movements ?? [],
    zones: opts.zones ?? [],
    priorities: focusPriorities(),
    equipment,
    intensity: opts.intensity ?? 2,
    seed: opts.seed,
    counter: opts.counter,
  });
  return {
    id: uid(),
    kind: opts.kind,
    category,
    title: opts.title ?? defaultTitle(opts),
    items: list.map(({ exercise, time }) => ({ exId: exercise.id, sec: time })),
    intensity: opts.intensity ?? 2,
    minutes: opts.minutes,
    zones: opts.zones ?? [],
  };
}

function defaultTitle(o) {
  return { daily: "Votre flow du jour", activate: "Activation", recover: "Récupération", zones: "Par zones du corps", prewod: "Pré-WOD", postwod: "Post-WOD", entretien: "Entretien" }[o.kind] ?? "Protocole";
}

export function protocolFromMovements(movementIds, minutes, kind) {
  return generateProtocol({ kind, minutes, movements: movementIds });
}

export function classicProtocol(id) {
  const f = CLASSIC_FLOWS.find((x) => x.id === id);
  return { id: `classic-${id}`, kind: "classic", title: f.title, items: f.ids.map((exId) => ({ exId, sec: exById(exId).sec })), hue: f.hue };
}

export const protocolSeconds = (p) => p.items.reduce((acc, it) => acc + (exById(it.exId)?.side ? it.sec * 2 : it.sec), 0);
export const protocolEquipment = (p) => [...new Set(p.items.map((it) => exById(it.exId)?.equip).filter(Boolean))];

export function shuffle(arr, seed = Date.now()) {
  const r = mulberry(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function mulberry(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Sessions, stats, rewards ----------
export function logSession(protocol, seconds) {
  const before = totalHours();
  update((s) => s.sessions.push({ date: Date.now(), sec: Math.round(seconds), kind: protocol.kind, title: protocol.title, zones: [...new Set(protocol.items.flatMap((i) => exById(i.exId)?.zones ?? []))] }));
  const after = totalHours();
  const medal = MEDALS.find((m) => before < m && after >= m) ?? null;
  const challenge = updateChallenge();
  return { medal, challenge };
}

export const totalSeconds = () => state.sessions.reduce((a, s) => a + s.sec, 0);
export const totalHours = () => totalSeconds() / 3600;

export function secondsBetween(from, to) {
  return state.sessions.filter((s) => s.date >= from && s.date < to).reduce((a, s) => a + s.sec, 0);
}

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function startOfWeek(d = new Date()) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

export function streakDays() {
  let n = 0;
  const d = startOfDay();
  if (!secondsBetween(+d, +d + 864e5)) d.setDate(d.getDate() - 1);
  while (secondsBetween(+d, +d + 864e5) > 0) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function distributionByZone() {
  const acc = {};
  for (const s of state.sessions) for (const z of s.zones ?? []) acc[z] = (acc[z] ?? 0) + s.sec / (s.zones.length || 1);
  return acc;
}

// ---------- Challenge (30 days, goal in hours) ----------
const DAY = 864e5;
export function challengeProgress() {
  const c = state.challenge;
  if (!c) return null;
  const end = c.start + 30 * DAY;
  const done = secondsBetween(c.start, end) / 3600;
  return { ...c, end, done, pct: Math.min(1, done / c.goalH), daysLeft: Math.max(0, Math.ceil((end - Date.now()) / DAY)) };
}

export function updateChallenge() {
  const p = challengeProgress();
  if (!p || p.status !== "active") return null;
  if (p.done >= p.goalH) {
    update((s) => {
      s.challenge.status = "won";
      s.trophies.push({ goalH: p.goalH, date: Date.now(), days: Math.ceil((Date.now() - p.start) / DAY) });
    });
    return { won: true, goalH: p.goalH };
  }
  if (Date.now() > p.end) update((s) => (s.challenge.status = "failed"));
  return null;
}

// ---------- Sharing personal protocols (URL encoded) ----------
export function encodeProtocol(p) {
  const payload = { n: p.name, a: state.profile.name || null, i: p.items.map((i) => [i.exId, i.sec]) };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}
export function decodeProtocol(str) {
  try {
    const d = JSON.parse(decodeURIComponent(escape(atob(str))));
    const items = (d.i ?? []).filter(([id]) => exById(id)).map(([exId, sec]) => ({ exId, sec: Number(sec) || exById(exId).sec }));
    if (!items.length) return null;
    return { name: String(d.n ?? "Protocole partagé").slice(0, 60), author: d.a ? String(d.a).slice(0, 40) : null, items };
  } catch {
    return null;
  }
}
