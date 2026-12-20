# Sanaq

**Vote in secret on Zcash's real questions, and recount the official results yourself.** *Sanaq* (санақ) means "count" in Kazakh.

![Sanaq recounting a real Zcash grant from its encrypted votes](docs/recount.png)

**Live app:** https://sanaq.sanaq.workers.dev (English, Russian, Kazakh)

Category: Governance & Coordination

## 1. Team

- Name: Fatikh Barysh Aidyn
- Role: solo participant (idea, product and design direction, testing)

## 2. Project Description

**Problem.** Zcash asks two kinds of voters about its future. Coin holders vote with their ZEC, and also decide some grants. Community panels, such as ZCAP and Zcash Brasil, count one vote per person. They can disagree: in an advisory poll in November 2026, 96.9% of the ZEC that took a side supported winding down Zcash Community Grants, but only 21.3% of the ZCAP votes that took a side did ([results](https://governance.shieldedlabs.net)). We found no panel for Kazakhstan.

Checking an official count is hard too. In September 2026 one of 37 grant results was [announced wrong](https://forum.zcashcommunity.com/t/q3-coinholder-directed-retroactive-grants-program-results/57909/3), until a reader noticed. The [official check](https://tally.valargroup.org) needs a full node.

**Solution.** Sanaq is a web app that does two things:

- **Gives any community its own secret vote** on the questions coin holders are deciding, or on anything else. Your result then appears next to the coin holders'.
- **Checks Zcash's coinholder votes in the browser.** It verifies all 37 grant totals in about 6 seconds. For five of those grants it also adds up every encrypted vote.

**What already exists.** Most community panels vote on Helios, with an ID and password sent by email. ZCAP uses [SIV](https://siv.org), also by email. [OpenZcash](https://openzcash.org/coinholders/verify?round=q3-2026) checks published grant totals against the rules. Sanaq adds two things: any group can start its own vote in a minute, and the browser itself checks the operators' decryption proofs and adds up the encrypted votes.

**Who it's for.** Local Zcash communities, grant applicants, and ZEC holders who want to check a result.

**How to use it.** Press "Get started" and enter a name and a community name. There is no email or password. Pick an answer on the main screen. Three members, you and two others, open the result together once everyone has voted or time is up. To try it alone, press "Try with demo members": they run in your browser, vote at random and are labelled "demo".

## 3. Zcash Integration

Sanaq reads live data from [Zcash's coinholder voting chain](https://github.com/valargroup/vote-sdk). It sends no ZEC and needs no wallet.

**Checking an official vote.** The browser:

1. Checks that a known organisation signed the vote's encryption key.
2. Checks each operator's proof that it decrypted honestly, combines the decrypted parts, and compares the outcome with the published total.
3. Applies the organisers' grant rule and compares each decision with the corrected announcement. The rule: at least 420,000 ZEC voted, [abstentions included](https://forum.zcashcommunity.com/t/57909/19), and [Accept beat both kinds of Reject](https://forum.zcashcommunity.com/t/57909/15).
4. Asks every public vote server for the same result and reports any difference.

**Recounting.** Those steps trust the chain's encrypted totals. The recount checks them too: it adds up every encrypted vote for a grant while the votes stay locked, checks that none appears twice, and compares the sum with the chain. It also looks up three random votes in the chain's blocks. The five grants are the four closest results, including the one announced wrong, and the largest.

**Community votes** take their questions live from the voting chain. They use the same kind of encryption, and the same proof check as our official-vote checker, but run on our server, not on the Zcash network. They are the community's own opinion, not official votes.

**Cryptography:** ElGamal encryption on the Pallas curve, Chaum-Pedersen proofs and Ed25519 signatures.

- *Official votes:* any 7 of the 10 operators can open a total (threshold keys with Feldman commitments). We reimplemented the check from the vote-sdk source.
- *Community votes:* three keys are added together, so all three holders are needed. Each ballot carries a proof that it picks exactly one option.

Curve and hash arithmetic come from [noble](https://github.com/paulmillr/noble-curves).

### Privacy and security

| Who | Can see | Can't see |
|---|---|---|
| Our server, and anyone with the community's link | Names, questions, who voted, encrypted votes | What anyone chose |
| One or two of the three key holders | The same | What anyone chose |
| Everyone, after opening | The totals | Single votes, unless the totals give them away |
| **All three key holders working together** | **Any single vote** | |

- **Our server also delivers the app.** The points below assume it sends the code in this repository. To avoid trusting us, run your own copy (section 5). As with any website, the host can see visitors' IP addresses.
- **Keys stay on your device.** So does a note of your own choice. Each community sees a different key for the same person.
- **Your device notices if a vote is changed.** Polls, votes and opening steps are signed. A poll's id is a fingerprint of its question, options, deadline, voters and keys, and every device recomputes it.
- **The server can't quietly drop your vote.** Your device keeps the encrypted vote it sent and looks for exactly that one in the count.
- **Nobody can end a poll early to see a partial result.** Key holders' devices refuse to open it before the deadline unless every voter has voted. They also refuse if a vote they know of is missing, if there are fewer than 3 votes, or if the votes changed since they last opened them.

## 4. Installation

- Prerequisites: Node.js 22.13 or newer
- Dependencies: installed by npm

```sh
npm install
```

## 5. Running the Project

No configuration is needed. Loading official votes requires an internet connection.

```sh
npm run dev       # builds, sets up a local database, serves everything on http://localhost:8787
```

To deploy your own copy to Cloudflare (free plan): run `npx wrangler login` and `npx wrangler d1 create sanaq`, and put the new `database_id` in `wrangler.jsonc`. Then run `npm run build`, `npx wrangler d1 migrations apply sanaq --remote` and `npx wrangler deploy`.

## 6. Testing

```sh
npm test
```

Expected result: 57 tests pass. They use real votes saved in the repository, so they work offline.

- **Official votes:** every real total is confirmed, and all 37 decisions match the corrected announcement. Changed, swapped, hidden or invented totals, forged proofs and replaced keys are caught.
- **Recount:** 19,832 real encrypted votes across five grants match the chain. One vote removed, moved or counted twice is caught.
- **Community votes:** double votes, outsiders, changed votes or polls, a dishonest or missing key holder, opening too early, and a server that hides votes are all caught.
- **Server:** it refuses late, double and forged votes, shows ballots only once a poll is over, and starts one poll when two people ask at the same moment.

To test by hand:

1. Open "Check a real result" and wait for "All 37 totals were decrypted correctly". Press "Recount a grant’s votes". Expect "3,952 encrypted votes add up to the result" and "3 of 3 random votes found on the voting chain".
2. Go to the front page and press "Vote" next to "Your community". Enter a name, press "Try with demo members", pick an answer and press "Vote". When all six have voted, press "Open result". Expect "Recounted on this device" and "Your vote is counted".
3. Open "Polls": "Demo community" now has its own bar in the chart. (If the demo vote ends with everyone abstaining, there is no bar.)

## 7. Project Limitations

**Official votes**

- We don't check the proof inside each ballot that shows the voter really held ZEC. That still needs a full node.
- The recount covers five grants, because all of Q3 is about 1.1 GB. We serve those files; anyone can rebuild one with `node scripts/collect-votes.ts <vote id> <question>`. The three random lookups trust the vote servers, because block signatures aren't checked.
- One holder can send many encrypted votes, so 3,952 votes doesn't mean 3,952 people.
- Organisations' public keys were read from their configuration on 19 December 2026 and need a code update if they change. ZODL's signature on the Q3 vote didn't verify in any format we tried, so we don't show it. Valar Group's is valid.
- The community panels' November results are copied from Shielded Labs' page, not checked.
- Short titles and the Russian and Kazakh translations are ours.

**Community votes**

- "One member, one vote" depends on the community. Anyone with the link can join, even twice under different names. Everyone sees the member list, so keep the link private.
- All three key holders are needed. If one disappears, that result can't be opened. The app picks them, preferring real members who were active recently.
- A poll's voter list is fixed when it starts. Members who join later can't vote in it, and whoever starts it, or a dishonest server, could leave someone off. The app shows who is on the list. Once three members have voted on a Zcash question, that community can't ask it again.
- Someone with the link can disrupt a community, though not change or read votes. For example, a broken ballot uses up a place: devices leave it out of the count, but the server can't check these proofs itself on Cloudflare's free plan.
- If a key holder's own vote never reached the server, their device refuses to open that result.
- Holders' devices remember which votes they opened. The same account on a second device doesn't share that memory.
- Very small or unanimous votes reveal choices through the totals.
- Whoever adds demo members holds their keys. Use them only to try the app.
- Clearing the browser deletes the account unless you saved its link.
- There is no limit yet on how many communities one visitor can create.

The code has not been audited. Don't use it for official elections.

## Built with AI

Fatikh chose the problem and the category, set the user flow (landing, sign-up, main screen, vote, results), rejected several designs, reviewed the screens and the demo, and decided what went in.

Claude Code wrote the code, tests, translations and this README, and made the demo video. The video's voice is computer-generated. Everything was made during Zcash Build Weekend.
