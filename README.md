# ₿ DON'T GET REKT

**Can your simulated 2.10 BTC survive real-world attacks?**

An offline-first, zero-tracking Bitcoin self-custody survival game. Instead of boring quizzes, you inspect real-looking attack screens—clipboard vanity swaps, lied-to laptop vs. hardware signer change outputs, fake support DMs, tampered SHA-256 releases, 546-sat dust attacks, fat-fingered miner fees, and 2-of-3 multisig house-fire recovery.

## Features
* **Daily 5-Crisis Gauntlet** (Wordle-style date-seeded run — same 5 attacks worldwide each day)
* **Full 10-Crisis Campaign + ⚡ 20s Panic Mode** covering malware, hardware signing, social engineering, binary verification, coin control, fees, disaster recovery, phishing, giveaway scams, and cloud seed leaks
* **1-Tap Shareable Scorecard** (copyable `🟩🟥` grid for X/Nostr + downloadable 1200×630 PNG report card)
* **100% Static & Offline PWA** — vanilla HTML/JS/CSS, zero external CDNs, zero accounts, zero analytics, zero real keys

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

## License

MIT
