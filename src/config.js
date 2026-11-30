/**
 * DON'T GET REKT — CFO Revenue & Distribution Control Panel
 *
 * Edit ONLY this file to update your Lightning address, sponsor slots,
 * and self-custody referral/affiliate links. Zero backend required.
 */

export const SITE_CONFIG = {
  appName: "DON'T GET REKT",
  tagline: "Can your 2.10 BTC survive real-world attacks?",
  shareUrl: "https://random21m.github.io/dont-get-rekt/",
  githubUrl: "https://github.com/Random21m/dont-get-rekt",

  // Direct Value-4-Value Lightning address & contact
  lightningAddress: "npub1t5nvfnlmegsqkqegcpnyek4qf4fc2f2gx2t4lm88h2kq22plpmxqdhgpa9@npub.cash",
  supportQrPath: "./support-qr.svg",
  sponsorEmailOrContact: "@Random21m on X / Nostr",

  // Active sponsors (multiple sponsors can run at the same time!)
  // - Set banner: false if a sponsor should ONLY appear on matching debrief cards
  // - Optional debriefCategories (e.g. ["HARDWARE SIGNING", "MULTISIG"]) or
  //   debriefRemedyKeys (e.g. ["steelBackup"]) also features the sponsor on matching debrief cards
  sponsors: [
    {
      enabled: true,
      label: "FOUNDING SPONSOR · FOSS",
      name: "SeedSigner",
      pitch: "Build your own air-gapped, stateless DIY Bitcoin signing device — 100% open-source.",
      ctaText: "Visit SeedSigner →",
      url: "https://seedsigner.com/",
    },
    {
      enabled: true,
      label: "HARDWARE WALLET · REFERRAL",
      name: "BitBox02",
      pitch: "Swiss-made, open-source Bitcoin hardware wallet for rock-solid self-custody.",
      ctaText: "Shop BitBox02 →",
      url: "https://shop.bitbox.swiss/?ref=bnlrxbhz",
      debriefCategories: ["HARDWARE SIGNING", "MULTISIG", "ADDRESS VERIFICATION"],
      debriefRemedyKeys: ["hardwareWallet"],
    },
  ],

  // Micro-caption shown under active sponsor banners (leave empty to auto-generate)
  sponsorMetaNote: "Founding slot gifted to SeedSigner FOSS · BitBox02 referral link supports the game · Additional sponsor slots open.",

  // Fallback banner shown only if zero sponsors in `sponsors` are enabled
  sponsorFallback: {
    label: "OPEN SPONSOR SLOT",
    pitch: "Reach high-intent self-custody Bitcoiners right when they're learning hardware & backup security.",
    ctaText: "Sponsor a Level →",
  },

  // Pricing guide shown inside the "Sponsor This Game" modal (edit anytime)
  sponsorTiers: [
    {
      name: "Scenario Sponsor",
      price: "250,000 sats / mo",
      perks: "Your brand featured on 1 crisis debrief card + link on the title screen.",
    },
    {
      name: "Title Sponsor",
      price: "750,000 sats / mo",
      perks: "Top banner on every screen + custom security scenario inspired by your product.",
    },
    {
      name: "Custom Team Drill",
      price: "1,500,000 sats one-time",
      perks: "Branded self-custody training scenario for your users, meetup, or company.",
    },
  ],

  // High-intent real-world remedies shown on Debrief cards.
  // Swap these URLs with your own affiliate / referral links to earn passive commission!
  remedies: {
    hardwareWallet: {
      name: "BitBox02 Bitcoin-Only Hardware Wallet (Referral)",
      note: "Swiss-made, open-source hardware signer — verify every address & change output on a dedicated screen.",
      url: "https://shop.bitbox.swiss/?ref=bnlrxbhz",
      badge: "HARDWARE · REFERRAL",
    },
    steelBackup: {
      name: "Fireproof Steel Seed Backup",
      note: "Paper burns and fades. Stamp your 12/24 words in stainless steel.",
      url: "https://jlopp.github.io/metal-bitcoin-storage-reviews/", // <-- Replace with your steel backup referral link
      badge: "BACKUP",
    },
    multisigCoordinator: {
      name: "Sparrow Wallet (Verify Outputs, UTXOs & RBF)",
      note: "Full coin control, RBF fee bumping, and descriptor backups.",
      url: "https://sparrowwallet.com/",
      badge: "FREE FOSS",
    },
    practiceDryrun: {
      name: "DRYRUN — SeedSigner Rehearsal Tool",
      note: "Practice air-gapped signing from start to finish with zero real funds.",
      url: "https://random21m.github.io/dryrun/",
      badge: "BY RANDOM21M",
    },
    bitcoinOnlyExchange: {
      name: "Bitcoin-Only Auto-Stack & Self-Custody",
      note: "Withdraw cleanly to your own wallet on a schedule.",
      url: "https://strike.me/", // <-- Replace with your Strike / River referral link
      badge: "STACK",
    },
  },
};
