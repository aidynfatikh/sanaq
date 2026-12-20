// Votes already finished on 19 Dec 2026, so the list shows at once. Newer ones are looked up live.
export interface Vote { id: string; title: string; end: number; count: number }
export interface OpenVote extends Vote {
  questions: { id: number; title: string; description?: string; forum_url?: string; options: { index?: number; label: string }[] }[]
  signers: string[]
}

export const GRANTS_Q3 = '2cba66eb16c7581a1692cb0b033785da0131059f645a0d2fb4dc2a5131505e01'
/** The grants that the organisers' announcement lists as funded, as it reads since its correction on 30 Sep 2026. */
export const ANNOUNCED: Record<string, number[]> = { [GRANTS_Q3]: [4, 14, 17, 22, 23, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37] }
/** Questions whose encrypted votes are collected in public/votes, with the notice that made them worth recounting. */
export const RECOUNTS: Record<string, { question: number; news: string }> = {
  [GRANTS_Q3]: { question: 14, news: 'https://forum.zcashcommunity.com/t/q3-coinholder-directed-retroactive-grants-program-results/57909/3' },
}

export const FINISHED: Vote[] = [
  { id: '095338dee37c7d27148ce3334d0b7500796a59a2a54ddf9822d382529be4c311', title: "Post-Quantum Signatures and Shielded Pool Changes", end: 1796734800, count: 3 },
  { id: '290ce255ee4c4d63457a55b3e72e07c579e44b6e578438a01c3eaad5c158991e', title: "NU7.1 Poll", end: 1796093940, count: 5 },
  { id: '2cba66eb16c7581a1692cb0b033785da0131059f645a0d2fb4dc2a5131505e01', title: "Coinholder Retroactive Grants Q3", end: 1790712000, count: 37 },
  { id: '16eef7ebc77e0e04fb1c7329abfcc390f4a0c002964671ebb360914a3e5a3f11', title: "NU7 Scope", end: 1789412400, count: 5 },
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
