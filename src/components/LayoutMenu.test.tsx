import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LayoutMenu } from "@/components/LayoutMenu";
import {
  LIST_DEFAULT,
  LIST_HEIGHT_DEFAULT,
  useLayoutStore,
} from "@/store/layout";

function renderMenu(overrides?: { width?: number; maxWidth?: number }) {
  return render(
    <LayoutMenu
      width={overrides?.width ?? 392}
      maxWidth={overrides?.maxWidth ?? 640}
      height={LIST_HEIGHT_DEFAULT}
      maxHeight={480}
    />,
  );
}

describe("LayoutMenu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useLayoutStore.setState({
      mailListWidth: LIST_DEFAULT,
      mailListHeight: LIST_HEIGHT_DEFAULT,
      orientation: "columns",
      readerWidthMode: "limited",
      readerZoom: 1,
    });
  });

  it("opens the panel, applies presets and resets", () => {
    renderMenu();

    fireEvent.click(screen.getByRole("button", { name: "布局" }));
    expect(
      screen.getByRole("dialog", { name: "布局设置" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /宽敞/ }));
    expect(useLayoutStore.getState().mailListWidth).toBe(480);

    fireEvent.click(screen.getByRole("button", { name: /全宽/ }));
    expect(useLayoutStore.getState().readerWidthMode).toBe("full");

    fireEvent.click(screen.getByRole("button", { name: /恢复默认/ }));
    expect(useLayoutStore.getState().mailListWidth).toBe(LIST_DEFAULT);
    expect(useLayoutStore.getState().readerWidthMode).toBe("limited");
    expect(
      screen.queryByRole("dialog", { name: "布局设置" }),
    ).not.toBeInTheDocument();
  });

  it("switches to the stacked layout and applies height presets", () => {
    renderMenu();

    fireEvent.click(screen.getByRole("button", { name: "布局" }));
    fireEvent.click(screen.getByRole("button", { name: /上下/ }));
    expect(useLayoutStore.getState().orientation).toBe("rows");

    fireEvent.click(screen.getByRole("button", { name: /宽敞/ }));
    expect(useLayoutStore.getState().mailListHeight).toBe(380);
  });

  it("adjusts the reader zoom", () => {
    renderMenu();

    fireEvent.click(screen.getByRole("button", { name: "布局" }));
    fireEvent.click(screen.getByRole("button", { name: "放大正文" }));
    expect(useLayoutStore.getState().readerZoom).toBe(1.1);
    expect(screen.getByText("110%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "重置缩放" }));
    expect(useLayoutStore.getState().readerZoom).toBe(1);
  });

  it("disables presets that do not fit the current window", () => {
    renderMenu({ width: 276, maxWidth: 276 });

    fireEvent.click(screen.getByRole("button", { name: "布局" }));
    expect(screen.getByRole("button", { name: /紧凑/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /标准/ })).toBeDisabled();
  });
});
