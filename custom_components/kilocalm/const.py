"""Constants for the KiloCalm integration."""

import logging

DOMAIN = "kilocalm"
LOGGER = logging.getLogger(__package__)

CONF_API_KEY = "api_key"
CONF_ENVIRONMENT = "environment"
CONF_QR_CODE = "qr_code"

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
