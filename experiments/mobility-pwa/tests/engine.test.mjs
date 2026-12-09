// Run with: node --test experiments/mobility-pwa/tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateProtocolNew, listSeconds, workSeconds, excludeGears, CATEGORIES, allowedIn, hasGear } from "../js/engine.js";

const prio = { chevilles: 10, hanches: 40, chaine: 20, epaules: 10, overhead: 15, thorax: 5 };
const ids = (l) => l.map((x) => x.exercise.id);

test("pre-WOD fills 8 or 12 one-minute slots for 10 or 15 min", () => {
  for (const [min, slots] of [[10, 8], [15, 12]]) {
    const l = generateProtocolNew({ category: "prewod", minutes: min, movements: ["23", "55"], priorities: prio, equipment: ["elastique", "rouleau"], seed: 1 });
    assert.ok(l.every((x) => x.time === 60));
    assert.ok(listSeconds(l) <= slots * 60 && listSeconds(l) >= (slots - 1) * 60, `${min} min -> ${listSeconds(l)} s`);
  }
});

test("post-WOD keeps only massage and calm stretches", () => {
  for (let seed = 1; seed < 30; seed++) {
    const l = generateProtocolNew({ category: "postwod", minutes: 12, movements: ["91", "33"], equipment: ["rouleau", "balle"], seed });
    assert.ok(l.every((x) => x.exercise.kind !== "act" && allowedIn("postwod", x.exercise)));
    assert.ok(listSeconds(l) <= workSeconds("postwod", 12));
  }
});

test("movements drive the zones", () => {
  // Post-WOD work on the legs is mostly self-massage in the 2.0.5 catalogue: give the tools.
  const l = generateProtocolNew({ category: "postwod", minutes: 8, movements: ["91"], equipment: ["rouleau", "balle"], seed: 3 });
  const zones = new Set(l.flatMap((x) => x.exercise.zones));
  assert.ok(["ischios", "basdos", "fessiers"].filter((z) => zones.has(z)).length >= 2, [...zones].join());
});

test("maintenance follows test priorities and the rotation counter", () => {
  const strong = { chevilles: 0, hanches: 0, chaine: 0, epaules: 100, overhead: 80, thorax: 0 };
  const l = generateProtocolNew({ category: "entretien", minutes: 15, priorities: strong, counter: 4 });
  const upper = l.filter((x) => x.exercise.zones.some((z) => ["epaule", "pectoraux", "bras", "coude", "avantbras", "poignet", "hautdos", "milieudos"].includes(z))).length;
  assert.ok(upper / l.length >= 0.6, ids(l).join());
  const again = generateProtocolNew({ category: "entretien", minutes: 15, priorities: strong, counter: 4 });
  const next = generateProtocolNew({ category: "entretien", minutes: 15, priorities: strong, counter: 5 });
  assert.deepEqual(ids(l), ids(again));
  assert.notDeepEqual(ids(l), ids(next));
});

test("maintenance fills 8 / 15 / 22 minutes", () => {
  for (const min of CATEGORIES.entretien.durations) {
    const l = generateProtocolNew({ category: "entretien", minutes: min, priorities: prio, equipment: ["elastique", "rouleau", "balle", "barre"], counter: 1 });
    const s = listSeconds(l);
    assert.ok(s <= min * 60 && s >= min * 60 - 90, `${min} min -> ${s} s`);
  }
});

test("equipment is respected", () => {
  for (let seed = 1; seed < 20; seed++) {
    const l = generateProtocolNew({ category: "prewod", minutes: 15, movements: ["68", "23"], priorities: prio, equipment: [], seed });
    assert.ok(l.every((x) => !x.exercise.tools.length), ids(l).join());
  }
});

test("no duplicate exercise, massages first", () => {
  const l = generateProtocolNew({ category: "prewod", minutes: 15, movements: ["118"], priorities: prio, equipment: ["rouleau", "balle", "elastique"], seed: 9 });
  assert.equal(new Set(ids(l)).size, l.length);
  const kinds = l.map((x) => CATEGORIES.prewod.order.indexOf(x.exercise.kind));
  assert.deepEqual(kinds, [...kinds].sort((a, b) => a - b));
});

test("excludeGears swaps for a backup", () => {
  const l = generateProtocolNew({ category: "entretien", minutes: 22, priorities: prio, equipment: ["elastique", "rouleau", "balle", "barre"], counter: 2 });
  const out = excludeGears(l, { category: "entretien", equipment: [] });
  assert.ok(out.every((x) => hasGear(x.exercise, [])));
  assert.equal(new Set(ids(out)).size, out.length);
});

