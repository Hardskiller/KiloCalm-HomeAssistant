"""Constants for the KiloCalm integration."""

import json
import logging
from pathlib import Path

DOMAIN = "kilocalm"
LOGGER = logging.getLogger(__package__)

# Keep the frontend cache-busting query in sync with the manifest without a
# second hard-coded version string.
VERSION: str = json.loads(
    (Path(__file__).parent / "manifest.json").read_text(encoding="utf-8")
)["version"]

CONF_API_KEY = "api_key"
CONF_ENVIRONMENT = "environment"
CONF_QR_CODE = "qr_code"
CONF_PERSON_ENTITY = "person_entity"
CONF_VISIBLE_TO = "visible_to"

# Dispatcher signal: a coordinator refreshed, so identity subscribers should
# push a fresh payload.
SIGNAL_IDENTITIES_UPDATED = f"{DOMAIN}_identities_updated"

ENV_PRODUCTION = "Production"
ENV_DEVELOPMENT = "Development"

# v0.0.3 is a beta release while the Production API is frozen. The environment
# selector stays in place so switching the default back to Production is a
# one-line change once the Production API is live again.
DEFAULT_ENVIRONMENT = ENV_DEVELOPMENT

API_BASE_URL_PROD = "https://api.kilocalm.de/api/v1/ha"
API_BASE_URL_DEV = "https://api-dev.kilocalm.de/api/v1/ha"

# QR pairing lives next to (not below) the API-key protected /ha/ routes.
PAIRING_BASE_URL_PROD = "https://api.kilocalm.de/api/v1/pairing/ha"
PAIRING_BASE_URL_DEV = "https://api-dev.kilocalm.de/api/v1/pairing/ha"
PAIRING_TTL_MINUTES = 10

UPDATE_INTERVAL_MINUTES = 30
