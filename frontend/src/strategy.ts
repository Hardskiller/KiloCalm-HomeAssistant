import { t } from "./i18n";
import { identityKey, selectIdentities } from "./logic";
import type {
  HomeAssistant,
  IdentitiesMessage,
  Identity,
  KiloCalmIdentitiesCardConfig,
  Layout,
} from "./types";

type LovelaceCardConfig = Record<string, unknown>;
type LovelaceViewConfig = Record<string, unknown>;

export interface KiloCalmIdentitiesStrategyConfig {
  type: string;
  title?: string;
  identities?: string[];
  layout?: Layout;
  columns?: number | "auto";
}

interface StrategyEntry {
  type: string;
  strategyType: "dashboard";
  name: string;
  description: string;
  documentationURL?: string;
}

export function identityViewPath(identity: Identity): string {
  const key = identityKey(identity).replace(/[^a-zA-Z0-9]/g, "");
  return `identity-${key.slice(0, 12) || "unknown"}`;
}

export function buildIdentityCard(identity: Identity): LovelaceCardConfig {
  return {
    type: "custom:kilocalm-identities-card",
    identities: [identityKey(identity)],
    layout: "detailed",
    columns: 1,
    mode: "list",
    show_demo_badge: true,
  };
}

function entityMap(identity: Identity): Record<string, string | null> {
  return identity.entities ?? {};
}

function entityCards(
  entities: Record<string, string | null>,
  entries: Array<{
    key: string;
    name: string;
    icon?: string;
  }>
): Array<Record<string, unknown>> {
  const result: Array<Record<string, unknown>> = [];
  for (const { key, name, icon } of entries) {
    const entity = entities[key];
    if (!entity) continue;
    result.push({
      entity,
      name,
      ...(icon ? { icon } : {}),
    });
  }
  return result;
}

export function buildTrackerCards(
  identity: Identity,
  hass: HomeAssistant
): LovelaceCardConfig[] {
  const entities = entityMap(identity);
  const cards: LovelaceCardConfig[] = [];

  const macroCards = entityCards(entities, [
    {
      key: "calories_today",
      name: t(hass, "card.calories"),
      icon: "mdi:food-apple",
    },
    {
      key: "protein_today",
      name: t(hass, "card.protein"),
      icon: "mdi:food-drumstick",
    },
    { key: "carbs_today", name: t(hass, "card.carbs"), icon: "mdi:wheat" },
    { key: "fat_today", name: t(hass, "card.fat"), icon: "mdi:butter" },
  ]);
  if (macroCards.length > 0) {
    cards.push({
      type: "grid",
      columns: 4,
      square: false,
      title: t(hass, "strategy.macros_today"),
      cards: macroCards,
    });
  }

  const fastingEntities = entityCards(entities, [
    {
      key: "tre_session",
      name: t(hass, "card.fasting"),
      icon: "mdi:timer-outline",
    },
    { key: "tre_session_active", name: t(hass, "card.fasting_active") },
  ]);
  if (fastingEntities.length > 0) {
    cards.push({
      type: "entities",
      title: t(hass, "strategy.fasting"),
      entities: fastingEntities,
    });
  }

  const trackerEntities = entityCards(entities, [
    { key: "water_today", name: t(hass, "card.water"), icon: "mdi:cup-water" },
    { key: "weight", name: t(hass, "card.weight"), icon: "mdi:scale-bathroom" },
    {
      key: "weight_tendency_7d",
      name: t(hass, "card.trend"),
      icon: "mdi:chart-line",
    },
  ]);
  if (trackerEntities.length > 0) {
    cards.push({
      type: "entities",
      title: t(hass, "strategy.tracker"),
      entities: trackerEntities,
    });
    cards.push({
      type: "button",
      name: t(hass, "strategy.add_water"),
      icon: "mdi:water-plus",
      tap_action: {
        action: "call-service",
        service: "kilocalm.log_water",
        data: {
          config_entry_id: identity.entry_id,
          amount_ml: 250,
        },
      },
    });
  }

  return cards;
}

export function buildIdentityView(
  identity: Identity,
  hass: HomeAssistant
): LovelaceViewConfig {
  return {
    title: identity.name,
    path: identityViewPath(identity),
    icon: "mdi:account-circle",
    cards: [buildIdentityCard(identity), ...buildTrackerCards(identity, hass)],
  };
}

export function buildOverviewView(
  identities: Identity[],
  config: KiloCalmIdentitiesStrategyConfig,
  hass: HomeAssistant
): LovelaceViewConfig {
  const viewPaths: Record<string, string> = {};
  for (const identity of identities) {
    viewPaths[identityKey(identity)] = identityViewPath(identity);
  }

  const card: KiloCalmIdentitiesCardConfig & LovelaceCardConfig = {
    type: "custom:kilocalm-identities-card",
    identities: identities.map(identityKey),
    layout: config.layout ?? "compact",
    columns: config.columns ?? "auto",
    mode: "list",
    view_paths: viewPaths,
    show_demo_badge: true,
  };

  return {
    title: config.title || t(hass, "strategy.overview"),
    path: "overview",
    icon: "mdi:account-group",
    cards: [card],
  };
}

class KiloCalmIdentitiesStrategy extends HTMLElement {
  static registryDependencies = ["entities"];
  static noEditor = true;

  static getCreateSuggestions(hass: HomeAssistant): {
    title: string;
    icon: string;
  } {
    return { title: t(hass, "strategy.title"), icon: "mdi:account-group" };
  }

  static async generate(
    config: KiloCalmIdentitiesStrategyConfig,
    hass: HomeAssistant
  ): Promise<{ title: string; views: LovelaceViewConfig[] }> {
    const title = config.title || t(hass, "strategy.title");

    try {
      const result = await hass.callWS<IdentitiesMessage>({
        type: "kilocalm/identities/list",
      });
      const identities = selectIdentities(
        result.identities ?? [],
        {
          type: "custom:kilocalm-identities-card",
          mode: "list",
          identities: config.identities,
        },
        hass
      );

      return {
        title,
        views: [
          buildOverviewView(identities, config, hass),
          ...identities.map((identity) => buildIdentityView(identity, hass)),
        ],
      };
    } catch (_err) {
      return {
        title,
        views: [
          {
            title: t(hass, "strategy.overview"),
            path: "overview",
            icon: "mdi:account-group",
            cards: [
              {
                type: "markdown",
                content: `${t(hass, "strategy.error")}\n\n[${t(hass, "card.open_settings")}](/config/integrations/integration/kilocalm)`,
              },
            ],
          },
        ],
      };
    }
  }
}

if (!customElements.get("ll-strategy-dashboard-kilocalm-identities")) {
  customElements.define(
    "ll-strategy-dashboard-kilocalm-identities",
    KiloCalmIdentitiesStrategy
  );
}

const strategyRegistry = ((
  window as unknown as { customStrategies?: StrategyEntry[] }
).customStrategies ??= []);

if (
  !strategyRegistry.some((entry) => entry.type === "kilocalm-identities")
) {
  strategyRegistry.push({
    type: "kilocalm-identities",
    strategyType: "dashboard",
    name: "KiloCalm identities",
    description: "Overview and one view per KiloCalm identity.",
    documentationURL: "https://kilocalm.de",
  });
}

declare global {
  interface HTMLElementTagNameMap {
    "ll-strategy-dashboard-kilocalm-identities": KiloCalmIdentitiesStrategy;
  }
}
