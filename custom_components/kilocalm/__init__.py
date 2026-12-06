"""The KiloCalm integration."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, SIGNAL_IDENTITIES_UPDATED
from .coordinator import KiloCalmDataUpdateCoordinator
from .frontend import async_setup_frontend
from .services import async_setup_services
from .websocket_api import async_setup_websocket_api

PLATFORMS: list[Platform] = [Platform.SENSOR, Platform.SWITCH]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up the KiloCalm integration."""
    async_setup_websocket_api(hass)
    await async_setup_frontend(hass)
    await async_setup_services(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up KiloCalm from a config entry."""
    hass.data.setdefault(DOMAIN, {})

    coordinator = KiloCalmDataUpdateCoordinator(hass, entry)
    await coordinator.async_config_entry_first_refresh()

    user_id = coordinator.user_id
    if entry.unique_id is None and user_id is not None:
        # v0.0.2 entries have no unique_id. Persist the stable backend user id
        # so a second config entry for the same account is rejected.
        hass.config_entries.async_update_entry(entry, unique_id=user_id)
    elif (
        entry.unique_id is not None
        and user_id is not None
        and entry.unique_id != user_id
    ):
        raise ConfigEntryError(
            "The configured API key belongs to a different KiloCalm account."
        )

    hass.data[DOMAIN][entry.entry_id] = coordinator

    # Push fresh identity data to dashboard subscribers on every refresh.
    entry.async_on_unload(
        coordinator.async_add_listener(
            lambda: async_dispatcher_send(hass, SIGNAL_IDENTITIES_UPDATED)
        )
    )

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    # Keep the summary fresh while the API supports the long-poll endpoint.
    # The task is canceled automatically when the config entry unloads; an
    # older API without /watch returns 404 and the loop falls back to polling.
    entry.async_create_background_task(
        hass,
        coordinator.async_watch_loop(),
        f"{DOMAIN}_watch_{entry.entry_id}",
    )

    # Listen for options flow changes.
    entry.async_on_unload(entry.add_update_listener(async_reload_entry))

    async_dispatcher_send(hass, SIGNAL_IDENTITIES_UPDATED)
    return True


async def async_reload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload config entry when options change."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    if unload_ok := await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        hass.data[DOMAIN].pop(entry.entry_id)
        async_dispatcher_send(hass, SIGNAL_IDENTITIES_UPDATED)

    return unload_ok
