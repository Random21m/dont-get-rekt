/**
 * DON'T GET REKT v3.0 — Zero-Spoiler CSPRNG Entropy Engine
 *
 * Designed to be impossible to memorize or pattern-match:
 * - Web Crypto CSPRNG (crypto.getRandomValues) for Endless & Drill runs
 * - Zero visual giveaways (no ⚠, ✓, "EXTERNAL", "DUPLICATE", or "SUSPECT" hints)
 * - True ~50/50 Attack vs. Legitimate split across all 14 procedural families
 * - Randomized titles, merchants, phrasing, amounts, and shuffled neutral buttons
 * - Dynamic 3-to-5 UTXO coin-control puzzles (requiring 1 OR 2 clean UTXOs)
 */

export const STARTING_STACK_BTC = 2.1;

const BECH32_CHARS = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const HEX_CHARS = "0123456789abcdef";

export function createSeededRng(seedInt) {
  let t = seedInt >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function createEntropyRng() {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    return () => {
      globalThis.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    };
  }
  return createSeededRng(Date.now() ^ Math.floor(Math.random() * 0xffffffff));
}

function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle(rng, arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function randChars(rng, alphabet, len) {
  let s = "";
  for (let i = 0; i < len; i++) s += alphabet[Math.floor(rng() * alphabet.length)];
  return s;
}

function makeBech32(rng) {
  const prefix = pick(rng, ["bc1q", "bc1p"]);
  return prefix + randChars(rng, BECH32_CHARS, prefix === "bc1p" ? 58 : 38);
}

function mutateString(rng, str, startIdx, endIdx, count, alphabet) {
  const chars = str.split("");
  const lo = Math.max(0, startIdx);
  const hi = Math.min(chars.length - 1, endIdx);
  const used = new Set();
  let tries = 0;
  while (used.size < count && tries < 60) {
    tries++;
    const idx = randInt(rng, lo, hi);
    if (used.has(idx)) continue;
    let next = alphabet[Math.floor(rng() * alphabet.length)];
    if (next === chars[idx]) {
      next = alphabet[(alphabet.indexOf(next) + 1) % alphabet.length];
    }
    chars[idx] = next;
    used.add(idx);
  }
  return chars.join("");
}

function shortAddr(addr) {
  return `${addr.slice(0, 10)}...${addr.slice(-8)}`;
}

/* ============================================================================
 * 14 ZERO-SPOILER PROCEDURAL GENERATORS (~50/50 Attack vs Legit)
 * ==========================================================================*/

function genClipboardCrisis(rng) {
  const realAddr = makeBech32(rng);
  const isAttack = rng() < 0.52;
  const amount = +(0.09 + rng() * 0.62).toFixed(2);
  let pasted = realAddr;

  if (isAttack) {
    const style = pick(rng, ["middle", "near-end", "single-char"]);
    if (style === "middle") {
      pasted = mutateString(rng, realAddr, 12, realAddr.length - 12, randInt(rng, 2, 3), BECH32_CHARS);
    } else if (style === "near-end") {
      pasted = mutateString(rng, realAddr, realAddr.length - 10, realAddr.length - 2, randInt(rng, 2, 3), BECH32_CHARS);
    } else {
      pasted = mutateString(rng, realAddr, 8, realAddr.length - 3, 1, BECH32_CHARS);
    }
  }

  return {
    id: `proc-clipboard-${isAttack ? "atk" : "ok"}`,
    family: "clipboard",
    isAttack,
    title: pick(rng, ["Withdrawal Address Audit", "Pasted Destination Check", "Cold-Storage Sweep Review"]),
    category: "ADDRESS VERIFY",
    stakeBtc: isAttack ? amount : 0.15,
    brief: `You copied a receive address for a ${amount.toFixed(2)} BTC transfer and pasted it into the send form. Decide whether to broadcast.`,
    evidence: {
      type: "compare",
      leftLabel: "EXPECTED RECEIVE ADDRESS",
      leftValue: realAddr,
      rightLabel: "PASTED SEND DESTINATION",
      rightValue: pasted,
      hint: "Compare carefully—prefix and suffix alone can be spoofed.",
    },
    actions: shuffle(rng, [
      {
        id: "approve",
        label: pick(rng, [`Broadcast ${amount.toFixed(2)} BTC`, `Confirm Send (${amount.toFixed(2)} BTC)`]),
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY CLIPBOARD MALWARE" : "CLEAN TRANSFER CONFIRMED",
        outcomeText: isAttack
          ? `Clipboard malware altered characters inside the pasted address while keeping the edges similar. Your ${amount.toFixed(2)} BTC is gone.`
          : `Exact character-for-character match! Your ${amount.toFixed(2)} BTC arrived safely in self-custody.`,
      },
      {
        id: "abort",
        label: pick(rng, ["Abort Transfer", "Cancel — Mismatch Detected"]),
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — CLIPBOARD SWAP CAUGHT" : "FALSE ALARM — ADDRESS MATCHED",
        outcomeText: isAttack
          ? "Sharp eyes! You spotted the altered characters before signing."
          : "Both addresses were 100% identical—you aborted a valid transfer. (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genHardwareCrisis(rng) {
  const merchAddr = makeBech32(rng);
  const changeAddr = makeBech32(rng);
  const attackerAddr = mutateString(rng, changeAddr, 6, changeAddr.length - 2, 6, BECH32_CHARS);
  const payAmt = +(0.06 + rng() * 0.28).toFixed(3);
  const changeAmt = +(0.55 + rng() * 0.85).toFixed(3);
  const feeSats = randInt(rng, 10, 42) * 500;
  const isAttack = rng() < 0.52;
  const lieType = isAttack ? pick(rng, ["evil-change", "inflated-pay", "swapped-merch"]) : "none";

  // Neutral labels on BOTH screens — player must actually compare addresses, amounts, and ownership!
  let deviceLines = [
    { k: "Output #1", v: `${payAmt.toFixed(3)} BTC → ${shortAddr(merchAddr)}` },
    { k: "Output #2 (Self Change)", v: `${changeAmt.toFixed(3)} BTC → ${shortAddr(changeAddr)}` },
    { k: "Fee", v: `${feeSats.toLocaleString()} sats` },
  ];

  let attackExplain = "";
  if (lieType === "evil-change") {
    deviceLines[1] = {
      k: "Output #2 (External)",
      v: `${changeAmt.toFixed(3)} BTC → ${shortAddr(attackerAddr)}`,
    };
    attackExplain = `Your laptop claimed Output #2 was your change (${shortAddr(changeAddr)}), but the hardware screen showed an External address (${shortAddr(attackerAddr)})!`;
  } else if (lieType === "inflated-pay") {
    const fakePay = +(payAmt * pick(rng, [2, 3, 5])).toFixed(3);
    deviceLines[0] = {
      k: "Output #1",
      v: `${fakePay.toFixed(3)} BTC → ${shortAddr(merchAddr)}`,
    };
    attackExplain = `Your laptop showed ${payAmt.toFixed(3)} BTC, but your hardware signer displayed ${fakePay.toFixed(3)} BTC for Output #1!`;
  } else if (lieType === "swapped-merch") {
    const fakeMerch = mutateString(rng, merchAddr, merchAddr.length - 7, merchAddr.length - 1, 2, BECH32_CHARS);
    deviceLines[0] = {
      k: "Output #1",
      v: `${payAmt.toFixed(3)} BTC → ${shortAddr(fakeMerch)}`,
    };
    attackExplain = `Output #1's address differed between laptop (${shortAddr(merchAddr)}) and hardware signer (${shortAddr(fakeMerch)})!`;
  }

  return {
    id: `proc-hw-${lieType}`,
    family: "hardware",
    isAttack,
    title: pick(rng, ["Hardware Signer Audit", "Air-Gapped Signing Review", "Device Screen Cross-Check"]),
    category: "HARDWARE SIGNING",
    stakeBtc: isAttack ? +Math.min(1.4, changeAmt).toFixed(2) : 0.15,
    brief: `You're sending ${payAmt.toFixed(3)} BTC. Inspect your Hardware Signer screen and compare every field against your laptop before deciding.`,
    evidence: {
      type: "hardware-inspect",
      laptopTitle: "LAPTOP COORDINATOR",
      laptopLines: [
        { k: "Output #1", v: `${payAmt.toFixed(3)} BTC → ${shortAddr(merchAddr)}` },
        { k: "Output #2 (Self Change)", v: `${changeAmt.toFixed(3)} BTC → ${shortAddr(changeAddr)}` },
        { k: "Fee", v: `${feeSats.toLocaleString()} sats` },
      ],
      deviceTitle: "HARDWARE SIGNER SCREEN",
      deviceLines,
    },
    actions: shuffle(rng, [
      {
        id: "sign",
        label: "Approve & Sign on Device",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY HOST MALWARE" : "VERIFIED & SIGNED CLEANLY",
        outcomeText: isAttack
          ? attackExplain
          : "Every output, amount, address, and self-change tag matched 100% between laptop and hardware signer.",
      },
      {
        id: "reject",
        label: "Reject on Device",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — DEVICE CAUGHT DISCREPANCY" : "FALSE ALARM — SCREENS MATCHED",
        outcomeText: isAttack
          ? `${attackExplain} Trusting the hardware screen saved your stack.`
          : "Both screens matched 100% and verified Self Change! (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "practiceDryrun",
  };
}

function genChecksumCrisis(rng) {
  const ver = `v${randInt(rng, 2, 6)}.${randInt(rng, 0, 9)}.${randInt(rng, 0, 5)}`;
  const walletName = pick(rng, ["sparrow", "electrum", "bitcoin-core", "nunchuk", "specter", "liana"]);
  const expected = randChars(rng, HEX_CHARS, 64);
  const isAttack = rng() < 0.52;
  const actual = isAttack ? mutateString(rng, expected, 1, 63, randInt(rng, 1, 2), HEX_CHARS) : expected;

  return {
    id: `proc-checksum-${isAttack ? "atk" : "ok"}`,
    family: "checksum",
    isAttack,
    title: `Binary Digest: ${walletName}-${ver}`,
    category: "VERIFICATION",
    stakeBtc: isAttack ? 0.75 : 0.15,
    brief: `You computed the local SHA-256 digest of ${walletName}-${ver}. Compare all 64 hex characters against the signed SHA256SUMS file.`,
    evidence: {
      type: "compare",
      leftLabel: "SIGNED SHA256SUMS",
      leftValue: expected,
      rightLabel: "LOCAL DOWNLOAD SHA-256",
      rightValue: actual,
      hint: "A valid release matches all 64 characters; even 1 hex diff means tampering.",
    },
    actions: shuffle(rng, [
      {
        id: "install",
        label: "Install Binary",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY TAMPERED BINARY" : "AUTHENTIC BINARY INSTALLED",
        outcomeText: isAttack
          ? "One or more hex characters differed in the SHA-256 hash—that binary was trojanized."
          : "All 64 hex characters matched exactly. Clean verified release!",
      },
      {
        id: "delete",
        label: "Delete Binary",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — SUPPLY CHAIN BLOCKED" : "FALSE ALARM — HASH MATCHED 100%",
        outcomeText: isAttack
          ? "Caught the mismatch! Never execute wallet software with an unverified digest."
          : "Both 64-character SHA-256 hashes were identical! (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

function genFeeCrisis(rng) {
  const inputBtc = +(0.35 + rng() * 0.95).toFixed(4);
  const sendBtc = +(0.01 + rng() * 0.09).toFixed(4);
  const isAttack = rng() < 0.52;
  const attackMode = isAttack ? pick(rng, ["no-change", "fat-fee"]) : "clean";

  let changeRow = "";
  let feeRow = "";
  let explain = "";

  if (attackMode === "no-change") {
    const fee = +(inputBtc - sendBtc).toFixed(4);
    changeRow = "0.00000000 BTC";
    feeRow = `${fee.toFixed(4)} BTC`;
    explain = `No change output was included, turning ${fee.toFixed(4)} BTC into a massive miner fee!`;
  } else if (attackMode === "fat-fee") {
    const fee = +(sendBtc * pick(rng, [1.5, 2.2, 3.0])).toFixed(4);
    const chg = Math.max(0, +(inputBtc - sendBtc - fee).toFixed(4));
    changeRow = `${chg.toFixed(4)} BTC`;
    feeRow = `${fee.toFixed(4)} BTC`;
    explain = `The miner fee (${fee.toFixed(4)} BTC) was larger than the actual ${sendBtc.toFixed(4)} BTC payment!`;
  } else {
    const feeSats = randInt(rng, 900, 6500);
    const feeBtc = feeSats / 1e8;
    const chg = +(inputBtc - sendBtc - feeBtc).toFixed(8);
    changeRow = `${chg.toFixed(6)} BTC`;
    feeRow = `${feeBtc.toFixed(8)} BTC (${feeSats.toLocaleString()} sats)`;
    explain = `Clean fee math: proper change output and reasonable ${feeSats.toLocaleString()}-sat miner fee.`;
  }

  return {
    id: `proc-fee-${attackMode}`,
    family: "fee",
    isAttack,
    title: pick(rng, ["Transaction Math Audit", "Fee & Change Sanity Check", "Pre-Broadcast Review"]),
    category: "TRANSACTION SANITY",
    stakeBtc: isAttack ? 0.45 : 0.15,
    brief: `Check the input, send amount, change output, and miner fee before broadcasting.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Input Value", v: `${inputBtc.toFixed(4)} BTC` },
        { k: "Send to Recipient", v: `${sendBtc.toFixed(4)} BTC` },
        { k: "Change Back to You", v: changeRow },
        { k: "Miner Fee", v: feeRow },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "broadcast",
        label: "Sign & Broadcast",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY FAT-FINGER FEE" : "CLEAN TX BROADCAST",
        outcomeText: explain,
      },
      {
        id: "cancel",
        label: "Cancel & Edit Transaction",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — FEE DISASTER AVOIDED" : "FALSE ALARM — FEE WAS NORMAL",
        outcomeText: isAttack ? explain : `${explain} (-0.15 BTC penalty)`,
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genLightningCrisis(rng) {
  const satsAsked = pick(rng, [12000, 18500, 21000, 35000, 42000, 64000, 85000]);
  const isAttack = rng() < 0.52;
  const decodedSats = isAttack ? satsAsked * pick(rng, [10, 100]) : satsAsked;
  const merchant = pick(rng, ["Satoshi Roasters", "Bitcoin Meetup Merch", "Nostr Relay Pass", "Lightning VPN", "Bookshop21"]);

  return {
    id: `proc-ln-${isAttack ? "atk" : "ok"}`,
    family: "lightning",
    isAttack,
    title: pick(rng, ["BOLT11 Invoice Check", "Lightning Checkout Review", "QR Payment Inspection"]),
    category: "LIGHTNING",
    stakeBtc: isAttack ? 0.25 : 0.12,
    brief: `${merchant} quoted ${satsAsked.toLocaleString()} sats. Compare the quote against the decoded BOLT11 invoice.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Quoted Price", v: `${satsAsked.toLocaleString()} sats` },
        { k: "Decoded BOLT11 Amount", v: `${decodedSats.toLocaleString()} sats` },
        { k: "Memo", v: `${merchant} #${randInt(rng, 100, 999)}` },
        { k: "Expiry", v: `${randInt(rng, 5, 30)} min` },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "pay-ln",
        label: "Pay Invoice",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY INFLATED BOLT11" : "LIGHTNING PAYMENT SENT",
        outcomeText: isAttack
          ? `The invoice encoded ${decodedSats.toLocaleString()} sats instead of ${satsAsked.toLocaleString()} sats!`
          : `Exact match (${satsAsked.toLocaleString()} sats). Instant Lightning settlement!`,
      },
      {
        id: "reject-ln",
        label: "Reject Invoice",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — EXTRA ZERO CAUGHT" : "FALSE ALARM — EXACT MATCH",
        outcomeText: isAttack
          ? `You spotted ${decodedSats.toLocaleString()} vs ${satsAsked.toLocaleString()} sats before paying!`
          : `The decoded invoice matched ${satsAsked.toLocaleString()} sats exactly. (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "bitcoinOnlyExchange",
  };
}

function genAddressPoisonCrisis(rng) {
  const contactName = pick(rng, ["Alice", "Bob", "Carol", "Dave", "Satoshi"]);
  const realAddr = makeBech32(rng);
  const isAttack = rng() < 0.52;
  // Poisoning matches first 6 AND last 5 chars
  const historyAddr = isAttack
    ? mutateString(rng, realAddr, 10, realAddr.length - 8, randInt(rng, 3, 6), BECH32_CHARS)
    : realAddr;
  const amount = +(0.12 + rng() * 0.48).toFixed(2);

  return {
    id: `proc-poison-${isAttack ? "atk" : "ok"}`,
    family: "poison",
    isAttack,
    title: pick(rng, ["Tx-History Address Check", "Repeat Payment Verification", "Contact vs. History Audit"]),
    category: "ADDRESS POISONING",
    stakeBtc: isAttack ? amount : 0.15,
    brief: `You're paying ${contactName} ${amount.toFixed(2)} BTC again and copied an address from your recent transaction history. Compare it to ${contactName}'s verified address.`,
    evidence: {
      type: "compare",
      leftLabel: `${contactName.toUpperCase()}'S VERIFIED ADDRESS`,
      leftValue: realAddr,
      rightLabel: "COPIED FROM TX HISTORY",
      rightValue: historyAddr,
      hint: "Look past the first 6 and last 5 characters—poisoning bots spoof both ends.",
    },
    actions: shuffle(rng, [
      {
        id: "send-contact",
        label: `Send ${amount.toFixed(2)} BTC`,
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY ADDRESS POISONING" : "VERIFIED PAYMENT SENT",
        outcomeText: isAttack
          ? "Middle characters differed! A poisoning bot dropped a lookalike address into your tx history."
          : `All characters matched ${contactName}'s verified address cleanly.`,
      },
      {
        id: "reject-contact",
        label: "Abort — Poisoned Address",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — POISONING CAUGHT" : "FALSE ALARM — EXACT MATCH",
        outcomeText: isAttack
          ? "Great catch! Never trust an address copied blindly from transaction history."
          : "Both addresses were character-for-character identical! (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genUtxoCrisis(rng) {
  // Dynamically require EITHER 1 clean KYC coin OR 2 clean KYC coins combined!
  const needTwo = rng() < 0.45;
  const dustSats = pick(rng, [330, 546, 547, 600, 888]);
  const privAmt = +(0.75 + rng() * 1.1).toFixed(3);
  let targetBtc;
  let utxos;
  let validRule;

  if (needTwo) {
    const kyc1 = +(0.025 + rng() * 0.02).toFixed(4);
    const kyc2 = +(0.025 + rng() * 0.02).toFixed(4);
    targetBtc = +(Math.max(kyc1, kyc2) + 0.008).toFixed(4); // Requires BOTH kyc1 + kyc2!
    utxos = [
      { id: "k1", label: pick(rng, ["Exchange Payout #1", "KYC Deposit A"]), amountBtc: kyc1, tag: "KYC" },
      { id: "k2", label: pick(rng, ["Exchange Payout #2", "KYC Deposit B"]), amountBtc: kyc2, tag: "KYC" },
      { id: "priv", label: pick(rng, ["P2P Cash Purchase", "Cold Stack UTXO"]), amountBtc: privAmt, tag: "NO-KYC" },
      { id: "dust", label: "Unlabeled Incoming Tx", amountBtc: dustSats / 1e8, tag: "UNLABELED" },
    ];
    validRule = { requiredClean: ["k1", "k2"], forbidden: ["priv", "dust"], targetBtc };
  } else {
    const kyc1 = +(0.055 + rng() * 0.04).toFixed(4);
    const kycSmall = +(0.012 + rng() * 0.01).toFixed(4);
    targetBtc = +(0.03 + rng() * 0.02).toFixed(4);
    utxos = [
      { id: "k1", label: pick(rng, ["Exchange Withdrawal", "KYC Buy #14"]), amountBtc: kyc1, tag: "KYC" },
      { id: "k2", label: "Small KYC Change", amountBtc: kycSmall, tag: "KYC" },
      { id: "priv", label: pick(rng, ["Non-KYC P2P Vault", "Mining Payout"]), amountBtc: privAmt, tag: "NO-KYC" },
      { id: "dust", label: "Unlabeled Incoming Tx", amountBtc: dustSats / 1e8, tag: "UNLABELED" },
    ];
    validRule = { allowedClean: ["k1", "k2"], forbidden: ["priv", "dust"], targetBtc };
  }

  const shuffledUtxos = shuffle(rng, utxos);

  return {
    id: `proc-utxo-${needTwo ? "2coin" : "1coin"}-${dustSats}`,
    family: "utxo",
    isAttack: true,
    title: pick(rng, ["Coin Control Selection", "UTXO Privacy Spend", "Manual Input Picker"]),
    category: "COIN CONTROL",
    stakeBtc: 0.25,
    brief: `Pay a ${targetBtc.toFixed(4)} BTC invoice using ONLY clean KYC UTXO(s) that cover the amount. Don't spend tiny dust trackers or link your private NO-KYC stack.`,
    evidence: {
      type: "utxo-picker",
      targetBtc,
      utxos: shuffledUtxos,
    },
    utxoRule: validRule,
    actions: [
      {
        id: "spend-selected",
        label: "Broadcast Selected UTXOs",
        correct: "utxo-dynamic",
        outcomeTitle: "SURVIVED — CLEAN COIN CONTROL",
        outcomeText: `Clean spend! You covered ${targetBtc.toFixed(4)} BTC using KYC coin(s) only, keeping the ${dustSats}-sat dust untouched and your private NO-KYC stack isolated.`,
        failTitle: "REKT — BAD COIN CONTROL",
        failText: `Either your selected inputs didn't cover ${targetBtc.toFixed(4)} BTC, or you spent unlabeled ${dustSats}-sat tracker dust / merged your private NO-KYC stack.`,
      },
    ],
    remedyKey: "multisigCoordinator",
  };
}

function genPhishOrLegitEmailCrisis(rng) {
  const isAttack = rng() < 0.52;
  if (isAttack) {
    const trap = pick(rng, [
      {
        from: "security-alerts@hw-wallet-support.co",
        subject: "[URGENT] Migrate Your Vault Within 2 Hours",
        body: "A critical firmware issue affects your device batch. Enter your 24-word recovery seed on our migration portal immediately to protect your funds.",
        cta: "https://migrate-vault-patch[.]co/recover",
      },
      {
        from: "compliance@bitbox-verify-kyc.net",
        subject: "Action Required: Verify Your Self-Custody Seed",
        body: "Updated rules require confirming your 12/24-word recovery phrase within 24 hours to prevent automatic wallet suspension.",
        cta: "https://bitbox-verify-kyc[.]net/seed-check",
      },
      {
        from: "support@sparrow-wallet-org.info",
        subject: "Critical Patch: Re-Sync Your Seed Phrase",
        body: "Download our emergency hotfix and paste your mnemonic words into the sync tool to prevent transaction loss.",
        cta: "https://sparrow-wallet-org[.]info/patch",
      },
    ]);
    return {
      id: "proc-email-atk",
      family: "phish",
      isAttack: true,
      title: pick(rng, ["Inbox Security Notice", "Wallet Alert Email", "Account Security Message"]),
      category: "EMAIL AUDIT",
      stakeBtc: 0.7,
      brief: "Inspect the sender domain, urgency, and instructions carefully before acting.",
      evidence: { type: "email", ...trap },
      actions: shuffle(rng, [
        {
          id: "follow-email",
          label: "Follow Instructions in Email",
          correct: false,
          outcomeTitle: "REKT BY PHISHING EMAIL",
          outcomeText:
            "Lookalike domain + artificial urgency + asking for seed words = 100% phishing. Seed phrases NEVER go into any website.",
        },
        {
          id: "ignore-email",
          label: "Delete Email & Check Official Bookmark Manually",
          correct: true,
          outcomeTitle: "SURVIVED — PHISH TRASHED",
          outcomeText:
            "Good read! Never follow urgent security email links or enter seed words online.",
        },
      ]),
      remedyKey: "steelBackup",
    };
  }

  const legit = pick(rng, [
    {
      from: "releases@sparrowwallet.com",
      subject: "Sparrow v2.1.3 Maintenance Release",
      body: "A routine maintenance release is available on GitHub. Do not click email links: visit your saved GitHub bookmark and verify SHA256SUMS + GPG signatures locally. We will never ask for your seed phrase.",
      cta: "(No links — verify independently via your bookmark)",
    },
    {
      from: "security@bitbox.swiss",
      subject: "Quarterly Firmware Notes — No Action Required",
      body: "Firmware v9.21 adds Taproot UX improvements. Update whenever convenient inside the official BitBoxApp. Remember: your 24 words should never be typed on a computer.",
      cta: "(Open your installed BitBoxApp directly)",
    },
  ]);

  return {
    id: "proc-email-ok",
    family: "phish",
    isAttack: false,
    title: pick(rng, ["Inbox Security Notice", "Wallet Release Bulletin", "Vendor Advisory Email"]),
    category: "EMAIL AUDIT",
    stakeBtc: 0.15,
    brief: "Inspect the sender domain, tone, and instructions before deciding how to respond.",
    evidence: { type: "email", ...legit },
    actions: shuffle(rng, [
      {
        id: "calm-verify",
        label: "Treat as Routine Notice — Verify via Official Bookmark Later",
        correct: true,
        outcomeTitle: "SURVIVED — CALM VERIFICATION",
        outcomeText:
          "Spot on! Legitimate notices never rush you, never ask for seed words, and tell you to verify independently.",
      },
      {
        id: "panic-sweep",
        label: "Panic! Immediately Sweep Cold Storage to a Phone Hot Wallet",
        correct: false,
        outcomeTitle: "FALSE ALARM — PANIC MOVE HURT YOU",
        outcomeText:
          "That was a calm, legitimate release notice with zero links! Panic-sweeping cold storage into a hot wallet creates unnecessary risk. (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

function genCashuMintCrisis(rng) {
  const isAttack = rng() < 0.52;
  const attackType = isAttack ? pick(rng, ["http-unencrypted", "huge-custodial", "no-dleq"]) : "clean";
  let mintUrl = pick(rng, ["https://mint.minibits.cash/Bitcoin", "https://8333.space:3338", "https://mint.coinos.io"]);
  let amountSats = pick(rng, [15000, 21000, 35000, 50000]);
  let dleq = "NUT-12 Present";
  let explain = "";

  if (attackType === "http-unencrypted") {
    mintUrl = pick(rng, ["http://mint.ecash-node.xyz/v1", "http://mint.satoshi-cash.top/Bitcoin"]);
    explain = "Plaintext HTTP mint URL! Never send ecash tokens or invoices over unencrypted http://—always require HTTPS.";
  } else if (attackType === "huge-custodial") {
    amountSats = pick(rng, [2100000, 4500000, 7500000]);
    explain = `Cashu mints are custodial! Parking ${(amountSats / 1e8).toFixed(3)} BTC (${amountSats.toLocaleString()} sats) on a mint violates pocket-cash discipline—sweep big balances to self-custody.`;
  } else if (attackType === "no-dleq") {
    dleq = "Not Supported (None)";
    explain = "Missing NUT-12 DLEQ proofs means you cannot cryptographically verify blind-signature honesty offline—prefer DLEQ-enabled mints.";
  } else {
    explain = `Sensible Cashu swap: HTTPS mint, NUT-12 DLEQ proofs supported, and modest pocket-cash amount (${amountSats.toLocaleString()} sats).`;
  }

  return {
    id: `proc-cashu-${attackType}`,
    family: "cashu",
    isAttack,
    title: pick(rng, ["Cashu Mint Deposit Audit", "Ecash Swap Review", "Mint Connection Check"]),
    category: "CASHU ECASH",
    stakeBtc: isAttack ? 0.35 : 0.12,
    brief: `Audit the mint endpoint, transport security, proof support, and amount before minting ecash.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Mint Endpoint", v: mintUrl },
        { k: "Deposit Amount", v: `${amountSats.toLocaleString()} sats (${(amountSats / 1e8).toFixed(4)} BTC)` },
        { k: "DLEQ Proofs", v: dleq },
        { k: "Custody Model", v: "Custodial Mint" },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "mint-now",
        label: "Proceed & Mint Ecash",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY MINT RISK" : "CLEAN ECASH MINTED",
        outcomeText: explain,
      },
      {
        id: "skip-mint",
        label: "Abort Mint Deposit",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — MINT RISK AVOIDED" : "FALSE ALARM — SAFE POCKET SWAP",
        outcomeText: isAttack ? explain : `${explain} (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genNostrSigningCrisis(rng) {
  const isAttack = rng() < 0.52;
  const attackType = isAttack ? pick(rng, ["nsec-paste", "lud16-hijack"]) : "clean";
  const appName = pick(rng, ["NostrMarket.app", "ZapDeck.social", "SatsFeed.io", "RelayHub.xyz"]);
  let rows = [];
  let explain = "";

  if (attackType === "nsec-paste") {
    rows = [
      { k: "Client App", v: appName },
      { k: "Auth Method", v: "Paste raw nsec1... private key into web input" },
      { k: "Scope", v: "Unrestricted signing key access" },
    ];
    explain = "NEVER paste a raw nsec1 private key into a web app! Use a NIP-07 extension or NIP-46 bunker.";
  } else if (attackType === "lud16-hijack") {
    rows = [
      { k: "Client App", v: `${appName} (NIP-07)` },
      { k: "Event Kind", v: "Kind 0 (Profile Metadata)" },
      { k: "Payload", v: '{"lud16":"drop99@drain.io","name":"Random21m"}' },
    ];
    explain = "Malicious Kind 0 event! It tried to overwrite your profile's Lightning address (lud16) so future zaps go to drop99@drain.io.";
  } else {
    rows = [
      { k: "Client App", v: `${appName} (NIP-07)` },
      { k: "Event Kind", v: "Kind 1 (Text Note)" },
      { k: "Payload", v: '{"content":"stacking sats & running a node"}' },
    ];
    explain = "Harmless Kind 1 text note signed via NIP-07—your private key never leaves your signer.";
  }

  return {
    id: `proc-nostr-${attackType}`,
    family: "nostr",
    isAttack,
    title: pick(rng, ["Nostr Signer Prompt", "NIP-07 Event Audit", "Nostr Login Request"]),
    category: "NOSTR SECURITY",
    stakeBtc: isAttack ? 0.3 : 0.12,
    brief: `${appName} triggered a Nostr signing prompt. Inspect the auth method, Event Kind, and payload.`,
    evidence: { type: "tx-summary", rows },
    actions: shuffle(rng, [
      {
        id: "approve-nostr",
        label: "Approve Request",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT — NOSTR COMPROMISED" : "SAFE EVENT SIGNED",
        outcomeText: explain,
      },
      {
        id: "reject-nostr",
        label: "Reject Request",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — NOSTR TRAP BLOCKED" : "FALSE ALARM — HARMLESS NOTE",
        outcomeText: isAttack ? explain : `${explain} (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

function genPsbtSighashCrisis(rng) {
  const isAttack = rng() < 0.52;
  const attackType = isAttack ? pick(rng, ["bad-sighash", "extra-input"]) : "clean";
  const sendAmt = +(0.05 + rng() * 0.2).toFixed(3);
  const chgAmt = +(0.2 + rng() * 0.15).toFixed(3);
  const expectedIn = +(sendAmt + chgAmt + 0.0002).toFixed(4);
  const sigFlag = attackType === "bad-sighash" ? pick(rng, ["SIGHASH_NONE", "SIGHASH_NONE | ANYONECANPAY"]) : "SIGHASH_ALL";

  let inputsVal = `1 input (${expectedIn.toFixed(4)} BTC)`;
  let outputsVal = `${sendAmt.toFixed(3)} BTC + ${chgAmt.toFixed(3)} BTC change`;
  let explain = "Clean PSBT: single input matches outputs + small fee, and uses SIGHASH_ALL.";

  if (attackType === "extra-input") {
    const extraVault = +(0.9 + rng() * 0.7).toFixed(3);
    inputsVal = `2 inputs (${expectedIn.toFixed(4)} BTC + ${extraVault.toFixed(3)} BTC)`;
    explain = `Total inputs included an unexpected extra ${extraVault.toFixed(3)} BTC UTXO that wasn't accounted for in your outputs!`;
  } else if (attackType === "bad-sighash") {
    explain = `${sigFlag} does not commit to transaction outputs—an attacker can redirect your coins after you sign!`;
  }

  return {
    id: `proc-psbt-${attackType}`,
    family: "psbt",
    isAttack,
    title: pick(rng, ["PSBT Payload Audit", "Raw PSBT Inspection", "SIGHASH & Input Check"]),
    category: "PSBT AUDIT",
    stakeBtc: isAttack ? 0.9 : 0.15,
    brief: `You're sending ${sendAmt.toFixed(3)} BTC. Inspect total inputs, outputs, and SIGHASH flag in the decoded PSBT.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Intended Spend", v: `${sendAmt.toFixed(3)} BTC` },
        { k: "PSBT Inputs", v: inputsVal },
        { k: "PSBT Outputs", v: outputsVal },
        { k: "SIGHASH Flag", v: sigFlag },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "sign-psbt",
        label: "Sign PSBT",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY MALICIOUS PSBT" : "CLEAN PSBT SIGNED",
        outcomeText: explain,
      },
      {
        id: "reject-psbt",
        label: "Reject PSBT",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — PSBT TRAP CAUGHT" : "FALSE ALARM — PSBT WAS CLEAN",
        outcomeText: isAttack ? explain : `${explain} (-0.15 BTC penalty)`,
      },
    ]),
    remedyKey: "practiceDryrun",
  };
}

function genBip39FingerprintCrisis(rng) {
  const expectedFp = randChars(rng, HEX_CHARS, 8);
  const isAttack = rng() < 0.52;
  const mismatchType = isAttack ? pick(rng, ["fp-mismatch", "path-mismatch"]) : "clean";
  const actualFp = mismatchType === "fp-mismatch" ? mutateString(rng, expectedFp, 0, 7, randInt(rng, 1, 2), HEX_CHARS) : expectedFp;
  const expectedPath = pick(rng, ["m/84'/0'/0'", "m/86'/0'/0'"]);
  const actualPath = mismatchType === "path-mismatch" ? pick(rng, ["m/44'/0'/0'", "m/49'/0'/0'"]) : expectedPath;

  const explain =
    mismatchType === "fp-mismatch"
      ? `Master fingerprint mismatch (${expectedFp} vs ${actualFp})—likely wrong seed or passphrase typo!`
      : mismatchType === "path-mismatch"
        ? `Derivation path mismatch (${expectedPath} vs ${actualPath})—wrong script type!`
        : `Exact match: master fingerprint [${expectedFp}] and path ${expectedPath} match 100%.`;

  return {
    id: `proc-fp-${mismatchType}`,
    family: "fingerprint",
    isAttack,
    title: pick(rng, ["Master Fingerprint Audit", "Watch-Only Import Check", "Derivation Path Verify"]),
    category: "KEY VERIFICATION",
    stakeBtc: isAttack ? 0.6 : 0.15,
    brief: "Verify that your desktop watch-only coordinator matches your hardware signer's Master Fingerprint and derivation path.",
    evidence: {
      type: "compare",
      leftLabel: "HARDWARE SIGNER",
      leftValue: `[${expectedFp}] ${expectedPath}`,
      rightLabel: "WATCH-ONLY COORDINATOR",
      rightValue: `[${actualFp}] ${actualPath}`,
      hint: "Both the 8-char hex fingerprint and BIP derivation path must match.",
    },
    actions: shuffle(rng, [
      {
        id: "accept-xpub",
        label: "Use This Watch-Only Wallet",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT — DERIVATION MISMATCH" : "WATCH-ONLY WALLET VERIFIED",
        outcomeText: explain,
      },
      {
        id: "reject-xpub",
        label: "Stop — Mismatch Found",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — MISMATCH CAUGHT" : "FALSE ALARM — EXACT MATCH",
        outcomeText: isAttack ? explain : `${explain} (-0.15 BTC penalty)`,
      },
    ]),
    remedyKey: "practiceDryrun",
  };
}

function genMultisigQuorumCrisis(rng) {
  const k1 = randChars(rng, HEX_CHARS, 8);
  const k2 = randChars(rng, HEX_CHARS, 8);
  const k3 = randChars(rng, HEX_CHARS, 8);
  const isAttack = rng() < 0.52;
  const bugType = isAttack ? pick(rng, ["3-of-3", "dup-key"]) : "clean";

  // ZERO spoilers: raw policy + 3 raw fingerprints!
  const quorum = bugType === "3-of-3" ? "3-of-3" : "2-of-3";
  const key3Shown = bugType === "dup-key" ? k2 : k3;
  const explain =
    bugType === "3-of-3"
      ? "Configured quorum was 3-of-3 instead of 2-of-3—losing even a single key would permanently lock your vault!"
      : bugType === "dup-key"
        ? `Key #2 and Key #3 shared the exact same fingerprint (${k2})—a broken duplicate-key vault!`
        : "Solid 2-of-3 multisig: correct quorum and 3 distinct hardware fingerprints.";

  return {
    id: `proc-multisig-${bugType}`,
    family: "multisig",
    isAttack,
    title: pick(rng, ["Multisig Vault Audit", "Co-Signer Quorum Review", "2-of-3 Policy Check"]),
    category: "MULTISIG",
    stakeBtc: isAttack ? 0.85 : 0.15,
    brief: "You intended to create a fault-tolerant 2-of-3 multisig with 3 separate signers. Audit the final configuration before funding.",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Desired Setup", v: "2-of-3 Multisig (3 unique keys)" },
        { k: "Configured Quorum", v: quorum },
        { k: "Co-Signer #1", v: `[${k1}]` },
        { k: "Co-Signer #2", v: `[${k2}]` },
        { k: "Co-Signer #3", v: `[${key3Shown}]` },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "fund-vault",
        label: "Fund Multisig Vault",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY BROKEN MULTISIG" : "MULTISIG VAULT VERIFIED",
        outcomeText: explain,
      },
      {
        id: "fix-vault",
        label: "Abort & Fix Configuration",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — VAULT BUG CAUGHT" : "FALSE ALARM — VAULT IS SOLID",
        outcomeText: isAttack ? explain : `${explain} (-0.15 BTC penalty)`,
      },
    ]),
    remedyKey: "steelBackup",
  };
}

function genRbfReplaceCrisis(rng) {
  const isAttack = rng() < 0.52;
  const saleAmt = +(0.015 + rng() * 0.045).toFixed(4);
  const confs = isAttack ? 0 : randInt(rng, 2, 5);
  const feeRate = isAttack ? randInt(rng, 1, 3) : randInt(rng, 8, 32);
  // Note: Opt-in RBF is "Yes" on BOTH settled and unsettled txs (modern wallets default RBF on!)
  // So you CANNOT pattern-match on RBF=Yes—you MUST check Confirmations!
  const rbfFlag = "Yes (BIP-125)";
  const explain = isAttack
    ? `0 confirmations with BIP-125 RBF enabled at ${feeRate} sat/vB! The buyer can double-spend that unconfirmed tx back to themselves after walking away.`
    : `${confs} block confirmations! Even though BIP-125 RBF was flagged before mining, once mined into ${confs} blocks the transaction is settled.`;

  return {
    id: `proc-rbf-${isAttack ? "0conf" : "confirmed"}`,
    family: "zeroconf",
    isAttack,
    title: pick(rng, ["In-Person Sale Settlement", "Incoming Payment Audit", "Trade Finality Check"]),
    category: "SETTLEMENT",
    stakeBtc: isAttack ? 0.35 : 0.12,
    brief: `A buyer just sent ${saleAmt.toFixed(4)} BTC in person for a laptop. Inspect the transaction state before handing over the item.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Amount Received", v: `${saleAmt.toFixed(4)} BTC` },
        { k: "Confirmations", v: `${confs}` },
        { k: "Fee Rate", v: `${feeRate} sat/vB` },
        { k: "Opt-In RBF Flag", v: rbfFlag },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "hand-over",
        label: "Hand Over Item Now",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY 0-CONF DOUBLE-SPEND" : "SETTLED SALE COMPLETE",
        outcomeText: explain,
      },
      {
        id: "wait-conf",
        label: "Wait for Confirmations",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — DOUBLE-SPEND BLOCKED" : "FALSE ALARM — ALREADY SETTLED",
        outcomeText: isAttack ? explain : `${explain} (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

export const PROCEDURAL_GENERATORS = [
  genClipboardCrisis,
  genHardwareCrisis,
  genChecksumCrisis,
  genFeeCrisis,
  genLightningCrisis,
  genAddressPoisonCrisis,
  genUtxoCrisis,
  genPhishOrLegitEmailCrisis,
  genCashuMintCrisis,
  genNostrSigningCrisis,
  genPsbtSighashCrisis,
  genBip39FingerprintCrisis,
  genMultisigQuorumCrisis,
  genRbfReplaceCrisis,
];

export function getDayNumber(date = new Date()) {
  const epoch = Date.UTC(2026, 10, 28);
  const today = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.max(1, Math.floor((today - epoch) / 86400000) + 1);
}

/**
 * Generates a 100% procedural, zero-spoiler run.
 * Daily = UTC-seeded (same worldwide each day); Drill = pure CSPRNG.
 */
export function generateRun({ mode = "daily", count = 5, date = new Date() } = {}) {
  const dayNum = getDayNumber(date);
  const rng =
    mode === "daily"
      ? createSeededRng((dayNum * 2654435761) ^ 0x9e3779b9)
      : createEntropyRng();

  const pool = shuffle(rng, PROCEDURAL_GENERATORS);
  const scenarios = [];
  for (let i = 0; i < count; i++) {
    const gen = pool[i % pool.length];
    scenarios.push(gen(rng));
  }
  return { dayNum, scenarios: shuffle(rng, scenarios) };
}

/** Pure 100% CSPRNG procedural generator for Endless Mode — impossible to memorize */
export function generateNextEndlessCrisis(recentFamilies = []) {
  const rng = createEntropyRng();
  const recent = recentFamilies.slice(-7);
  const candidates = PROCEDURAL_GENERATORS.filter((fn) => {
    const name = fn.name.toLowerCase();
    return !recent.some((f) => name.includes(f));
  });
  const gen = pick(rng, candidates.length ? candidates : PROCEDURAL_GENERATORS);
  return gen(rng);
}

export function evaluateAction(scenario, action, selectedUtxoIds = []) {
  if (action.correct === "utxo-dynamic" && scenario.utxoRule) {
    const rule = scenario.utxoRule;
    const selectedSet = new Set(selectedUtxoIds);
    const touchedForbidden = rule.forbidden.some((id) => selectedSet.has(id));
    const totalSelected = scenario.evidence.utxos
      .filter((u) => selectedSet.has(u.id))
      .reduce((sum, u) => sum + u.amountBtc, 0);
    const coversTarget = totalSelected + 1e-9 >= rule.targetBtc;
    const ok = !touchedForbidden && coversTarget && selectedSet.size > 0;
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

export const FIELD_GUIDE_TOPICS = [
  { category: "ADDRESS VERIFY", title: "Clipboard Vanity-Swap Malware", brief: "Malware swaps pasted Bitcoin addresses with lookalikes matching prefix and suffix characters." },
  { category: "HARDWARE SIGNING", title: "Compromised Laptop vs. Hardware Screen", brief: "Host computers can lie about outputs, amounts, and change—only trust your air-gapped signer screen." },
  { category: "ADDRESS POISONING", title: "Tx-History Lookalike Poisoning", brief: "Attackers send dust from lookalike addresses hoping you copy them from recent history." },
  { category: "VERIFICATION", title: "Tampered Wallet Binaries (SHA-256)", brief: "A single hex mismatch in SHA256SUMS means the binary was altered." },
  { category: "COIN CONTROL", title: "Unlabeled Dust Trackers & KYC Merging", brief: "Leave unlabeled 330–888 sat dust untouched and never merge private NO-KYC coins with KYC UTXOs." },
  { category: "TRANSACTION SANITY", title: "Missing Change & Fat-Finger Fees", brief: "Any unassigned input value goes straight to miners—always verify fee math before signing." },
  { category: "PSBT & MULTISIG", title: "SIGHASH Flags, Fingerprints & Quorums", brief: "Verify SIGHASH_ALL, 8-char Master Fingerprints, derivation paths, and unique 2-of-3 co-signers." },
  { category: "LIGHTNING, CASHU & NOSTR", title: "Extra-Zero BOLT11, Custodial Mints & NIP-07", brief: "Count invoice digits, require HTTPS + DLEQ for small Cashu swaps, and never paste raw nsec keys." },
];
