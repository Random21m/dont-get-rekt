#!/usr/bin/env python3
"""DON'T GET REKT — 1080p @ 30fps Video, Promo, GIF & Thumbnail Builder (New Soft Apple-Inspired Look)

Outputs:
  - docs/dont-get-rekt-promo.mp4     (~35s punchy 1080p social promo for X / Nostr)
  - docs/dont-get-rekt-tour.gif      (~13s crisp 960x540 animated README preview)
  - docs/dont-get-rekt-tour.mp4      (~3m full 7-chapter narrated 1080p walkthrough)
  - docs/youtube-thumbnail.png       (1280x720 redesigned YouTube thumbnail)
"""

import asyncio
import base64
import http.server
import json
import math
import os
import shutil
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path

import edge_tts
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
TMP = DOCS / "video-tmp"

OUT_PROMO = DOCS / "dont-get-rekt-promo.mp4"
OUT_TOUR = DOCS / "dont-get-rekt-tour.mp4"
OUT_GIF = DOCS / "dont-get-rekt-tour.gif"
OUT_THUMB = DOCS / "youtube-thumbnail.png"

CHROME_BIN = "/usr/bin/google-chrome"
VOICE = "en-GB-SoniaNeural"

RESUME = "--resume" in sys.argv
DOCS.mkdir(parents=True, exist_ok=True)
if TMP.exists() and not RESUME:
    shutil.rmtree(TMP)
TMP.mkdir(parents=True, exist_ok=True)

LOGO_B64 = base64.b64encode((ROOT / "icon-512.png").read_bytes()).decode("ascii")
LOGO_URI = f"data:image/png;base64,{LOGO_B64}"


# ---------------------------------------------------------------------------
# Narration Scripts
# ---------------------------------------------------------------------------

PROMO_SCENES = [
    {
        "id": "p00-intro",
        "kind": "card_intro",
        "pad_tail": 0.45,
        "rate": "+4%",
        "narration": (
            "Can your two-point-one Bitcoin survive real-world attacks? "
            "Meet the brand-new Don't Get Rekt."
        ),
    },
    {
        "id": "p01-theme",
        "clip": "promo_home",
        "badge": "NEW LOOK",
        "title": "Calm Apple-Inspired UI · Soft Light & Studio Dark Mode",
        "pad_tail": 0.45,
        "rate": "+4%",
        "narration": (
            "A clean, Apple-inspired redesign with Soft Light and Studio Dark modes, "
            "zero answer spoilers, strict security, and zero tracking."
        ),
    },
    {
        "id": "p02-daily",
        "clip": "promo_daily",
        "badge": "DAILY GAUNTLET",
        "title": "14 Randomized CSPRNG Attack Families · 50/50 Traps & Clean Txs",
        "pad_tail": 0.45,
        "rate": "+4%",
        "narration": (
            "Face fourteen randomized Bitcoin attack families under a live ticking clock. "
            "Half are real traps, half are completely legit—inspect every byte, or lose your stack."
        ),
    },
    {
        "id": "p03-endless",
        "clip": "promo_endless",
        "badge": "SUDDEN DEATH",
        "title": "15s → 8s Live Clock · Chaos Noise · One Mistake Wipes Everything",
        "pad_tail": 0.45,
        "rate": "+4%",
        "narration": (
            "Flip on Chaos Noise and Sudden-Death Endless, where the timer drops to eight seconds "
            "and a single wrong click wipes everything."
        ),
    },
    {
        "id": "p04-scorecard",
        "clip": "promo_scorecard",
        "badge": "SHAREABLE SCORECARD",
        "title": "1-Tap Emoji Grid & Downloadable PNG Report Card",
        "pad_tail": 0.45,
        "rate": "+4%",
        "narration": (
            "Finish a run, grab your downloadable PNG report card, and challenge your friends."
        ),
    },
    {
        "id": "p05-outro",
        "kind": "card_outro",
        "pad_tail": 1.1,
        "rate": "+2%",
        "narration": (
            "Free, open-source, and works completely offline. "
            "Play right now at random 21 m dot github dot io slash dont-get-rekt."
        ),
    },
]

