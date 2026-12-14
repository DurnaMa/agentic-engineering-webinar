-- tres – Epic 3c: Mehrspieler-Statistik
-- Nach 001_accounts_and_stats.sql einmal im Supabase SQL-Editor ausführen.
-- Mehrspieler-Ergebnisse schreibt ausschließlich der Spielserver mit dem geheimen Schlüssel
-- (Rolle service_role), nie der Browser (ADR 0007).

-- Neue Statistik-Kategorie "multiplayer" neben den Bot-Stufen.
alter table public.player_stats drop constraint player_stats_difficulty_check;
alter table public.player_stats
  add constraint player_stats_difficulty_check
  check (difficulty in ('easy', 'medium', 'hard', 'multiplayer'));

create function public.record_multiplayer_result(p_user_id uuid, p_won boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if p_user_id is null or p_won is null then
    raise exception 'invalid game result' using errcode = '22023';
  end if;
  -- Account inzwischen gelöscht: Ergebnis verwerfen statt Fehler.
  if not exists (select 1 from public.profiles where id = p_user_id) then
    return;
  end if;

  insert into public.player_stats (user_id, difficulty, played, won)
  values (p_user_id, 'multiplayer', 1, case when p_won then 1 else 0 end)
  on conflict (user_id, difficulty) do update
    set played = public.player_stats.played + 1,
        won = public.player_stats.won + excluded.won;

  update public.profiles
    set current_streak = case when p_won then current_streak + 1 else 0 end,
        best_streak = greatest(best_streak, case when p_won then current_streak + 1 else 0 end)
    where id = p_user_id;
end;
$$;

-- Nur der Server (service_role) darf das aufrufen – Browser (anon/authenticated) nicht.
revoke execute on function public.record_multiplayer_result(uuid, boolean) from public, anon, authenticated;
grant execute on function public.record_multiplayer_result(uuid, boolean) to service_role;
