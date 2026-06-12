# Twister – Digitales Rad 🎯

Ein digitales Twister-Rad als **PWA** (Progressive Web App). Pro Runde wird
zufällig eine **Farbe** und ein **Körperteil** ermittelt, optisch über ein
drehendes Rad angezeigt und per **Sprachausgabe** (deutsch) angesagt – z. B.
„Linke Hand auf Rot". Die Ermittlung läuft zeitgesteuert; das Intervall ist
über einen Regler zwischen **10 Sekunden und 1 Minute** einstellbar.

Skandinavisches, helles Design · reines HTML/CSS/JavaScript · offline-fähig.

## Funktionen

- 🎡 **Drehrad** mit 4 Körperteilen (linke/rechte Hand, linker/rechter Fuß)
  und 4 Farben (grün, gelb, rot, blau)
- 🔊 **Sprachausgabe** über die Web Speech API des Browsers (keine Audio-Dateien,
  funktioniert offline). Stumm­schaltung möglich.
- ⏱️ **Timer** mit Countdown und Fortschrittsbalken, Intervall 10–60 s per Regler
- 👆 **Manuelles Drehen** durch Tippen auf die Rad-Mitte
- 📱 **PWA**: installierbar auf dem Homescreen, läuft offline (Service Worker)
- 💡 **Wake Lock**: Bildschirm bleibt während des Timers an (sofern unterstützt)

## Lokal ausprobieren

Wegen Service Worker / Manifest muss die Seite über HTTP ausgeliefert werden
(nicht per `file://`). Ein einfacher Server genügt:

```bash
# Python (vorinstalliert auf den meisten Systemen)
python3 -m http.server 8000
# danach im Browser öffnen: http://localhost:8000
```

## Auf GitHub Pages veröffentlichen

Die App ist statisch – kein Build nötig. Zwei Wege:

### A) GitHub Actions (empfohlen, bereits eingerichtet)

1. Repository auf GitHub anlegen und pushen (Branch `main`).
2. **Settings → Pages → Build and deployment → Source: _GitHub Actions_**.
3. Der Workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
   deployt automatisch bei jedem Push auf `main`.
4. URL: `https://<dein-name>.github.io/<repo-name>/`

### B) Direkt aus dem Branch

1. **Settings → Pages → Source: _Deploy from a branch_**.
2. Branch `main`, Ordner `/ (root)` wählen, speichern.

> Alle Pfade sind relativ, daher funktioniert die App auch im Unterpfad
> `…github.io/<repo-name>/`. Die Datei `.nojekyll` stellt sicher, dass alle
> Dateien unverändert ausgeliefert werden.

## Hinweise zur Sprachausgabe

Die Stimme wird vom Browser/Betriebssystem bereitgestellt (Web Speech API).
Die App bevorzugt eine deutsche Stimme (`de-DE`). Verfügbarkeit und Klang
hängen vom Gerät ab:

- **Android/Chrome, Windows, macOS/iOS**: in der Regel deutsche Stimme vorhanden.
- Ist keine deutsche Stimme installiert, wird die Standardstimme genutzt.
- **Safari/iOS** gibt Sprachausgabe nur frei, wenn sie aus einer direkten
  Tipp-Aktion startet. Die App sagt die Runde deshalb **sofort beim Drehstart**
  an (nicht erst beim Stoppen). **Einmal „Stimme testen" drücken** schaltet die
  Stimme für die Sitzung frei – danach funktionieren auch die Timer-Ansagen.
- **iPhone**: Der seitliche **Lautlos-Schalter** schaltet auch Safari stumm –
  bitte ausschalten und die Lautstärke aufdrehen.

## Projektstruktur

```
index.html              Aufbau der Oberfläche
styles.css              Skandinavisches, helles Design
app.js                  Rad, Zufall, Sprachausgabe, Timer
manifest.webmanifest    PWA-Manifest
sw.js                   Service Worker (Offline-Caching)
icons/                  PWA-Icons (PNG)
tools/make_icons.py     Erzeugt die Icons neu (reines Python, ohne Abhängigkeiten)
```

## Anpassen

- **Farben/Design**: CSS-Variablen oben in `styles.css`.
- **Körperteile/Farben**: Arrays `PARTS` und `COLORS` in `app.js`.
- **Ansagetext**: Funktion `revealAndSpeak` in `app.js`.
- **Icons neu erzeugen**: `python3 tools/make_icons.py`.
