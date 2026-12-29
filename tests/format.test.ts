import { describe, expect, it } from "vitest";
import { clipText, formatPrice, humanizeDetail } from "@/lib/format";

describe("formatPrice", () => {
  it("formats US dollar amounts with a symbol prefix", () => {
    expect(formatPrice(18_500_000_000)).toBe("$18,500,000,000");
    expect(formatPrice(750_000)).toBe("$750,000");
  });

  it("returns a dash for zero or missing values", () => {
    expect(formatPrice(0)).toBe("—");
  });
});

describe("humanizeDetail", () => {
  it("turns m2/>= into proper glyphs with non-breaking spaces", () => {
    expect(humanizeDetail("132 m2 (>= 110)")).toBe("132\u00a0m²\u00a0(≥\u00a0110)");
  });
});

describe("clipText", () => {
  it("clips at a word boundary and appends an ellipsis", () => {
    const clipped = clipText("Will think about it over the weekend", 20);
    expect(clipped.endsWith("…")).toBe(true);
    expect(clipped).toBe("Will think about it…");
  });

  it("leaves short text untouched", () => {
    expect(clipText("  short   note ", 90)).toBe("short note");
  });
});
