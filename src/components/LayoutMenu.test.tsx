import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LayoutMenu } from "@/components/LayoutMenu";
import { LIST_DEFAULT, useLayoutStore } from "@/store/layout";

describe("LayoutMenu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useLayoutStore.setState({
      mailListWidth: LIST_DEFAULT,
      readerWidthMode: "limited",
    });
  });

  it("opens the panel, applies presets and resets", () => {
    render(<LayoutMenu width={392} maxWidth={640} />);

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

  it("disables presets that do not fit the current window", () => {
    render(<LayoutMenu width={276} maxWidth={276} />);

    fireEvent.click(screen.getByRole("button", { name: "布局" }));
    expect(screen.getByRole("button", { name: /紧凑/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /标准/ })).toBeDisabled();
  });
});
