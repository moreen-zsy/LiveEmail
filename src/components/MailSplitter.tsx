import { useRef, useState } from "react";

interface MailSplitterProps {
  width: number;
  min: number;
  max: number;
  onChange: (width: number) => void;
  onReset: () => void;
}

export function MailSplitter({
  width,
  min,
  max,
  onChange,
  onReset,
}: MailSplitterProps) {
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startWidth: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const finish = () => {
    drag.current = null;
    setDragging(false);
    document.body.classList.remove("is-resizing");
  };

  const clamp = (value: number) => Math.min(max, Math.max(min, value));

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="调整邮件列表宽度"
      aria-valuenow={Math.round(width)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title="拖动调整列表宽度，双击恢复默认"
      data-dragging={dragging}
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
          startX: event.clientX,
          startWidth: width,
        };
        setDragging(true);
        document.body.classList.add("is-resizing");
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state || state.pointerId !== event.pointerId) return;
        onChange(clamp(state.startWidth + event.clientX - state.startX));
      }}
      onPointerUp={(event) => {
        if (drag.current?.pointerId === event.pointerId) {
          try {
            event.currentTarget.releasePointerCapture(event.pointerId);
          } catch {
            // 指针捕获已释放时忽略
          }
        }
        finish();
      }}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onDoubleClick={onReset}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onChange(clamp(width - 16));
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          onChange(clamp(width + 16));
        } else if (event.key === "Home") {
          event.preventDefault();
          onReset();
        }
      }}
    />
  );
}
