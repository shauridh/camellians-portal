// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearWriteQueue,
  enqueueWrite,
  flushWrites,
  getWriteTasks,
  isNetworkError,
  setWriteRunner,
} from "./writeQueue";

const STORAGE_KEY = "camellians.write-queue.v1";

beforeEach(() => {
  clearWriteQueue();
  setWriteRunner(null);
  window.localStorage.clear();
});

describe("isNetworkError", () => {
  it("recognises browser fetch failures", () => {
    expect(isNetworkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isNetworkError(new Error("NetworkError when attempting to fetch resource."))).toBe(true);
    expect(isNetworkError("Load failed")).toBe(true);
  });

  it("leaves business errors alone", () => {
    expect(isNetworkError(new Error("Iuran Juni sudah tercatat."))).toBe(false);
    expect(isNetworkError(new Error("Anda hanya dapat mencatat untuk rumah sendiri."))).toBe(false);
  });
});

describe("write queue", () => {
  it("keeps tasks in localStorage so a reload does not lose them", () => {
    enqueueWrite("addKas", [{ amount: 5000 }]);
    enqueueWrite("payKas", [{ period: "2026-10" }]);

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown[];
    expect(stored).toHaveLength(2);
    expect(getWriteTasks().map((task) => task.action)).toEqual(["addKas", "payKas"]);
  });

  it("replays in order and empties the queue on success", async () => {
    const calls: string[] = [];
    setWriteRunner(async (action) => {
      calls.push(action);
    });
    enqueueWrite("addKas", [{ amount: 1 }]);
    enqueueWrite("payKas", [{ period: "2026-10" }]);

    await expect(flushWrites()).resolves.toEqual({ sent: 2, failed: 0 });
    expect(calls).toEqual(["addKas", "payKas"]);
    expect(getWriteTasks()).toHaveLength(0);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("stops at a dropped connection and keeps the rest for later", async () => {
    const runner = vi
      .fn<(action: string, args: unknown[], key: string) => Promise<void>>()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    setWriteRunner(runner);
    enqueueWrite("addKas", [{}]);
    enqueueWrite("payKas", [{}]);
    enqueueWrite("votePoll", [{}]);

    await expect(flushWrites()).resolves.toEqual({ sent: 1, failed: 0 });
    expect(getWriteTasks().map((task) => task.action)).toEqual(["payKas", "votePoll"]);
  });

  it("drops a task the server rejects for a business reason", async () => {
    setWriteRunner(async () => {
      throw new Error("Iuran periode ini sudah tercatat.");
    });
    enqueueWrite("payKas", [{ period: "2026-10" }]);

    await expect(flushWrites()).resolves.toEqual({ sent: 0, failed: 1 });
    expect(getWriteTasks()).toHaveLength(0);
  });

  it("replays each task with the key it was first sent with", async () => {
    const keys: string[] = [];
    setWriteRunner(async (_action, _args, key) => {
      keys.push(key);
    });
    enqueueWrite("addKas", [{}], "key-satu");
    enqueueWrite("addDeposit", [{}], "key-dua");

    await flushWrites();

    expect(keys).toEqual(["key-satu", "key-dua"]);
  });

  it("gives a key to tasks stored before keys existed", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: "lama", action: "addKas", args: [{}], at: 1 }]),
    );
    vi.resetModules();
    const reloaded = await import("./writeQueue");

    const [task] = reloaded.getWriteTasks();
    expect(task.id).toBe("lama");
    expect(task.key).toMatch(/\S/);
  });

  it("does nothing without a runner so preview mode never fakes a replay", async () => {
    enqueueWrite("addKas", [{}]);
    await expect(flushWrites()).resolves.toEqual({ sent: 0, failed: 0 });
    expect(getWriteTasks()).toHaveLength(1);
  });
});
