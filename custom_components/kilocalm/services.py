import logging
import aiohttp
import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import config_validation as cv
import homeassistant.util.dt as dt_util

from .const import DOMAIN, LOGGER

SERVICE_LOG_WATER = "log_water"
SERVICE_LOG_WEIGHT = "log_weight"

LOG_WATER_SCHEMA = vol.Schema(
    {
        vol.Required("amount_ml"): vol.All(vol.Coerce(int), vol.Range(min=1)),
    }
)

LOG_WEIGHT_SCHEMA = vol.Schema(
    {
        vol.Required("weight_kg"): vol.All(vol.Coerce(float), vol.Range(min=1.0)),
    }
)

async def async_setup_services(hass: HomeAssistant, coordinator) -> None:
    """Set up KiloCalm services."""

    async def log_water(call: ServiceCall) -> None:
        """Handle the log_water service call."""
        amount_ml = call.data["amount_ml"]
        
        headers = {
            "Authorization": f"Bearer {coordinator.api_key}",
            "Content-Type": "application/json"
        }
        
        # Determine base URL dynamically (could be prod or dev)
        url = f"{coordinator.base_url}/water"
        payload = {"amount_ml": amount_ml}
        
        try:
            async with coordinator.session.post(url, headers=headers, json=payload, timeout=10) as response:
                response.raise_for_status()
                # Trigger a coordinator refresh to update sensors immediately
                await coordinator.async_request_refresh()
        except aiohttp.ClientError as err:
            LOGGER.error(f"Failed to log water to KiloCalm: {err}")

    async def log_weight(call: ServiceCall) -> None:
        """Handle the log_weight service call."""
        weight_kg = call.data["weight_kg"]
        
        headers = {
            "Authorization": f"Bearer {coordinator.api_key}",
            "Content-Type": "application/json"
        }
        
        # We need to send measured_at for weight. Use current local time from HA.
        measured_at = dt_util.now().isoformat()
        
        url = f"{coordinator.base_url}/weight"
        payload = {
            "weight_kg": weight_kg,
            "measured_at": measured_at
        }
        
        try:
            async with coordinator.session.post(url, headers=headers, json=payload, timeout=10) as response:
                response.raise_for_status()
                # Trigger a coordinator refresh to update sensors immediately
                await coordinator.async_request_refresh()
        except aiohttp.ClientError as err:
            LOGGER.error(f"Failed to log weight to KiloCalm: {err}")

    hass.services.async_register(
        DOMAIN, SERVICE_LOG_WATER, log_water, schema=LOG_WATER_SCHEMA
    )
    
    hass.services.async_register(
        DOMAIN, SERVICE_LOG_WEIGHT, log_weight, schema=LOG_WEIGHT_SCHEMA
    )
