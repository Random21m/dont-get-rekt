/**
 * Generates Wordle-style shareable text and a crisp 1200x630 PNG scorecard
 * purely on an HTML5 Canvas — supports Daily, Endless, and Drill modes.
 */

import { SITE_CONFIG } from "./config.js";

export function getRank(survivedCount, totalCount, mode = "daily") {
  if (mode === "endless") {
    if (survivedCount >= 15) return { title: "CYPHERPUNK LEGEND", badge: `${survivedCount} SURVIVED`, color: "#48c774", tone: "green" };
    if (survivedCount >= 8) return { title: "SOVEREIGN CITADEL", badge: `${survivedCount} SURVIVED`, color: "#e59b47", tone: "amber" };
    if (survivedCount >= 4) return { title: "HARDENED HODLER", badge: `${survivedCount} SURVIVED`, color: "#e2b64b", tone: "gold" };
    return { title: "REKT EARLY", badge: `${survivedCount} SURVIVED`, color: "#e5655d", tone: "red" };
  }
  const ratio = totalCount > 0 ? survivedCount / totalCount : 0;
  if (ratio === 1) return { title: "SOVEREIGN CITADEL", badge: "UNREKTABLE", color: "#48c774", tone: "green" };
  if (ratio >= 0.75) return { title: "HARDENED HODLER", badge: "STRONG", color: "#e59b47", tone: "amber" };
  if (ratio >= 0.5) return { title: "BATTLE-SCARRED", badge: "NEEDS DRILLS", color: "#e2b64b", tone: "gold" };
  return { title: "TOTALED / REKT", badge: "NGMI (YET)", color: "#e5655d", tone: "red" };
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

function fillRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function strokeRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();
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
  const sans = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';

  // Soft studio charcoal backdrop (no pitch black, no grid lines)
  const bgGrad = ctx.createRadialGradient(w * 0.5, 0, 40, w * 0.5, h * 0.4, w * 0.75);
  bgGrad.addColorStop(0, "#26282f");
  bgGrad.addColorStop(0.55, "#1b1c21");
  bgGrad.addColorStop(1, "#141519");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Elevated inner surface card
  ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
  fillRoundRect(ctx, 32, 32, w - 64, h - 64, 28);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.lineWidth = 1.5;
  strokeRoundRect(ctx, 32, 32, w - 64, h - 64, 28);

  // Header eyebrow
  ctx.fillStyle = "#e59b47";
  ctx.font = `600 22px ${sans}`;
  ctx.fillText("Don't Get Rekt  ·  Self-Custody Report Card", 72, 92, w - 144);

  const modeLabel =
    mode === "daily"
      ? `Daily Gauntlet #${dayNum}`
      : mode === "endless"
        ? `Endless Survival Mode (${total} ${total === 1 ? "Round" : "Rounds"})`
        : "14-Crisis Full Drill";
  ctx.fillStyle = "#9898a2";
  ctx.font = `500 20px ${sans}`;
  ctx.fillText(modeLabel, 72, 124, w - 144);

  // Rank headline
  ctx.fillStyle = rank.color;
  ctx.font = `700 56px ${sans}`;
  ctx.fillText(rank.title, 72, 206, w - 144);

  // Key stats line
  ctx.fillStyle = "#ececf0";
  ctx.font = `600 28px ${sans}`;
  ctx.fillText(
    `Survived ${survived} / ${total}   ·   Stack Kept: ${finalStackBtc.toFixed(2)} / ${startingStackBtc.toFixed(2)} BTC`,
    72,
    256,
    w - 144
  );

  // Up to 16 soft rounded status tiles
  const visible = results.slice(0, 16);
  const tileSize = visible.length > 10 ? 46 : 56;
  const gap = visible.length > 10 ? 10 : 12;
  visible.forEach((r, i) => {
    const x = 72 + i * (tileSize + gap);
    const y = 292;
    ctx.fillStyle = r.survived ? "rgba(72, 199, 116, 0.16)" : "rgba(229, 101, 93, 0.16)";
    fillRoundRect(ctx, x, y, tileSize, tileSize, 13);
    ctx.strokeStyle = r.survived ? "rgba(72, 199, 116, 0.45)" : "rgba(229, 101, 93, 0.45)";
    ctx.lineWidth = 1.5;
    strokeRoundRect(ctx, x, y, tileSize, tileSize, 13);

    ctx.fillStyle = r.survived ? "#48c774" : "#f0857e";
    ctx.font = `700 ${visible.length > 10 ? 22 : 26}px ${sans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(r.survived ? "✓" : "✕", x + tileSize / 2, y + tileSize / 2 + 1);
  });
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (results.length > 16) {
    const extraX = 72 + 16 * (tileSize + gap) + 6;
    ctx.fillStyle = "#9898a2";
    ctx.font = `600 22px ${sans}`;
    ctx.fillText(`+${results.length - 16}`, extraX, 326, w - extraX - 64);
  }

  // Subtle divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(72, 376);
  ctx.lineTo(w - 72, 376);
  ctx.stroke();

  // Recent 10 breakdown lines in 2 clean columns
  ctx.font = `500 18px ${sans}`;
  const recent = results.slice(-10);
  recent.slice(0, 5).forEach((r, idx) => {
    const y = 412 + idx * 28;
    ctx.fillStyle = r.survived ? "#48c774" : "#f0857e";
    ctx.fillText(r.survived ? "✓" : "✕", 72, y);
    ctx.fillStyle = "#d4d4dc";
    ctx.fillText(r.scenario.title, 98, y, 490);
  });
  if (recent.length > 5) {
    recent.slice(5, 10).forEach((r, idx) => {
      const y = 412 + idx * 28;
      ctx.fillStyle = r.survived ? "#48c774" : "#f0857e";
      ctx.fillText(r.survived ? "✓" : "✕", 620, y);
      ctx.fillStyle = "#d4d4dc";
      ctx.fillText(r.scenario.title, 646, y, 480);
    });
  }

  // Quiet footer
  ctx.fillStyle = "#8e8e98";
  ctx.font = `500 18px ${sans}`;
  ctx.fillText(`Play free · Offline · Zero tracking · ${SITE_CONFIG.shareUrl}`, 72, 574, w - 144);
}