TOUR_CHAPTERS = [
    {
        "id": "t00-intro",
        "kind": "card_intro",
        "pad_tail": 0.65,
        "rate": "-1%",
        "narration": (
            "Most Bitcoiners don't lose their coins to broken cryptography... "
            "they lose them to a rushed click, a poisoned address, or a clever social-engineering trap. "
            "Welcome to the redesigned Don't Get Rekt... an offline-first Bitcoin self-custody survival game "
            "where you defend a simulated two-point-one Bitcoin stack against real-world attacks under a live ticking clock."
        ),
    },
    {
        "id": "t01-overview",
        "clip": "tour_home",
        "badge": "CHAPTER 01",
        "title": "New Soft Light & Studio Dark UI · Zero Spoilers · 3 Game Modes",
        "pad_tail": 0.55,
        "rate": "-1%",
        "narration": (
            "With its calm new Apple-inspired interface in Soft Light and Low-Glare Studio Dark mode, "
            "Don't Get Rekt is built so you can never memorize answers or spot UI tells. "
            "Every single round rolls fresh cryptographic data with neutral shuffled buttons and a true fifty-fifty mix "
            "of real attacks and legitimate transactions. Choose the Wordle-style Daily Gauntlet with the same ten crises worldwide, "
            "run the fourteen-crisis Full Drill, or test your nerves in Sudden-Death Endless Mode."
        ),
    },
    {
        "id": "t02-daily",
        "clip": "tour_daily",
        "badge": "CHAPTER 02",
        "title": "Live Daily Gauntlet · Inspect Raw Data & Instant Technical Debrief",
        "pad_tail": 0.55,
        "rate": "-1%",
        "narration": (
            "Jump into the Daily Gauntlet and the fifteen-second countdown starts immediately. "
            "You have to verify every detail on screen... comparing real Bech32 and Taproot addresses character by character, "
            "inspecting hardware signer outputs, verifying SHA-256 download hashes, or auditing transaction fees. "
            "The instant you decide, you get a crisp technical debrief explaining exactly what happened and how to defend against it in real life."
        ),
    },
    {
        "id": "t03-families",
        "clip": "tour_drill",
        "badge": "CHAPTER 03",
        "title": "14 Procedural Bitcoin Attack Families — No Two Drills Repeat",
        "pad_tail": 0.55,
        "rate": "-1%",
        "narration": (
            "Across fourteen distinct attack families, no two drills ever repeat. "
            "You'll face clipboard-hijack address poisoning, sneaky hardware change outputs, malformed Lightning BOLT11 invoices, "
            "dangerous PSBT SIGHASH flags, UTXO coin-control privacy traps, polite spear-phishing emails, rogue Cashu mints, "
            "Nostr private-key hijacks, BIP-39 fingerprint checks, multisig quorum mistakes, and zero-confirmation replace-by-fee scams."
        ),
    },
    {
        "id": "t04-endless",
        "clip": "tour_endless",
        "badge": "CHAPTER 04",
        "title": "Sudden-Death Endless (15s → 8s) & Chaos Noise Mode",
        "pad_tail": 0.55,
        "rate": "-1%",
        "narration": (
            "Think your self-custody instincts are battle-hardened? Switch to Studio Dark mode and launch Sudden-Death Endless. "
            "Here, a single wrong click wipes your entire two-point-one Bitcoin stack on the spot, "
            "and as your streak climbs, the countdown tightens from fifteen seconds all the way down to eight. "
            "Toggle Chaos Noise in the top bar for live synthesized heartbeats, fake DM pings, and urgent final-five-second ticks... "
            "or switch off the live clock for calm untimed practice."
        ),
    },
    {
        "id": "t05-scorecard",
        "clip": "tour_scorecard",
        "badge": "CHAPTER 05",
        "title": "Shareable Report Card · Strict CSP · 100% Offline MIT Open Source",
        "pad_tail": 0.55,
        "rate": "-1%",
        "narration": (
            "Finish a run to unlock your final report card, complete with survival stats, "
            "a one-tap emoji grid for X and Nostr, and a crisp downloadable PNG scorecard to challenge your friends. "
            "Best of all, Don't Get Rekt is pure static vanilla JavaScript hardened with a strict Content Security Policy, "
            "zero external CDNs, zero tracking, and zero real keys... install it on your phone and sharpen your instincts anywhere, even in airplane mode."
        ),
    },
    {
        "id": "t06-outro",
        "kind": "card_outro",
        "pad_tail": 1.3,
        "rate": "-1%",
        "narration": (
            "Don't wait for a real-world mistake to test your Bitcoin security. "
            "Open Don't Get Rekt in your browser right now, take on today's Daily Gauntlet, "
            "and see if your two-point-one Bitcoin makes it out alive."
        ),
    },
]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def run(cmd):
    subprocess.run(cmd, check=True)


def get_duration(file_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(file_path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_voice_async(text: str, out_mp3: Path, rate: str = "+0%"):
    for attempt in range(1, 4):
        try:
            comm = edge_tts.Communicate(text, VOICE, rate=rate)
            await comm.save(str(out_mp3))
            if out_mp3.exists() and out_mp3.stat().st_size > 1000:
                return
        except Exception:
            if attempt == 3:
                raise
            await asyncio.sleep(0.8 * attempt)


async def generate_all_voices(items):
    meta = {}
    for item in items:
        mp3 = TMP / f"{item['id']}.mp3"
        if RESUME and mp3.exists() and mp3.stat().st_size > 1000:
            print(f"  Reusing voice [{item['id']}]...", flush=True)
        else:
            print(f"  Synthesizing voice [{item['id']}]...", flush=True)
            await synth_voice_async(item["narration"], mp3, rate=item.get("rate", "+0%"))
        v_dur = get_duration(mp3)
        lead = 0.35 if item["id"].startswith("p") else 0.45
        total_dur = v_dur + lead + item.get("pad_tail", 0.5)
        meta[item["id"]] = {"mp3": mp3, "v_dur": v_dur, "lead": lead, "total_dur": total_dur}
    return meta


def start_static_server():
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, format, *args):
            pass

    class ReusableTCPServer(socketserver.TCPServer):
        allow_reuse_address = True

    httpd = ReusableTCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


# ---------------------------------------------------------------------------
# Apple-Grade HTML/CSS Asset Rendering (Title Cards, Pill Overlays, Thumbnail)
# ---------------------------------------------------------------------------

COMMON_CSS = """
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter Display', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
"""


def render_html_png(browser, html: str, out_path: Path, width: int, height: int, transparent: bool = False):
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1)
    page = ctx.new_page()
    page.set_content(html, wait_until="load")
    page.screenshot(path=str(out_path), omit_background=transparent)
    ctx.close()


