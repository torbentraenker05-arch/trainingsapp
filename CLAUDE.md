# Trainingsbuch – Kontext für Claude

Persönliche Trainings-App (PWA) eines einzelnen Nutzers: Kalender, Plan-Assistent mit Algorithmus,
Statistik, Garmin-Import. Läuft auf iPhone (Home-Bildschirm) und am PC im Browser, ohne App Store.
Gesprochen und geschrieben wird **Deutsch** – Oberfläche, Commit-Nachrichten, Code-Kommentare.

## Wo was liegt

| Teil | Ort |
|---|---|
| App (statisch, Vanilla JS, ES-Module, kein Build) | `index.html`, `css/app.css`, `js/*.js`, `sw.js`, `manifest.webmanifest` |
| Hosting | GitHub Pages aus `main`: https://torbentraenker05-arch.github.io/trainingsapp/ |
| Backend | Supabase-Projekt `todpltoqjiozzdelower` (Region eu-central-1, Free-Tarif) |
| Schema | `supabase/migrations/*.sql` (nur Doku – angewendet wird per Supabase-MCP `apply_migration`) |
| Edge Function | `supabase/functions/garmin/index.ts` + `_shared/{common.ts,garmin.ts,fit.js}` |
| Tests | `tests/` (siehe unten) |

### JS-Module
- `app.js` – Start, Login, Navigation, Kalender, Eintrags-Formular, manuelles Zuordnen von Garmin-Einheiten
- `store.js` – lokaler Cache (localStorage) + Outbox, Sync mit Supabase (`push` dann `pull`), `callGarmin`, `autoGarmin`
- `planner.js` – Plan-Algorithmus (Phasen, Umfang, Intervall-Typen mit Steigerung, Bausteine, Verteilung auf Tage)
- `plan-ui.js` – Plan-Tab: Übersicht, Assistent (Ziel → Termine → Bausteine → Zonen → Vorschau), Regeln, Claude-Brücke
- `proposals.js` – Vorschläge im Kalender (Garmin-Einheit zuordnen, verpasste Einheiten, Wochenanpassung, Pace-Zonen, Maximalpuls);
  Plan-Einheiten, die länger als 14 Tage offen sind, setzt `store.expireOld()` automatisch auf „verfallen“
- `stats.js`, `profile.js`, `sports.js` (Sportarten, Zonen, TRIMP), `util.js`, `config.js` (URL + Publishable Key)

## Datenmodell (Supabase, alle Tabellen mit RLS „nur eigene Zeilen“)
- `workouts` – jede Einheit, geplant oder erledigt. Wichtige Felder: `status` (planned/done/missed), `sport`, `focus`
  (nur Kraft: push/pull/legs/full/cali), `note` (Beschreibung/Programm), `plan_id`, `source` (manual/plan/garmin/csv/claude),
  `locked` (von Hand geändert → Neuberechnen lässt es stehen), `garmin_id` (eindeutig je Nutzer), `indoor`,
  `recovery` (jsonb aus FIT: `values` Pausen-Erholung, `reps` Intervalle, `laps` alle Runden), `fit_checked`, `deleted` (Soft-Delete).
- `plans` – Plan-Konfiguration als jsonb `config` (goal, runsPerWeek, startKm, blocks, fixed, cross, notes, weeks).
- `settings` – jsonb `data`: zones (refDistanceKm, refTime, hrMax, hrRest, marathonPace optional), rules, sports, dismissed.
- `garmin_keys` – persönlicher Garmin-API-Schlüssel (nur Server liest ihn; App sieht last_sync/last_error/key_set_at).

## Garmin (Edge Function `garmin`, Aktionen save_key / sync / disconnect)
- Garmin Connect **Personal API** (`personal.connectapi.garmin.com`): Schlüssel → 24-h-Token, nur lesen.
- Import: neu → anlegen; schon importiert → nur Messwerte aktualisieren (Sportart/Fokus/Tag des Nutzers bleiben);
  CSV-Dublette (gleicher Tag/Sport, Dauer ±3 min) → verknüpfen; sonst passende geplante Einheit abhaken
  (gleicher Tag+Sport → gleicher Tag+Gruppe [Cross untereinander, Kraft jeder Fokus] → gestern → morgen).
