# quaelmich – Frontend

**quaelmich** ist eine Trainingsplan-App fürs Radfahren. Du sagst, worauf du hintrainierst und wann du Zeit hast. Daraus entsteht dein Trainingsplan, der sich an das anpasst, was du wirklich fährst.

- **App:** <https://quaelmich.com>
- **Backend-Repository:** [quaelmich-backend](https://github.com/JakobFa/quaelmich-backend)

Dieses Repository enthält die Weboberfläche mit Vue.

## So benutzt du die App

### 1. Konto erstellen

Öffne <https://quaelmich.com>, geh auf **Anmelden** und dann auf **Noch kein Konto? Registrieren**. quaelmich ist in der Beta und nur auf Einladung offen, du brauchst also einen Einladungscode. Die Workout-Bibliothek unter **Workouts** kannst du auch ohne Konto ansehen.

### 2. Plan erstellen

**Plan erstellen** führt dich durch drei Schritte:

1. **Profil:** Training nach Watt oder Puls, FTP bzw. Maximalpuls, Gewicht und Level. FTP ist die Leistung, die du etwa eine Stunde halten kannst.
2. **Ziel:** ein Event mit Datum, Distanz und Höhenmetern oder ein Ziel ohne Termin, z. B. „FTP steigern“.
3. **Verfügbarkeit:** wie viel Zeit du an welchem Wochentag hast.

### 3. Mit dem Plan trainieren

Unter **Plan** siehst du deine Woche, deinen Fortschritt und deine Form. Mit ‹ und › wechselst du die Woche. Tipp auf eine Einheit, um sie zu öffnen. Dort kannst du:

- sie mit **Jetzt in der App fahren** im Player starten, auf Wunsch mit einem Smarttrainer per Bluetooth (der Browser muss Web Bluetooth unterstützen, z. B. Chrome)
- sie mit **.fit herunterladen** auf deinen Radcomputer bringen
- sie unter **Heute lieber anders?** anpassen, tauschen oder dich überraschen lassen
- sie **als erledigt abhaken** und die Anstrengung von 1 bis 10 bewerten
- über **Nicht gemacht?** sagen, warum sie ausgefallen ist

### 4. Wenn etwas dazwischenkommt

Auf der Plan-Seite kannst du die Zeit für eine Woche ändern, den Plan pausieren oder dich krank melden.

### 5. Eigene Workouts bauen

Unter **Workouts** → **Eigenes Workout bauen** stellst du eine Einheit aus Abschnitten und Intervallblöcken zusammen. Du kannst sie im Player fahren, herunterladen oder in deinen Plan übernehmen.

### 6. Verbindungen und Konto

Unter **Einstellungen** findest du:

- **Strava** und **intervals.icu:** übernehmen deine Fahrten. intervals.icu schickt Workouts auch auf Wahoo oder Garmin.
- **Kalender:** dein Plan als Abo für Apple-, Google- oder Outlook-Kalender
- **Konto & Daten:** Daten herunterladen oder Konto löschen

FTP, Ziel und Verfügbarkeit änderst du unter **Profil**.

## Tech-Stack

- Vue 3 mit TypeScript, Vue Router und Vite
- Vitest und Vue Test Utils für Tests, ESLint und Oxlint für die Codeprüfung
- GitHub Actions für Build und Tests, Render für das Deployment

## Lokal starten

Voraussetzungen: Node.js 26 (wie in der CI) und das [Backend](https://github.com/JakobFa/quaelmich-backend#lokal-starten) auf `http://localhost:8080`.

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. Frontend starten:

   ```bash
   npm run dev
   ```

3. <http://localhost:5173> öffnen und registrieren. Mit `REGISTRATION_INVITE_ONLY=false` im Backend geht das ohne Einladungscode.

Die Adresse des Backends steht als `VITE_APP_BACKEND_BASE_URL` in [.env.development](.env.development) und [.env.production](.env.production).

## Tests und Prüfungen

| Befehl | Zweck |
|---|---|
| `npm run test:unit -- --run` | Alle Tests einmal ausführen |
| `npm run test:unit` | Tests bei jeder Änderung neu ausführen |
| `npm run lint` | Code prüfen und einfache Fehler beheben |
| `npm run build` | Typen prüfen und für die Veröffentlichung bauen |

Die Tests liegen in [src/\_\_tests\_\_](src/__tests__). Sie prüfen Komponenten mit nachgestellten Backend-Antworten und die Logik im Frontend. GitHub Actions führt Linter, Tests und Build bei jedem Pull Request und bei Pushes auf `main`, `release` und `develop` aus ([ci.yml](.github/workflows/ci.yml)).

## Aufbau

| Ordner in `src` | Inhalt |
|---|---|
| `views` | Seiten |
| `components` | Wiederverwendbare Bausteine |
| `router` | Adressen und Login-Schutz |
| `api.ts`, `auth.ts` | Kommunikation mit dem Backend und Anmeldung |
| `plan` | Logik für Plan, Zonen und Player |
| `trainer` | Smarttrainer per Bluetooth und Aufzeichnung |
| `types` | TypeScript-Typen |

Farben, Schriften, Formen und Bausteine beschreibt die [Design-Guideline](DESIGN.md).

## Freigabe

Render liefert `main` aus. Die „Nächtliche Freigabe“ übernimmt den Stand von `release` nach `main`, aber nur bei grünen Tests. Dringendes geht per Hand im Tab „Actions“. `develop` ist die Testumgebung und geht nie automatisch live.

## Projektinfo

- **Modul:** Web-Technologien, HTW Berlin
- **Team:** Jakob (Einzelarbeit)
