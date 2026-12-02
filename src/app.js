import { SITE_CONFIG } from "./config.js?v=20";
import { sfx } from "./audio.js?v=20";
import {
  STARTING_STACK_BTC,
  FIELD_GUIDE_TOPICS,
  getDayNumber,
  generateRun,
  generateNextEndlessCrisis,
  evaluateAction,
} from "./scenarios.js";
import { buildShareText, getRank, renderScorecardCanvas } from "./scorecard.js?v=20";

const STORAGE_KEY = "dont_get_rekt_stats_v2";

const state = {
  screen: "home", // home | play | debrief | summary
  mode: "daily", // daily | endless | drill
  panicMode: true, // Brutal 15s->8s clock ON by default!
  timeLeft: 15,
  timerId: null,
  dayNum: getDayNumber(),
  queue: [],
  recentFamilies: [],
  index: 0,
  stackBtc: STARTING_STACK_BTC,
  results: [],
  lastOutcome: null,
  hardwareInspected: false,
  diffRevealed: false,
  selectedUtxos: new Set(),
  lastModalTrigger: null,
};

function getBaseTimeLeft() {
  return state.mode === "endless" ? Math.max(8, 15 - Math.floor(state.index / 2)) : 15;
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "instant" });
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
  sfx.stopChaos();
}

function syncChaosUi() {
  const topBtn = document.getElementById("btn-chaos-top");
  if (topBtn) {
    topBtn.textContent = sfx.chaosEnabled ? "🌪 Chaos: ON" : "🌪 Chaos: OFF";
    topBtn.classList.toggle("chaos-on", sfx.chaosEnabled);
    topBtn.setAttribute("aria-pressed", String(sfx.chaosEnabled));
  }
  const homeChk = document.getElementById("toggle-chaos");
  if (homeChk) homeChk.checked = sfx.chaosEnabled;
  const muteBtn = document.getElementById("btn-mute");
  if (muteBtn) {
    muteBtn.textContent = sfx.muted ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-label", sfx.muted ? "Unmute sound" : "Mute sound");
  }
}

function startTimerIfPanic() {
  stopTimer();
  if (state.screen === "play" && sfx.chaosEnabled) {
    sfx.startChaos();
  }
  if (!state.panicMode || state.screen !== "play") return;
  // Brutal clock: 15s base, tightening down to 8s in Endless!
  state.timeLeft = getBaseTimeLeft();
  const initialEl = document.getElementById("panic-clock");
  if (initialEl) {
    initialEl.textContent = `⏱ ${state.timeLeft}s`;
    initialEl.classList.toggle("clock-urgent", state.timeLeft <= 5);
  }
  state.timerId = setInterval(() => {
    state.timeLeft -= 1;
    const el = document.getElementById("panic-clock");
    if (el) {
      el.textContent = `⏱ ${state.timeLeft}s`;
      if (state.timeLeft <= 5) {
        el.classList.add("clock-urgent");
        sfx.tickUrgent(state.timeLeft);
      }
    }
    if (state.timeLeft <= 0) {
      stopTimer();
      handleTimeout();
    }
  }, 1000);
}

function handleTimeout() {
  const scenario = state.queue[state.index];
  if (!scenario || state.screen !== "play") return;
  const lost = state.mode === "endless" ? state.stackBtc : Math.min(scenario.stakeBtc, state.stackBtc);
  state.stackBtc = Math.max(0, +(state.stackBtc - lost).toFixed(8));
  state.lastOutcome = {
    survived: false,
    title: "REKT — CLOCK EXPIRED",
    text: `You froze under pressure on "${scenario.title}" and lost ${lost.toFixed(2)} BTC.`,
    lostBtc: lost,
    scenario,
  };
  state.results.push({ scenario, survived: false, lostBtc: lost });
  sfx.rekt();
  state.screen = "debrief";
  render();
  scrollToTop();
}

