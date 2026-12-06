"""Tests for the KiloCalm data update coordinator."""

from __future__ import annotations

from datetime import datetime
from unittest.mock import AsyncMock

import aiohttp
import pytest
from homeassistant.exceptions import HomeAssistantError
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kilocalm.const import (
    API_BASE_URL_DEV,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
)
from custom_components.kilocalm.coordinator import (
    KiloCalmAuthError,
    KiloCalmConnectionError,
    KiloCalmDataUpdateCoordinator,
    KiloCalmRateLimitError,
    KiloCalmRequestError,
    KiloCalmServerError,
)

SUMMARY_URL = f"{API_BASE_URL_DEV}/summary"
PROFILE_URL = f"{API_BASE_URL_DEV}/profile"
USER_ID = "11111111-2222-3333-4444-555555555555"


def _entry() -> MockConfigEntry:
    return MockConfigEntry(
        domain=DOMAIN,
        title="KiloCalm john",
        unique_id=USER_ID,
        data={
            CONF_API_KEY: "test-key",
            CONF_ENVIRONMENT: ENV_DEVELOPMENT,
        },
    )


def _coordinator(hass) -> KiloCalmDataUpdateCoordinator:
    return KiloCalmDataUpdateCoordinator(hass, _entry())


async def test_refresh_sets_data_and_user_id(hass, aioclient_mock):
    """A successful refresh stores the payload and the stable user id."""
    aioclient_mock.get(
        SUMMARY_URL,
        json={"user_id": USER_ID, "water": {"today_ml": 750}},
    )
    aioclient_mock.get(
        PROFILE_URL,
        json={
            "user_id": USER_ID,
            "display_name": "John",
            "source": "profile",
        },
    )
    coordinator = _coordinator(hass)

    await coordinator.async_refresh()

    assert coordinator.last_update_success is True
    assert coordinator.user_id == USER_ID
    assert coordinator.data["water"]["today_ml"] == 750
    assert coordinator.profile["display_name"] == "John"


async def test_refresh_tolerates_a_missing_profile_endpoint(hass, aioclient_mock):
    """Older or frozen APIs without /profile keep the summary working."""
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})
    aioclient_mock.get(PROFILE_URL, status=404)
    coordinator = _coordinator(hass)

    await coordinator.async_refresh()

    assert coordinator.last_update_success is True
    assert "profile" not in coordinator.data
    assert coordinator.profile is None


async def test_refresh_keeps_last_known_profile_on_server_error(
    hass, aioclient_mock
):
    """A transient profile failure does not drop the cached identity."""
    aioclient_mock.get(SUMMARY_URL, json={"user_id": USER_ID})
    aioclient_mock.get(PROFILE_URL, status=500)
    coordinator = _coordinator(hass)
    coordinator._last_known_profile = {"display_name": "Cached", "source": "profile"}

    await coordinator.async_refresh()

    assert coordinator.last_update_success is True
    assert coordinator.profile["display_name"] == "Cached"


async def test_refresh_fails_without_user_id(hass, aioclient_mock):
    """A summary without user_id is not usable for stable identities."""
    aioclient_mock.get(SUMMARY_URL, json={"water": {"today_ml": 750}})
    coordinator = _coordinator(hass)

    await coordinator.async_refresh()

    assert coordinator.last_update_success is False


async def test_refresh_maps_401_to_auth_error(hass, aioclient_mock):
    """A 401 is not treated as a transient error."""
    aioclient_mock.get(SUMMARY_URL, status=401)
    coordinator = _coordinator(hass)

    await coordinator.async_refresh()

    assert coordinator.last_update_success is False


async def test_refresh_uses_last_known_data_on_server_error(hass):
    """A 5xx keeps the last known data available."""
    coordinator = _coordinator(hass)
    coordinator._last_known_data = {"user_id": USER_ID, "water": {"today_ml": 1}}
    coordinator._async_request = AsyncMock(side_effect=KiloCalmServerError("HTTP 500"))

    await coordinator.async_refresh()

    assert coordinator.last_update_success is True
    assert coordinator.data == coordinator._last_known_data


