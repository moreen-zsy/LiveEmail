import { useRef, useState } from "react";

export type SplitterOrientation = "vertical" | "horizontal";

interface MailSplitterProps {
  /** vertical：左右拖动调宽度；horizontal：上下拖动调高度 */
  orientation?: SplitterOrientation;
  /** 当前列表尺寸（宽度或高度） */
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onReset: () => void;
}

export function MailSplitter({
  orientation = "vertical",
  value,
  min,
  max,
  onChange,
  onReset,
}: MailSplitterProps) {
  const drag = useRef<{
    pointerId: number;
    startPosition: number;
    startValue: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const horizontal = orientation === "horizontal";

  const finish = () => {
    drag.current = null;
    setDragging(false);
    document.body.classList.remove("is-resizing-col", "is-resizing-row");
  };

  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  return (
    <div
      role="separator"
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      aria-label={horizontal ? "调整邮件列表高度" : "调整邮件列表宽度"}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title={
        horizontal
          ? "拖动调整列表高度，双击恢复默认"
          : "拖动调整列表宽度，双击恢复默认"
      }
      data-dragging={dragging}
      data-orientation={orientation}
      className="mail-splitter"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // 某些 WebView 不支持指针捕获，仍可依靠 pointermove 拖动
        }
        drag.current = {
          pointerId: event.pointerId,
          startPosition: horizontal ? event.clientY : event.clientX,
          startValue: value,
        };
        setDragging(true);
        document.body.classList.add(
          horizontal ? "is-resizing-row" : "is-resizing-col",
        );
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state || state.pointerId !== event.pointerId) return;
        const position = horizontal ? event.clientY : event.clientX;
        onChange(clamp(state.startValue + position - state.startPosition));
      }}
      onPointerUp={(event) => {
        if (drag.current?.pointerId === event.pointerId) {
          try {
            event.currentTarget.releasePointerCapture(event.pointerId);
          } catch {
            // 忽略释放失败
          }
        }
        finish();
      }}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onDoubleClick={onReset}
      onKeyDown={(event) => {
        if (horizontal) {
          if (event.key === "ArrowUp") {
            event.preventDefault();
            onChange(clamp(value - 16));
          } else if (event.key === "ArrowDown") {
            event.preventDefault();
            onChange(clamp(value + 16));
          } else if (event.key === "Home") {
            event.preventDefault();
            onReset();
          }
          return;
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onChange(clamp(value - 16));
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          onChange(clamp(value + 16));
        } else if (event.key === "Home") {
          event.preventDefault();
          onReset();
        }
      }}
    />
  );
}
