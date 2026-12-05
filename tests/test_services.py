"""Tests for the KiloCalm services."""

from __future__ import annotations

from unittest.mock import AsyncMock

import pytest
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import device_registry as dr
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kilocalm.const import (
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
)
from custom_components.kilocalm.services import async_setup_services


def _entry(entry_id: str, title: str) -> MockConfigEntry:
    return MockConfigEntry(
        domain=DOMAIN,
        entry_id=entry_id,
        title=title,
        unique_id=f"user-{entry_id}",
        data={
            CONF_API_KEY: "test-key",
            CONF_ENVIRONMENT: ENV_DEVELOPMENT,
        },
    )


class _Coordinator:
    def __init__(self) -> None:
        self.async_log_water = AsyncMock()
        self.async_log_weight = AsyncMock()
        self.async_request_refresh = AsyncMock()


async def _setup_one(hass):
    entry = _entry("entry-1", "KiloCalm john")
    entry.add_to_hass(hass)
    coordinator = _Coordinator()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = coordinator
    await async_setup_services(hass)
    return entry, coordinator


async def _setup_two(hass):
    entry1 = _entry("entry-1", "KiloCalm john")
    entry2 = _entry("entry-2", "KiloCalm jane")
    entry1.add_to_hass(hass)
    entry2.add_to_hass(hass)
    coordinator1 = _Coordinator()
    coordinator2 = _Coordinator()
    hass.data.setdefault(DOMAIN, {})[entry1.entry_id] = coordinator1
    hass.data[DOMAIN][entry2.entry_id] = coordinator2
    await async_setup_services(hass)
    return (entry1, coordinator1), (entry2, coordinator2)


async def test_single_account_is_used_without_target(hass):
    """With one account the target can be omitted."""
    _, coordinator = await _setup_one(hass)

    await hass.services.async_call(
        DOMAIN, "log_water", {"amount_ml": 250}, blocking=True
    )

    coordinator.async_log_water.assert_awaited_once_with(250)
    coordinator.async_request_refresh.assert_awaited_once()


async def test_config_entry_target_selects_account(hass):
    """config_entry_id selects the right account when several exist."""
    (_, coordinator1), (entry2, coordinator2) = await _setup_two(hass)

    await hass.services.async_call(
        DOMAIN,
        "log_weight",
        {"config_entry_id": entry2.entry_id, "weight_kg": 75.5},
        blocking=True,
    )

    coordinator1.async_log_weight.assert_not_awaited()
    coordinator2.async_log_weight.assert_awaited_once_with(75.5)


async def test_device_target_selects_account(hass):
    """A device target resolves to its KiloCalm config entry."""
    (entry1, coordinator1), (_, coordinator2) = await _setup_two(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry1.entry_id,
        identifiers={(DOMAIN, entry1.entry_id)},
        name="KiloCalm john",
    )

    await hass.services.async_call(
        DOMAIN,
        "log_water",
        {"device_id": device.id, "amount_ml": 330},
        blocking=True,
    )

    coordinator1.async_log_water.assert_awaited_once_with(330)
    coordinator2.async_log_water.assert_not_awaited()


async def test_multiple_accounts_require_target(hass):
    """Without a target, multiple accounts produce a validation error."""
    await _setup_two(hass)

    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN, "log_water", {"amount_ml": 250}, blocking=True
        )


async def test_unknown_config_entry_is_rejected(hass):
    """An unknown config_entry_id is a validation error."""
    await _setup_one(hass)

    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "log_water",
            {"config_entry_id": "missing", "amount_ml": 250},
            blocking=True,
        )


async def test_unknown_device_is_rejected(hass):
    """An unknown device_id is a validation error."""
    await _setup_one(hass)

    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "log_water",
            {"device_id": "missing", "amount_ml": 250},
            blocking=True,
        )


async def test_api_error_propagates(hass):
    """Coordinator API failures are surfaced to the service caller."""
    _, coordinator = await _setup_one(hass)
    coordinator.async_log_water.side_effect = HomeAssistantError("boom")

    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN, "log_water", {"amount_ml": 250}, blocking=True
        )


async def test_service_setup_is_idempotent(hass):
    """Registering services twice does not raise."""
    await _setup_one(hass)
    await async_setup_services(hass)
