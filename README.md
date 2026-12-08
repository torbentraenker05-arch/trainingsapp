# Trainingsbuch

Persönliche Trainings-App als PWA für iPhone und PC, ohne App Store:
https://torbentraenker05-arch.github.io/trainingsapp/

- **Kalender**: Einheiten eintragen, abhaken, Serien; Garmin-Einheiten von Hand geplanten zuordnen
- **Plan**: Assistent (Ziel, Zeitraum, feste Termine, Bausteine mit Tagen und Steigerung, Zonen) und Algorithmus mit
  Periodisierung, Entlastungswochen, Intervall-Abwechslung und Reihenfolge-Regeln; optionale Übergabe an Claude per Copy & Paste
- **Statistik**: Kilometer, Belastung (TRIMP, 7 vs. 28 Tage), Plan-Erfüllung, Bestwerte
- **Profil**: Garmin Connect (Personal API), Zonen, eigene Sportarten, CSV-Import, Backup

## Aufbau

| Teil | Wo |
|---|---|
| Frontend (statisch, Vanilla JS) | `index.html`, `css/`, `js/` – GitHub Pages |
| Datenbank, Login | Supabase (Projekt `todpltoqjiozzdelower`), Schema in `supabase/migrations/` |
| Garmin-Anbindung | Edge Function `garmin` in `supabase/functions/` |
| Plan-Algorithmus | `js/planner.js` |
| Tests | `tests/` |

Details für die Weiterentwicklung (Architektur, Ausrollen, Entscheidungen): siehe [`CLAUDE.md`](CLAUDE.md).
