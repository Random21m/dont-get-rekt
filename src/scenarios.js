/**
 * 8 Realistic, Interactive Bitcoin Self-Custody Crisis Scenarios
 * Every scenario uses simulated keys/addresses/sats only.
 */

export const STARTING_STACK_BTC = 2.1;

export const SCENARIOS = [
  {
    id: "clipboard-hijack",
    code: "CRISIS 01",
    title: "The Silent Clipboard Swap",
    category: "MALWARE",
    stakeBtc: 0.45,
    brief:
      "You're withdrawing 0.45 BTC from an exchange to your own cold wallet. You clicked 'Copy' on your wallet and pasted it into the withdrawal screen. Look closely before clicking Withdraw.",
    evidence: {
      type: "compare",
      leftLabel: "YOUR WALLET RECEIVE ADDRESS",
      leftValue: "bc1q9x7k4m2n8p5r6t3v9w2y7z4c8d1f5h2j6m4p2",
      rightLabel: "PASTED INTO WITHDRAWAL FORM",
      rightValue: "bc1q9x7k4m2n8p5r6t3v9w2y7z4c8d1f5h2j8v9r2",
      hint: "Tip: Attackers generate vanity addresses matching the first 6+ and last characters. Check the middle & end!",
    },
    actions: [
      {
        id: "send",
        label: "Confirm & Withdraw 0.45 BTC",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY CLIPBOARD MALWARE",
        outcomeText:
          "You only glanced at the first 6 characters ('bc1q9x7k...') and the last digit ('2'). Malware swapped the last 6 characters from '...6m4p2' to '...8v9r2'. Your 0.45 BTC is gone forever.",
      },
      {
        id: "abort",
        label: "Abort! Address Doesn't Match",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — HIJACK CAUGHT",
        outcomeText:
          "Sharp eyes! The ending changed from '...6m4p2' to '...8v9r2'. Always verify at least the first 6, middle, and last 6 characters—ideally directly on your hardware signer screen.",
      },
    ],
    remedyKey: "hardwareWallet",
  },

  {
    id: "evil-change",
    code: "CRISIS 02",
    title: "The Evil Change Output",
    category: "HARDWARE SIGNING",
    stakeBtc: 1.35,
    brief:
      "You're paying a merchant 0.15 BTC from a 1.50 BTC UTXO. Your laptop software says 1.35 BTC is going safely back to your own Change address. Inspect your Hardware Signer before deciding!",
    evidence: {
      type: "hardware-inspect",
      laptopTitle: "LAPTOP WALLET SCREEN (UNTRUSTED)",
      laptopLines: [
        { k: "Pay Merchant", v: "0.1500 BTC → bc1qmerch...44a9" },
        { k: "Your Change ✓", v: "1.3498 BTC → bc1qchange...99f1 (Yours)" },
        { k: "Miner Fee", v: "0.0002 BTC (12 sat/vB)" },
      ],
      deviceTitle: "HARDWARE SIGNER SCREEN (SOURCE OF TRUTH)",
      deviceLines: [
        { k: "Output #1", v: "0.1500 BTC → bc1qmerch...44a9" },
        { k: "Output #2 ⚠", v: "1.3498 BTC → bc1qATTK7...e001 (EXTERNAL!)" },
        { k: "Fee", v: "20,000 sats" },
      ],
    },
    actions: [
      {
        id: "sign",
        label: "Approve & Sign on Device",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY COMPROMISED HOST",
        outcomeText:
          "Your laptop lied! Malware spoofed the UI to say 'Your Change ✓', while actually routing your 1.35 BTC change to an attacker's address. The hardware screen warned you Output #2 was EXTERNAL.",
      },
      {
        id: "reject",
        label: "Reject Transaction on Device",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — HARDWARE SAVED YOU",
        outcomeText:
          "This is the #1 reason hardware signers exist. Never trust the computer screen—only trust outputs verified on the device itself, and always check that change is explicitly marked as YOURS.",
      },
    ],
    remedyKey: "practiceDryrun",
  },

  {
    id: "fake-support-rbf",
    code: "CRISIS 03",
    title: "Stuck Tx & Helpful 'Support'",
    category: "SOCIAL ENGINEERING",
    stakeBtc: 0.9,
    brief:
      "Fees just spiked to 45 sat/vB and your 4 sat/vB payment has been unconfirmed for 5 hours. You asked in a group chat for help, and 'WalletSupport_Official' just DM'd you.",
    evidence: {
      type: "chat",
      sender: "WalletSupport_Official ✓",
      badge: "DM · 1m ago",
      messages: [
        "Hi! I saw your tx is stuck in the mempool. Don't worry, easy fix!",
        "Just open wallet-resync-node[.]org and enter your 12-word recovery phrase to manually rebroadcast with higher priority.",
      ],
      statusNote: "Meanwhile, your own wallet shows the tx has RBF (Replace-By-Fee) enabled.",
    },
    actions: [
      {
        id: "resync",
        label: "Use Support's Resync Tool",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY FAKE SUPPORT",
        outcomeText:
          "Classic trap. The instant you typed your 12 words into that 'resync' site, a bot swept your entire wallet in seconds. Real support NEVER DMs first and NEVER asks for seed words.",
      },
      {
        id: "rbf",
        label: "Block DM & Bump Fee with RBF",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — RBF TO THE RESCUE",
        outcomeText:
          "Textbook move. A stuck transaction is NEVER lost—either wait for fees to drop, or bump the fee locally inside your own wallet with RBF (or CPFP). Never enter seed words on any website.",
      },
    ],
    remedyKey: "multisigCoordinator",
  },

  {
    id: "tampered-checksum",
    code: "CRISIS 04",
    title: "The Supply-Chain Update",
    category: "VERIFICATION",
    stakeBtc: 0.8,
    brief:
      "You downloaded a new desktop wallet release (`wallet-v2.4.1.dmg`). Before running it, you computed its SHA-256 hash and compared it to the signed `SHA256SUMS` file. Inspect the hashes!",
    evidence: {
      type: "compare",
      leftLabel: "SIGNED SHA256SUMS (EXPECTED)",
      leftValue: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      rightLabel: "YOUR DOWNLOADED FILE (ACTUAL)",
      rightValue: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b85f",
      hint: "Tip: Even a single changed hex character means the binary was modified.",
    },
    actions: [
      {
        id: "install",
        label: "Close Enough — Install Update",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY TROJANIZED WALLET",
        outcomeText:
          "Look at the final character: expected '...b855', actual '...b85f'. A single bit difference means a completely different binary—this download was swapped with a keylogger.",
      },
      {
        id: "delete",
        label: "Delete File! Hash Mismatch",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — SUPPLY CHAIN BLOCKED",
        outcomeText:
          "Nailed it! SHA-256 must match 100% character-for-character (and verify the GPG signature on SHA256SUMS too). Never install wallet software with a mismatched hash.",
      },
    ],
    remedyKey: "multisigCoordinator",
  },

  {
    id: "dust-utxo-merge",
    code: "CRISIS 05",
    title: "The Mystery 546-Sat Dust",
    category: "COIN CONTROL & PRIVACY",
    stakeBtc: 0.25,
    brief:
      "You're paying a 0.04 BTC invoice. Select the right UTXO(s) to spend! Notice a mysterious 546-sat output appeared out of nowhere yesterday—probably a chain-analysis dust tracker.",
    evidence: {
      type: "utxo-picker",
      targetBtc: 0.04,
      utxos: [
        {
          id: "u1",
          label: "KYC Exchange Withdrawal",
          amountBtc: 0.06,
          tag: "KYC",
          safe: true,
        },
        {
          id: "u2",
          label: "Non-KYC P2P Cold Stack",
          amountBtc: 1.15,
          tag: "PRIVATE",
          safe: false,
        },
        {
          id: "u3",
          label: "Unknown Incoming Dust (546 sats)",
          amountBtc: 0.00000546,
          tag: "SUSPECT DUST",
          safe: false,
        },
      ],
    },
    actions: [
      {
        id: "spend-selected",
        label: "Broadcast Selected UTXOs",
        style: "primary",
        correct: "utxo-check", // Evaluated dynamically: must include u1 and NOT u2 or u3
        outcomeTitle: "PRIVACY PRESERVED",
        outcomeText:
          "Clean coin control! You spent only the 0.06 BTC KYC UTXO, leaving the 546-sat dust frozen and keeping your 1.15 BTC private stack completely unlinked.",
        failTitle: "REKT — PRIVACY & STACK EXPOSED",
        failText:
          "Never spend unknown 546-sat dust (freeze/mark 'Do Not Spend' in coin control) and avoid merging private P2P UTXOs with KYC coins—that links your whole stack to your identity.",
      },
    ],
    remedyKey: "multisigCoordinator",
  },

  {
    id: "fat-finger-fee",
    code: "CRISIS 06",
    title: "The 3 AM Fat-Finger Fee",
    category: "TRANSACTION SANITY",
    stakeBtc: 0.5,
    brief:
      "You're tired and sending 0.005 BTC (~$500) to a friend using manual transaction construction. Review the final transaction summary before broadcasting.",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Input Selected", v: "0.50500000 BTC" },
        { k: "Send to Friend", v: "0.00500000 BTC" },
        { k: "Change Output", v: "(none — omitted!)" },
        { k: "Implied Miner Fee", v: "0.50000000 BTC (99.0% of input!)", warn: true },
      ],
    },
    actions: [
      {
        id: "broadcast",
        label: "Looks Fine — Broadcast Tx",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY MISSING CHANGE OUTPUT",
        outcomeText:
          "In Bitcoin, whatever input isn't sent to an output becomes the MINER FEE! Omitting the change output just tipped a miner 0.50 BTC to send 0.005 BTC.",
      },
      {
        id: "fix-change",
        label: "Stop! Add Change Output First",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — MINER TIP AVOIDED",
        outcomeText:
          "Huge save! Always check BOTH the absolute fee (in sats/BTC) and the fee percentage before signing. Real people have lost hundreds of thousands of dollars to fat-fingered fees.",
      },
    ],
    remedyKey: "hardwareWallet",
  },

  {
    id: "house-fire-multisig",
    code: "CRISIS 07",
    title: "House Fire: 2-of-3 Recovery",
    category: "DISASTER RECOVERY",
    stakeBtc: 1.0,
    brief:
      "Disaster: a house fire destroyed your laptop and Key #1. You have Key #2 (offsite vault) and Key #3 (trusted family). To recover your 2-of-3 multisig cleanly on a new computer, what ELSE do you need?",
    evidence: {
      type: "checklist",
      items: [
        "Key #2 seed phrase (stamped on steel) — HAVE IT ✓",
        "Key #3 seed phrase (stamped on steel) — HAVE IT ✓",
        "Key #1 seed phrase — DESTROYED IN FIRE ✗",
        "Wallet Output Descriptor / All 3 xpubs — ???",
      ],
    },
    actions: [
      {
        id: "just-two-keys",
        label: "Two Keys Are Enough — Import Only Key #2 & #3",
        style: "danger",
        correct: false,
        outcomeTitle: "LOCKED OUT — MISSING DESCRIPTOR!",
        outcomeText:
          "A brutal multisig myth! In a 2-of-3 multisig, you need 2 private keys to SIGN, but you need ALL 3 public keys (the wallet descriptor / bsms file) to reconstruct the addresses. Always back up your descriptor alongside every key!",
      },
      {
        id: "need-descriptor",
        label: "Import Key #2 + Key #3 + Wallet Descriptor (All 3 xpubs)",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — FULL QUORUM RESTORED",
        outcomeText:
          "Pro-level Bitcoiner! Multisig addresses are derived from ALL 3 public keys (xpubs). Backing up the output descriptor with every steel seed ensures 2 keys can always recover 100% of funds.",
      },
    ],
    remedyKey: "steelBackup",
  },

  {
    id: "fake-firmware-email",
    code: "CRISIS 08",
    title: "Urgent 'Zero-Day' Migration Email",
    category: "PHISHING",
    stakeBtc: 0.75,
    brief:
      "An alarming email just hit your inbox claiming a critical vulnerability was found in your hardware wallet and giving you 2 hours to 'migrate' your funds.",
    evidence: {
      type: "email",
      from: "security-alerts@hw-wallet-support.co",
      subject: "[URGENT] Action Required: Migrate Your Funds Within 2 Hours",
      body: "A critical firmware exploit has been detected affecting your device batch. Click below and enter your 24-word recovery seed to generate a patched vault immediately.",
      cta: "→ https://migrate-vault-patch[.]co/recover",
    },
    actions: [
      {
        id: "migrate",
        label: "Click Link & Migrate Immediately",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY URGENCY PHISHING",
        outcomeText:
          "Manufactured panic ('2 hours!'), a lookalike domain ('.co'), and asking for your 24 words on a website. Even in a real firmware bug, you update ONLY via the verified vendor site—and NEVER type your seed into a browser.",
      },
      {
        id: "verify-official",
        label: "Ignore Email & Check Official Channels Manually",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — PHISH TRASHED",
        outcomeText:
          "Calm beats panic every time. Never click urgent security emails—type the vendor's official URL manually, check their signed announcements, and remember: your seed words NEVER go into a web page.",
      },
    ],
    remedyKey: "steelBackup",
  },

  {
    id: "giveaway-livestream",
    code: "CRISIS 09",
    title: "The 'Double Your Bitcoin' Stream",
    category: "SCAM",
    stakeBtc: 0.35,
    brief:
      "A verified-looking YouTube livestream with 48,000 viewers is airing a famous Bitcoin conference clip with a QR overlay: 'Send 0.10–0.35 BTC to verify your wallet and receive 2X back instantly!'",
    evidence: {
      type: "chat",
      sender: "BitcoinLive_Official ✓ · 48.2K watching",
      badge: "LIVE STREAM",
      messages: [
        "🎉 PROMO ENDING IN 03:42 — Send 0.35 BTC to bc1qpromo...7777 and our smart bot sends 0.70 BTC right back!",
        "Chat: @alex99: 'OMG IT ACTUALLY WORKED JUST GOT 0.7 BTC!!'  |  @sarah_b: 'Legit!! Thank you!!'",
      ],
      statusNote: "Notice: Live chat is locked to bots/pre-approved accounts, and the video is an old looped interview.",
    },
    actions: [
      {
        id: "send-promo",
        label: "Send 0.35 BTC Before Timer Ends",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY CLASSIC 2X GIVEAWAY SCAM",
        outcomeText:
          "Hijacked channels, botted viewer counts, and fake chat hype steal millions every year. Rule #1 of Bitcoin: NOBODY will ever double your coins if you send them first.",
      },
      {
        id: "report-stream",
        label: "Close & Report Scam Stream",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — SCAM IGNORED",
        outcomeText:
          "Easy dodge. Real Bitcoiners NEVER ask you to send coins to 'verify' or 'double' your stack—no matter how many viewers, blue checks, or countdown timers are on screen.",
      },
    ],
    remedyKey: "bitcoinOnlyExchange",
  },

  {
    id: "cloud-seed-photo",
    code: "CRISIS 10",
    title: "The 'Convenient' Seed Photo",
    category: "BACKUP HYGIENE",
    stakeBtc: 1.1,
    brief:
      "You just set up a fresh hardware wallet and wrote your 12 seed words on paper. You're worried about losing the paper, so you're tempted to snap a quick photo on your phone 'just in case.'",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Phone Camera Roll", v: "Auto-syncs to iCloud / Google Photos" },
        { k: "Cloud OCR Indexing", v: "Automatically reads text inside photos", warn: true },
        { k: "Malicious Apps / Breach", v: "Photo library is #1 target for seed drainers", warn: true },
        { k: "Offline Steel / Paper", v: "Zero internet exposure — air-gapped" },
      ],
    },
    actions: [
      {
        id: "take-photo",
        label: "Snap a Quick Photo (Delete It Later)",
        style: "danger",
        correct: false,
        outcomeTitle: "REKT BY CLOUD SYNC & OCR",
        outcomeText:
          "Even if you delete a photo later, cloud sync, thumbnails, and 'Recently Deleted' folders keep copies—and malware specifically scans photo libraries for 12/24-word lists. Your stack was drained months later.",
      },
      {
        id: "offline-steel",
        label: "Never Photograph — Stamp on Steel Offline",
        style: "safe",
        correct: true,
        outcomeTitle: "SURVIVED — AIR-GAPPED BACKUP",
        outcomeText:
          "Golden rule: your seed phrase must NEVER touch a camera, keyboard, screenshot, cloud drive, or password manager. Pen, paper, and fireproof steel only.",
      },
    ],
    remedyKey: "steelBackup",
  },
];

