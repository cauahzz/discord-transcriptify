export const MAX_STEPS = 100;

export type History<T> = {
  past: readonly T[];
  present: T;
  future: readonly T[];
  /** what the last change was about; another of the same is part of the same step */
  tag?: string;
};

export const startHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

/**
 * Adds a step, or goes on with the last one when both have the same tag.
 * @param tag - of a change that goes on, as someone typing in the same text
 */
export function record<T>(history: History<T>, next: T, tag?: string): History<T> {
  if (next === history.present) return history;
  if (tag !== undefined && tag === history.tag) return { ...history, present: next, future: [] };
  return { past: [...history.past, history.present].slice(-MAX_STEPS), present: next, future: [], tag };
}

export function undo<T>(history: History<T>): History<T> {
  if (history.past.length === 0) return history;
  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  };
}

export function redo<T>(history: History<T>): History<T> {
  if (history.future.length === 0) return history;
  const [present, ...future] = history.future;
  return { past: [...history.past, history.present], present, future };
}

/** Ends the step, so that the next change is another one even if it is about the same. */
export const seal = <T>(history: History<T>): History<T> =>
  history.tag === undefined ? history : { ...history, tag: undefined };
