"""Tests for the KiloCalm config and options flows."""

from __future__ import annotations

import base64

import pytest
from homeassistant import config_entries, data_entry_flow
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import (
    AiohttpClientMockResponse,
)

from custom_components.kilocalm.config_flow import (
    InvalidAuth,
    InvalidResponse,
    validate_input,
)
from custom_components.kilocalm.const import (
    API_BASE_URL_DEV,
    API_BASE_URL_PROD,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    CONF_PERSON_ENTITY,
    CONF_QR_CODE,
    CONF_VISIBLE_TO,
    DOMAIN,
    ENV_DEVELOPMENT,
    ENV_PRODUCTION,
    PAIRING_BASE_URL_DEV,
    PAIRING_BASE_URL_PROD,
)

SUMMARY_URL = f"{API_BASE_URL_DEV}/summary"
SUMMARY_URL_PROD = f"{API_BASE_URL_PROD}/summary"
PAIRING_URL = PAIRING_BASE_URL_DEV
PAIRING_URL_PROD = PAIRING_BASE_URL_PROD
USER_ID = "11111111-2222-3333-4444-555555555555"
PAIR_CODE = "KC-ABCD-EFGH"
PAIR_SECRET = "a" * 64
PAIRING_STATUS_URL = f"{PAIRING_URL}/{PAIR_CODE}"


def _api_key(name: str = "john") -> str:
    payload = base64.b64encode(f"{name}:abcdef".encode()).decode().rstrip("=")
    return f"kc_{payload}"


def _entry(**kwargs) -> MockConfigEntry:
    data = {
        CONF_API_KEY: _api_key(),
        CONF_ENVIRONMENT: ENV_DEVELOPMENT,
    }
    return MockConfigEntry(
        domain=DOMAIN,
        title="KiloCalm john",
        unique_id=USER_ID,
        data=data,
        **kwargs,
    )


def _pairing_payload(code: str = PAIR_CODE) -> dict:
    return {
        "code": code,
        "secret": PAIR_SECRET,
        "name": "Home Assistant Zuhause",
        "expires_at": "2026-12-05T10:10:00+00:00",
    }


def _sequence(*payloads):
    """Return aiohttp mock responses in order (the mock itself never pops)."""
    remaining = list(payloads)

    async def _side_effect(method, url, data):
        payload = remaining.pop(0)
        return AiohttpClientMockResponse(method=method, url=url, json=payload)

    return _side_effect


async def _open_manual(hass):
    """Open the config flow and navigate to manual API key entry."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] is data_entry_flow.FlowResultType.MENU
    return await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "manual"}
    )


async def _open_pair_qr(hass):
    """Open the config flow and create a pairing request."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] is data_entry_flow.FlowResultType.MENU
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "pair"}
    )
    assert result["type"] is data_entry_flow.FlowResultType.FORM
    assert result["step_id"] == "pair"
    return await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_ENVIRONMENT: ENV_DEVELOPMENT}
    )


async def test_validate_input_returns_user_id_and_title(hass, aioclient_mock):
    """Validation returns the stable account id and a readable title."""
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await validate_input(
        hass,
        {CONF_API_KEY: _api_key(), CONF_ENVIRONMENT: ENV_DEVELOPMENT},
    )

    assert result["user_id"] == USER_ID
    assert result["title"] == "KiloCalm john"


async def test_validate_input_invalid_auth(hass, aioclient_mock):
    """A 401 response maps to InvalidAuth."""
    aioclient_mock.get(SUMMARY_URL, status=401)

    with pytest.raises(InvalidAuth):
        await validate_input(
            hass,
            {CONF_API_KEY: _api_key(), CONF_ENVIRONMENT: ENV_DEVELOPMENT},
        )


async def test_validate_input_requires_user_id(hass, aioclient_mock):
    """A response without user_id cannot be used for stable identities."""
    aioclient_mock.get(SUMMARY_URL, json={"water": {"today_ml": 1}})

    with pytest.raises(InvalidResponse):
        await validate_input(
            hass,
            {CONF_API_KEY: _api_key(), CONF_ENVIRONMENT: ENV_DEVELOPMENT},
        )


