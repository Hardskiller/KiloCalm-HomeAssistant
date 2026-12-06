import { describe, expect, it } from "vitest";
import {
  availableIdentities,
  identityKey,
  moveItem,
  normalizeColumns,
  personEntitiesForUser,
  selectIdentities,
  viewPathFor,
} from "../src/logic";
import type {
  HomeAssistant,
  Identity,
  KiloCalmIdentitiesCardConfig,
} from "../src/types";

const callWS = async <T = unknown>(
  _message: Record<string, unknown>
): Promise<T> => ({}) as T;

function hass(overrides: Partial<HomeAssistant> = {}): HomeAssistant {
  return {
    states: {},
    callWS,
    connection: { subscribeMessage: async () => () => {} },
    locale: { language: "en" },
    user: { id: "user-1", is_admin: false },
    config: {
      unit_system: { length: "km", mass: "g", volume: "L" },
    },
    ...overrides,
  };
}

function identity(overrides: Partial<Identity> = {}): Identity {
  return {
    user_id: "user-1",
    entry_id: "entry-1",
    name: "Max",
    source: "profile",
    onboarding_completed: true,
    targets: {},
    fasting_enabled: false,
    today: {},
    ...overrides,
  };
}

function config(
  overrides: Partial<KiloCalmIdentitiesCardConfig> = {}
): KiloCalmIdentitiesCardConfig {
  return { type: "custom:kilocalm-identities-card", ...overrides };
}

describe("selectIdentities", () => {
  const first = identity({ user_id: "user-1", entry_id: "entry-1", name: "Max" });
  const second = identity({
    user_id: "user-2",
    entry_id: "entry-2",
    name: "Jane",
  });

  it("returns all identities when no list is configured", () => {
    expect(selectIdentities([first, second], config(), hass())).toEqual([
      first,
      second,
    ]);
  });

  it("applies the configured order", () => {
    expect(
      selectIdentities(
        [first, second],
        config({ identities: ["user-2", "user-1"] }),
        hass()
      )
    ).toEqual([second, first]);
  });

  it("accepts entry ids as references", () => {
    expect(
      selectIdentities(
        [first, second],
        config({ identities: ["entry-2", "entry-1"] }),
        hass()
      )
    ).toEqual([second, first]);
  });

  it("returns nothing for an explicitly empty list", () => {
    expect(selectIdentities([first, second], config({ identities: [] }), hass()))
      .toEqual([]);
  });

  it("skips unknown references and duplicates", () => {
    expect(
      selectIdentities(
        [first, second],
        config({ identities: ["missing", "user-1", "entry-1", "user-2"] }),
        hass()
      )
    ).toEqual([first, second]);
  });

  it("filters to the current user's person", () => {
    const max = identity({
      user_id: "user-1",
      entry_id: "entry-1",
      person_entity: "person.max",
    });
    const jane = identity({
      user_id: "user-2",
      entry_id: "entry-2",
      person_entity: "person.jane",
    });
    const state = {
      entity_id: "person.max",
      state: "home",
      attributes: { user_id: "user-1" },
    };
    const result = selectIdentities(
      [max, jane],
      config({ mode: "current_user" }),
      hass({ states: { "person.max": state } })
    );
    expect(result).toEqual([max]);
  });

  it("does not fall back to all identities in current_user mode", () => {
    expect(
      selectIdentities(
        [first, second],
        config({ mode: "current_user" }),
        hass()
      )
    ).toEqual([]);
  });
});

describe("availableIdentities", () => {
  it("excludes already selected identities", () => {
    const first = identity({ user_id: "user-1", entry_id: "entry-1" });
    const second = identity({ user_id: "user-2", entry_id: "entry-2" });
    expect(availableIdentities([first, second], [first])).toEqual([second]);
  });
});

describe("moveItem", () => {
  it("moves an item forward", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
  });

  it("moves an item backward", () => {
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });

  it("returns a copy for invalid positions", () => {
    const source = ["a", "b"];
    const result = moveItem(source, 0, 0);
    expect(result).toEqual(source);
    expect(result).not.toBe(source);
  });
});

describe("normalizeColumns", () => {
  it("defaults to automatic", () => {
    expect(normalizeColumns(undefined)).toBe("auto");
  });

  it("clamps to 1..6", () => {
    expect(normalizeColumns(0)).toBe(1);
    expect(normalizeColumns(10)).toBe(6);
    expect(normalizeColumns(2.6)).toBe(3);
  });
});

describe("personEntitiesForUser", () => {
  it("returns only person entities linked to the user", () => {
    const states = {
      "person.max": {
        entity_id: "person.max",
        state: "home",
        attributes: { user_id: "user-1" },
      },
      "person.jane": {
        entity_id: "person.jane",
        state: "home",
        attributes: { user_id: "user-2" },
      },
    };
    expect(personEntitiesForUser(hass({ states }))).toEqual(["person.max"]);
  });
});

describe("identity helpers", () => {
  it("prefers the stable user id", () => {
    expect(identityKey(identity({ user_id: "user-1", entry_id: "entry-1" })))
      .toBe("user-1");
    expect(identityKey(identity({ user_id: null, entry_id: "entry-1" })))
      .toBe("entry-1");
  });

  it("resolves view paths by user id or entry id", () => {
    const value = identity({ user_id: "user-1", entry_id: "entry-1" });
    expect(
      viewPathFor(value, config({ view_paths: { "user-1": "max" } }))
    ).toBe("max");
    expect(
      viewPathFor(value, config({ view_paths: { "entry-1": "max" } }))
    ).toBe("max");
    expect(viewPathFor(value, config())).toBeUndefined();
  });
});
