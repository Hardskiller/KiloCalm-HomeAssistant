import { languageFor } from "./i18n";
import type { HomeAssistant } from "./types";

function number(
  hass: HomeAssistant,
  value: number,
  maximumFractionDigits = 0
): string {
  return new Intl.NumberFormat(languageFor(hass), {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

function unit(hass: HomeAssistant, kind: "length" | "mass" | "volume"): string {
  return (hass.config.unit_system?.[kind] || "").toLowerCase();
}

function isImperialLength(value: string): boolean {
  return value === "mi" || value === "yd" || value === "ft" || value === "in";
}

function isImperialMass(value: string): boolean {
  return value === "lb" || value === "oz" || value === "st";
}

export function formatWeight(
  hass: HomeAssistant,
  kg: number | null | undefined
): string {
  if (kg === null || kg === undefined || !Number.isFinite(kg)) return "–";
  const mass = unit(hass, "mass");
  if (mass === "lb") return `${number(hass, kg * 2.2046226218, 1)} lb`;
  if (mass === "oz") return `${number(hass, kg * 35.27396195, 1)} oz`;
  if (mass === "st") return `${number(hass, kg * 0.1574730444, 1)} st`;
  return `${number(hass, kg, 1)} kg`;
}

export function formatHeight(
  hass: HomeAssistant,
  cm: number | null | undefined
): string {
  if (cm === null || cm === undefined || !Number.isFinite(cm)) return "–";
  if (!isImperialLength(unit(hass, "length"))) {
    return `${number(hass, cm, 0)} cm`;
  }
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return `${feet}' ${inches}"`;
}

export function formatBodyFat(
  hass: HomeAssistant,
  percent: number | null | undefined
): string {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) {
    return "–";
  }
  return `${number(hass, percent, 1)} %`;
}

export function formatVolume(
  hass: HomeAssistant,
  ml: number | null | undefined
): string {
  if (ml === null || ml === undefined || !Number.isFinite(ml)) return "–";
  const volume = unit(hass, "volume");
  if (volume === "gal") return `${number(hass, ml / 3785.411784, 2)} gal`;
  if (volume === "fl_oz") return `${number(hass, ml / 29.5735295625, 1)} fl oz`;
  if (volume === "ml") return `${number(hass, ml, 0)} ml`;
  return `${number(hass, ml / 1000, 2)} L`;
}

export function formatMass(
  hass: HomeAssistant,
  grams: number | null | undefined
): string {
  if (grams === null || grams === undefined || !Number.isFinite(grams)) {
    return "–";
  }
  const mass = unit(hass, "mass");
  if (isImperialMass(mass)) {
    return `${number(hass, grams * 0.03527396195, 1)} oz`;
  }
  return `${number(hass, grams, 0)} g`;
}

export function formatKcal(
  hass: HomeAssistant,
  kcal: number | null | undefined
): string {
  if (kcal === null || kcal === undefined || !Number.isFinite(kcal)) return "–";
  return `${number(hass, kcal, 0)} kcal`;
}

export function formatSteps(
  hass: HomeAssistant,
  steps: number | null | undefined
): string {
  if (steps === null || steps === undefined || !Number.isFinite(steps)) {
    return "–";
  }
  return number(hass, steps, 0);
}

export function formatSleep(
  hass: HomeAssistant,
  minutes: number | null | undefined
): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) {
    return "–";
  }
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes - hours * 60);
  if (hours === 0) return `${rest} min`;
  return `${hours} h ${rest} min`;
}

export function formatTime(
  hass: HomeAssistant,
  iso: string | null | undefined
): string {
  if (!iso) return "–";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "–";
  return date.toLocaleTimeString(languageFor(hass), {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) return "?";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}