def render_intro_card(browser, out_path: Path, eyebrow: str, subtitle: str):
    html = f"""<!doctype html><html><head><style>{COMMON_CSS}
      body {{
        width: 1920px; height: 1080px;
        background: radial-gradient(1100px 680px at 50% 38%, #232126 0%, #151517 65%, #111113 100%);
        display: flex; align-items: center; justify-content: center;
        color: #ececf0;
      }}
      .card {{
        width: 1460px; padding: 84px 96px;
        background: rgba(30, 30, 34, 0.86);
        border: 1px solid rgba(255, 255, 255, 0.10);
        border-radius: 36px;
        box-shadow: 0 36px 90px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        display: flex; flex-direction: column; align-items: center; text-align: center;
      }}
      .logo {{
        width: 138px; height: 138px; border-radius: 32px;
        box-shadow: 0 16px 38px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(255, 255, 255, 0.14);
        margin-bottom: 34px;
      }}
      .eyebrow {{
        display: inline-flex; align-items: center; gap: 10px;
        padding: 10px 22px; border-radius: 999px;
        background: rgba(229, 155, 71, 0.14);
        border: 1px solid rgba(229, 155, 71, 0.32);
        color: #edb066; font-size: 21px; font-weight: 600;
        letter-spacing: 0.06em; text-transform: uppercase;
        margin-bottom: 28px;
      }}
      h1 {{
        font-size: 112px; font-weight: 800; letter-spacing: -0.04em; line-height: 1.02;
        color: #f4f4f6; margin-bottom: 26px;
      }}
      h1 span {{ color: #e59b47; }}
      .sub {{
        font-size: 34px; font-weight: 400; color: #b9b9c2; max-width: 1060px; line-height: 1.4;
        margin-bottom: 44px;
      }}
      .pills {{
        display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; margin-bottom: 38px;
      }}
      .pill {{
        padding: 13px 24px; border-radius: 999px;
        background: rgba(255, 255, 255, 0.055);
        border: 1px solid rgba(255, 255, 255, 0.10);
        color: #d7d7de; font-size: 22px; font-weight: 500;
      }}
      .pill.accent {{
        background: rgba(229, 155, 71, 0.13);
        border-color: rgba(229, 155, 71, 0.30);
        color: #edb066;
      }}
      .url {{
        font-family: 'DejaVu Sans Mono', monospace;
        font-size: 24px; color: #8e8e98; letter-spacing: 0.01em;
      }}
    </style></head><body>
      <div class="card">
        <img class="logo" src="{LOGO_URI}" />
        <div class="eyebrow">{eyebrow}</div>
        <h1>Don&rsquo;t Get <span>Rekt</span></h1>
        <div class="sub">{subtitle}</div>
        <div class="pills">
          <div class="pill accent">14 CSPRNG Attack Families</div>
          <div class="pill">Daily 10-Crisis Gauntlet</div>
          <div class="pill">Sudden-Death Endless</div>
          <div class="pill">Soft Light &amp; Studio Dark</div>
        </div>
        <div class="url">random21m.github.io/dont-get-rekt</div>
      </div>
    </body></html>"""
    render_html_png(browser, html, out_path, 1920, 1080)


def render_outro_card(browser, out_path: Path):
    html = f"""<!doctype html><html><head><style>{COMMON_CSS}
      body {{
        width: 1920px; height: 1080px;
        background: radial-gradient(1200px 760px at 50% 25%, #ffffff 0%, #f5f5f7 68%, #ececf1 100%);
        display: flex; align-items: center; justify-content: center;
        color: #1d1d1f;
      }}
      .card {{
        width: 1460px; padding: 84px 96px;
        background: #ffffff;
        border: 1px solid rgba(0, 0, 0, 0.075);
        border-radius: 36px;
        box-shadow: 0 28px 80px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04);
        display: flex; flex-direction: column; align-items: center; text-align: center;
      }}
      .logo {{
        width: 132px; height: 132px; border-radius: 30px;
        box-shadow: 0 14px 32px rgba(0, 0, 0, 0.16), 0 3px 8px rgba(0, 0, 0, 0.08);
        margin-bottom: 34px;
      }}
      .eyebrow {{
        font-size: 22px; font-weight: 600; color: #6e6e73;
        letter-spacing: 0.04em; text-transform: uppercase;
        margin-bottom: 18px;
      }}
      h1 {{
        font-size: 98px; font-weight: 800; letter-spacing: -0.04em; line-height: 1.04;
        color: #1d1d1f; margin-bottom: 24px;
      }}
      h1 span {{ color: #c26b14; }}
      .sub {{
        font-size: 32px; color: #48484e; margin-bottom: 44px;
      }}
      .cta {{
        display: inline-flex; align-items: center; gap: 14px;
        padding: 22px 46px; border-radius: 999px;
        background: #1d1d1f; color: #ffffff;
        font-size: 30px; font-weight: 700; letter-spacing: -0.01em;
        box-shadow: 0 12px 28px rgba(29, 29, 31, 0.22);
        margin-bottom: 42px;
      }}
      .meta {{
        display: flex; gap: 28px; font-size: 22px; color: #6e6e73; font-weight: 500;
      }}
      .dot {{ color: #c26b14; font-weight: 700; }}
    </style></head><body>
      <div class="card">
        <img class="logo" src="{LOGO_URI}" />
        <div class="eyebrow">Play Free in Any Browser or Install Offline</div>
        <h1>Don&rsquo;t Get <span>Rekt</span></h1>
        <div class="sub">Test your Bitcoin self-custody instincts before risking real sats.</div>
        <div class="cta">random21m.github.io/dont-get-rekt &rarr;</div>
        <div class="meta">
          <span>Zero Accounts</span><span class="dot">&middot;</span>
          <span>Zero Tracking</span><span class="dot">&middot;</span>
          <span>Zero Real Keys</span><span class="dot">&middot;</span>
          <span>MIT Open Source</span>
        </div>
      </div>
    </body></html>"""
    render_html_png(browser, html, out_path, 1920, 1080)


