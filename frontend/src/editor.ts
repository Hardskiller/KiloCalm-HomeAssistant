import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { t } from "./i18n";
import { availableIdentities, identityKey, moveItem } from "./logic";
import type {
  HomeAssistant,
  IdentitiesMessage,
  Identity,
  KiloCalmIdentitiesCardConfig,
  Layout,
  Mode,
} from "./types";

export class KiloCalmIdentitiesCardEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;

  @state() private _config?: KiloCalmIdentitiesCardConfig;
  @state() private _identities: Identity[] = [];
  @state() private _selected: string[] | null = null;
  @state() private _loading = true;
  @state() private _error: string | null = null;

  private _loaded = false;
  private _dragIndex: number | null = null;

  public setConfig(config: KiloCalmIdentitiesCardConfig): void {
    this._config = { ...config };
    if (config.identities !== undefined) {
      this._selected = [...config.identities];
      this._normalizeSelected();
    } else if (this._identities.length > 0) {
      this._selected = this._identities.map(identityKey);
    }
    if (this.hass) void this._loadIdentities();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("hass") && this.hass) void this._loadIdentities();
  }

  private async _loadIdentities(force = false): Promise<void> {
    if (!this.hass || (this._loaded && !force) || (this._error && !force)) {
      return;
    }
    this._loaded = true;
    this._loading = true;
    this._error = null;
    try {
      const result = await this.hass.callWS<IdentitiesMessage>({
        type: "kilocalm/identities/list",
      });
      this._identities = result.identities ?? [];
      this._normalizeSelected();
      if (this._selected === null) {
        this._selected = this._identities.map(identityKey);
      }
      this._loading = false;
    } catch (err) {
      this._loaded = false;
      this._loading = false;
      this._error = String(err);
    }
  }

  private _normalizeSelected(): void {
    if (this._selected === null) return;
    const byRef = new Map<string, Identity>();
    for (const identity of this._identities) {
      if (identity.user_id) byRef.set(identity.user_id, identity);
      byRef.set(identity.entry_id, identity);
    }
    this._selected = this._selected.map((ref) => {
      const identity = byRef.get(ref);
      return identity ? identityKey(identity) : ref;
    });
  }

  private get _selectedIdentities(): Identity[] {
    if (this._selected === null) return this._identities;
    const byRef = new Map<string, Identity>();
    for (const identity of this._identities) {
      if (identity.user_id) byRef.set(identity.user_id, identity);
      byRef.set(identity.entry_id, identity);
    }
    const seen = new Set<string>();
    const result: Identity[] = [];
    for (const ref of this._selected) {
      const identity = byRef.get(ref);
      if (!identity) continue;
      const key = identityKey(identity);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(identity);
    }
    return result;
  }

  private _commit(patch: Partial<KiloCalmIdentitiesCardConfig> = {}): void {
    if (!this._config) return;
    const next: KiloCalmIdentitiesCardConfig = { ...this._config, ...patch };
    if (this._selected !== null) {
      const allKeys = this._identities.map(identityKey);
      const isUnchangedSelection =
        this._config.identities === undefined &&
        this._selected.length === allKeys.length &&
        this._selected.every((key, index) => key === allKeys[index]);
      if (isUnchangedSelection) {
        delete next.identities;
      } else {
        next.identities = this._selected.slice();
      }
    }
    this._config = next;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: next },
        bubbles: true,
        composed: true,
      })
    );
  }

  private _add(identity: Identity): void {
    const key = identityKey(identity);
    const current = this._selected ?? this._identities.map(identityKey);
    if (current.includes(key)) return;
    this._selected = [...current, key];
    this._commit();
  }

  private _remove(identity: Identity): void {
    if (this._selected === null) return;
    const key = identityKey(identity);
    this._selected = this._selected.filter((ref) => ref !== key);
    this._commit();
  }

  private _move(index: number, delta: number): void {
    const selected = this._selectedIdentities;
    const moving = selected[index];
    const target = selected[index + delta];
    if (!moving || !target || !this._selected) return;
    const refs = this._selected.slice();
    const movingKey = identityKey(moving);
    const targetKey = identityKey(target);
    const from = refs.indexOf(movingKey);
    const to = refs.indexOf(targetKey);
    if (from < 0 || to < 0) return;
    this._selected = moveItem(refs, from, to);
    this._commit();
  }

  private _drop(index: number, event: DragEvent): void {
    event.preventDefault();
    const from =
      this._dragIndex ?? Number(event.dataTransfer?.getData("text/plain"));
    this._dragIndex = null;
    if (!Number.isInteger(from) || from === index) return;
    const selected = this._selectedIdentities;
    const moving = selected[from];
    const target = selected[index];
    if (!moving || !target || !this._selected) return;
    const refs = this._selected.slice();
    const fromIndex = refs.indexOf(identityKey(moving));
    const toIndex = refs.indexOf(identityKey(target));
    if (fromIndex < 0 || toIndex < 0) return;
    this._selected = moveItem(refs, fromIndex, toIndex);
    this._commit();
  }

  private _onKeyDown(index: number, event: KeyboardEvent): void {
    if (!event.altKey) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      this._move(index, -1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      this._move(index, 1);
    }
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;
    return html`
      <div class="editor">
        <h3>${t(this.hass, "editor.title")}</h3>
        <p class="hint">${t(this.hass, "editor.description")}</p>

        <label class="field">
          <span>${t(this.hass, "editor.card_title")}</span>
          <input
            class="text"
            .value=${this._config.title ?? ""}
            @input=${(event: Event) =>
              this._commit({
                title: (event.target as HTMLInputElement).value,
              })}
          />
        </label>

        <div class="row">
          <label class="field">
            <span>${t(this.hass, "editor.layout")}</span>
            <select
              .value=${this._config.layout ?? "compact"}
              @change=${(event: Event) =>
                this._commit({
                  layout: (event.target as HTMLSelectElement)
                    .value as Layout,
                })}
            >
              <option value="compact">${t(this.hass, "editor.compact")}</option>
              <option value="detailed">
                ${t(this.hass, "editor.detailed")}
              </option>
            </select>
          </label>

          <label class="field">
            <span>${t(this.hass, "editor.columns")}</span>
            <select
              .value=${String(this._config.columns ?? "auto")}
              @change=${(event: Event) => {
                const raw = (event.target as HTMLSelectElement).value;
                this._commit({
                  columns: raw === "auto" ? "auto" : Number(raw),
                });
              }}
            >
              <option value="auto">${t(this.hass, "editor.auto")}</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </label>
        </div>

        <label class="field">
          <span>${t(this.hass, "editor.mode")}</span>
          <select
            .value=${this._config.mode ?? "list"}
            @change=${(event: Event) =>
              this._commit({
                mode: (event.target as HTMLSelectElement).value as Mode,
              })}
          >
            <option value="list">${t(this.hass, "editor.mode_list")}</option>
            <option value="current_user">
              ${t(this.hass, "editor.mode_current_user")}
            </option>
          </select>
        </label>

        ${this._config.mode === "current_user"
          ? html`<p class="hint">${t(this.hass, "editor.current_user_hint")}</p>`
          : nothing}

        <h4>${t(this.hass, "editor.identities")}</h4>
        ${this._renderIdentities()}
      </div>
    `;
  }

  private _renderIdentities() {
    if (this._loading) {
      return html`<p class="hint">${t(this.hass, "editor.loading")}</p>`;
    }
    if (this._error) {
      return html`
        <div class="error">
          <p>${t(this.hass, "editor.error")}</p>
          <button @click=${() => this._loadIdentities(true)}>
            ${t(this.hass, "editor.retry")}
          </button>
        </div>
      `;
    }
    if (this._identities.length === 0) {
      return html`<p class="hint">${t(this.hass, "editor.no_identities")}</p>`;
    }

    const selected = this._selectedIdentities;
    const available = availableIdentities(this._identities, selected);

    return html`
      <h5>${t(this.hass, "editor.selected")}</h5>
      ${selected.length === 0
        ? html`<p class="hint">${t(this.hass, "card.empty")}</p>`
        : html`
            <ul class="list" role="list">
              ${selected.map((identity, index) => this._renderSelectedRow(identity, index))}
            </ul>
          `}
      ${available.length > 0
        ? html`
            <h5>${t(this.hass, "editor.available")}</h5>
            <ul class="list" role="list">
              ${available.map((identity) => this._renderAvailableRow(identity))}
            </ul>
          `
        : nothing}
    `;
  }

  private _renderSelectedRow(identity: Identity, index: number) {
    return html`
      <li
        class="row-item"
        draggable="true"
        tabindex="0"
        @dragstart=${(event: DragEvent) => {
          this._dragIndex = index;
          event.dataTransfer?.setData("text/plain", String(index));
          if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
        }}
        @dragover=${(event: DragEvent) => {
          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
        }}
        @drop=${(event: DragEvent) => this._drop(index, event)}
        @keydown=${(event: KeyboardEvent) => this._onKeyDown(index, event)}
      >
        <span class="handle" aria-hidden="true">⋮⋮</span>
        <input
          type="checkbox"
          checked
          aria-label=${t(this.hass, "editor.remove")}
          @change=${() => this._remove(identity)}
        />
        ${this._renderLabel(identity)}
        <button
          class="icon"
          aria-label=${t(this.hass, "editor.move_up")}
          ?disabled=${index === 0}
          @click=${() => this._move(index, -1)}
        >
          ↑
        </button>
        <button
          class="icon"
          aria-label=${t(this.hass, "editor.move_down")}
          ?disabled=${index === this._selectedIdentities.length - 1}
          @click=${() => this._move(index, 1)}
        >
          ↓
        </button>
      </li>
    `;
  }

  private _renderAvailableRow(identity: Identity) {
    return html`
      <li class="row-item">
        <span class="handle" aria-hidden="true"></span>
        <input
          type="checkbox"
          aria-label=${t(this.hass, "editor.add")}
          @change=${() => this._add(identity)}
        />
        ${this._renderLabel(identity)}
      </li>
    `;
  }

  private _renderLabel(identity: Identity) {
    return html`
      <span class="identity-label">
        <span class="name">${identity.name}</span>
        <span class="meta">
          ${identity.person_entity ?? t(this.hass, "editor.no_person")}
          ${identity.source === "fallback"
            ? html` · ${t(this.hass, "editor.source_fallback")}`
            : nothing}
        </span>
      </span>
    `;
  }

  static styles = css`
    .editor {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 4px 0 12px;
    }
    h3,
    h4,
    h5 {
      margin: 0;
      color: var(--primary-text-color);
    }
    h4 {
      margin-top: 8px;
    }
    h5 {
      margin-top: 8px;
      font-size: 0.9em;
      color: var(--secondary-text-color);
    }
    .hint {
      margin: 0;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      color: var(--primary-text-color);
      font-size: 0.9em;
    }
    .row {
      display: flex;
      gap: 12px;
    }
    .row .field {
      flex: 1;
    }
    .text,
    select {
      box-sizing: border-box;
      width: 100%;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      font: inherit;
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      background: var(--secondary-background-color, var(--card-background-color));
      cursor: grab;
    }
    .row-item:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .handle {
      color: var(--secondary-text-color);
      user-select: none;
      letter-spacing: -2px;
    }
    .identity-label {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      color: var(--secondary-text-color);
      font-size: 0.8em;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .icon {
      width: 30px;
      height: 30px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .icon:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .error {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--error-color, #db4437);
    }
    .error p {
      margin: 0;
    }
    .error button {
      padding: 6px 10px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
  `;
}

if (!customElements.get("kilocalm-identities-card-editor")) {
  customElements.define(
    "kilocalm-identities-card-editor",
    KiloCalmIdentitiesCardEditor
  );
}

declare global {
  interface HTMLElementTagNameMap {
    "kilocalm-identities-card-editor": KiloCalmIdentitiesCardEditor;
  }
}
