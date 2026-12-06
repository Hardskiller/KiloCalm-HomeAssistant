"""Frontend registration for the KiloCalm identity card."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

from .const import DOMAIN, LOGGER, VERSION

FRONTEND_DIR = Path(__file__).parent / "frontend"
FRONTEND_FILE = FRONTEND_DIR / "kilocalm-identities.js"
FRONTEND_URL = f"/{DOMAIN}/kilocalm-identities.js"


async def async_setup_frontend(hass: HomeAssistant) -> None:
    """Serve and register the bundled card once."""
    marker = f"{DOMAIN}_frontend_registered"
    if hass.data.get(marker):
        return

    if not FRONTEND_FILE.is_file():
        LOGGER.warning(
            "KiloCalm frontend bundle is missing at %s; the identity card is "
            "not available",
            FRONTEND_FILE,
        )
        return

    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                FRONTEND_URL,
                str(FRONTEND_FILE),
                cache_headers=False,
            )
        ]
    )
    add_extra_js_url(hass, f"{FRONTEND_URL}?v={VERSION}")
    hass.data[marker] = True
