"""Tests for the KiloCalm config and options flows."""

from __future__ import annotations

import base64

import pytest
from homeassistant import config_entries, data_entry_flow
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kilocalm.config_flow import (
    InvalidAuth,
    InvalidResponse,
    validate_input,
)
from custom_components.kilocalm.const import (
    API_BASE_URL_DEV,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
)

SUMMARY_URL = f"{API_BASE_URL_DEV}/summary"
USER_ID = "11111111-2222-3333-4444-555555555555"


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


async def test_user_flow_defaults_to_development(hass, aioclient_mock):
    """New entries default to Development during the beta."""
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_API_KEY: _api_key()}
    )

    assert result["type"] is data_entry_flow.FlowResultType.CREATE_ENTRY
    assert result["data"][CONF_ENVIRONMENT] == ENV_DEVELOPMENT
    assert result["result"].unique_id == USER_ID


async def test_user_flow_rejects_duplicate_account(hass, aioclient_mock):
    """The same backend user_id cannot be configured twice."""
    _entry().add_to_hass(hass)
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})

    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_API_KEY: _api_key()}
    )

    assert result["type"] is data_entry_flow.FlowResultType.ABORT
    assert result["reason"] == "already_configured"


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
