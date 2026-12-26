export interface HistoryOptions<T> {
  /** Maximum number of undo steps kept. Defaults to 100. */
  limit?: number;
  /** Edits with the same key within this many milliseconds merge into one step. Defaults to 1200 ms. */
  coalesceMs?: number;
  now?: () => number;
  clone?: (value: T) => T;
}

/**
 * Undo/redo history for immutable app snapshots.
 *
 * - Each `record` stores the previous state so `undo` can return to it.
 * - Consecutive edits made with the same key (for example typing in one field)
 *   are merged into one undo step until there is a pause or a different key.
 * - Undo and redo return fresh copies so callers cannot mutate stored history.
 * - Recording a new edit clears the redo steps.
 */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  private current: T;
  private currentKey: string | null = null;
  private lastRecordTime = Number.NEGATIVE_INFINITY;
  private readonly limit: number;
  private readonly coalesceMs: number;
  private readonly now: () => number;
  private readonly clone: (value: T) => T;

  constructor(initial: T, options: HistoryOptions<T> = {}) {
    this.limit = Math.max(1, options.limit ?? 100);
    this.coalesceMs = Math.max(0, options.coalesceMs ?? 1200);
    this.now = options.now ?? (() => Date.now());
    this.clone = options.clone ?? ((value) => structuredClone(value));
    this.current = this.clone(initial);
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get undoDepth(): number {
    return this.past.length;
  }

  get redoDepth(): number {
    return this.future.length;
  }

  /**
   * Record a new state. Pass a coalesce key for typing-style edits so rapid
   * edits in the same field undo together. Returns false if nothing changed.
   */
  record(next: T, coalesceKey?: string | null): boolean {
    const time = this.now();
    const key = typeof coalesceKey === "string" && coalesceKey.length > 0 ? coalesceKey : null;
    const canMerge = key !== null
      && key === this.currentKey
      && this.past.length > 0
      && time - this.lastRecordTime < this.coalesceMs;
    if (canMerge) {
      this.current = this.clone(next);
      this.lastRecordTime = time;
      return true;
    }
    this.future = [];
    this.past.push(this.current);
    if (this.past.length > this.limit) this.past.splice(0, this.past.length - this.limit);
    this.current = this.clone(next);
    this.currentKey = key;
    this.lastRecordTime = time;
    return true;
  }

  /** Return the previous state, or null when there is nothing to undo. */
  undo(): T | null {
    const restored = this.past.pop();
    if (restored === undefined) return null;
    this.future.push(this.current);
    this.current = restored;
    this.currentKey = null;
    this.lastRecordTime = Number.NEGATIVE_INFINITY;
    return this.clone(restored);
  }

  /** Return the undone state again, or null when there is nothing to redo. */
  redo(): T | null {
    const restored = this.future.pop();
    if (restored === undefined) return null;
    this.past.push(this.current);
    this.current = restored;
    this.currentKey = null;
    this.lastRecordTime = Number.NEGATIVE_INFINITY;
    return this.clone(restored);
  }

  /** Start a fresh history, for example after opening a different project. */
  reset(initial: T): void {
    this.past = [];
    this.future = [];
    this.current = this.clone(initial);
    this.currentKey = null;
    this.lastRecordTime = Number.NEGATIVE_INFINITY;
  }

  /** Update the current baseline without adding a history step (for metadata-only changes). */
  replaceCurrent(state: T): void {
    this.current = this.clone(state);
    this.currentKey = null;
    this.lastRecordTime = Number.NEGATIVE_INFINITY;
  }
}
