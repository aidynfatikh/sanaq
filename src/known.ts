// Votes already finished on 19 Dec 2026, so the list shows at once. Newer ones are looked up live.
export interface Vote { id: string; title: string; end: number; count: number; /** most ZEC voted on one question */ zec?: number }

export const FINISHED: Vote[] = [
  { id: '095338dee37c7d27148ce3334d0b7500796a59a2a54ddf9822d382529be4c311', title: "Post-Quantum Signatures and Shielded Pool Changes", end: 1796734800, count: 3, zec: 1631981 },
  { id: '290ce255ee4c4d63457a55b3e72e07c579e44b6e578438a01c3eaad5c158991e', title: "NU7.1 Poll", end: 1796093940, count: 5, zec: 2302061 },
  { id: '2cba66eb16c7581a1692cb0b033785da0131059f645a0d2fb4dc2a5131505e01', title: "Coinholder Retroactive Grants Q3", end: 1790712000, count: 37, zec: 2181452 },
  { id: '16eef7ebc77e0e04fb1c7329abfcc390f4a0c002964671ebb360914a3e5a3f11', title: "NU7 Scope", end: 1789412400, count: 5, zec: 2403537 },
]

// Signed rehearsals by the organisers; never shown.
export const REHEARSALS = new Set([
  '1d45a2cb05c607d1bbeb3aa21d9e2a40a55ea683bd2658974482e327cb789405',
  '27166c0489bf35ebeafa858780bd42afdf92e698917704c9013a55b8249a6109',
  '379342917754f4ae238f90a44d819417532d32c1ade5e14fca85ef3edd68a439',
  '3fda6c83b054e77c637cdb40f77448289742460ff16f0202229af3c00894d71b',
  '4bda78470ee966fcfbc6212aeff709b665ff7cf17adb30bdf14cfd3887c66100',
  '581959f94373f7686b4025fd4ada918ab782d33b733542145bf3774510926d0c',
  '71863e04e6fa0777035c9b31f5064be344c2f1e00f83b1226c4e8f8dc80fe928',
  '814537f6c23549ba7d481787484a9edca9858807a22f6acceb536300ed43c92a',
  '95cc21e4e0cf8fbee4ad8dc8d4983305db93b83b0bdd02195905ca462da3c616',
  '9ec475347851272c84d211b72cf3f436bd1f4d263d471de92311d76ed4fdaf39',
  'bb9698773f85ba43efdfe6e39e0a52573a323cb50006f5f67ad72b2b3961c61d',
  'c276196250a0a42aa30e4d166653b6c0715cbf5596e5c2f24bb7bd2a63e1d230',
  'c8fd950a6fbc68fa809c3db04e412cc6aeac6e8e72989e87f69630c8cf0aa130',
  'e3fd309ee92b3bafb3889e22e213b3d6394c343645ef179eabe1f60007f82239',
  'e6b5a7ef727e8d89550b35f4515ee483d7dfd8b6b3d318ef7f0bc4efc77d9912',
  'e70c06b4b3a8f26d21afe2861ee5bcef9ef47d3f05c9edc7bd4b86015916af2c',
  'ed288153b031c804db90b28657ded8f0b08d7ac4ec658021edac62566d3b5001',
  'fd358109dc9d14ed72d7fcad3cdb8dd4c926a57588a2b6d348775e9108381729',
])

