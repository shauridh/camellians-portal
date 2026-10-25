// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { queueFailedWrites } from "./actionQueue";
import { clearWriteQueue, flushWrites, getWriteTasks, setWriteRunner } from "./writeQueue";
import type { PortalActions } from "../app/portal";

function actions(overrides: Partial<PortalActions>): PortalActions {
  return {
    signInAs: () => undefined,
    signOut: () => undefined,
    updateProfile: async () => undefined,
    changePassword: async () => undefined,
    addAdmin: async () => undefined,
    saveSettings: async () => undefined,
    saveHousehold: async () => undefined,
    deleteHousehold: async () => undefined,
    claimHousehold: async () => undefined,
    reviewClaim: async () => undefined,
    saveFamily: async () => undefined,
    saveVehicles: async () => undefined,
    addKas: async () => undefined,
    deleteKas: async () => undefined,
    payKas: async () => undefined,
    setKasStatus: async () => undefined,
    addDeposit: async () => undefined,
    recordWasteSale: async () => undefined,
    savePost: async () => undefined,
    deletePost: async () => undefined,
    saveAgenda: async () => undefined,
    deleteAgenda: async () => undefined,
    setRsvp: async () => undefined,
    saveGallery: async () => undefined,
    deleteGallery: async () => undefined,
    createPoll: async () => undefined,
    votePoll: async () => undefined,
    setPollStatus: async () => undefined,
    deletePoll: async () => undefined,
    ...overrides,
  } as PortalActions;
}

beforeEach(() => {
  clearWriteQueue();
  setWriteRunner(null);
  window.localStorage.clear();
});

describe("queued production actions", () => {
  it("sends an idempotency key with the first attempt and keeps it for the replay", async () => {
    const seen: string[] = [];
    const wrapped = queueFailedWrites(
      actions({
        addKas: async (_input, clientKey?: string) => {
          seen.push(clientKey ?? "");
          throw new TypeError("Failed to fetch");
        },
      }),
    );

    await wrapped.addKas({
      date: "2026-10-01",
      kind: "masuk",
      category: "Donasi",
      description: "Donasi warga",
      amount: 25_000,
    });

    const [task] = getWriteTasks();
    expect(task.action).toBe("addKas");
    expect(task.key).toBeTruthy();
    expect(seen).toEqual([task.key]);

    const replay: { action: string; key: string }[] = [];
    setWriteRunner(async (action, _args, key) => {
      replay.push({ action, key });
    });
    await flushWrites();

    expect(replay).toEqual([{ action: "addKas", key: task.key }]);
    expect(getWriteTasks()).toHaveLength(0);
  });

  it("still surfaces business errors instead of queueing them", async () => {
    const wrapped = queueFailedWrites(
      actions({
        payKas: async () => {
          throw new Error("Iuran bulan ini sudah tercatat lunas.");
        },
      }),
    );

    await expect(wrapped.payKas({ period: "2026-10", method: "tunai" })).rejects.toThrow(
      "Iuran bulan ini sudah tercatat lunas.",
    );
    expect(getWriteTasks()).toHaveLength(0);
  });

  it("never queues a session action that carries a credential", async () => {
    const wrapped = queueFailedWrites(
      actions({
        changePassword: async () => {
          throw new TypeError("Failed to fetch");
        },
      }),
    );

    await expect(wrapped.changePassword("lama1234", "baru1234")).rejects.toThrow();
    expect(getWriteTasks()).toHaveLength(0);
  });

  it("queues an offline call before it ever reaches the network", async () => {
    const call = vi.fn(async () => undefined);
    const wrapped = queueFailedWrites(actions({ addDeposit: call }));
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);

    try {
      await wrapped.addDeposit({
        date: "2026-10-01",
        minyakMl: 750,
        botolGr: 0,
      });
      await waitFor(() => expect(getWriteTasks()).toHaveLength(1));
      expect(call).not.toHaveBeenCalled();
      expect(getWriteTasks()[0].key).toBeTruthy();
    } finally {
      online.mockRestore();
    }
  });
});
