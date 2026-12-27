import type { BoardDocument } from '../types/board';

export interface HistoryState {
  past: BoardDocument[];
  present: BoardDocument;
  future: BoardDocument[];
}

const MAX_HISTORY_STEPS = 80;

export function createHistory(initial: BoardDocument): HistoryState {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushHistory(state: HistoryState, next: BoardDocument): HistoryState {
  if (next === state.present) return state;
  const past = state.past.length >= MAX_HISTORY_STEPS
    ? state.past.slice(state.past.length - MAX_HISTORY_STEPS + 1).concat([state.present])
    : state.past.concat([state.present]);
  return {
    past,
    present: next,
    future: [],
  };
}

/** Replace present without creating a new undo snapshot (used for live dragging before commit) */
export function replacePresent(state: HistoryState, next: BoardDocument): HistoryState {
  return {
    past: state.past,
    present: next,
    future: state.future,
  };
}

export function undoHistory(state: HistoryState): HistoryState {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future].slice(0, MAX_HISTORY_STEPS),
  };
}

export function redoHistory(state: HistoryState): HistoryState {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: state.past.concat([state.present]).slice(-MAX_HISTORY_STEPS),
    present: next,
    future: state.future.slice(1),
  };
}

export function canUndo(state: HistoryState): boolean {
  return state.past.length > 0;
}

export function canRedo(state: HistoryState): boolean {
  return state.future.length > 0;
}
