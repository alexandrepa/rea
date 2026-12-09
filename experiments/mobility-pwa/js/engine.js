import { EXERCISES, FOCUS, ZONES, TOOLS, TESTS, sportById, exById, movementById, CLASSIC_FLOWS, MEDALS } from "./data.js";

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
  if (migrateCatalogue(state)) save();
  return state;
}
// The catalogue was replaced (old ids and equipment keys no longer exist):
// keep what still matches and drop the rest instead of crashing on it.
const OLD_EQUIP = { band: "elastique", roller: "rouleau", ball: "balle" };
function migrateCatalogue(st) {
  const before = JSON.stringify([st.profile.equipment, st.favorites, st.protocols]);
  st.profile.equipment = [...new Set((st.profile.equipment ?? []).map((k) => OLD_EQUIP[k] ?? k).filter((k) => TOOLS[k]))];
  st.favorites = (st.favorites ?? []).filter((id) => exById(id));
  for (const p of st.protocols ?? []) p.items = (p.items ?? []).filter((it) => exById(it.exId));
  return JSON.stringify([st.profile.equipment, st.favorites, st.protocols]) !== before;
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
// An exercise is doable when every tool it needs is owned.
const hasTools = (ex, owned) => ex.tools.every((t) => owned.includes(t));

// Which exercises each protocol kind may use, mirroring the 2.0.5 flags:
// activate = « avant séance » (preWOD), recover = « après séance » (postWOD).
const KIND_FILTER = {
  daily: () => true,
  activate: (e) => e.pre,
  recover: (e) => e.post,
  zones: () => true,
};
// Order inside a session: massage, then stretching, then band work.
const CAT_ORDER = { massage: 0, etirement: 1, elastique: 2 };

/**
 * Build a protocol.
 * opts: { kind: "daily"|"activate"|"recover"|"zones", minutes, zones?, equipment?, seed?, title? }
 */
export function generateProtocol(opts) {
  const owned = opts.equipment ?? state.profile.equipment;
  const prio = focusPriorities();
  // Zone weights: explicit zones, otherwise the mobility priorities.
  const zw = {};
  for (const [z, def] of Object.entries(ZONES)) zw[z] = opts.zones?.length ? (opts.zones.includes(z) ? 1 : 0) : (prio[def.focus] ?? 10) / 100;
  const rnd = mulberry(opts.seed ?? Date.now());
  const keep = KIND_FILTER[opts.kind] ?? KIND_FILTER.daily;

  const candidates = EXERCISES.filter((e) => keep(e) && hasTools(e, owned)).map((e) => {
    // Normalize so multi-zone exercises do not always win over targeted ones.
    let s = e.zones.reduce((acc, z) => acc + (zw[z] ?? 0), 0) / Math.sqrt(e.zones.length);
    if (opts.kind === "recover" && e.cat === "massage") s *= 1.5;
    if (opts.kind === "activate" && e.cat === "elastique") s *= 1.3;
    return { e, s: s * (0.7 + rnd() * 0.6) };
  });
  candidates.sort((a, b) => b.s - a.s);

  const budget = opts.minutes * 60;
  const items = [];
  let total = 0;
  const covered = new Set();
  for (const { e, s } of candidates) {
    if (s <= 0) continue;
    const sec = e.side ? e.sec * 2 : e.sec;
    if (total + sec > budget + 20) continue;
    // Prefer diversity of zones.
    if (items.length > 2 && e.zones.every((z) => covered.has(z)) && rnd() < 0.5) continue;
    items.push({ exId: e.id, sec: e.sec });
    e.zones.forEach((z) => covered.add(z));
    total += sec;
    if (total >= budget - 15) break;
  }
  items.sort((a, b) => CAT_ORDER[exById(a.exId).cat] - CAT_ORDER[exById(b.exId).cat]);
  return { id: uid(), kind: opts.kind, title: opts.title ?? defaultTitle(opts), items, minutes: opts.minutes, zones: opts.zones ?? [] };
}

function defaultTitle(o) {
  return { daily: "Votre flow du jour", activate: "Activation", recover: "Récupération", zones: "Par zones du corps" }[o.kind] ?? "Protocole";
}

export const movementZones = (ids) => [...new Set(ids.flatMap((id) => movementById(id)?.zones ?? []))];

export function protocolFromMovements(movementIds, minutes, kind) {
  return generateProtocol({ kind, minutes, zones: movementZones(movementIds) });
}

export function classicProtocol(id) {
  const f = CLASSIC_FLOWS.find((x) => x.id === id);
  return { id: `classic-${id}`, kind: "classic", title: f.title, items: f.ids.map((exId) => ({ exId, sec: exById(exId).sec })), hue: f.hue };
}

export const protocolSeconds = (p) => p.items.reduce((acc, it) => acc + (exById(it.exId)?.side ? it.sec * 2 : it.sec), 0);
export const protocolEquipment = (p) => [...new Set(p.items.flatMap((it) => exById(it.exId)?.tools ?? []))];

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
