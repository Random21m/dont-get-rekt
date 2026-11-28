# DON'T GET REKT — Launch Posts & Detailed Tutorial Video Kit

**Live URL:** https://random21m.github.io/dont-get-rekt/
**GitHub Repo:** https://github.com/Random21m/dont-get-rekt
**Tour GIF to attach to posts:** `docs/dont-get-rekt-tour.gif` (or your downloaded `1200×630` PNG scorecard!)
**Support Lightning Address:** `npub1t5nvfnlmegsqkqegcpnyek4qf4fc2f2gx2t4lm88h2kq22plpmxqdhgpa9@npub.cash`

---

## PART 1: Ready-to-Paste Launch Posts

### 1. X (Twitter) — Main Viral Post *(Attach `docs/dont-get-rekt-tour.gif`)*

> Think you can keep 2.10 BTC safe?
>
> I built **DON'T GET REKT** — a brutal, offline Bitcoin self-custody survival game.
>
> • 14 CSPRNG procedural attack families (fresh Taproot addresses, 64-char SHA-256 hashes, hardware screens, PSBTs, UTXOs, Lightning, Cashu, Nostr)
> • ~50/50 real attacks vs. legitimate transactions (blindly clicking "Reject" fails too)
> • 15s → 8s live countdown clock + optional 🌪 Chaos Noise
> • Sudden-Death Endless: 1 mistake wipes your stack
>
> Zero tracking. Zero accounts. Works offline.
> Bet you can't survive 5 rounds → https://random21m.github.io/dont-get-rekt/

---

### 2. X (Twitter) — 5-Tweet Follow-Up Thread

**Tweet 1 (Hook + attach `docs/dont-get-rekt-tour.gif`):**
> Most Bitcoin security guides are boring wall-of-text blog posts nobody remembers when panic hits.
>
> So I built **DON'T GET REKT**: a *Papers, Please*-style Bitcoin survival game that is almost impossible to win—and impossible to memorize.
>
> Here's what's inside 🧵👇 https://random21m.github.io/dont-get-rekt/

**Tweet 2 (True Entropy, Zero Spoilers):**
> 1/ Every single round uses `crypto.getRandomValues` to generate brand-new `bc1q`/`bc1p` addresses, 64-char SHA-256 hashes, hardware screens, UTXOs, and Lightning invoices.
>
> No red/green hint buttons. No warning icons. And ~50% of screens are 100% LEGIT—so blindly mashing "Reject" loses too.

**Tweet 3 (Real-World Brutal Traps):**
> 2/ You have 15 seconds (dropping to 8s in Endless) to catch real attacks like:
> • 1-char confusable swaps (`p`/`q`, `0`/`8`, `c`/`e`) inside a 62-char Taproot address
> • Compromised laptop vs. Hardware Signer change outputs
> • Hidden 0.10 BTC PSBT fee-math traps
> • Unlabeled 546-sat dust trackers
> • 0-conf RBF trades & Nostr `lud16` typosquats

**Tweet 4 (Chaos Mode + Sudden Death):**
> 3/ Think it's still too easy?
>
> Flip on **🌪 Chaos Noise** (synthesized fake DM pings, radio static, and an accelerating heartbeat) and jump into **♾️ Sudden-Death Endless**—one wrong call drains all 2.10 BTC, just like real self-custody.

**Tweet 5 (Challenge + Open Source):**
> 4/ Zero ads. Zero trackers. Zero real keys. 100% offline PWA and MIT open-source.
>
> Play **Daily Gauntlet #1**, hit **Copy Score**, and reply with your `🟩🟥` grid below 👇
>
> Play: https://random21m.github.io/dont-get-rekt/
> Code: https://github.com/Random21m/dont-get-rekt

---

### 3. Nostr Launch Note *(Attach `docs/dont-get-rekt-tour.gif`)*

