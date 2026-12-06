import type {
  HomeAssistant,
  Identity,
  KiloCalmIdentitiesCardConfig,
} from "./types";

export function identityKey(identity: Identity): string {
  return identity.user_id || identity.entry_id;
}

export function personEntitiesForUser(hass: HomeAssistant): string[] {
  const userId = hass.user?.id;
  if (!userId) return [];
  return Object.values(hass.states)
    .filter(
      (state) =>
        state.entity_id.startsWith("person.") &&
        state.attributes.user_id === userId
    )
    .map((state) => state.entity_id);
}

export function selectIdentities(
  all: Identity[],
  config: KiloCalmIdentitiesCardConfig,
  hass: HomeAssistant
): Identity[] {
  if ((config.mode ?? "list") === "current_user") {
    const persons = new Set(personEntitiesForUser(hass));
    return all.filter(
      (identity) =>
        Boolean(identity.person_entity) &&
        persons.has(identity.person_entity as string)
    );
  }

  const refs = config.identities;
  if (refs === undefined) return all;

  const byRef = new Map<string, Identity>();
  for (const identity of all) {
    if (identity.user_id) byRef.set(identity.user_id, identity);
    byRef.set(identity.entry_id, identity);
  }

  const seen = new Set<string>();
  const result: Identity[] = [];
  for (const ref of refs) {
    const identity = byRef.get(ref);
    if (!identity) continue;
    const key = identityKey(identity);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(identity);
  }
  return result;
}

export function availableIdentities(
  all: Identity[],
  selected: Identity[]
): Identity[] {
  const selectedKeys = new Set(selected.map(identityKey));
  return all.filter((identity) => !selectedKeys.has(identityKey(identity)));
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  ) {
    return items.slice();
  }
  const copy = items.slice();
  const [item] = copy.splice(from, 1);
  if (item === undefined) return items.slice();
  copy.splice(to, 0, item);
  return copy;
}

export function normalizeColumns(
  value: number | "auto" | undefined
): number | "auto" {
  if (value === "auto" || value === undefined) return "auto";
  if (!Number.isFinite(value)) return "auto";
  return Math.min(6, Math.max(1, Math.round(value)));
}

export function viewPathFor(
  identity: Identity,
  config: KiloCalmIdentitiesCardConfig
): string | undefined {
  if (!config.view_paths) return undefined;
  return config.view_paths[identityKey(identity)] ?? config.view_paths[identity.entry_id];
}
