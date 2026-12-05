"""Tests for KiloCalm sensors."""

from __future__ import annotations

from datetime import UTC, datetime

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
from custom_components.kilocalm.sensor import (
    KiloCalmCaloriesSensor,
    KiloCalmCarbsSensor,
    KiloCalmFatSensor,
    KiloCalmProteinSensor,
    KiloCalmTreSessionSensor,
    KiloCalmWaterSensor,
    KiloCalmWeightSensor,
    KiloCalmWeightTendencySensor,
)


def _setup(hass):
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
        },
        "tre": {"start_time": "2026-12-05T08:00:00+01:00"},
    }
    return entry, coordinator


async def test_unique_ids_and_shared_device(hass):
    """All sensors keep the v0.0.2 unique_id pattern and one device."""
    entry, coordinator = _setup(hass)
    sensors = [
        KiloCalmWaterSensor(coordinator, entry),
        KiloCalmWeightSensor(coordinator, entry),
        KiloCalmWeightTendencySensor(coordinator, entry),
        KiloCalmCaloriesSensor(coordinator, entry),
        KiloCalmProteinSensor(coordinator, entry),
        KiloCalmCarbsSensor(coordinator, entry),
        KiloCalmFatSensor(coordinator, entry),
        KiloCalmTreSessionSensor(coordinator, entry),
    ]

    assert [sensor.unique_id for sensor in sensors] == [
        "entry-1_water_today",
        "entry-1_weight_latest",
        "entry-1_weight_tendency_7d",
        "entry-1_calories_today",
        "entry-1_protein_today",
        "entry-1_carbs_today",
        "entry-1_fat_today",
        "entry-1_tre_session",
    ]
    for sensor in sensors:
        assert sensor.device_info["identifiers"] == {(DOMAIN, "entry-1")}
        assert sensor.device_info["name"] == "KiloCalm john"


async def test_sensor_values(hass):
    """Sensors expose the coordinator payload."""
    entry, coordinator = _setup(hass)

    assert KiloCalmWaterSensor(coordinator, entry).native_value == 750
    assert KiloCalmWeightSensor(coordinator, entry).native_value == 80.5
    assert KiloCalmWeightTendencySensor(coordinator, entry).native_value == -0.5
    assert KiloCalmCaloriesSensor(coordinator, entry).native_value == 2000
    assert KiloCalmProteinSensor(coordinator, entry).native_value == 120
    assert KiloCalmCarbsSensor(coordinator, entry).native_value == 200
    assert KiloCalmFatSensor(coordinator, entry).native_value == 70


async def test_weight_attributes(hass):
    """The weight sensor exposes the measurement timestamp."""
    entry, coordinator = _setup(hass)

    assert KiloCalmWeightSensor(coordinator, entry).extra_state_attributes == {
        "measured_at": "2026-12-05T08:00:00+00:00"
    }


async def test_fasting_sensor_returns_timezone_aware_datetime(hass):
    """A timestamp device class requires a timezone-aware datetime."""
    entry, coordinator = _setup(hass)

    value = KiloCalmTreSessionSensor(coordinator, entry).native_value

    assert isinstance(value, datetime)
    assert value.tzinfo is not None
    assert value == datetime(2026, 12, 5, 7, 0, tzinfo=UTC)


async def test_fasting_sensor_is_none_without_session(hass):
    """No active session produces None, not an invalid string."""
    entry, coordinator = _setup(hass)
    coordinator.data = {"user_id": "user-1"}

    assert KiloCalmTreSessionSensor(coordinator, entry).native_value is None
