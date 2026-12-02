// Regression tests for the security audit fixes.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

test("index.html ships a strict Content-Security-Policy and no inline script", () => {
  const html = read("index.html");
  const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)?.[1] || "";
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'none'/);
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => !/application\/ld\+json/.test(m[1]));
  for (const m of scripts) assert.match(m[1], /\bsrc=/, "every executable script is an external file");
  assert.ok(read("sw.js").includes("./theme-init.js"), "the theme script is cached for offline use");
});

test("saved stats can only render as whole numbers", () => {
  const app = read("src/app.js");
  const src = app.slice(app.indexOf("const count ="), app.indexOf("function saveRunStats"));
  const store = { v: JSON.stringify({ runs: "<img src=x onerror=alert(1)>", dailyStreak: "7<script>", bestEndless: { a: 1 }, lastDailyScore: "<b>9/10</b>", bestStack: "x" }) };
  globalThis.localStorage = { getItem: () => store.v };
  const STORAGE_KEY = "k";
  const loadStats = new Function("localStorage", "STORAGE_KEY", `${src}; return loadStats;`)(globalThis.localStorage, STORAGE_KEY);
  const s = loadStats();
  assert.equal(s.runs, 0);
  assert.equal(s.dailyStreak, 0);
  assert.equal(s.bestEndless, 0);
  assert.equal(s.lastDailyScore, "");
  assert.equal(s.bestStack, 0);
  store.v = JSON.stringify({ runs: 12, dailyStreak: 3, lastDailyScore: "9/10" });
  assert.deepEqual([loadStats().runs, loadStats().dailyStreak, loadStats().lastDailyScore], [12, 3, "9/10"]);
});