def render_lower_pill(browser, out_path: Path, badge: str, title: str):
    html = f"""<!doctype html><html><head><style>{COMMON_CSS}
      body {{
        width: 1920px; height: 1080px;
        background: transparent;
        display: flex; align-items: flex-end; justify-content: center;
        padding-bottom: 28px;
      }}
      .pill {{
        display: inline-flex; align-items: center; gap: 18px;
        padding: 15px 30px 15px 20px;
        border-radius: 999px;
        background: rgba(21, 21, 23, 0.90);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      }}
      .badge {{
        padding: 7px 16px; border-radius: 999px;
        background: rgba(229, 155, 71, 0.18);
        border: 1px solid rgba(229, 155, 71, 0.38);
        color: #edb066;
        font-size: 18px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
        white-space: nowrap;
      }}
      .title {{
        color: #f4f4f6;
        font-size: 25px; font-weight: 600; letter-spacing: -0.015em;
        white-space: nowrap;
      }}
    </style></head><body>
      <div class="pill">
        <span class="badge">{badge}</span>
        <span class="title">{title}</span>
      </div>
    </body></html>"""
    render_html_png(browser, html, out_path, 1920, 1080, transparent=True)


def render_youtube_thumbnail(browser, light_shot: Path, dark_shot: Path, out_path: Path):
    light_b64 = base64.b64encode(light_shot.read_bytes()).decode("ascii")
    dark_b64 = base64.b64encode(dark_shot.read_bytes()).decode("ascii")
    html = f"""<!doctype html><html><head><style>{COMMON_CSS}
      body {{
        width: 1280px; height: 720px;
        background: linear-gradient(135deg, #17171a 0%, #111114 100%);
        position: relative;
        color: #f4f4f6;
      }}
      /* Angled live UI showcase on right */
      .preview-wrap {{
        position: absolute; right: -44px; top: 38px; width: 640px; height: 644px;
      }}
      .shot {{
        position: absolute; width: 520px; border-radius: 22px; overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55);
      }}
      .shot img {{ width: 100%; display: block; }}
      .shot-light {{
        top: 0; right: 64px; transform: rotate(-2.5deg);
        border-color: rgba(255, 255, 255, 0.35);
      }}
      .shot-dark {{
        bottom: 6px; right: 16px; transform: rotate(2.2deg);
        border-color: rgba(229, 155, 71, 0.32);
      }}
      /* Left editorial column */
      .left {{
        position: absolute; left: 68px; top: 0; bottom: 0; width: 650px;
        display: flex; flex-direction: column; justify-content: center;
        z-index: 2;
      }}
      .brand-row {{
        display: flex; align-items: center; gap: 18px; margin-bottom: 24px;
      }}
      .logo {{
        width: 78px; height: 78px; border-radius: 20px;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.14);
      }}
      .tag {{
        padding: 8px 18px; border-radius: 999px;
        background: rgba(229, 155, 71, 0.16);
        border: 1px solid rgba(229, 155, 71, 0.35);
        color: #edb066; font-size: 18px; font-weight: 700;
        letter-spacing: 0.06em; text-transform: uppercase;
      }}
      h1 {{
        font-size: 86px; font-weight: 800; letter-spacing: -0.04em; line-height: 0.98;
        margin-bottom: 20px;
      }}
      h1 span {{ color: #e59b47; }}
      .sub {{
        font-size: 28px; color: #c4c4cd; font-weight: 500; line-height: 1.35;
        margin-bottom: 32px; max-width: 590px;
      }}
      .chips {{
        display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 32px;
      }}
      .chip {{
        padding: 10px 18px; border-radius: 999px;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #ececf0; font-size: 19px; font-weight: 600;
      }}
      .chip.green {{
        background: rgba(72, 199, 116, 0.14);
        border-color: rgba(72, 199, 116, 0.34);
        color: #6ee098;
      }}
      .foot {{
        font-size: 20px; color: #9a9aa6; font-weight: 600; letter-spacing: 0.02em;
      }}
      .gradient-fade {{
        position: absolute; inset: 0;
        background: linear-gradient(90deg, #141417 44%, rgba(20,20,23,0.75) 60%, rgba(20,20,23,0.0) 80%);
        z-index: 1; pointer-events: none;
      }}
    </style></head><body>
      <div class="preview-wrap">
        <div class="shot shot-light"><img src="data:image/png;base64,{light_b64}" /></div>
        <div class="shot shot-dark"><img src="data:image/png;base64,{dark_b64}" /></div>
      </div>
      <div class="gradient-fade"></div>
      <div class="left">
        <div class="brand-row">
          <img class="logo" src="{LOGO_URI}" />
          <span class="tag">New Look · 100% Offline</span>
        </div>
        <h1>Don&rsquo;t Get<br/><span>Rekt</span></h1>
        <div class="sub">Can your simulated 2.10 BTC survive 14 real-world Bitcoin attacks?</div>
        <div class="chips">
          <span class="chip green">2.10 BTC At Stake</span>
          <span class="chip">Daily Gauntlet</span>
          <span class="chip">Sudden-Death Endless</span>
        </div>
        <div class="foot">FULL 7-CHAPTER WALKTHROUGH &middot; SOFT LIGHT &amp; STUDIO DARK</div>
      </div>
    </body></html>"""
    render_html_png(browser, html, out_path, 1280, 720)


