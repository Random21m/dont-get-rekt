/**
 * Generates Wordle-style shareable text and a crisp 1200x630 PNG scorecard
 * purely on an HTML5 Canvas — supports Daily, Endless, and Drill modes.
 */

import { SITE_CONFIG } from "./config.js";

export function getRank(survivedCount, totalCount, mode = "daily") {
  if (mode === "endless") {
    if (survivedCount >= 15) return { title: "CYPHERPUNK LEGEND", badge: `${survivedCount} SURVIVED`, color: "#38d996" };
    if (survivedCount >= 8) return { title: "SOVEREIGN CITADEL", badge: `${survivedCount} SURVIVED`, color: "#f7931a" };
    if (survivedCount >= 4) return { title: "HARDENED HODLER", badge: `${survivedCount} SURVIVED`, color: "#f2c94c" };
    return { title: "REKT EARLY", badge: `${survivedCount} SURVIVED`, color: "#ff4d5a" };
  }
  const ratio = totalCount > 0 ? survivedCount / totalCount : 0;
  if (ratio === 1) return { title: "SOVEREIGN CITADEL", badge: "UNREKTABLE", color: "#38d996" };
  if (ratio >= 0.75) return { title: "HARDENED HODLER", badge: "STRONG", color: "#f7931a" };
  if (ratio >= 0.5) return { title: "BATTLE-SCARRED", badge: "NEEDS DRILLS", color: "#f2c94c" };
  return { title: "TOTALED / REKT", badge: "NGMI (YET)", color: "#ff4d5a" };
}

export function buildShareText({ mode, dayNum, results, finalStackBtc, startingStackBtc }) {
  const survived = results.filter((r) => r.survived).length;
  const total = results.length;
  const grid = results
    .slice(0, 20)
    .map((r) => (r.survived ? "🟩" : "🟥"))
    .join("");
  const rank = getRank(survived, total, mode);
  const header =
    mode === "daily"
      ? `DON'T GET REKT · Daily #${dayNum}`
      : mode === "endless"
        ? `DON'T GET REKT · Endless Mode`
        : `DON'T GET REKT · 14-Crisis Full Drill`;

  const worstFail = results.find((r) => !r.survived);
  const failLine = worstFail
    ? `Caught by: ${worstFail.scenario.title}`
    : `Zero losses — 100% stack defended!`;

  return [
    header,
    `${grid}${total > 20 ? "…" : ""} ${survived}/${total} (${rank.title})`,
    `Stack left: ${finalStackBtc.toFixed(2)} / ${startingStackBtc.toFixed(2)} BTC`,
    failLine,
    `Try to beat me → ${SITE_CONFIG.shareUrl}`,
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
  const rank = getRank(survived, total, mode);

  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, w, h);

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

  ctx.strokeStyle = rank.color;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  ctx.fillStyle = "#f7931a";
  ctx.font = "bold 28px monospace";
  ctx.fillText("₿ DON'T GET REKT // SELF-CUSTODY REPORT CARD", 64, 92, w - 128);

  ctx.fillStyle = "#9aa4b2";
  ctx.font = "22px monospace";
  const modeLabel =
    mode === "daily"
      ? `DAILY GAUNTLET #${dayNum}`
      : mode === "endless"
        ? `ENDLESS SURVIVAL MODE (${total} ROUNDS)`
        : "14-CRISIS FULL DRILL";
  ctx.fillText(modeLabel, 64, 130, w - 128);

  ctx.fillStyle = rank.color;
  ctx.font = "bold 62px monospace";
  ctx.fillText(rank.title, 64, 224, w - 128);

  ctx.fillStyle = "#eef2f6";
  ctx.font = "bold 34px monospace";
  ctx.fillText(
    `SURVIVED: ${survived}/${total}   ·   STACK KEPT: ${finalStackBtc.toFixed(2)} / ${startingStackBtc.toFixed(2)} BTC`,
    64,
    284,
    w - 128
  );

  // Up to 16 crisp tiles in one row
  const visible = results.slice(0, 16);
  const tileSize = visible.length > 10 ? 48 : 60;
  const gap = visible.length > 10 ? 10 : 14;
  visible.forEach((r, i) => {
    const x = 64 + i * (tileSize + gap);
    const y = 320;
    ctx.fillStyle = r.survived ? "#163d2d" : "#44171d";
    ctx.fillRect(x, y, tileSize, tileSize);
    ctx.strokeStyle = r.survived ? "#38d996" : "#ff4d5a";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, tileSize, tileSize);

    ctx.fillStyle = r.survived ? "#38d996" : "#ff4d5a";
    ctx.font = `bold ${visible.length > 10 ? 26 : 32}px monospace`;
    ctx.fillText(r.survived ? "✓" : "✗", x + (visible.length > 10 ? 14 : 18), y + (visible.length > 10 ? 34 : 42));
  });
  if (results.length > 16) {
    const extraX = 64 + 16 * (tileSize + gap) + 6;
    ctx.fillStyle = "#9aa4b2";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`+${results.length - 16}`, extraX, 353, w - extraX - 48);
  }

  // Recent 10 breakdown lines in 2 columns
  ctx.font = "19px monospace";
  const recent = results.slice(-10);
  recent.slice(0, 5).forEach((r, idx) => {
    ctx.fillStyle = r.survived ? "#38d996" : "#ff4d5a";
    const status = r.survived ? "[OK]  " : "[REKT]";
    ctx.fillText(`${status} ${r.scenario.title}`, 64, 424 + idx * 27, 520);
  });
  if (recent.length > 5) {
    recent.slice(5, 10).forEach((r, idx) => {
      ctx.fillStyle = r.survived ? "#38d996" : "#ff4d5a";
      const status = r.survived ? "[OK]  " : "[REKT]";
      ctx.fillText(`${status} ${r.scenario.title}`, 610, 424 + idx * 27, 520);
    });
  }

  ctx.fillStyle = "#9aa4b2";
  ctx.font = "20px monospace";
  ctx.fillText(`PLAY FREE (OFFLINE · NO TRACKING): ${SITE_CONFIG.shareUrl}`, 64, 580, w - 128);
}
