"""Tests for the KiloCalm fasting switch."""

from __future__ import annotations

from unittest.mock import AsyncMock

import pytest
from homeassistant.exceptions import HomeAssistantError
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kilocalm.const import (
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
)
from custom_components.kilocalm.coordinator import (
    KiloCalmDataUpdateCoordinator,
)
from custom_components.kilocalm.switch import KiloCalmFastingSwitch


def _setup(hass, *, active: bool):
    entry = MockConfigEntry(
        domain=DOMAIN,
        entry_id="entry-1",
        title="KiloCalm john",
        unique_id="user-1",
        data={
            CONF_API_KEY: "test-key",
            CONF_ENVIRONMENT: ENV_DEVELOPMENT,
        },
    )
    coordinator = KiloCalmDataUpdateCoordinator(hass, entry)
    coordinator.data = {
        "user_id": "user-1",
        "tre": ({"start_time": "2026-12-05T08:00:00+00:00"} if active else {}),
    }
    coordinator.async_toggle_tre = AsyncMock()
    coordinator.async_request_refresh = AsyncMock()
    return entry, coordinator


async def test_switch_state_and_identity(hass):
    """The switch reflects the active session and keeps its unique id."""
    entry, coordinator = _setup(hass, active=True)
    switch = KiloCalmFastingSwitch(coordinator, entry)

    assert switch.unique_id == "entry-1_tre_session_active"
    assert switch.device_info["identifiers"] == {(DOMAIN, "entry-1")}
    assert switch.is_on is True


async def test_switch_is_off_without_session(hass):
    """No start_time means the session is inactive."""
    entry, coordinator = _setup(hass, active=False)

    assert KiloCalmFastingSwitch(coordinator, entry).is_on is False


async def test_turn_on_starts_and_refreshes(hass):
    """Turning on calls the coordinator and refreshes the data."""
    entry, coordinator = _setup(hass, active=False)
    switch = KiloCalmFastingSwitch(coordinator, entry)

    await switch.async_turn_on()

    coordinator.async_toggle_tre.assert_awaited_once_with(True)
    coordinator.async_request_refresh.assert_awaited_once()


async def test_turn_off_ends_and_refreshes(hass):
    """Turning off calls the coordinator and refreshes the data."""
    entry, coordinator = _setup(hass, active=True)
    switch = KiloCalmFastingSwitch(coordinator, entry)

    await switch.async_turn_off()

    coordinator.async_toggle_tre.assert_awaited_once_with(False)
    coordinator.async_request_refresh.assert_awaited_once()


async def test_toggle_error_is_raised(hass):
    """API failures propagate to Home Assistant instead of being swallowed."""
    entry, coordinator = _setup(hass, active=False)
    coordinator.async_toggle_tre = AsyncMock(side_effect=HomeAssistantError("boom"))
    switch = KiloCalmFastingSwitch(coordinator, entry)

    with pytest.raises(HomeAssistantError):
        await switch.async_turn_on()

    coordinator.async_request_refresh.assert_not_awaited()
