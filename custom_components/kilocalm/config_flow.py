"""Config flow for KiloCalm integration."""
from __future__ import annotations

import logging
from typing import Any
import aiohttp
import voluptuous as vol

from homeassistant import config_entries
from homeassistant.const import CONF_NAME
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResult
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import (
    DOMAIN, 
    CONF_API_KEY, 
    CONF_ENVIRONMENT,
    ENV_PRODUCTION,
    ENV_DEVELOPMENT,
    API_BASE_URL_PROD,
    API_BASE_URL_DEV
)

_LOGGER = logging.getLogger(__name__)

STEP_USER_DATA_SCHEMA = vol.Schema(
    {
        vol.Required(CONF_API_KEY): str,
        vol.Optional(CONF_ENVIRONMENT, default=ENV_PRODUCTION): vol.In([ENV_PRODUCTION, ENV_DEVELOPMENT]),
    }
)

async def validate_input(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    """Validate the user input allows us to connect."""
    api_key = data[CONF_API_KEY]
    env = data.get(CONF_ENVIRONMENT, ENV_PRODUCTION)
    base_url = API_BASE_URL_PROD if env == ENV_PRODUCTION else API_BASE_URL_DEV
    
    session = async_get_clientsession(hass)
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json"
    }

    try:
        async with session.get(f"{base_url}/summary", headers=headers, timeout=10) as response:
            if response.status == 401:
                raise InvalidAuth
            response.raise_for_status()
    except aiohttp.ClientError as err:
        raise CannotConnect from err

    # Extract name from api_key if formatted as kc_base64(name:key)
    title = "KiloCalm"
    if api_key.startswith("kc_"):
        try:
            import base64
            # Add padding if needed
            b64_str = api_key[3:]
            padded = b64_str + '=' * (4 - len(b64_str) % 4)
            decoded = base64.b64decode(padded).decode('utf-8')
            if ":" in decoded:
                title = decoded.split(":")[0]
        except Exception:
            pass # Fallback to default title if decoding fails

    return {"title": title}

class ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for KiloCalm."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Handle the initial step."""
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                info = await validate_input(self.hass, user_input)
                return self.async_create_entry(title=info["title"], data=user_input)
            except CannotConnect:
                errors["base"] = "cannot_connect"
            except InvalidAuth:
                errors["base"] = "invalid_auth"
            except Exception:
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"

        return self.async_show_form(
            step_id="user", data_schema=STEP_USER_DATA_SCHEMA, errors=errors
        )

class CannotConnect(HomeAssistantError):
    """Error to indicate we cannot connect."""

class InvalidAuth(HomeAssistantError):
    """Error to indicate there is invalid auth."""
