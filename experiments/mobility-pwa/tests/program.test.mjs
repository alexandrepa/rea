import { test } from "node:test";
import assert from "node:assert/strict";
import { generateWeek, configErrors, LEVELS, weekStart } from "../js/program.js";

const base = { goal1: "perf", goal2: "recup", homeDays: [0, 2, 4], level: "standard", training: { crosstraining: [1, 3, 5] } };

test("home days get a mandatory personalized flow at the level's duration", () => {
  const { days } = generateWeek(base);
  for (const i of base.homeDays) {
    const flow = days[i].items.find((it) => it.type === "daily");
    assert.equal(flow.minutes, LEVELS.standard.homeMin);
    assert.ok(flow.mandatory);
  }
});

test("training days get activation then recovery for the sport", () => {
  const { days } = generateWeek(base);
  for (const i of base.training.crosstraining) assert.deepEqual(days[i].items.map((it) => it.type), ["activate", "recover"]);
});

test("days with nothing planned are rest days", () => {
  const { days } = generateWeek(base);
  assert.ok(days[6].rest);
  assert.equal(days.filter((d) => d.rest).length, 1);
});

test("goals add extra protocols every other home day, not on deload weeks", () => {
  const extras = (w) => generateWeek(base, { weekIndex: w }).days.flatMap((d) => d.items).filter((it) => !["daily", "activate", "recover"].includes(it.type));
  assert.equal(extras(0).length, 1);
  assert.equal(extras(0)[0].type, "essentials");
  assert.equal(extras(3).length, 0);
});

test("deload week shortens the home flows", () => {
  const { deload, days } = generateWeek(base, { weekIndex: 3 });
  assert.ok(deload);
  assert.ok(days[0].items[0].minutes < LEVELS.standard.homeMin);
});

test("essentials fall back to body zones without sports", () => {
  const c = { ...base, goal1: "perf", goal2: null, training: {} };
  const types = generateWeek(c).days.flatMap((d) => d.items.map((it) => it.type));
  assert.ok(types.includes("perzone"));
  assert.ok(!types.includes("essentials"));
});

test("each level requires a minimum of home days", () => {
  assert.equal(configErrors({ ...base, level: "pro" }).length, 1);
  assert.equal(configErrors(base).length, 0);
});

test("weeks start on Monday", () => {
  assert.equal(weekStart(new Date(2026, 11, 13)).getDay(), 1);
  assert.equal(weekStart(new Date(2026, 11, 13)).getDate(), 7);
});
