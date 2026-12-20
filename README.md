# In this town… Video Studio

Erzeugt per Knopfdruck **3 fertige vertikale Story-Videos (9:16, 1080×1920, ca. 20–30 s)** im „In this town, you must…“-Trend-Look – **kostenlos, ohne Credits, direkt im Browser**. Dazu gibt es Titel, Beschreibung und englische Hashtags für TikTok, YouTube Shorts und Instagram.

## Ganz ehrlich

Es gibt kein kostenloses, unbegrenztes KI-Video-Modell (Veo, Sora, Kling kosten alle Geld oder Credits). Diese App baut die Videos deshalb selbst im Browser:

- **Story-Ideen**: eingebauter Generator mit 14 fertigen Geschichten (sofort, ohne Key) oder optional eine kostenlose KI per eigenem Key (OpenRouter oder Groq).
- **Bilder**: Block-Szenen werden direkt auf Canvas gezeichnet (Roblox-Look: Himmel, Häuser, Figuren, Schild). Optional KI-Bilder über Pollinations.ai (kostenlos, aber der Gratis-Zugang erlaubt aktuell nur 1 Bild pro 45 Sekunden).
- **Video**: Animation (Zoom, Schwenk, Intro, Outro), eingebrannte Untertitel, großer Titel und Regel-Kicker, im Browser aufgenommen mit `canvas.captureStream()` + `MediaRecorder` (MP4/H.264, Fallback WebM).
- **Ton**: ein per Web Audio erzeugter Beat (Trap / Pop / Lo-fi) wird mit aufgenommen. Eine Sprecherstimme nimmt der Browser nicht mit auf – die Untertitel sind eingebrannt, eine Stimme kann man in TikTok/Instagram drüber sprechen.

Kein Server, keine Anmeldung, keine Credits. Alles läuft im Browser.

## Benutzen

1. Seite öffnen (Link oder `index.html` im Ordner per Doppelklick; am besten Chrome oder Edge).
2. Auf **„3 Videos erzeugen“** tippen und ca. 1,5 Minuten warten (die Aufnahme läuft in Echtzeit, ca. 25 s pro Video – Tab offen lassen).
3. Jedes Video ansehen und **herunterladen**; Titel, Beschreibung und Hashtags per Knopf kopieren.

Handygröße ist optimiert (z. B. 390×844), es funktioniert genauso am Laptop.

## Einstellungen

### Gehirn für die Ideen

| Option | Was man braucht | Kosten |
|---|---|---|
| **Eingebaut** (Standard) | nichts – funktioniert sofort, auch offline | 0 |
| **OpenRouter · Gratismodelle** | Konto auf openrouter.ai (per E-Mail oder GitHub, keine Karte), Key `sk-or-v1-…` | Gratis: ca. 20 Anfragen/Minute, 50/Tag |
| **Groq · Gratis-Plan** | Konto auf console.groq.com (per E-Mail oder GitHub, keine Karte), Key `gsk_…` | Gratis-Plan, keine Karte |
| **Pollinations KI** | nichts, kein Key | Gratis, aber nur 1 Anfrage pro 45 s |

**Am einfachsten: OpenRouter.**
1. [openrouter.ai](https://openrouter.ai/) öffnen → **Sign in** (E-Mail oder GitHub, kein Google, keine Karte).
2. Profil → **Settings** → **Keys** (direkt: [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys)) → **Create Key**.
3. Namen eintippen → **Create** → Key (`sk-or-v1-…`) kopieren (wird nur einmal angezeigt).
4. In der App unter Einstellungen → Gehirn → **OpenRouter** einfügen → **Speichern** → **Key testen**.

In der App wird die Modellliste **live** von OpenRouter geladen; es werden nur freie Modelle (`:free`) angezeigt, Standard ist der Router `openrouter/free` (wählt automatisch ein aktuell freies Modell). Klappt ein Modell nicht, springt die App automatisch auf den Router zurück.

**Groq als zweiter Weg:**
1. [console.groq.com](https://console.groq.com/) öffnen → **Sign up** (E-Mail oder GitHub, keine Karte).
2. Links **API Keys** (oder [console.groq.com/keys](https://console.groq.com/keys)) → **Create API Key**.
3. Namen eintippen → Key (`gsk_…`) kopieren.
4. In der App einfügen → **Speichern** → **Key testen**.

Die Keys bleiben nur lokal in deinem Browser (`localStorage`) und werden nur an den jeweiligen Anbieter geschickt. „Key löschen“ entfernt sie wieder. Wenn die KI nicht antwortet (Limit, kein Internet, Key falsch), nutzt die App automatisch die eingebauten Ideen und zeigt einen Hinweis.

### Bilder

- **Blockige Szenen** (Standard): sofort, offline, ohne Limit.
- **KI-Bilder (Pollinations)**: kostenlos ohne Key, aber aktuell nur **1 Bild pro 45 s pro Internet-Anschluss** – ca. 5 Minuten pro Video. Schlägt ein Bild fehl, wird automatisch die Block-Szene genommen.
- **Eigenes Bild (optional)**: wird als Szene 1 des gewählten Videos eingesetzt.

### Ton & Länge

- Musik: Trap Beat, Pop Synth, Lo-fi Chill oder keine.
- Länge: ca. 20, 25 oder 30 Sekunden (7 Szenen).

## Selbst hosten (GitHub Pages, gratis)

1. Auf github.com ein neues öffentliches Repository anlegen (z. B. `in-this-town-studio`).
2. **Add file → Upload files**: alle Dateien aus diesem Ordner flach (ohne Unterordner) hochladen, Commit.
3. **Settings → Pages**: Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`, Save.
4. Nach ~1 Minute ist die Seite unter `https://<benutzername>.github.io/in-this-town-studio/` erreichbar.

Alternativ reicht auch ein anderer Static-Host (Netlify Drop usw.) oder lokal ein Doppelklick auf `index.html`.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Oberfläche (deutsch, mobil zuerst) |
| `style.css` | Design (dunkles Story-Design) |
| `stories.js` | 14 eingebaute „In this town“-Geschichten (Regel, 7 Szenen, Titel, Text, Hashtags) |
| `scenes.js` | zeichnet die blockigen Szenen auf Canvas (Häuser, Figuren, Schild, Tag/Nacht/Sonnenuntergang) |
| `audio.js` | erzeugt den Musik-Beat per Web Audio (OfflineAudioContext) |
| `brain.js` | Story-Gehirn: eingebaut, OpenRouter, Groq, Pollinations; Key-Tests, Modelllisten |
| `render.js` | 1080×1920-Animation, Untertitel, Aufnahme (MediaRecorder), Bildvorbereitung |
| `app.js` | Einstellungen, Fortschritt mit Restzeit, Ergebnisseite, Kopier-Knöpfe |
| `fix-webm-duration.js` | setzt die Dauer in WebM-Dateien (MIT, siehe `LICENSE-fix-webm-duration.txt`) |
| `Anton.ttf` | Schrift für Titel/Untertitel (SIL Open Font License, siehe `LICENSE-Anton.txt`) |

## Hinweise

- Empfohlen: Chrome/Edge (nimmt MP4 mit H.264 auf). Firefox nimmt WebM auf – auch das lässt sich hochladen.
- Die Aufnahme läuft in Echtzeit: ca. 25 s pro Video, 3 Videos also ca. 1,5 Minuten. Der Tab sollte offen und sichtbar bleiben.
- Kostenlose KI- und Bilddienste haben Rate-Limits; die App fängt Fehler ab und läuft mit den eingebauten Ideen bzw. Block-Szenen weiter.
