// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { DemoPortalProvider } from "./DemoProvider";
import { usePortal } from "../app/portal";
import { currentPeriod, firstUnpaidPeriod, shiftPeriod, summarizeKas } from "../domain/kas";
import { formatMonth, todayISO } from "../domain/format";

function Wrapper({ children }: { children: ReactNode }) {
  return <DemoPortalProvider>{children}</DemoPortalProvider>;
}

function renderPortal() {
  return renderHook(() => usePortal(), { wrapper: Wrapper });
}

function myPayments(
  result: ReturnType<typeof renderPortal>["result"],
) {
  const householdId = result.current.user?.householdId;
  return result.current.kas.filter(
    (transaction) =>
      transaction.category === "Iuran Warga" && transaction.householdId === householdId,
  );
}

describe("smoke alur portal demo", () => {
  it("warga membayar iuran bulan yang belum dibayar", async () => {
    const { result } = renderPortal();
    const periods = [
      currentPeriod(),
      shiftPeriod(currentPeriod(), -1),
      shiftPeriod(currentPeriod(), -2),
      shiftPeriod(currentPeriod(), -3),
    ];
    const period = firstUnpaidPeriod(periods, myPayments(result));
    expect(period).not.toBeNull();
    if (!period) throw new Error("Tidak ada periode yang bisa diuji.");

    await act(async () => {
      await result.current.actions.payKas({ period, method: "transfer" });
    });

    const payment = result.current.kas.find(
      (transaction) =>
        transaction.period === period && transaction.householdId === result.current.user?.householdId,
    );
    expect(payment).toMatchObject({
      status: "menunggu",
      amount: 80_000,
      note: "Dibayar melalui portal",
      description: `Iuran ${formatMonth(period)} Blok C No. 04`,
    });

    await expect(
      act(async () => {
        await result.current.actions.payKas({ period, method: "transfer" });
      }),
    ).rejects.toThrow("menunggu verifikasi");
  });

  it("warga mencatat setoran limbah desimal dan nilainya masuk tabungan", async () => {
    const { result } = renderPortal();
    const before = result.current.deposits.length;

    await act(async () => {
      await result.current.actions.addDeposit({
        date: todayISO(),
        householdId: result.current.user?.householdId,
        minyakMl: 750,
        botolGr: 1_200,
        note: "Botol sudah dicuci",
      });
    });

    expect(result.current.deposits).toHaveLength(before + 1);
    expect(result.current.deposits[0]).toMatchObject({
      householdLabel: "Blok C No. 04",
      minyakMl: 750,
      botolGr: 1_200,
      status: "terverifikasi",
      note: "Botol sudah dicuci",
    });
  });

  it("pengurus memverifikasi pembayaran dan memperbarui catatan", async () => {
    const { result } = renderPortal();
    act(() => result.current.actions.signInAs("admin"));
    const pending = result.current.kas.find((transaction) => transaction.status === "menunggu");
    expect(pending).toBeDefined();
    if (!pending) throw new Error("Tidak ada pembayaran yang menunggu.");
    const saldoBefore = summarizeKas(result.current.kas).saldo;

    await act(async () => {
      await result.current.actions.setKasStatus(pending.id, "terverifikasi");
    });

    const verified = result.current.kas.find((transaction) => transaction.id === pending.id);
    expect(verified).toMatchObject({
      status: "terverifikasi",
      verifiedByName: "Ratna Puspita",
      note: "Dibayar melalui portal, terverifikasi",
    });
    expect(summarizeKas(result.current.kas).saldo).toBe(saldoBefore + pending.amount);
  });

  it("pengurus menolak pembayaran dan memperbarui catatan", async () => {
    const { result } = renderPortal();
    act(() => result.current.actions.signInAs("admin"));
    const pending = result.current.kas.find((transaction) => transaction.status === "menunggu");
    expect(pending).toBeDefined();
    if (!pending) throw new Error("Tidak ada pembayaran yang menunggu.");

    await act(async () => {
      await result.current.actions.setKasStatus(pending.id, "ditolak");
    });

    const rejected = result.current.kas.find((transaction) => transaction.id === pending.id);
    expect(rejected).toMatchObject({
      status: "ditolak",
      note: "Dibayar melalui portal, ditolak",
    });
    expect(rejected?.verifiedByName).toBeUndefined();
  });

  it("pengurus menjual limbah dan hasilnya masuk kas", async () => {
    const { result } = renderPortal();
    act(() => result.current.actions.signInAs("admin"));
    const before = result.current.kas.length;
    const saldoBefore = summarizeKas(result.current.kas).saldo;

    await act(async () => {
      await result.current.actions.recordWasteSale({
        date: todayISO(),
        minyakMl: 10_000,
        botolGr: 0,
        amount: 60_000,
        note: "Pengepul CV Hijau Jaya",
      });
    });

    expect(result.current.kas).toHaveLength(before + 1);
    expect(result.current.kas[0]).toMatchObject({
      category: "Penjualan Limbah",
      description: "Penjualan 10 L minyak",
      amount: 60_000,
      status: "terverifikasi",
      note: "Pengepul CV Hijau Jaya",
    });
    expect(summarizeKas(result.current.kas).saldo).toBe(saldoBefore + 60_000);
  });
});