# ---------------------------------------------------------------------------
# Smart Gameplay Interaction Helpers
# ---------------------------------------------------------------------------

def interact_with_crisis(page, inspect_pause=1.6):
    """Interact authentically with whatever procedural crisis is currently displayed."""
    # 1. If "Group by 4 Chars" exists, click it so viewers see the inspection tool!
    diff_btn = page.query_selector("#toggle-diff")
    if diff_btn:
        time.sleep(min(inspect_pause, 1.3))
        try:
            diff_btn.click()
        except Exception:
            pass
        time.sleep(1.1)

    # 2. If "Look at Hardware Signer Screen" exists, click it!
    hw_btn = page.query_selector("#inspect-hw")
    if hw_btn:
        time.sleep(min(inspect_pause, 1.1))
        try:
            hw_btn.click()
        except Exception:
            pass
        time.sleep(1.2)

    # 3. If UTXO picker exists, select non-dust checkboxes so submission succeeds cleanly!
    utxo_boxes = page.query_selector_all("input[data-utxo]")
    if utxo_boxes:
        time.sleep(0.8)
        picked = 0
        for box in utxo_boxes:
            row_text = box.evaluate("el => el.closest('label')?.innerText || ''")
            if "0.00000" not in row_text and "NO-KYC" not in row_text.upper() and "DUST" not in row_text.upper():
                try:
                    box.click()
                    picked += 1
                    time.sleep(0.35)
                except Exception:
                    pass
                if picked >= 2:
                    break
        if picked == 0 and utxo_boxes:
            try:
                utxo_boxes[0].click()
            except Exception:
                pass
        time.sleep(0.6)
    elif not diff_btn and not hw_btn:
        time.sleep(inspect_pause)

    # 4. Click a choice button
    choices = page.query_selector_all(".btn-choice")
    if choices:
        # Pick the second choice sometimes for visual variety
        try:
            choices[0].click()
        except Exception:
            pass


def fast_complete_daily_to_scorecard(page):
    """Quickly complete a Daily Gauntlet run so the real Final Report Card + canvas PNG renders."""
    page.click('[data-start="daily"]')
    time.sleep(0.25)
    for _ in range(14):
        # Handle UTXO picker if encountered
        utxo_boxes = page.query_selector_all("input[data-utxo]")
        if utxo_boxes:
            try:
                utxo_boxes[0].click()
                if len(utxo_boxes) > 1:
                    utxo_boxes[1].click()
            except Exception:
                pass
        choice = page.query_selector(".btn-choice")
        if choice:
            try:
                choice.click()
                time.sleep(0.10)
            except Exception:
                pass
        next_btn = page.query_selector("#next-btn")
        if next_btn:
            txt = (next_btn.inner_text() or "").strip()
            try:
                next_btn.click()
                time.sleep(0.14)
            except Exception:
                pass
            if "Report Card" in txt:
                time.sleep(0.45)
                break
        if page.query_selector("#scorecard-canvas"):
            time.sleep(0.45)
            break


# ---------------------------------------------------------------------------
# Live 1080p Recording Pipeline
# ---------------------------------------------------------------------------

