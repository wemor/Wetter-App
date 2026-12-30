# Wetter Dashboard - Projektdokumentation

## Übersicht
Die Wetter-App ist ein modernes, interaktives Dashboard zur Visualisierung von aktuellen Wetterdaten, Vorhersagen und historischen Trends. Sie zeichnet sich durch ein elegantes Glassmorphism-Design mit dunklem Theme und flüssigen Animationen aus.

## Hauptfunktionen
- **Echtzeit-Standort**: Standardmäßig startet die App in **Luzern, Schweiz**. Über den "Locate Me"-Button kann der aktuelle Standort des Nutzers ermittelt werden.
- **Weltweite Suche**: Eine globale Suchfunktion mit Autovervollständigung ermöglicht das Abrufen von Wetterdaten für jeden beliebigen Ort.
- **Interaktive Grafiken (History & Trend)**:
    - Anzeige von Luftdruck und Temperatur über 4 Wochen (2 Wochen Rückblick + 2 Wochen Vorschau).
    - Klare Trennung: Historische Daten sind durchgezogen, Trends sind gestrichelt dargestellt.
    - Vertikale Gitterlinien markieren jeden Tageswechsel (Mitternacht).
- **Regen-Radar**: Eine integrierte Karte mit Echtzeit-Niederschlagsdaten der RainViewer API.
- **7-Tage-Vorhersage**: Kompakte Ansicht der kommenden Woche mit Wettersymbolen und Min/Max-Temperaturen.
- **Detail-Metriken**: Anzeige von Windgeschwindigkeit, Luftfeuchtigkeit, UV-Index und Sichtweite.

## Technische Details
- **APIs**: 
    - [Open-Meteo](https://open-meteo.com/) (Wetterdaten & Geocoding)
    - [RainViewer](https://www.rainviewer.com/api.html) (Radar-Daten)
- **Bibliotheken**:
    - [Leaflet.js](https://leafletjs.com/) (Karten-Navigation)
    - [Chart.js](https://www.chartjs.org/) (Daten-Visualisierung)
    - [Lucide Icons](https://lucide.dev/) (Vektor-Icons)
- **Technologien**: HTML5, CSS3 (Modernes Flexbox/Grid-Layout), Vanilla JavaScript (ES6+).

## Bedienungshinweise
1. **Starten**: Öffne die Datei `index.html` direkt im Browser oder über einen lokalen Server.
2. **Suche**: Gib einen Stadtnamen in das Suchfeld ein und wähle das passende Ergebnis aus dem Dropdown-Menü.
3. **Radar**: Die Karte aktualisiert sich automatisch bei Ortswechsel und zeigt die aktuellen Niederschlagsfelder.
4. **Trends**: Fahre mit der Maus über die Gitterlinien in den Diagrammen, um detaillierte Zeit- und Messwerte zu sehen.

---
*Erstellt am 01. Februar 2026*
