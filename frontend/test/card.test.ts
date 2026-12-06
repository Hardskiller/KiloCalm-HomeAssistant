// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type {
  HomeAssistant,
  IdentitiesMessage,
  Identity,
} from "../src/types";

beforeAll(async () => {
  await import("../src/main");
});

afterEach(() => {
  document.body.innerHTML = "";
});

function fakeHass(
  onSubscribe: (callback: (message: IdentitiesMessage) => void) => void
): HomeAssistant {
  return {
    states: {},
    callWS: async <T = unknown>(): Promise<T> => ({}) as T,
    connection: {
      subscribeMessage: async <T = unknown>(
        callback: (message: T) => void
      ): Promise<() => void> => {
        onSubscribe(callback as (message: IdentitiesMessage) => void);
        return () => {};
      },
    },
    locale: { language: "en" },
    user: { id: "user-1", is_admin: true },
    config: {
      unit_system: { length: "km", mass: "g", volume: "L" },
    },
  };
}

function identity(overrides: Partial<Identity> = {}): Identity {
  return {
    user_id: "user-1",
    entry_id: "entry-1",
    name: "Max",
    source: "profile",
    onboarding_completed: true,
    weight_kg: 80.5,
    body_fat_percent: 18.5,
    targets: { calories_kcal: 2100, protein_g: 140, water_ml: 2000 },
    fasting_enabled: false,
    today: {},
    ...overrides,
  };
}

describe("KiloCalm identities bundle", () => {
  it("registers the card and editor elements", () => {
    expect(customElements.get("kilocalm-identities-card")).toBeDefined();
    expect(customElements.get("kilocalm-identities-card-editor")).toBeDefined();
  });

  it("renders an identity tile from the websocket payload", async () => {
    let push: ((message: IdentitiesMessage) => void) | undefined;
    const hass = fakeHass((callback) => {
      push = callback;
    });

    const card = document.createElement("kilocalm-identities-card") as any;
    card.setConfig({ type: "custom:kilocalm-identities-card" });
    card.hass = hass;
    document.body.appendChild(card);

    await card.updateComplete;
    await new Promise((resolve) => setTimeout(resolve, 0));

    push?.({ identities: [identity()] });
    await card.updateComplete;

    const text = card.shadowRoot?.textContent ?? "";
    expect(text).toContain("Max");
    expect(text).toContain("80.5 kg");
    expect(text).toContain("2 L");
  });
});
