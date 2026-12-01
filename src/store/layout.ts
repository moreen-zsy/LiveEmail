import { create } from "zustand";

export const LIST_DEFAULT = 392;
export const LIST_MIN = 260;
export const LIST_MAX = 640;
export const READER_MIN = 320;

export const LIST_HEIGHT_DEFAULT = 280;
export const LIST_HEIGHT_MIN = 180;
export const LIST_HEIGHT_MAX = 480;
export const READER_MIN_HEIGHT = 280;

export const BODY_LIMIT = 860;
export const SPLITTER_SIZE = 12;

export const ZOOM_DEFAULT = 1;
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2;
export const ZOOM_STEP = 0.1;

const WIDTH_KEY = "liveemail.mailListWidth";
const HEIGHT_KEY = "liveemail.mailListHeight";
const MODE_KEY = "liveemail.readerWidthMode";
const ORIENTATION_KEY = "liveemail.layoutOrientation";
const ZOOM_KEY = "liveemail.readerZoom";

export type ReaderWidthMode = "limited" | "full";
export type LayoutOrientation = "columns" | "rows";

function readStoredNumber(key: string, min: number, max: number, fallback: number): number {
  try {
    const raw = Number(window.localStorage.getItem(key));
    if (Number.isFinite(raw) && raw >= min && raw <= max) {
      return Math.round(raw);
    }
  } catch {
    // localStorage 不可用时使用默认值
  }
  return fallback;
}

function readStoredMode(): ReaderWidthMode {
  try {
    return window.localStorage.getItem(MODE_KEY) === "full" ? "full" : "limited";
  } catch {
    return "limited";
  }
}

function readStoredOrientation(): LayoutOrientation {
  try {
    return window.localStorage.getItem(ORIENTATION_KEY) === "rows"
      ? "rows"
      : "columns";
  } catch {
    return "columns";
  }
}

function readStoredZoom(): number {
  try {
    const raw = Number(window.localStorage.getItem(ZOOM_KEY));
    if (Number.isFinite(raw) && raw >= ZOOM_MIN && raw <= ZOOM_MAX) {
      return Math.round(raw * 10) / 10;
    }
  } catch {
    // localStorage 不可用时使用默认值
  }
  return ZOOM_DEFAULT;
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
    Math.min(LIST_MAX, mainWidth - SPLITTER_SIZE - READER_MIN),
  );
}

export function clampListHeight(height: number, max: number): number {
  const upper = Math.max(LIST_HEIGHT_MIN, Math.min(LIST_HEIGHT_MAX, max));
  return Math.round(Math.min(upper, Math.max(LIST_HEIGHT_MIN, height)));
}

/** 上下布局时列表能占的最大高度，保证阅读区不小于 READER_MIN_HEIGHT */
export function maxListHeightFor(mainHeight: number): number {
  if (!mainHeight) return LIST_HEIGHT_MAX;
  return Math.max(
    LIST_HEIGHT_MIN,
    Math.min(LIST_HEIGHT_MAX, mainHeight - SPLITTER_SIZE - READER_MIN_HEIGHT),
  );
}

export function clampZoom(zoom: number): number {
  const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
  return Math.round(clamped * 10) / 10;
}

interface LayoutState {
  mailListWidth: number;
  mailListHeight: number;
  orientation: LayoutOrientation;
  readerWidthMode: ReaderWidthMode;
  readerZoom: number;
  setMailListWidth: (width: number) => void;
  setMailListHeight: (height: number) => void;
  setOrientation: (orientation: LayoutOrientation) => void;
  toggleOrientation: () => void;
  setReaderWidthMode: (mode: ReaderWidthMode) => void;
  setReaderZoom: (zoom: number) => void;
  adjustReaderZoom: (delta: number) => void;
  resetLayout: () => void;
}

function persist(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 忽略持久化失败
  }
}

export const useLayoutStore = create<LayoutState>((set, get) => ({
  mailListWidth: readStoredNumber(WIDTH_KEY, LIST_MIN, LIST_MAX, LIST_DEFAULT),
  mailListHeight: readStoredNumber(
    HEIGHT_KEY,
    LIST_HEIGHT_MIN,
    LIST_HEIGHT_MAX,
    LIST_HEIGHT_DEFAULT,
  ),
  orientation: readStoredOrientation(),
  readerWidthMode: readStoredMode(),
  readerZoom: readStoredZoom(),

  setMailListWidth: (width) => {
    const next = clampListWidth(width, LIST_MAX);
    persist(WIDTH_KEY, String(next));
    set({ mailListWidth: next });
  },

  setMailListHeight: (height) => {
    const next = clampListHeight(height, LIST_HEIGHT_MAX);
    persist(HEIGHT_KEY, String(next));
    set({ mailListHeight: next });
  },

  setOrientation: (orientation) => {
    persist(ORIENTATION_KEY, orientation);
    set({ orientation });
  },

  toggleOrientation: () => {
    const next: LayoutOrientation =
      get().orientation === "columns" ? "rows" : "columns";
    persist(ORIENTATION_KEY, next);
    set({ orientation: next });
  },

  setReaderWidthMode: (readerWidthMode) => {
    persist(MODE_KEY, readerWidthMode);
    set({ readerWidthMode });
  },

  setReaderZoom: (zoom) => {
    const next = clampZoom(zoom);
    persist(ZOOM_KEY, String(next));
    set({ readerZoom: next });
  },

  adjustReaderZoom: (delta) => {
    const next = clampZoom(get().readerZoom + delta);
    persist(ZOOM_KEY, String(next));
    set({ readerZoom: next });
  },

  resetLayout: () => {
    try {
      window.localStorage.removeItem(WIDTH_KEY);
      window.localStorage.removeItem(HEIGHT_KEY);
      window.localStorage.removeItem(MODE_KEY);
      window.localStorage.removeItem(ORIENTATION_KEY);
      window.localStorage.removeItem(ZOOM_KEY);
    } catch {
      // 忽略持久化失败
    }
    set({
      mailListWidth: LIST_DEFAULT,
      mailListHeight: LIST_HEIGHT_DEFAULT,
      orientation: "columns",
      readerWidthMode: "limited",
      readerZoom: ZOOM_DEFAULT,
    });
  },
}));
