# CEO & CFO Revenue Playbook — DON'T GET REKT

**Operating Cost:** `$0/month` (100% static GitHub Pages)
**Custody / Regulatory Surface:** Zero (pure educational simulator; simulated BTC only; never holds or routes user funds)

---

## 1. Plug In Your Passive Referral Links (10 Minutes, One-Time)

Open `src/config.js` and replace the URLs inside `SITE_CONFIG.remedies` with your own affiliate / referral links from Bitcoin-only programs (all free to join):

| Debrief Slot | High-Intent Programs to Join |
| :--- | :--- |
| `hardwareWallet` | Coinkite (Coldcard), Foundation (Passport), Bitkey, or Trezor Bitcoin-only |
| `steelBackup` | Stamp Seed, Coinkite Seedplate, Cryptosteel, or SeedHammer |
| `bitcoinOnlyExchange` | Strike, River, or Swan referral link |

**Why this converts:** Players click the remedy link 5 seconds after losing simulated BTC to that exact attack—peak buying intent with zero sleazy ads.

---

## 2. Launch Sequence (Day 1 — Zero Ad Spend)

1. Push to `github.com/Random21m/dont-get-rekt` and enable **GitHub Pages** (`main` root).
2. Play **Daily #1** yourself, download your PNG scorecard, and post on:
   * **X (`@Random21m`)** — attach the PNG + your `🟩🟩🟥🟩🟩` grid:
     > Built a 3-minute offline Bitcoin survival game. You start with 2.10 BTC and face clipboard malware, evil change outputs, fake support DMs, dust attacks, and a house fire.
     >
     > Daily #1: 🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩 10/10
     > Zero tracking. Zero accounts. Bet you can't beat it → https://random21m.github.io/dont-get-rekt/
   * **Nostr** — same post with `#bitcoin #selfcustody #grownostr` (plus your Lightning address `npub1t5nvfnlmegsqkqegcpnyek4qf4fc2f2gx2t4lm88h2kq22plpmxqdhgpa9@npub.cash` for zaps).
   * **Stacker News** — submit under `~bitcoin` or `~tech` (Bitcoiners love hands-on security tools and zap generously).
   * **r/Bitcoin** — frame it as *"I built a free, offline game to practice spotting Bitcoin scams, clipboard hijacks, and bad change outputs before risking real sats."*

---

## 3. SeedSigner Launch Shoutout & Multi-Sponsor Slots

The Founding Sponsor slot is gifted to **SeedSigner FOSS** (live in `SITE_CONFIG.sponsors` inside `src/config.js`) for instant social proof and community goodwill—and you can keep them up as long as you want while running additional paid sponsors alongside them.

Once you have a few thousand plays or a viral thread, DM 5–10 Bitcoin-only hardware/backup brands (Coinkite, Foundation, Stamp Seed, AnchorWatch, Unchained, Bull Bitcoin, Sparrow/Nunchuk ecosystem):

> Hey [Name] — I built DON'T GET REKT (https://random21m.github.io/dont-get-rekt/), a free open-source Bitcoin self-custody game where people practice spotting clipboard malware, bad change outputs, and multisig fire recovery. We gifted our founding FOSS slot to SeedSigner and had [X] players this week. Want to claim an open Scenario Sponsor slot (250k sats/mo) or Title Sponsor slot (750k sats/mo)? No ad pixels, just a clean link on the title/summary banner and matching debrief screens.

When someone pays your Lightning address (`npub1t5nvfnlmegsqkqegcpnyek4qf4fc2f2gx2t4lm88h2kq22plpmxqdhgpa9@npub.cash`), append a new object to `SITE_CONFIG.sponsors` in `src/config.js` (add `debriefCategories` or `debriefRemedyKeys` to feature them on specific debrief cards too), commit, and push—done in 30 seconds.

---

## 4. Minimal-Effort Growth Flywheel

Every time a major Bitcoin scam, wallet exploit, or fee-spike story trends on X/Nostr:
1. Add **1 new scenario object** to `src/scenarios.js` (~30 lines).
2. Post *"Added today's [Attack Name] as Crisis #9 in DON'T GET REKT — see if you catch it."*
3. Instant fresh viral wave -> more affiliate clicks, more zaps, higher sponsor rates.
