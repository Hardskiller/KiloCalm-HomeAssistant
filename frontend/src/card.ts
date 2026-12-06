import { LitElement, css, html, nothing } from "lit";
import { property, query, state } from "lit/decorators.js";
import {
  formatBodyFat,
  formatHeight,
  formatKcal,
  formatMass,
  formatSleep,
  formatSteps,
  formatTime,
  formatVolume,
  formatWeight,
  initials,
} from "./format";
import { label, t, type TranslationKey } from "./i18n";
import {
  normalizeColumns,
  selectIdentities,
  viewPathFor,
} from "./logic";
import type {
  HomeAssistant,
  IdentitiesMessage,
  Identity,
  KiloCalmIdentitiesCardConfig,
} from "./types";

export class KiloCalmIdentitiesCard extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;

  @state() private _config?: KiloCalmIdentitiesCardConfig;
  @state() private _identities: Identity[] = [];
  @state() private _loading = true;
  @state() private _error: string | null = null;
  @state() private _dialogIdentity: Identity | null = null;

  @query("dialog") private _dialog?: HTMLDialogElement;

  private _subscribed = false;
  private _unsubscribe?: () => void;

  public setConfig(config: KiloCalmIdentitiesCardConfig): void {
    if (!config || typeof config !== "object") {
      throw new Error("Invalid KiloCalm identities card configuration");
    }
    this._config = {
      layout: "compact",
      columns: "auto",
      mode: "list",
      show_demo_badge: true,
      ...config,
    };
  }

  public static getStubConfig(): Partial<KiloCalmIdentitiesCardConfig> {
    return {
      layout: "compact",
      columns: "auto",
      mode: "list",
      show_demo_badge: true,
    };
  }

  public static getConfigElement(): HTMLElement {
    return document.createElement("kilocalm-identities-card-editor");
  }

  public getCardSize(): number {
    return this._config?.layout === "detailed" ? 7 : 3;
  }

  public getGridOptions(): Record<string, number> {
    return { columns: 12, min_columns: 6, min_rows: 2 };
  }

  public connectedCallback(): void {
    super.connectedCallback();
    if (this.hass) void this._subscribe();
  }

  public disconnectedCallback(): void {
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    this._subscribed = false;
    super.disconnectedCallback();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("hass") && this.hass && !this._subscribed && !this._error) {
      void this._subscribe();
    }
    if (changed.has("_dialogIdentity")) {
      this._syncDialog();
    }
  }

  private async _subscribe(force = false): Promise<void> {
    if (!this.hass || (this._subscribed && !force)) return;
    this._unsubscribe?.();
    this._subscribed = true;
    this._loading = true;
    this._error = null;

    try {
      const unsubscribe =
        await this.hass.connection.subscribeMessage<IdentitiesMessage>(
          (message) => {
            this._identities = message.identities ?? [];
            this._loading = false;
          },
          { type: "kilocalm/identities/subscribe" }
        );
      if (!this.isConnected) {
        unsubscribe();
        this._subscribed = false;
        return;
      }
      this._unsubscribe = unsubscribe;
    } catch (err) {
      this._subscribed = false;
      this._loading = false;
      this._error = String(err);
    }
  }

  private _syncDialog(): void {
    this.updateComplete.then(() => {
      if (this._dialogIdentity) {
        if (this._dialog && !this._dialog.open) {
          this._dialog.showModal();
        }
      } else if (this._dialog?.open) {
        this._dialog.close();
      }
    });
  }

  private get _visibleIdentities(): Identity[] {
    if (!this._config || !this.hass) return [];
    return selectIdentities(this._identities, this._config, this.hass);
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;
    const identities = this._visibleIdentities;
    return html`
      <ha-card>
        ${this._config.title
          ? html`<h1 class="card-header">${this._config.title}</h1>`
          : nothing}
        <div class="card-content">
          ${this._loading
            ? this._renderLoading()
            : this._error
              ? this._renderError()
              : this._renderBody(identities)}
        </div>
      </ha-card>
      ${this._renderDialog()}
    `;
  }

  private _renderLoading() {
    return html`
      <div class="state">
        <span class="spinner" aria-hidden="true"></span>
        <span>${t(this.hass, "card.loading")}</span>
      </div>
    `;
  }

  private _renderError() {
    return html`
      <div class="state error">
        <span>${t(this.hass, "card.error")}</span>
        <button @click=${() => this._subscribe(true)}>
          ${t(this.hass, "card.retry")}
        </button>
      </div>
    `;
  }

  private _renderBody(identities: Identity[]) {
    if (identities.length === 0) {
      const action = {
        label: "card.open_settings" as TranslationKey,
        path: "/config/integrations/integration/kilocalm",
      };
      if ((this._config?.mode ?? "list") === "current_user") {
        return this._renderState(
          "card.no_person",
          "card.no_person_hint",
          action
        );
      }
      return this._renderState("card.empty", "card.empty_hint", action);
    }

    const columns = normalizeColumns(this._config?.columns);
    const style =
      columns === "auto" ? "" : `--kc-columns: ${String(columns)};`;
    return html`
      <div class="grid ${columns === "auto" ? "auto" : "fixed"}" style=${style}>
        ${identities.map((identity) => this._renderTile(identity))}
      </div>
    `;
  }

  private _renderState(
    titleKey: TranslationKey,
    hintKey: TranslationKey,
    action?: { label: TranslationKey; path: string }
  ) {
    return html`
      <div class="state empty">
        <strong>${t(this.hass, titleKey)}</strong>
        <span>${t(this.hass, hintKey)}</span>
        ${action
          ? html`<button @click=${() => this._navigate(action.path)}>
              ${t(this.hass, action.label)}
            </button>`
          : nothing}
      </div>
    `;
  }

  private _renderTile(identity: Identity) {
    return html`
      <div
        class="tile"
        role="button"
        tabindex="0"
        @click=${() => this._openDialog(identity)}
        @keydown=${(event: KeyboardEvent) =>
          this._tileKeyDown(event, identity)}
      >
        <div class="tile-head">
          ${this._renderAvatar(identity)}
          <span class="tile-title">
            <span class="name">${identity.name}</span>
            ${this._renderDemoBadge(identity)}
          </span>
        </div>
        ${identity.source === "unavailable"
          ? html`<p class="muted">${t(this.hass, "card.unavailable")}</p>`
          : nothing}
        ${(this._config?.layout ?? "compact") === "detailed"
          ? this._renderDetailed(identity)
          : this._renderCompact(identity)}
      </div>
    `;
  }

  private _renderAvatar(identity: Identity) {
    const state = identity.person_entity
      ? this.hass.states[identity.person_entity]
      : undefined;
    const picture = state?.attributes.entity_picture;
    if (typeof picture === "string" && picture) {
      return html`<img class="avatar" src=${picture} alt="" />`;
    }
    return html`<span class="avatar initials">${initials(identity.name)}</span>`;
  }

  private _renderDemoBadge(identity: Identity) {
    if (identity.source !== "fallback" || this._config?.show_demo_badge === false) {
      return nothing;
    }
    return html`<span class="badge">${t(this.hass, "card.demo")}</span>`;
  }

  private _renderCompact(identity: Identity) {
    const targets = identity.targets ?? {};
    return html`
      <div class="primary">
        <div class="metric">
          <span class="value"
            >${formatWeight(this.hass, identity.weight_kg)}</span
          >
          <span class="metric-label">${t(this.hass, "card.weight")}</span>
        </div>
        <div class="metric">
          <span class="value"
            >${formatBodyFat(this.hass, identity.body_fat_percent)}</span
          >
          <span class="metric-label">${t(this.hass, "card.body_fat")}</span>
        </div>
      </div>
      <div class="chips">
        ${targets.calories_kcal != null
          ? this._renderChip(
              formatKcal(this.hass, targets.calories_kcal),
              t(this.hass, "card.calories")
            )
          : nothing}
        ${targets.protein_g != null
          ? this._renderChip(
              formatMass(this.hass, targets.protein_g),
              t(this.hass, "card.protein")
            )
          : nothing}
        ${targets.water_ml != null
          ? this._renderChip(
              formatVolume(this.hass, targets.water_ml),
              t(this.hass, "card.water")
            )
          : nothing}
      </div>
    `;
  }

  private _renderChip(value: string, labelText: string) {
    return html`<span class="chip" title=${labelText}>${value}</span>`;
  }

  private _renderDetailed(identity: Identity) {
    return html`
      <div class="detail-grid">
        ${this._renderDetailRow(
          t(this.hass, "card.gender"),
          label(this.hass, "gender", identity.gender) || "–"
        )}
        ${this._renderDetailRow(
          t(this.hass, "card.height"),
          formatHeight(this.hass, identity.height_cm)
        )}
        ${this._renderDetailRow(
          t(this.hass, "card.goal"),
          label(this.hass, "goal", identity.goal_type) || "–"
        )}
        ${this._renderDetailRow(
          t(this.hass, "card.activity"),
          label(this.hass, "activity", identity.activity_level) || "–"
        )}
      </div>

      <h3 class="section">${t(this.hass, "card.targets")}</h3>
      ${this._renderTargets(identity)}

      <h3 class="section">${t(this.hass, "card.today")}</h3>
      ${this._renderToday(identity)}
    `;
  }

  private _renderTargets(identity: Identity) {
    const target = identity.targets ?? {};
    const values = [
      [t(this.hass, "card.calories"), formatKcal(this.hass, target.calories_kcal)],
      [t(this.hass, "card.protein"), formatMass(this.hass, target.protein_g)],
      [t(this.hass, "card.water"), formatVolume(this.hass, target.water_ml)],
      [t(this.hass, "card.fiber"), formatMass(this.hass, target.fiber_g)],
      [t(this.hass, "card.steps"), formatSteps(this.hass, target.steps)],
      [t(this.hass, "card.sleep"), formatSleep(this.hass, target.sleep_min)],
    ];
    if (
      target.calories_kcal == null &&
      target.protein_g == null &&
      target.water_ml == null &&
      target.fiber_g == null &&
      target.steps == null &&
      target.sleep_min == null
    ) {
      return html`<p class="muted">${t(this.hass, "card.no_targets")}</p>`;
    }
    return html`
      <div class="detail-grid">
        ${values.map(([name, value]) =>
          this._renderDetailRow(name as string, value as string)
        )}
      </div>
    `;
  }

  private _renderToday(identity: Identity) {
    const today = identity.today ?? {};
    return html`
      <div class="detail-grid">
        ${this._renderDetailRow(
          t(this.hass, "card.water"),
          formatVolume(this.hass, today.water_ml)
        )}
        ${this._renderDetailRow(
          t(this.hass, "card.calories"),
          formatKcal(this.hass, today.calories_kcal)
        )}
        ${this._renderDetailRow(
          t(this.hass, "card.protein"),
          formatMass(this.hass, today.protein_g)
        )}
        ${this._renderDetailRow(
          t(this.hass, "card.fasting"),
          today.fasting_start
            ? formatTime(this.hass, today.fasting_start)
            : "–"
        )}
      </div>
    `;
  }

  private _renderDetailRow(name: string, value: string) {
    return html`
      <div class="detail-row">
        <span class="detail-name">${name}</span>
        <span class="detail-value">${value}</span>
      </div>
    `;
  }

  private _tileKeyDown(event: KeyboardEvent, identity: Identity): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this._openDialog(identity);
    }
  }

  private _openDialog(identity: Identity): void {
    this._dialogIdentity = identity;
  }

  private _closeDialog(): void {
    this._dialog?.close();
  }

  private _renderDialog() {
    const identity = this._dialogIdentity;
    if (!identity || !this._config) return nothing;
    const viewPath = viewPathFor(identity, this._config);
    return html`
      <dialog
        @close=${() => {
          this._dialogIdentity = null;
        }}
      >
        <div class="dialog-content">
          <div class="dialog-head">
            <div class="tile-head">
              ${this._renderAvatar(identity)}
              <span class="tile-title">
                <span class="name">${identity.name}</span>
                ${this._renderDemoBadge(identity)}
              </span>
            </div>
            <button
              class="close"
              aria-label=${t(this.hass, "card.close")}
              @click=${this._closeDialog}
            >
              ✕
            </button>
          </div>

          ${identity.source === "unavailable"
            ? html`<p class="muted">${t(this.hass, "card.unavailable")}</p>`
            : nothing}
          ${this._renderDetailed(identity)}
          ${viewPath
            ? html`<button
                class="primary-button"
                @click=${() => this._navigate(viewPath)}
              >
                ${t(this.hass, "card.open_view")}
              </button>`
            : nothing}
        </div>
      </dialog>
    `;
  }

  private _navigate(viewPath: string): void {
    const target = this._resolveViewUrl(viewPath);
    this._dialog?.close();
    window.history.pushState(null, "", target);
    window.dispatchEvent(new CustomEvent("location-changed"));
  }

  private _resolveViewUrl(viewPath: string): string {
    if (viewPath.startsWith("/")) return viewPath;
    const segments = window.location.pathname.split("/").filter(Boolean);
    if (segments.length >= 3) {
      return `/${[...segments.slice(0, -1), viewPath].join("/")}`;
    }
    return `/${[...segments, viewPath].join("/")}`;
  }

  static styles = css`
    :host {
      display: block;
    }
    ha-card {
      overflow: hidden;
    }
    .card-header {
      margin: 0;
      padding: 16px 16px 0;
      font-size: 1.15rem;
      font-weight: 500;
      color: var(--primary-text-color);
    }
    .card-content {
      padding: 16px;
    }
    .grid {
      display: grid;
      gap: 12px;
    }
    .grid.auto {
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }
    .grid.fixed {
      grid-template-columns: repeat(var(--kc-columns, 1), minmax(0, 1fr));
    }
    .tile {
      box-sizing: border-box;
      padding: 14px;
      border: 1px solid var(--divider-color);
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      cursor: pointer;
      text-align: left;
      transition:
        border-color 120ms ease,
        box-shadow 120ms ease;
    }
    .tile:hover,
    .tile:focus-visible {
      border-color: var(--primary-color);
      outline: none;
      box-shadow: 0 0 0 1px var(--primary-color);
    }
    .tile-head {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 42px;
      height: 42px;
      flex: 0 0 42px;
      border-radius: 50%;
      object-fit: cover;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-weight: 600;
    }
    .tile-title {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
    }
    .badge {
      align-self: flex-start;
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--warning-color, #ff9800);
      color: #fff;
      font-size: 0.7em;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .primary {
      display: flex;
      gap: 20px;
      margin-top: 12px;
    }
    .metric {
      display: flex;
      flex-direction: column;
    }
    .value {
      font-size: 1.3rem;
      font-weight: 600;
      color: var(--primary-text-color);
    }
    .metric-label {
      color: var(--secondary-text-color);
      font-size: 0.8em;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }
    .chip {
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--secondary-background-color, rgba(128, 128, 128, 0.12));
      color: var(--secondary-text-color);
      font-size: 0.8em;
      white-space: nowrap;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
      margin-top: 10px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    .detail-name {
      color: var(--secondary-text-color);
      font-size: 0.85em;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .detail-value {
      font-size: 0.85em;
      font-weight: 500;
      text-align: right;
      white-space: nowrap;
    }
    .section {
      margin: 14px 0 0;
      font-size: 0.75em;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--secondary-text-color);
    }
    .muted {
      margin: 10px 0 0;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }
    .state {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      color: var(--secondary-text-color);
    }
    .state.error {
      color: var(--error-color, #db4437);
    }
    .state button {
      padding: 6px 10px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .state.empty strong {
      color: var(--primary-text-color);
    }
    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid var(--divider-color);
      border-top-color: var(--primary-color);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    dialog {
      width: min(560px, 92vw);
      max-height: 88vh;
      padding: 0;
      border: none;
      border-radius: var(--ha-card-border-radius, 14px);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.35);
    }
    dialog::backdrop {
      background: rgba(0, 0, 0, 0.5);
    }
    .dialog-content {
      max-height: 88vh;
      overflow: auto;
      padding: 18px;
    }
    .dialog-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .close {
      flex: 0 0 auto;
      width: 32px;
      height: 32px;
      border: 1px solid var(--divider-color);
      border-radius: 50%;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .primary-button {
      width: 100%;
      margin-top: 16px;
      padding: 10px 14px;
      border: none;
      border-radius: 8px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    @media (max-width: 600px) {
      .grid {
        grid-template-columns: 1fr;
      }
      .detail-grid {
        grid-template-columns: 1fr;
      }
    }
  `;
}

if (!customElements.get("kilocalm-identities-card")) {
  customElements.define("kilocalm-identities-card", KiloCalmIdentitiesCard);
}

declare global {
  interface HTMLElementTagNameMap {
    "kilocalm-identities-card": KiloCalmIdentitiesCard;
  }
}

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  documentationURL?: string;
}

const customCards = ((window as unknown as { customCards?: CustomCardEntry[] })
  .customCards ??= []);

customCards.push({
  type: "kilocalm-identities-card",
  name: "KiloCalm identities",
  description: "Show one or more KiloCalm base identities.",
  preview: true,
  documentationURL: "https://kilocalm.de",
});
