# KiloCalm Home Assistant Integration

![Version](https://img.shields.io/badge/version-v0.0.6-blue)
![HACS](https://img.shields.io/badge/HACS-Custom_Component-orange)
![Home Assistant](https://img.shields.io/badge/Home_Assistant-%E2%89%A52024.11.0-blueviolet)

Official Home Assistant integration for **KiloCalm** — nutrition, water, weight,
and fasting (TRE) data, plus actions to log water and weight from automations.

> **Beta notice (v0.0.6):** The Production API is currently frozen. The
> integration therefore defaults to the **Development** environment. The
> environment selector remains available and can be switched back to
> Production without a code change once the Production API is live again.

## Features

- **Sensors:** water today, latest weight, 7-day weight tendency, calories,
  protein, carbs, fat, and the start time of the active fasting session.
- **Base identity:** a profile sensor with gender, height, weight, body-fat
  percentage, goal type, activity level, and targets, plus calorie, protein,
  and water goal sensors for automations.
- **Switch:** start and end the fasting (TRE) session.
- **Services:** `kilocalm.log_water` and `kilocalm.log_weight`.
- **Multi-account ready:** services can target a device or config entry. With a
  single account, the target can be omitted.
- **Multi-user ready:** link each account to a Home Assistant person and share
  identities with additional people for per-user dashboards.
- **Options flow:** update the API key or environment, person link, and
  visibility later.
- **Languages:** English and German.
- **Dashboards:** identity card, dashboard strategy, and ready-to-use
  Lovelace YAML templates in `lovelace/`.

Not included in v0.0.6: meal logging, points/levels, and fasting streak
sensors. The API does not expose those values for Home Assistant yet.

## Installation via HACS (custom repository)

1. Open Home Assistant and go to **HACS → Integrations**.
2. Open the three-dot menu and choose **Custom repositories**.
3. Add `https://github.com/Hardskiller/KiloCalm-HomeAssistant` as an
   **Integration**.
4. Download the repository and restart Home Assistant.
5. Go to **Settings → Devices & services → Add integration → KiloCalm**.
6. Pair with the KiloCalm app: open **Profile → Home Assistant / API keys**,
   tap **Scan QR code**, and scan the QR code shown by Home Assistant. You can
   also enter the displayed short code manually. Alternatively, paste an API
   key generated in your KiloCalm profile.

The API key name becomes part of the device name and entity IDs, for example
`sensor.kilocalm_john_water_today`. Name the key after the account (e.g.
`john`) if you use the provided dashboards.

## Services

```yaml
action: kilocalm.log_water
data:
  amount_ml: 250

action: kilocalm.log_weight
data:
  weight_kg: 75.5
```

With multiple KiloCalm accounts, target the account explicitly:

```yaml
action: kilocalm.log_water
data:
  device_id: 0123456789abcdef
  amount_ml: 250
```

`config_entry_id` is supported as an alternative to the device target. If more
than one account exists and no target is given, the service fails with a clear
validation error.

## Identity card

The integration ships the `custom:kilocalm-identities-card` Lovelace card and
registers it automatically. Add it to any dashboard:

```yaml
type: custom:kilocalm-identities-card
title: Basisidentitäten
layout: compact        # compact | detailed
columns: auto          # auto | 1 | 2 | 3 | 4
mode: list             # list | current_user
identities:            # optional; default: all accounts
  - <user_id>
  - <entry_id>
```

- `mode: current_user` shows only the identity linked to the logged-in Home
  Assistant user.
- `identities` accepts the stable `user_id` or the `config_entry_id`; the visual
  editor writes `user_id`.
- `compact` shows avatar, name, weight, body-fat percentage, and goal chips.
  `detailed` adds the full profile, targets, and today's values.
- Clicking a tile opens a detail dialog.
- Accounts without profile data are marked as **Demo**.

## Dashboard strategy

Create a dashboard from the `custom:kilocalm-identities` strategy:

```yaml
strategy:
  type: custom:kilocalm-identities
  title: KiloCalm
  # optional:
  identities:
    - <user_id>
    - <entry_id>
  layout: compact        # compact | detailed
  columns: auto          # auto | 1 | 2 | 3 | 4
```

The strategy generates an **Overview** view with the compact card and one
**view per identity** with the detailed profile plus macros, fasting, water,
and weight for that account. Views are generated per logged-in user, so
non-admins only get their own or shared identities.

On Home Assistant 2026.5+ the strategy also appears in the new dashboard
dialog. On older versions, add the YAML block above in raw dashboard
configuration mode.

For a purely personal dashboard, create a second dashboard with the same
strategy and list only your own identity under `identities`.

## Data freshness and synchronization

Since v0.0.6 the integration keeps a long-poll connection open and updates
within seconds when water, macros, weight, or fasting data changes. The
30-minute poll remains as a safety net. If the API does not provide the watch
endpoint (older deployment), the integration automatically falls back to the
30-minute poll. Opening a dashboard does not force a fresh API request.

## Time zone and "today"

Daily sensors use the Home Assistant time zone. The KiloCalm app stores entries
on the local calendar day, so an entry at 00:05 belongs to the new day.

Known issue in v0.0.5: between local midnight and 01:00 (Europe/Berlin), the
API still uses the UTC date for the daily summary. Water and macros from that
window can be attributed to the previous day. Fixed in v0.0.6.

## Troubleshooting

| Symptom | What to check |
|---|---|
| `source: unavailable` | API down or key rejected; check `/health`, the API key, and the Home Assistant log |
| `source: fallback` | The account has no profile data; complete onboarding or profile goals in the app |
| All sensors `unavailable` | API container down or key revoked; check the API health endpoint |
| Card does not load | Restart Home Assistant; verify the Lovelace resource and integration version |
| Live updates not active | Check the Home Assistant log for `/watch`; older APIs fall back to the 30-minute poll |
| Water "missing" after midnight | Fixed in v0.0.6; upgrade if you are still on v0.0.5 |

## Architecture and documentation

The source of truth is the private KiloCalm monorepo
(`packages/ha-integration`). This repository is a read-only release mirror.
The card and strategy live in `frontend/src/`; the built bundle is committed at
`custom_components/kilocalm/frontend/kilocalm-identities.js` and is checked by CI.

Architecture, API/WS contracts, permissions, and the sync design are documented
in the engineering repository:

- `KiloCalm-Engineering/Platform/HomeAssistant.md`
- `KiloCalm-Engineering/Features/HomeAssistant/HomeAssistant Technical Design.md`
- `KiloCalm-Engineering/ADR/ADR-053.md`
- `KiloCalm-Engineering/ADR/ADR-033.md` (time convention)

## Lovelace dashboards

The `lovelace/` directory contains templates for macros, fasting, and
water/weight. The templates use `_john_` as a placeholder. Replace `john` with
the name you used for the API key.

Entity IDs are generated in your Home Assistant language. The templates use
English IDs (for example `sensor.kilocalm_john_water_today`). If your Home
Assistant runs in German, adjust them to the German IDs (for example
`sensor.kilocalm_john_wasser_heute`) or rename the entities once.

## Security

- Authentication uses a KiloCalm API key; your master password is never sent to
  Home Assistant.
- The API key is stored in the Home Assistant config entry and redacted from
  diagnostics downloads.
- QR pairing: the QR code contains only a short-lived pairing code, never the
  API key. Home Assistant receives the key during the pairing window over an
  outgoing HTTPS request and proves possession with a poll secret that is never
  shown or scanned.
- The integration sends requests only to `api.kilocalm.de` (Production) or
  `api-dev.kilocalm.de` (Development).

## Development

The source of truth is the private KiloCalm monorepo. This repository is a
read-only release mirror. Please open issues here; see `CONTRIBUTING.md`.

The integration requires Home Assistant **2024.11.0** or newer, because it uses
the modern options-flow API.

---

# KiloCalm Home Assistant Integration (Deutsch)

Offizielle Home Assistant Integration für **KiloCalm** – Ernährung, Wasser,
Gewicht und Fasten (TRE), inklusive Aktionen zum Eintragen von Wasser und
Gewicht aus Automationen.

> **Beta-Hinweis (v0.0.6):** Die Production-API ist derzeit eingefroren. Die
> Integration nutzt deshalb standardmäßig die **Development**-Umgebung. Die
> Umgebungsauswahl bleibt erhalten und kann später ohne Codeänderung wieder
> auf Production gestellt werden.

## Funktionen

- **Sensoren:** Wasser heute, aktuelles Gewicht, Gewichtstendenz (7 Tage),
  Kalorien, Eiweiß, Kohlenhydrate, Fett und Startzeit der aktiven Essenspause.
- **Basisidentität:** ein Profil-Sensor mit Geschlecht, Größe, Gewicht, KFA,
  Ziel, Aktivität und Zielen, plus Kalorien-, Protein- und Wasserziel-Sensoren
  für Automationen.
- **Schalter:** Essenspause starten und beenden.
- **Dienste:** `kilocalm.log_water` und `kilocalm.log_weight`.
- **Multi-Account:** Dienste können auf ein Gerät oder einen Config-Eintrag
  zielen. Bei nur einem Konto kann das Ziel entfallen.
- **Multi-User:** jedes Konto mit einer Home-Assistant-Person verknüpfen und
  für weitere Personen freigeben (pro-User-Dashboards).
- **Options-Flow:** API-Key, Umgebung, Person-Verknüpfung und Sichtbarkeit
  nachträglich ändern.
- **Sprachen:** Deutsch und Englisch.
- **Dashboards:** Identitätskarte, Dashboard-Strategy und fertige
  Lovelace-YAML-Vorlagen im Ordner `lovelace/`.

In v0.0.6 nicht enthalten: Mahlzeiten-Logging, Punkte/Level und
Fasten-Streak-Sensoren. Diese Werte stellt die API für Home Assistant noch
nicht bereit.

## Installation über HACS (Custom Repository)

1. Öffne Home Assistant und gehe zu **HACS → Integrationen**.
2. Öffne das Drei-Punkte-Menü und wähle **Benutzerdefinierte Repositories**.
3. Füge `https://github.com/Hardskiller/KiloCalm-HomeAssistant` als
   **Integration** hinzu.
4. Lade das Repository herunter und starte Home Assistant neu.
5. Gehe zu **Einstellungen → Geräte & Dienste → Integration hinzufügen →
   KiloCalm**.
6. Koppel die Integration mit der KiloCalm-App: Öffne **Profil → Home
   Assistant / API-Keys**, tippe auf **QR-Code scannen** und scanne den von
   Home Assistant angezeigten QR-Code. Alternativ kannst Du den angezeigten
   Kurzcode manuell eingeben oder einen im KiloCalm-Profil erzeugten API-Key
   einfügen.

Der Name des API-Keys wird Teil des Gerätenamens und der Entity-IDs, z. B.
`sensor.kilocalm_john_water_today`. Benenne den Key nach dem Konto (z. B.
`john`), wenn Du die mitgelieferten Dashboards nutzt.

## Dienste

```yaml
action: kilocalm.log_water
data:
  amount_ml: 250

action: kilocalm.log_weight
data:
  weight_kg: 75.5
```

Bei mehreren KiloCalm-Konten das Konto explizit angeben:

```yaml
action: kilocalm.log_water
data:
  device_id: 0123456789abcdef
  amount_ml: 250
```

Alternativ ist `config_entry_id` möglich. Gibt es mehrere Konten und kein Ziel,
schlägt der Dienst mit einer klaren Validierungsfehlermeldung fehl.

## Identitätskarte

Die Integration liefert die Lovelace-Karte `custom:kilocalm-identities-card`
mit und registriert sie automatisch:

```yaml
type: custom:kilocalm-identities-card
title: Basisidentitäten
layout: compact        # compact | detailed
columns: auto          # auto | 1 | 2 | 3 | 4
mode: list             # list | current_user
identities:            # optional; Standard: alle sichtbaren Konten
  - <user_id>
  - <entry_id>
```

- `mode: current_user` zeigt nur die Identität, die mit dem angemeldeten
  Home-Assistant-Benutzer verknüpft ist.
- `identities` akzeptiert `user_id` oder `config_entry_id`; der visuelle Editor
  schreibt `user_id`.
- `compact` zeigt Avatar, Name, Gewicht, KFA und Ziel-Chips. `detailed` ergänzt
  Profil, Ziele und die heutigen Werte.
- Ein Klick auf eine Kachel öffnet den Detail-Dialog.
- Konten ohne Profildaten sind als **Demo** markiert.

## Dashboard-Strategy

Erzeuge ein Dashboard aus der Strategy `custom:kilocalm-identities`:

```yaml
strategy:
  type: custom:kilocalm-identities
  title: KiloCalm
  # optional:
  identities:
    - <user_id>
    - <entry_id>
  layout: compact        # compact | detailed
  columns: auto          # auto | 1 | 2 | 3 | 4
```

Die Strategy erzeugt eine **Übersicht** mit der kompakten Karte und eine
**View pro Identität** mit detailliertem Profil sowie Makros, Essenspause,
Wasser und Gewicht. Die Views werden pro angemeldetem Benutzer erzeugt;
Nicht-Admins erhalten nur ihre eigene oder freigegebene Identitäten.

Für ein rein persönliches Dashboard lege ein zweites Dashboard mit derselben
Strategy an und liste unter `identities` nur die eigene Identität.

## Datenaktualität und Synchronisierung

Seit v0.0.6 hält die Integration eine Long-Poll-Verbindung offen und
aktualisiert innerhalb von Sekunden, wenn sich Wasser, Makros, Gewicht oder
Essenspause ändern. Der 30-Minuten-Poll bleibt als Sicherheitsnetz. Fehlt der
Watch-Endpunkt (ältere API), fällt die Integration automatisch auf den
30-Minuten-Poll zurück. Das Öffnen eines Dashboards erzwingt keinen frischen
API-Abruf.

## Zeitzone und „heute“

Die Tagessensoren verwenden die Zeitzone von Home Assistant. Die KiloCalm-App
speichert Einträge am lokalen Kalendertag; ein Eintrag um 00:05 gehört also zum
neuen Tag.

Bekanntes Problem in v0.0.5: Zwischen lokalem Mitternacht und 01:00 Uhr
(Europe/Berlin) verwendet die API für die Tageszusammenfassung noch das
UTC-Datum. Wasser und Makros aus diesem Fenster können dem Vortag zugeordnet
werden. Behoben in v0.0.6.

## Fehlerbehebung

| Symptom | Prüfung |
|---|---|
| `source: unavailable` | API nicht erreichbar oder Key abgelehnt; `/health`, API-Key und HA-Log prüfen |
| `source: fallback` | Konto ohne Profildaten; Onboarding/Profil-Ziele in der App ausfüllen |
| Alle Sensoren `unavailable` | API-Container down oder Key widerrufen; Health-Endpoint prüfen |
| Karte lädt nicht | Home Assistant neu starten; Lovelace-Ressource und Integrationsversion prüfen |
| Live-Updates nicht aktiv | HA-Log auf `/watch` prüfen; ältere APIs fallen auf den 30-Minuten-Poll zurück |
| Wasser „fehlt“ nach Mitternacht | Behoben in v0.0.6; upgrade, falls noch v0.0.5 läuft |

## Architektur und Dokumentation

Die Quelle der Wahrheit ist das private KiloCalm-Monorepo
(`packages/ha-integration`). Dieses Repository ist ein Read-only-Release-Spiegel.
Karte und Strategy liegen in `frontend/src/`; der gebaute Bundle ist unter
`custom_components/kilocalm/frontend/kilocalm-identities.js` eingecheckt und wird
von der CI geprüft.

Architektur, API-/WS-Verträge, Berechtigungen und das Sync-Design stehen im
Engineering-Repository:

- `KiloCalm-Engineering/Platform/HomeAssistant.md`
- `KiloCalm-Engineering/Features/HomeAssistant/HomeAssistant Technical Design.md`
- `KiloCalm-Engineering/ADR/ADR-053.md`
- `KiloCalm-Engineering/ADR/ADR-033.md` (Zeitkonvention)

## Lovelace-Dashboards

Der Ordner `lovelace/` enthält Vorlagen für Makros, Essenspause und
Wasser/Gewicht. Die Vorlagen verwenden `_john_` als Platzhalter. Ersetze `john`
durch den Namen, den Du für den API-Key verwendet hast.

Entity-IDs werden in der Sprache Deiner Home-Assistant-Instanz erzeugt. Die
Vorlagen nutzen englische IDs (z. B. `sensor.kilocalm_john_water_today`). Bei
deutscher Home-Assistant-Sprache passe sie entsprechend an (z. B.
`sensor.kilocalm_john_wasser_heute`) oder benenne die Entitäten einmalig um.

## Sicherheit

- Die Authentifizierung erfolgt über einen KiloCalm API-Key; Dein
  Hauptpasswort wird nie an Home Assistant übertragen.
- Der API-Key wird im Home-Assistant-Config-Entry gespeichert und in
  Diagnostics-Downloads redigiert.
- QR-Pairing: Der QR-Code enthält nur einen kurzlebigen Pairing-Code, nie den
  API-Key. Home Assistant erhält den Key während des Pairing-Fensters über eine
  ausgehende HTTPS-Anfrage und weist sich mit einem Poll-Secret aus, das nie
  angezeigt oder gescannt wird.
- Die Integration spricht ausschließlich mit `api.kilocalm.de` (Production)
  oder `api-dev.kilocalm.de` (Development).

## Entwicklung

Die Quelle der Wahrheit ist das private KiloCalm-Monorepo. Dieses Repository
ist ein Read-only-Release-Spiegel. Bitte erstelle Issues hier; siehe
`CONTRIBUTING.md`.

Die Integration benötigt Home Assistant **2024.11.0** oder neuer, da sie die
moderne Options-Flow-API verwendet.
