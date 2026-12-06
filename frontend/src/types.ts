export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  callWS<T = unknown>(message: Record<string, unknown>): Promise<T>;
  connection: {
    subscribeMessage<T = unknown>(
      callback: (message: T) => void,
      message: Record<string, unknown>
    ): Promise<() => void>;
  };
  locale?: { language?: string };
  language?: string;
  user?: { id: string; name?: string; is_admin?: boolean };
  config: {
    unit_system?: Record<string, string>;
  };
}

export interface Targets {
  calories_kcal?: number | null;
  protein_g?: number | null;
  water_ml?: number | null;
  fiber_g?: number | null;
  steps?: number | null;
  sleep_min?: number | null;
}

export interface Today {
  water_ml?: number | null;
  calories_kcal?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  fiber_g?: number | null;
  fasting_start?: string | null;
}

export interface Identity {
  user_id: string | null;
  entry_id: string;
  name: string;
  person_entity?: string | null;
  entities?: Record<string, string | null>;
  source: string;
  onboarding_completed: boolean;
  gender?: "male" | "female" | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  weight_measured_at?: string | null;
  weight_source?: string | null;
  body_fat_percent?: number | null;
  body_fat_source?: "measured" | "estimated" | null;
  goal_type?: string | null;
  activity_level?: string | null;
  targets: Targets;
  fasting_enabled: boolean;
  today: Today;
}

export interface IdentitiesMessage {
  identities: Identity[];
}

export type Layout = "compact" | "detailed";
export type Mode = "list" | "current_user";

export interface KiloCalmIdentitiesCardConfig {
  type: string;
  title?: string;
  identities?: string[];
  layout?: Layout;
  columns?: number | "auto";
  mode?: Mode;
  view_paths?: Record<string, string>;
  show_demo_badge?: boolean;
}
