import { describe, expect, it } from "vitest";

import { standardSizesData } from "@/data/size-guide";
import {
  CARD_HEIGHT_MM,
  CARD_WIDTH_MM,
  MAX_WIDTH_MM,
  MIN_WIDTH_MM,
  STANDARD_SIZES,
  createFitProfile,
  describeWidths,
  isPlausibleWidth,
  parseFitProfile,
  recommendSize,
} from "@/lib/fit-profile";

const MEDIUM = [16, 12, 13, 12, 10];

describe("recommendSize", () => {
  it("recommends each standard size for its own chart widths", () => {
    for (const size of STANDARD_SIZES) {
      const result = recommendSize(size.widths);
      expect(result.size).toBe(size.id);
      expect(result.closest).toBe(size.id);
      expect(result.differences).toEqual([0, 0, 0, 0, 0]);
    }
  });

  it("sizes up when nails sit exactly between two sizes", () => {
    // Half way between S and M on every finger: equal score, the larger size wins.
    const result = recommendSize([15.5, 11.5, 12.5, 11.5, 9.5]);
    expect(result.size).toBe("m");
    expect(result.differences).toEqual([-0.5, -0.5, -0.5, -0.5, -0.5]);
  });

  it("still fits when a nail is up to 1 mm wider than the size", () => {
    const result = recommendSize([17, 12, 13, 12, 10]);
    expect(result.size).toBe("m");
    expect(result.differences[0]).toBe(1);
  });

  it("asks for custom when one nail is more than 1 mm wider than the best size", () => {
    const result = recommendSize([18.5, 12, 13, 12, 10]);
    expect(result.size).toBe("custom");
    expect(result.closest).toBe("m");
    expect(result.differences[0]).toBe(2.5);
    expect(result.summary).toMatch(/closest standard size is M/);
  });

  it("still fits when a nail is up to 2 mm narrower than the size", () => {
    const result = recommendSize([16, 12, 13, 12, 8]);
    expect(result.size).toBe("m");
    expect(result.differences[4]).toBe(-2);
  });

  it("asks for custom for nails wider than the largest size", () => {
    const result = recommendSize([20, 16, 17, 16, 14]);
    expect(result.size).toBe("custom");
    expect(result.closest).toBe("l");
  });

  it("asks for custom for nails narrower than the smallest size", () => {
    const result = recommendSize([10, 6, 7, 6, 5]);
    expect(result.size).toBe("custom");
    expect(result.closest).toBe("xs");
  });

  it("rounds differences to a tenth of a millimetre", () => {
    const result = recommendSize([16.04, 12.26, 13, 12, 10]);
    expect(result.differences).toEqual([0, 0.3, 0, 0, 0]);
  });

  it("explains a good fit in one line", () => {
    expect(recommendSize(MEDIUM).summary).toBe("Size M fits all five nails.");
  });
});

describe("parseFitProfile", () => {
  const valid = {
    version: 1,
    widths: MEDIUM,
    recommended: "m",
    method: "screen",
    savedAt: "2026-11-28T10:00:00.000Z",
  };

  it("accepts a well-formed profile", () => {
    expect(parseFitProfile(valid)).toEqual(valid);
  });

  it.each([null, undefined, "", "m", 42, true, [], [16, 12, 13, 12, 10]])("rejects %j", (value) => {
    expect(parseFitProfile(value)).toBeNull();
  });

  it("rejects anything but exactly five widths", () => {
    expect(parseFitProfile({ ...valid, widths: [16, 12, 13, 12] })).toBeNull();
    expect(parseFitProfile({ ...valid, widths: [16, 12, 13, 12, 10, 9] })).toBeNull();
    expect(parseFitProfile({ ...valid, widths: undefined })).toBeNull();
  });

  it("rejects non-numeric and implausible widths", () => {
    for (const bad of ["12", null, Number.NaN, Number.POSITIVE_INFINITY, MIN_WIDTH_MM - 0.1, MAX_WIDTH_MM + 0.1, -12]) {
      expect(parseFitProfile({ ...valid, widths: [bad, 12, 13, 12, 10] })).toBeNull();
    }
  });

  it("accepts the plausible range boundaries", () => {
    expect(isPlausibleWidth(MIN_WIDTH_MM)).toBe(true);
    expect(isPlausibleWidth(MAX_WIDTH_MM)).toBe(true);
    expect(parseFitProfile({ ...valid, widths: [MAX_WIDTH_MM, 12, 13, 12, MIN_WIDTH_MM] })).not.toBeNull();
  });

  it("recomputes the recommendation instead of trusting the stored one", () => {
    expect(parseFitProfile({ ...valid, recommended: "xs" })?.recommended).toBe("m");
    expect(parseFitProfile({ ...valid, widths: [20, 16, 17, 16, 14], recommended: "m" })?.recommended).toBe("custom");
  });

  it("rounds widths to one decimal place", () => {
    expect(parseFitProfile({ ...valid, widths: [16.04, 12.25, 13.333, 12, 10] })?.widths).toEqual([16, 12.3, 13.3, 12, 10]);
  });

  it("treats an unknown method as tape", () => {
    expect(parseFitProfile({ ...valid, method: "camera" })?.method).toBe("tape");
    expect(parseFitProfile({ ...valid, method: undefined })?.method).toBe("tape");
  });

  it("normalises the saved date and replaces an invalid one", () => {
    expect(parseFitProfile({ ...valid, savedAt: "2026-11-28" })?.savedAt).toBe("2026-11-28T00:00:00.000Z");
    const replaced = parseFitProfile({ ...valid, savedAt: "yesterday" });
    expect(replaced && Number.isNaN(Date.parse(replaced.savedAt))).toBe(false);
  });

  it("drops unknown fields", () => {
    expect(parseFitProfile({ ...valid, admin_note: "x", version: 7 })).toEqual(valid);
  });
});

describe("createFitProfile", () => {
  it("rounds widths, recommends a size and survives a storage round trip", () => {
    const profile = createFitProfile([15.46, 11.5, 12.5, 11.5, 9.5], "tape");
    expect(profile.widths).toEqual([15.5, 11.5, 12.5, 11.5, 9.5]);
    expect(profile.recommended).toBe("m");
    expect(parseFitProfile(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  });
});

describe("reference data", () => {
  it("keeps the printed size chart identical to the sizing logic", () => {
    expect(standardSizesData.map((row) => [row.size, row.measurements])).toEqual(
      STANDARD_SIZES.map((size) => [size.label, [...size.widths]]),
    );
  });

  it("describes widths thumb to pinky", () => {
    expect(describeWidths(MEDIUM)).toBe("Thumb 16 · Index 12 · Middle 13 · Ring 12 · Pinky 10 mm");
  });

  it("uses the ID-1 card size for screen calibration", () => {
    expect(CARD_WIDTH_MM).toBe(85.6);
    expect(CARD_HEIGHT_MM).toBe(53.98);
  });
});
