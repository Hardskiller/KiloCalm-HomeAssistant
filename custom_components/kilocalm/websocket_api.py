"""WebSocket API for the KiloCalm identity dashboard."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import (
    CONF_PERSON_ENTITY,
    CONF_VISIBLE_TO,
    DOMAIN,
    SIGNAL_IDENTITIES_UPDATED,
)
from .coordinator import KiloCalmDataUpdateCoordinator


def async_setup_websocket_api(hass: HomeAssistant) -> None:
    """Register the identity commands once."""
    marker = f"{DOMAIN}_websocket_api_registered"
    if hass.data.get(marker):
        return
    hass.data[marker] = True
    websocket_api.async_register_command(hass, ws_list_identities)
    websocket_api.async_register_command(hass, ws_subscribe_identities)


def _entity_ids(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, str | None]:
    """Resolve the account's entity ids without relying on frontend registries."""
    registry = er.async_get(hass)

    def entity_id(domain: str, key: str) -> str | None:
        return registry.async_get_entity_id(
            domain, DOMAIN, f"{entry.entry_id}_{key}"
        )

    return {
        "water_today": entity_id("sensor", "water_today"),
        "weight": entity_id("sensor", "weight_latest"),
        "weight_tendency_7d": entity_id("sensor", "weight_tendency_7d"),
        "calories_today": entity_id("sensor", "calories_today"),
        "protein_today": entity_id("sensor", "protein_today"),
        "carbs_today": entity_id("sensor", "carbs_today"),
        "fat_today": entity_id("sensor", "fat_today"),
        "profile": entity_id("sensor", "profile"),
        "calorie_goal": entity_id("sensor", "calorie_goal"),
        "protein_goal": entity_id("sensor", "protein_goal"),
        "water_goal": entity_id("sensor", "water_goal"),
        "tre_session": entity_id("sensor", "tre_session"),
        "tre_session_active": entity_id("switch", "tre_session_active"),
    }


def _identity_payload(
    entry: ConfigEntry,
    coordinator: KiloCalmDataUpdateCoordinator,
    hass: HomeAssistant,
) -> dict[str, Any]:
    """Build one identity for the card, without leaking unrelated fields."""
    profile = coordinator.profile or {}
    summary = coordinator.data or {}
    water = summary.get("water") or {}
    macros = summary.get("macros") or {}
    tre = summary.get("tre") or {}

    return {
        "user_id": entry.unique_id,
        "entry_id": entry.entry_id,
        "name": profile.get("display_name") or entry.title or "KiloCalm",
        "person_entity": entry.options.get(CONF_PERSON_ENTITY),
        "entities": _entity_ids(hass, entry),
        "source": profile.get("source", "unavailable"),
        "onboarding_completed": bool(profile.get("onboarding_completed", False)),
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
        "today": {
            "water_ml": water.get("today_ml"),
            "calories_kcal": macros.get("calories_kcal"),
            "protein_g": macros.get("protein_g"),
            "carbs_g": macros.get("carbs_g"),
            "fat_g": macros.get("fat_g"),
            "fiber_g": macros.get("fiber_g"),
            "fasting_start": tre.get("start_time"),
        },
    }


def _person_entities_for_user(hass: HomeAssistant, user_id: str) -> set[str]:
    """Return the person entities linked to a Home Assistant user."""
    return {
        state.entity_id
        for state in hass.states.async_all("person")
        if state.attributes.get("user_id") == user_id
    }


def _can_view(
    entry: ConfigEntry,
    *,
    is_admin: bool,
    person_entities: set[str],
) -> bool:
    """Apply the server-side visibility rules for one account."""
    if is_admin:
        return True

    own_person = entry.options.get(CONF_PERSON_ENTITY)
    if own_person in person_entities:
        return True

    shared_with = entry.options.get(CONF_VISIBLE_TO) or []
    if isinstance(shared_with, str):
        shared_with = [shared_with]
    return any(person in person_entities for person in shared_with)


def _identities_for_user(hass: HomeAssistant, user: Any) -> list[dict[str, Any]]:
    """Return all identities the current Home Assistant user may see."""
    person_entities = _person_entities_for_user(hass, user.id)
    identities: list[dict[str, Any]] = []

    for entry in hass.config_entries.async_entries(DOMAIN):
        coordinator = hass.data.get(DOMAIN, {}).get(entry.entry_id)
        if coordinator is None:
            continue
        if not _can_view(
            entry,
            is_admin=bool(user.is_admin),
            person_entities=person_entities,
        ):
            continue
        identities.append(_identity_payload(entry, coordinator, hass))

    return identities


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/identities/list"}
)
@websocket_api.async_response
async def ws_list_identities(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the identities visible to the connected user."""
    connection.send_result(
        msg["id"],
        {"identities": _identities_for_user(hass, connection.user)},
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/identities/subscribe"}
)
@websocket_api.async_response
async def ws_subscribe_identities(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Subscribe to identity updates (initial payload + coordinator refreshes)."""

    @callback
    def forward_identities() -> None:
        connection.send_event(
            msg["id"],
            {"identities": _identities_for_user(hass, connection.user)},
        )

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, SIGNAL_IDENTITIES_UPDATED, forward_identities
    )
    connection.send_result(msg["id"])
    forward_identities()
