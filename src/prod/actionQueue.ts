import type { PortalActions } from "../app/portal";
import { cleanErrorMessage } from "../domain/errors";
import { assertOnline } from "./offlineGuard";
import { enqueueWrite, isNetworkError, makeWriteKey } from "./writeQueue";

/**
 * Actions that must never be queued: they either change the session or carry a
 * credential that should not be written to localStorage.
 */
export const NEVER_QUEUED = new Set(["signOut", "signInAs", "changePassword"]);

/**
 * Wraps production actions so a dropped connection does not throw away an edit.
 *
 * Every call gets an idempotency key before it is sent; if the call fails for
 * network reasons the same key goes into the queue, so replaying it cannot
 * create a second row on the server. Business errors still reach the form.
 */
export function queueFailedWrites(actions: PortalActions): PortalActions {
  const entries = Object.entries(actions).map(([name, value]) => {
    if (typeof value !== "function") return [name, value];
    const call = value as (...args: unknown[]) => unknown;
    const wrapped = (...args: unknown[]) => {
      const clientKey = makeWriteKey();
      const handleFailure = (error: unknown) => {
        // A dropped connection is not a failed edit: keep the mutation on the
        // device and replay it once the browser is online again.
        if (!NEVER_QUEUED.has(name) && isNetworkError(error)) {
          enqueueWrite(name, args, clientKey);
          return undefined;
        }
        throw new Error(cleanErrorMessage(error));
      };
      try {
        assertOnline();
        const result = call(...args, clientKey);
        if (result instanceof Promise) return result.catch(handleFailure);
        return result;
      } catch (error) {
        return handleFailure(error);
      }
    };
    return [name, wrapped];
  });
  return Object.fromEntries(entries) as PortalActions;
}