async def test_user_flow_offers_pairing_and_manual_entry(hass):
    """The first step is a menu with QR pairing as the default path."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )

    assert result["type"] is data_entry_flow.FlowResultType.MENU
    assert result["menu_options"] == ["pair", "manual"]


async def test_manual_flow_defaults_to_development(hass, aioclient_mock):
    """New entries default to Development during the beta."""
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await _open_manual(hass)
    assert result["step_id"] == "manual"

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_API_KEY: _api_key()}
    )

    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY
    assert result["data"][CONF_ENVIRONMENT] == ENV_DEVELOPMENT
    assert result["result"].unique_id == USER_ID


async def test_manual_flow_rejects_duplicate_account(hass, aioclient_mock):
    """The same backend user_id cannot be configured twice."""
    _entry().add_to_hass(hass)
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await _open_manual(hass)
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_API_KEY: _api_key()}
    )

    assert result["type"] is data_entry_flow.FlowResultType.ABORT
    assert result["reason"] == "already_configured"


async def test_pair_flow_creates_entry_after_scan(hass, aioclient_mock):
    """A claimed pairing creates the config entry without typing a key."""
    aioclient_mock.post(PAIRING_URL, json=_pairing_payload())
    aioclient_mock.get(
        PAIRING_STATUS_URL,
        json={"status": "claimed", "api_key": _api_key(), "name": "Zuhause"},
    )
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await _open_pair_qr(hass)

    assert result["type"] is data_entry_flow.FlowResultType.FORM
    assert result["step_id"] == "pair_qr"
    assert result["description_placeholders"]["code"] == PAIR_CODE
    assert result["description_placeholders"]["minutes"] == "10"

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_QR_CODE: "ignored"}
    )

    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY
    assert result["data"][CONF_API_KEY] == _api_key()
    assert result["data"][CONF_ENVIRONMENT] == ENV_DEVELOPMENT
    assert result["result"].unique_id == USER_ID


async def test_pair_flow_keeps_code_while_pending(hass, aioclient_mock):
    """Pressing submit before the scan keeps the same QR code."""
    aioclient_mock.post(PAIRING_URL, json=_pairing_payload())
    aioclient_mock.get(
        PAIRING_STATUS_URL,
        side_effect=_sequence(
            {"status": "pending", "expires_at": "2026-12-05T10:10:00+00:00"},
            {"status": "claimed", "api_key": _api_key(), "name": "Zuhause"},
        ),
    )
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await _open_pair_qr(hass)
    flow_id = result["flow_id"]

    result = await hass.config_entries.flow.async_configure(
        flow_id, {CONF_QR_CODE: "ignored"}
    )
    assert result["type"] is data_entry_flow.FlowResultType.FORM
    assert result["step_id"] == "pair_qr"
    assert result["errors"] == {"base": "pairing_pending"}
    assert result["description_placeholders"]["code"] == PAIR_CODE

    result = await hass.config_entries.flow.async_configure(
        flow_id, {CONF_QR_CODE: "ignored"}
    )
    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY


async def test_pair_flow_creates_new_code_after_expiry(hass, aioclient_mock):
    """An expired code is replaced by a fresh pairing request."""
    aioclient_mock.post(
        PAIRING_URL,
        side_effect=_sequence(
            _pairing_payload(),
            _pairing_payload("KC-WXYZ-2345"),
        ),
    )
    aioclient_mock.get(PAIRING_STATUS_URL, json={"status": "expired"})

    result = await _open_pair_qr(hass)
    assert result["description_placeholders"]["code"] == PAIR_CODE

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_QR_CODE: "ignored"}
    )

    assert result["type"] is data_entry_flow.FlowResultType.FORM
    assert result["step_id"] == "pair_qr"
    assert result["errors"] == {"base": "pairing_expired"}
    assert result["description_placeholders"]["code"] == "KC-WXYZ-2345"


async def test_pair_flow_maps_create_failure(hass, aioclient_mock):
    """A failing pairing start returns to the environment step."""
    aioclient_mock.post(PAIRING_URL, status=503)

    result = await _open_pair_qr(hass)

    assert result["type"] is data_entry_flow.FlowResultType.FORM
    assert result["step_id"] == "pair"
    assert result["errors"] == {"base": "cannot_connect"}


async def test_pair_flow_uses_production_endpoints(hass, aioclient_mock):
    """The selected environment decides which API is used."""
    aioclient_mock.post(PAIRING_URL_PROD, json=_pairing_payload())
    aioclient_mock.get(
        f"{PAIRING_URL_PROD}/{PAIR_CODE}",
        json={"status": "claimed", "api_key": _api_key(), "name": "Zuhause"},
    )
    aioclient_mock.get(SUMMARY_URL_PROD, json={"user_id": USER_ID})

    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "pair"}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_ENVIRONMENT: ENV_PRODUCTION}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_QR_CODE: "ignored"}
    )

    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY
    assert result["data"][CONF_ENVIRONMENT] == ENV_PRODUCTION
    assert result["result"].unique_id == USER_ID


async def test_options_flow_rejects_other_account(hass, aioclient_mock):
    """Changing the key to another account is rejected in the options flow."""
    entry = _entry()
    entry.add_to_hass(hass)
    aioclient_mock.get(SUMMARY_URL, json={"user_id": "other-user"})

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            CONF_API_KEY: _api_key("other"),
            CONF_ENVIRONMENT: ENV_DEVELOPMENT,
        },
    )

    assert result["type"] is data_entry_flow.FlowResultType.FORM
    assert result["errors"] == {"base": "account_mismatch"}


async def test_options_flow_updates_data(hass, aioclient_mock):
    """The options flow updates the config entry data in place."""
    entry = _entry()
    entry.add_to_hass(hass)
    new_key = _api_key("john")
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {CONF_API_KEY: new_key, CONF_ENVIRONMENT: ENV_DEVELOPMENT},
    )

    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY
    assert entry.data[CONF_API_KEY] == new_key


async def test_options_flow_stores_person_and_visibility(hass, aioclient_mock):
    """The person link and share list are stored in entry options."""
    entry = _entry()
    entry.add_to_hass(hass)
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            CONF_API_KEY: _api_key(),
            CONF_ENVIRONMENT: ENV_DEVELOPMENT,
            CONF_PERSON_ENTITY: "person.john",
            CONF_VISIBLE_TO: ["person.jane"],
        },
    )

    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_PERSON_ENTITY] == "person.john"
    assert entry.options[CONF_VISIBLE_TO] == ["person.jane"]