/** The Q3 2026 grants vote, so its map can be drawn before the live data arrives. */
export const GRANTS_VOTE = '2cba66eb16c7581a1692cb0b033785da0131059f645a0d2fb4dc2a5131505e01'
export const GRANTS: { id: number; title: string }[] = [
  { id: 1, title: "Zcash Grants Hub — $3,050 USD (Daniel Goh)" },
  { id: 2, title: "ShieldedScan — $4,060 USD (ShieldedScan)" },
  { id: 3, title: "ZecKit Post-M3 Stabilization and Developer Adoption — $5,000 USD (Dapps over Apps)" },
  { id: 4, title: "zcashtocash via ZcashLabs — $6,000 USD (ZcashLabs)" },
  { id: 5, title: "zec-ironwood-reconcile — $8,250 USD (Steven Hert)" },
  { id: 6, title: "Gleyo — $9,081.20 USD (Gleyo)" },
  { id: 7, title: "Self-Sovereign Zcash Testnet Faucet — $9,280 USD (Jino Labs)" },
  { id: 8, title: "CyphZec.com — $10,000 USD (Thomas Zarebczan)" },
  { id: 9, title: "ZecLedger — $10,000 USD (ZecLedger)" },
  { id: 10, title: "lightwalletd-rs — $10,720 USD (jpgonzalezra)" },
  { id: 11, title: "Blindvault — $17,000 USD (TIDJANI Walid)" },
  { id: 12, title: "Zallet RPC Parity Harness — $20,000 USD (Creativesonchain)" },
  { id: 13, title: "Zecmap — $21,300 USD (Batuhan)" },
  { id: 14, title: "Connaugh Zcash Videos — $22,000 USD (Connaugh)" },
  { id: 15, title: "ZAP1 — $28,000 USD (Frontier Compute)" },
  { id: 16, title: "ZecBooks — $32,000 USD (SaneApps)" },
  { id: 17, title: "CipherPay — $35,000 USD (Atmosphere Labs (Kenbak))" },
  { id: 18, title: "Zafu Browser Extension — $38,000 USD (Rotko Networks OU)" },
  { id: 19, title: "Zapp — $40,000 USD (Renee Chiu)" },
  { id: 20, title: "Open-Source Zcash Hardware-Wallet SDK — $40,000 USD (wh00hw)" },
  { id: 21, title: "Nozy Wallet — $60,000 USD (Leonine DAO)" },
  { id: 22, title: "THORSwap/Metro — $60,000 USD (THORSwap Labs)" },
  { id: 23, title: "Expanding Zcash In Unstoppable Wallet — $80,000 USD (Horizontal Systems - Unstoppable Wallet)" },
  { id: 24, title: "ZcashNames — $122,400 USD (ZcashMe, Inc.)" },
  { id: 25, title: "Frontier Compute Zcash Security Research and Remediation Pack — $136,250 USD (Frontier Compute LLC.)" },
  { id: 26, title: "Zebra Critical Vulnerability Bug Bounty (CVE-2026-34202) — $150,000 USD (robustfengbin)" },
  { id: 27, title: "Bonus Grant for Ironwood zk-SNARK Formal Verification — $261,058 USD (Jason McGee)" },
  { id: 28, title: "CipherScan — $375,000 USD (Kenbak)" },
  { id: 29, title: "Temporary Detectable Unlimited mint and sell Exploit — $400,000 USD (Alex Sol)" },
  { id: 30, title: "Five Critical Zebra Consensus Divergence Vulnerabilities — $425,000 USD (sangsoo-osec)" },
  { id: 31, title: "Zec.rocks (16 months of uptime for Zcash wallets) — $584,992 USD (Zec.rocks)" },
  { id: 32, title: "Ironwood external audit reimbursement — $599,000 USD (ValarGroup)" },
  { id: 33, title: "Ironwood zk-SNARK Formal Verification (Project Tachyon) — $738,942 USD (Tachyon Foundation)" },
  { id: 34, title: "Orchard Counterfeiting Vulnerability Bug Bounty — $750,000 USD (Taylor Hornby)" },
  { id: 35, title: "Taylor Hornby - Bonus Grant for Orchard Counterfeiting Vulnerability Bug Bounty — $750,000 USD (Jason McGee)" },
  { id: 36, title: "ValarGroup Ironwood Work — $1,203,000 USD (ValarGroup)" },
  { id: 37, title: "ZODL Q1 2026 Core Protocol Development — $1,950,000 USD (ZODL)" },
]
