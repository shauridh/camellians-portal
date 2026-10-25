import { describe, expect, it } from "vitest";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { claimWriteKey } from "./idempotency";

type Row = {
  _id: string;
  userId: string;
  key: string;
  action: string;
  at: number;
};

type Filter = { field: keyof Row; op: "eq" | "lt"; value: string | number };

function matches(row: Row, filters: Filter[]): boolean {
  return filters.every((filter) =>
    filter.op === "eq" ? row[filter.field] === filter.value : row[filter.field] < filter.value,
  );
}

function fakeCtx(rows: Row[]) {
  let sequence = 0;
  const chain = (filters: Filter[] = []) => ({
    filters,
    eq(field: keyof Row, value: string | number) {
      return chain([...filters, { field, op: "eq", value }]);
    },
    lt(field: keyof Row, value: string | number) {
      return chain([...filters, { field, op: "lt", value }]);
    },
  });

  const db = {
    query() {
      return {
        withIndex(
          _name: string,
          build: (query: ReturnType<typeof chain>) => ReturnType<typeof chain>,
        ) {
          const selected = build(chain());
          return {
            unique: async () => rows.find((row) => matches(row, selected.filters)) ?? null,
            take: async (limit: number) =>
              rows.filter((row) => matches(row, selected.filters)).slice(0, limit),
          };
        },
      };
    },
    insert: async (_table: string, doc: Omit<Row, "_id">) => {
      sequence += 1;
      const row = { _id: `row${sequence}`, ...doc } as Row;
      rows.push(row);
      return row._id;
    },
    delete: async (id: string) => {
      const index = rows.findIndex((row) => row._id === id);
      if (index >= 0) rows.splice(index, 1);
    },
  };

  return { ctx: { db } as unknown as MutationCtx, rows };
}

const USER = "user-1" as Id<"users">;
const OTHER = "user-2" as Id<"users">;

describe("claimWriteKey", () => {
  it("accepts the first write and rejects a replay with the same key", async () => {
    const { ctx, rows } = fakeCtx([]);

    await expect(claimWriteKey(ctx, USER, "kas.create", "abc")).resolves.toBe(true);
    await expect(claimWriteKey(ctx, USER, "kas.create", "abc")).resolves.toBe(false);
    expect(rows).toHaveLength(1);
  });

  it("scopes keys to the account and normalises whitespace", async () => {
    const { ctx } = fakeCtx([]);

    await expect(claimWriteKey(ctx, USER, "addDeposit", "  kunci-1 ")).resolves.toBe(true);
    await expect(claimWriteKey(ctx, USER, "addDeposit", "kunci-1")).resolves.toBe(false);
    await expect(claimWriteKey(ctx, OTHER, "addDeposit", "kunci-1")).resolves.toBe(true);
  });

  it("treats a missing key as a normal write and records nothing", async () => {
    const { ctx, rows } = fakeCtx([]);

    await expect(claimWriteKey(ctx, USER, "addKas", undefined)).resolves.toBe(true);
    await expect(claimWriteKey(ctx, USER, "addKas", "   ")).resolves.toBe(true);
    expect(rows).toHaveLength(0);
  });

  it("prunes keys older than the retention window", async () => {
    const old = Date.now() - 8 * 24 * 60 * 60 * 1000;
    const { ctx, rows } = fakeCtx([
      { _id: "old", userId: USER, key: "usang", action: "kas.create", at: old },
    ]);

    await claimWriteKey(ctx, USER, "kas.create", "baru");

    expect(rows).toHaveLength(1);
    expect(rows[0].key).toBe("baru");
  });
});
