# Changelog

## 0.0.6

### Fixed

- Daily water and macro values now use the Home Assistant local calendar day
  instead of the UTC date. Entries between local midnight and UTC midnight are
  no longer attributed to the previous day.

### Added

- Live updates: the integration keeps a long-poll connection to
  `/api/v1/ha/watch` and updates the coordinator as soon as water, macros,
  weight, or fasting data changes. The 30-minute poll remains as a fallback.
- `date` attribute on the daily sensors so the local day is visible.
- Graceful fallback to 30-minute polling when the API does not provide the
  watch endpoint (older API deployments).

### Changed

- Water logged from Home Assistant uses the Home Assistant local day as well.

## 0.0.5

### Added

- Base identity: a `profile` sensor with gender, height, weight, body-fat
  percentage, goal type, activity level, and targets, plus `calorie_goal`,
  `protein_goal`, and `water_goal` sensors for automations.
- New `GET /api/v1/ha/profile` backend contract. Accounts without any profile
  data receive deterministic demo values marked with `source: fallback`.
- Multi-user foundation: link a KiloCalm account to a Home Assistant person and
  optionally share it with additional people in the integration options.
- WebSocket API `kilocalm/identities/list` and `kilocalm/identities/subscribe`
  with server-side visibility filtering for the identity dashboard.
- New `custom:kilocalm-identities-card` with compact and detailed layouts,
  responsive columns, a detail dialog, and a visual editor with drag-and-drop
  reordering. The bundled card is registered automatically as a Lovelace
  resource and respects the Home Assistant language and unit system.
- New `custom:kilocalm-identities` dashboard strategy: an overview view plus
  one view per identity with the detailed profile, macros, fasting, water, and
  weight trackers. Views are generated per logged-in user, so permissions are
  applied before any view is built.
- Frontend build pipeline (Lit + TypeScript + Vite), Vitest unit tests, and CI
  checks that the committed bundle matches the sources.

## 0.0.4

### Added

- QR pairing: show a short-lived QR code in Home Assistant and scan it with the
  KiloCalm app (Profile → Home Assistant / API keys) instead of typing the API
  key. The key is delivered over an outgoing HTTPS request during the
  10-minute pairing window; no inbound connection to Home Assistant is needed.
- The pairing code can also be entered manually in the app. It expires after
  10 minutes and can be claimed only once.
- New config-flow menu: QR pairing (default) or manual API key entry.
- English and German translations for the new pairing steps and errors.

### Security

- The QR code contains the pairing code only, never the API key.
- The API key is bound to a poll secret that Home Assistant keeps in memory and
  that is never shown or scanned.
- After the pairing window the key is no longer delivered, and expired pairing
  requests are cleaned up.

## 0.0.3

### Added

- Macro sensors for calories, protein, carbs, and fat.
- Fasting (TRE) switch and fasting-start timestamp sensor.
- German and English translations, brand assets, and Lovelace dashboard templates.
- Options flow for updating the API key or environment.
- Multi-account service targeting via device or config entry.
- Apache-2.0 license, contributing guide, CI validation, and automated releases.

### Fixed

- Water and weight services now use the backend's canonical `amount_ml` and
  `weight_kg` payload keys.
- Fasting start is exposed as a timezone-aware timestamp instead of a string.
- The options flow no longer breaks on current Home Assistant versions.
- Service failures raise `HomeAssistantError` instead of only writing a log.
- Authentication backend failures are reported as `503` instead of `401`.
- Duplicate accounts are rejected via the stable backend `user_id`.

### Changed

- The Development environment is the default for the beta release. The
  Production environment remains selectable and can become the default once
  the Production API is available again.
- Minimum supported Home Assistant version is 2024.11.0.
- Removed the redundant `aiohttp` manifest requirement and declared a
  config-entry-only `CONFIG_SCHEMA`.
- Normalized the brand icon to the required 256×256 size.
