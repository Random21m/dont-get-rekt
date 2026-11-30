#!/usr/bin/env node
/* DON'T GET REKT 1080p @ 30fps Live-Captured Narrated Walkthrough Video & Thumbnail Builder
 * - Real 30fps live captures via Playwright Chromium on Xvfb :98 (1920x1080 kiosk, zero chrome)
 * - Natural British female neural voice (en-GB-SoniaNeural, un-warped, broadcast leveled)
 * - Outputs: docs/dont-get-rekt-tour.mp4 + docs/youtube-thumbnail.png
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { MsEdgeTTS, OUTPUT_FORMAT } = require("/home/random/Projects/blindsig-video/node_modules/msedge-tts");
const { chromium } = require("/home/random/Projects/dryrun/node_modules/playwright-core");

const ROOT = path.resolve(import.meta.dirname, "..");
const DOCS = path.join(ROOT, "docs");
const TMP = path.join(DOCS, "video-tmp");
const OUT_MP4 = path.join(DOCS, "dont-get-rekt-tour.mp4");
const OUT_THUMB = path.join(DOCS, "youtube-thumbnail.png");
const CHROME_BIN = "/home/random/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome";

fs.mkdirSync(DOCS, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const FONT = fs.existsSync("/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf")
  ? "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf"
  : "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf";

const VOICE = "en-GB-SoniaNeural";

const CHAPTERS = [
  {
    id: "00-intro",
    clipKey: "home",
    titleCard: {
      headline: "DON'T GET REKT",
      sub1: "CAN YOUR SIMULATED 2.10 BTC SURVIVE REAL-WORLD ATTACKS?",
      sub2: "14 CSPRNG ATTACK FAMILIES  |  DAILY GAUNTLET  |  SUDDEN-DEATH ENDLESS",
      sub3: "ZERO SPOILERS  ·  ZERO TRACKING  ·  100% OFFLINE PWA",
      url: "random21m.github.io/dont-get-rekt",
    },
    padTail: 0.7,
    narration:
      "Most Bitcoiners don't lose their coins to broken cryptography... they lose them to a rushed click, a poisoned address, or a clever social-engineering trap. Welcome to Don't Get Rekt... an offline-first Bitcoin self-custody survival game where you defend a simulated two-point-one Bitcoin stack against real-world attacks under a live ticking clock.",
  },
  {
    id: "01-overview",
    clipKey: "home",
    badge: "CHAPTER 01 // ZERO-SPOILER SELF-CUSTODY TRAINING",
    title: "Daily 10-Crisis Gauntlet, 14-Crisis Full Drill & Sudden-Death Endless Mode",
    padTail: 0.6,
    narration:
      "Don't Get Rekt is designed so you can never memorize the answers. Every single round generates fresh cryptographic data using your browser's secure random number generator... with neutral shuffled buttons and a true fifty-fifty mix of real attacks and legitimate transactions. Blindly clicking reject fails just as fast as blindly signing. Choose the Wordle-style Daily Gauntlet with the same ten crises worldwide each day, run the full fourteen-crisis drill, or test your nerves in Sudden-Death Endless Mode.",
  },
  {
    id: "02-daily",
    clipKey: "daily",
    badge: "CHAPTER 02 // LIVE DAILY GAUNTLET & INSTANT DEBRIEF",
    title: "Inspect Raw Addresses, Hardware Screens & Invoices Before the Clock Runs Out",
    padTail: 0.6,
    narration:
      "Jump into the Daily Gauntlet and the fifteen-second countdown starts immediately. You have to verify every detail on screen... comparing real Bech32 and Taproot addresses character by character, checking hardware signer outputs, verifying SHA-256 download hashes, or auditing transaction fees. The instant you decide, you get a crisp technical debrief showing exactly what happened and how to defend against that attack in real life.",
  },
  {
    id: "03-families",
    clipKey: "drill",
    badge: "CHAPTER 03 // 14 PROCEDURAL BITCOIN ATTACK FAMILIES",
    title: "Address Poisoning, PSBT SIGHASH, BOLT11, Cashu Mints, Nostr & Multisig Quorums",
    padTail: 0.6,
    narration:
      "Across fourteen distinct attack families, no two drills ever repeat. You'll face clipboard-hijack address poisoning, sneaky change outputs, malformed Lightning BOLT11 invoices, dangerous PSBT SIGHASH flags, UTXO coin-control privacy traps, fake support DMs, rogue Cashu mints, Nostr private-key phishing, BIP-39 fingerprint checks, multisig quorum mistakes, and zero-confirmation replace-by-fee scams.",
  },
  {
    id: "04-endless",
    clipKey: "endless",
    badge: "CHAPTER 04 // SUDDEN-DEATH ENDLESS & CHAOS NOISE MODE",
    title: "Clock Tightens From 15s Down to 8s — One Mistake Wipes Your Entire Stack",
    padTail: 0.6,
    narration:
      "Think your self-custody instincts are battle-hardened? Switch to Sudden-Death Endless Mode. Here, a single wrong click wipes your entire two-point-one Bitcoin stack on the spot, and as your survival streak climbs, the countdown tightens from fifteen seconds all the way down to eight. Toggle Chaos Noise Mode in the top bar for live synthesized heartbeats, fake DM pings, and urgent final-five-second ticks to simulate real-world pressure... or toggle untimed Practice mode when you want to study carefully.",
  },
  {
    id: "05-scorecard",
    clipKey: "scorecard",
    badge: "CHAPTER 05 // SHAREABLE SCORECARD & 100% OFFLINE PWA",
    title: "One-Tap Grid & PNG Report Card · Zero Accounts · Zero Real Keys · MIT Open Source",
    padTail: 0.6,
    narration:
      "Finish a run to unlock your final report card, complete with survival stats, a one-tap emoji grid for X and Nostr, and a downloadable PNG scorecard to challenge your friends. Best of all, Don't Get Rekt is completely static vanilla JavaScript with zero external CDNs, zero tracking, and zero real keys... add it to your phone's home screen and sharpen your security instincts anywhere, even in airplane mode.",
  },
  {
    id: "06-outro",
    clipKey: "home",
    titleCard: {
      headline: "PLAY DON'T GET REKT",
      sub1: "PLAY LIVE IN BROWSER:  random21m.github.io/dont-get-rekt",
      sub2: "INSTALLABLE OFFLINE PWA  ·  PHONE & DESKTOP READY",
      sub3: "OPEN SOURCE CODE:  github.com/Random21m/dont-get-rekt",
      url: "ZERO ACCOUNTS  ·  ZERO TRACKING  ·  ZERO REAL KEYS",
    },
    padTail: 1.5,
    narration:
      "Don't wait for a real-world mistake to test your Bitcoin opsec. Open Don't Get Rekt in your browser right now, take on today's Daily Gauntlet, and see if your two-point-one Bitcoin makes it out alive.",
  },
];

function escText(s) {
  return s.replace(/'/g, "\u2019").replace(/\\/g, "\\\\").replace(/:/g, "\\:");
}

function getDuration(file) {
  return parseFloat(
    execFileSync("ffprobe", [
      "-v", "error", "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1", file,
    ], { encoding: "utf8" }).trim()
  );
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function synthesizeVoice(text, outMp3) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text, { rate: "-2%", pitch: "+0Hz" });
      const chunks = [];
      for await (const c of audioStream) chunks.push(c);
      const buf = Buffer.concat(chunks);
      if (buf.length < 1000) throw new Error("Empty TTS stream");
      fs.writeFileSync(outMp3, buf);
      return;
    } catch (err) {
      lastErr = err;
      await sleep(800 * attempt);
    }
  }
  throw lastErr;
}

function collectStaticFiles(baseDir, prefix = "", out = new Map()) {
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(baseDir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      collectStaticFiles(full, rel, out);
    } else if (entry.isFile()) {
      out.set(rel, full);
    }
  }
  return out;
}

function startStaticServer() {
  const MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webmanifest": "application/manifest+json",
  };
  const files = collectStaticFiles(ROOT);
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = (req.url || "/").split("?")[0];
      const rel = clean === "/" ? "index.html" : clean.replace(/^\/+/, "");
      const fp = files.get(rel);
      if (fp) {
        res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
        fs.createReadStream(fp).pipe(res);
      } else {
        res.writeHead(404);
        res.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function recordClips(baseUrl, durationsNeeded) {
  const browser = await chromium.launch({
    executablePath: CHROME_BIN,
    headless: true,
  });

  const clipPaths = {};
  const heroShotPath = path.join(TMP, "hero-frame.png");

  const captureSegment = async (key, durSec, setupFn, duringFn) => {
    const outClip = path.join(TMP, `live-${key}.mp4`);
    const recSec = Math.ceil(durSec) + 2;
    console.log(`  Recording live 1080p clip [${key}] (${recSec}s)...`);

    const ctx = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } },
    });
    const page = await ctx.newPage();
    const t0 = Date.now();
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await sleep(600);
    await setupFn(page);
    await sleep(500);
    const trimStart = Math.max(0, (Date.now() - t0) / 1000);

    if (key === "home") {
      await page.screenshot({ path: heroShotPath });
    }

    const startRec = Date.now();
    if (duringFn) {
      try { await duringFn(page, recSec); } catch (_) {}
    }
    const elapsed = (Date.now() - startRec) / 1000;
    const remain = recSec - elapsed;
    if (remain > 0) await sleep(Math.ceil(remain * 1000));
    await page.evaluate(() => { document.body.style.opacity = "0.999"; requestAnimationFrame(() => { document.body.style.opacity = "1"; }); });
    await sleep(250);

    const webmPath = await page.video().path();
    await ctx.close();

    execFileSync("ffmpeg", [
      "-hide_banner", "-loglevel", "error",
      "-ss", trimStart.toFixed(2),
      "-i", webmPath,
      "-vf", "tpad=stop_mode=clone:stop_duration=15,scale=1920:1080",
      "-t", String(recSec),
      "-r", "30",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
      "-an", "-y", outClip,
    ]);
    try { fs.unlinkSync(webmPath); } catch (_) {}
    clipPaths[key] = outClip;
  };

  try {
    // 1. Home screen
    await captureSegment("home", durationsNeeded.home, async (page) => {
      await sleep(600);
    });

    // 2. Daily Gauntlet live gameplay + debrief
    await captureSegment("daily", durationsNeeded.daily, async (page) => {
      await page.click('[data-start="daily"]');
      await sleep(400);
    }, async (page) => {
      await sleep(5000);
      const firstChoice = await page.$(".btn-choice");
      if (firstChoice) await firstChoice.click();
      await sleep(5500);
      const nextBtn = await page.$('button:has-text("Next Crisis")');
      if (nextBtn) await nextBtn.click();
      await sleep(5000);
      const secondChoice = await page.$(".btn-choice");
      if (secondChoice) await secondChoice.click();
    });

    // 3. Cycle through multiple procedural families in drill mode
    await captureSegment("drill", durationsNeeded.drill, async (page) => {
      const drillBtn = (await page.$('[data-start="drill"]')) || (await page.$('[data-start="daily"]'));
      if (drillBtn) await drillBtn.click();
      await sleep(400);
    }, async (page, recSec) => {
      const rounds = Math.max(3, Math.floor(recSec / 6));
      for (let i = 0; i < rounds; i++) {
        await sleep(3200);
        const c = await page.$(".btn-choice");
        if (c) await c.click();
        await sleep(2200);
        const n = await page.$('button:has-text("Next Crisis")');
        if (n) await n.click();
      }
    });

    // 4. Sudden-Death Endless Mode + Chaos toggle
    await captureSegment("endless", durationsNeeded.endless, async (page) => {
      await page.click("#btn-chaos-top");
      await sleep(250);
      await page.click('[data-start="endless"]');
      await sleep(400);
    }, async (page) => {
      await sleep(6000);
      const c = await page.$(".btn-choice");
      if (c) await c.click();
      await sleep(4500);
      await page.click("#btn-chaos-top");
    });

    // 5. Play through to Final Report Card so viewers see the real scorecard!
    await captureSegment("scorecard", durationsNeeded.scorecard, async (page) => {
      await page.click('[data-start="daily"]');
      await sleep(200);
      for (let i = 0; i < 11; i++) {
        const c = await page.$(".btn-choice");
        if (c) { await c.click(); await sleep(120); }
        const rep = await page.$('button:has-text("View Final Report Card")');
        if (rep) { await rep.click(); await sleep(500); break; }
        const n = await page.$('button:has-text("Next Crisis")');
        if (n) { await n.click(); await sleep(120); }
      }
    }, async (page, recSec) => {
      await sleep(Math.round(recSec * 450));
      await page.evaluate(() => window.scrollBy({ top: 320, behavior: "smooth" }));
    });
  } finally {
    await browser.close();
  }

  return { clipPaths, heroShotPath };
}

function buildThumbnail(heroShotPath) {
  console.log("  Rendering 1280x720 YouTube thumbnail...");
  const vf = [
    "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720",
    "drawbox=x=0:y=0:w=1280:h=720:color=0x0b0d10@0.78:t=fill",
    "drawbox=x=42:y=42:w=1196:h=636:color=0xff4d6d@0.95:t=5",
    `drawtext=fontfile=${FONT}:text='DON\u2019T GET REKT':fontcolor=0xff4d6d:fontsize=96:x=(w-text_w)/2:y=110`,
    `drawtext=fontfile=${FONT}:text='BITCOIN SELF-CUSTODY SURVIVAL GAME':fontcolor=0xf7931a:fontsize=38:x=(w-text_w)/2:y=248`,
    `drawtext=fontfile=${FONT}:text='14 REAL ATTACK VECTORS  ·  DAILY GAUNTLET  ·  ENDLESS':fontcolor=0xffffff:fontsize=25:x=(w-text_w)/2:y=340`,
    "drawbox=x=250:y=420:w=780:h=76:color=0x170a0e@0.94:t=fill",
    "drawbox=x=250:y=420:w=780:h=76:color=0x00e676@0.95:t=3",
    `drawtext=fontfile=${FONT}:expansion=none:text='CAN YOUR 2.10 BTC SURVIVE?  ·  100% OFFLINE':fontcolor=0x00e676:fontsize=24:x=(w-text_w)/2:y=445`,
    `drawtext=fontfile=${FONT}:text='FULL 7-CHAPTER WALKTHROUGH':fontcolor=0xb9c4d0:fontsize=24:x=(w-text_w)/2:y=558`,
  ].join(",");

  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error",
    "-i", heroShotPath,
    "-vf", vf,
    "-frames:v", "1",
    "-y", OUT_THUMB,
  ]);
  console.log(`  ✓ Wrote ${OUT_THUMB}`);
}

async function main() {
  console.log(`=== DON'T GET REKT 1080p Live-Captured Walkthrough Builder (${VOICE}) ===`);

  const voiceMeta = [];
  const maxDurByClip = {};
  for (const ch of CHAPTERS) {
    const mp3 = path.join(TMP, `${ch.id}.mp3`);
    if (!fs.existsSync(mp3) || fs.statSync(mp3).size < 1000) {
      console.log(`  Synthesizing voice [${ch.id}]...`);
      await synthesizeVoice(ch.narration, mp3);
    } else {
      console.log(`  Reusing voice [${ch.id}]...`);
    }
    const vDur = getDuration(mp3);
    const lead = 0.45;
    const totalDur = vDur + lead + (ch.padTail || 0.6);
    voiceMeta.push({ ch, mp3, vDur, lead, totalDur });
    maxDurByClip[ch.clipKey] = Math.max(maxDurByClip[ch.clipKey] || 0, totalDur);
  }

  let clipPaths = {};
  let heroShotPath = path.join(TMP, "hero-frame.png");
  const allClipsCached = fs.existsSync(heroShotPath) && Object.keys(maxDurByClip).every((k) => fs.existsSync(path.join(TMP, `live-${k}.mp4`)));
  if (allClipsCached) {
    console.log("  Reusing cached live 1080p clips...");
    for (const k of Object.keys(maxDurByClip)) clipPaths[k] = path.join(TMP, `live-${k}.mp4`);
  } else {
    const { server, port } = await startStaticServer();
    try {
      ({ clipPaths, heroShotPath } = await recordClips(`http://127.0.0.1:${port}/`, maxDurByClip));
    } finally {
      server.close();
    }
  }

  buildThumbnail(heroShotPath);

  const segFiles = [];
  for (const { ch, mp3, lead, totalDur } of voiceMeta) {
    console.log(`  Compositing chapter [${ch.id}] (${totalDur.toFixed(1)}s)...`);
    const wav = path.join(TMP, `${ch.id}-audio.wav`);
    execFileSync("ffmpeg", [
      "-hide_banner", "-loglevel", "error",
      "-i", mp3,
      "-af", `adelay=${Math.round(lead * 1000)}|${Math.round(lead * 1000)},apad=whole_dur=${totalDur.toFixed(2)}`,
      "-ar", "48000", "-ac", "2", "-y", wav,
    ]);

    let vf = "";
    if (ch.titleCard) {
      const tc = ch.titleCard;
      vf = [
        "drawbox=x=0:y=0:w=1920:h=1080:color=0x0b0d10@0.82:t=fill",
        "drawbox=x=120:y=170:w=1680:h=740:color=0xff4d6d@0.80:t=3",
        "drawbox=x=126:y=176:w=1668:h=728:color=0x110b0e@0.92:t=fill",
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(tc.headline)}':fontcolor=0xff4d6d:fontsize=110:x=(w-text_w)/2:y=290`,
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(tc.sub1)}':fontcolor=0xf7931a:fontsize=30:x=(w-text_w)/2:y=465`,
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(tc.sub2)}':fontcolor=0xffffff:fontsize=23:x=(w-text_w)/2:y=560`,
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(tc.sub3)}':fontcolor=0x00e676:fontsize=22:x=(w-text_w)/2:y=660`,
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(tc.url)}':fontcolor=0xf7931a:fontsize=28:x=(w-text_w)/2:y=770`,
        `fade=t=in:st=0:d=0.4,fade=t=out:st=${(totalDur - 0.4).toFixed(2)}:d=0.4,format=yuv420p`,
      ].join(",");
    } else {
      vf = [
        "drawbox=x=0:y=960:w=1920:h=120:color=0x0b0d10@0.93:t=fill",
        "drawbox=x=0:y=960:w=1920:h=3:color=0xff4d6d@0.95:t=fill",
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(ch.badge)}':fontcolor=0xf7931a:fontsize=23:x=48:y=976`,
        `drawtext=fontfile=${FONT}:expansion=none:text='${escText(ch.title)}':fontcolor=0xf1f5f9:fontsize=31:x=48:y=1016`,
        `fade=t=in:st=0:d=0.35,fade=t=out:st=${(totalDur - 0.35).toFixed(2)}:d=0.35,format=yuv420p`,
      ].join(",");
    }

    const segMp4 = path.join(TMP, `${ch.id}.mp4`);
    execFileSync("ffmpeg", [
      "-hide_banner", "-loglevel", "error",
      "-i", clipPaths[ch.clipKey],
      "-i", wav,
      "-t", totalDur.toFixed(2),
      "-vf", vf,
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", "30", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-shortest", "-y", segMp4,
    ]);
    segFiles.push(segMp4);
  }

  const listTxt = path.join(TMP, "concat.txt");
  fs.writeFileSync(listTxt, segFiles.map((f) => `file '${f}'`).join("\n") + "\n");
  const rawJoin = path.join(TMP, "joined.mp4");
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", listTxt,
    "-c", "copy", "-y", rawJoin,
  ]);

  const finalDur = getDuration(rawJoin);
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error",
    "-i", rawJoin,
    "-f", "lavfi", "-t", finalDur.toFixed(2),
    "-i", "aevalsrc=0.035*sin(2*PI*55.0*t)+0.022*sin(2*PI*82.41*t)+0.015*sin(2*PI*110.0*t)*(0.6+0.4*sin(2*PI*0.09*t)):s=48000:c=stereo",
    "-filter_complex",
    `[1:a]lowpass=f=240,volume=0.24,afade=t=in:st=0:d=2.0,afade=t=out:st=${Math.max(0, finalDur - 2.5).toFixed(2)}:d=2.5[bed];` +
    `[0:a][bed]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`,
    "-map", "0:v", "-map", "[aout]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
    "-y", OUT_MP4,
  ]);

  let cursor = 0;
  console.log("\n=== YOUTUBE CHAPTERS ===");
  for (const { ch, totalDur } of voiceMeta) {
    const mm = String(Math.floor(cursor / 60)).padStart(2, "0");
    const ss = String(Math.floor(cursor % 60)).padStart(2, "0");
    const label = ch.titleCard ? ch.titleCard.headline : ch.badge.replace(/^CHAPTER \d+ \/\/ /, "");
    console.log(`${mm}:${ss} ${label}`);
    cursor += totalDur;
  }

  fs.rmSync(TMP, { recursive: true, force: true });
  const sizeMB = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`\n✓ Built DON'T GET REKT HD Walkthrough: ${OUT_MP4} (${finalDur.toFixed(1)}s, ${sizeMB} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
