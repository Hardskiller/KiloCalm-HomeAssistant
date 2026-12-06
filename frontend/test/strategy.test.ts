// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";
import {
  buildIdentityView,
  buildOverviewView,
  buildTrackerCards,
  identityViewPath,
  type KiloCalmIdentitiesStrategyConfig,
} from "../src/strategy";
import type { HomeAssistant, Identity } from "../src/types";

beforeAll(async () => {
  await import("../src/main");
});

const callWS = async <T = unknown>(
  _message: Record<string, unknown>
): Promise<T> => ({}) as T;

function hass(overrides: Partial<HomeAssistant> = {}): HomeAssistant {
  return {
    states: {},
    callWS,
    connection: { subscribeMessage: async () => () => {} },
    locale: { language: "en" },
    user: { id: "user-1", is_admin: true },
    config: {
      unit_system: { length: "km", mass: "g", volume: "L" },
    },
    ...overrides,
  };
}

function identity(overrides: Partial<Identity> = {}): Identity {
  return {
    user_id: "11111111-2222-3333-4444-555555555555",
    entry_id: "entry-1",
    name: "Max",
    source: "profile",
    onboarding_completed: true,
    entities: {
      water_today: "sensor.kilocalm_max_water_today",
      weight: "sensor.kilocalm_max_weight",
      weight_tendency_7d: "sensor.kilocalm_max_weight_tendency_7_days",
      calories_today: "sensor.kilocalm_max_calories_today",
      protein_today: "sensor.kilocalm_max_protein_today",
      carbs_today: "sensor.kilocalm_max_carbs_today",
      fat_today: "sensor.kilocalm_max_fat_today",
      tre_session: "sensor.kilocalm_max_fasting_since",
      tre_session_active: "switch.kilocalm_max_fasting_active",
    },
    targets: {},
    fasting_enabled: false,
    today: {},
    ...overrides,
  };
}

const config: KiloCalmIdentitiesStrategyConfig = {
  type: "custom:kilocalm-identities",
};

describe("KiloCalm identities strategy", () => {
  it("registers the dashboard strategy element", () => {
    expect(
      customElements.get("ll-strategy-dashboard-kilocalm-identities")
    ).toBeDefined();
  });

  it("creates stable, unique view paths", () => {
    const first = identity({
      user_id: "11111111-2222-3333-4444-555555555555",
      entry_id: "entry-1",
    });
    const second = identity({
      user_id: "99999999-8888-7777-6666-555555555555",
      entry_id: "entry-2",
    });
    expect(identityViewPath(first)).toBe("identity-111111112222");
    expect(identityViewPath(first)).toBe(identityViewPath(first));
    expect(identityViewPath(first)).not.toBe(identityViewPath(second));
  });

  it("builds tracker cards from the resolved entity ids", () => {
    const cards = buildTrackerCards(identity(), hass());

    expect(cards.map((card) => card.type)).toEqual([
      "grid",
      "entities",
      "entities",
      "button",
    ]);
    const macros = cards[0] as {
      title: string;
      cards: Array<{ entity: string }>;
    };
    expect(macros.title).toBe("Macros (today)");
    expect(macros.cards.map((card) => card.entity)).toContain(
      "sensor.kilocalm_max_protein_today"
    );

    const button = cards[3] as {
      tap_action: { service: string; data: Record<string, unknown> };
    };
    expect(button.tap_action.service).toBe("kilocalm.log_water");
    expect(button.tap_action.data).toEqual({
      config_entry_id: "entry-1",
      amount_ml: 250,
    });
  });

  it("skips tracker cards when no entities are exposed", () => {
    expect(buildTrackerCards(identity({ entities: {} }), hass())).toEqual([]);
  });

  it("builds an identity view with the detailed card first", () => {
    const view = buildIdentityView(identity(), hass());
    const cards = view.cards as Array<Record<string, unknown>>;

    expect(view.title).toBe("Max");
    expect(view.path).toBe("identity-111111112222");
    expect(cards[0]).toMatchObject({
      type: "custom:kilocalm-identities-card",
      layout: "detailed",
      identities: ["11111111-2222-3333-4444-555555555555"],
    });
  });

  it("builds the overview with explicit order and view paths", () => {
    const first = identity({ name: "Max" });
    const second = identity({
      user_id: "99999999-8888-7777-6666-555555555555",
      entry_id: "entry-2",
      name: "Jane",
    });
    const view = buildOverviewView(
      [second, first],
      { ...config, title: "Familie" },
      hass()
    );
    const card = (view.cards as Array<Record<string, unknown>>)[0]!;

    expect(view.title).toBe("Familie");
    expect(card.identities).toEqual([
      "99999999-8888-7777-6666-555555555555",
      "11111111-2222-3333-4444-555555555555",
    ]);
    expect(card.view_paths).toEqual({
      "99999999-8888-7777-6666-555555555555": "identity-999999998888",
      "11111111-2222-3333-4444-555555555555": "identity-111111112222",
    });
  });

  it("generates the overview and one view per configured identity", async () => {
    const first = identity({ name: "Max" });
    const second = identity({
      user_id: "99999999-8888-7777-6666-555555555555",
      entry_id: "entry-2",
      name: "Jane",
    });
    const fakeHass = hass({
      callWS: async <T = unknown>(): Promise<T> =>
        ({
          identities: [first, second],
        }) as T,
    });
    const strategy = customElements.get(
      "ll-strategy-dashboard-kilocalm-identities"
    ) as unknown as {
      generate: (
        config: KiloCalmIdentitiesStrategyConfig,
        hass: HomeAssistant
      ) => Promise<{ title: string; views: Array<Record<string, unknown>> }>;
    };

    const result = await strategy.generate(
      {
        ...config,
        identities: [
          second.user_id as string,
          first.user_id as string,
        ],
      },
      fakeHass
    );

    expect(result.views.map((view) => view.title)).toEqual([
      "Overview",
      "Jane",
      "Max",
    ]);
  });

  it("renders a setup hint when the integration is missing", async () => {
    const fakeHass = hass({
      callWS: async <T = unknown>(): Promise<T> => {
        throw new Error("unknown command");
      },
    });
    const strategy = customElements.get(
      "ll-strategy-dashboard-kilocalm-identities"
    ) as unknown as {
      generate: (
        config: KiloCalmIdentitiesStrategyConfig,
        hass: HomeAssistant
      ) => Promise<{ views: Array<Record<string, unknown>> }>;
    };

    const result = await strategy.generate(config, fakeHass);
    const card = (
      result.views[0]!.cards as Array<Record<string, unknown>>
    )[0]!;

    expect(card.type).toBe("markdown");
    expect(String(card.content)).toContain("not set up");
  });
});
