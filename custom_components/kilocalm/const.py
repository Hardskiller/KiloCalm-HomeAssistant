"""Constants for the KiloCalm integration."""
import logging

DOMAIN = "kilocalm"
LOGGER = logging.getLogger(__package__)

CONF_API_KEY = "api_key"
CONF_ENVIRONMENT = "environment"

ENV_PRODUCTION = "Production"
ENV_DEVELOPMENT = "Development"

API_BASE_URL_PROD = "https://api.kilocalm.de/api/v1/ha"
API_BASE_URL_DEV = "https://api-dev.kilocalm.de/api/v1/ha"

UPDATE_INTERVAL_MINUTES = 30
