import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MailSplitter } from "@/components/MailSplitter";

describe("MailSplitter", () => {
  it("adjusts width with arrow keys and resets with Home", () => {
    const onChange = vi.fn();
    const onReset = vi.fn();

    render(
      <MailSplitter
        width={392}
        min={260}
        max={640}
        onChange={onChange}
        onReset={onReset}
      />,
    );

    const handle = screen.getByRole("separator", {
      name: "调整邮件列表宽度",
    });

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(408);

    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(376);

    fireEvent.keyDown(handle, { key: "Home" });
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("clamps keyboard adjustments to the allowed range", () => {
    const onChange = vi.fn();

    render(
      <MailSplitter
        width={260}
        min={260}
        max={640}
        onChange={onChange}
        onReset={() => {}}
      />,
    );

    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(260);
  });
});
