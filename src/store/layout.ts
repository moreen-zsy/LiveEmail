import { create } from "zustand";

export const LIST_DEFAULT = 392;
export const LIST_MIN = 260;
export const LIST_MAX = 640;
export const READER_MIN = 320;
export const BODY_LIMIT = 860;
export const SPLITTER_WIDTH = 12;

const WIDTH_KEY = "liveemail.mailListWidth";
const MODE_KEY = "liveemail.readerWidthMode";

export type ReaderWidthMode = "limited" | "full";

function readStoredWidth(): number {
  try {
    const raw = Number(window.localStorage.getItem(WIDTH_KEY));
    if (Number.isFinite(raw) && raw >= LIST_MIN && raw <= LIST_MAX) {
      return Math.round(raw);
    }
  } catch {
    // localStorage 不可用时使用默认值
  }
  return LIST_DEFAULT;
}

function readStoredMode(): ReaderWidthMode {
  try {
    return window.localStorage.getItem(MODE_KEY) === "full" ? "full" : "limited";
  } catch {
    return "limited";
  }
}

export function clampListWidth(width: number, max: number): number {
  const upper = Math.max(LIST_MIN, Math.min(LIST_MAX, max));
  return Math.round(Math.min(upper, Math.max(LIST_MIN, width)));
}

/** 根据主区域可用宽度计算列表能占的最大宽度，保证阅读区不小于 READER_MIN */
export function maxListWidthFor(mainWidth: number): number {
  if (!mainWidth) return LIST_MAX;
  return Math.max(
    LIST_MIN,
    Math.min(LIST_MAX, mainWidth - SPLITTER_WIDTH - READER_MIN),
  );
}

interface LayoutState {
  mailListWidth: number;
  readerWidthMode: ReaderWidthMode;
  setMailListWidth: (width: number) => void;
  setReaderWidthMode: (mode: ReaderWidthMode) => void;
  resetLayout: () => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  mailListWidth: readStoredWidth(),
  readerWidthMode: readStoredMode(),

  setMailListWidth: (width) => {
    const next = clampListWidth(width, LIST_MAX);
    try {
      window.localStorage.setItem(WIDTH_KEY, String(next));
    } catch {
      // 忽略持久化失败
    }
    set({ mailListWidth: next });
  },

  setReaderWidthMode: (readerWidthMode) => {
    try {
      window.localStorage.setItem(MODE_KEY, readerWidthMode);
    } catch {
      // 忽略持久化失败
    }
    set({ readerWidthMode });
  },

  resetLayout: () => {
    try {
      window.localStorage.removeItem(WIDTH_KEY);
      window.localStorage.removeItem(MODE_KEY);
    } catch {
      // 忽略持久化失败
    }
    set({ mailListWidth: LIST_DEFAULT, readerWidthMode: "limited" });
  },
}));
