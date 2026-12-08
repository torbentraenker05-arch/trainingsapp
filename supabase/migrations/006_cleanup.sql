-- Strava entfernt (Tabellen und Spalte waren leer)
drop table if exists public.strava_tokens;
drop table if exists public.strava_apps;
drop table if exists public.strava_oauth_states;
drop index if exists public.workouts_strava_uidx;
alter table public.workouts drop column if exists strava_id;
