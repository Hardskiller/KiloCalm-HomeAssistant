# Changelog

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
