-- tres – Epic 3b: Accounts & Statistik
-- Einmal im Supabase SQL-Editor ausführen (siehe supabase/README.md).
-- Lesen: nur eigene Zeilen per RLS. Schreiben: nur über die Funktionen unten (ADR 0003).

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (display_name ~ '^[A-Za-z0-9_]{3,20}$'),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= current_streak),
  created_at timestamptz not null default now()
);

-- Anzeigenamen sind ohne Rücksicht auf Groß-/Kleinschreibung eindeutig.
create unique index profiles_display_name_unique on public.profiles (lower(display_name));

create table public.player_stats (
  user_id uuid not null references public.profiles (id) on delete cascade,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  played integer not null default 0 check (played >= 0),
  won integer not null default 0 check (won >= 0 and won <= played),
  primary key (user_id, difficulty)
);

-- ---------------------------------------------------------------------------
-- Row Level Security: nur die eigenen Zeilen lesen, nichts direkt schreiben
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.player_stats enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "Read own stats" on public.player_stats
  for select to authenticated using ((select auth.uid()) = user_id);

-- Zusätzliche Absicherung: alle Tabellenrechte entziehen (auch TRUNCATE etc.),
-- danach nur das Lesen für angemeldete Nutzer erlauben (RLS filtert auf die eigenen Zeilen).
revoke all on public.profiles, public.player_stats from anon, authenticated;
grant select on public.profiles, public.player_stats to authenticated;

-- ---------------------------------------------------------------------------
-- Profil beim Registrieren anlegen (Anzeigename aus den Registrierungsdaten)
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Funktionen für den Browser
-- ---------------------------------------------------------------------------

-- Prüft vor der Registrierung, ob ein Anzeigename noch frei ist.
create function public.is_display_name_available(p_display_name text)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where lower(display_name) = lower(p_display_name)
  );
$$;

revoke execute on function public.is_display_name_available(text) from public;
grant execute on function public.is_display_name_available(text) to anon, authenticated;

-- Meldet das Ergebnis einer Runde und aktualisiert Zähler und Siegesserie atomar.
create function public.record_game_result(p_difficulty text, p_won boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_difficulty not in ('easy', 'medium', 'hard') or p_won is null then
    raise exception 'invalid game result' using errcode = '22023';
  end if;

  insert into public.player_stats (user_id, difficulty, played, won)
  values (v_user_id, p_difficulty, 1, case when p_won then 1 else 0 end)
  on conflict (user_id, difficulty) do update
    set played = public.player_stats.played + 1,
        won = public.player_stats.won + excluded.won;

  update public.profiles
    set current_streak = case when p_won then current_streak + 1 else 0 end,
        best_streak = greatest(best_streak, case when p_won then current_streak + 1 else 0 end)
    where id = v_user_id;
end;
$$;

revoke execute on function public.record_game_result(text, boolean) from public, anon;
grant execute on function public.record_game_result(text, boolean) to authenticated;

-- Löscht das eigene Konto; Profil und Statistik verschwinden per "on delete cascade".
create function public.delete_my_account()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = v_user_id;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
