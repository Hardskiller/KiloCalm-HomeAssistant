import type { HomeAssistant } from "./types";

const en = {
  "card.title": "KiloCalm identities",
  "card.loading": "Loading identities…",
  "card.empty": "No KiloCalm accounts yet",
  "card.empty_hint": "Add the KiloCalm integration and configure an API key.",
  "card.no_person": "No KiloCalm account linked to your user",
  "card.no_person_hint":
    "Link a KiloCalm account to your person in Settings → Devices & services → KiloCalm.",
  "card.error": "Could not load identities",
  "card.retry": "Retry",
  "card.open_settings": "Open settings",
  "card.demo": "Demo",
  "card.weight": "Weight",
  "card.body_fat": "Body fat",
  "card.gender": "Gender",
  "card.height": "Height",
  "card.goal": "Goal",
  "card.activity": "Activity",
  "card.targets": "Targets",
  "card.today": "Today",
  "card.calories": "Calories",
  "card.protein": "Protein",
  "card.carbs": "Carbs",
  "card.fat": "Fat",
  "card.water": "Water",
  "card.fiber": "Fiber",
  "card.steps": "Steps",
  "card.sleep": "Sleep",
  "card.fasting": "Fasting",
  "card.fasting_active": "Fasting active",
  "card.trend": "Trend (7 days)",
  "card.open_view": "Open personal view",
  "card.close": "Close",
  "card.unavailable": "Profile unavailable",
  "card.onboarding_incomplete": "Profile incomplete",
  "card.no_targets": "No targets",
  "label.gender.male": "Male",
  "label.gender.female": "Female",
  "label.goal.lose_weight": "Lose weight",
  "label.goal.build_muscle": "Build muscle",
  "label.goal.healthy_lifestyle": "Healthy lifestyle",
  "label.activity.sedentary": "Sedentary",
  "label.activity.light": "Light",
  "label.activity.moderate": "Moderate",
  "label.activity.active": "Active",
  "editor.title": "KiloCalm identities",
  "editor.description": "Show one or more KiloCalm base identities.",
  "editor.layout": "Layout",
  "editor.compact": "Compact",
  "editor.detailed": "Detailed",
  "editor.columns": "Columns",
  "editor.auto": "Automatic",
  "editor.mode": "Mode",
  "editor.mode_list": "Selected identities",
  "editor.mode_current_user": "Current Home Assistant user",
  "editor.card_title": "Card title",
  "editor.identities": "Identities",
  "editor.selected": "Shown",
  "editor.available": "More accounts",
  "editor.add": "Add",
  "editor.remove": "Remove",
  "editor.move_up": "Move up",
  "editor.move_down": "Move down",
  "editor.no_identities":
    "No KiloCalm accounts found. Set up the integration first.",
  "editor.current_user_hint":
    "This mode shows the identity linked to the logged-in Home Assistant user. The selection below is ignored.",
  "editor.person": "Person",
  "editor.no_person": "No person linked",
  "editor.loading": "Loading accounts…",
  "editor.error": "Could not load accounts",
  "editor.retry": "Retry",
  "editor.source_fallback": "Demo data",
  "strategy.title": "KiloCalm identities",
  "strategy.overview": "Overview",
  "strategy.error":
    "The KiloCalm integration is not set up. Add it under Settings → Devices & services.",
  "strategy.macros_today": "Macros (today)",
  "strategy.fasting": "Fasting",
  "strategy.tracker": "Tracker",
  "strategy.add_water": "Add water (250 ml)",
} as const;

export type TranslationKey = keyof typeof en;