> Built a brutal, zero-tracking Bitcoin self-custody survival game: **DON'T GET REKT** ⚡
>
> Start with 2.10 simulated BTC and survive 14 CSPRNG procedural attack families under a 15s→8s live clock:
> - 1-char Taproot clipboard swaps & address poisoning
> - Evil hardware change outputs & PSBT SIGHASH / mental-math fee traps
> - Dynamic UTXO coin control (avoiding unlabeled 546-sat dust & KYC merges)
> - Cashu mint DLEQ/HTTP checks & Nostr NIP-07 / `lud16` hijack prompts
> - 0-conf RBF trades, BIP-39 fingerprints, multisig quorums & spear-phishing
>
> Zero spoilers. Neutral shuffled buttons. ~50/50 real traps vs. clean transactions. Optional 🌪 Chaos Noise mode.
>
> Reply with your Daily #1 🟩🟥 scorecard!
> https://random21m.github.io/dont-get-rekt/
>
> #bitcoin #selfcustody #nostr #cashu #grownostr

---

### 4. Stacker News (`~bitcoin`)

**Title:** `DON'T GET REKT — Brutal, offline, CSPRNG Bitcoin self-custody survival game`
**URL:** `https://random21m.github.io/dont-get-rekt/`
**Text:**
> I built an open-source, zero-tracking, offline PWA game to build real Bitcoin self-custody muscle memory instead of reading static checklists.
>
> Unlike a quiz you can memorize, every round is generated with `crypto.getRandomValues` across 14 families (1-char confusable Bech32/Taproot swaps, SHA-256 digests, laptop-vs-hardware screen mismatches, silent PSBT fee math, dynamic 1-or-2 UTXO coin control, BOLT11 invoices, Cashu mint checks, Nostr NIP-07/`lud16` traps, BIP-39 fingerprints, multisig quorums, and 0-conf RBF settlement). Roughly half of screens are legitimate, action buttons are neutral and shuffled, and Sudden-Death Endless wipes your stack on a single mistake under a 15s→8s countdown clock.
>
> Source (MIT): https://github.com/Random21m/dont-get-rekt — curious what your highest Sudden-Death streak is!

---

### 5. Reddit (`r/Bitcoin`)

**Title:** `I built a free, offline game to practice spotting real Bitcoin attacks (clipboard malware, evil change outputs, dust, bad fees) before risking real sats`
**Body:**
> Most people only learn about clipboard-hijacking malware, evil change outputs, missing change fees, or 546-sat dust attacks *after* losing money.
>
> I made **DON'T GET REKT** — a free, open-source, 100% offline web game (zero accounts, zero tracking, simulated BTC only) where you inspect randomized Bitcoin screens under a timer and decide whether to sign/broadcast or reject. Roughly half the transactions are actually legitimate so you can't just mash "Reject" on everything.
>
> Play in your browser (or install offline): https://random21m.github.io/dont-get-rekt/
> Open-source repo (MIT): https://github.com/Random21m/dont-get-rekt
>
> Would love feedback on what real-world self-custody traps I should add next!

---

## PART 2: Detailed Tutorial Video Scripts (Ready to Record with OBS / Loom)

### Video A — 90-Second Viral Demo (Best for X, Nostr, Shorts, Reels)

