import { beforeEach, describe, expect, it } from "vitest";
import {
  LIST_DEFAULT,
  LIST_MAX,
  LIST_MIN,
  clampListWidth,
  maxListWidthFor,
  useLayoutStore,
} from "@/store/layout";

describe("layout preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useLayoutStore.setState({
      mailListWidth: LIST_DEFAULT,
      readerWidthMode: "limited",
    });
  });

  it("clamps the list width into range", () => {
    expect(clampListWidth(100, 600)).toBe(LIST_MIN);
    expect(clampListWidth(900, 600)).toBe(600);
    expect(clampListWidth(392, 600)).toBe(392);
  });

  it("reserves room for the reader pane", () => {
    expect(maxListWidthFor(0)).toBe(LIST_MAX);
    expect(maxListWidthFor(1200)).toBe(LIST_MAX);
    expect(maxListWidthFor(600)).toBe(268);
  });

  it("persists width and reader mode", () => {
    useLayoutStore.getState().setMailListWidth(430);
    useLayoutStore.getState().setReaderWidthMode("full");

    expect(useLayoutStore.getState().mailListWidth).toBe(430);
    expect(window.localStorage.getItem("liveemail.mailListWidth")).toBe("430");
    expect(window.localStorage.getItem("liveemail.readerWidthMode")).toBe("full");
  });

  it("clamps values written to the store and resets to defaults", () => {
    useLayoutStore.getState().setMailListWidth(9999);
    expect(useLayoutStore.getState().mailListWidth).toBe(LIST_MAX);

    useLayoutStore.getState().resetLayout();
    expect(useLayoutStore.getState().mailListWidth).toBe(LIST_DEFAULT);
    expect(useLayoutStore.getState().readerWidthMode).toBe("limited");
    expect(window.localStorage.getItem("liveemail.mailListWidth")).toBeNull();
  });
});
