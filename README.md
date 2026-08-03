# KiloCalm Home Assistant Integration

> **Status:** ✅ Deployed (v0.0.1)
> **Typ:** HACS-Compatible Custom Component
> **Repo:** `Hardskiller/KiloCalm-HomeAssistant`
> **Mindest-HA-Version:** 2024.1.0

## Beschreibung

Offizielle Home Assistant Integration für KiloCalm. 
Diese Version (v0.0.1) nutzt die sichere API-Key Authentifizierung und integriert sich nahtlos in dein KiloCalm Dashboard.

## Features

- **Sensoren:** Gewicht, Kalorien, Protein, Fasten-Dauer, Fasten-Streak, Punkte, Level und Fasten-Status.
- **Dienste:** Mahlzeiten loggen, Gewicht loggen, Fasten starten und beenden.

## Installation via HACS

1. Öffne Home Assistant und navigiere zu **HACS** -> **Integrationen**.
2. Klicke oben rechts auf die drei Punkte und wähle **Benutzerdefinierte Repositories**.
3. Füge die URL `https://github.com/Hardskiller/KiloCalm-HomeAssistant` als **Integration** hinzu.
4. Klicke auf "Herunterladen" und starte Home Assistant neu.
5. Gehe zu **Einstellungen -> Geräte & Dienste** und füge "KiloCalm" hinzu. Du wirst nach deinem API-Key gefragt.

## Sicherheit

- **API-Keys:** Die Authentifizierung erfolgt über sichere API-Keys, die du im KiloCalm Profil generieren kannst.
- Keine Übertragung deines Haupt-Passworts an Home Assistant.
