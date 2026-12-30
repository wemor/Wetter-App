# Firebase Deployment Guide (Wetter-App)

Dies ist eine Zusammenfassung aller Schritte, um die Wetter-App auf Firebase Hosting zu veröffentlichen oder zu aktualisieren.

## Vorraussetzungen (Einmalig)
Diese Schritte wurden bereits auf diesem Computer durchgeführt.

1.  **Node.js installieren**: https://nodejs.org/
    *   Wir haben es via `winget` installiert.
2.  **Firebase CLI installieren**:
    *   Befehl (Terminal): `npm install -g firebase-tools`

## 1. Anmeldung bei Firebase (Einmalig)
Falls du dich abgemeldet hast oder auf einem neuen Computer bist:

```powershell
firebase login
```
*Hinweis: Falls PowerShell Skripte blockiert, verwende diesen Befehl:*
```powershell
& "C:\Users\WernerMoretti\AppData\Roaming\npm\firebase.cmd" login
```

## 2. Projekt-Konfiguration (Bereits erledigt)
Diese Dateien steuern das Deployment und liegen bereits im Projektordner:

*   **`firebase.json`**: Definiert, welcher Ordner hochgeladen wird (hier: der aktuelle Ordner `.`).
*   **`.firebaserc`**: Verknüpft das lokale Projekt mit dem Firebase-Projekt `wetter-app-wemo-v1`.

## 3. Deployment (Aktualisierung der App)
Wenn du Änderungen am Code (HTML/CSS/JS) vorgenommen hast und diese online stellen möchtest, führe folgenden Befehl im Projektordner aus:

```powershell
firebase deploy
```

### Falls es Probleme mit Berechtigungen gibt:
Verwende den expliziten Pfad zur `.cmd`-Datei, um die PowerShell-Sicherheitsrichtlinie zu umgehen:

```powershell
# Temporär den Pfad setzen (falls nötig)
$env:Path = "C:\Program Files\nodejs;" + "C:\Users\WernerMoretti\AppData\Roaming\npm;" + $env:Path

# Deploy-Befehl ausführen
& "C:\Users\WernerMoretti\AppData\Roaming\npm\firebase.cmd" deploy
```

## Zusammenfassung der Projekt-URL
Deine App ist erreichbar unter: **https://wetter-app-wemo-v1.web.app**
