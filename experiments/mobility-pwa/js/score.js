// Mobility test scoring, computed on the device.
// Pure functions (no DOM, no storage) so they can run under Node for tests.
//
// Observed in the 2.0.5 bundle: points, coefficients, unilateral flags and the
// max score of each zone (shoulders 18, overhead 18, hips 20, postchain 16,
// ankles 4). The app sent the answers to its server, which returned the
// percentages and the weak zone. How the server turned points into those is
// not in the bundle: the percentage and weak-zone rules below are deduced.
import { ARCHETYPES, MOBILITY_TEST } from "./data.js";

// Under this spread (in points of %) between the best and worst zone, no zone
// stands out and the profile is "balanced", as the 2.0.5 app named it.
export const BALANCED_SPREAD = 10;

const maxPoints = (q) => Math.max(...q.answers.map((a) => a.points));
export const questionMax = (q) => maxPoints(q) * q.coeff * (q.unilateral ? 2 : 1);

export function zoneMax(archetype) {
  return MOBILITY_TEST.filter((q) => q.archetype === archetype).reduce((acc, q) => acc + questionMax(q), 0);
}

const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);

// Points of one answer index, or null when missing or out of range.
function pointsOf(q, idx) {
  if (idx == null) return null;
  const a = q.answers[idx];
  return a ? a.points : null;
}

/**
 * answers: { [questionId]: { left, right } for unilateral questions, { value } otherwise }
 * where each value is the index of the chosen answer.
 * Returns null unless every question is answered.
 */
export function computeMobilityResult(answers, date = Date.now()) {
  const zones = {};
  for (const key of Object.keys(ARCHETYPES)) zones[key] = { points: 0, max: 0, side: { left: 0, right: 0, max: 0 } };

  for (const q of MOBILITY_TEST) {
    const a = answers?.[q.id];
    const z = zones[q.archetype];
    if (q.unilateral) {
      const l = pointsOf(q, a?.left), r = pointsOf(q, a?.right);
      if (l == null || r == null) return null;
      z.points += (l + r) * q.coeff;
      z.side.left += l * q.coeff;
      z.side.right += r * q.coeff;
      z.side.max += maxPoints(q) * q.coeff;
    } else {
      const v = pointsOf(q, a?.value);
      if (v == null) return null;
      z.points += v * q.coeff;
    }
    z.max += questionMax(q);
  }

  const scores = {};
  let points = 0, max = 0;
  for (const [key, def] of Object.entries(ARCHETYPES)) {
    const z = zones[key];
    points += z.points;
    max += z.max;
    const side = z.side.max ? { left: pct(z.side.left, z.side.max), right: pct(z.side.right, z.side.max) } : null;
    scores[def.focus] = {
      archetype: key,
      points: z.points,
      max: z.max,
      score: pct(z.points, z.max),
      ...(side ?? {}),
      asym: side ? Math.abs(side.left - side.right) : 0,
    };
  }

  return { v: 2, date, answers, points, max, global: pct(points, max), archetype: weakArchetype(scores), scores };
}

// Weakest zone, or "normal" when the zones are close to each other.
export function weakArchetype(scores) {
  const list = Object.values(scores).filter((s) => s.archetype);
  if (!list.length) return "normal";
  const sorted = [...list].sort((a, b) => a.score - b.score);
  if (sorted.at(-1).score - sorted[0].score < BALANCED_SPREAD) return "normal";
  return sorted[0].archetype;
}

/**
 * Share of protocols for each focus area, in %, summing to about 100.
 * focusKeys: all focus areas the engine knows (the test covers 5 of them).
 * demand(focus): summed demand of the main sports on that area.
 * A focus the test does not measure gets the average lack of the measured ones.
 */
export function prioritiesFrom(result, focusKeys, demand) {
  const scores = result?.scores ?? {};
  const measured = focusKeys.filter((f) => scores[f]);
  const lackOf = (f) => (100 - scores[f].score) / 100;
  const avgLack = measured.length ? measured.reduce((a, f) => a + lackOf(f), 0) / measured.length : 0.5;
  const raw = {};
  for (const f of focusKeys) raw[f] = (demand(f) || 0) * (0.4 + (scores[f] ? lackOf(f) : avgLack));
  const sum = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  const out = {};
  for (const f of focusKeys) out[f] = Math.round((raw[f] / sum) * 100);
  return out;
}
