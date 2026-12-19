import { checkProposal, validatorKeys, type VoteData } from './verify'

self.onmessage = ({ data: { vote, ids } }: MessageEvent<{ vote: VoteData; ids: number[] }>) => {
  try {
    const keys = validatorKeys(vote.round)
    for (const id of ids) self.postMessage(checkProposal(vote, id, keys))
  } catch {
    for (const id of ids) self.postMessage({ id, ok: false, options: [] })
  }
}