def record_all_clips(browser, base_url: str, durations: dict):
    clips = {}
    light_home_shot = TMP / "shot-light-home.png"
    dark_home_shot = TMP / "shot-dark-home.png"

    def capture(key, dur_sec, color_scheme="light", zoom=1.28, setup_fn=None, during_fn=None):
        out_mp4 = TMP / f"clip-{key}.mp4"
        if RESUME and out_mp4.exists() and out_mp4.stat().st_size > 10000:
            print(f"  Reusing cached clip [{key}]...", flush=True)
            clips[key] = out_mp4
            return
        rec_sec = math.ceil(dur_sec) + 2
        print(f"  Recording live 1080p clip [{key}] ({rec_sec}s, theme={color_scheme}, zoom={zoom})...", flush=True)

        ctx = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            device_scale_factor=1,
            color_scheme=color_scheme,
            record_video_dir=str(TMP),
            record_video_size={"width": 1920, "height": 1080},
        )
        page = ctx.new_page()
        t0 = time.time()
        page.goto(base_url, wait_until="networkidle")
        page.evaluate(f"document.documentElement.style.zoom = '{zoom}'")
        time.sleep(0.45)
        if setup_fn:
            setup_fn(page)
        time.sleep(0.35)
        trim_start = max(0.0, time.time() - t0)

        t_start = time.time()
        if during_fn:
            try:
                during_fn(page, rec_sec)
            except Exception as e:
                print(f"    (note during {key}: {e})")
        elapsed = time.time() - t_start
        remain = rec_sec - elapsed
        if remain > 0:
            time.sleep(remain)
        # Force a final repaint so webm flushes trailing frames cleanly
        page.evaluate("() => { document.body.style.opacity = '0.999'; requestAnimationFrame(() => document.body.style.opacity = '1'); }")
        time.sleep(0.25)

        webm_path = Path(page.video.path())
        ctx.close()

        run([
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-ss", f"{trim_start:.2f}",
            "-i", str(webm_path),
            "-vf", "tpad=stop_mode=clone:stop_duration=15,scale=1920:1080:flags=lanczos",
            "-t", str(rec_sec),
            "-r", "30",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p",
            "-an", "-y", str(out_mp4),
        ])
        webm_path.unlink(missing_ok=True)
        clips[key] = out_mp4

    # 1. Promo Home: Light -> smooth toggle to Studio Dark -> gentle scroll
    def promo_home_during(page, rec_sec):
        page.screenshot(path=str(light_home_shot))
        time.sleep(2.1)
        page.click("#btn-theme")
        time.sleep(0.6)
        page.screenshot(path=str(dark_home_shot))
        time.sleep(1.5)
        page.evaluate("window.scrollBy({ top: 180, behavior: 'smooth' })")
        time.sleep(1.6)
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")

    capture("promo_home", durations["promo_home"], color_scheme="light", zoom=1.32, during_fn=promo_home_during)

    # 2. Promo Daily: Crisp Light Mode live crisis + inspect tool + debrief
    def promo_daily_setup(page):
        page.click('[data-start="daily"]')
        time.sleep(0.35)

    def promo_daily_during(page, rec_sec):
        interact_with_crisis(page, inspect_pause=2.0)
        time.sleep(2.8)
        nxt = page.query_selector("#next-btn")
        if nxt:
            nxt.click()
            time.sleep(2.0)
            interact_with_crisis(page, inspect_pause=1.5)

    capture("promo_daily", durations["promo_daily"], color_scheme="light", zoom=1.22, setup_fn=promo_daily_setup, during_fn=promo_daily_during)

    # 3. Promo Endless: Studio Dark Mode + Chaos Noise ON + Sudden-Death Endless
    def promo_endless_setup(page):
        page.click("#btn-chaos-top")
        time.sleep(0.25)
        page.click('[data-start="endless"]')
        time.sleep(0.35)

    def promo_endless_during(page, rec_sec):
        interact_with_crisis(page, inspect_pause=2.4)
        time.sleep(2.4)

    capture("promo_endless", durations["promo_endless"], color_scheme="dark", zoom=1.22, setup_fn=promo_endless_setup, during_fn=promo_endless_during)

    # 4. Promo Scorecard: Studio Light -> Final Report Card scrolled cleanly to PNG card
    def promo_scorecard_setup(page):
        fast_complete_daily_to_scorecard(page)

    def promo_scorecard_during(page, rec_sec):
        time.sleep(1.5)
        page.evaluate("window.scrollBy({ top: 220, behavior: 'smooth' })")
        time.sleep(2.5)

    capture("promo_scorecard", durations["promo_scorecard"], color_scheme="light", zoom=1.15, setup_fn=promo_scorecard_setup, during_fn=promo_scorecard_during)

    # 5. Tour Home (longer): Light mode overview, scroll feature cards, toggle Studio Dark, scroll back up
    def tour_home_during(page, rec_sec):
        time.sleep(5.5)
        page.evaluate("window.scrollBy({ top: 240, behavior: 'smooth' })")
        time.sleep(4.5)
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
        time.sleep(2.0)
        page.click("#btn-theme")
        time.sleep(5.5)
        page.evaluate("window.scrollBy({ top: 240, behavior: 'smooth' })")
        time.sleep(4.5)
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")

    capture("tour_home", durations["tour_home"], color_scheme="light", zoom=1.28, during_fn=tour_home_during)

    # 6. Tour Daily (Light Mode, 2-3 crises + full debrief reading)
    def tour_daily_setup(page):
        page.click('[data-start="daily"]')
        time.sleep(0.35)

    def tour_daily_during(page, rec_sec):
        t0 = time.time()
        while time.time() - t0 < rec_sec - 3:
            interact_with_crisis(page, inspect_pause=2.5)
            time.sleep(4.2)
            nxt = page.query_selector("#next-btn")
            if nxt:
                nxt.click()
                time.sleep(0.6)
            else:
                break

    capture("tour_daily", durations["tour_daily"], color_scheme="light", zoom=1.22, setup_fn=tour_daily_setup, during_fn=tour_daily_during)

    # 7. Tour Drill (mix of Studio Dark + cycling through multiple attack families!)
    def tour_drill_setup(page):
        btn = page.query_selector('[data-start="drill"]') or page.query_selector('[data-start="daily"]')
        btn.click()
        time.sleep(0.35)

    def tour_drill_during(page, rec_sec):
        t0 = time.time()
        step = 0
        while time.time() - t0 < rec_sec - 3:
            if step == 2:
                try:
                    page.click("#btn-theme")
                except Exception:
                    pass
                time.sleep(0.4)
            interact_with_crisis(page, inspect_pause=2.0)
            time.sleep(2.4)
            nxt = page.query_selector("#next-btn")
            if nxt:
                nxt.click()
                time.sleep(0.5)
            else:
                break
            step += 1

    capture("tour_drill", durations["tour_drill"], color_scheme="dark", zoom=1.22, setup_fn=tour_drill_setup, during_fn=tour_drill_during)

    # 8. Tour Endless (Studio Dark + Chaos Noise)
    def tour_endless_setup(page):
        page.click("#btn-chaos-top")
        time.sleep(0.3)
        page.click('[data-start="endless"]')
        time.sleep(0.35)

    def tour_endless_during(page, rec_sec):
        time.sleep(2.5)
        interact_with_crisis(page, inspect_pause=3.0)
        time.sleep(5.5)
        nxt = page.query_selector("#next-btn")
        if nxt and "Next Crisis" in (nxt.inner_text() or ""):
            nxt.click()
            time.sleep(3.5)
            interact_with_crisis(page, inspect_pause=2.5)
            time.sleep(4.0)

    capture("tour_endless", durations["tour_endless"], color_scheme="dark", zoom=1.22, setup_fn=tour_endless_setup, during_fn=tour_endless_during)

    # 9. Tour Scorecard (Light -> scroll PNG card -> toggle Studio Dark scorecard!)
    def tour_scorecard_setup(page):
        fast_complete_daily_to_scorecard(page)

    def tour_scorecard_during(page, rec_sec):
        time.sleep(3.5)
        page.evaluate("window.scrollBy({ top: 240, behavior: 'smooth' })")
        time.sleep(5.5)
        page.click("#btn-theme")
        time.sleep(5.0)
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")

    capture("tour_scorecard", durations["tour_scorecard"], color_scheme="light", zoom=1.15, setup_fn=tour_scorecard_setup, during_fn=tour_scorecard_during)

    return clips, light_home_shot, dark_home_shot


