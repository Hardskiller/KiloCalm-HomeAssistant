"""DataUpdateCoordinator for the KiloCalm integration."""
from datetime import timedelta
import json
import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers.update_coordinator import (
    DataUpdateCoordinator,
    UpdateFailed,
)
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import (
    DOMAIN, 
    LOGGER, 
    CONF_API_KEY, 
    CONF_ENVIRONMENT, 
    ENV_PRODUCTION, 
    API_BASE_URL_PROD, 
    API_BASE_URL_DEV, 
    UPDATE_INTERVAL_MINUTES
)

class KiloCalmDataUpdateCoordinator(DataUpdateCoordinator):
    """Class to manage fetching KiloCalm data."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        """Initialize."""
        self.api_key = entry.data[CONF_API_KEY]
        self.env = entry.data.get(CONF_ENVIRONMENT, ENV_PRODUCTION)
        self.base_url = API_BASE_URL_PROD if self.env == ENV_PRODUCTION else API_BASE_URL_DEV
        self.session = async_get_clientsession(hass)
        self._last_known_data = None

        super().__init__(
            hass,
            LOGGER,
            name=DOMAIN,
            update_interval=timedelta(minutes=UPDATE_INTERVAL_MINUTES),
        )

    async def _async_update_data(self):
        """Fetch data from KiloCalm API."""
        try:
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Accept": "application/json"
            }
            async with self.session.get(f"{self.base_url}/summary", headers=headers, timeout=10) as response:
                if response.status == 401:
                    raise UpdateFailed("Invalid API Key or API Key revoked.")
                
                # If rate limited (429) or server error, fallback to last known data
                if response.status in (429, 500, 502, 503, 504):
                    LOGGER.warning(f"KiloCalm API returned {response.status}. Using last known data if available.")
                    if self._last_known_data:
                        return self._last_known_data
                    raise UpdateFailed(f"API returned {response.status} and no previous data available.")
                
                response.raise_for_status()
                data = await response.json()
                self._last_known_data = data
                return data

        except aiohttp.ClientError as err:
            LOGGER.warning(f"Connection error to KiloCalm API: {err}")
            if self._last_known_data:
                return self._last_known_data
            raise UpdateFailed(f"Error communicating with API: {err}") from err
