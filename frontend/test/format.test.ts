import { describe, expect, it } from "vitest";
import {
  formatBodyFat,
  formatHeight,
  formatKcal,
  formatMass,
  formatSleep,
  formatSteps,
  formatVolume,
  formatWeight,
  initials,
} from "../src/format";
import type { HomeAssistant } from "../src/types";

const callWS = async <T = unknown>(
  _message: Record<string, unknown>
): Promise<T> => ({}) as T;

function hass(unitSystem: Record<string, string>): HomeAssistant {
  return {
    states: {},
    callWS,
    connection: { subscribeMessage: async () => () => {} },
    locale: { language: "en" },
    config: { unit_system: unitSystem },
  };
}

const metric = hass({ length: "km", mass: "g", volume: "L" });
const imperial = hass({ length: "mi", mass: "lb", volume: "fl_oz" });

describe("formatWeight", () => {
  it("formats metric weight in kg", () => {
    expect(formatWeight(metric, 80.5)).toBe("80.5 kg");
  });

  it("formats US customary weight in lb", () => {
    expect(formatWeight(imperial, 80.5)).toBe("177.5 lb");
  });

  it("renders missing values", () => {
    expect(formatWeight(metric, null)).toBe("–");
  });
});

describe("formatHeight", () => {
  it("formats metric height in cm", () => {
    expect(formatHeight(metric, 180)).toBe("180 cm");
  });

  it("formats US customary height as feet and inches", () => {
    expect(formatHeight(imperial, 180)).toBe(`5' 11"`);
  });
});

describe("formatBodyFat", () => {
  it("formats percent with one decimal", () => {
    expect(formatBodyFat(metric, 18.46)).toBe("18.5 %");
  });
});

describe("formatVolume", () => {
  it("formats liters for metric volume", () => {
    expect(formatVolume(metric, 2000)).toBe("2 L");
  });

  it("formats milliliters when the unit system uses them", () => {
    expect(formatVolume(hass({ volume: "mL" }), 2000)).toBe("2,000 ml");
  });

  it("formats fluid ounces", () => {
    expect(formatVolume(imperial, 2000)).toBe("67.6 fl oz");
  });
});

describe("formatMass", () => {
  it("formats grams", () => {
    expect(formatMass(metric, 140)).toBe("140 g");
  });

  it("formats ounces for US customary", () => {
    expect(formatMass(imperial, 140)).toBe("4.9 oz");
  });
});

describe("formatKcal", () => {
  it("formats thousands separators by locale", () => {
    expect(formatKcal(metric, 2100)).toBe("2,100 kcal");
    expect(
      formatKcal(
        { ...metric, locale: { language: "de" } },
        2100
      )
    ).toBe("2.100 kcal");
  });
});

describe("formatSteps and formatSleep", () => {
  it("formats steps with grouping", () => {
    expect(formatSteps(metric, 9000)).toBe("9,000");
  });

  it("formats sleep as hours and minutes", () => {
    expect(formatSleep(metric, 450)).toBe("7 h 30 min");
    expect(formatSleep(metric, 45)).toBe("45 min");
  });
});

describe("initials", () => {
  it("uses up to two words", () => {
    expect(initials("Max Mustermann")).toBe("MM");
    expect(initials("Max")).toBe("M");
    expect(initials("")).toBe("?");
  });
});
