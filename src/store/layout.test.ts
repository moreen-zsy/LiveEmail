import { beforeEach, describe, expect, it } from "vitest";
import {
  LIST_DEFAULT,
  LIST_HEIGHT_DEFAULT,
  LIST_HEIGHT_MAX,
  LIST_HEIGHT_MIN,
  LIST_MAX,
  LIST_MIN,
  ZOOM_MAX,
  ZOOM_MIN,
  clampListHeight,
  clampListWidth,
  clampZoom,
  maxListHeightFor,
  maxListWidthFor,
  useLayoutStore,
} from "@/store/layout";

describe("layout preferences", () => {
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

  it("clamps the list height and reserves room for the reader", () => {
    expect(clampListHeight(100, 600)).toBe(LIST_HEIGHT_MIN);
    expect(clampListHeight(900, 600)).toBe(LIST_HEIGHT_MAX);
    expect(maxListHeightFor(0)).toBe(LIST_HEIGHT_MAX);
    expect(maxListHeightFor(800)).toBe(480);
    expect(maxListHeightFor(420)).toBe(180);
  });

  it("clamps the reader zoom", () => {
    expect(clampZoom(0.1)).toBe(ZOOM_MIN);
    expect(clampZoom(9)).toBe(ZOOM_MAX);
    expect(clampZoom(1.04)).toBe(1);
  });

  it("persists width, height, orientation, reader mode and zoom", () => {
    useLayoutStore.getState().setMailListWidth(430);
    useLayoutStore.getState().setMailListHeight(320);
    useLayoutStore.getState().setOrientation("rows");
    useLayoutStore.getState().setReaderWidthMode("full");
    useLayoutStore.getState().setReaderZoom(0.8);

    expect(useLayoutStore.getState().mailListWidth).toBe(430);
    expect(window.localStorage.getItem("liveemail.mailListWidth")).toBe("430");
    expect(window.localStorage.getItem("liveemail.mailListHeight")).toBe("320");
    expect(window.localStorage.getItem("liveemail.layoutOrientation")).toBe(
      "rows",
    );
    expect(window.localStorage.getItem("liveemail.readerWidthMode")).toBe("full");
    expect(window.localStorage.getItem("liveemail.readerZoom")).toBe("0.8");
  });

  it("steps the zoom with adjustReaderZoom", () => {
    useLayoutStore.getState().adjustReaderZoom(0.1);
    expect(useLayoutStore.getState().readerZoom).toBe(1.1);
    useLayoutStore.getState().adjustReaderZoom(-0.2);
    expect(useLayoutStore.getState().readerZoom).toBe(0.9);
  });

  it("toggles orientation and clamps values written to the store", () => {
    useLayoutStore.getState().toggleOrientation();
    expect(useLayoutStore.getState().orientation).toBe("rows");
    useLayoutStore.getState().toggleOrientation();
    expect(useLayoutStore.getState().orientation).toBe("columns");

    useLayoutStore.getState().setMailListWidth(9999);
    expect(useLayoutStore.getState().mailListWidth).toBe(LIST_MAX);
  });

  it("resets every preference to defaults", () => {
    useLayoutStore.getState().setReaderZoom(0.7);
    useLayoutStore.getState().setOrientation("rows");
    useLayoutStore.getState().setMailListHeight(360);

    useLayoutStore.getState().resetLayout();
    expect(useLayoutStore.getState().mailListWidth).toBe(LIST_DEFAULT);
    expect(useLayoutStore.getState().mailListHeight).toBe(LIST_HEIGHT_DEFAULT);
    expect(useLayoutStore.getState().orientation).toBe("columns");
    expect(useLayoutStore.getState().readerWidthMode).toBe("limited");
    expect(useLayoutStore.getState().readerZoom).toBe(1);
    expect(window.localStorage.getItem("liveemail.mailListWidth")).toBeNull();
    expect(window.localStorage.getItem("liveemail.readerZoom")).toBeNull();
  });
});
