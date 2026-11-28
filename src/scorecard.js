/**
 * Generates Wordle-style shareable text and a crisp 1200x630 PNG scorecard
 * purely on an HTML5 Canvas — zero servers, zero tracking.
 */

import { SITE_CONFIG } from "./config.js";

export function getRank(survivedCount, totalCount) {
  const ratio = totalCount > 0 ? survivedCount / totalCount : 0;
  if (ratio === 1) return { title: "SOVEREIGN CITADEL", badge: "UNREKTABLE", color: "#38d996" };
  if (ratio >= 0.75) return { title: "HARDENED HODLER", badge: "STRONG", color: "#f7931a" };
  if (ratio >= 0.5) return { title: "BATTLE-SCARRED", badge: "NEEDS DRILLS", color: "#f2c94c" };
  return { title: "TOTALED / REKT", badge: "NGMI (YET)", color: "#ff4d5a" };
}

export function buildShareText({ mode, dayNum, results, finalStackBtc, startingStackBtc }) {
  const survived = results.filter((r) => r.survived).length;
  const total = results.length;
  const grid = results.map((r) => (r.survived ? "🟩" : "🟥")).join("");
  const rank = getRank(survived, total);
  const header =
    mode === "daily"
      ? `DON'T GET REKT · Daily #${dayNum}`
      : `DON'T GET REKT · Full Campaign`;

  const worstFail = results.find((r) => !r.survived);
  const failLine = worstFail
    ? `Rekt by: ${worstFail.scenario.title}`
    : `Zero losses — 100% stack defended!`;

  return [
    `${header}`,
    `${grid} ${survived}/${total} (${rank.title})`,
    `Stack left: ${finalStackBtc.toFixed(2)} / ${startingStackBtc.toFixed(2)} BTC`,
    failLine,
    `Test your self-custody → ${SITE_CONFIG.shareUrl}`,
  ].join("\n");
}

export function renderScorecardCanvas(canvas, { mode, dayNum, results, finalStackBtc, startingStackBtc }) {
  const w = 1200;
  const h = 630;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const survived = results.filter((r) => r.survived).length;
  const total = results.length;
  const rank = getRank(survived, total);

  // Background
  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, w, h);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = rank.color;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Header
  ctx.fillStyle = "#f7931a";
  ctx.font = "bold 28px monospace";
  ctx.fillText("₿ DON'T GET REKT // SELF-CUSTODY REPORT CARD", 64, 92);

  ctx.fillStyle = "#9aa4b2";
  ctx.font = "22px monospace";
  const modeLabel = mode === "daily" ? `DAILY GAUNTLET #${dayNum}` : "FULL 8-CRISIS CAMPAIGN";
  ctx.fillText(modeLabel, 64, 130);

  // Big Rank & Score
  ctx.fillStyle = rank.color;
  ctx.font = "bold 64px monospace";
  ctx.fillText(rank.title, 64, 224);

  ctx.fillStyle = "#eef2f6";
  ctx.font = "bold 36px monospace";
  ctx.fillText(
    `SCORE: ${survived}/${total}   ·   STACK KEPT: ${finalStackBtc.toFixed(2)} / ${startingStackBtc.toFixed(2)} BTC`,
    64,
    284
  );

  // Result tiles
  const tileSize = results.length > 8 ? 50 : 64;
  const gap = results.length > 8 ? 12 : 16;
  results.forEach((r, i) => {
    const x = 64 + i * (tileSize + gap);
    const y = 324;
    ctx.fillStyle = r.survived ? "#163d2d" : "#44171d";
    ctx.fillRect(x, y, tileSize, tileSize);
    ctx.strokeStyle = r.survived ? "#38d996" : "#ff4d5a";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, tileSize, tileSize);

    ctx.fillStyle = r.survived ? "#38d996" : "#ff4d5a";
    ctx.font = `bold ${results.length > 8 ? 28 : 34}px monospace`;
    ctx.fillText(r.survived ? "✓" : "✗", x + (results.length > 8 ? 15 : 20), y + (results.length > 8 ? 36 : 44));
  });

  // Scenario summary lines (up to 10 in two columns)
  ctx.font = "19px monospace";
  results.slice(0, 5).forEach((r, idx) => {
    ctx.fillStyle = r.survived ? "#38d996" : "#ff4d5a";
    const status = r.survived ? "[OK]  " : "[REKT]";
    ctx.fillText(`${status} ${r.scenario.title}`, 64, 428 + idx * 27);
  });
  if (results.length > 5) {
    results.slice(5, 10).forEach((r, idx) => {
      ctx.fillStyle = r.survived ? "#38d996" : "#ff4d5a";
      const status = r.survived ? "[OK]  " : "[REKT]";
      ctx.fillText(`${status} ${r.scenario.title}`, 610, 428 + idx * 27);
    });
  }

  // Footer URL
  ctx.fillStyle = "#9aa4b2";
  ctx.font = "20px monospace";
  ctx.fillText(`PLAY FREE (OFFLINE · NO TRACKING): ${SITE_CONFIG.shareUrl}`, 64, 580);
}