async def test_refresh_does_not_use_stale_data_on_auth_error(hass):
    """A 401 must surface as a failed update, not as stale data."""
    coordinator = _coordinator(hass)
    coordinator._last_known_data = {"user_id": USER_ID}
    coordinator._async_request = AsyncMock(side_effect=KiloCalmAuthError("revoked"))

    await coordinator.async_refresh()

    assert coordinator.last_update_success is False


@pytest.mark.parametrize(
    ("status", "error"),
    [
        (403, KiloCalmRequestError),
        (429, KiloCalmRateLimitError),
        (500, KiloCalmServerError),
        (502, KiloCalmServerError),
    ],
)
async def test_request_status_mapping(hass, aioclient_mock, status, error):
    """Status codes map to the expected coordinator exceptions."""
    aioclient_mock.get(SUMMARY_URL, status=status, text="boom")
    coordinator = _coordinator(hass)

    with pytest.raises(error):
        await coordinator._async_request("GET", "/summary")


async def test_request_400_includes_api_error(hass, aioclient_mock):
    """A 400 carries the API error message."""
    aioclient_mock.get(SUMMARY_URL, status=400, json={"error": "bad input"})
    coordinator = _coordinator(hass)

    with pytest.raises(KiloCalmRequestError, match="bad input"):
        await coordinator._async_request("GET", "/summary")


async def test_log_water_posts_canonical_payload(hass, aioclient_mock):
    """log_water sends amount_ml, not the legacy amount key."""
    aioclient_mock.post(f"{API_BASE_URL_DEV}/water", json={"success": True})
    coordinator = _coordinator(hass)

    await coordinator.async_log_water(250)

    _, url, data, _ = aioclient_mock.mock_calls[-1]
    assert str(url) == f"{API_BASE_URL_DEV}/water"
    assert data == {"amount_ml": 250}


async def test_log_weight_posts_canonical_payload(hass, aioclient_mock):
    """log_weight sends weight_kg and a timezone-aware measured_at."""
    aioclient_mock.post(f"{API_BASE_URL_DEV}/weight", json={"success": True})
    coordinator = _coordinator(hass)

    await coordinator.async_log_weight(75.5, "2026-12-05T10:00:00+01:00")

    _, url, data, _ = aioclient_mock.mock_calls[-1]
    assert str(url) == f"{API_BASE_URL_DEV}/weight"
    assert data == {
        "weight_kg": 75.5,
        "measured_at": "2026-12-05T10:00:00+01:00",
    }


async def test_log_weight_defaults_measured_at(hass, aioclient_mock):
    """A missing measured_at is filled with HA's current time."""
    aioclient_mock.post(f"{API_BASE_URL_DEV}/weight", json={"success": True})
    coordinator = _coordinator(hass)

    await coordinator.async_log_weight(75.5)

    _, _, payload, _ = aioclient_mock.mock_calls[-1]
    assert payload["weight_kg"] == 75.5
    measured_at = datetime.fromisoformat(payload["measured_at"])
    assert measured_at.tzinfo is not None


async def test_toggle_posts_on_and_off(hass, aioclient_mock):
    """The fasting switch sends the on/off state expected by the API."""
    aioclient_mock.post(f"{API_BASE_URL_DEV}/tre/toggle", json={"success": True})
    coordinator = _coordinator(hass)

    await coordinator.async_toggle_tre(True)
    assert aioclient_mock.mock_calls[-1][2] == {"state": "on"}

    await coordinator.async_toggle_tre(False)
    assert aioclient_mock.mock_calls[-1][2] == {"state": "off"}


async def test_service_method_raises_home_assistant_error(hass, aioclient_mock):
    """API failures are surfaced as HomeAssistantError for the service layer."""
    aioclient_mock.post(f"{API_BASE_URL_DEV}/water", status=500)
    coordinator = _coordinator(hass)

    with pytest.raises(HomeAssistantError):
        await coordinator.async_log_water(250)


async def test_connection_error_mapping(hass, aioclient_mock):
    """A connection failure maps to KiloCalmConnectionError."""
    aioclient_mock.get(SUMMARY_URL, exc=aiohttp.ClientError("no route"))
    coordinator = _coordinator(hass)

    with pytest.raises(KiloCalmConnectionError):
        await coordinator._async_request("GET", "/summary")
