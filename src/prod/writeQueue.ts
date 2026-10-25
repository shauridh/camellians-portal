/**
 * Write queue for production mutations that fail because the connection dropped.
 *
 * Only network failures are queued: a validation or permission error must reach
 * the form so the person can fix the input. Tasks are plain JSON (every action
 * input is strings/numbers), stored in localStorage so a reload does not lose
 * them, and replayed in order once the browser reports a connection again.
 */
export type WriteTask = {
  id: string;
  /** Key in PortalActions, e.g. "addKas". */
  action: string;
  args: unknown[];
  /**
   * Idempotency key for this write. It is created before the first attempt, so
   * the replay that follows a lost response carries the same key and the server
   * can tell it apart from a genuinely new write.
   */
  key: string;
  at: number;
};

export type WriteRunner = (action: string, args: unknown[], key: string) => Promise<void>;

const STORAGE_KEY = "camellians.write-queue.v1";

/** A random key the server remembers; falls back for environments without crypto. */
export function makeWriteKey(): string {
  const cryptoApi = typeof globalThis.crypto === "undefined" ? undefined : globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === "function") return cryptoApi.randomUUID();
  return `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function loadTasks(): WriteTask[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Omit<WriteTask, "key"> & { key?: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as WriteTask).id === "string" &&
          typeof (item as WriteTask).action === "string" &&
          Array.isArray((item as WriteTask).args),
      )
      // Tasks written before keys existed get one now; their replay is still
      // exactly one send, and anything after this version is protected.
      .map((item) => ({ ...item, key: item.key || makeWriteKey() }));
  } catch {
    return [];
  }
}

let tasks: WriteTask[] = loadTasks();
let runner: WriteRunner | null = null;
let flushing = false;
const listeners = new Set<() => void>();
let sequence = 0;

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    if (tasks.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // A full or blocked storage must not break the mutation itself.
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribeWrites(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getWriteTasks(): WriteTask[] {
  return tasks;
}

export function hasWriteRunner(): boolean {
  return runner !== null;
}

/** The provider registers the raw (unwrapped) actions here so a replay goes to the server. */
export function setWriteRunner(next: WriteRunner | null): void {
  runner = next;
  emit();
}

export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return /failed to fetch|networkerror|network error|fetch failed|load failed|err_internet|offline/i.test(
    message,
  );
}

/** Queues one failed mutation. Returns the stored task so callers can report the count. */
export function enqueueWrite(
  action: string,
  args: unknown[],
  key: string = makeWriteKey(),
): WriteTask {
  sequence += 1;
  const task: WriteTask = {
    id: `${Date.now().toString(36)}-${sequence}`,
    action,
    args,
    key,
    at: Date.now(),
  };
  tasks = [...tasks, task];
  persist();
  emit();
  return task;
}

/**
 * Replays queued tasks in order. Stops at the first network failure (keeping it
 * and everything after it), drops tasks the server rejects for another reason,
 * and reports both counts.
 */
export async function flushWrites(): Promise<{ sent: number; failed: number }> {
  if (flushing || !runner) return { sent: 0, failed: 0 };
  flushing = true;
  const send = runner;
  let sent = 0;
  let failed = 0;
  try {
    while (tasks.length > 0) {
      const task = tasks[0];
      try {
        await send(task.action, task.args, task.key);
        tasks = tasks.slice(1);
        sent += 1;
      } catch (error) {
        if (isNetworkError(error)) break;
        tasks = tasks.slice(1);
        failed += 1;
      }
      persist();
      emit();
    }
  } finally {
    flushing = false;
  }
  persist();
  emit();
  return { sent, failed };
}

/** Test helper; also used when someone explicitly discards the queue. */
export function clearWriteQueue(): void {
  tasks = [];
  persist();
  emit();
}
