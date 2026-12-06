"""Tests for the KiloCalm identity websocket API."""

from __future__ import annotations

from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kilocalm.const import (
    API_BASE_URL_DEV,
    API_BASE_URL_PROD,
    CONF_API_KEY,
    CONF_ENVIRONMENT,
    CONF_PERSON_ENTITY,
    CONF_VISIBLE_TO,
    DOMAIN,
    ENV_DEVELOPMENT,
    ENV_PRODUCTION,
)

USER_ID = "11111111-2222-3333-4444-555555555555"
OTHER_USER_ID = "99999999-8888-7777-6666-555555555555"


def _summary(user_id: str, water: int = 750) -> dict:
    return {
        "user_id": user_id,
        "water": {"today_ml": water},
        "macros": {
            "calories_kcal": 2000,
            "protein_g": 120,
            "carbs_g": 200,
            "fat_g": 70,
            "fiber_g": 30,
        },
        "tre": {"start_time": "2026-12-05T08:00:00+00:00"},
    }


def _profile(user_id: str, name: str) -> dict:
    return {
        "user_id": user_id,
        "display_name": name,
        "gender": "male",
        "height_cm": 180.0,
        "weight_kg": 80.5,
        "body_fat_percent": 18.5,
        "body_fat_source": "measured",
        "goal_type": "lose_weight",
        "activity_level": "light",
        "targets": {
            "calories_kcal": 2100,
            "protein_g": 140,
            "water_ml": 2500,
            "fiber_g": 35,
            "steps": 9000,
            "sleep_min": 450,
        },
        "fasting_enabled": True,
        "onboarding_completed": True,
        "source": "profile",
    }


async def _setup_entry(
    hass,
    aioclient_mock,
    *,
    entry_id: str,
    title: str,
    user_id: str,
    name: str,
    options: dict | None = None,
    environment: str = ENV_DEVELOPMENT,
    water: int = 750,
) -> MockConfigEntry:
    base_url = (
        API_BASE_URL_PROD if environment == ENV_PRODUCTION else API_BASE_URL_DEV
    )
    aioclient_mock.get(f"{base_url}/summary", json=_summary(user_id, water))
    aioclient_mock.get(f"{base_url}/profile", json=_profile(user_id, name))

    entry = MockConfigEntry(
        domain=DOMAIN,
        entry_id=entry_id,
        title=title,
        unique_id=user_id,
        data={
            CONF_API_KEY: "test-key",
            CONF_ENVIRONMENT: environment,
        },
        options=options or {},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _non_admin_token(hass):
    user = await hass.auth.async_create_user("Max")
    refresh_token = await hass.auth.async_create_refresh_token(user, "test")
    return user, hass.auth.async_create_access_token(refresh_token)


async def test_admin_lists_all_identities(hass, aioclient_mock, hass_ws_client):
    """Admins see every loaded KiloCalm account."""
    entry = await _setup_entry(
        hass,
        aioclient_mock,
        entry_id="entry-1",
        title="KiloCalm john",
        user_id=USER_ID,
        name="John",
    )

    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "kilocalm/identities/list"})
    result = await client.receive_json()

    assert result["success"] is True
    identities = result["result"]["identities"]
    assert len(identities) == 1
    identity = identities[0]
    assert identity["entry_id"] == entry.entry_id
    assert identity["user_id"] == USER_ID
    assert identity["name"] == "John"
    assert identity["source"] == "profile"
    assert identity["targets"]["calories_kcal"] == 2100
    assert identity["today"]["water_ml"] == 750
    assert identity["today"]["fasting_start"] == "2026-12-05T08:00:00+00:00"
    assert (
        identity["entities"]["water_today"]
        == "sensor.kilocalm_john_water_today"
    )
    assert identity["entities"]["profile"] == "sensor.kilocalm_john_base_identity"
    assert (
        identity["entities"]["tre_session_active"]
        == "switch.kilocalm_john_fasting_active"
    )


async def test_non_admin_only_sees_the_linked_identity(
    hass, aioclient_mock, hass_ws_client
):
    """A non-admin only sees the account linked to their person."""
    await _setup_entry(
        hass,
        aioclient_mock,
        entry_id="entry-1",
        title="KiloCalm max",
        user_id=USER_ID,
        name="Max",
        options={CONF_PERSON_ENTITY: "person.max"},
    )
    await _setup_entry(
        hass,
        aioclient_mock,
        entry_id="entry-2",
        title="KiloCalm jane",
        user_id=OTHER_USER_ID,
        name="Jane",
        options={CONF_PERSON_ENTITY: "person.jane"},
        environment=ENV_PRODUCTION,
        water=500,
    )

    user, token = await _non_admin_token(hass)
    hass.states.async_set(
        "person.max", "home", {"user_id": user.id, "friendly_name": "Max"}
    )
    client = await hass_ws_client(hass, access_token=token)

    await client.send_json({"id": 1, "type": "kilocalm/identities/list"})
    result = await client.receive_json()

    identities = result["result"]["identities"]
    assert [identity["name"] for identity in identities] == ["Max"]


async def test_share_list_grants_access(hass, aioclient_mock, hass_ws_client):
    """An identity shared with a person is visible to that HA user."""
    await _setup_entry(
        hass,
        aioclient_mock,
        entry_id="entry-1",
        title="KiloCalm jane",
        user_id=OTHER_USER_ID,
        name="Jane",
        options={
            CONF_PERSON_ENTITY: "person.jane",
            CONF_VISIBLE_TO: ["person.max"],
        },
    )

    user, token = await _non_admin_token(hass)
    hass.states.async_set(
        "person.max", "home", {"user_id": user.id, "friendly_name": "Max"}
    )
    client = await hass_ws_client(hass, access_token=token)

    await client.send_json({"id": 1, "type": "kilocalm/identities/list"})
    result = await client.receive_json()

    assert [identity["name"] for identity in result["result"]["identities"]] == [
        "Jane"
    ]


async def test_identity_without_person_is_hidden_from_non_admins(
    hass, aioclient_mock, hass_ws_client
):
    """Without a person link or share list, non-admins see nothing."""
    await _setup_entry(
        hass,
        aioclient_mock,
        entry_id="entry-1",
        title="KiloCalm john",
        user_id=USER_ID,
        name="John",
    )

    _, token = await _non_admin_token(hass)
    client = await hass_ws_client(hass, access_token=token)

    await client.send_json({"id": 1, "type": "kilocalm/identities/list"})
    result = await client.receive_json()

    assert result["result"]["identities"] == []


async def test_subscription_pushes_updates(hass, aioclient_mock, hass_ws_client):
    """Subscribers get an initial payload and an update on refresh."""
    entry = await _setup_entry(
        hass,
        aioclient_mock,
        entry_id="entry-1",
        title="KiloCalm john",
        user_id=USER_ID,
        name="John",
    )
    coordinator = hass.data[DOMAIN][entry.entry_id]

    client = await hass_ws_client(hass)
    await client.send_json(
        {"id": 1, "type": "kilocalm/identities/subscribe"}
    )

    result = await client.receive_json()
    assert result["success"] is True
    initial = await client.receive_json()
    assert initial["event"]["identities"][0]["name"] == "John"

    await coordinator.async_request_refresh()
    await hass.async_block_till_done()

    update = await client.receive_json()
    assert update["event"]["identities"][0]["name"] == "John"
