# Wetter-App: Live Radar & Forecast Comparison

Eine moderne Wetter-App mit Fokus auf Live-Radar-Animationen und präzisen Vergleichen zwischen Vorhersagen und tatsächlichen Messwerten.

## 🚀 Neue Kern-Features

### 1. Live Radar & Nowcast 🌀
- **Echtzeit-Animation**: Zeigt die Niederschlagsdaten der letzten 2 Stunden in einem flüssigen Loop.
- **Nowcast (Prognose)**: Erweitert die Animation um berechnete Trends für die nächsten 60-90 Minuten.
- **Manueller Schieberegler**: Ein kompakter Slider im Karten-Header ermöglicht das genaue "Scrubben" durch die Zeit.

### 2. Forecast Comparison & Uncertainty Area 📊
- **Gepflegte Historie**: Ein FastAPI-Backend sichert sowohl echte Messwerte als auch Trends in einer CSV-Datei.
- **Ungenauigkeits-Wolke**: Die Diagramme zeigen eine schattierte Zone (Uncertainty Area). Diese visualisiert die Streuung früherer Vorhersagen und zeigt, wie sie gegen die Realität konvergieren.
- **Standort-Treue**: Daten werden präzise nach Koordinaten getrennt und Dubletten vermieden.

### 3. Kompaktes Wide-Layout ✨
- **Horizontal Report Bar**: Alle wichtigen Werte (Temp, Wind, Feuchtigkeit) übersichtlich in einer Zeile.
- **Maximiertes Radar**: Das Radar nutzt die volle Bildschirmbreite mit einer Höhe von 600px für beste Sichtbarkeit.

## 🛠 Ausführung

1. **Backend starten**:
   ```powershell
   python server.py
   ```
2. **App öffnen**: Navigiere zu [http://localhost:8000](http://localhost:8000).
3. **Nutzung**: Die CSV (`weather_forecasts.csv`) wird automatisch erstellt und gepflegt.

## ✅ Deployment & Verifizierung

- **Live URL**: [https://wetter-app-wemo-v1.web.app](https://wetter-app-wemo-v1.web.app)
- **Radar**: Animation läuft, Slider steuert die Frames, Nowcast wird farblich markiert.
- **Daten**: Die App speichert Messwerte und Trends nun direkt in der **Firebase Firestore** Cloud-Datenbank.
- **Sync**: Alle Geräte (PC 1, PC 2, Mobile) teilen sich nun denselben Datenstand in Echtzeit.
- **Serverless**: Kein lokaler Python-Server (`server.py`) mehr nötig.
