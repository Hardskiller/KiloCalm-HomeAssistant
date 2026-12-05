"""Services for the KiloCalm integration."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr

from .const import DOMAIN
from .coordinator import KiloCalmDataUpdateCoordinator

SERVICE_LOG_WATER = "log_water"
SERVICE_LOG_WEIGHT = "log_weight"

ATTR_DEVICE_ID = "device_id"
ATTR_CONFIG_ENTRY_ID = "config_entry_id"

LOG_WATER_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_DEVICE_ID): vol.Any(str, [str]),
        vol.Optional(ATTR_CONFIG_ENTRY_ID): str,
        vol.Required("amount_ml"): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=10000)
        ),
    }
)

LOG_WEIGHT_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_DEVICE_ID): vol.Any(str, [str]),
        vol.Optional(ATTR_CONFIG_ENTRY_ID): str,
        vol.Required("weight_kg"): vol.All(
            vol.Coerce(float), vol.Range(min=1.0, max=500.0)
        ),
    }
)


async def async_setup_services(hass: HomeAssistant) -> None:
    """Register the KiloCalm services once."""
    if hass.services.has_service(
        DOMAIN, SERVICE_LOG_WATER
    ) and hass.services.has_service(DOMAIN, SERVICE_LOG_WEIGHT):
        return

    async def async_log_water(call: ServiceCall) -> None:
        """Handle the log_water service call."""
        coordinator = _async_get_coordinator(hass, call.data)
        await coordinator.async_log_water(call.data["amount_ml"])
        await coordinator.async_request_refresh()

    async def async_log_weight(call: ServiceCall) -> None:
        """Handle the log_weight service call."""
        coordinator = _async_get_coordinator(hass, call.data)
        await coordinator.async_log_weight(call.data["weight_kg"])
        await coordinator.async_request_refresh()

    hass.services.async_register(
        DOMAIN, SERVICE_LOG_WATER, async_log_water, schema=LOG_WATER_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_LOG_WEIGHT, async_log_weight, schema=LOG_WEIGHT_SCHEMA
    )


def _async_get_coordinator(
    hass: HomeAssistant, data: dict[str, Any]
) -> KiloCalmDataUpdateCoordinator:
    """Resolve the coordinator from the service target or the single account."""
    if ATTR_CONFIG_ENTRY_ID in data:
        entry = hass.config_entries.async_get_entry(data[ATTR_CONFIG_ENTRY_ID])
        return _coordinator_for_entry(hass, entry)

    if ATTR_DEVICE_ID in data:
        device_ids = data[ATTR_DEVICE_ID]
        if isinstance(device_ids, str):
            device_ids = [device_ids]
        if len(device_ids) != 1:
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="multiple_targets",
            )
        device = dr.async_get(hass).async_get(device_ids[0])
        if device is None:
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="unknown_target",
            )
        entries = [
            entry
            for entry_id in device.config_entries
            if (entry := hass.config_entries.async_get_entry(entry_id)) is not None
            and entry.domain == DOMAIN
        ]
        if len(entries) != 1:
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="unknown_target",
            )
        return _coordinator_for_entry(hass, entries[0])

    entries = [
        entry
        for entry in hass.config_entries.async_entries(DOMAIN)
        if hass.data.get(DOMAIN, {}).get(entry.entry_id) is not None
    ]
    if not entries:
        raise ServiceValidationError(
            translation_domain=DOMAIN,
            translation_key="no_target",
        )
    if len(entries) > 1:
        raise ServiceValidationError(
            translation_domain=DOMAIN,
            translation_key="multiple_targets",
        )
    return _coordinator_for_entry(hass, entries[0])


def _coordinator_for_entry(
    hass: HomeAssistant, entry: ConfigEntry | None
) -> KiloCalmDataUpdateCoordinator:
    """Return the loaded coordinator for a config entry."""
    if entry is None or entry.domain != DOMAIN:
        raise ServiceValidationError(
            translation_domain=DOMAIN,
            translation_key="unknown_target",
        )
    coordinator = hass.data.get(DOMAIN, {}).get(entry.entry_id)
    if coordinator is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN,
            translation_key="entry_not_loaded",
        )
    return coordinator
