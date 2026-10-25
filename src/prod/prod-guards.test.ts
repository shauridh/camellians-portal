import { describe, expect, it } from "vitest";
import { OFFLINE_MESSAGE, assertOnline } from "./offlineGuard";
import {
  consumeSignOutRequested,
  markSignOutRequested,
  shouldAnnounceSessionEnd,
} from "./session";

describe("assertOnline", () => {
  it("lets a mutation through while the browser is online", () => {
    expect(() => assertOnline(true)).not.toThrow();
  });

  it("rejects with an offline message instead of a network error", () => {
    expect(() => assertOnline(false)).toThrow(OFFLINE_MESSAGE);
    expect(OFFLINE_MESSAGE).toBe(
      "Tidak ada koneksi internet. Perubahan belum terkirim — coba lagi setelah terhubung.",
    );
  });
});

describe("shouldAnnounceSessionEnd", () => {
  it("announces a session that disappears without a sign-out", () => {
    expect(
      shouldAnnounceSessionEnd({
        wasAuthenticated: true,
        isAuthenticated: false,
        signedOutByUser: false,
      }),
    ).toBe(true);
  });

  it("stays quiet when the person pressed Keluar", () => {
    expect(
      shouldAnnounceSessionEnd({
        wasAuthenticated: true,
        isAuthenticated: false,
        signedOutByUser: true,
      }),
    ).toBe(false);
  });

  it("stays quiet on a first visit and while still signed in", () => {
    expect(
      shouldAnnounceSessionEnd({
        wasAuthenticated: false,
        isAuthenticated: false,
        signedOutByUser: false,
      }),
    ).toBe(false);
    expect(
      shouldAnnounceSessionEnd({
        wasAuthenticated: true,
        isAuthenticated: true,
        signedOutByUser: false,
      }),
    ).toBe(false);
  });
});

describe("sign-out marker", () => {
  it("is consumed once so a later expiry is announced again", () => {
    markSignOutRequested();
    expect(consumeSignOutRequested()).toBe(true);
    expect(consumeSignOutRequested()).toBe(false);
  });
});