test("pre- and post-WOD follow the catalogue flags", () => {
  const all = ["elastique", "rouleau", "balle", "barre"];
  for (let seed = 1; seed < 15; seed++) {
    const pre = generateProtocolNew({ category: "prewod", minutes: 15, movements: ["99"], priorities: prio, equipment: all, seed });
    const post = generateProtocolNew({ category: "postwod", minutes: 12, movements: ["99"], equipment: all, seed });
    assert.ok(pre.every((x) => x.exercise.pre));
    assert.ok(post.every((x) => x.exercise.post));
  }
});

test("every exercise needs all of its tools", () => {
  const l = generateProtocolNew({ category: "entretien", minutes: 22, priorities: prio, equipment: ["balle"], counter: 3 });
  assert.ok(l.every((x) => x.exercise.tools.every((t) => t === "balle")), ids(l).join());
});

// ---------- Calibration on real maintenance sessions (aggregates only) ----------
// 17 sessions of 8 / 15 / 22 min from the original server: exercises of 1 or
// 2 min (1 min per side when unilateral, rarely 3), the total equal to the
// duration, about 5 exercises in 8 min and 13 in 22, time split by priority.
import { sessionShares } from "../js/engine.js";
import { ZONES, FOCUS, sportById } from "../js/data.js";

test("maintenance uses 1 or 2 min exercises and fills the duration", () => {
  for (const [min, lo, hi] of [[8, 4, 7], [15, 7, 11], [22, 11, 16]]) {
    let n = 0;
    for (let counter = 1; counter <= 20; counter++) {
      const l = generateProtocolNew({ category: "entretien", minutes: min, priorities: prio, equipment: [], counter });
      assert.equal(listSeconds(l), min * 60, `${min} min, counter ${counter}`);
      assert.ok(l.every((x) => [60, 120, 180].includes(x.time) && (!x.exercise.side || x.time === 60)));
      n += l.length;
    }
    assert.ok(n / 20 >= lo && n / 20 <= hi, `${min} min -> ${n / 20} exercises`);
  }
});

test("maintenance time follows the priorities", () => {
  const p = { chaine: 40, epaules: 21, overhead: 10, hanches: 17, thorax: 12, chevilles: 0 };
  const share = {};
  let tot = 0;
  for (let counter = 1; counter <= 30; counter++) {
    for (const { exercise: e, time } of generateProtocolNew({ category: "entretien", minutes: 15, priorities: p, counter })) {
      const t = time * (e.side ? 2 : 1);
      const fs = [...new Set(e.zones.map((z) => ZONES[z]?.focus ?? z))];
      for (const f of fs) share[f] = (share[f] ?? 0) + t / fs.length;
      tot += t;
    }
  }
  for (const [f, v] of Object.entries(p)) assert.ok(Math.abs(((share[f] ?? 0) / tot) * 100 - v) <= 8, `${f}: ${Math.round(((share[f] ?? 0) / tot) * 100)} vs ${v}`);
});

test("session shares: no time for a zone at 100 %, weakest zone of each sport boosted", () => {
  const R = (sc) => ({ scores: Object.fromEntries(Object.entries(sc).map(([f, s]) => [f, { score: s }])) });
  const k = Object.keys(FOCUS);
  const swim = sessionShares(R({ epaules: 44, overhead: 59, hanches: 60, chaine: 19, chevilles: 100, thorax: 57 }), k, [sportById("natation").demand]);
  const run = sessionShares(R({ epaules: 95, overhead: 99, hanches: 49, chaine: 6, chevilles: 100, thorax: 77 }), k, [sportById("course").demand]);
  const avg = (f) => (swim[f] + run[f]) / 2;
  // Observed on the real sessions: posterior chain ~40 %, shoulders + overhead ~31 %, hips ~19 %, thorax ~10 %, ankles 0.
  assert.equal(avg("chevilles"), 0);
  assert.ok(Math.abs(avg("chaine") - 40) <= 5);
  assert.ok(Math.abs(avg("epaules") + avg("overhead") - 31) <= 5);
  assert.ok(Math.abs(avg("hanches") - 19) <= 5);
  assert.ok(Math.abs(avg("thorax") - 10) <= 5);
  const none = sessionShares(null, k, []);
  assert.ok(Object.values(none).every((v) => v === none.chevilles));
});

test("scaled exercises are flagged", () => {
  const l = generateProtocolNew({ category: "entretien", minutes: 22, priorities: prio, counter: 1 });
  const id = l[0].exercise.id;
  const s = generateProtocolNew({ category: "entretien", minutes: 22, priorities: prio, counter: 1, scaled: [id] });
  assert.equal(s.find((x) => x.exercise.id === id).scaled, true);
  assert.equal(s.filter((x) => x.scaled).length, 1);
});