- HIIT → Kraft · Ganzkörper mit Vermerk „HIIT-Workout“. Laufband/indoor → `indoor = true`.
- Danach: `rematch` (ungeplante Garmin-Einheiten der letzten 14 Tage zuordnen) und FIT-Auswertung (max. 8 Läufe/Abgleich).
- Die App gleicht beim Öffnen ab, höchstens alle 30 min. Der Sync-Knopf oben gleicht Garmin sofort ab.
- In der App gelöschte Garmin-Einheiten werden beim Abgleich übersprungen (nicht wiederhergestellt).

## Ausrollen
- **App:** committen, nach `main` pushen → GitHub Pages. Bei jeder Änderung an App-Dateien `VERSION` in `sw.js` erhöhen.
- **Edge Function:** per Supabase-MCP `deploy_edge_function`, Name `garmin`, `entrypoint_path: garmin/index.ts`,
  `verify_jwt: false` (Funktion prüft das Login selbst), Dateien `garmin/index.ts`, `_shared/common.ts`,
  `_shared/garmin.ts`, `_shared/fit.js` – immer **alle vier** mitschicken, Inhalt 1:1 aus dem Repo.
- **Schema:** per `apply_migration`, danach eine Datei in `supabase/migrations/` ablegen.
- Supabase-Free pausiert das Projekt nach ~7 Tagen ohne Zugriff → dann `restore_project`. Ein Keep-alive ist **nicht gewünscht**.

## Tests
- `node tests/planner.test.mjs` – Planer mit Beispiel-Konfiguration, prüft Kernregeln.
- `node tests/ui-smoke.cjs` – Browser-Rauchtest gegen einen Platzhalter-Supabase (`tests/fake-sb.js`);
  vorher `python3 -m http.server 8765` im Repo-Ordner starten. Playwright/Chromium sind in Cloud-Sitzungen vorinstalliert.
- Aus der Cloud-Sitzung sind Supabase und Garmin per HTTP nicht erreichbar – echte Daten nur über das Supabase-MCP.

## Fachliche Entscheidungen (bitte beibehalten)
- **Titel = Sportart** („Laufen“, „Stepper“, „Kraft · Push“), Intensität/Inhalt steht in der Beschreibung
  („Zone 2 · 30 min (Puls …)“, „Intervalle · 6×800 m @ 3:58/km …“). Erledigte Plan-Einheiten zeigen Garmin-Werte + „Geplant: …“.
- Plan ohne Zeitfenster; max. 4 Einheiten/Tag (3 mit Schwimmen), Dehnen zählt nicht; nie dieselbe Einheit zweimal am Tag.
- Harte Tage hart: Beine/Plyo auf die Intervall-/Schwellentage, Lauf vor Kraft. Tag vor Spiel/Wettkampf: keine Beine/Plyo/harten Läufe;
  Tag nach Spiel: kein Laufen, keine Beine.
- Bausteine: Sportart/Art, Menge (km/min), Steigerung %/Woche, feste Tage oder frei; Entlastung jede 4. Woche (70 %).
  Intervall-Bausteine mit ankreuzbaren Typen; jeder Typ steigert sich bei Wiederholung. Lange Läufe wechseln
  Zone 2 / progressiv (Marathontempo) / Endbeschleunigung (Schwelle).
- Gelernte Intervallpause = Mittel der letzten 3 Läufe „Zeit bis Puls < 130“ (auf 15 s, 45 s–3 min); bewusst **ohne** Korrektur für
  Pausen, in denen der Puls oben blieb.
- Pace-Zonen-Vorschlag aus echten Intervall-Paces (FIT), Laufband-Läufe zählen dafür nicht. Marathontempo abhängig vom Wochenumfang
  oder manuell.
- **Keine** kostenpflichtige KI in der App; Claude nur per Copy & Paste („An Claude übergeben“).
- **Nicht gewünscht:** Strava (entfernt), Widgets/Kalender-Abo, große Auswertungstabellen/Diagramme zu Intervallen, Keep-alive-Job.
- Änderungen an Nutzerdaten in der Datenbank nur auf ausdrücklichen Wunsch; vorher ansehen, Soft-Delete statt Löschen.

## Persönliche Trainingsdaten
Nicht in dieses (öffentliche) Repo schreiben. Ziele, Zonen, Plan und Historie stehen in Supabase
(`settings`, `plans`, `workouts`) und lassen sich bei Bedarf per SQL über das Supabase-MCP lesen.
