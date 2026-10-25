export const SESSION_ENDED_NOTICE = "Sesi Anda berakhir. Masuk lagi untuk melanjutkan.";

let signOutRequested = false;

/** Set right before an explicit sign-out so the login screen does not claim the session expired. */
export function markSignOutRequested(): void {
  signOutRequested = true;
}

export function consumeSignOutRequested(): boolean {
  const requested = signOutRequested;
  signOutRequested = false;
  return requested;
}

/**
 * True only when the portal was signed in earlier in this page load and the
 * session is now gone without the user pressing "Keluar".
 */
export function shouldAnnounceSessionEnd({
  wasAuthenticated,
  isAuthenticated,
  signedOutByUser,
}: {
  wasAuthenticated: boolean;
  isAuthenticated: boolean;
  signedOutByUser: boolean;
}): boolean {
  return wasAuthenticated && !isAuthenticated && !signedOutByUser;
}
