"""Sensors for the KiloCalm integration."""

from __future__ import annotations

from datetime import datetime
from typing import Any

import homeassistant.util.dt as dt_util
from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfMass, UnitOfVolume
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN
from .coordinator import KiloCalmDataUpdateCoordinator


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up KiloCalm sensors based on a config entry."""
    coordinator: KiloCalmDataUpdateCoordinator = hass.data[DOMAIN][entry.entry_id]

    async_add_entities(
        [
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
    )


def _device_info(entry: ConfigEntry) -> dict[str, Any]:
    """Return the shared device info for all KiloCalm entities."""
    return {
        "identifiers": {(DOMAIN, entry.entry_id)},
        "name": entry.title or "KiloCalm",
        "manufacturer": "KiloCalm",
        "model": "API Integration",
    }


class KiloCalmSensorBase(CoordinatorEntity, SensorEntity):
    """Base class for KiloCalm sensors."""

    _attr_has_entity_name = True

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
        entity_key: str,
    ) -> None:
        """Initialize the sensor base."""
        super().__init__(coordinator)
        # Keep the v0.0.2 unique_id pattern: entry_id is stable for the life of
        # the config entry and avoids orphaned entities on upgrade.
        self._attr_unique_id = f"{entry.entry_id}_{entity_key}"
        self._attr_device_info = _device_info(entry)


class _DailyDateSensorMixin:
    """Expose the local day of the daily summary."""

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the local calendar day of the summary."""
        date = (self.coordinator.data or {}).get("date")
        return {"date": date} if isinstance(date, str) and date else {}


class KiloCalmWaterSensor(_DailyDateSensorMixin, KiloCalmSensorBase):
    """Representation of a KiloCalm water sensor."""

    _attr_translation_key = "water_today"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "water_today")
        self._attr_device_class = SensorDeviceClass.VOLUME
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_native_unit_of_measurement = UnitOfVolume.MILLILITERS
        self._attr_icon = "mdi:cup-water"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("water", {}).get("today_ml")


class KiloCalmWeightSensor(KiloCalmSensorBase):
    """Representation of a KiloCalm weight sensor."""

    _attr_translation_key = "weight"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "weight_latest")
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_native_unit_of_measurement = UnitOfMass.KILOGRAMS
        self._attr_icon = "mdi:scale-bathroom"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("weight", {}).get("latest_kg")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return entity specific state attributes."""
        if not self.coordinator.data:
            return {}
        return {
            "measured_at": self.coordinator.data.get("weight", {}).get("measured_at"),
        }


class KiloCalmWeightTendencySensor(KiloCalmSensorBase):
    """Representation of a KiloCalm weight tendency sensor."""

    _attr_translation_key = "weight_tendency_7d"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "weight_tendency_7d")
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_native_unit_of_measurement = UnitOfMass.KILOGRAMS
        self._attr_icon = "mdi:chart-line"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("weight", {}).get("tendency_7d_kg")


class KiloCalmCaloriesSensor(_DailyDateSensorMixin, KiloCalmSensorBase):
    """Representation of a KiloCalm calories sensor."""

    _attr_translation_key = "calories_today"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "calories_today")
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_native_unit_of_measurement = "kcal"
        self._attr_icon = "mdi:food-apple"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("macros", {}).get("calories_kcal")


class KiloCalmProteinSensor(_DailyDateSensorMixin, KiloCalmSensorBase):
    """Representation of a KiloCalm protein sensor."""

    _attr_translation_key = "protein_today"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "protein_today")
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_native_unit_of_measurement = UnitOfMass.GRAMS
        self._attr_icon = "mdi:food-drumstick"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("macros", {}).get("protein_g")


class KiloCalmCarbsSensor(_DailyDateSensorMixin, KiloCalmSensorBase):
    """Representation of a KiloCalm carbs sensor."""

    _attr_translation_key = "carbs_today"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "carbs_today")
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_native_unit_of_measurement = UnitOfMass.GRAMS
        self._attr_icon = "mdi:wheat"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("macros", {}).get("carbs_g")


class KiloCalmFatSensor(_DailyDateSensorMixin, KiloCalmSensorBase):
    """Representation of a KiloCalm fat sensor."""

    _attr_translation_key = "fat_today"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "fat_today")
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_native_unit_of_measurement = UnitOfMass.GRAMS
        self._attr_icon = "mdi:butter"

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        return self.coordinator.data.get("macros", {}).get("fat_g")


class KiloCalmProfileSensor(KiloCalmSensorBase):
    """Representation of the KiloCalm base identity."""

    _attr_translation_key = "profile"
    _attr_icon = "mdi:account-details"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "profile")
        self._entry_title = entry.title or "KiloCalm"

    @property
    def native_value(self) -> str | None:
        """Return the display name, falling back to the account title."""
        profile = self.coordinator.profile or {}
        return profile.get("display_name") or self._entry_title

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the normalized base identity."""
        profile = self.coordinator.profile or {}
        return {
            "user_id": profile.get("user_id"),
            "gender": profile.get("gender"),
            "height_cm": profile.get("height_cm"),
            "weight_kg": profile.get("weight_kg"),
            "weight_measured_at": profile.get("weight_measured_at"),
            "weight_source": profile.get("weight_source"),
            "body_fat_percent": profile.get("body_fat_percent"),
            "body_fat_source": profile.get("body_fat_source"),
            "goal_type": profile.get("goal_type"),
            "activity_level": profile.get("activity_level"),
            "targets": profile.get("targets") or {},
            "fasting_enabled": bool(profile.get("fasting_enabled", False)),
            "onboarding_completed": bool(
                profile.get("onboarding_completed", False)
            ),
            "source": profile.get("source", "unavailable"),
        }


