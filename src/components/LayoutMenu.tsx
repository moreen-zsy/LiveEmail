import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Columns2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BODY_LIMIT,
  LIST_DEFAULT,
  useLayoutStore,
  type ReaderWidthMode,
} from "@/store/layout";

const LIST_PRESETS = [
  { label: "紧凑", value: 320 },
  { label: "标准", value: 392 },
  { label: "宽敞", value: 480 },
];

const PANEL_WIDTH = 264;

interface LayoutMenuProps {
  /** 当前实际生效的列表宽度 */
  width: number;
  /** 当前窗口下允许的最大列表宽度 */
  maxWidth: number;
}

export function LayoutMenu({ width, maxWidth }: LayoutMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const {
    readerWidthMode,
    setMailListWidth,
    setReaderWidthMode,
    resetLayout,
  } = useLayoutStore();

  const current = Math.round(width);
  const activePreset = LIST_PRESETS.find((preset) => preset.value === current);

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

  const applyPreset = (value: number) => {
    setMailListWidth(Math.min(value, maxWidth));
  };

  const applyReaderMode = (mode: ReaderWidthMode) => {
    setReaderWidthMode(mode);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        title="布局"
        aria-label="布局"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPanel())}
        className={cn("plush-icon-btn size-7 shrink-0", open && "is-active")}
      >
        <Columns2 className="size-3.5" />
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="布局设置"
            className="plush-panel z-50 w-[264px] p-3 text-xs"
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

            <div className="text-muted-foreground mb-1.5">邮件列表宽度</div>
            <div className="grid grid-cols-3 gap-1">
              {LIST_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={preset.value > maxWidth}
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

            <div className="text-muted-foreground mb-1.5">邮件正文</div>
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

            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                className="plush-btn plush-btn-soft h-7 px-2.5 text-xs"
                onClick={() => {
                  resetLayout();
                  setOpen(false);
                }}
              >
                恢复默认（{LIST_DEFAULT}px）
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
