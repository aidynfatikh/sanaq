# Sanaq

**Don't trust the vote count. Check it.** Sanaq recounts Zcash's real coinholder votes in your browser, and lets your community vote on Zcash's questions in secret. *Sanaq* (санақ) means "count" in Kazakh.

![Sanaq recounting a real Zcash grant from its encrypted votes](docs/recount.png)

**Live app:** https://sanaq.sanaq.workers.dev

Category: Governance & Coordination

## 1. Team

- Name: TODO
- Role: TODO

## 2. Project Description

**Problem.** In September 2026, ZEC holders voted in secret on 37 grants asking for $9,014,383. One result was [announced wrong](https://forum.zcashcommunity.com/t/q3-coinholder-directed-retroactive-grants-program-results/57909/3): a funded grant was listed as "Abstain" until a reader noticed. In the same thread, people asked for a way to check results themselves. The [official tally check](https://tally.valargroup.org) needs a full node with a recommended 120 GB of storage. Small groups have the same problem: they vote in the open, or trust whoever counts.

**Who it's for.** ZEC holders and grant applicants who want to check a result, and communities, clubs and teams that need an honest secret vote. In English, Russian and Kazakh.

**Two sides of Zcash.** Coin holders vote with their ZEC. Community panels vote one person, one vote, and the two can disagree: in November 2026, 96.9% of the ZEC that took a side supported winding down Zcash Community Grants, but only 21.3% of ZCAP's voters did ([results](https://governance.shieldedlabs.net)). Sanaq gives any community its own panel in a minute.

**The app.** Open the page, enter your name and a community name, and vote on the main screen. No email or password.

- **Read a running vote:** every grant request, its amount, description and links.
- **Vote on Zcash's questions:** the main screen shows the questions coin holders are voting on now, one at a time. The first vote starts the poll for the whole community. You and two other members open the result. The coin holders' answer appears only after that, so it can't sway anyone. These polls are the community's own opinion, not official Zcash votes.
- **Check a finished vote:** all 37 grant totals in about 5 seconds, plus whether each funding decision follows the rule.
- **Recount from the encrypted votes:** for the grant that was announced wrong, the app adds up all 3,952 encrypted votes itself.
- **Vote on anything else:** a question, 2 to 5 options, a deadline, and three members who open the result (the key holders). Members see who has voted, never what they chose.

To try it alone, press "Try with demo members". They run in your browser, vote at random and are always labelled "demo".

**Checking a Zcash vote.** The browser:

1. Checks that the vote's encryption key was signed by a known organisation. The public keys of Valar Group, Project Tachyon, ZODL and Shielded Labs are pinned in the code.
2. Derives each validator's public key from the published key setup, and checks each validator's proof that it decrypted honestly.
3. Combines the decryption shares and compares the outcome with the published total.
4. Applies the organisers' funding rule ([ZIP 1016](https://zips.z.cash/zip-1016)): at least 420,000 ZEC voted and more than half in favour, without abstentions. It compares the decisions with the announcement.
5. Asks every public vote server for the same result and reports any difference.

**Recounting the encrypted votes.** Steps 1 to 3 start from the chain's encrypted totals. The recount checks those too. It adds up every encrypted vote for the question while they are still locked, checks that no vote appears twice, and compares the sum with the encrypted total. It also picks three votes at random and looks them up in the chain's own blocks. [OpenZcash](https://openzcash.org/coinholders/verify), which already applies the funding rule, named this kind of recount as the missing next step.

**How a group vote is checked.** Every member, vote, ballot and opening step is signed, and a vote's id is a fingerprint of its question, options, deadline, voters and keys. Each device checks that every ballot comes from a listed voter, counts once and picks exactly one option, then checks each key holder's proof. Your device keeps the sealed ballot it sent and looks for that exact ballot in the count. The server is only a notice board.

## 3. Zcash Integration

- **Contribution:** a light, independent verifier for [Zcash's coinholder voting chain](https://github.com/valargroup/vote-sdk). It uses live data and real votes. It sends no ZEC. Group votes can be about a real Zcash question and reuse the same encryption and checking code, but they run on our server, not on the Zcash network.
- **Cryptography:** threshold ElGamal on the Pallas curve with Orchard's SpendAuthG base point, Feldman commitments, Chaum-Pedersen proofs and Ed25519 signatures. The protocol was reimplemented from the vote-sdk source. Curve and hash arithmetic come from [noble](https://github.com/paulmillr/noble-curves).
- **What stays private:** how each person voted. It has no analytics or wallet access, and asks for no email or phone number. Each group sees a different key for the same person, so accounts can't be matched across groups by key. Secret keys stay in the browser. Your own choice is also saved there, so you can look it up; it is never sent, and isn't part of the link that moves an account.
- **Who can see what:** our server stores group names, member names, questions, who voted and the sealed votes. Anyone with a group's link can read these and join. Demo members belong to whoever added them, so that person holds their keys too. Vote servers see your IP address and which Zcash vote you check, as with any website.
- **Who could open a single vote:** all three key holders, if they work together. The server could also try to trick honest holders into opening a small, hand-picked set of votes. Their devices refuse if a vote they know of is missing, if fewer than 3 votes are left, if the vote isn't over, or if the votes changed since they last opened them. See the limitations for what remains.

## 4. Installation

- Prerequisites: Node.js 22 or newer
- Dependencies: installed by npm

```sh
npm install
```

## 5. Running the Project

No configuration is needed. An internet connection is required to load votes.

```sh
npm run dev       # builds, sets up a local database, serves everything on http://localhost:8787
```

To deploy your own copy to Cloudflare (free plan): run `npx wrangler login` and `npx wrangler d1 create sanaq`, and put the new `database_id` in `wrangler.jsonc`. Then run `npm run build`, `npx wrangler d1 migrations apply sanaq --remote` and `npx wrangler deploy`.

## 6. Testing

```sh
npm test
```

The tests use real votes saved in `test/fixtures` and `public/votes`, so they work offline. Expected result: 38 tests pass.

- **Zcash totals:** every real total is confirmed. These are caught: a total changed by the smallest unit, swapped totals, votes invented for an empty option, a hidden total, a forged proof, a validator counted twice, a replaced ciphertext, a replaced vote key, and a signature reused for another vote.
- **Recount:** 3,952 real encrypted votes match the chain's totals. One vote removed, moved or counted twice is caught.
- **Funding rule:** all 37 decisions match the announcement, and the mistake in the first announcement is caught.
- **Group votes:** double votes, outsiders, late joiners, stolen and changed votes, a ballot for two options or none, a removed vote, a dishonest or missing key holder, a changed question, a fake early close, too few votes, and a server that hides votes from key holders.

To test by hand:

1. Open "Grants, Q3 2026" and wait for "All 37 totals are correct".
2. Press "Recount one grant from its encrypted votes", then "Recount the votes".
3. Go to the front page, press "Get started", enter a name and press "Try with demo members". Pick an answer and press Vote. When all six have voted, the poll closes by itself. Press "Open result".

To rebuild the file of encrypted votes from the chain (about 4 minutes):

```sh
node scripts/collect-votes.ts 2cba66eb16c7581a1692cb0b033785da0131059f645a0d2fb4dc2a5131505e01 14
```

## 7. Project Limitations

- **It doesn't prove that every ballot was valid.** The zero-knowledge proof inside each Zcash ballot, which shows the voter really held ZEC, is not checked. That still needs a full node.
- The recount covers one grant. All of Q3 is about 1.1 GB of transactions, too much for a browser. Its file is served by us. The sum and three random votes are checked each time, and anyone can rebuild the file.
- One holder can send many encrypted votes, so 3,952 votes doesn't mean 3,952 people.
- The server could still hide a voter that no key holder's device has seen, or add a made-up member before a vote starts. Both change the lists that everyone sees. A holder who votes protects the others, because their device won't open a set without their own ballot.
- Anyone with a group's link can join, possibly more than once under different names. The member list shows everyone, so a group has to keep its link private.
- Clearing the browser deletes the account unless its link was saved.
- All three key holders are needed. If one disappears, that vote can't be counted. Real Zcash votes avoid this by needing only some of the operators.
- The server could leave out a group vote. The voter's device then says so, as long as they voted from it. Very small or unanimous votes reveal choices through the total itself; the app says so when everyone chose the same.
- The community panels' November 2026 results are copied from Shielded Labs' page. Sanaq checks the coin holders' side only.
- A poll closes early, once everyone has voted, only while the device that started it is open. Otherwise it waits for the deadline.
- A new name is only used in groups joined later.
- There is no limit yet on how many groups one visitor can create.
- Question titles come from the vote servers. They are compared between servers but not proven.
- Pinned keys were read from the organisers' public configuration on 19 December 2026. A new key needs a code update.
- Signatures in the older v1 format are not counted. ZODL's signature on the Q3 2026 grants vote did not verify in any format we tried, so it is not shown; Valar Group's signature on that vote is valid.
- Short question titles and their Russian and Kazakh translations are ours, not official. Open a question to see the original.
- A result shows the leading answer. For grants, both kinds of "Reject" are added together. "Funded" is our reading of the rule, not an official decision.
- The code has not been audited.

## Built with AI

The code, tests, translations and this README were written with Claude Code during Zcash Build Weekend. The fixtures are public data from the vote chain. No work was done before the event.