class _KiloCalmGoalSensor(KiloCalmSensorBase):
    """Base class for a daily goal exposed for automations."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _target_key: str

    @property
    def native_value(self) -> float | None:
        """Return the configured target value."""
        profile = self.coordinator.profile or {}
        targets = profile.get("targets") or {}
        value = targets.get(self._target_key)
        if isinstance(value, (int, float)):
            return value
        return None


class KiloCalmCalorieGoalSensor(_KiloCalmGoalSensor):
    """Calorie target from the KiloCalm profile."""

    _attr_translation_key = "calorie_goal"
    _attr_icon = "mdi:target"
    _attr_native_unit_of_measurement = "kcal"
    _target_key = "calories_kcal"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "calorie_goal")


class KiloCalmProteinGoalSensor(_KiloCalmGoalSensor):
    """Protein target from the KiloCalm profile."""

    _attr_translation_key = "protein_goal"
    _attr_icon = "mdi:target"
    _attr_device_class = SensorDeviceClass.WEIGHT
    _attr_native_unit_of_measurement = UnitOfMass.GRAMS
    _target_key = "protein_g"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "protein_goal")


class KiloCalmWaterGoalSensor(_KiloCalmGoalSensor):
    """Water target from the KiloCalm profile."""

    _attr_translation_key = "water_goal"
    _attr_icon = "mdi:target"
    _attr_device_class = SensorDeviceClass.VOLUME
    _attr_native_unit_of_measurement = UnitOfVolume.MILLILITERS
    _target_key = "water_ml"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "water_goal")


class KiloCalmTreSessionSensor(KiloCalmSensorBase):
    """Representation of the start of the active fasting session."""

    _attr_translation_key = "tre_session"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, entry, "tre_session")
        self._attr_device_class = SensorDeviceClass.TIMESTAMP
        self._attr_icon = "mdi:timer-outline"

    @property
    def native_value(self) -> datetime | None:
        """Return the timezone-aware start time of the active session."""
        if not self.coordinator.data:
            return None
        tre = self.coordinator.data.get("tre") or {}
        raw = tre.get("start_time")
        if not isinstance(raw, str) or not raw:
            return None
        parsed = dt_util.parse_datetime(raw)
        if parsed is None:
            return None
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=dt_util.UTC)
        return dt_util.as_utc(parsed)
