// Run: node --test experiments/mobility-pwa/tests/score.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { ARCHETYPES, MOBILITY_TEST, FOCUS } from "../js/data.js";
import { computeMobilityResult, zoneMax, prioritiesFrom, weakArchetype } from "../js/score.js";

const fill = (pick) => Object.fromEntries(MOBILITY_TEST.map((q) => {
  const i = pick(q);
  return [q.id, q.unilateral ? { left: i, right: i } : { value: i }];
}));
const best = () => fill((q) => q.answers.length - 1);
const worst = () => fill(() => 0);

test("2.0.5 data: 10 questions over 5 zones", () => {
  assert.equal(MOBILITY_TEST.length, 10);
  assert.deepEqual([...new Set(MOBILITY_TEST.map((q) => q.archetype))].sort(), Object.keys(ARCHETYPES).sort());
});

test("max score per zone matches the scoreMax shipped in 2.0.5", () => {
  for (const [key, a] of Object.entries(ARCHETYPES)) assert.equal(zoneMax(key), a.scoreMax, key);
});

test("best and worst answers give 100% and 0%", () => {
  const hi = computeMobilityResult(best());
  assert.equal(hi.global, 100);
  assert.equal(hi.points, 76);
  for (const s of Object.values(hi.scores)) assert.equal(s.score, 100);
  assert.equal(hi.archetype, "normal");
  const lo = computeMobilityResult(worst());
  assert.equal(lo.global, 0);
  assert.equal(lo.archetype, "normal");
});

test("points x coeff, unilateral sides added, asymmetry per side", () => {
  const a = best();
  a["232320947"] = { left: 0, right: 2 }; // knee to wall: 0 and 1 pt, coeff 2
  a["232320678"] = { value: 1 }; // diver: 1 pt, coeff 2
  const r = computeMobilityResult(a);
  assert.equal(r.scores.chevilles.points, 2);
  assert.equal(r.scores.chevilles.score, 50);
  assert.equal(r.scores.chevilles.left, 0);
  assert.equal(r.scores.chevilles.right, 100);
  assert.equal(r.scores.chevilles.asym, 100);
  assert.equal(r.scores.chaine.points, 10); // 4x2 + 1x2
  assert.equal(r.scores.chaine.score, 63);
  assert.equal(r.points, 76 - 2 - 6);
  assert.equal(r.global, Math.round((68 / 76) * 100));
  assert.equal(r.archetype, "ankles");
});

test("incomplete or out-of-range answers give no result", () => {
  const a = best();
  delete a["232320710"];
  assert.equal(computeMobilityResult(a), null);
  const b = best();
  b["232320853"] = { left: 2 };
  assert.equal(computeMobilityResult(b), null);
  const c = best();
  c["232320853"] = { left: 2, right: 9 };
  assert.equal(computeMobilityResult(c), null);
});

test("weak zone needs a spread of at least 10 points", () => {
  assert.equal(weakArchetype({ a: { archetype: "hips", score: 70 }, b: { archetype: "ankles", score: 79 } }), "normal");
  assert.equal(weakArchetype({ a: { archetype: "hips", score: 69 }, b: { archetype: "ankles", score: 79 } }), "hips");
});

test("priorities favour weak zones and cover the untested thorax", () => {
  const a = best();
  a["232320947"] = { left: 0, right: 0 };
  const r = computeMobilityResult(a);
  const p = prioritiesFrom(r, Object.keys(FOCUS), () => 1);
  const sum = Object.values(p).reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(sum - 100) <= 3, `sum ${sum}`);
  assert.ok(p.chevilles > p.hanches);
  assert.ok(p.thorax > p.hanches && p.thorax < p.chevilles);
  const none = prioritiesFrom(null, Object.keys(FOCUS), () => 1);
  assert.equal(new Set(Object.values(none)).size, 1);
});
