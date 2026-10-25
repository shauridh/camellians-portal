import type { Poll } from "../types";

export interface PollTally {
  total: number;
  counts: Record<string, number>;
  shares: Record<string, number>;
  leadingOptionId: string | null;
  tie: boolean;
}

export function tallyPoll(poll: Poll): PollTally {
  const counts: Record<string, number> = {};
  for (const option of poll.options) counts[option.id] = 0;
  let total = 0;
  for (const vote of poll.votes) {
    if (!(vote.optionId in counts)) continue;
    counts[vote.optionId] += 1;
    total += 1;
  }
  const shares: Record<string, number> = {};
  for (const option of poll.options) {
    shares[option.id] = total > 0 ? counts[option.id] / total : 0;
  }
  let leadingOptionId: string | null = null;
  let max = -1;
  let tie = false;
  for (const option of poll.options) {
    const count = counts[option.id];
    if (count > max) {
      max = count;
      leadingOptionId = option.id;
      tie = false;
    } else if (count === max && max > 0) {
      tie = true;
    }
  }
  return { total, counts, shares, leadingOptionId, tie };
}

export function voteOf(poll: Poll, userId: string | undefined) {
  if (!userId) return undefined;
  return poll.votes.find((vote) => vote.userId === userId);
}

export function isPollOpen(poll: Poll, now = Date.now()): boolean {
  if (poll.status !== "aktif") return false;
  if (!poll.closesAt) return true;
  const closes = new Date(poll.closesAt).getTime();
  return Number.isNaN(closes) ? true : closes > now;
}

export function canVote(poll: Poll, userId: string | undefined, now = Date.now()): boolean {
  return Boolean(userId) && isPollOpen(poll, now) && !voteOf(poll, userId);
}

export function pollStatusLabel(poll: Poll, now = Date.now()): "Aktif" | "Selesai" {
  return isPollOpen(poll, now) ? "Aktif" : "Selesai";
}
