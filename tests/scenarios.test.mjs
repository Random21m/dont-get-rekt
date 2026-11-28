import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  SCENARIOS,
  STARTING_STACK_BTC,
  getDailyScenarios,
  getDayNumber,
  evaluateAction,
} from "../src/scenarios.js";
import { SITE_CONFIG } from "../src/config.js";
import { buildShareText, getRank } from "../src/scorecard.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

test("all 10 scenarios have valid structure, winning action, and valid remedyKey", () => {
  assert.equal(SCENARIOS.length, 10);
  const ids = new Set();
  for (const sc of SCENARIOS) {
    assert.ok(!ids.has(sc.id), `duplicate scenario id: ${sc.id}`);
    ids.add(sc.id);
    assert.ok(sc.stakeBtc > 0 && sc.stakeBtc <= STARTING_STACK_BTC);
    assert.ok(SITE_CONFIG.remedies[sc.remedyKey], `missing remedyKey: ${sc.remedyKey}`);
    const hasWinningPath = sc.actions.some(
      (a) => a.correct === true || a.correct === "utxo-check"
    );
    assert.ok(hasWinningPath, `no winning path for ${sc.id}`);
  }
});

test("daily gauntlet is deterministic for a given UTC date and picks unique scenarios", () => {
  const d1 = new Date("2026-11-28T05:00:00Z");
  const d2 = new Date("2026-11-28T23:59:00Z");
  const nextDay = new Date("2026-11-29T01:00:00Z");

  assert.equal(getDayNumber(d1), 1);
  assert.equal(getDayNumber(d2), 1);
  assert.equal(getDayNumber(nextDay), 2);

  const a = getDailyScenarios(d1, 5);
  const b = getDailyScenarios(d2, 5);
  assert.deepEqual(
    a.scenarios.map((s) => s.id),
    b.scenarios.map((s) => s.id)
  );
  assert.equal(new Set(a.scenarios.map((s) => s.id)).size, 5);
});

test("UTXO coin-control scenario only passes when KYC coin alone is spent", () => {
  const sc = SCENARIOS.find((s) => s.id === "dust-utxo-merge");
  const act = sc.actions[0];

  assert.equal(evaluateAction(sc, act, ["u1"]).survived, true);
  assert.equal(evaluateAction(sc, act, ["u1"]).lostBtc, 0);

  assert.equal(evaluateAction(sc, act, ["u1", "u3"]).survived, false);
  assert.equal(evaluateAction(sc, act, ["u1", "u2"]).survived, false);
  assert.equal(evaluateAction(sc, act, ["u2"]).survived, false);
  assert.equal(evaluateAction(sc, act, ["u3"]).survived, false);
});

test("share text & rank formatting work cleanly", () => {
  const results = [
    { scenario: SCENARIOS[0], survived: true, lostBtc: 0 },
    { scenario: SCENARIOS[1], survived: false, lostBtc: 1.35 },
    { scenario: SCENARIOS[2], survived: true, lostBtc: 0 },
  ];
  const txt = buildShareText({
    mode: "daily",
    dayNum: 1,
    results,
    finalStackBtc: 0.75,
    startingStackBtc: 2.1,
  });
  assert.match(txt, /Daily #1/);
  assert.match(txt, /🟩🟥🟩 2\/3/);
  assert.match(txt, /Rekt by: The Evil Change Output/);
  assert.equal(getRank(5, 5).title, "SOVEREIGN CITADEL");
  assert.equal(getRank(0, 5).title, "TOTALED / REKT");
});

test("zero external CDNs, fonts, or tracking scripts", () => {
  const files = ["index.html", "style.css", "src/app.js", "src/scenarios.js", "src/scorecard.js"];
  const forbidden = [
    /fonts\.googleapis\.com/i,
    /googletagmanager/i,
    /google-analytics/i,
    /cdn\.jsdelivr/i,
    /unpkg\.com/i,
    /<script[^>]+src=["']https?:/i,
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const rx of forbidden) {
      assert.equal(rx.test(content), false, `Found forbidden external ref ${rx} in ${rel}`);
    }
  }
});
