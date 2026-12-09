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
