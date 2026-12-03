# ₿ DON'T GET REKT

**Can your simulated 2.10 BTC survive real-world attacks?**

### ▶ [Play Live → https://random21m.github.io/dont-get-rekt/](https://random21m.github.io/dont-get-rekt/)

[![DON'T GET REKT — Offline Bitcoin Self-Custody Survival Game](og-image.png)](https://random21m.github.io/dont-get-rekt/)

### 🎬 Full 1080p Narrated Walkthrough Video (3m 04s · 7 Chapters)

<p align="center">
  <a href="https://www.youtube.com/watch?v=JboDPxLIFpw">
    <img src="docs/youtube-thumbnail.png" alt="Watch the DON'T GET REKT Full 1080p Walkthrough on YouTube" width="85%">
  </a>
</p>

> **[▶ Watch the full walkthrough on YouTube](https://www.youtube.com/watch?v=JboDPxLIFpw)** — 7-chapter tour covering the redesigned Light & Studio Dark UI, Daily 10-Crisis Gauntlet, 14 CSPRNG procedural attack families, Sudden-Death Endless Mode, Chaos Noise Mode, and shareable report cards.
> Direct offline copies: [`docs/dont-get-rekt-tour.mp4`](https://raw.githubusercontent.com/Random21m/dont-get-rekt/main/docs/dont-get-rekt-tour.mp4) (full walkthrough) · [`docs/dont-get-rekt-promo.mp4`](https://raw.githubusercontent.com/Random21m/dont-get-rekt/main/docs/dont-get-rekt-promo.mp4) (52s X/Nostr promo)

## Quick Tour

<p align="center">
  <a href="https://random21m.github.io/dont-get-rekt/"><img src="docs/dont-get-rekt-tour.gif" alt="Animated walkthrough of DON'T GET REKT" width="100%"></a>
</p>

An offline-first, zero-tracking Bitcoin self-custody survival game built to be impossible to memorize or pattern-match. Every round rolls fresh CSPRNG data and forces you to inspect real-world Bitcoin traps under a live countdown clock.

## Features
* **14 CSPRNG Procedural Families (`crypto.getRandomValues`):** Fresh `bc1q`/`bc1p` addresses, 64-char SHA-256 digests, hardware signer screens, fee math, BOLT11 Lightning invoices, address poisoning, dynamic 1-or-2 UTXO coin control, spear-phishing emails, Cashu mints, Nostr NIP-07/`nsec` prompts, PSBT `SIGHASH` audits, BIP-39 fingerprints, multisig quorums, and 0-conf RBF trades.
* **Zero Spoilers & ~50/50 Attack vs. Legit:** Neutral shuffled buttons and realistic raw data—no red/green giveaways, and blindly clicking "Reject" fails too.
* **Daily 10-Crisis Gauntlet** (Wordle-style date-seeded run — same 10 distinct crises worldwide each day) + **14-Crisis Full Drill** (all 14 attack vectors)
* **♾️ Sudden-Death Endless Mode + 15s → 8s Live Clock:** One mistake wipes your stack, and the clock tightens as your streak climbs *(untimed Practice toggle included)*.
* **🌪 Chaos Noise Mode:** Optional Web Audio distraction synthesizer (heartbeats, fake DM pings, radio static, urgent final-5s ticks — zero audio files).
* **1-Tap Shareable Scorecard:** Copyable `🟩🟥` grid for X/Nostr + downloadable `1200×630` PNG report card.
* **100% Static & Offline PWA:** Vanilla HTML/JS/CSS, zero external CDNs, zero accounts, zero tracking, zero real keys.

## Run Locally

```bash
python3 -m http.server 8080
# Open http://localhost:8080
```

## Run Tests

```bash
node --test tests/scenarios.test.mjs
```

## Sponsoring / Customizing

Edit [src/config.js](src/config.js) to update the Lightning address, sponsor banner, or debrief tool links.

## Support

DON'T GET REKT is free and stays free. If it sharpened your self-custody instincts, you can send a tip over Lightning:

<img src="support-qr.svg" alt="QR code for the Lightning address below" width="220">

`keywest@strike.me`

*(A strike.me Lightning address: scan the QR code or paste the address into any Lightning wallet.)*

You can also support DON'T GET REKT by picking up a **[BitBox02 hardware wallet](https://shop.bitbox.swiss/?ref=bnlrxbhz)** *(referral link)* — Swiss-made, open-source Bitcoin hardware security.

## License

MIT