| Timestamp | On-Screen Action | Spoken Voiceover (Word-for-Word) |
| :--- | :--- | :--- |
| **0:00–0:08** | Open `https://random21m.github.io/dont-get-rekt/`. Hover over **2.10 BTC** and the 3 modes. | *"99% of Bitcoiners think they'd never fall for a hack—until a 15-second timer starts ticking. This is DON'T GET REKT, a free offline game that trains your self-custody instincts before you risk real sats."* |
| **0:08–0:16** | Flip **🌪 Chaos Noise** ON in the top bar. Click **♾️ Sudden Death Endless**. | *"I'm turning on Chaos Noise—fake pings, static, and a heartbeat—and jumping into Sudden-Death Endless. One single mistake drains all 2.10 Bitcoin."* |
| **0:16–0:32** | Show a **Clipboard / Address** crisis. Click **`⌗ Group by 4 Chars`**. Scan quickly and spot a 1-char diff (or confirm clean match). Click the right button. | *"Every address and hash is generated fresh with real cryptographic entropy—no memorizing, no red or green hint buttons. Hit Group by 4 Chars just like a real hardware wallet... right there, one single character swapped. Aborted!"* |
| **0:32–0:48** | Show a **Hardware Signer Audit**. Click **`📟 Look at Hardware Signer Screen`**. Point cursor at Output #2 / Fee. Make the call. | *"Next: your laptop says 1.35 BTC is going safely back to your own change address. Never trust the computer—check the hardware signer screen... boom, it's routing to an External address. Rejected."* |
| **0:48–1:05** | Show **Dynamic UTXO Coin Control** (or **PSBT Math**). Check two clean KYC coins while skipping `0.00000546 BTC` and `NO-KYC`. Broadcast. | *"Coin control round: cover the invoice using clean KYC coins, don't touch the unlabeled 546-sat dust tracker, and never merge your private P2P stack. Broadcast—survived."* |
| **1:05–1:18** | Intentionally fail (or let the 8s clock expire!) to show the **REKT** shake, debrief explanation, and **"REAL-WORLD FIX"** card. | *"Wait too long—or miss a polite spear-phish or 0-conf RBF trade—and you're wiped. Every debrief explains the exact real-world fix so it never happens with real money."* |
| **1:18–1:30** | Show the **Final Report Card** (`🟩🟩🟩🟥`), click **📋 Copy Score** and **⬇ Save PNG Card**. | *"Zero tracking, zero accounts, works completely offline, 100% open source. Link is in the post—reply with your streak and see if you can beat me."* |

---

### Video B — Full 3-Minute Step-by-Step Beginner Tutorial (Best for YouTube / Pinned Guide)

1. **0:00–0:25 — Intro & Safety Guarantee:** Explain why practicing with *simulated* 2.10 BTC offline builds muscle memory without risking real keys. Point out: zero login, zero tracking, installable as a phone PWA (Share → Add to Home Screen).
2. **0:25–0:55 — Choosing Your Mode:**
   * **Untimed Practice:** Uncheck `⏱ Live Clock` on your first run so you can inspect every screen calmly and read every debrief.
   * **Daily Gauntlet #N:** Same 5 randomized crises worldwide every UTC day (great for challenging friends).
   * **Sudden-Death Endless + 🌪 Chaos Noise:** The real stress test—clock tightens from 15s down to 8s, one mistake wipes everything.
3. **0:55–2:30 — Walkthrough of the Core Attack Families (Demo 1 of Each):**
   * **Character-Level Audits** *(Clipboard Swaps, Address Poisoning, SHA-256 Digests, BIP-39 Fingerprints)*: Show how to use **`⌗ Group by 4 Chars`** and scan left-to-right in 4-character blocks rather than only checking the start and end.
   * **Trust-No-Host Audits** *(Hardware Signer Cross-Check & PSBT SIGHASH/Math)*: Always click **`📟 Look at Hardware Signer Screen`**, verify Output #1, Output #2 ownership (`Self Change` vs `External`), exact fee, `SIGHASH_ALL`, and verify `Inputs - Outputs` leaves a normal miner fee.
   * **Coin Control & Settlement** *(Dynamic UTXOs & 0-Conf RBF)*: Explain why you leave unlabeled `330–888`-sat dust frozen, never merge `NO-KYC` with `KYC`, and check **Confirmations** (not just the `RBF: Yes` flag!) before handing over goods in person.
   * **Modern Bitcoin Ecosystem** *(Lightning BOLT11, Cashu Ecash Mints, Nostr NIP-07, Spear-Phishing)*: Count digits and check expiry on BOLT11, demand HTTPS + NUT-12 DLEQ + pocket-cash limits on Cashu mints, never paste raw `nsec1` or approve `Kind 0` `lud16` swaps, and spot polite lookalike domains (`sparrowwaIlet.com`, `bitbox-swiss.com`).
4. **2:30–3:00 — Sharing & Supporting:** Show the Final Report Card, 1-tap `📋 Copy Score`, `⬇ Save PNG Card`, and how to verify/self-host the open-source repo on GitHub.