function loadStats() {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

function saveRunStats(mode, dayNum, survived, total, stackBtc) {
  try {
    const stats = loadStats();
    stats.runs = (stats.runs || 0) + 1;
    stats.bestStack = Math.max(stats.bestStack || 0, stackBtc);
    if (mode === "endless") {
      stats.bestEndless = Math.max(stats.bestEndless || 0, survived);
    }
    if (mode === "daily") {
      stats.lastDailyDay = dayNum;
      stats.lastDailyScore = `${survived}/${total}`;
      stats.dailyStreak =
        stats.prevDailyDay === dayNum - 1
          ? (stats.dailyStreak || 0) + 1
          : stats.prevDailyDay === dayNum
            ? stats.dailyStreak || 1
            : 1;
      stats.prevDailyDay = dayNum;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore private browsing storage restrictions
  }
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatChunked(str, grouped) {
  if (!grouped) return esc(str);
  return esc(str).replace(/(.{4})/g, "$1 ").trim();
}

function resetScenarioInteraction() {
  state.hardwareInspected = false;
  state.diffRevealed = false;
  state.selectedUtxos = new Set();
}

function startRun(mode) {
  sfx.click();
  stopTimer();
  state.mode = mode;
  state.index = 0;
  state.stackBtc = STARTING_STACK_BTC;
  state.results = [];
  state.recentFamilies = [];
  state.lastOutcome = null;
  resetScenarioInteraction();

  if (mode === "daily") {
    const run = generateRun({ mode: "daily", count: 10 });
    state.dayNum = run.dayNum;
    state.queue = run.scenarios;
  } else if (mode === "drill") {
    const run = generateRun({ mode: "drill", count: 14 });
    state.dayNum = run.dayNum;
    state.queue = run.scenarios;
  } else {
    const first = generateNextEndlessCrisis([]);
    state.recentFamilies.push(first.family);
    state.queue = [first];
  }

  state.timeLeft = getBaseTimeLeft();
  state.screen = "play";
  render();
  scrollToTop();
  startTimerIfPanic();
}

function finishRun() {
  stopTimer();
  const survived = state.results.filter((r) => r.survived).length;
  saveRunStats(state.mode, state.dayNum, survived, state.results.length, state.stackBtc);
  state.screen = "summary";
  if (state.results.length > 0 && survived === state.results.length) sfx.victory();
  render();
  scrollToTop();
}

function handleAction(actionId) {
  if (state.screen !== "play") return;
  const scenario = state.queue[state.index];
  const action = scenario.actions.find((a) => a.id === actionId);
  if (!action) return;

  if (action.correct === "utxo-dynamic" && state.selectedUtxos.size === 0) {
    const notice = document.getElementById("utxo-warning");
    if (notice) notice.textContent = "Select at least one UTXO first.";
    sfx.click();
    return;
  }

  stopTimer();
  const outcome = evaluateAction(scenario, action, [...state.selectedUtxos]);
  // Endless Mode = Sudden Death: ONE wrong call drains the entire stack!
  const actualLoss = Math.min(
    state.stackBtc,
    !outcome.survived && state.mode === "endless" ? state.stackBtc : outcome.lostBtc
  );
  state.stackBtc = Math.max(0, +(state.stackBtc - actualLoss).toFixed(8));
  state.lastOutcome = { ...outcome, lostBtc: actualLoss, scenario };
  state.results.push({ scenario, survived: outcome.survived, lostBtc: actualLoss });

  if (outcome.survived) sfx.survive();
  else sfx.rekt();

  state.screen = "debrief";
  render();
  scrollToTop();
}

function nextScenario() {
  sfx.click();
  stopTimer();
  resetScenarioInteraction();

  if (state.mode === "endless") {
    if (state.stackBtc <= 0) {
      finishRun();
      return;
    }
    state.index += 1;
    const next = generateNextEndlessCrisis(state.recentFamilies);
    state.recentFamilies.push(next.family);
    state.queue.push(next);
    state.timeLeft = getBaseTimeLeft();
    state.screen = "play";
    render();
    scrollToTop();
    startTimerIfPanic();
    return;
  }

  state.index += 1;
  if (state.index >= state.queue.length) {
    finishRun();
  } else {
    state.timeLeft = getBaseTimeLeft();
    state.screen = "play";
    render();
    scrollToTop();
    startTimerIfPanic();
  }
}

function getActiveSponsors() {
  const list = Array.isArray(SITE_CONFIG.sponsors)
    ? SITE_CONFIG.sponsors
    : SITE_CONFIG.sponsor
      ? [SITE_CONFIG.sponsor]
      : [];
  return list.filter((s) => s && s.enabled !== false);
}

function renderSponsorItem(sp, extraClass = "") {
  return `
    <a class="sponsor-bar sponsor-bar-active ${extraClass}" href="${esc(sp.url)}" target="_blank" rel="noopener noreferrer">
      <span class="sponsor-pill">${esc(sp.label || "SPONSOR")}</span>
      <span class="sponsor-text"><strong>${esc(sp.name)}</strong> — ${esc(sp.pitch)}</span>
      <span class="sponsor-cta">${esc(sp.ctaText || "Learn More →")}</span>
    </a>
  `;
}

function renderSponsorBar() {
  const active = getActiveSponsors().filter((s) => s.banner !== false);
  if (active.length > 0) {
    const note =
      SITE_CONFIG.sponsorMetaNote ||
      "Bitcoin-only sponsors · Zero tracking pixels.";
    return `
      <div class="sponsor-wrap">
        <div class="sponsor-list">
          ${active.map((sp) => renderSponsorItem(sp)).join("")}
        </div>
        <div class="sponsor-meta">
          <span>${esc(note)}</span>
          <button class="link-btn" data-open-modal="sponsor" type="button">Claim an open sponsor slot →</button>
        </div>
      </div>
    `;
  }
  const fb = SITE_CONFIG.sponsorFallback || {
    label: "OPEN SPONSOR SLOT",
    pitch: "Reach high-intent self-custody Bitcoiners right when they're learning hardware & backup security.",
    ctaText: "Sponsor a Level →",
  };
  return `
    <button class="sponsor-bar sponsor-bar-btn" data-open-modal="sponsor" type="button">
      <span class="sponsor-pill">${esc(fb.label)}</span>
      <span class="sponsor-text">${esc(fb.pitch)}</span>
      <span class="sponsor-cta">${esc(fb.ctaText)}</span>
    </button>
  `;
}

function renderDebriefSponsors(scenario) {
  const matches = getActiveSponsors().filter((sp) => {
    const catMatch = Array.isArray(sp.debriefCategories) && sp.debriefCategories.includes(scenario.category);
    const remMatch = Array.isArray(sp.debriefRemedyKeys) && sp.debriefRemedyKeys.includes(scenario.remedyKey);
    return catMatch || remMatch;
  });
  if (matches.length === 0) return "";
  return `
    <div class="sponsor-list sponsor-debrief">
      ${matches.map((sp) => renderSponsorItem(sp)).join("")}
    </div>
  `;
}

function renderHome() {
  const stats = loadStats();
  const dailyNum = getDayNumber();
  return `
    <section class="panel hero">
      <img class="hero-logo" src="./icon-192.png?v=20" alt="DON'T GET REKT shield logo" width="96" height="96" />
      <div class="eyebrow">ENTROPY-GENERATED BITCOIN SURVIVAL · ZERO TRACKING</div>
      <h1>DON'T GET <span class="accent-red">REKT</span></h1>
      <p class="lead">
        You start with <strong>2.10 BTC</strong> (simulated). Every run uses fresh CSPRNG addresses,
        hashes, fees, and UTXOs—mixing <strong>real attacks</strong> with <strong>clean transactions</strong>.
        Inspect carefully: blindly clicking Reject fails too!
      </p>

      <div class="cta-row">
        <button class="btn btn-primary" data-start="daily" type="button">
          ▶ Daily Gauntlet #${dailyNum} <span class="btn-sub" id="daily-clock-sub">${state.panicMode ? "10 Crises · 15s Clock" : "10 Crises · Untimed"}</span>
        </button>
        <button class="btn btn-endless" data-start="endless" type="button">
          ♾️ Sudden Death Endless <span class="btn-sub">1 Mistake = Wiped</span>
        </button>
        <button class="btn btn-secondary" data-start="drill" type="button">
          14-Crisis Full Drill <span class="btn-sub">All 14 Vectors</span>
        </button>
      </div>

      <div class="toggle-row">
        <label class="panic-toggle">
          <input type="checkbox" id="toggle-panic" ${state.panicMode ? "checked" : ""} />
          <span>⏱ <strong>Live Clock</strong> (15s → 8s)</span>
        </label>
        <label class="panic-toggle">
          <input type="checkbox" id="toggle-chaos" ${sfx.chaosEnabled ? "checked" : ""} />
          <span>🌪 <strong>Chaos Noise</strong> (static, pings & heartbeat)</span>
        </label>
      </div>

      ${stats.runs
      ? `<div class="stats-strip">
               <span>Runs: <strong>${stats.runs}</strong></span>
               <span>Daily Streak: <strong>${stats.dailyStreak || 0}</strong></span>
               <span>Best Endless: <strong>${stats.bestEndless || 0} survived</strong></span>
             </div>`
      : `<div class="stats-strip">
               <span>CSPRNG Entropy</span>
               <span>Attack OR Legit</span>
               <span>Zero Real Keys</span>
             </div>`
    }
    </section>

    <section class="grid-3">
      <article class="mini-card">
        <h3>1. Seedphrase-Grade Random</h3>
        <p>Every run generates brand-new Bech32 addresses, 64-char SHA-256 hashes, hardware outputs, and Lightning invoices.</p>
      </article>
      <article class="mini-card">
        <h3>2. Real Traps & Clean Txs</h3>
        <p>Buttons are neutral and shuffled. Some screens are traps; some are 100% legit. Inspect—don't guess!</p>
      </article>
      <article class="mini-card">
        <h3>3. Flex Your Streak</h3>
        <p>Share your Daily 🟩🟥 grid or Endless Survival PNG Report Card on X & Nostr.</p>
      </article>
    </section>

    ${renderSponsorBar()}

    <section class="panel guide-section" aria-label="Bitcoin Self-Custody Field Guide">
      <div class="eyebrow">FREE SELF-CUSTODY FIELD GUIDE</div>
      <h2>How Normal People Lose Bitcoin — And How To Stay Safe</h2>
      <p class="muted">
        Every procedural and situational crisis in <strong>DON'T GET REKT</strong> is modeled on real-world attacks.
      </p>
      <div class="guide-grid">
        ${FIELD_GUIDE_TOPICS.map(
      (t) => `
            <details class="guide-item">
              <summary><span class="cat-badge">${esc(t.category)}</span> ${esc(t.title)}</summary>
              <p>${esc(t.brief)}</p>
            </details>
          `
    ).join("")}
      </div>
    </section>
  `;
}

function renderEvidence(scenario) {
  const ev = scenario.evidence;

  if (ev.type === "compare") {
    const leftHtml = formatChunked(ev.leftValue, state.diffRevealed);
    const rightHtml = formatChunked(ev.rightValue, state.diffRevealed);
    return `
      <div class="evidence-box">
        <div class="code-field">
          <div class="field-label">${esc(ev.leftLabel)}</div>
          <div class="mono-box">${leftHtml}</div>
        </div>
        <div class="code-field">
          <div class="field-label">${esc(ev.rightLabel)}</div>
          <div class="mono-box">${rightHtml}</div>
        </div>
        <div class="evidence-tools">
          <button class="btn-tiny" id="toggle-diff" type="button">
            ${state.diffRevealed ? "Continuous String" : "⌗ Group by 4 Chars"}
          </button>
          <span class="hint">${esc(ev.hint)}</span>
        </div>
      </div>
    `;
  }

  if (ev.type === "hardware-inspect") {
    return `
      <div class="evidence-box">
        <div class="split-screens">
          <div class="screen-mock laptop-mock">
            <div class="mock-bar">${esc(ev.laptopTitle)}</div>
            ${ev.laptopLines
        .map((l) => `<div class="mock-row"><span>${esc(l.k)}</span><code>${esc(l.v)}</code></div>`)
        .join("")}
          </div>

          <div class="screen-mock hw-mock ${state.hardwareInspected ? "hw-lit" : ""}">
            <div class="mock-bar">${esc(ev.deviceTitle)}</div>
            ${state.hardwareInspected
        ? ev.deviceLines
          .map((l) => `<div class="mock-row"><span>${esc(l.k)}</span><code>${esc(l.v)}</code></div>`)
          .join("")
        : `<div class="hw-locked">
                     <p>Device waiting for verification...</p>
                     <button class="btn btn-secondary" id="inspect-hw" type="button">
                       📟 Look at Hardware Signer Screen
                     </button>
                   </div>`
      }
          </div>
        </div>
      </div>
    `;
  }

  if (ev.type === "chat") {
    return `
      <div class="evidence-box chat-box">
        <div class="chat-header">
          <strong>${esc(ev.sender)}</strong>
          <span class="badge-muted">${esc(ev.badge)}</span>
        </div>
        ${ev.messages.map((m) => `<div class="chat-bubble">${esc(m)}</div>`).join("")}
        <div class="status-note">💡 ${esc(ev.statusNote)}</div>
      </div>
    `;
  }

  if (ev.type === "utxo-picker") {
    const selectedTotal = ev.utxos
      .filter((u) => state.selectedUtxos.has(u.id))
      .reduce((acc, u) => acc + u.amountBtc, 0);
    return `
      <div class="evidence-box">
        <div class="field-label">INVOICE AMOUNT: <strong>${ev.targetBtc.toFixed(4)} BTC</strong> · SELECTED: <strong>${selectedTotal.toFixed(8)} BTC</strong></div>
        <div class="utxo-list">
          ${ev.utxos
        .map((u) => {
          const checked = state.selectedUtxos.has(u.id);
          return `
                <label class="utxo-row ${checked ? "utxo-selected" : ""}">
                  <input type="checkbox" data-utxo="${esc(u.id)}" ${checked ? "checked" : ""} />
                  <span class="utxo-main">
                    <strong>${esc(u.label)}</strong>
                    <span class="utxo-tag tag-${u.tag.toLowerCase().replace(/\s+/g, "-")}">${esc(u.tag)}</span>
                  </span>
                  <code class="utxo-amt">${u.amountBtc.toFixed(8)} BTC</code>
                </label>
              `;
        })
        .join("")}
        </div>
        <div id="utxo-warning" class="hint-warn" role="alert"></div>
      </div>
    `;
  }

  if (ev.type === "tx-summary") {
    return `
      <div class="evidence-box">
        <div class="mock-bar">INSPECTION SUMMARY</div>
        ${ev.rows
        .map((r) => `<div class="mock-row"><span>${esc(r.k)}</span><code>${esc(r.v)}</code></div>`)
        .join("")}
      </div>
    `;
  }

  if (ev.type === "checklist") {
    return `
      <div class="evidence-box">
        <div class="mock-bar">SITUATION DETAILS</div>
        <ul class="inv-list">
          ${ev.items.map((item) => `<li>${esc(item)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  if (ev.type === "email") {
    return `
      <div class="evidence-box email-box">
        <div class="email-meta"><strong>From:</strong> <code>${esc(ev.from)}</code></div>
        <div class="email-meta"><strong>Subject:</strong> ${esc(ev.subject)}</div>
        <p class="email-body">${esc(ev.body)}</p>
        <div class="mono-box">${esc(ev.cta)}</div>
      </div>
    `;
  }

  return "";
}

function renderHudPips() {
  if (state.mode === "endless") {
    return state.results
      .slice(-10)
      .map((r) => `<span class="pip ${r.survived ? "pip-ok" : "pip-bad"}"></span>`)
      .join("");
  }
  return state.queue
    .map((_, i) => {
      if (i < state.results.length) {
        return `<span class="pip ${state.results[i].survived ? "pip-ok" : "pip-bad"}"></span>`;
      }
      if (i === state.index && state.screen === "play") {
        return `<span class="pip pip-now"></span>`;
      }
      return `<span class="pip"></span>`;
    })
    .join("");
}

function renderPlay() {
  const scenario = state.queue[state.index];
  const isEndless = state.mode === "endless";
  const survivedSoFar = state.results.filter((r) => r.survived).length;
  const pct = isEndless
    ? Math.min(100, Math.round((state.stackBtc / STARTING_STACK_BTC) * 100))
    : Math.round(((state.index + 1) / state.queue.length) * 100);

  return `
    <div class="hud">
      <div class="hud-left">
        <span class="hud-label">${state.mode === "daily"
      ? `DAILY #${state.dayNum}`
      : isEndless
        ? `ENDLESS · ROUND ${state.index + 1}`
        : "14-CRISIS FULL DRILL"
    }</span>
        <strong>${isEndless ? `${survivedSoFar} survived` : `${state.index + 1} / ${state.queue.length}`}</strong>
        <span class="pip-row" aria-hidden="true">${renderHudPips()}</span>
      </div>
      <div class="hud-right">
        ${state.panicMode ? `<span id="panic-clock" class="clock-pill ${state.timeLeft <= 5 ? "clock-urgent" : ""}">⏱ ${state.timeLeft}s</span>` : ""}
        <div class="stack-pill ${state.stackBtc <= 0.6 ? "stack-hurt" : ""}">
          STACK: <strong>${state.stackBtc.toFixed(2)} BTC</strong>
        </div>
      </div>
    </div>
    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

    <section class="panel scenario-card">
      <div class="scenario-top">
        <span class="cat-badge">${esc(scenario.category)}</span>
        <span class="stake-badge">STAKES: UP TO ${scenario.stakeBtc.toFixed(2)} BTC</span>
      </div>
      <h2>${esc(scenario.title)}</h2>
      <p class="brief">${esc(scenario.brief)}</p>

      ${renderEvidence(scenario)}

      <div class="action-row">
        ${scenario.actions
      .map(
        (a) => `
              <button class="btn btn-choice" data-action="${esc(a.id)}" type="button">
                ${esc(a.label)}
              </button>
            `
      )
      .join("")}
      </div>
    </section>
  `;
}

function renderDebrief() {
  const out = state.lastOutcome;
  const remedy = SITE_CONFIG.remedies[out.scenario.remedyKey];
  const isEndless = state.mode === "endless";
  const endlessDead = isEndless && state.stackBtc <= 0;
  const isLastFixed = !isEndless && state.index + 1 >= state.queue.length;

  return `
    <div class="hud">
      <div class="hud-left">
        <span class="hud-label">DEBRIEF</span>
        <strong>${isEndless ? `Round ${state.index + 1}` : `${state.index + 1} / ${state.queue.length}`}</strong>
      </div>
      <div class="stack-pill ${out.survived ? "" : "stack-hurt"}">
        STACK: <strong>${state.stackBtc.toFixed(2)} BTC</strong>
      </div>
    </div>

    <section class="panel debrief-card ${out.survived ? "debrief-ok" : "debrief-bad"}">
      <div class="outcome-pill">${out.survived ? "✓ RIGHT CALL — STACK INTACT" : `✗ LOST ${out.lostBtc.toFixed(2)} BTC`
    }</div>
      <h2>${esc(out.title)}</h2>
      <p class="brief">${esc(out.text)}</p>

      ${remedy
      ? `<div class="remedy-box">
               <div class="remedy-head">
                 <span class="remedy-badge">${esc(remedy.badge)}</span>
                 <span>REAL-WORLD FIX</span>
               </div>
               <div class="remedy-body">
                 <div>
                   <strong>${esc(remedy.name)}</strong>
                   <p>${esc(remedy.note)}</p>
                 </div>
                 <a class="btn btn-secondary btn-sm" href="${esc(remedy.url)}" target="_blank" rel="noopener noreferrer">
                   Check Tool →
                 </a>
               </div>
             </div>`
      : ""
    }

      ${renderDebriefSponsors(out.scenario)}

      <div class="action-row">
        <button class="btn btn-primary" id="next-btn" type="button">
          ${endlessDead || isLastFixed ? "View Final Report Card →" : "Next Crisis →"}
        </button>
        ${isEndless && !endlessDead
      ? `<button class="btn btn-secondary" id="cashout-btn" type="button">
                 🏁 Cash Out & Save Scorecard
               </button>`
      : ""
    }
      </div>
    </section>
  `;
}

function renderSummary() {
  const survived = state.results.filter((r) => r.survived).length;
  const total = state.results.length;
  const rank = getRank(survived, total, state.mode);
  const shareText = buildShareText({
    mode: state.mode,
    dayNum: state.dayNum,
    results: state.results,
    finalStackBtc: state.stackBtc,
    startingStackBtc: STARTING_STACK_BTC,
  });

  const xUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  return `
    <section class="panel summary-card">
      <div class="eyebrow">${state.mode === "daily"
      ? `DAILY GAUNTLET #${state.dayNum} COMPLETE`
      : state.mode === "endless"
        ? "ENDLESS SURVIVAL COMPLETE"
        : "14-CRISIS DRILL COMPLETE"
    }</div>
      <h2 class="rank-title" style="color:${rank.color}">${esc(rank.title)}</h2>
      <div class="summary-metrics">
        <div class="metric"><span>SURVIVED</span><strong>${survived} / ${total}</strong></div>
        <div class="metric"><span>STACK LEFT</span><strong>${state.stackBtc.toFixed(2)} BTC</strong></div>
        <div class="metric"><span>RATING</span><strong>${esc(rank.badge)}</strong></div>
      </div>

      <div class="emoji-grid">${state.results.map((r) => (r.survived ? "🟩" : "🟥")).join(" ")}</div>

      <div class="canvas-wrap">
        <canvas id="scorecard-canvas" aria-label="Survival Report Card"></canvas>
      </div>

      <div class="cta-row">
        <button class="btn btn-primary" id="copy-share" type="button">📋 Copy Score for X / Nostr</button>
        <a class="btn btn-secondary" href="${xUrl}" target="_blank" rel="noopener noreferrer">Post on X →</a>
        <button class="btn btn-secondary" id="download-png" type="button">⬇ Save PNG Card</button>
      </div>
      <div id="copy-feedback" class="hint-ok" role="status" aria-live="polite"></div>

      <div class="breakdown-list">
        ${state.results
      .map(
        (r, idx) => `
              <div class="breakdown-row">
                <span class="${r.survived ? "txt-ok" : "txt-bad"}">${r.survived ? "✓" : "✗"}</span>
                <span>#${idx + 1} ${esc(r.scenario.title)}</span>
                <span class="muted">${r.survived ? "Defended" : `-${r.lostBtc.toFixed(2)} BTC`}</span>
              </div>
            `
      )
      .join("")}
      </div>

      <div class="zap-cta">
        <div>
          <strong>Saved you from a future mistake?</strong>
          <p>Value-4-Value: zap sats directly to <code class="ln-inline" title="${esc(SITE_CONFIG.lightningAddress)}">${renderShortLightningHtml(SITE_CONFIG.lightningAddress)}</code> — no ads, no trackers.</p>
        </div>
        <div class="zap-btns">
          <button class="btn btn-primary btn-sm" data-open-modal="zap" type="button">⚡ Zap Sats</button>
          <button class="btn btn-secondary btn-sm" id="play-again" type="button">Play Again</button>
        </div>
      </div>
    </section>

    ${renderSponsorBar()}
  `;
}

function renderShortLightningHtml(addr) {
  const at = addr.indexOf("@");
  if (at === -1) return esc(addr);
  const user = addr.slice(0, at);
  const domain = addr.slice(at + 1);
  const shortUser = user.length > 18 ? `${user.slice(0, 9)}…${user.slice(-4)}` : user;
  return `<span class="ln-user">${esc(shortUser)}</span><span class="ln-domain">@${esc(domain)}</span>`;
}

function renderLightningBox(addr) {
  return `
    <div class="ln-address-wrap">
      <button
        class="ln-pill"
        id="copy-ln-pill"
        type="button"
        title="Click to copy full Lightning address: ${esc(addr)}"
        aria-label="Copy full Lightning address ${esc(addr)}"
      >
        <span class="ln-pill-icon" aria-hidden="true">⚡</span>
        <span class="ln-pill-addr">${renderShortLightningHtml(addr)}</span>
        <span class="ln-pill-action" id="ln-pill-action">Copy</span>
      </button>
      <details class="ln-full-details" id="ln-full-details">
        <summary>Show full address</summary>
        <div class="ln-full-box copy-target" title="Click to select full address">${esc(addr)}</div>
      </details>
    </div>
  `;
}

function openModal(kind) {
  const modal = document.getElementById("modal-overlay");
  const body = document.getElementById("modal-body");
  if (!modal || !body) return;
  if (modal.hidden) {
    state.lastModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  setBackgroundInert(true);
  queueMicrotask(() => document.getElementById("modal-close")?.focus());

  if (kind === "zap") {
    body.innerHTML = `
      <h3 id="modal-title">⚡ Support DON'T GET REKT</h3>
      <p>100% free, open-source, zero tracking. Scan with any Lightning wallet or copy the Lightning address below:</p>
      <div class="support-qr-wrap">
        <img src="${esc(SITE_CONFIG.supportQrPath)}" alt="Lightning support QR code" width="210" height="210" />
      </div>
      ${renderLightningBox(SITE_CONFIG.lightningAddress)}
      <div class="cta-row">
        <button class="btn btn-primary btn-sm" id="copy-ln" type="button">Copy Lightning Address</button>
        <a class="btn btn-secondary btn-sm" href="lightning:${esc(SITE_CONFIG.lightningAddress)}">Open Wallet</a>
      </div>
      <div id="ln-copied" class="hint-ok" role="status" aria-live="polite"></div>
      <p class="muted" style="margin-top:14px">Or support the game by picking up a <a href="https://shop.bitbox.swiss/?ref=bnlrxbhz" target="_blank" rel="noopener noreferrer">BitBox02 hardware wallet</a> <em>(referral link)</em>.</p>
    `;
  } else if (kind === "sponsor") {
    const activeNames = getActiveSponsors().map((s) => s.name).filter(Boolean);
    body.innerHTML = `
      <h3 id="modal-title">🤝 Sponsor a Self-Custody Level</h3>
      <p>Put your Bitcoin-only hardware wallet, backup tool, or service in front of high-intent self-custody learners—with zero tracking pixels or ad networks.</p>
      ${activeNames.length ? `<p class="muted"><strong>Currently featured:</strong> ${esc(activeNames.join(", "))}. Additional slots are open now—multiple sponsors can run at the same time.</p>` : ""}
      <div class="tier-list">
        ${SITE_CONFIG.sponsorTiers
        .map(
          (t) => `
              <div class="tier-item">
                <div class="tier-top"><strong>${esc(t.name)}</strong><span class="accent-orange">${esc(t.price)}</span></div>
                <p>${esc(t.perks)}</p>
              </div>
            `
        )
        .join("")}
      </div>
      <p class="muted">Reach out to <strong>${esc(SITE_CONFIG.sponsorEmailOrContact)}</strong> or scan / zap directly:</p>
      <div class="support-qr-wrap support-qr-sm">
        <img src="${esc(SITE_CONFIG.supportQrPath)}" alt="Lightning sponsor QR code" width="160" height="160" />
      </div>
      ${renderLightningBox(SITE_CONFIG.lightningAddress)}
      <div class="cta-row">
        <button class="btn btn-primary btn-sm" id="copy-ln" type="button">Copy Lightning Address</button>
        <a class="btn btn-secondary btn-sm" href="lightning:${esc(SITE_CONFIG.lightningAddress)}">Open Wallet</a>
      </div>
      <div id="ln-copied" class="hint-ok" role="status" aria-live="polite"></div>
      <p class="muted" style="margin-top:14px">Or support the game by picking up a <a href="https://shop.bitbox.swiss/?ref=bnlrxbhz" target="_blank" rel="noopener noreferrer">BitBox02 hardware wallet</a> <em>(referral link)</em>.</p>
    `;
  }

  modal.hidden = false;
  document.getElementById("modal-close")?.focus();

  const handleCopyLn = async () => {
    sfx.click();
    const statusEl = document.getElementById("ln-copied");
    const pillEl = document.getElementById("copy-ln-pill");
    const badgeEl = document.getElementById("ln-pill-action");
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.lightningAddress);
      if (statusEl) statusEl.textContent = "✓ Copied full Lightning address!";
      if (pillEl) pillEl.classList.add("ln-pill-copied");
      if (badgeEl) badgeEl.textContent = "✓ Copied";
      setTimeout(() => {
        if (pillEl) pillEl.classList.remove("ln-pill-copied");
        if (badgeEl) badgeEl.textContent = "Copy";
      }, 2200);
    } catch {
      const details = document.getElementById("ln-full-details");
      if (details) details.open = true;
      if (statusEl) statusEl.textContent = "Select and copy the full address above.";
    }
  };

  document.getElementById("copy-ln")?.addEventListener("click", handleCopyLn);
  document.getElementById("copy-ln-pill")?.addEventListener("click", handleCopyLn);
}

function setBackgroundInert(on) {
  document.querySelectorAll(".topbar, #app, .footer").forEach((el) => {
    if (on) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  });
}

function closeModal() {
  const modal = document.getElementById("modal-overlay");
  if (modal && !modal.hidden) {
    modal.hidden = true;
    setBackgroundInert(false);
    const t = state.lastModalTrigger;
    // The trigger may have been replaced by a re-render; fall back to a stable element.
    (t && t.isConnected ? t : document.getElementById("nav-home"))?.focus?.();
    state.lastModalTrigger = null;
  }
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;

  const prev = document.activeElement;
  const prevKey = prev && root.contains(prev) ? (prev.id ? `#${prev.id}` : prev.dataset?.utxo ? `[data-utxo="${prev.dataset.utxo}"]` : "") : "";
  const prevScreen = root.dataset.screen;
  root.dataset.screen = state.screen;

  if (state.screen === "home") root.innerHTML = renderHome();
  else if (state.screen === "play") root.innerHTML = renderPlay();
  else if (state.screen === "debrief") root.innerHTML = renderDebrief();
  else if (state.screen === "summary") root.innerHTML = renderSummary();

  bindEvents();

  if (prevKey && prevScreen === state.screen) {
    try {
      root.querySelector(prevKey)?.focus({ preventScroll: true });
    } catch {
      /* ignore invalid selectors */
    }
  } else if (prevScreen && prevScreen !== state.screen) {
    root.setAttribute("tabindex", "-1");
    root.focus({ preventScroll: true });
  }

  if (state.screen === "summary") {
    const canvas = document.getElementById("scorecard-canvas");
    if (canvas) {
      renderScorecardCanvas(canvas, {
        mode: state.mode,
        dayNum: state.dayNum,
        results: state.results,
        finalStackBtc: state.stackBtc,
        startingStackBtc: STARTING_STACK_BTC,
      });
    }
  }
}

function bindEvents() {
  document.querySelectorAll("[data-start]").forEach((btn) => {
    btn.addEventListener("click", () => startRun(btn.dataset.start));
  });

  document.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => handleAction(btn.dataset.action));
  });

  document.getElementById("app")?.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.click();
      openModal(btn.dataset.openModal);
    });
  });

  const togglePanic = document.getElementById("toggle-panic");
  if (togglePanic) {
    togglePanic.addEventListener("change", () => {
      sfx.click();
      state.panicMode = togglePanic.checked;
      const sub = document.getElementById("daily-clock-sub");
      if (sub) sub.textContent = state.panicMode ? "10 Crises · 15s Clock" : "10 Crises · Untimed";
    });
  }

  const toggleChaos = document.getElementById("toggle-chaos");
  if (toggleChaos) {
    toggleChaos.addEventListener("change", () => {
      sfx.click();
      sfx.setChaos(toggleChaos.checked, state.screen === "play");
      syncChaosUi();
    });
  }

  const toggleDiff = document.getElementById("toggle-diff");
  if (toggleDiff) {
    toggleDiff.addEventListener("click", () => {
      sfx.inspect();
      state.diffRevealed = !state.diffRevealed;
      render();
    });
  }

  const inspectHw = document.getElementById("inspect-hw");
  if (inspectHw) {
    inspectHw.addEventListener("click", () => {
      sfx.inspect();
      state.hardwareInspected = true;
      render();
    });
  }

  document.querySelectorAll("[data-utxo]").forEach((box) => {
    box.addEventListener("change", () => {
      sfx.click();
      if (box.checked) state.selectedUtxos.add(box.dataset.utxo);
      else state.selectedUtxos.delete(box.dataset.utxo);
      render();
    });
  });

  document.getElementById("next-btn")?.addEventListener("click", nextScenario);
  document.getElementById("cashout-btn")?.addEventListener("click", () => {
    sfx.click();
    finishRun();
  });

  document.getElementById("play-again")?.addEventListener("click", () => {
    sfx.click();
    stopTimer();
    state.screen = "home";
    render();
    scrollToTop();
  });

  const copyShare = document.getElementById("copy-share");
  if (copyShare) {
    copyShare.addEventListener("click", async () => {
      const text = buildShareText({
        mode: state.mode,
        dayNum: state.dayNum,
        results: state.results,
        finalStackBtc: state.stackBtc,
        startingStackBtc: STARTING_STACK_BTC,
      });
      try {
        await navigator.clipboard.writeText(text);
        document.getElementById("copy-feedback").textContent = "Copied scorecard to clipboard!";
      } catch {
        document.getElementById("copy-feedback").textContent = "Copy failed—screenshot the card above.";
      }
      sfx.click();
    });
  }

  const downloadPng = document.getElementById("download-png");
  if (downloadPng) {
    downloadPng.addEventListener("click", () => {
      const canvas = document.getElementById("scorecard-canvas");
      if (!canvas) return;
      const a = document.createElement("a");
      a.download = `dont-get-rekt-${state.mode === "daily" ? `day-${state.dayNum}` : state.mode}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      sfx.click();
    });
  }
}

function initChrome() {
  const unlockOnce = () => sfx.unlock();
  ["pointerdown", "touchend", "click", "keydown"].forEach((evt) =>
    document.addEventListener(evt, unlockOnce, { passive: true })
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sfx.unlock();
  });

  const homeBtn = document.getElementById("nav-home");
  if (homeBtn) {
    homeBtn.addEventListener("click", () => {
      sfx.click();
      stopTimer();
      state.screen = "home";
      render();
      scrollToTop();
    });
  }

  const chaosTopBtn = document.getElementById("btn-chaos-top");
  if (chaosTopBtn) {
    chaosTopBtn.addEventListener("click", () => {
      sfx.click();
      sfx.setChaos(!sfx.chaosEnabled, state.screen === "play");
      syncChaosUi();
    });
  }

  const muteBtn = document.getElementById("btn-mute");
  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      const muted = sfx.toggleMute();
      muteBtn.textContent = muted ? "🔇" : "🔊";
      muteBtn.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
      if (!muted && sfx.chaosEnabled && state.screen === "play") sfx.startChaos();
    });
  }

  document.querySelectorAll(".footer [data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.click();
      openModal(btn.dataset.openModal);
    });
  });

  document.getElementById("btn-zap-top")?.addEventListener("click", () => {
    sfx.click();
    openModal("zap");
  });
  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-overlay")?.addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => { });
  }
}

initChrome();
render();
