// Run with: node --test experiments/mobility-pwa/tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, MOVEMENTS, ZONES, ZONE_GROUPS, TOOLS, CATEGORIES, CLASSIC_FLOWS, exById } from "../js/data.js";

test("catalogue sizes follow the 2.0.5 model", () => {
  assert.equal(EXERCISES.length, 115);
  assert.equal(Object.keys(ZONES).length + Object.keys(ZONE_GROUPS).length, 26);
  assert.equal(Object.keys(TOOLS).length, 4);
  assert.equal(Object.keys(CATEGORIES).length, 3);
  assert.equal(MOVEMENTS.length, 134);
});

test("every exercise is consistent", () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  assert.equal(new Set(EXERCISES.map((e) => e.ref)).size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok(CATEGORIES[e.cat], e.id);
    assert.ok(e.zones.length && e.zones.every((z) => ZONES[z]), e.id);
    assert.ok(e.groups.every((g) => ZONE_GROUPS[g]), e.id);
    assert.ok(e.tools.every((t) => TOOLS[t]), e.id);
    assert.ok(e.pre || e.post, e.id);
    assert.ok(e.steps.length >= 3 && e.name, e.id);
  }
});

test("movements and classic flows point to known data", () => {
  assert.equal(new Set(MOVEMENTS.map((m) => m.id)).size, MOVEMENTS.length);
  for (const m of MOVEMENTS) assert.ok(m.zones.length && m.zones.every((z) => ZONES[z]), m.id);
  for (const f of CLASSIC_FLOWS) for (const id of f.ids) assert.ok(exById(id), `${f.id}: ${id}`);
});
