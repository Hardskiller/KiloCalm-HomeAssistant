"""End-to-end setup tests for the KiloCalm integration."""

from __future__ import annotations

from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kilocalm.const import (
    API_BASE_URL_DEV,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DOMAIN,
    ENV_DEVELOPMENT,
)

SUMMARY_URL = f"{API_BASE_URL_DEV}/summary"
USER_ID = "11111111-2222-3333-4444-555555555555"


async def test_setup_entry_sets_unique_id_entities_and_services(hass, aioclient_mock):
    """Setting up an entry persists the account id and creates entities."""
    aioclient_mock.get(
        SUMMARY_URL,
        json={
            "user_id": USER_ID,
            "water": {"today_ml": 750},
            "weight": {
                "latest_kg": 80.5,
                "measured_at": "2026-12-05T08:00:00+00:00",
                "tendency_7d_kg": -0.5,
            },
            "macros": {
                "calories_kcal": 2000,
                "protein_g": 120,
                "carbs_g": 200,
                "fat_g": 70,
                "fiber_g": 30,
            },
            "tre": {"start_time": "2026-12-05T08:00:00+00:00"},
        },
    )
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="KiloCalm john",
        data={
            CONF_API_KEY: "test-key",
            CONF_ENVIRONMENT: ENV_DEVELOPMENT,
        },
    )
    entry.add_to_hass(hass)

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    assert entry.unique_id == USER_ID
    assert hass.services.has_service(DOMAIN, "log_water")
    assert hass.services.has_service(DOMAIN, "log_weight")

    water = hass.states.get("sensor.kilocalm_john_water_today")
    weight = hass.states.get("sensor.kilocalm_john_weight")
    tendency = hass.states.get("sensor.kilocalm_john_weight_tendency_7_days")
    calories = hass.states.get("sensor.kilocalm_john_calories_today")
    fasting = hass.states.get("sensor.kilocalm_john_fasting_since")
    switch = hass.states.get("switch.kilocalm_john_fasting_active")

    assert water is not None
    assert water.state == "750"
    assert weight is not None
    assert weight.state == "80.5"
    assert tendency is not None
    assert tendency.state == "-0.5"
    assert calories is not None
    assert calories.state == "2000"
    assert fasting is not None
    assert fasting.state == "2026-12-05T08:00:00+00:00"
    assert switch is not None
    assert switch.state == "on"

    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.entry_id not in hass.data[DOMAIN]