const de: Record<TranslationKey, string> = {
  "card.title": "KiloCalm-Identitäten",
  "card.loading": "Identitäten werden geladen…",
  "card.empty": "Noch keine KiloCalm-Konten",
  "card.empty_hint":
    "Richte die KiloCalm-Integration ein und hinterlege einen API-Key.",
  "card.no_person": "Kein KiloCalm-Konto mit Deinem Benutzer verknüpft",
  "card.no_person_hint":
    "Verknüpfe ein KiloCalm-Konto unter Einstellungen → Geräte & Dienste → KiloCalm mit Deiner Person.",
  "card.error": "Identitäten konnten nicht geladen werden",
  "card.retry": "Erneut versuchen",
  "card.open_settings": "Einstellungen öffnen",
  "card.demo": "Demo",
  "card.weight": "Gewicht",
  "card.body_fat": "KFA",
  "card.gender": "Geschlecht",
  "card.height": "Größe",
  "card.goal": "Ziel",
  "card.activity": "Aktivität",
  "card.targets": "Ziele",
  "card.today": "Heute",
  "card.calories": "Kalorien",
  "card.protein": "Protein",
  "card.carbs": "Kohlenhydrate",
  "card.fat": "Fett",
  "card.water": "Wasser",
  "card.fiber": "Ballaststoffe",
  "card.steps": "Schritte",
  "card.sleep": "Schlaf",
  "card.fasting": "Essenspause",
  "card.fasting_active": "Essenspause aktiv",
  "card.trend": "Tendenz (7 Tage)",
  "card.open_view": "Persönliche Ansicht öffnen",
  "card.close": "Schließen",
  "card.unavailable": "Profil nicht verfügbar",
  "card.onboarding_incomplete": "Profil unvollständig",
  "card.no_targets": "Keine Ziele",
  "label.gender.male": "Männlich",
  "label.gender.female": "Weiblich",
  "label.goal.lose_weight": "Abnehmen",
  "label.goal.build_muscle": "Muskelaufbau",
  "label.goal.healthy_lifestyle": "Gesünder leben",
  "label.activity.sedentary": "Sitzend",
  "label.activity.light": "Leicht aktiv",
  "label.activity.moderate": "Moderat aktiv",
  "label.activity.active": "Sehr aktiv",
  "editor.title": "KiloCalm-Identitäten",
  "editor.description":
    "Zeige eine oder mehrere KiloCalm-Basisidentitäten an.",
  "editor.layout": "Darstellung",
  "editor.compact": "Kompakt",
  "editor.detailed": "Detailliert",
  "editor.columns": "Spalten",
  "editor.auto": "Automatisch",
  "editor.mode": "Modus",
  "editor.mode_list": "Ausgewählte Identitäten",
  "editor.mode_current_user": "Aktueller Home-Assistant-Benutzer",
  "editor.card_title": "Kartentitel",
  "editor.identities": "Identitäten",
  "editor.selected": "Angezeigt",
  "editor.available": "Weitere Konten",
  "editor.add": "Hinzufügen",
  "editor.remove": "Entfernen",
  "editor.move_up": "Nach oben",
  "editor.move_down": "Nach unten",
  "editor.no_identities":
    "Keine KiloCalm-Konten gefunden. Richte zuerst die Integration ein.",
  "editor.current_user_hint":
    "Dieser Modus zeigt die mit dem angemeldeten Home-Assistant-Benutzer verknüpfte Identität. Die Auswahl unten wird ignoriert.",
  "editor.person": "Person",
  "editor.no_person": "Keine Person verknüpft",
  "editor.loading": "Konten werden geladen…",
  "editor.error": "Konten konnten nicht geladen werden",
  "editor.retry": "Erneut versuchen",
  "editor.source_fallback": "Demo-Daten",
  "strategy.title": "KiloCalm-Identitäten",
  "strategy.overview": "Übersicht",
  "strategy.error":
    "Die KiloCalm-Integration ist nicht eingerichtet. Füge sie unter Einstellungen → Geräte & Dienste hinzu.",
  "strategy.macros_today": "Makros (Heute)",
  "strategy.fasting": "Essenspause",
  "strategy.tracker": "Basis-Tracker",
  "strategy.add_water": "Wasser hinzufügen (250 ml)",
};

const translations: Record<"en" | "de", Record<TranslationKey, string>> = {
  en,
  de,
};

export function languageFor(hass: HomeAssistant): "en" | "de" {
  const raw = (hass.locale?.language || hass.language || "en")
    .toLowerCase()
    .split(/[-_]/)[0];
  return raw === "de" ? "de" : "en";
}

export function t(
  hass: HomeAssistant,
  key: TranslationKey,
  variables?: Record<string, string | number>
): string {
  let text = translations[languageFor(hass)][key] ?? en[key] ?? key;
  for (const [name, value] of Object.entries(variables ?? {})) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

export function label(
  hass: HomeAssistant,
  group: "gender" | "goal" | "activity",
  value: string | null | undefined
): string {
  if (!value) return "";
  return t(hass, `label.${group}.${value}` as TranslationKey);
}
