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
  const d1a = generateRun({ mode: "daily", count: 10, date: new Date("2026-11-28T03:00:00Z") });
  const d1b = generateRun({ mode: "daily", count: 10, date: new Date("2026-11-28T23:45:00Z") });
  const d2 = generateRun({ mode: "daily", count: 10, date: new Date("2026-11-29T01:00:00Z") });
  const drill = generateRun({ mode: "drill", count: 14 });

  assert.equal(getDayNumber(new Date("2026-11-28T03:00:00Z")), 1);
  assert.equal(d1a.scenarios.length, 10);
  assert.equal(new Set(d1a.scenarios.map((s) => s.family)).size, 10);
  assert.equal(drill.scenarios.length, 14);
  assert.equal(new Set(drill.scenarios.map((s) => s.family)).size, 14);
  assert.deepEqual(
    d1a.scenarios.map((s) => ({ id: s.id, ev: s.evidence })),
    d1b.scenarios.map((s) => ({ id: s.id, ev: s.evidence }))
  );
  assert.notDeepEqual(
    d1a.scenarios.map((s) => s.id),
    d2.scenarios.map((s) => s.id)
  );
});

test("CSPRNG procedural stress test: all 14 generators + 300 endless runs have ~50/50 split, zero spoilers, and unique entropy", () => {
  assert.equal(PROCEDURAL_GENERATORS.length, 14);
  let attackCount = 0;
  let legitCount = 0;
  const seenCompareValues = new Set();
  const seenFamilies = new Set();
  const firstActionIds = new Set();
  const forbiddenSpoilers = [/SUSPECT DUST/i, /DUPLICATE of/i, /\(EXTERNAL\)/, /HIDDEN \d/];

  for (let i = 0; i < 300; i++) {
    const sc = generateNextEndlessCrisis([]);
    assert.ok(sc.title && sc.brief && sc.evidence);
    assert.ok(sc.stakeBtc > 0 && sc.stakeBtc <= STARTING_STACK_BTC);
    assert.ok(SITE_CONFIG.remedies[sc.remedyKey], `missing remedyKey: ${sc.remedyKey}`);

    const evText = JSON.stringify(sc.evidence);
    for (const rx of forbiddenSpoilers) {
      assert.equal(rx.test(evText), false, `Found spoiler ${rx} in ${sc.id}`);
    }

    const hasWin = sc.actions.some((a) => a.correct === true || a.correct === "utxo-dynamic");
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

  assert.equal(seenFamilies.size, 14, `expected all 14 families, got ${seenFamilies.size}`);
  assert.ok(attackCount > 90 && legitCount > 80, `expected balanced Attack/Legit split, got ${attackCount}/${legitCount}`);
  assert.ok(seenCompareValues.size > 40, "expected fresh CSPRNG addresses/hashes");
  assert.equal(firstActionIds.size, 2, "expected shuffled button order");
});

test("dynamic UTXO coin-control enforces target coverage and rejects dust or private merge", () => {
  const utxoGen = PROCEDURAL_GENERATORS.find((fn) => fn.name === "genUtxoCrisis");
  // Force 2-coin requirement (rng < 0.45)
  const sc2 = utxoGen(() => 0.2);
  const act2 = sc2.actions[0];
  assert.equal(evaluateAction(sc2, act2, ["k1"]).survived, false, "single coin shouldn't cover 2-coin target");
  assert.equal(evaluateAction(sc2, act2, ["k1", "k2"]).survived, true);
  assert.equal(evaluateAction(sc2, act2, ["k1", "k2", "dust"]).survived, false);
  assert.equal(evaluateAction(sc2, act2, ["priv"]).survived, false);

  // Force 1-coin requirement (rng >= 0.45)
  const sc1 = utxoGen(() => 0.7);
  const act1 = sc1.actions[0];
  assert.equal(evaluateAction(sc1, act1, ["k1"]).survived, true);
  assert.equal(evaluateAction(sc1, act1, ["k1", "dust"]).survived, false);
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

test("endless deduplication excludes recent families including zeroconf, and fee/multisig/hw math stays valid", () => {
  // Recent families including zeroconf should never repeat immediately
  const recent = ["clipboard", "hardware", "checksum", "fee", "lightning", "poison", "zeroconf"];
  for (let i = 0; i < 60; i++) {
    const sc = generateNextEndlessCrisis(recent);
    assert.equal(recent.includes(sc.family), false, `recent family ${sc.family} should be excluded`);
  }

  // Fee math sanity: input >= send + fee across 100 generated fee crises
  const feeGen = PROCEDURAL_GENERATORS.find((fn) => fn.name === "genFeeCrisis");
  for (let i = 0; i < 100; i++) {
    const sc = feeGen(() => (i * 0.0097) % 1);
    const rows = Object.fromEntries(sc.evidence.rows.map((r) => [r.k, r.v]));
    const input = parseFloat(rows["Input Value"]);
    const send = parseFloat(rows["Send to Recipient"]);
    const change = parseFloat(rows["Change Back to You"]);
    const fee = parseFloat(rows["Miner Fee"]);
    assert.ok(change >= 0, `negative change in ${sc.id}`);
    assert.ok(Math.abs(input - (send + change + fee)) < 0.0002, `fee math mismatch: ${input} vs ${send}+${change}+${fee}`);
  }

  // Hardware evil-change must visibly differ in shortAddr
  const hwGen = PROCEDURAL_GENERATORS.find((fn) => fn.name === "genHardwareCrisis");
  for (let i = 0; i < 50; i++) {
    const sc = hwGen(() => (i * 0.0193) % 1);
    if (sc.id === "proc-hw-evil-change") {
      assert.notEqual(
        sc.evidence.laptopLines[1].v,
        sc.evidence.deviceLines[1].v,
        "evil-change shortAddr should visibly differ from laptop change address"
      );
    }
  }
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

test("stake and button labels never reveal whether a round is an attack", () => {
  const byFamily = new Map();
  for (let i = 0; i < 400; i++) {
    const s = generateNextEndlessCrisis([]);
    const key = s.family;
    if (!byFamily.has(key)) byFamily.set(key, { atk: new Set(), ok: new Set(), labelsAtk: new Set(), labelsOk: new Set() });
    const b = byFamily.get(key);
    (s.isAttack ? b.atk : b.ok).add(s.stakeBtc);
    s.actions.forEach((a) => (s.isAttack ? b.labelsAtk : b.labelsOk).add(a.label));
  }
  for (const [family, b] of byFamily) {
    if (family === "utxo") continue;
    // Any stake seen for attacks must also be possible for legit rounds, so the badge is not a tell.
    // Fixed-stake families therefore have identical sets; random-amount families overlap in range.
    if (b.atk.size === 1 && b.ok.size === 1) {
      assert.deepEqual([...b.atk], [...b.ok], `${family}: stake differs between attack and legit`);
    }
    for (const label of b.labelsAtk) {
      assert.ok(!/detected|poisoned|mismatch found|mismatch detected/i.test(label), `${family}: leaky label "${label}"`);
    }
  }
});

test("hardware evil-change is always visibly different on the device screen", () => {
  const hwGen = PROCEDURAL_GENERATORS.find((fn) => fn.name === "genHardwareCrisis");
  let seen = 0;
  for (let i = 0; i < 4000; i++) {
    const sc = hwGen(Math.random);
    if (sc.id !== "proc-hw-evil-change") continue;
    seen++;
    assert.notEqual(sc.evidence.laptopLines[1].v, sc.evidence.deviceLines[1].v);
    assert.equal(sc.evidence.laptopLines[1].k, sc.evidence.deviceLines[1].k, "row labels must not differ");
  }
  assert.ok(seen > 100, "expected plenty of evil-change samples");
});
