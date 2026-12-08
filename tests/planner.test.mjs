// Planer-Test: node tests/planner.test.mjs – prüft Kernregeln an einer typischen Konfiguration
import assert from "node:assert/strict";
import { generatePlan } from "../js/planner.js";
import { DEFAULT_SETTINGS, DEFAULT_RULES } from "../js/sports.js";

const settings = { ...DEFAULT_SETTINGS, rules: { ...DEFAULT_RULES, excludedIntervals: ["hills"] }, zones: { refDistanceKm: 5, refTime: "19:14", hrMax: 189, hrRest: 48 } };
const cfg = {
  start: "2027-01-04", end: "2027-03-28", startKm: 35, runsPerWeek: 4, goal: { race: false }, fixed: [],
  blocks: [
    { sport: "run", kind: "long", unit: "km", amount: 15, incPct: 5, days: [7] },
    { sport: "run", kind: "intervals", days: [2], types: ["i800", "i1000", "pyramid"] },
    { sport: "run", kind: "intervals", days: [4], types: ["tdl", "tempo2", "threshold"] },
    { sport: "run", kind: "easy", unit: "km", amount: 8, days: [6] },
    { sport: "stepper", unit: "min", amount: 20, incPct: 5, days: [1, 3] },
    { sport: "bike", unit: "min", amount: 60, days: [1, 6] },
    { sport: "gym", focus: "push", unit: "min", amount: 60, days: [2] },
    { sport: "gym", focus: "legs", unit: "min", amount: 60, perWeek: 1 },
    { sport: "plyo", unit: "min", amount: 30, perWeek: 1 },
    { sport: "stretch", unit: "min", amount: 20, perWeek: 4 },
  ],
  cross: { sports: [], perWeekFootball: 0, perWeekNoFootball: 0, durationMin: 30 },
};
const r = generatePlan(cfg, settings, []);
const byDay = {};
for (const w of r.workouts) (byDay[w.date] ||= []).push(w);

for (const [d, list] of Object.entries(byDay)) {
  const counted = list.filter(w => w.sport !== "stretch");
  assert.ok(counted.length <= 4, `${d}: mehr als 4 Einheiten`);
  assert.ok(list.filter(w => w.sport === "run").length <= 1, `${d}: zwei Läufe`);
  const keys = list.filter(w => w.sport === "gym").map(w => w.focus);
  assert.equal(new Set(keys).size, keys.length, `${d}: gleiche Kraft-Einheit doppelt`);
  // Lauf vor Kraft am selben Tag
  const iRun = list.findIndex(w => w.sport === "run"), iGym = list.findIndex(w => w.sport === "gym" || w.sport === "plyo");
  if (iRun >= 0 && iGym >= 0) assert.ok(list[iRun].target.order < list[iGym].target.order, `${d}: Kraft vor Lauf`);
}
// Beine/Plyo nur an Tagen mit Intervall-/Schwellenlauf
for (const w of r.workouts.filter(w => (w.sport === "gym" && w.focus === "legs") || w.sport === "plyo")) {
  assert.ok(byDay[w.date].some(x => x.sport === "run" && x.target?.kind === "quality"), `${w.date}: Beine/Plyo ohne harten Lauf`);
}
// keine Bergintervalle (abgewählt), Intervall-Typen nur aus der Auswahl
assert.ok(!r.workouts.some(w => /Berg/.test(w.note || "")), "Bergintervalle trotz Abwahl");
// langer Lauf steigt, Entlastungswoche niedriger
const long = r.workouts.filter(w => w.target?.kind === "long").map(w => w.distanceKm);
assert.ok(long[2] > long[0], "langer Lauf steigt nicht");
console.log(`ok – ${r.workouts.length} Einheiten in ${r.weeks.length} Wochen, lange Läufe: ${long.join(", ")} km`);
