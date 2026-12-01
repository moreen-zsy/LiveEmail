import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Columns2, Rows2, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BODY_LIMIT,
  ZOOM_DEFAULT,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  useLayoutStore,
  type LayoutOrientation,
  type ReaderWidthMode,
} from "@/store/layout";

const WIDTH_PRESETS = [
  { label: "紧凑", value: 320 },
  { label: "标准", value: 392 },
  { label: "宽敞", value: 480 },
];

const HEIGHT_PRESETS = [
  { label: "紧凑", value: 220 },
  { label: "标准", value: 280 },
  { label: "宽敞", value: 380 },
];

const PANEL_WIDTH = 272;

interface LayoutMenuProps {
  /** 当前实际生效的列表宽度（左右布局） */
  width: number;
  /** 当前窗口下允许的最大列表宽度 */
  maxWidth: number;
  /** 当前实际生效的列表高度（上下布局） */
  height: number;
  /** 当前窗口下允许的最大列表高度 */
  maxHeight: number;
}

export function LayoutMenu({
  width,
  maxWidth,
  height,
  maxHeight,
}: LayoutMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const {
    orientation,
    readerWidthMode,
    readerZoom,
    setOrientation,
    setMailListWidth,
    setMailListHeight,
    setReaderWidthMode,
    adjustReaderZoom,
    setReaderZoom,
    resetLayout,
  } = useLayoutStore();

  const columns = orientation === "columns";
  const presets = columns ? WIDTH_PRESETS : HEIGHT_PRESETS;
  const current = Math.round(columns ? width : height);
  const currentMax = columns ? maxWidth : maxHeight;
  const activePreset = presets.find((preset) => preset.value === current);
  const zoomPercent = Math.round(readerZoom * 100);

  const openPanel = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({
      top: rect.bottom + 8,
      left: Math.max(
        8,
        Math.min(rect.right - PANEL_WIDTH, window.innerWidth - PANEL_WIDTH - 8),
      ),
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const close = () => setOpen(false);

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  const applyOrientation = (next: LayoutOrientation) => setOrientation(next);

  const applyPreset = (value: number) => {
    if (columns) setMailListWidth(Math.min(value, maxWidth));
    else setMailListHeight(Math.min(value, maxHeight));
  };

  const applyReaderMode = (mode: ReaderWidthMode) => setReaderWidthMode(mode);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        title="布局设置"
        aria-label="布局"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPanel())}
        className={cn("plush-icon-btn size-7 shrink-0", open && "is-active")}
      >
        <SlidersHorizontal className="size-3.5" />
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="布局设置"
            className="plush-panel z-50 w-[272px] p-3 text-xs"
            style={{ position: "fixed", ...position }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="plush-embroidery text-base">布局</span>
              <button
                type="button"
                aria-label="关闭"
                title="关闭"
                className="plush-icon-btn size-6"
                onClick={() => setOpen(false)}
              >
                <X className="size-3" />
              </button>
            </div>

            <div className="text-muted-foreground mb-1.5">布局方向</div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => applyOrientation("columns")}
                className={cn("layout-option", columns && "is-active")}
              >
                <Columns2 className="size-4" />
                <span className="layout-option-name">左右</span>
                <span className="layout-option-value">列表在左</span>
              </button>
              <button
                type="button"
                onClick={() => applyOrientation("rows")}
                className={cn("layout-option", !columns && "is-active")}
              >
                <Rows2 className="size-4" />
                <span className="layout-option-name">上下</span>
                <span className="layout-option-value">列表在上</span>
              </button>
            </div>

            <div className="layout-divider" />

            <div className="text-muted-foreground mb-1.5">
              邮件列表{columns ? "宽度" : "高度"}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {presets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={preset.value > currentMax}
                  onClick={() => applyPreset(preset.value)}
                  className={cn(
                    "layout-option",
                    activePreset?.value === preset.value && "is-active",
                  )}
                >
                  <span className="layout-option-name">{preset.label}</span>
                  <span className="layout-option-value">{preset.value}px</span>
                </button>
              ))}
            </div>
            <p className="text-muted-foreground mt-1.5">
              当前：{current}px
              {activePreset ? "" : "（自定义）"}
            </p>
            <p className="text-muted-foreground">
              也可拖动中间的虚线分隔条，双击恢复默认
            </p>

            <div className="layout-divider" />

            <div className="text-muted-foreground mb-1.5">邮件正文宽度</div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => applyReaderMode("limited")}
                className={cn(
                  "layout-option",
                  readerWidthMode === "limited" && "is-active",
                )}
              >
                <span className="layout-option-name">限宽</span>
                <span className="layout-option-value">{BODY_LIMIT}px</span>
              </button>
              <button
                type="button"
                onClick={() => applyReaderMode("full")}
                className={cn(
                  "layout-option",
                  readerWidthMode === "full" && "is-active",
                )}
              >
                <span className="layout-option-name">全宽</span>
                <span className="layout-option-value">铺满阅读区</span>
              </button>
            </div>

            <div className="layout-divider" />

            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-muted-foreground">正文缩放</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="缩小正文"
                  aria-label="缩小正文"
                  disabled={readerZoom <= ZOOM_MIN}
                  onClick={() => adjustReaderZoom(-ZOOM_STEP)}
                  className="plush-btn plush-btn-soft h-6 w-6 p-0 text-sm"
                >
                  −
                </button>
                <span className="w-10 text-center tabular-nums">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  title="放大正文"
                  aria-label="放大正文"
                  disabled={readerZoom >= ZOOM_MAX}
                  onClick={() => adjustReaderZoom(ZOOM_STEP)}
                  className="plush-btn plush-btn-soft h-6 w-6 p-0 text-sm"
                >
                  +
                </button>
                <button
                  type="button"
                  title="重置缩放"
                  aria-label="重置缩放"
                  disabled={readerZoom === ZOOM_DEFAULT}
                  onClick={() => setReaderZoom(ZOOM_DEFAULT)}
                  className="plush-btn plush-btn-soft h-6 px-1.5 text-[11px]"
                >
                  重置
                </button>
              </div>
            </div>
            <p className="text-muted-foreground">
              在正文上按住 Ctrl 滚动滚轮即可缩放
            </p>

            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                className="plush-btn plush-btn-soft h-7 px-2.5 text-xs"
                onClick={() => {
                  resetLayout();
                  setOpen(false);
                }}
              >
                恢复默认
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
