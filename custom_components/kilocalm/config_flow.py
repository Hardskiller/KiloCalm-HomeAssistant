"""Config flow for the KiloCalm integration."""

from __future__ import annotations

import base64
import binascii
import logging
from typing import Any
from urllib.parse import quote

import aiohttp
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import (
    EntitySelector,
    EntitySelectorConfig,
    QrCodeSelector,
    QrCodeSelectorConfig,
    QrErrorCorrectionLevel,
)

from .const import (
    API_BASE_URL_DEV,
    API_BASE_URL_PROD,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    CONF_PERSON_ENTITY,
    CONF_QR_CODE,
    CONF_VISIBLE_TO,
    DEFAULT_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
    ENV_PRODUCTION,
    PAIRING_BASE_URL_DEV,
    PAIRING_BASE_URL_PROD,
    PAIRING_TTL_MINUTES,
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

STEP_PAIR_ENV_SCHEMA = vol.Schema(
    {
        vol.Optional(CONF_ENVIRONMENT, default=DEFAULT_ENVIRONMENT): vol.In(
            [ENV_DEVELOPMENT, ENV_PRODUCTION]
        ),
    }
)


def _pairing_base_url(environment: str) -> str:
    """Return the pairing endpoint for the selected environment."""
    if environment == ENV_PRODUCTION:
        return PAIRING_BASE_URL_PROD
    return PAIRING_BASE_URL_DEV


def _qr_schema(code: str) -> vol.Schema:
    """Build a form that only displays the pairing QR code."""
    return vol.Schema(
        {
            vol.Optional(CONF_QR_CODE): QrCodeSelector(
                QrCodeSelectorConfig(
                    data=f"KC-PAIR:{code}",
                    scale=6,
                    error_correction_level=QrErrorCorrectionLevel.QUARTILE,
                )
            )
        }
    )


def _as_entity_list(value: Any) -> list[str]:
    """Normalize a single entity id or a selector list to a string list."""
    if isinstance(value, str):
        return [value] if value else []
    if isinstance(value, list):
        return [item for item in value if isinstance(item, str) and item]
    return []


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

    def __init__(self) -> None:
        """Initialize the pairing state for the QR flow."""
        super().__init__()
        self._environment: str = DEFAULT_ENVIRONMENT
        self._pair_code: str | None = None
        self._pair_secret: str | None = None

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Offer QR pairing (default) or manual API key entry."""
        return self.async_show_menu(
            step_id="user",
            menu_options=["pair", "manual"],
        )

    async def async_step_manual(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Handle manual API key entry."""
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
            step_id="manual", data_schema=STEP_USER_DATA_SCHEMA, errors=errors
        )

    async def async_step_pair(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Select the environment before creating the pairing request."""
        errors: dict[str, str] = {}
        if user_input is not None:
            self._environment = user_input.get(CONF_ENVIRONMENT, DEFAULT_ENVIRONMENT)
            try:
                await self._async_create_pairing()
            except CannotConnect:
                errors["base"] = "cannot_connect"
            except InvalidResponse:
                errors["base"] = "invalid_response"
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"
            else:
                return await self.async_step_pair_qr()

        return self.async_show_form(
            step_id="pair", data_schema=STEP_PAIR_ENV_SCHEMA, errors=errors
        )

    async def async_step_pair_qr(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.FlowResult:
        """Show the pairing QR code and check it after the user confirms."""
        errors: dict[str, str] = {}

        if user_input is not None and self._pair_code is not None:
            try:
                payload = await self._async_pairing_status()
            except InvalidPairing:
                errors["base"] = "pairing_expired"
                self._reset_pairing()
            except CannotConnect:
                errors["base"] = "cannot_connect"
            except InvalidResponse:
                errors["base"] = "invalid_response"
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"
            else:
                state = payload.get("status")
                if state == "claimed":
                    api_key = payload.get("api_key")
                    if isinstance(api_key, str) and api_key:
                        data = {
                            CONF_API_KEY: api_key,
                            CONF_ENVIRONMENT: self._environment,
                        }
                        try:
                            info = await validate_input(self.hass, data)
                        except CannotConnect:
                            errors["base"] = "cannot_connect"
                        except InvalidAuth:
                            errors["base"] = "invalid_auth"
                            self._reset_pairing()
                        except InvalidResponse:
                            errors["base"] = "invalid_response"
                            self._reset_pairing()
                        except Exception:  # pylint: disable=broad-except
                            _LOGGER.exception("Unexpected exception")
                            errors["base"] = "unknown"
                        else:
                            await self.async_set_unique_id(info["user_id"])
                            self._abort_if_unique_id_configured()
                            return self.async_create_entry(
                                title=info["title"], data=data
                            )
                    else:
                        errors["base"] = "pairing_expired"
                        self._reset_pairing()
                elif state == "expired":
                    errors["base"] = "pairing_expired"
                    self._reset_pairing()
                elif state == "pending":
                    errors["base"] = "pairing_pending"
                else:
                    errors["base"] = "invalid_response"

        if self._pair_code is None:
            try:
                await self._async_create_pairing()
            except CannotConnect:
                errors["base"] = "cannot_connect"
                return self.async_show_form(
                    step_id="pair",
                    data_schema=STEP_PAIR_ENV_SCHEMA,
                    errors=errors,
                )
            except InvalidResponse:
                errors["base"] = "invalid_response"
                return self.async_show_form(
                    step_id="pair",
                    data_schema=STEP_PAIR_ENV_SCHEMA,
                    errors=errors,
                )
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"
                return self.async_show_form(
                    step_id="pair",
                    data_schema=STEP_PAIR_ENV_SCHEMA,
                    errors=errors,
                )

        return self.async_show_form(
            step_id="pair_qr",
            data_schema=_qr_schema(self._pair_code),
            description_placeholders={
                "code": self._pair_code,
                "minutes": str(PAIRING_TTL_MINUTES),
            },
            errors=errors,
        )

    async def _async_create_pairing(self) -> None:
        """Create a short-lived pairing request on the KiloCalm API."""
        session = async_get_clientsession(self.hass)
        location = (self.hass.config.location_name or "").strip()
        name = (
            "Home Assistant"
            if not location or location.lower() == "home assistant"
            else f"Home Assistant {location}"
        )

        try:
            async with session.post(
                _pairing_base_url(self._environment),
                json={"name": name},
                timeout=10,
            ) as response:
                if response.status >= 500:
                    raise CannotConnect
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

        code = payload.get("code")
        secret = payload.get("secret")
        if not isinstance(code, str) or not isinstance(secret, str):
            raise InvalidResponse
        if not code or not secret:
            raise InvalidResponse

        self._pair_code = code
        self._pair_secret = secret

    async def _async_pairing_status(self) -> dict[str, Any]:
        """Fetch the status of the active pairing request."""
        if self._pair_code is None or self._pair_secret is None:
            raise InvalidPairing

        session = async_get_clientsession(self.hass)
        url = f"{_pairing_base_url(self._environment)}/{quote(self._pair_code)}"
        headers = {
            "X-Pairing-Secret": self._pair_secret,
            "Accept": "application/json",
        }

        try:
            async with session.get(url, headers=headers, timeout=10) as response:
                if response.status in (403, 404):
                    raise InvalidPairing
                if response.status >= 500:
                    raise CannotConnect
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
        return payload

    def _reset_pairing(self) -> None:
        """Forget the current request so a fresh QR code can be created."""
        self._pair_code = None
        self._pair_secret = None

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
                    person_entity = user_input.get(CONF_PERSON_ENTITY)
                    return self.async_create_entry(
                        title="",
                        data={
                            CONF_PERSON_ENTITY: person_entity or None,
                            CONF_VISIBLE_TO: _as_entity_list(
                                user_input.get(CONF_VISIBLE_TO)
                            ),
                        },
                    )
            except CannotConnect:
                errors["base"] = "cannot_connect"
            except InvalidAuth:
                errors["base"] = "invalid_auth"
            except InvalidResponse:
                errors["base"] = "invalid_response"
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"

        options_fields: dict[Any, Any] = {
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

        person_entity = self.config_entry.options.get(CONF_PERSON_ENTITY)
        person_key = (
            vol.Optional(CONF_PERSON_ENTITY, default=person_entity)
            if person_entity
            else vol.Optional(CONF_PERSON_ENTITY)
        )
        options_fields[person_key] = EntitySelector(
            EntitySelectorConfig(domain="person")
        )

        visible_to = self.config_entry.options.get(CONF_VISIBLE_TO, [])
        options_fields[
            vol.Optional(CONF_VISIBLE_TO, default=visible_to)
        ] = EntitySelector(
            EntitySelectorConfig(domain="person", multiple=True)
        )

        options_schema = vol.Schema(options_fields)

        return self.async_show_form(
            step_id="init", data_schema=options_schema, errors=errors
        )


class CannotConnect(HomeAssistantError):
    """Error to indicate we cannot connect."""


class InvalidAuth(HomeAssistantError):
    """Error to indicate there is invalid auth."""


class InvalidResponse(HomeAssistantError):
    """Error to indicate the API response is missing required data."""


class InvalidPairing(HomeAssistantError):
    """Error to indicate the pairing request is unknown or expired."""
