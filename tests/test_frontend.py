"""Tests for the bundled KiloCalm frontend asset."""

from __future__ import annotations

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL
from homeassistant.setup import async_setup_component

from custom_components.kilocalm.const import VERSION
from custom_components.kilocalm.frontend import (
    FRONTEND_FILE,
    FRONTEND_URL,
    async_setup_frontend,
)


async def test_frontend_bundle_is_served_and_registered(hass):
    """The prebuilt card bundle exists and is exposed to the frontend."""
    assert await async_setup_component(hass, "frontend", {})
    await hass.async_block_till_done()

    await async_setup_frontend(hass)
    await hass.async_block_till_done()

    assert FRONTEND_FILE.is_file()
    assert f"{FRONTEND_URL}?v={VERSION}" in hass.data[DATA_EXTRA_MODULE_URL].urls


async def test_frontend_setup_is_idempotent(hass):
    """Calling the setup twice does not register the bundle twice."""
    assert await async_setup_component(hass, "frontend", {})
    await hass.async_block_till_done()

    await async_setup_frontend(hass)
    await async_setup_frontend(hass)

    urls = [
        url
        for url in hass.data[DATA_EXTRA_MODULE_URL].urls
        if url.startswith(FRONTEND_URL)
    ]
    assert urls == [f"{FRONTEND_URL}?v={VERSION}"]