# ---------------------------------------------------------------------------
# Compositing
# ---------------------------------------------------------------------------

def composite_video(browser, scenes, voice_meta, clips, out_mp4: Path, intro_eyebrow: str, intro_sub: str, crf: str = "20"):
    intro_png = TMP / f"{out_mp4.stem}-intro.png"
    outro_png = TMP / f"{out_mp4.stem}-outro.png"
    render_intro_card(browser, intro_png, intro_eyebrow, intro_sub)
    render_outro_card(browser, outro_png)

    seg_files = []
    for s in scenes:
        sid = s["id"]
        vm = voice_meta[sid]
        total_dur = vm["total_dur"]
        lead_ms = round(vm["lead"] * 1000)

        seg_mp4 = TMP / f"{sid}.mp4"
        if RESUME and seg_mp4.exists() and seg_mp4.stat().st_size > 50000:
            print(f"  Reusing segment [{sid}]...", flush=True)
            seg_files.append(seg_mp4)
            continue

        print(f"  Compositing segment [{sid}] ({total_dur:.1f}s)...", flush=True)
        wav = TMP / f"{sid}.wav"
        run([
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-i", str(vm["mp3"]),
            "-af", f"adelay={lead_ms}|{lead_ms},apad=whole_dur={total_dur:.2f}",
            "-ar", "48000", "-ac", "2", "-y", str(wav),
        ])

        fade_d = 0.30
        fade_out_st = max(0.0, total_dur - fade_d)

        if s.get("kind") in ("card_intro", "card_outro"):
            card_png = intro_png if s["kind"] == "card_intro" else outro_png
            run([
                "ffmpeg", "-hide_banner", "-loglevel", "error",
                "-loop", "1", "-t", f"{total_dur:.2f}", "-i", str(card_png),
                "-i", str(wav),
                "-vf", (
                    f"scale=1920:1080,"
                    f"fade=t=in:st=0:d={fade_d},fade=t=out:st={fade_out_st:.2f}:d={fade_d},"
                    f"format=yuv420p"
                ),
                "-r", "30",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", crf, "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-shortest", "-y", str(seg_mp4),
            ])
        else:
            pill_png = TMP / f"{sid}-pill.png"
            render_lower_pill(browser, pill_png, s["badge"], s["title"])
            clip_mp4 = clips[s["clip"]]
            run([
                "ffmpeg", "-hide_banner", "-loglevel", "error",
                "-i", str(clip_mp4),
                "-loop", "1", "-t", f"{total_dur:.2f}", "-i", str(pill_png),
                "-i", str(wav),
                "-filter_complex", (
                    f"[0:v]trim=0:{total_dur:.2f},setpts=PTS-STARTPTS[base];"
                    f"[1:v]format=rgba,fade=t=in:st=0.25:d=0.35:alpha=1,"
                    f"fade=t=out:st={max(0.0, total_dur - 0.45):.2f}:d=0.35:alpha=1[pill];"
                    f"[base][pill]overlay=0:0:shortest=1,"
                    f"fade=t=in:st=0:d={fade_d},fade=t=out:st={fade_out_st:.2f}:d={fade_d},"
                    f"format=yuv420p[vout]"
                ),
                "-map", "[vout]", "-map", "2:a",
                "-t", f"{total_dur:.2f}",
                "-r", "30",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", crf, "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-shortest", "-y", str(seg_mp4),
            ])
        seg_files.append(seg_mp4)

    concat_txt = TMP / f"{out_mp4.stem}-concat.txt"
    concat_txt.write_text("".join(f"file '{f}'\n" for f in seg_files))
    joined = TMP / f"{out_mp4.stem}-joined.mp4"
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_txt),
        "-c", "copy", "-y", str(joined),
    ])

    final_dur = get_duration(joined)
    # Warm, refined low ambient chord bed (A1 + E2 + A2 gentle swell) + broadcast loudnorm
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-i", str(joined),
        "-f", "lavfi", "-t", f"{final_dur:.2f}",
        "-i", (
            "aevalsrc=0.032*sin(2*PI*55.0*t)+0.020*sin(2*PI*82.41*t)+"
            "0.014*sin(2*PI*110.0*t)*(0.6+0.4*sin(2*PI*0.09*t)):s=48000:c=stereo"
        ),
        "-filter_complex", (
            f"[1:a]lowpass=f=220,volume=0.22,afade=t=in:st=0:d=1.6,"
            f"afade=t=out:st={max(0.0, final_dur - 2.0):.2f}:d=2.0[bed];"
            f"[0:a][bed]amix=inputs=2:duration=first:normalize=0,"
            f"loudnorm=I=-16:TP=-1.5:LRA=11[aout]"
        ),
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        "-y", str(out_mp4),
    ])
    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"  ✓ Built {out_mp4.name} ({final_dur:.1f}s, {size_mb:.2f} MB)")
    return final_dur


