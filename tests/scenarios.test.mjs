import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  STARTING_STACK_BTC,
  PROCEDURAL_GENERATORS,
  getDayNumber,
  generateRun,
  generateNextEndlessCrisis,
  evaluateAction,
} from "../src/scenarios.js";
import { SITE_CONFIG } from "../src/config.js";
import { buildShareText, getRank } from "../src/scorecard.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

test("daily gauntlet is deterministic per UTC day and distinct across days", () => {
  const d1a = generateRun({ mode: "daily", count: 5, date: new Date("2026-11-28T03:00:00Z") });
  const d1b = generateRun({ mode: "daily", count: 5, date: new Date("2026-11-28T23:45:00Z") });
  const d2 = generateRun({ mode: "daily", count: 5, date: new Date("2026-11-29T01:00:00Z") });

  assert.equal(getDayNumber(new Date("2026-11-28T03:00:00Z")), 1);
  assert.equal(d1a.scenarios.length, 5);
  assert.deepEqual(
    d1a.scenarios.map((s) => ({ id: s.id, ev: s.evidence })),
    d1b.scenarios.map((s) => ({ id: s.id, ev: s.evidence }))
  );
  assert.notDeepEqual(
    d1a.scenarios.map((s) => s.id),
    d2.scenarios.map((s) => s.id)
  );
});

test("CSPRNG procedural stress test: all 14 generators + 250 endless runs produce unique entropy, Attack & Legit, and valid remedies", () => {
  assert.equal(PROCEDURAL_GENERATORS.length, 14);
  let attackCount = 0;
  let legitCount = 0;
  const seenCompareValues = new Set();
  const seenFamilies = new Set();
  const firstActionIds = new Set();

  for (let i = 0; i < 250; i++) {
    const sc = generateNextEndlessCrisis([]);
    assert.ok(sc.title && sc.brief && sc.evidence);
    assert.ok(sc.stakeBtc > 0 && sc.stakeBtc <= STARTING_STACK_BTC);
    assert.ok(SITE_CONFIG.remedies[sc.remedyKey], `missing remedyKey: ${sc.remedyKey}`);

    const hasWin = sc.actions.some((a) => a.correct === true || a.correct === "utxo-check");
    assert.ok(hasWin, `no winning path for ${sc.id}`);

    seenFamilies.add(sc.family);
    if (sc.isAttack) attackCount++;
    else legitCount++;

    if (sc.evidence.type === "compare") {
      seenCompareValues.add(sc.evidence.leftValue);
    }
    if (sc.actions.length >= 2) {
      firstActionIds.add(sc.actions[0].correct ? "win-first" : "lose-first");
    }
  }

  assert.ok(seenFamilies.size >= 18, `expected wide variety of families, got ${seenFamilies.size}`);
  assert.ok(attackCount > 50, `expected many attacks, got ${attackCount}`);
  assert.ok(legitCount > 30, `expected legit transactions too, got ${legitCount}`);
  assert.ok(seenCompareValues.size > 25, "expected fresh CSPRNG addresses/hashes");
  assert.equal(firstActionIds.size, 2, "expected shuffled button order (both win-first and lose-first)");
});

test("procedural UTXO coin-control only passes when KYC UTXO alone is spent", () => {
  const utxoGen = PROCEDURAL_GENERATORS.find((fn) => fn.name === "genUtxoCrisis");
  const sc = utxoGen(() => 0.42);
  const act = sc.actions[0];

  assert.equal(evaluateAction(sc, act, ["u1"]).survived, true);
  assert.equal(evaluateAction(sc, act, ["u1", "u3"]).survived, false);
  assert.equal(evaluateAction(sc, act, ["u1", "u2"]).survived, false);
  assert.equal(evaluateAction(sc, act, ["u2"]).survived, false);
});

test("endless & daily share text and rank formatting work cleanly", () => {
  const run = generateRun({ mode: "drill", count: 12 });
  assert.equal(run.scenarios.length, 12);

  const results = run.scenarios.slice(0, 4).map((s, i) => ({
    scenario: s,
    survived: i !== 1,
    lostBtc: i === 1 ? s.stakeBtc : 0,
  }));
  const txt = buildShareText({
    mode: "endless",
    dayNum: 1,
    results,
    finalStackBtc: 1.5,
    startingStackBtc: 2.1,
  });
  assert.match(txt, /Endless Mode/);
  assert.match(txt, /🟩🟥🟩🟩 3\/4/);
  assert.equal(getRank(16, 17, "endless").title, "CYPHERPUNK LEGEND");
});

test("zero external CDNs, fonts, or tracking scripts", () => {
  const files = ["index.html", "style.css", "src/app.js", "src/generator.js", "src/scorecard.js"];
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
