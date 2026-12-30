# Konzept: Migration zu Firebase Firestore (Cloud-Datenbank)

In diesem Dokument wird der Plan beschrieben, die Wetter-App von einer lokalen CSV-Speicherung auf eine cloudbasierte Echtzeit-Datenbank (Firestore) umzustellen.

## 🏁 Ausgangslage (Derzeitiger Stand)
- **Speicherung**: Lokal in einer `weather_forecasts.csv`.
- **Backend**: Ein Python-Server (`server.py`) muss laufen, um Daten zu speichern.
- **Problem**: Daten sind an den jeweiligen PC gebunden. Die Firebase-Version im Internet kann keine Daten lokal auf deinem PC speichern.

## 🚀 Zielbild (Variante 3: Firestore)
WIr ersetzen die lokale Datei durch eine Google-Cloud-Datenbank.

### Vorteile:
1.  **Multi-Device Sync**: Du siehst auf PC 2 sofort die Daten, die du auf PC 1 gespeichert hast.
2.  **Echtes Cloud-Deployment**: Die Version unter `https://wetter-app-wemo-v1.web.app` wird voll funktionsfähig – sie kann selbst Daten speichern und historische Trends anzeigen.
3.  **Wartungsfrei**: Du musst kein Terminal mit `python server.py` mehr im Hintergrund laufen lassen. Die App funktioniert "einfach so" im Browser.

## 🛠️ Der Umsetzungsplan

### Schritt 1: Firebase Konfiguration (Konsole)
- Aktivierung von **Cloud Firestore** im Firebase-Projekt `wetter-app-wemo-v1`.
- Festlegen der Sicherheitsregeln (Lese-/Schreibzugriff erlauben).

### Schritt 2: Frontend-Integration (SDK)
- Einbinden der Firebase-Bibliotheken in der `index.html`.
- Initialisierung der Datenbank-Verbindung in der `script.js`.

### Schritt 3: Code-Anpassung (`script.js`)
- **`saveForecast()`**: Statt einen POST-Request an `localhost/api/save` zu schicken, schreiben wir die Daten direkt in eine Firestore-Collection namens `weather_data`.
- **`fetchHistoricalForecasts()`**: Die Daten werden direkt von Firestore abgefragt.

### Schritt 4: Konsolidierung
- Löschen der `server.py` und der `weather_forecasts.csv` (nicht mehr benötigt).
- Finales Deployment auf Firebase.

---
*Dieser Plan wurde am 08.02.2026 gemeinsam festgelegt.*
