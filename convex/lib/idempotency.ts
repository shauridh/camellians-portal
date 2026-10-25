import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/**
 * How long a client write key is remembered. The offline queue only holds a
 * mutation until the connection returns, so a week is far more than enough and
 * keeps the table from growing without bound.
 */
const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_KEY_LENGTH = 120;
const PRUNE_BATCH = 25;

function normalize(key: string | undefined): string | null {
  const trimmed = key?.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, MAX_KEY_LENGTH);
}

/**
 * Records the key that identifies one client write and reports whether this
 * call is the one that owns it.
 *
 * A mutation that fails after committing (response lost, tab closed, network
 * dropped) is replayed by the offline queue with the same key. The first call
 * already stored the key, so the retry returns false and the caller skips its
 * insert instead of creating a second row. The claim and the insert share one
 * transaction: if the insert throws, the key disappears with it.
 */
export async function claimWriteKey(
  ctx: MutationCtx,
  userId: Id<"users">,
  action: string,
  key: string | undefined,
): Promise<boolean> {
  const normalized = normalize(key);
  if (!normalized) return true;

  const existing = await ctx.db
    .query("clientWrites")
    .withIndex("by_user_key", (q) => q.eq("userId", userId).eq("key", normalized))
    .unique();
  if (existing) return false;

  await ctx.db.insert("clientWrites", {
    userId,
    key: normalized,
    action,
    at: Date.now(),
  });
  await pruneOldKeys(ctx);
  return true;
}

async function pruneOldKeys(ctx: MutationCtx): Promise<void> {
  const cutoff = Date.now() - RETENTION_MS;
  const stale = await ctx.db
    .query("clientWrites")
    .withIndex("by_at", (q) => q.lt("at", cutoff))
    .take(PRUNE_BATCH);
  for (const row of stale) await ctx.db.delete(row._id);
}
