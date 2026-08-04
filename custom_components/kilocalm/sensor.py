"""Sensors for KiloCalm."""
from homeassistant.components.sensor import (
    SensorEntity,
    SensorDeviceClass,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.const import UnitOfVolume, UnitOfMass

from .const import DOMAIN
from .coordinator import KiloCalmDataUpdateCoordinator

async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up KiloCalm sensor based on a config entry."""
    coordinator = hass.data[DOMAIN][entry.entry_id]

    entities = [
        KiloCalmWaterSensor(coordinator, entry),
        KiloCalmWeightSensor(coordinator, entry),
        KiloCalmWeightTendencySensor(coordinator, entry)
    ]
    async_add_entities(entities)

class KiloCalmWaterSensor(CoordinatorEntity, SensorEntity):
    """Representation of a KiloCalm Water Sensor."""

    def __init__(self, coordinator: KiloCalmDataUpdateCoordinator, entry: ConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator)
        entry_id = entry.entry_id
        title = entry.title or "KiloCalm"
        
        self._attr_unique_id = f"{entry_id}_water_today"
        self._attr_name = f"{title} Water Today"
        self._attr_device_class = SensorDeviceClass.VOLUME
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_native_unit_of_measurement = UnitOfVolume.MILLILITERS
        
        self._attr_device_info = {
            "identifiers": {(DOMAIN, entry_id)},
            "name": title,
            "manufacturer": "KiloCalm",
            "model": "API Integration",
        }

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        water_data = self.coordinator.data.get("water", {})
        return water_data.get("today_ml")

class KiloCalmWeightSensor(CoordinatorEntity, SensorEntity):
    """Representation of a KiloCalm Weight Sensor."""

    def __init__(self, coordinator: KiloCalmDataUpdateCoordinator, entry: ConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator)
        entry_id = entry.entry_id
        title = entry.title or "KiloCalm"
        
        self._attr_unique_id = f"{entry_id}_weight_latest"
        self._attr_name = f"{title} Weight"
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_native_unit_of_measurement = UnitOfMass.KILOGRAMS
        
        self._attr_device_info = {
            "identifiers": {(DOMAIN, entry_id)},
            "name": title,
            "manufacturer": "KiloCalm",
            "model": "API Integration",
        }

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        weight_data = self.coordinator.data.get("weight", {})
        return weight_data.get("latest_kg")

    @property
    def extra_state_attributes(self):
        """Return entity specific state attributes."""
        if not self.coordinator.data:
            return {}
        weight_data = self.coordinator.data.get("weight", {})
        return {
            "measured_at": weight_data.get("measured_at"),
        }

class KiloCalmWeightTendencySensor(CoordinatorEntity, SensorEntity):
    """Representation of a KiloCalm Weight Tendency Sensor."""

    def __init__(self, coordinator: KiloCalmDataUpdateCoordinator, entry: ConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator)
        entry_id = entry.entry_id
        title = entry.title or "KiloCalm"
        
        self._attr_unique_id = f"{entry_id}_weight_tendency_7d"
        self._attr_name = f"{title} Weight Tendency (7 Days)"
        self._attr_device_class = SensorDeviceClass.WEIGHT
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_native_unit_of_measurement = UnitOfMass.KILOGRAMS
        
        self._attr_device_info = {
            "identifiers": {(DOMAIN, entry_id)},
            "name": title,
            "manufacturer": "KiloCalm",
            "model": "API Integration",
        }

    @property
    def native_value(self) -> float | None:
        """Return the state of the sensor."""
        if not self.coordinator.data:
            return None
        weight_data = self.coordinator.data.get("weight", {})
        return weight_data.get("tendency_7d_kg")