def build_tour_gif(clips, out_gif: Path):
    """Build a crisp 960x540 animated preview GIF from the new Light/Dark promo highlights."""
    print("  Building crisp 960x540 README animated GIF...")
    parts = [
        (clips["promo_home"], 0.0, 4.2),       # Light -> Dark toggle
        (clips["promo_daily"], 0.5, 4.2),      # Daily live gameplay + debrief
        (clips["promo_endless"], 0.5, 2.8),    # Studio Dark Endless + Chaos
        (clips["promo_scorecard"], 1.2, 2.8),  # Shareable PNG Scorecard
    ]
    sub_mp4s = []
    for idx, (src, ss, dur) in enumerate(parts):
        sub = TMP / f"gif-part-{idx}.mp4"
        run([
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", str(src),
            "-vf", "fps=10,scale=960:540:flags=lanczos",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p",
            "-an", "-y", str(sub),
        ])
        sub_mp4s.append(sub)

    glist = TMP / "gif-concat.txt"
    glist.write_text("".join(f"file '{f}'\n" for f in sub_mp4s))
    gjoined = TMP / "gif-joined.mp4"
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(glist), "-c", "copy", "-y", str(gjoined)])

    palette = TMP / "gif-palette.png"
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-i", str(gjoined),
        "-vf", "fps=10,scale=960:540:flags=lanczos,palettegen=max_colors=128:stats_mode=diff",
        "-y", str(palette),
    ])
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-i", str(gjoined), "-i", str(palette),
        "-lavfi", "fps=10,scale=960:540:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle",
        "-loop", "0", "-y", str(out_gif),
    ])
    size_kb = out_gif.stat().st_size / 1024
    print(f"  ✓ Built {out_gif.name} ({size_kb:.0f} KB)")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    print("=== DON'T GET REKT — New Look Video, Promo, GIF & Thumbnail Builder ===")

    all_items = PROMO_SCENES + TOUR_CHAPTERS
    voice_meta = asyncio.run(generate_all_voices(all_items))

    # Compute exact required clip durations
    durations = {}
    for s in all_items:
        clip_key = s.get("clip")
        if clip_key:
            durations[clip_key] = max(durations.get(clip_key, 0.0), voice_meta[s["id"]]["total_dur"])

    httpd, port = start_static_server()
    base_url = f"http://127.0.0.1:{port}/"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=CHROME_BIN,
                headless=True,
                args=["--no-sandbox", "--disable-gpu-sandbox"],
            )
            try:
                clips, light_home_shot, dark_home_shot = record_all_clips(browser, base_url, durations)

                print("  Rendering redesigned 1280x720 YouTube thumbnail...")
                render_youtube_thumbnail(browser, light_home_shot, dark_home_shot, OUT_THUMB)
                print(f"  ✓ Built {OUT_THUMB.name}")

                print("\n--- Compositing 35s Social Promo Video (X / Nostr) ---")
                composite_video(
                    browser,
                    PROMO_SCENES,
                    voice_meta,
                    clips,
                    OUT_PROMO,
                    intro_eyebrow="New Look · Zero Spoilers · 100% Offline",
                    intro_sub="Can your simulated 2.10 BTC survive real-world attacks?",
                    crf="21",
                )

                print("\n--- Compositing Full 7-Chapter 1080p Walkthrough ---")
                composite_video(
                    browser,
                    TOUR_CHAPTERS,
                    voice_meta,
                    clips,
                    OUT_TOUR,
                    intro_eyebrow="Bitcoin Self-Custody Survival Game · Full Walkthrough",
                    intro_sub="Can your simulated 2.10 BTC survive 14 real-world attacks?",
                    crf="21",
                )

                print("\n--- Building Animated Tour GIF ---")
                build_tour_gif(clips, OUT_GIF)
            finally:
                browser.close()
    finally:
        httpd.shutdown()

    # Print updated YouTube chapter timestamps
    print("\n=== UPDATED YOUTUBE CHAPTERS ===")
    cursor = 0.0
    for ch in TOUR_CHAPTERS:
        mm = int(cursor // 60)
        ss = int(cursor % 60)
        label = "DON'T GET REKT" if ch.get("kind") == "card_intro" else (
            "PLAY DON'T GET REKT" if ch.get("kind") == "card_outro" else ch["title"]
        )
        print(f"{mm:02d}:{ss:02d} {label}")
        cursor += voice_meta[ch["id"]]["total_dur"]

    shutil.rmtree(TMP, ignore_errors=True)
    print("\n✓ All media assets rebuilt with the new look!")


if __name__ == "__main__":
    main()
