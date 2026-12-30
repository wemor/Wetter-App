# Wetterdaten & Radar: Status & Entscheidung

**Stand:** 10.02.2026

## 1. Wetterdaten (Basis)
Für die allgemeinen Wetterdaten (Temperatur, Wind, Luftdruck, Diagramme) nutzen wir **Open-Meteo**.

*   **Status:** Aktiv
*   **Vorteile:**
    *   Kostenlos & Open Source (kein API Key nötig).
    *   Nutzt hochwertige Modelle für die Schweiz: **DWD ICON-D2** (2km Auflösung) und **MeteoSwiss COSMO**.
    *   Sehr präzise für den Alpenraum.
*   **Entscheidung:** Wir bleiben bei Open-Meteo als primäre Datenquelle.

## 2. Wetter-Radar (Karte)
Die Darstellung eines echten Regenradars ist komplex, da viele Anbieter keine kostenlosen Vorhersagen (Zukunft) mehr anbieten.

### Genutzte Dienste (Hybrid-Lösung)
Wir setzen auf eine Kombination aus zwei Diensten:

1.  **RainViewer (Vergangenheit)**
    *   Zeigt die Radarbilder der letzten 2 Stunden.
    *   **Limitierung:** Die kostenlose API liefert seit 01.01.2026 keine "Nowcast" (Zukunft) Daten mehr.
2.  **OpenWeatherMap (Layer)**
    *   Dient als separate, statische Ebenen für Temperatur, Wind & Luftdruck.
    *   Nicht Teil der Radar-Animation (Vergangenheit).
    *   **Voraussetzung:** Erfordert einen kostenlosen API Key (vom Benutzer in den Einstellungen hinterlegt).

### Alternativen (Verworfen)
*   **MeteoSwiss (Open Data):** Bietet zwar offene Rohdaten an, aber aktuell keinen einfachen "Tile-Server" (Kacheldienst) für Webkarten. Eine Implementierung wäre sehr aufwändig (Backend nötig).
*   **DWD Geoportal:** Der WMS-Dienst deckt nur Deutschland ab, nicht die Schweiz (Luzern).

## Fazit
Die aktuelle Lösung ist der **optimale Kompromiss** für eine kostenlose Web-App:
*   Präzise Lokaldaten via Open-Meteo.
*   Funktionierendes Radar (Vergangenheit) durch RainViewer.
*   Zusatz-Layer (Temp/Wind) via OWM (falls Key vorhanden).
