"""DataUpdateCoordinator for the KiloCalm integration."""

from __future__ import annotations

import asyncio
import json
from datetime import timedelta
from typing import Any

import aiohttp
import homeassistant.util.dt as dt_util
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import (
    DataUpdateCoordinator,
    UpdateFailed,
)

from .const import (
    API_BASE_URL_DEV,
    API_BASE_URL_PROD,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    DEFAULT_ENVIRONMENT,
    DOMAIN,
    ENV_PRODUCTION,
    LOGGER,
    UPDATE_INTERVAL_MINUTES,
)


class KiloCalmAuthError(HomeAssistantError):
    """The API key is invalid or revoked."""


class KiloCalmRateLimitError(HomeAssistantError):
    """The KiloCalm API rate limit was hit."""


class KiloCalmServerError(HomeAssistantError):
    """The KiloCalm API returned a server error."""


class KiloCalmConnectionError(HomeAssistantError):
    """The KiloCalm API could not be reached."""


class KiloCalmRequestError(HomeAssistantError):
    """The KiloCalm API rejected the request."""


class KiloCalmDataUpdateCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Class to manage fetching KiloCalm data."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        """Initialize."""
        self.api_key: str = entry.data[CONF_API_KEY]
        self.env: str = entry.data.get(CONF_ENVIRONMENT, DEFAULT_ENVIRONMENT)
        self.base_url: str = (
            API_BASE_URL_PROD if self.env == ENV_PRODUCTION else API_BASE_URL_DEV
        )
        self.session = async_get_clientsession(hass)
        self._last_known_data: dict[str, Any] | None = None
        self._last_known_profile: dict[str, Any] | None = None
        self.user_id: str | None = entry.unique_id

        super().__init__(
            hass,
            LOGGER,
            name=DOMAIN,
            update_interval=timedelta(minutes=UPDATE_INTERVAL_MINUTES),
        )

    def _headers(self) -> dict[str, str]:
        """Return the headers for the KiloCalm API."""
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }

    def _tz_params(self) -> dict[str, int]:
        """Return the HA UTC offset for the local calendar day."""
        offset = dt_util.now().utcoffset()
        minutes = int(offset.total_seconds() // 60) if offset is not None else 0
        return {"tz_offset_minutes": minutes}

    async def _async_request(
        self,
        method: str,
        path: str,
        payload: dict[str, Any] | None = None,
        params: dict[str, Any] | None = None,
        request_timeout: int = 10,
    ) -> dict[str, Any]:
        """Make a request to the KiloCalm API and map failures to HA errors."""
        url = f"{self.base_url}{path}"
        try:
            async with self.session.request(
                method,
                url,
                headers=self._headers(),
                json=payload,
                params=params,
                timeout=request_timeout,
            ) as response:
                body = await response.text()
                if response.status == 401:
                    raise KiloCalmAuthError("KiloCalm API key is invalid or revoked.")
                if response.status == 403:
                    raise KiloCalmRequestError(
                        "KiloCalm API denied the request (HTTP 403)."
                    )
                if response.status == 429:
                    raise KiloCalmRateLimitError("KiloCalm API rate limit exceeded.")
                if response.status >= 500:
                    raise KiloCalmServerError(
                        f"KiloCalm API is unavailable (HTTP {response.status})."
                    )
                if response.status >= 400:
                    message = _error_message(body) or f"HTTP {response.status}"
                    raise KiloCalmRequestError(
                        f"KiloCalm API rejected the request: {message}"
                    )
                if not body:
                    return {}
                try:
                    decoded = json.loads(body)
                except ValueError:
                    return {}
                return decoded if isinstance(decoded, dict) else {}
        except (TimeoutError, aiohttp.ClientError) as err:
            raise KiloCalmConnectionError(
                f"Error communicating with the KiloCalm API: {err}"
            ) from err

    @property
    def profile(self) -> dict[str, Any] | None:
        """Return the normalized base identity, if the API provides it."""
        if not self.data:
            return None
        profile = self.data.get("profile")
        return profile if isinstance(profile, dict) else None

    async def _async_fetch_profile(self) -> dict[str, Any] | None:
        """Fetch the base identity, tolerating older/frozen APIs.

        The summary endpoint is the compatibility baseline. If `/profile` is
        not deployed yet (404), rate limited, or temporarily unavailable, the
        integration keeps working with the last known profile.
        """
        try:
            profile = await self._async_request("GET", "/profile")
        except KiloCalmAuthError:
            raise
        except (
            KiloCalmRequestError,
            KiloCalmRateLimitError,
            KiloCalmServerError,
            KiloCalmConnectionError,
        ) as err:
            LOGGER.debug("KiloCalm profile endpoint unavailable: %s", err)
            return self._last_known_profile

        if not isinstance(profile, dict):
            return self._last_known_profile
        return profile

    async def _async_update_data(self) -> dict[str, Any]:
        """Fetch data from the KiloCalm API."""
        try:
            data = await self._async_request(
                "GET", "/summary", params=self._tz_params()
            )
            user_id = data.get("user_id")
            if not isinstance(user_id, str) or not user_id:
                raise UpdateFailed("KiloCalm API did not return a stable user_id.")
            self.user_id = user_id

            profile = await self._async_fetch_profile()
            if profile is not None:
                self._last_known_profile = profile
            elif self._last_known_profile is not None:
                profile = self._last_known_profile
            if profile is not None:
                data["profile"] = profile

            self._last_known_data = data
            return data
        except (KiloCalmAuthError, KiloCalmRequestError, UpdateFailed) as err:
            raise UpdateFailed(str(err)) from err
        except (
            KiloCalmRateLimitError,
            KiloCalmServerError,
            KiloCalmConnectionError,
        ) as err:
            if self._last_known_data is not None:
                LOGGER.warning(
                    "KiloCalm API request failed (%s); using last known data",
                    err,
                )
                return self._last_known_data
            raise UpdateFailed(str(err)) from err

    async def async_log_water(self, amount_ml: int) -> None:
        """Log water to KiloCalm."""
        await self._async_request(
            "POST",
            "/water",
            {"amount_ml": amount_ml},
            params=self._tz_params(),
        )

    async def async_watch(
        self, cursor: str | None, *, timeout: int = 25
    ) -> dict[str, Any]:
        """Fetch one long-poll result from the API."""
        params: dict[str, Any] = self._tz_params()
        params["timeout"] = timeout
        if cursor:
            params["since"] = cursor
        return await self._async_request(
            "GET", "/watch", params=params, request_timeout=timeout + 10
        )

    async def async_watch_loop(self) -> None:
        """Keep the summary in sync while the API supports /watch."""
        cursor: str | None = None
        backoff = 5
        while True:
            try:
                result = await self.async_watch(cursor)
            except KiloCalmAuthError as err:
                LOGGER.error("KiloCalm live updates stopped: %s", err)
                return
            except KiloCalmRequestError as err:
                LOGGER.info(
                    "KiloCalm live updates unavailable; falling back to polling: %s",
                    err,
                )
                return
            except (
                KiloCalmRateLimitError,
                KiloCalmServerError,
                KiloCalmConnectionError,
            ) as err:
                LOGGER.debug("KiloCalm live update failed: %s", err)
                await asyncio.sleep(backoff)
                backoff = min(backoff * 2, 60)
                continue
            except Exception as err:  # noqa: BLE001  # pylint: disable=broad-except
                # Unexpected programming/parsing errors should not crash the
                # integration; the 30-minute poll remains as a safety net.
                LOGGER.warning("KiloCalm live updates stopped: %s", err)
                return

            backoff = 5
            cursor = result.get("cursor") or cursor
            summary = result.get("summary")
            if result.get("changed") and isinstance(summary, dict):
                # Replace the summary instead of merging it: a missing
                # weight/tre key means the value is gone, not unchanged.
                merged = dict(summary)
                if self.profile is not None:
                    merged["profile"] = self.profile
                self._last_known_data = merged
                self.async_set_updated_data(merged)

    async def async_log_weight(
        self, weight_kg: float, measured_at: str | None = None
    ) -> None:
        """Log a weight measurement to KiloCalm."""
        await self._async_request(
            "POST",
            "/weight",
            {
                "weight_kg": weight_kg,
                "measured_at": measured_at or dt_util.now().isoformat(),
            },
        )

    async def async_toggle_tre(self, active: bool) -> None:
        """Start or end the KiloCalm fasting (TRE) session."""
        await self._async_request(
            "POST",
            "/tre/toggle",
            {"state": "on" if active else "off"},
        )


def _error_message(body: str) -> str | None:
    """Extract the API error message from a response body, if present."""
    if not body:
        return None
    try:
        decoded = json.loads(body)
    except ValueError:
        return None
    if isinstance(decoded, dict):
        message = decoded.get("error")
        if isinstance(message, str):
            return message
    return None
