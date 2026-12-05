"""Switch for the KiloCalm integration."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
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
    """Set up the KiloCalm switch based on a config entry."""
    coordinator: KiloCalmDataUpdateCoordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([KiloCalmFastingSwitch(coordinator, entry)])


class KiloCalmFastingSwitch(CoordinatorEntity, SwitchEntity):
    """Representation of the KiloCalm fasting (TRE) switch."""

    _attr_has_entity_name = True
    _attr_translation_key = "tre_session_active"
    _attr_icon = "mdi:food-off"

    def __init__(
        self,
        coordinator: KiloCalmDataUpdateCoordinator,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the switch."""
        super().__init__(coordinator)
        self._attr_unique_id = f"{entry.entry_id}_tre_session_active"
        self._attr_device_info = {
            "identifiers": {(DOMAIN, entry.entry_id)},
            "name": entry.title or "KiloCalm",
            "manufacturer": "KiloCalm",
            "model": "API Integration",
        }

    @property
    def is_on(self) -> bool:
        """Return true if a fasting session is active."""
        if not self.coordinator.data:
            return False
        tre = self.coordinator.data.get("tre") or {}
        return "start_time" in tre

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Start a fasting session."""
        await self.coordinator.async_toggle_tre(True)
        await self.coordinator.async_request_refresh()

    async def async_turn_off(self, **kwargs: Any) -> None:
        """End the active fasting session."""
        await self.coordinator.async_toggle_tre(False)
        await self.coordinator.async_request_refresh()
