"""Config flow for the KiloCalm integration."""

from __future__ import annotations

import base64
import binascii
import logging
from typing import Any

import aiohttp
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import (
    API_BASE_URL_DEV,
    API_BASE_URL_PROD,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DEFAULT_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
    ENV_PRODUCTION,
)

_LOGGER = logging.getLogger(__name__)

STEP_USER_DATA_SCHEMA = vol.Schema(
    {
        vol.Required(CONF_API_KEY): str,
        vol.Optional(CONF_ENVIRONMENT, default=DEFAULT_ENVIRONMENT): vol.In(
            [ENV_DEVELOPMENT, ENV_PRODUCTION]
        ),
    }
)


async def validate_input(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    """Validate the API key and return the title and stable account id."""
    api_key: str = data[CONF_API_KEY]
    env: str = data.get(CONF_ENVIRONMENT, DEFAULT_ENVIRONMENT)
    base_url = API_BASE_URL_PROD if env == ENV_PRODUCTION else API_BASE_URL_DEV

    session = async_get_clientsession(hass)
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
    }

    try:
        async with session.get(
            f"{base_url}/summary", headers=headers, timeout=10
        ) as response:
            if response.status == 401:
                raise InvalidAuth
            response.raise_for_status()
            payload = await response.json()
    except TimeoutError as err:
        raise CannotConnect from err
    except aiohttp.ClientError as err:
        raise CannotConnect from err
    except ValueError as err:
        raise InvalidResponse from err

    if not isinstance(payload, dict):
        raise InvalidResponse

    user_id = payload.get("user_id")
    if not isinstance(user_id, str) or not user_id:
        raise InvalidResponse

    return {"title": _title_from_api_key(api_key), "user_id": user_id}


def _title_from_api_key(api_key: str) -> str:
    """Derive a human readable title from the KiloCalm API key format."""
    title = "KiloCalm"
    if not api_key.startswith("kc_"):
        return title

    try:
        b64_str = api_key[3:]
        padded = b64_str + "=" * (-len(b64_str) % 4)
        decoded = base64.b64decode(padded).decode("utf-8")
        if ":" in decoded:
            parsed_name = decoded.split(":")[0]
            title = f"KiloCalm {parsed_name}"
    except (ValueError, UnicodeDecodeError, binascii.Error):
        # The title is cosmetic; never fail the flow because of it.
        return title
    return title


class KiloCalmConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for KiloCalm."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Handle the initial step."""
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                info = await validate_input(self.hass, user_input)
            except CannotConnect:
                errors["base"] = "cannot_connect"
            except InvalidAuth:
                errors["base"] = "invalid_auth"
            except InvalidResponse:
                errors["base"] = "invalid_response"
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"
            else:
                await self.async_set_unique_id(info["user_id"])
                self._abort_if_unique_id_configured()
                return self.async_create_entry(title=info["title"], data=user_input)

        return self.async_show_form(
            step_id="user", data_schema=STEP_USER_DATA_SCHEMA, errors=errors
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> config_entries.OptionsFlow:
        """Create the options flow."""
        # The current HA OptionsFlow provides self.config_entry; do not pass or
        # assign it in the constructor.
        return KiloCalmOptionsFlowHandler()


class KiloCalmOptionsFlowHandler(config_entries.OptionsFlow):
    """Handle options flow for KiloCalm."""

    @property
    def config_entry(self) -> config_entries.ConfigEntry:
        """Return the config entry (read-only compatibility for HA 2024.11)."""
        entry = self.hass.config_entries.async_get_entry(self.handler)
        if entry is None:
            raise ValueError("KiloCalm config entry not found")
        return entry

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Manage the options."""
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                new_data = dict(self.config_entry.data)
                new_data.update(user_input)
                info = await validate_input(self.hass, new_data)

                if (
                    self.config_entry.unique_id is not None
                    and self.config_entry.unique_id != info["user_id"]
                ):
                    errors["base"] = "account_mismatch"
                else:
                    updates: dict[str, Any] = {"data": new_data}
                    if self.config_entry.unique_id is None:
                        updates["unique_id"] = info["user_id"]
                    self.hass.config_entries.async_update_entry(
                        self.config_entry, **updates
                    )
                    return self.async_create_entry(title="", data={})
            except CannotConnect:
                errors["base"] = "cannot_connect"
            except InvalidAuth:
                errors["base"] = "invalid_auth"
            except InvalidResponse:
                errors["base"] = "invalid_response"
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"

        options_schema = vol.Schema(
            {
                vol.Required(
                    CONF_API_KEY,
                    default=self.config_entry.data.get(CONF_API_KEY),
                ): str,
                vol.Optional(
                    CONF_ENVIRONMENT,
                    default=self.config_entry.data.get(
                        CONF_ENVIRONMENT, DEFAULT_ENVIRONMENT
                    ),
                ): vol.In([ENV_DEVELOPMENT, ENV_PRODUCTION]),
            }
        )

        return self.async_show_form(
            step_id="init", data_schema=options_schema, errors=errors
        )


class CannotConnect(HomeAssistantError):
    """Error to indicate we cannot connect."""


class InvalidAuth(HomeAssistantError):
    """Error to indicate there is invalid auth."""


class InvalidResponse(HomeAssistantError):
    """Error to indicate the API response is missing required data."""
