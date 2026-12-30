# Wissenstransfer: Wie Firebase & Firestore funktionieren

Dieses Dokument erklärt die Architektur deiner neuen cloud-nativen Wetter-App und wie die Daten zwischen deinen Geräten fließen.

## 🏗️ 1. Die Architektur: Vorher vs. Nachher

### Vorher: Client-Server-Modell
- **Dein Browser** (Client) schickt Daten an `server.py`.
- **`server.py`** (Server) schreibt die Daten in die lokale `weather_forecasts.csv`.
- **Problem**: Der Server läuft nur auf *einem* PC. Andere PCs "sehen" diesen Server nicht.

### Nachher: Serverless-Modell (Cloud-Native)
- **Dein Browser** (Client) nutzt das Firebase SDK, um direkt mit der **Google Cloud** zu sprechen.
- Es gibt keinen eigenen Zwischen-Server (`server.py`) mehr.
- **Vorteil**: Die Cloud ist von überall auf der Welt erreichbar – egal ob PC 1, PC 2 oder dein Smartphone.

---

## ☁️ 2. Was genau ist Firebase?

Firebase ist eine Plattform von Google, die verschiedene Dienste für Web-Apps bündelt. Wir nutzen zwei davon:

1.  **Firebase Hosting**: Hier liegen deine Dateien (`index.html`, `style.js`, `style.css`). Es ist wie ein digitaler USB-Stick im Internet, der deine Website unter `https://wetter-app-wemo-v1.web.app` ausliefert.
2.  **Cloud Firestore**: Das ist die **Datenbank**. Sie speichert Informationen nicht in Tabellenspalten (wie Excel oder CSV), sondern in sogenannten **Dokumenten** (ähnlich wie kleine Zettel oder JSON-Objekte).

---

## 🗄️ 3. Blick in die Datenbank (Firestore)

In der Firebase Konsole unter "Firestore Database" siehst du nun:

-   **Collection (`weather_data`)**: Das ist wie ein digitaler Ordner, in dem alle Wetter-Zettel liegen.
-   **Dokumente**: Jede Messung oder Vorhersage ist ein eigener Zettel.
    -   **Actuals (Wahrheit)**: Haben eine eindeutige ID (z.B. `Luzern_2026-02-08_actual`), damit sie niemals doppelt gespeichert werden.
    -   **Forecasts (Trends)**: Werden regelmäßig gespeichert, um die "Ungenauigkeits-Wolke" (Spread) zu bilden.

---

## 🔄 4. Warum funktioniert der Sync jetzt überall?

Wenn du auf **PC 1** eine Suche startest:
1.  `script.js` berechnet die Daten und schickt sie an Firestore.
2.  Google speichert diese in der Collection `weather_data`.

Wenn du danach auf **PC 2** die App öffnest:
1.  `script.js` fragt Firestore: *"Gib mir alle Daten für Koordinaten X, Y"*.
2.  Firestore schickt alle "Zettel" zurück, die PC 1 (oder andere Geräte) dort abgelegt haben.
3.  Die Diagramme berechnen daraus sofort die Historie und den Trend-Spread.

---

## 🔒 5. Sicherheit: "Testmodus"
Wir haben die Datenbank im **Testmodus** gestartet. Das bedeutet, dass jeder, der deine App-ID kennt, theoretisch Daten lesen/schreiben könnte. Das ist für die Entwicklung super einfach. Für ein späteres, öffentliches Projekt würde man "Sicherheitsregeln" definieren, die z.B. nur angemeldeten Nutzern Zugriff geben.

---

## 🔍 6. Die Datenbank live erleben (Firestore Browser)

Du kannst deiner App beim "Denken" zusehen. So greifst du auf die Live-Daten zu:

1.  Öffne die **[Firebase Console](https://console.firebase.google.com/)**.
2.  Wähle dein Projekt **`wetter-app-wemo-v1`**.
3.  Klicke im linken Menü unter "Build" auf **Firestore Database**.

### Was du dort siehst:
-   **Daten-Explorer**: Hier kannst du durch die Collections (`weather_data`) und Dokumente navigieren.
-   **Echtzeit-Updates**: Wenn du die App in einem anderen Fenster bedienst, siehst du hier Einträge **gelb aufblinken**, sobald sie gespeichert oder aktualisiert werden.
-   **Manuelles Eingreifen**: Du kannst hier Testdaten löschen oder Felder bearbeiten, um zu sehen, wie die App im Browser darauf reagiert.

---
*Dokumentiert am 08.02.2026 zur Vertiefung des Cloud-Verständnisses.*
