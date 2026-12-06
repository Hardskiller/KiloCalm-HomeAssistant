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
    KiloCalmCalorieGoalSensor,
    KiloCalmCaloriesSensor,
    KiloCalmCarbsSensor,
    KiloCalmFatSensor,
    KiloCalmProfileSensor,
    KiloCalmProteinGoalSensor,
    KiloCalmProteinSensor,
    KiloCalmTreSessionSensor,
    KiloCalmWaterGoalSensor,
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
        "date": "2026-12-07",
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
        "profile": {
            "user_id": "user-1",
            "display_name": "John",
            "gender": "male",
            "height_cm": 180.0,
            "weight_kg": 80.5,
            "weight_measured_at": "2026-12-05T08:00:00+00:00",
            "weight_source": "latest",
            "body_fat_percent": 18.5,
            "body_fat_source": "measured",
            "goal_type": "lose_weight",
            "activity_level": "light",
            "targets": {
                "calories_kcal": 2100,
                "protein_g": 140,
                "water_ml": 2500,
                "fiber_g": 35,
                "steps": 9000,
                "sleep_min": 450,
            },
            "fasting_enabled": True,
            "onboarding_completed": True,
            "source": "profile",
        },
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
        KiloCalmProfileSensor(coordinator, entry),
        KiloCalmCalorieGoalSensor(coordinator, entry),
        KiloCalmProteinGoalSensor(coordinator, entry),
        KiloCalmWaterGoalSensor(coordinator, entry),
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
        "entry-1_profile",
        "entry-1_calorie_goal",
        "entry-1_protein_goal",
        "entry-1_water_goal",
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
    assert KiloCalmProfileSensor(coordinator, entry).native_value == "John"
    assert KiloCalmCalorieGoalSensor(coordinator, entry).native_value == 2100
    assert KiloCalmProteinGoalSensor(coordinator, entry).native_value == 140
    assert KiloCalmWaterGoalSensor(coordinator, entry).native_value == 2500


async def test_profile_attributes(hass):
    """The profile sensor exposes the normalized base identity."""
    entry, coordinator = _setup(hass)

    attributes = KiloCalmProfileSensor(coordinator, entry).extra_state_attributes

    assert attributes["gender"] == "male"
    assert attributes["height_cm"] == 180.0
    assert attributes["body_fat_percent"] == 18.5
    assert attributes["body_fat_source"] == "measured"
    assert attributes["targets"]["calories_kcal"] == 2100
    assert attributes["onboarding_completed"] is True
    assert attributes["source"] == "profile"


async def test_profile_sensor_falls_back_to_account_title(hass):
    """Without a profile payload the sensor keeps a readable state."""
    entry, coordinator = _setup(hass)
    coordinator.data = {"user_id": "user-1"}

    sensor = KiloCalmProfileSensor(coordinator, entry)

    assert sensor.native_value == "KiloCalm john"
    assert sensor.extra_state_attributes["source"] == "unavailable"
    assert sensor.extra_state_attributes["targets"] == {}


async def test_weight_attributes(hass):
    """The weight sensor exposes the measurement timestamp."""
    entry, coordinator = _setup(hass)

    assert KiloCalmWeightSensor(coordinator, entry).extra_state_attributes == {
        "measured_at": "2026-12-05T08:00:00+00:00"
    }


async def test_daily_sensors_expose_local_date(hass):
    """Water and macro sensors show the local day of the summary."""
    entry, coordinator = _setup(hass)

    for sensor_cls in (
        KiloCalmWaterSensor,
        KiloCalmCaloriesSensor,
        KiloCalmProteinSensor,
        KiloCalmCarbsSensor,
        KiloCalmFatSensor,
    ):
        assert sensor_cls(coordinator, entry).extra_state_attributes == {
            "date": "2026-12-07"
        }

    assert "date" not in KiloCalmWeightSensor(
        coordinator, entry
    ).extra_state_attributes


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