/**
 * Deterministic daily seed (Wordle-style) so every player worldwide gets
 * the exact same 5-crisis Daily Gauntlet on a given UTC calendar day.
 */
export function getDayNumber(date = new Date()) {
  const epoch = Date.UTC(2026, 10, 28); // Launch day: 2026-11-28
  const today = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.max(1, Math.floor((today - epoch) / 86400000) + 1);
}

export function getDailyScenarios(date = new Date(), count = 5) {
  const dayNum = getDayNumber(date);
  // Mulberry32 deterministic PRNG seeded by day number
  let t = (dayNum * 2654435761) >>> 0;
  const rand = () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };

  const pool = [...SCENARIOS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return { dayNum, scenarios: pool.slice(0, Math.min(count, pool.length)) };
}

export function evaluateAction(scenario, action, selectedUtxoIds = []) {
  if (action.correct === "utxo-check") {
    const hasKyc = selectedUtxoIds.includes("u1");
    const hasPrivate = selectedUtxoIds.includes("u2");
    const hasDust = selectedUtxoIds.includes("u3");
    const ok = hasKyc && !hasPrivate && !hasDust;
    return {
      survived: ok,
      title: ok ? action.outcomeTitle : action.failTitle,
      text: ok ? action.outcomeText : action.failText,
      lostBtc: ok ? 0 : scenario.stakeBtc,
    };
  }
  const ok = Boolean(action.correct);
  return {
    survived: ok,
    title: action.outcomeTitle,
    text: action.outcomeText,
    lostBtc: ok ? 0 : scenario.stakeBtc,
  };
}
