import { describe, it, expect } from "vitest";
import {
  conflicts,
  contrast,
  filename,
  guides,
  placement,
  similarity,
  sizes,
} from "../src/studioTools";

describe("studio", () => {
  it("fills portrait output from landscape and exposes both crop edges", () => {
    const layout = { size: sizes[2], mode: "Crop", x: 0, y: 50, color: "#fff" };
    expect(placement(1920, 1080, layout).left).toBeCloseTo(0);
    const right = placement(1920, 1080, { ...layout, x: 100 });
    expect(right.w + right.left).toBeCloseTo(1080);
    expect(right.h).toBeCloseTo(1920);
  });
  it("fits padding and blur backgrounds without cropping the foreground", () => {
    for (const mode of ["Padding", "Blur"]) {
      const result = placement(1920, 1080, {
        size: sizes[0],
        mode,
        x: 50,
        y: 50,
        color: "#fff",
      });
      expect(result.w).toBeCloseTo(1080);
      expect(result.top * 2 + result.h).toBeCloseTo(1080);
    }
  });
  it("makes path-safe names that identify the row and export size", () => {
    const a = ["Example Co", "Awareness", "../../name", "v2"];
    expect(filename(a, 2, "4x5")).toBe(
      "example-co_awareness_static_name_v2_03_4x5.jpg",
    );
    expect(filename(a, 2, "4x5")).not.toBe(filename(a, 3, "4x5"));
  });
  it("flags guide overlap but accepts the exact boundary", () => {
    const box = { x0: 6, y0: 14, x1: 94, y1: 65 };
    expect(conflicts(box, guides.Reels)).toBe(false);
    expect(conflicts({ ...box, y1: 66 }, guides.Reels)).toBe(true);
  });
  it("estimates local luminance differences and thumbnail matches", () => {
    const bw = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]);
    expect(contrast(bw)).toBe(21);
    expect(similarity(bw, bw)).toBe(100);
    expect(similarity(bw, bw.slice().reverse())).toBeLessThan(100);
  });
});
