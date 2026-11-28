# ₿ DON'T GET REKT

**Can your simulated 2.10 BTC survive real-world attacks?**

An offline-first, zero-tracking Bitcoin self-custody survival game. Instead of boring quizzes, you inspect real-looking attack screens—clipboard vanity swaps, lied-to laptop vs. hardware signer change outputs, fake support DMs, tampered SHA-256 releases, 546-sat dust attacks, fat-fingered miner fees, and 2-of-3 multisig house-fire recovery.

## Features
* **CSPRNG Procedural Engine (`crypto.getRandomValues`):** Every run generates brand-new Bech32 addresses, 64-char SHA-256 hashes, hardware signer screens, fee math, Lightning invoices, and UTXO puzzles—randomly mixing **subtle attacks** with **100% legitimate transactions** behind neutral shuffled buttons.
* **Daily 5-Crisis Gauntlet** (Wordle-style date-seeded run — same 5 unpredictable crises worldwide each day)
* **♾️ Endless "Survive Until Rekt" Mode + ⚡ 20s Panic Mode** (infinite CSPRNG stream that speeds up as your streak climbs)
* **12-Crisis Full Drill** mixing 8 procedural generators and 12 curated real-world Bitcoin crises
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

## Support

DON'T GET REKT is free and stays free. If it sharpened your self-custody instincts, you can send a tip over Lightning:

<img src="support-qr.svg" alt="QR code for the Lightning address below" width="220">

`npub1vj8zjhnmkhekv93e2xmrz7kfwuxq25vrzw53u4dqhwd2lp5smvks3mwu2n@npub.cash`

*(An npub.cash Lightning address: scan the QR code or paste the address into any Lightning wallet.)*

## License

MIT
