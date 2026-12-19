# Sanaq

An app for secret votes that anyone can check: your group's, and Zcash's own. *Sanaq* (санақ) means "count" in Kazakh.

**Live app:** https://sanaq.sanaq.workers.dev

Category: Governance & Coordination

## 1. Team

- Name: TODO
- Role: TODO

## 2. Project Description

**Problem.** Groups either vote in the open, where people feel pressure, or in secret, where they have to trust whoever counts. Zcash has the same problem at scale: in Q3 2026, ZEC holders voted in secret on 37 grants asking for $9,014,383. The [official tally check](https://tally.valargroup.org) needs a full node with a recommended 120 GB of storage, so most people simply trust the published numbers.

**Who it's for.** Communities, clubs and teams that need an honest secret vote, and anyone who wants to check a Zcash vote. In English, Russian and Kazakh.

**The app.**

- **Account:** type a name. The secret key is made on your device. A private link moves the account to another device.
- **Groups:** create one and share its invite link or QR code.
- **Votes:** a question, 2 to 5 options, a deadline, and three members who open the result (the key holders). Members see who has voted, never what they chose. The front page lists every vote in your groups, with the ones waiting for you first.
- **Counting:** encrypted votes are added up without being opened. The total opens only after all three key holders press "Open result". Every member's device then recounts the vote itself.
- **Zcash votes:** Zcash's real coinholder votes, running and finished. Opening a finished one checks every total in your browser; each question expands to show the full result.

To try it alone, create a group and press "Add demo members". They run in your browser, vote at random and are always labelled "demo".

**Checking a real vote.** The browser:

1. Checks that the vote's encryption key was signed by a known organisation. The public keys of Valar Group, Project Tachyon, ZODL and Shielded Labs are pinned in the code.
2. Derives each validator's public key from the published key setup, and checks each validator's proof that it decrypted honestly.
3. Combines the decryption shares and compares the outcome with the published total.
4. Asks every public vote server for the same result and reports any difference.

**How a group vote is checked.** Every member, vote, ballot and opening step is signed, and a vote's id is a fingerprint of its question, options, deadline and keys. Each device checks that every ballot comes from a member, counts once and picks exactly one option, then checks each key holder's proof. The server is only a notice board.

## 3. Zcash Integration

- **Contribution:** a light, independent verifier for [Zcash's coinholder voting chain](https://github.com/valargroup/vote-sdk). It uses live data and real votes. It sends no ZEC. Group votes reuse the same encryption and checking code, but run on our server, not on the Zcash network.
- **Cryptography:** threshold ElGamal on the Pallas curve with Orchard's SpendAuthG base point, Feldman commitments, Chaum-Pedersen proofs and Ed25519 signatures. The protocol was reimplemented from the vote-sdk source. Curve and hash arithmetic come from [noble](https://github.com/paulmillr/noble-curves).
- **What stays private:** how each person voted. It has no analytics or wallet access, and asks for no email or phone number. Each group sees a different key for the same person, so accounts can't be matched across groups by key. Secret keys stay in the browser.
- **Who can see what:** our server stores group names, member names, questions, who voted and the sealed votes. Anyone with a group's link can read these and join. A single vote can be opened only if **all three key holders work together**. Demo members belong to whoever added them, so that person holds their keys too. Vote servers see your IP address and which Zcash vote you check, as with any website.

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

The tests use two real votes saved in `test/fixtures`, so they work offline. Expected result: 25 tests pass. They confirm every real total, and check that these are caught: a total changed by the smallest unit, swapped totals, votes invented for an empty option, a hidden total, a forged proof, a validator counted twice, a replaced ciphertext, a replaced vote key, and a signature reused for another vote. For group votes they also cover double votes, outsiders, stolen and changed votes, a ballot for two options or none, a removed vote, a dishonest or missing key holder, a changed question, and opening a vote with too few keys.

To test by hand, open "Zcash votes", choose "Grants, Q3 2026" and wait for "All 37 totals are correct". Next, create a group, add demo members, start a vote and cast yours. When everyone has voted, press "Close vote", then "Open result".

## 7. Project Limitations

- **It doesn't prove that every ballot was valid or included.** It proves that the encrypted totals were opened correctly. Checking each ballot still needs a full node.
- Anyone with a group's link can join, possibly more than once under different names. The member list shows everyone, so a group has to keep its link private.
- Clearing the browser deletes the account unless its link was saved.
- All three key holders are needed. If one disappears, that vote can't be counted. Real Zcash votes avoid this by needing only some of the operators.
- The server could leave out a group vote. The affected voter would see that their vote is missing. Very small or unanimous votes reveal choices through the total itself.
- There is no limit yet on how many groups one visitor can create.
- Question titles come from the vote servers. They are compared between servers but not proven.
- Pinned keys were read from the organisers' public configuration on 19 December 2026. A new key needs a code update.
- Signatures in the older v1 format are not counted. ZODL's signature on the Q3 2026 grants vote did not verify in any format we tried, so it is not shown; Valar Group's signature on that vote is valid.
- Short question titles and their Russian and Kazakh translations are ours, not official. Open a question to see the original.
- A result shows the leading answer. For grants, both kinds of "Reject" are added together. It doesn't decide whether a grant is funded.
- The code has not been audited.

## Built with AI

The code, tests, translations and this README were written with Claude Code during Zcash Build Weekend. The fixtures are public data from the vote chain. No work was done before the event.
