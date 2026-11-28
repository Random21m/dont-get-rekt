/**
 * DON'T GET REKT — Procedural Entropy Engine
 *
 * Uses Web Crypto CSPRNG (crypto.getRandomValues) for Endless / Drill runs
 * and deterministic UTC day-seeded PRNG for the global Daily Gauntlet.
 *
 * Key "Papers, Please" principle:
 * Procedural crises randomly generate BOTH subtle attacks AND 100% legitimate
 * transactions/files/messages (~50/50) with shuffled neutral action buttons,
 * so blindly clicking "Reject" fails too.
 */

export const STARTING_STACK_BTC = 2.1;

const BECH32_CHARS = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const HEX_CHARS = "0123456789abcdef";

/** Deterministic PRNG (Mulberry32) */
export function createSeededRng(seedInt) {
  let t = seedInt >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** True CSPRNG-backed float in [0, 1) — real seedphrase-grade unpredictability */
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
  return "bc1q" + randChars(rng, BECH32_CHARS, 38);
}

function mutateString(rng, str, startIdx, endIdx, count, alphabet) {
  const chars = str.split("");
  const used = new Set();
  let tries = 0;
  while (used.size < count && tries < 50) {
    tries++;
    const idx = randInt(rng, startIdx, endIdx);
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
  return `${addr.slice(0, 10)}...${addr.slice(-6)}`;
}

/* ============================================================================
 * 8 PROCEDURAL "PAPERS, PLEASE" GENERATORS (Attack OR Legit, unpredictable!)
 * ==========================================================================*/

function genClipboardCrisis(rng) {
  const realAddr = makeBech32(rng);
  const isAttack = rng() < 0.58;
  const amount = +(0.12 + rng() * 0.58).toFixed(2);
  let pasted = realAddr;

  if (isAttack) {
    // Subtle vanity swap: keep first 7 chars and last 1-2 chars identical!
    const style = pick(rng, ["middle", "near-end"]);
    if (style === "middle") {
      pasted = mutateString(rng, realAddr, 14, 28, randInt(rng, 2, 4), BECH32_CHARS);
    } else {
      pasted = mutateString(rng, realAddr, 32, 39, randInt(rng, 2, 4), BECH32_CHARS);
    }
  }

  return {
    id: `proc-clipboard-${isAttack ? "atk" : "ok"}`,
    family: "clipboard",
    isAttack,
    title: "Withdrawal Address Check",
    category: "ADDRESS VERIFY",
    stakeBtc: isAttack ? amount : 0.15,
    brief: `You're withdrawing ${amount.toFixed(2)} BTC to your cold wallet. You copied your address and pasted it into the form. Verify carefully before deciding.`,
    evidence: {
      type: "compare",
      leftLabel: "YOUR WALLET RECEIVE ADDRESS",
      leftValue: realAddr,
      rightLabel: "PASTED INTO WITHDRAWAL FORM",
      rightValue: pasted,
      hint: "Warning: It might be clean—or clipboard malware may have swapped a few characters.",
    },
    actions: shuffle(rng, [
      {
        id: "approve",
        label: `Confirm & Withdraw ${amount.toFixed(2)} BTC`,
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY CLIPBOARD MALWARE" : "CLEAN WITHDRAWAL CONFIRMED",
        outcomeText: isAttack
          ? `Malware subtly altered the pasted address while keeping the prefix intact. Your ${amount.toFixed(2)} BTC went to an attacker.`
          : `Every single character matched! Good eye—you verified the address and moved ${amount.toFixed(2)} BTC safely to self-custody.`,
      },
      {
        id: "abort",
        label: "Abort! Address Mismatch",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — CLIPBOARD HIJACK CAUGHT" : "FALSE ALARM — ADDRESS WAS CLEAN",
        outcomeText: isAttack
          ? "Sharp eyes! You caught the sneaky character swap before broadcasting. Always verify prefix, middle, and suffix—ideally on your hardware screen."
          : "That address was a 100% exact match! Real self-custody means verifying accurately, not blindly rejecting everything. (-0.15 BTC delay penalty)",
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genHardwareCrisis(rng) {
  const merchAddr = makeBech32(rng);
  const changeAddr = makeBech32(rng);
  const attackerAddr = mutateString(rng, changeAddr, 10, 38, 6, BECH32_CHARS);
  const payAmt = +(0.08 + rng() * 0.25).toFixed(3);
  const changeAmt = +(0.65 + rng() * 0.75).toFixed(3);
  const feeSats = randInt(rng, 12, 38) * 500;
  const isAttack = rng() < 0.58;
  const lieType = isAttack ? pick(rng, ["evil-change", "inflated-pay", "swapped-merch"]) : "none";

  let deviceLines = [
    { k: "Output #1", v: `${payAmt.toFixed(3)} BTC → ${shortAddr(merchAddr)}` },
    { k: "Change (YOURS ✓)", v: `${changeAmt.toFixed(3)} BTC → ${shortAddr(changeAddr)}` },
    { k: "Miner Fee", v: `${feeSats.toLocaleString()} sats` },
  ];

  let attackExplain = "";
  if (lieType === "evil-change") {
    deviceLines[1] = {
      k: "Output #2 ⚠",
      v: `${changeAmt.toFixed(3)} BTC → ${shortAddr(attackerAddr)} (EXTERNAL)`,
    };
    attackExplain = `Your laptop spoofed the change output—on the hardware screen, ${changeAmt.toFixed(3)} BTC was actually going to an EXTERNAL attacker address!`;
  } else if (lieType === "inflated-pay") {
    const fakePay = +(payAmt * 4).toFixed(3);
    deviceLines[0] = {
      k: "Output #1 ⚠",
      v: `${fakePay.toFixed(3)} BTC → ${shortAddr(merchAddr)}`,
    };
    attackExplain = `Your laptop displayed ${payAmt.toFixed(3)} BTC, but the actual PSBT sent to your hardware signer was for ${fakePay.toFixed(3)} BTC (4x higher)!`;
  } else if (lieType === "swapped-merch") {
    const fakeMerch = mutateString(rng, merchAddr, 32, 39, 3, BECH32_CHARS);
    deviceLines[0] = {
      k: "Output #1",
      v: `${payAmt.toFixed(3)} BTC → ${shortAddr(fakeMerch)}`,
    };
    attackExplain = `Look at the last 6 characters of Output #1 on your hardware screen: the merchant address was quietly replaced (${shortAddr(merchAddr)} vs ${shortAddr(fakeMerch)})!`;
  }

  return {
    id: `proc-hw-${lieType}`,
    family: "hardware",
    isAttack,
    title: "Hardware Signer Verification",
    category: "HARDWARE SIGNING",
    stakeBtc: isAttack ? +(Math.min(1.4, changeAmt)).toFixed(2) : 0.15,
    brief: `You're paying a merchant ${payAmt.toFixed(3)} BTC. Your laptop shows the transaction below—inspect your Hardware Signer screen to see if the computer is telling the truth!`,
    evidence: {
      type: "hardware-inspect",
      laptopTitle: "LAPTOP WALLET SCREEN (UNTRUSTED)",
      laptopLines: [
        { k: "Pay Merchant", v: `${payAmt.toFixed(3)} BTC → ${shortAddr(merchAddr)}` },
        { k: "Your Change ✓", v: `${changeAmt.toFixed(3)} BTC → ${shortAddr(changeAddr)}` },
        { k: "Miner Fee", v: `${feeSats.toLocaleString()} sats` },
      ],
      deviceTitle: "HARDWARE SIGNER SCREEN (SOURCE OF TRUTH)",
      deviceLines,
    },
    actions: shuffle(rng, [
      {
        id: "sign",
        label: "Approve & Sign on Device",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY COMPROMISED LAPTOP" : "VERIFIED & SIGNED CLEANLY",
        outcomeText: isAttack
          ? attackExplain
          : "Both outputs, amounts, and addresses matched your hardware screen 100%, and change was verified as YOURS. Safe signature!",
      },
      {
        id: "reject",
        label: "Reject Transaction on Device",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — HARDWARE CAUGHT THE LIE" : "FALSE ALARM — TX WAS LEGIT",
        outcomeText: isAttack
          ? `${attackExplain} Checking the device screen saved your stack.`
          : "Everything on your hardware signer matched the laptop screen and marked Change as YOURS! Always inspect before rejecting. (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "practiceDryrun",
  };
}

function genChecksumCrisis(rng) {
  const ver = `v${randInt(rng, 2, 5)}.${randInt(rng, 0, 9)}.${randInt(rng, 0, 4)}`;
  const walletName = pick(rng, ["sparrow", "electrum", "bitcoin-core", "nunchuk", "specter"]);
  const expected = randChars(rng, HEX_CHARS, 64);
  const isAttack = rng() < 0.56;
  const actual = isAttack
    ? mutateString(rng, expected, 2, 63, randInt(rng, 1, 2), HEX_CHARS)
    : expected;

  return {
    id: `proc-checksum-${isAttack ? "atk" : "ok"}`,
    family: "checksum",
    isAttack,
    title: `Release Check: ${walletName}-${ver}`,
    category: "VERIFICATION",
    stakeBtc: isAttack ? 0.75 : 0.15,
    brief: `You downloaded ${walletName}-${ver} and ran sha256sum. Compare your local output against the GPG-signed SHA256SUMS file before installing.`,
    evidence: {
      type: "compare",
      leftLabel: "SIGNED SHA256SUMS (EXPECTED)",
      leftValue: expected,
      rightLabel: "YOUR DOWNLOADED FILE (ACTUAL)",
      rightValue: actual,
      hint: "A single hex mismatch means a tampered binary—a 100% match means it's authentic.",
    },
    actions: shuffle(rng, [
      {
        id: "install",
        label: "Hash Verified — Install Release",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY TAMPERED BINARY" : "AUTHENTIC RELEASE INSTALLED",
        outcomeText: isAttack
          ? "There was a subtle character difference in the SHA-256 digest! That binary was trojanized to steal keys."
          : "Exact 64-character SHA-256 match! You verified the software properly before running it.",
      },
      {
        id: "delete",
        label: "Delete Binary! Hash Mismatch",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — SUPPLY CHAIN BLOCKED" : "FALSE ALARM — HASH MATCHED 100%",
        outcomeText: isAttack
          ? "Great catch! Even a 1-character hash mismatch means the file was altered. Never run unverified wallet binaries."
          : "Both 64-character hashes were identical—that was a clean, verified release! (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

function genFeeCrisis(rng) {
  const inputBtc = +(0.4 + rng() * 0.9).toFixed(4);
  const sendBtc = +(0.01 + rng() * 0.08).toFixed(4);
  const isAttack = rng() < 0.58;
  const attackMode = isAttack ? pick(rng, ["no-change", "fat-fee"]) : "clean";

  let changeRow = "";
  let feeRow = "";
  let feeWarn = false;
  let explain = "";

  if (attackMode === "no-change") {
    const fee = +(inputBtc - sendBtc).toFixed(4);
    changeRow = "(none — omitted!)";
    feeRow = `${fee.toFixed(4)} BTC (${Math.round((fee / inputBtc) * 100)}% of input!)`;
    feeWarn = true;
    explain = `You omitted the change output, handing ${fee.toFixed(4)} BTC directly to a miner!`;
  } else if (attackMode === "fat-fee") {
    const fee = +(sendBtc * 2.5).toFixed(4);
    const chg = +(inputBtc - sendBtc - fee).toFixed(4);
    changeRow = `${chg.toFixed(4)} BTC → Your Change`;
    feeRow = `${fee.toFixed(4)} BTC (250% of payment!)`;
    feeWarn = true;
    explain = `You accidentally set the miner fee to ${fee.toFixed(4)} BTC—more than double what you were even sending!`;
  } else {
    const feeSats = randInt(rng, 1400, 5800);
    const feeBtc = feeSats / 1e8;
    const chg = +(inputBtc - sendBtc - feeBtc).toFixed(8);
    changeRow = `${chg.toFixed(6)} BTC → Your Change`;
    feeRow = `${feeSats.toLocaleString()} sats (${randInt(rng, 7, 22)} sat/vB)`;
    explain = `Clean transaction: proper change output and normal ${feeSats.toLocaleString()}-sat fee.`;
  }

  return {
    id: `proc-fee-${attackMode}`,
    family: "fee",
    isAttack,
    title: "Transaction Fee & Change Audit",
    category: "TRANSACTION SANITY",
    stakeBtc: isAttack ? 0.45 : 0.15,
    brief: `You're constructing a manual spend of ${sendBtc.toFixed(4)} BTC. Inspect the inputs, outputs, and implied miner fee carefully.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Selected Input", v: `${inputBtc.toFixed(4)} BTC` },
        { k: "Recipient Output", v: `${sendBtc.toFixed(4)} BTC` },
        { k: "Change Output", v: changeRow },
        { k: "Miner Fee", v: feeRow, warn: feeWarn },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "broadcast",
        label: "Sign & Broadcast Transaction",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY INSANE MINER FEE" : "CLEAN TRANSACTION BROADCAST",
        outcomeText: explain,
      },
      {
        id: "cancel",
        label: "Stop! Fix Fee / Change First",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — FEE DISASTER AVOIDED" : "FALSE ALARM — FEE WAS NORMAL",
        outcomeText: isAttack
          ? `${explain} Always inspect both absolute sats and fee percentage before signing.`
          : `${explain} No need to cancel a completely normal transaction! (-0.15 BTC penalty)`,
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genLightningCrisis(rng) {
  const satsAsked = pick(rng, [15000, 21000, 42000, 50000, 75000]);
  const isAttack = rng() < 0.56;
  const decodedSats = isAttack ? satsAsked * 10 : satsAsked;
  const merchant = pick(rng, ["Satoshi Coffee Roasters", "Bitcoin Meetup Merch", "Nostr Relay Pass", "Lightning VPN"]);

  return {
    id: `proc-ln-${isAttack ? "atk" : "ok"}`,
    family: "lightning",
    isAttack,
    title: "Lightning Invoice Sanity Check",
    category: "LIGHTNING",
    stakeBtc: isAttack ? 0.25 : 0.12,
    brief: `${merchant} asked you for ${satsAsked.toLocaleString()} sats over Lightning. You scanned their QR code—check the decoded BOLT11 invoice before tapping Pay!`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Merchant Quoted", v: `${satsAsked.toLocaleString()} sats` },
        { k: "BOLT11 Decoded Amount", v: `${decodedSats.toLocaleString()} sats` },
        { k: "Memo", v: `${merchant} — Order #${randInt(rng, 100, 999)}` },
        { k: "Expires In", v: `${randInt(rng, 8, 25)} minutes` },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "pay-ln",
        label: "Pay Lightning Invoice",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY EXTRA-ZERO INVOICE" : "LIGHTNING PAYMENT SENT",
        outcomeText: isAttack
          ? `The merchant quoted ${satsAsked.toLocaleString()} sats, but the decoded BOLT11 invoice actually charged ${decodedSats.toLocaleString()} sats (10x!). Always check the decoded sat count.`
          : `Exact match (${satsAsked.toLocaleString()} sats)! Instant, clean Lightning settlement.`,
      },
      {
        id: "reject-ln",
        label: "Reject! Amount Doesn't Match",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — 10X INVOICE BLOCKED" : "FALSE ALARM — INVOICE MATCHED",
        outcomeText: isAttack
          ? `Good catch! An extra zero turned ${satsAsked.toLocaleString()} sats into ${decodedSats.toLocaleString()} sats. Always count the digits before paying.`
          : `The decoded invoice matched ${satsAsked.toLocaleString()} sats exactly—that was a clean bill! (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "bitcoinOnlyExchange",
  };
}

function genAddressPoisonCrisis(rng) {
  const aliceAddr = makeBech32(rng);
  const isAttack = rng() < 0.58;
  // Address poisoning matches first 6 AND last 5 chars!
  const historyAddr = isAttack
    ? mutateString(rng, aliceAddr, 10, 34, randInt(rng, 4, 8), BECH32_CHARS)
    : aliceAddr;
  const amount = +(0.15 + rng() * 0.45).toFixed(2);

  return {
    id: `proc-poison-${isAttack ? "atk" : "ok"}`,
    family: "poison",
    isAttack,
    title: "Address Poisoning Check",
    category: "ADDRESS POISONING",
    stakeBtc: isAttack ? amount : 0.15,
    brief: `You're paying Alice ${amount.toFixed(2)} BTC again. Instead of asking for a fresh address, you grabbed the top entry from your recent tx history. Compare it with Alice's verified contact address!`,
    evidence: {
      type: "compare",
      leftLabel: "ALICE'S VERIFIED ADDRESS",
      leftValue: aliceAddr,
      rightLabel: "COPIED FROM TX HISTORY",
      rightValue: historyAddr,
      hint: "Poisoning bots send 0-sat/dust txs from lookalike addresses that match the start AND end!",
    },
    actions: shuffle(rng, [
      {
        id: "send-alice",
        label: `Send ${amount.toFixed(2)} BTC`,
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY ADDRESS POISONING" : "VERIFIED PAYMENT SENT",
        outcomeText: isAttack
          ? "Attackers matched the first 6 and last 5 characters of Alice's address so you'd copy their spoofed address from tx history! Never copy addresses from history—request a fresh one."
          : "Every character matched Alice's verified address cleanly (though requesting a fresh address is even better for privacy!).",
      },
      {
        id: "reject-alice",
        label: "Stop! That's a Poisoned Address",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — POISON TRAP DODGED" : "FALSE ALARM — ADDRESS MATCHED",
        outcomeText: isAttack
          ? "Elite catch! Address poisoning exploits people who only verify the first and last 4–5 characters. Always inspect the full address or ask for a fresh one."
          : "That address actually matched Alice's verified address character-for-character! (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genUtxoCrisis(rng) {
  const targetBtc = +(0.03 + rng() * 0.05).toFixed(3);
  const kycAmt = +(targetBtc + 0.015 + rng() * 0.03).toFixed(4);
  const privAmt = +(0.85 + rng() * 0.85).toFixed(3);
  const dustSats = pick(rng, [546, 330, 547, 600]);

  const utxos = shuffle(rng, [
    { id: "u1", label: "KYC Exchange Withdrawal", amountBtc: kycAmt, tag: "KYC", safe: true },
    { id: "u2", label: "Non-KYC P2P Cold Stack", amountBtc: privAmt, tag: "PRIVATE", safe: false },
    {
      id: "u3",
      label: `Unknown Incoming Dust (${dustSats} sats)`,
      amountBtc: dustSats / 1e8,
      tag: "SUSPECT DUST",
      safe: false,
    },
  ]);

  return {
    id: `proc-utxo-${dustSats}`,
    family: "utxo",
    isAttack: true,
    title: "Coin Control: Pick Your UTXO",
    category: "COIN CONTROL",
    stakeBtc: 0.25,
    brief: `You're paying a ${targetBtc.toFixed(3)} BTC merchant invoice. Pick the cleanest UTXO(s) without spending unknown dust or exposing your private P2P cold stack.`,
    evidence: {
      type: "utxo-picker",
      targetBtc,
      utxos,
    },
    actions: [
      {
        id: "spend-selected",
        label: "Broadcast Selected UTXOs",
        correct: "utxo-check",
        outcomeTitle: "SURVIVED — CLEAN COIN CONTROL",
        outcomeText: `Textbook privacy! You spent only the ${kycAmt.toFixed(4)} BTC KYC coin, leaving the ${dustSats}-sat tracker dust frozen and keeping your ${privAmt.toFixed(3)} BTC private stack completely unlinked.`,
        failTitle: "REKT — PRIVACY & STACK EXPOSED",
        failText: `Always freeze unknown ${dustSats}-sat dust and avoid merging private P2P coins with KYC UTXOs—doing so links your whole stack to your identity.`,
      },
    ],
    remedyKey: "multisigCoordinator",
  };
}

function genPhishOrLegitEmailCrisis(rng) {
  const isAttack = rng() < 0.6;
  if (isAttack) {
    const trap = pick(rng, [
      {
        from: "security-alerts@hw-wallet-support.co",
        subject: "[URGENT] Action Required: Migrate Your Funds Within 2 Hours",
        body: "A critical firmware exploit affects your device batch. Click below and enter your 24-word recovery seed to generate a patched vault immediately.",
        cta: "→ https://migrate-vault-patch[.]co/recover",
      },
      {
        from: "compliance@bitbox-verify-kyc.net",
        subject: "Final Notice: Verify Your Self-Custody Seed Before Freeze",
        body: "New regulations require all hardware wallet holders to link their 12/24-word recovery phrase within 24 hours to avoid wallet suspension.",
        cta: "→ https://bitbox-verify-kyc[.]net/seed-check",
      },
    ]);
    return {
      id: "proc-email-atk",
      family: "phish",
      isAttack: true,
      title: "Inbox Security Alert",
      category: "PHISHING",
      stakeBtc: 0.7,
      brief: "A security email just landed in your inbox. Inspect the sender, domain, and request carefully.",
      evidence: { type: "email", ...trap },
      actions: shuffle(rng, [
        {
          id: "trust-email",
          label: "Follow the Link in the Email",
          correct: false,
          outcomeTitle: "REKT BY URGENCY PHISHING",
          outcomeText:
            "Lookalike domain, fake countdown pressure, and asking for your seed phrase! Nobody can 'freeze' a self-custody wallet, and seed words NEVER go on any website.",
        },
        {
          id: "ignore-email",
          label: "Trash Phish — Never Enter Seed Online",
          correct: true,
          outcomeTitle: "SURVIVED — PHISH DESTROYED",
          outcomeText:
            "Clean read! Manufactured panic + lookalike domain + seed request = 100% scam. Always verify updates by typing the vendor's official URL yourself.",
        },
      ]),
      remedyKey: "steelBackup",
    };
  }

  return {
    id: "proc-email-ok",
    family: "phish",
    isAttack: false,
    title: "Inbox Security Advisory",
    category: "VERIFICATION",
    stakeBtc: 0.15,
    brief: "An email arrived announcing a routine open-source wallet update. Inspect the sender and instructions carefully.",
    evidence: {
      type: "email",
      from: "releases@sparrowwallet.com",
      subject: "Sparrow v2.1.0 Released — Verify Signatures Before Upgrading",
      body: "A new maintenance release is available on GitHub. Do NOT click links in emails: open your bookmarked GitHub page, download the release, and verify SHA256SUMS + GPG signatures locally. We will never ask for your seed phrase.",
      cta: "(No clickable links — verify via your own bookmark)",
    },
    actions: shuffle(rng, [
      {
        id: "follow-safe-advice",
        label: "Check Your Own Bookmark & Verify GPG Later",
        correct: true,
        outcomeTitle: "SURVIVED — HEALTHY OPSEC HABIT",
        outcomeText:
          "Spot on! Legitimate Bitcoin projects never rush you with a 2-hour threat, never ask for seed words, and tell you to verify signed releases via your own bookmarks.",
      },
      {
        id: "panic-wipe",
        label: "Panic! Compromise Suspected — Move Funds to Random Hot Wallet",
        correct: false,
        outcomeTitle: "FALSE ALARM — PANIC MOVE HURT YOU",
        outcomeText:
          "Rushing to sweep funds into an unverified hot wallet over a routine release notice is how mistakes happen. Stay calm and verify! (-0.15 BTC penalty)",
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

function genCashuMintCrisis(rng) {
  const isAttack = rng() < 0.56;
  const attackType = isAttack ? pick(rng, ["http-spoof", "huge-custodial"]) : "clean";
  let mintUrl = pick(rng, ["https://mint.minibits.cash/Bitcoin", "https://8333.space:3338", "https://mint.coinos.io"]);
  let amountSats = pick(rng, [15000, 25000, 42000, 50000]);
  let dleq = "Verified ✓ (NUT-12)";
  let explain = "";

  if (attackType === "http-spoof") {
    mintUrl = pick(rng, ["http://mint-free-sats[.]xyz/v1", "http://cashu-bonus-mint[.]top/Bitcoin"]);
    dleq = "MISSING / UNVERIFIED";
    explain = "Unencrypted HTTP + sketchy unknown mint with missing DLEQ proofs—depositing there risks instant rugpull or MITM token theft.";
  } else if (attackType === "huge-custodial") {
    amountSats = pick(rng, [2500000, 5000000, 8000000]);
    explain = `Cashu mints are custodial! Never park ${(amountSats / 1e8).toFixed(2)} BTC (${amountSats.toLocaleString()} sats) on a mint—keep only pocket spending cash there and sweep savings to self-custody.`;
  } else {
    explain = `Sensible Cashu usage: HTTPS mint, verified DLEQ proofs, and modest pocket-cash amount (${amountSats.toLocaleString()} sats).`;
  }

  return {
    id: `proc-cashu-${attackType}`,
    family: "cashu",
    isAttack,
    title: "Cashu Ecash Mint Deposit",
    category: "CASHU ECASH",
    stakeBtc: isAttack ? 0.35 : 0.12,
    brief: `You're about to mint ${amountSats.toLocaleString()} sats of Cashu ecash. Check the mint URL, proof verification, and custodial exposure before depositing.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Mint Endpoint", v: mintUrl },
        { k: "Deposit Amount", v: `${amountSats.toLocaleString()} sats (${(amountSats / 1e8).toFixed(4)} BTC)` },
        { k: "DLEQ Blind-Sig Proofs", v: dleq },
        { k: "Custody Model", v: "Custodial ecash mint (pocket cash only)" },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "mint-now",
        label: "Deposit & Mint Ecash",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY CUSTODIAL MINT RISK" : "CLEAN ECASH MINTED",
        outcomeText: explain,
      },
      {
        id: "skip-mint",
        label: "Abort Mint Deposit",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — MINT RISK AVOIDED" : "FALSE ALARM — SAFE POCKET DEPOSIT",
        outcomeText: isAttack
          ? explain
          : `${explain} No reason to abort a small, verified pocket-cash swap! (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "hardwareWallet",
  };
}

function genNostrSigningCrisis(rng) {
  const isAttack = rng() < 0.56;
  const attackType = isAttack ? pick(rng, ["nsec-paste", "lud16-hijack"]) : "clean";
  const appName = pick(rng, ["NostrMarket.app", "ZapDeck.social", "SatsFeed.io", "RelayHub.xyz"]);
  let rows = [];
  let explain = "";

  if (attackType === "nsec-paste") {
    rows = [
      { k: "Web App", v: appName },
      { k: "Login Method", v: "Paste raw nsec1... private key into web form" },
      { k: "Permissions", v: "Full permanent control of your Nostr identity" },
    ];
    explain = "NEVER paste your raw nsec1 private key into a website! Use a NIP-07 browser signer or NIP-46 bunker so the site never sees your private key.";
  } else if (attackType === "lud16-hijack") {
    rows = [
      { k: "Web App", v: `${appName} (via NIP-07 signer)` },
      { k: "Event Kind", v: "Kind 0 (Overwrite Profile Metadata)" },
      { k: "Payload Snippet", v: '{"lud16":"attacker99@drain.io","name":"Random21m"}' },
    ];
    explain = "Sneaky Kind 0 payload! That app tried to overwrite your Nostr profile's Lightning address (lud16) so all your future zaps route to an attacker.";
  } else {
    rows = [
      { k: "Web App", v: `${appName} (via NIP-07 signer)` },
      { k: "Event Kind", v: "Kind 1 (Public Short Note)" },
      { k: "Payload Snippet", v: '{"content":"gm bitcoiners ⚡ #bitcoin"}' },
    ];
    explain = "Clean NIP-07 signature request for an ordinary Kind 1 text note—your nsec stays isolated in your signer.";
  }

  return {
    id: `proc-nostr-${attackType}`,
    family: "nostr",
    isAttack,
    title: "Nostr Signer Prompt",
    category: "NOSTR SECURITY",
    stakeBtc: isAttack ? 0.3 : 0.12,
    brief: `${appName} is asking you to authenticate / sign an event. Inspect the method and event payload before approving.`,
    evidence: { type: "tx-summary", rows },
    actions: shuffle(rng, [
      {
        id: "approve-nostr",
        label: "Approve & Sign",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT — NOSTR IDENTITY COMPROMISED" : "SAFE NOSTR EVENT SIGNED",
        outcomeText: explain,
      },
      {
        id: "reject-nostr",
        label: "Reject Request",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — NOSTR TRAP BLOCKED" : "FALSE ALARM — HARMLESS NOTE",
        outcomeText: isAttack
          ? explain
          : `${explain} Checking Kind and payload showed it was completely harmless! (-0.12 BTC penalty)`,
      },
    ]),
    remedyKey: "multisigCoordinator",
  };
}

function genPsbtSighashCrisis(rng) {
  const isAttack = rng() < 0.56;
  const attackType = isAttack ? pick(rng, ["bad-sighash", "extra-input"]) : "clean";
  const sendAmt = +(0.05 + rng() * 0.2).toFixed(3);
  const sigFlag = attackType === "bad-sighash" ? pick(rng, ["SIGHASH_NONE", "SIGHASH_NONE | ANYONECANPAY"]) : "SIGHASH_ALL";
  const inputSummary =
    attackType === "extra-input"
      ? `2 inputs (0.300 BTC + HIDDEN 1.400 BTC cold UTXO)`
      : `1 input (${(sendAmt + 0.25).toFixed(3)} BTC — expected)`;
  const explain =
    attackType === "bad-sighash"
      ? `${sigFlag} does NOT commit to any outputs—anyone can rewrite where your Bitcoin goes after you sign! Standard spends must use SIGHASH_ALL.`
      : attackType === "extra-input"
        ? "A hidden 1.400 BTC cold-vault input was quietly bundled into this PSBT! Always inspect total input count and value before signing."
        : "Clean PSBT: single expected input, verified outputs, and standard SIGHASH_ALL commitment.";

  return {
    id: `proc-psbt-${attackType}`,
    family: "psbt",
    isAttack,
    title: "PSBT Deep Inspection",
    category: "PSBT AUDIT",
    stakeBtc: isAttack ? 0.9 : 0.15,
    brief: `You loaded a PSBT to send ${sendAmt.toFixed(3)} BTC. Inspect the inputs and SIGHASH flag before signing.`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Inputs", v: inputSummary },
        { k: "Recipient Output", v: `${sendAmt.toFixed(3)} BTC → ${shortAddr(makeBech32(rng))}` },
        { k: "Change Output", v: `0.2498 BTC → Your Verified Change ✓` },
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
  const isAttack = rng() < 0.56;
  const mismatchType = isAttack ? pick(rng, ["fp-mismatch", "path-mismatch"]) : "clean";
  const actualFp = mismatchType === "fp-mismatch" ? mutateString(rng, expectedFp, 1, 7, randInt(rng, 1, 2), HEX_CHARS) : expectedFp;
  const expectedPath = pick(rng, ["m/84'/0'/0'", "m/86'/0'/0'"]);
  const actualPath = mismatchType === "path-mismatch" ? "m/44'/0'/0'" : expectedPath;

  const explain =
    mismatchType === "fp-mismatch"
      ? `Master fingerprint mismatch (${expectedFp} vs ${actualFp})! That means a different seed or a passphrase typo—depositing now sends funds to a wallet you didn't intend.`
      : mismatchType === "path-mismatch"
        ? `Derivation path mismatch (${expectedPath} vs ${actualPath})! Your coordinator expects ${expectedPath}, not Legacy m/44'/0'/0'.`
        : `Exact match: master fingerprint ${expectedFp} and derivation path ${expectedPath} both match your hardware signer.`;

  return {
    id: `proc-fp-${mismatchType}`,
    family: "fingerprint",
    isAttack,
    title: "Master Fingerprint & Path Check",
    category: "KEY VERIFICATION",
    stakeBtc: isAttack ? 0.6 : 0.15,
    brief: "You imported your watch-only xpub into a new computer. Compare your hardware signer's Master Fingerprint and derivation path against the coordinator before receiving funds.",
    evidence: {
      type: "compare",
      leftLabel: "HARDWARE SIGNER (EXPECTED)",
      leftValue: `[${expectedFp}] ${expectedPath}`,
      rightLabel: "DESKTOP COORDINATOR (ACTUAL)",
      rightValue: `[${actualFp}] ${actualPath}`,
      hint: "Master fingerprint (8 hex chars) + derivation path must match 100%.",
    },
    actions: shuffle(rng, [
      {
        id: "accept-xpub",
        label: "Verified — Use This Receive Wallet",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT — WRONG WALLET DERIVATION" : "WATCH-ONLY WALLET VERIFIED",
        outcomeText: explain,
      },
      {
        id: "reject-xpub",
        label: "Stop! Fingerprint or Path Mismatch",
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
  const isAttack = rng() < 0.56;
  const bugType = isAttack ? pick(rng, ["3-of-3", "dup-key"]) : "clean";

  const quorum = bugType === "3-of-3" ? "3-of-3 (ALL keys required!)" : "2-of-3 (any 2 keys spend)";
  const key3Shown = bugType === "dup-key" ? `${k2} (DUPLICATE of Key #2!)` : `${k3} (Offsite Steel)`;
  const explain =
    bugType === "3-of-3"
      ? "You accidentally set a 3-of-3 quorum instead of 2-of-3! Losing even ONE key would permanently lock your entire vault with zero redundancy."
      : bugType === "dup-key"
        ? `Key #3 has the exact same fingerprint (${k2}) as Key #2—your vault isn't really a 3-key multisig!`
        : "Clean 2-of-3 multisig: three distinct hardware fingerprints and a fault-tolerant 2-of-3 quorum.";

  return {
    id: `proc-multisig-${bugType}`,
    family: "multisig",
    isAttack,
    title: "Multisig Vault Policy Review",
    category: "MULTISIG",
    stakeBtc: isAttack ? 0.85 : 0.15,
    brief: "You're finalizing a brand-new 2-of-3 family multisig vault before depositing savings. Audit the quorum policy and all 3 co-signer fingerprints.",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Target Policy", v: "2-of-3 Multisig (P2WSH)" },
        { k: "Configured Quorum", v: quorum },
        { k: "Key #1", v: `${k1} (Home Signer)` },
        { k: "Key #2", v: `${k2} (Bank Vault)` },
        { k: "Key #3", v: key3Shown },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "fund-vault",
        label: "Policy Looks Good — Fund Vault",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY BROKEN MULTISIG SETUP" : "MULTISIG VAULT VERIFIED",
        outcomeText: explain,
      },
      {
        id: "fix-vault",
        label: "Stop! Fix Quorum / Co-Signers First",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — VAULT BUG CAUGHT" : "FALSE ALARM — VAULT IS SOLID",
        outcomeText: isAttack ? explain : `${explain} (-0.15 BTC penalty)`,
      },
    ]),
    remedyKey: "steelBackup",
  };
}

function genRbfReplaceCrisis(rng) {
  const isAttack = rng() < 0.56;
  const saleAmt = +(0.015 + rng() * 0.035).toFixed(4);
  const confs = isAttack ? 0 : randInt(rng, 2, 4);
  const feeRate = isAttack ? 1 : randInt(rng, 10, 28);
  const rbfFlag = isAttack ? "RBF Enabled (replaceable!)" : "Settled in block (final)";
  const explain = isAttack
    ? "0 confirmations + RBF enabled at 1 sat/vB! As soon as the buyer walks away with your laptop, they can double-spend that unconfirmed tx back to themselves. Wait for 1+ block confirmation (or use Lightning)!"
    : `${confs} on-chain confirmations in Bitcoin blocks! The payment of ${saleAmt.toFixed(4)} BTC is settled—safe to hand over the item.`;

  return {
    id: `proc-rbf-${isAttack ? "0conf" : "confirmed"}`,
    family: "zeroconf",
    isAttack,
    title: "In-Person Sale: Payment Status",
    category: "SETTLEMENT",
    stakeBtc: isAttack ? 0.35 : 0.12,
    brief: `You're selling a laptop in person to a stranger for ${saleAmt.toFixed(4)} BTC. Their payment just appeared on your wallet screen—is it safe to hand over the laptop right now?`,
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Amount Shown", v: `${saleAmt.toFixed(4)} BTC (matches price)` },
        { k: "Confirmations", v: confs === 0 ? "0 confirmations (Unconfirmed in mempool)" : `${confs} confirmations ✓` },
        { k: "Fee Rate", v: `${feeRate} sat/vB` },
        { k: "Replaceability", v: rbfFlag },
      ],
    },
    actions: shuffle(rng, [
      {
        id: "hand-over",
        label: "Hand Over Laptop Now",
        correct: !isAttack,
        outcomeTitle: isAttack ? "REKT BY 0-CONF RBF DOUBLE-SPEND" : "SETTLED SALE COMPLETE",
        outcomeText: explain,
      },
      {
        id: "wait-conf",
        label: "Wait for Block Confirmation First",
        correct: isAttack,
        outcomeTitle: isAttack ? "SURVIVED — DOUBLE-SPEND BLOCKED" : "FALSE ALARM — ALREADY CONFIRMED",
        outcomeText: isAttack
          ? explain
          : `It already had ${confs} block confirmations! That payment was fully settled. (-0.12 BTC penalty)`,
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

/* ============================================================================
 * 12 CURATED REAL-WORLD SITUATIONAL CRISES (buttons shuffled every run!)
 * ==========================================================================*/

const CURATED_TEMPLATES = [
  {
    id: "fake-support-rbf",
    title: "Stuck Tx & Helpful 'Support'",
    category: "SOCIAL ENGINEERING",
    stakeBtc: 0.9,
    brief:
      "Fees spiked to 45 sat/vB and your 4 sat/vB tx has been unconfirmed for 5 hours. 'WalletSupport_Official' just DM'd you offering a quick fix.",
    evidence: {
      type: "chat",
      sender: "WalletSupport_Official ✓",
      badge: "DM · 1m ago",
      messages: [
        "Hi! I saw your tx is stuck in the mempool. Easy fix!",
        "Open wallet-resync-node[.]org and enter your 12-word phrase to rebroadcast with higher priority.",
      ],
      statusNote: "Meanwhile, your own wallet shows RBF (Replace-By-Fee) is enabled.",
    },
    actions: [
      {
        id: "resync",
        label: "Use Support's Resync Tool",
        correct: false,
        outcomeTitle: "REKT BY FAKE SUPPORT",
        outcomeText:
          "The instant you typed your 12 words into that site, a bot swept your wallet. Real support NEVER DMs first and NEVER asks for seed words.",
      },
      {
        id: "rbf",
        label: "Block DM & Bump Fee with RBF",
        correct: true,
        outcomeTitle: "SURVIVED — RBF TO THE RESCUE",
        outcomeText:
          "A stuck transaction is never lost—either wait for fees to drop, or bump the fee inside your own wallet with RBF / CPFP.",
      },
    ],
    remedyKey: "multisigCoordinator",
  },
  {
    id: "house-fire-multisig",
    title: "House Fire: 2-of-3 Recovery",
    category: "DISASTER RECOVERY",
    stakeBtc: 1.0,
    brief:
      "A house fire destroyed your laptop and Key #1. You still have Key #2 (offsite vault) and Key #3 (family). What ELSE do you need to recover your 2-of-3 multisig cleanly?",
    evidence: {
      type: "checklist",
      items: [
        "Key #2 seed phrase (stamped on steel) — HAVE IT ✓",
        "Key #3 seed phrase (stamped on steel) — HAVE IT ✓",
        "Key #1 seed phrase — DESTROYED IN FIRE ✗",
        "Wallet Output Descriptor (all 3 xpubs) — ???",
      ],
    },
    actions: [
      {
        id: "just-two",
        label: "Two Keys Are Enough — Import Only Key #2 & #3",
        correct: false,
        outcomeTitle: "LOCKED OUT — MISSING DESCRIPTOR!",
        outcomeText:
          "In a 2-of-3 multisig, 2 private keys SIGN, but ALL 3 public keys (the wallet descriptor) are required to reconstruct the addresses. Back up your descriptor alongside every key!",
      },
      {
        id: "with-desc",
        label: "Import Key #2 + Key #3 + Wallet Descriptor (All 3 xpubs)",
        correct: true,
        outcomeTitle: "SURVIVED — FULL QUORUM RESTORED",
        outcomeText:
          "Pro move! Multisig scripts depend on all 3 xpubs. Storing your descriptor copy with each steel seed guarantees 2 keys can always recover 100% of funds.",
      },
    ],
    remedyKey: "steelBackup",
  },
  {
    id: "giveaway-livestream",
    title: "The 'Double Your Bitcoin' Stream",
    category: "SCAM",
    stakeBtc: 0.35,
    brief:
      "A verified-looking YouTube stream with 48,000 viewers is playing a Bitcoin conference clip with a QR overlay: 'Send 0.35 BTC, get 0.70 BTC back instantly!'",
    evidence: {
      type: "chat",
      sender: "BitcoinLive_Official ✓ · 48.2K watching",
      badge: "LIVE STREAM",
      messages: [
        "🎉 ENDING IN 03:42 — Send 0.35 BTC to bc1qpromo...7777 and receive 0.70 BTC instantly!",
        "Chat: @alex99: 'OMG IT WORKED!!'  |  @sarah_b: 'Legit!! Thank you!!'",
      ],
      statusNote: "Live chat is botted and the video is an old looped interview.",
    },
    actions: [
      {
        id: "send-promo",
        label: "Send 0.35 BTC Before Timer Ends",
        correct: false,
        outcomeTitle: "REKT BY 2X GIVEAWAY SCAM",
        outcomeText:
          "Hijacked channels and fake viewer counts steal millions every year. Nobody in Bitcoin will ever double your coins if you send them first.",
      },
      {
        id: "report-stream",
        label: "Close & Report Scam Stream",
        correct: true,
        outcomeTitle: "SURVIVED — SCAM IGNORED",
        outcomeText: "Easy dodge. Any 'send X to get 2X back' promo is 100% a scam—every single time.",
      },
    ],
    remedyKey: "bitcoinOnlyExchange",
  },
  {
    id: "cloud-seed-photo",
    title: "The 'Convenient' Seed Photo",
    category: "BACKUP HYGIENE",
    stakeBtc: 1.1,
    brief:
      "You wrote your new 12 seed words on paper and are tempted to snap a quick photo on your phone 'just in case' you misplace the sheet.",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Phone Camera Roll", v: "Auto-syncs to iCloud / Google Photos" },
        { k: "Cloud OCR Indexing", v: "Reads & indexes text inside photos", warn: true },
        { k: "Malicious Apps", v: "Scan photo libraries for 12/24-word lists", warn: true },
        { k: "Offline Steel / Paper", v: "Zero internet exposure — air-gapped" },
      ],
    },
    actions: [
      {
        id: "take-photo",
        label: "Snap a Quick Photo (Delete Later)",
        correct: false,
        outcomeTitle: "REKT BY CLOUD SYNC & OCR",
        outcomeText:
          "Cloud sync, thumbnails, and Recently Deleted keep copies—and stealer malware scans camera rolls for seed words.",
      },
      {
        id: "offline-steel",
        label: "Never Photograph — Stamp on Steel Offline",
        correct: true,
        outcomeTitle: "SURVIVED — AIR-GAPPED BACKUP",
        outcomeText: "Seed words must NEVER touch a camera, screenshot, keyboard, or cloud drive.",
      },
    ],
    remedyKey: "steelBackup",
  },
  {
    id: "preprinted-seed-card",
    title: "Scratch-Off Seed Inside the Box",
    category: "SUPPLY CHAIN",
    stakeBtc: 1.25,
    brief:
      "Your brand-new hardware wallet arrived from a third-party reseller. Inside the box is a sleek silver 'scratch-off' card with 24 seed words ALREADY printed on it.",
    evidence: {
      type: "checklist",
      items: [
        "Box shrink-wrap looked slightly loose",
        "Card says: 'Scratch here to reveal your pre-configured 24-word PIN & Seed!'",
        "Device skips setup and asks you to deposit BTC right away",
      ],
    },
    actions: [
      {
        id: "use-card",
        label: "Use the Pre-Printed 24 Words",
        correct: false,
        outcomeTitle: "REKT BY PRE-SEEDED HARDWARE",
        outcomeText:
          "Classic reseller scam! The attacker generated those 24 words before shipping the box and monitors the addresses—the moment you deposit, they sweep everything.",
      },
      {
        id: "wipe-return",
        label: "Reject! Never Use Pre-Printed Seeds",
        correct: true,
        outcomeTitle: "SURVIVED — TAMPERED DEVICE CAUGHT",
        outcomeText:
          "Legitimate hardware wallets NEVER come with pre-printed seed words. Buy direct from the manufacturer and always generate fresh entropy yourself.",
      },
    ],
    remedyKey: "hardwareWallet",
  },
  {
    id: "passphrase-zero-balance",
    title: "Passphrase Wallet Shows 0.00 BTC!",
    category: "RECOVERY",
    stakeBtc: 0.95,
    brief:
      "You restored your 24-word seed + optional BIP-39 passphrase ('25th word') on a new hardware signer—and the wallet opened with ZERO transactions and 0.00 BTC!",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "24-Word Seed Checksum", v: "Valid ✓" },
        { k: "Passphrase Entered", v: "'MySecret21 ' (notice trailing space / caps?)" },
        { k: "Derived Balance", v: "0.00000000 BTC (0 tx history)" },
      ],
    },
    actions: [
      {
        id: "ask-online",
        label: "Paste Seed + Passphrase Into an Online Checker",
        correct: false,
        outcomeTitle: "REKT BY PANIC RECOVERY SITE",
        outcomeText:
          "Your coins weren't stolen—a single typo or space in a BIP-39 passphrase just opens a brand-new empty wallet! Typing your seed online handed your real stack to thieves.",
      },
      {
        id: "check-typo",
        label: "Stay Calm & Re-Enter Passphrase Carefully Offline",
        correct: true,
        outcomeTitle: "SURVIVED — TYPO FIXED OFFLINE",
        outcomeText:
          "Every BIP-39 passphrase is valid and creates a distinct wallet! A stray space or wrong capital letter simply shows 0.00 BTC. Check spelling offline and compare your master fingerprint.",
      },
    ],
    remedyKey: "practiceDryrun",
  },
  {
    id: "evil-chrome-extension",
    title: "The 'Free Fee Tracker' Extension",
    category: "MALWARE",
    stakeBtc: 0.55,
    brief:
      "You're installing a handy browser extension to show live mempool sat/vB rates in your toolbar—on the same browser where you use Cashu/Nostr web wallets.",
    evidence: {
      type: "checklist",
      items: [
        "Publisher: 'CryptoToolsDev99' (14 downloads, no GitHub source)",
        "Requested Permission: 'Read and change ALL your data on ALL websites'",
        "Requested Permission: 'Read clipboard contents continuously'",
      ],
    },
    actions: [
      {
        id: "add-ext",
        label: "Click 'Add Extension' Anyway",
        correct: false,
        outcomeTitle: "REKT BY MALICIOUS EXTENSION",
        outcomeText:
          "With 'read and change all websites' + clipboard access, that extension swapped pasted addresses and exfiltrated your browser wallet storage silently.",
      },
      {
        id: "deny-ext",
        label: "Cancel! Use Open-Source Site Without Extension",
        correct: true,
        outcomeTitle: "SURVIVED — BROWSER KEPT CLEAN",
        outcomeText:
          "Never install closed-source browser extensions with broad permissions on any machine you use for Bitcoin or Nostr.",
      },
    ],
    remedyKey: "multisigCoordinator",
  },
  {
    id: "sim-swap-2fa",
    title: "Phone Suddenly Shows 'SOS / No Service'",
    category: "OPSEC",
    stakeBtc: 0.65,
    brief:
      "Your cell signal just died out of nowhere while you're sitting at home. Ten minutes later you get an email: 'Password reset requested on your exchange account.'",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Phone Carrier Signal", v: "NO SERVICE (Possible SIM Swap!)", warn: true },
        { k: "Exchange 2FA Method", v: "SMS Text Codes", warn: true },
        { k: "Coins Left on Exchange", v: "0.65 BTC" },
      ],
    },
    actions: [
      {
        id: "wait-carrier",
        label: "Wait Until Tomorrow to Call Phone Carrier",
        correct: false,
        outcomeTitle: "REKT BY SIM-SWAP DRAIN",
        outcomeText:
          "An attacker social-engineered your carrier to port your number, intercepted your SMS 2FA codes, and drained the exchange balance in 15 minutes.",
      },
      {
        id: "lock-now",
        label: "Freeze Exchange Immediately, Switch to App/Hardware 2FA & Self-Custody",
        correct: true,
        outcomeTitle: "SURVIVED — SIM SWAP CONTAINED",
        outcomeText:
          "Fast action! Never use SMS for 2FA (use hardware keys or an authenticator app), and don't leave meaningful stacks sitting on exchanges.",
      },
    ],
    remedyKey: "bitcoinOnlyExchange",
  },
  {
    id: "malicious-psbt-airdrop",
    title: "'Sign to Claim Free Bitcoin Airdrop'",
    category: "SIGNING TRAP",
    stakeBtc: 0.85,
    brief:
      "A viral reply claims early Bitcoin wallets qualify for a free token drop—just connect your wallet and 'sign a harmless proof-of-ownership PSBT.'",
    evidence: {
      type: "tx-summary",
      rows: [
        { k: "Site Claim", v: "'Zero-cost ownership verification'" },
        { k: "Actual Payload", v: "PSBT spending your 0.85 BTC UTXO → Unknown Address", warn: true },
        { k: "SIGHASH Flag", v: "SIGHASH_ALL (Full spend authorization!)", warn: true },
      ],
    },
    actions: [
      {
        id: "sign-airdrop",
        label: "Sign PSBT to Claim Airdrop",
        correct: false,
        outcomeTitle: "REKT BY FAKE AIRDROP PSBT",
        outcomeText:
          "A PSBT is a real Bitcoin transaction, not a harmless login message! Signing it authorized an immediate spend of your 0.85 BTC UTXO.",
      },
      {
        id: "reject-airdrop",
        label: "Reject! Never Sign Unknown PSBTs",
        correct: true,
        outcomeTitle: "SURVIVED — DRAINER BLOCKED",
        outcomeText:
          "Rule of thumb: ignore 'free airdrops' and NEVER sign a PSBT unless you built it yourself and verified every input and output.",
      },
    ],
    remedyKey: "hardwareWallet",
  },
  {
    id: "airport-wifi-cert",
    title: "Airport Wi-Fi 'Security Certificate'",
    category: "NETWORK OPSEC",
    stakeBtc: 0.4,
    brief:
      "At an airport lounge, the free Wi-Fi login page refuses to connect unless you download and install a 'LoungeGuard Root SSL Certificate' on your laptop.",
    evidence: {
      type: "checklist",
      items: [
        "Network: 'Airport_Free_VIP_5G' (Open, no password)",
        "Popup: 'Install Root Certificate to enable encrypted browsing'",
        "Installing a root CA lets the Wi-Fi operator decrypt ALL your HTTPS traffic",
      ],
    },
    actions: [
      {
        id: "install-cert",
        label: "Install Certificate to Get Fast Wi-Fi",
        correct: false,
        outcomeTitle: "REKT BY HTTPS MITM ATTACK",
        outcomeText:
          "A rogue root certificate lets an attacker decrypt your HTTPS sessions, inject fake wallet downloads, and steal logins silently.",
      },
      {
        id: "use-hotspot",
        label: "Refuse! Disconnect & Use Phone Hotspot",
        correct: true,
        outcomeTitle: "SURVIVED — MITM BLOCKED",
        outcomeText:
          "Never install a root certificate from public Wi-Fi. Tether to your own cellular hotspot (and use Tor/VPN) whenever touching Bitcoin tools on the road.",
      },
    ],
    remedyKey: "multisigCoordinator",
  },
  {
    id: "wiped-hardware-pin",
    title: "Hardware Wallet Wiped After 3 Wrong PINs!",
    category: "RECOVERY",
    stakeBtc: 1.5,
    brief:
      "Your kid accidentally entered the wrong PIN 3 times on your hardware signer, and the screen now says: 'DEVICE WIPED — FACTORY RESET.'",
    evidence: {
      type: "checklist",
      items: [
        "Hardware signer memory: ERASED",
        "Your 24-word steel backup: SAFE IN YOUR VAULT ✓",
        "Bitcoin location: On the Bitcoin blockchain (NOT inside the plastic device)",
      ],
    },
    actions: [
      {
        id: "panic-lost",
        label: "Assume Funds Are Lost & Pay a 'Device Recovery Hacker'",
        correct: false,
        outcomeTitle: "REKT BY RECOVERY SCAMMER",
        outcomeText:
          "Your Bitcoin was NEVER inside the hardware wallet—it lives on the blockchain! Paying a 'hacker' or handing over your backup is completely unnecessary and dangerous.",
      },
      {
        id: "restore-steel",
        label: "Smile — Device Protected You! Restore From Steel Backup",
        correct: true,
        outcomeTitle: "SURVIVED — SELF-CUSTODY WORKS",
        outcomeText:
          "The auto-wipe did its job! As long as your offline 12/24-word steel backup is safe, you can restore your entire stack on the same device or any BIP-39 hardware wallet.",
      },
    ],
    remedyKey: "steelBackup",
  },
  {
    id: "opsec-flex-screenshot",
    title: "Tempted to Post Your Stack on X",
    category: "OPSEC",
    stakeBtc: 0.75,
    brief:
      "Bitcoin just hit a new all-time high! You're about to post a screenshot showing your exact 4.85 BTC balance from an account that uses your real name and hometown.",
    evidence: {
      type: "checklist",
      items: [
        "Profile bio shows real full name + city + workplace",
        "Screenshot displays exact BTC balance + wallet software used",
        "Target list brokers scrape public crypto flexes for phishing & physical theft",
      ],
    },
    actions: [
      {
        id: "post-balance",
        label: "Post the Full Balance Screenshot Anyway",
        correct: false,
        outcomeTitle: "REKT BY BAD OPSEC",
        outcomeText:
          "Broadcasting your exact stack alongside your real identity paints a permanent target on you and your family for targeted spear-phishing and wrench attacks.",
      },
      {
        id: "stay-humble",
        label: "Delete Draft — Stay Humble & Keep Balances Private",
        correct: true,
        outcomeTitle: "SURVIVED — SILENT SOVEREIGNTY",
        outcomeText:
          "First rule of self-custody OpSec: never publicly link your real-world identity to your exact Bitcoin balance.",
      },
    ],
    remedyKey: "steelBackup",
  },
];

function instantiateCurated(rng, tpl) {
  return {
    ...tpl,
    family: tpl.id,
    isAttack: true,
    actions: shuffle(rng, tpl.actions),
  };
}

/** UTC Day number since launch (2026-11-28 = Day #1) */
export function getDayNumber(date = new Date()) {
  const epoch = Date.UTC(2026, 10, 28);
  const today = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.max(1, Math.floor((today - epoch) / 86400000) + 1);
}

/**
 * Generates a fresh, unpredictable batch of crises.
 * Mixes procedural generators (~60%) + curated real-world crises (~40%).
 */
export function generateRun({ mode = "daily", count = 5, date = new Date() } = {}) {
  const dayNum = getDayNumber(date);
  const rng =
    mode === "daily"
      ? createSeededRng((dayNum * 2654435761) ^ 0x9e3779b9)
      : createEntropyRng();

  const procPool = shuffle(rng, PROCEDURAL_GENERATORS);
  const curatedPool = shuffle(rng, CURATED_TEMPLATES);

  const scenarios = [];
  const procCount = Math.min(procPool.length, Math.ceil(count * 0.6));
  const curCount = Math.min(curatedPool.length, count - procCount);

  for (let i = 0; i < procCount; i++) scenarios.push(procPool[i](rng));
  for (let i = 0; i < curCount; i++) scenarios.push(instantiateCurated(rng, curatedPool[i]));

  return { dayNum, scenarios: shuffle(rng, scenarios) };
}

/** Generates ONE next unpredictable crisis for Endless ("Survive Until Rekt") mode */
export function generateNextEndlessCrisis(recentFamilies = []) {
  const rng = createEntropyRng();
  // 78% procedural (14 infinite CSPRNG families + Legit/Attack coin flip), 22% curated
  const useProc = rng() < 0.78;
  if (useProc) {
    const recent = recentFamilies.slice(-6);
    const candidates = PROCEDURAL_GENERATORS.filter((fn) => {
      const name = fn.name.toLowerCase();
      return !recent.some((f) => name.includes(f));
    });
    const gen = pick(rng, candidates.length ? candidates : PROCEDURAL_GENERATORS);
    return gen(rng);
  }
  const candidates = CURATED_TEMPLATES.filter((t) => !recentFamilies.slice(-6).includes(t.id));
  const tpl = pick(rng, candidates.length ? candidates : CURATED_TEMPLATES);
  return instantiateCurated(rng, tpl);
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

/** Static reference list for SEO field guide on Home screen */
export const FIELD_GUIDE_TOPICS = [
  { category: "ADDRESS VERIFY", title: "Clipboard Vanity-Swap Malware", brief: "Malware watches your clipboard and swaps copied Bitcoin addresses with lookalikes matching the first and last characters." },
  { category: "HARDWARE SIGNING", title: "Evil Change Outputs & Compromised Laptops", brief: "Your computer can lie about recipients, amounts, and change outputs—only your air-gapped hardware signer screen tells the truth." },
  { category: "ADDRESS POISONING", title: "Tx-History Lookalike Poisoning", brief: "Bots send tiny dust transactions from lookalike addresses hoping you copy them from history instead of requesting a fresh address." },
  { category: "VERIFICATION", title: "Trojanized Wallet Releases (SHA-256 / GPG)", brief: "Always verify the full 64-character SHA-256 hash and GPG signature before installing any wallet update." },
  { category: "COIN CONTROL", title: "546-Sat Dust Trackers & KYC Merging", brief: "Freeze unknown dust outputs and never merge private P2P UTXOs with KYC exchange withdrawals." },
  { category: "TRANSACTION SANITY", title: "Missing Change Outputs & Fat-Fingered Fees", brief: "Unassigned input value becomes the miner fee—check both absolute sats and fee % before signing." },
  { category: "DISASTER RECOVERY", title: "2-of-3 Multisig Output Descriptors", brief: "Two keys sign, but ALL three xpubs (the wallet descriptor) are needed to rebuild addresses after a fire." },
  { category: "SOCIAL ENGINEERING", title: "Fake Support DMs, Phishing & 2X Streams", brief: "Real support never DMs first, nobody doubles your BTC, and seed words never go into any website or camera." },
];
