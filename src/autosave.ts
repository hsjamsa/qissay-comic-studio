export type AutosaveStatus = "off" | "saved" | "saving" | "error";

export type AutosaveOutcome = { ok: true } | { ok: false; message: string };

export interface AutosaveOptions<T> {
  write: (snapshot: T, path: string) => Promise<AutosaveOutcome>;
  onStatus?: (status: AutosaveStatus, message: string) => void;
  /** Debounce before writing the latest change. Defaults to 800 ms. */
  delayMs?: number;
  setTimer?: (callback: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

const FALLBACK_ERROR = "The project file could not be saved.";

/**
 * Debounced, serialized autosave to one project file.
 *
 * - Stays "off" until a file has been saved or opened (`saveTo` / `loadSaved`).
 * - Rapid edits are coalesced; only the latest snapshot is written after the delay.
 * - Writes run one at a time so an older snapshot can never overwrite a newer one.
 * - A failed write keeps the changes marked as unsaved so the next edit, manual
 *   save, or close attempt tries again.
 */
export class Autosave<T> {
  private readonly write: AutosaveOptions<T>["write"];
  private readonly onStatus?: AutosaveOptions<T>["onStatus"];
  private readonly delayMs: number;
  private readonly setTimer: (callback: () => void, ms: number) => unknown;
  private readonly clearTimer: (handle: unknown) => void;

  private path: string | null = null;
  private latest: T | null = null;
  private saved: T | null = null;
  private timer: unknown = null;
  /** Bumped whenever the target file changes, so stale queued writes are ignored. */
  private epoch = 0;
  private tail: Promise<void> = Promise.resolve();
  private status: AutosaveStatus = "off";
  private message = "";

  constructor(options: AutosaveOptions<T>) {
    this.write = options.write;
    this.onStatus = options.onStatus;
    this.delayMs = options.delayMs ?? 800;
    this.setTimer = options.setTimer ?? ((callback, ms) => globalThis.setTimeout(callback, ms));
    this.clearTimer = options.clearTimer ?? ((handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>));
  }

  get statusValue(): AutosaveStatus {
    return this.status;
  }

  get statusMessage(): string {
    return this.message;
  }

  /** The file autosave writes to, or null if no file has been chosen yet. */
  get targetPath(): string | null {
    return this.path;
  }

  hasTarget(): boolean {
    return this.path !== null;
  }

  hasUnsavedChanges(): boolean {
    return this.latest !== this.saved;
  }

  /** Marks a file's contents as the clean baseline after opening it. Writes nothing. */
  loadSaved(path: string, snapshot: T): void {
    this.epoch += 1;
    this.clearPendingTimer();
    this.path = path;
    this.latest = snapshot;
    this.saved = snapshot;
    this.setStatus("saved");
  }

  /** Records the latest project state. Schedules a debounced write when a file is set. */
  notify(snapshot: T): void {
    this.latest = snapshot;
    if (!this.path) {
      this.setStatus("off");
      return;
    }
    if (snapshot === this.saved) {
      this.clearPendingTimer();
      this.setStatus("saved");
      return;
    }
    this.setStatus("saving");
    this.schedule();
  }

  /** Explicit Save / Save as. Switches the target file and writes immediately. */
  saveTo(path: string, snapshot: T): Promise<AutosaveOutcome> {
    this.epoch += 1;
    this.clearPendingTimer();
    this.path = path;
    this.latest = snapshot;
    // Force a write even if the contents match what autosave last wrote (for example Save as).
    this.saved = null;
    return this.enqueue(this.epoch);
  }

  /** Writes any pending change now; used before closing the app. */
  async flush(): Promise<AutosaveOutcome> {
    this.clearPendingTimer();
    if (!this.path) return { ok: true };
    await this.tail;
    if (this.latest === this.saved) return { ok: true };
    return this.enqueue(this.epoch);
  }

  private schedule(): void {
    this.clearPendingTimer();
    this.timer = this.setTimer(() => {
      this.timer = null;
      void this.enqueue(this.epoch);
    }, this.delayMs);
  }

  private clearPendingTimer(): void {
    if (this.timer === null) return;
    this.clearTimer(this.timer);
    this.timer = null;
  }

  private enqueue(epoch: number): Promise<AutosaveOutcome> {
    return new Promise<AutosaveOutcome>((resolve) => {
      this.tail = this.tail
        .then(async () => {
          if (epoch !== this.epoch) {
            resolve({ ok: true });
            return;
          }
          resolve(await this.drain(epoch));
        })
        .catch(() => {
          if (epoch === this.epoch) this.setStatus("error", FALLBACK_ERROR);
          resolve({ ok: false, message: FALLBACK_ERROR });
        });
    });
  }

  private async drain(epoch: number): Promise<AutosaveOutcome> {
    while (epoch === this.epoch && this.path !== null && this.latest !== null && this.latest !== this.saved) {
      const snapshot = this.latest;
      const target = this.path;
      this.setStatus("saving");
      let result: AutosaveOutcome;
      try {
        result = await this.write(snapshot, target);
      } catch {
        result = { ok: false, message: FALLBACK_ERROR };
      }
      // The file was opened or switched while this write was in flight; its result is stale.
      if (epoch !== this.epoch) return { ok: true };
      if (!result.ok) {
        this.setStatus("error", result.message || FALLBACK_ERROR);
        return result;
      }
      this.saved = snapshot;
    }
    if (epoch === this.epoch) {
      if (this.path === null) this.setStatus("off");
      else if (this.latest === this.saved) this.setStatus("saved");
    }
    return { ok: true };
  }

  private setStatus(status: AutosaveStatus, message = ""): void {
    if (this.status === status && this.message === message) return;
    this.status = status;
    this.message = message;
    this.onStatus?.(status, message);
  }
}
