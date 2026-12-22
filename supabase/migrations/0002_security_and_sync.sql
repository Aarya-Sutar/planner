-- 0002: who may touch a row, which edit wins, and one call that returns everything that changed.
do $$ declare t text; begin
  foreach t in array public.planner_tables() loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "read own" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "add own" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "change own" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "delete own" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- The latest edit wins. A device with a fast clock cannot win forever: an edit time in the future becomes now.
create function public.keep_latest() returns trigger language plpgsql set search_path = '' as $$
begin
  new.edited_at := least(coalesce(new.edited_at, now()), clock_timestamp());
  if tg_op = 'UPDATE' then
    if new.edited_at < old.edited_at then return null; end if;
    new.created_at := old.created_at;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;

-- The journal never loses words. If two devices changed the same entry, the newer stays and the other is kept beside it.
create function public.keep_both() returns trigger language plpgsql set search_path = '' as $$
declare lost public.journal_entries; stale boolean;
begin
  new.edited_at := least(coalesce(new.edited_at, now()), clock_timestamp());
  if tg_op = 'UPDATE' then
    if new.rev = old.rev then return null; end if;                       -- the same edit sent twice
    stale := new.edited_at < old.edited_at;
    if new.base_rev is distinct from old.rev and (new.body, new.good) is distinct from (old.body, old.good) then
      lost := case when stale then new else old end;
      insert into public.journal_entries (id, user_id, day, prompt_id, body, good, tags, rev, base_rev, conflict_of, edited_at, deleted_at)
        values (lost.rev, lost.user_id, lost.day, lost.prompt_id, lost.body, lost.good, lost.tags, lost.rev, lost.base_rev, old.id, lost.edited_at, null) on conflict do nothing;
    end if;
    if stale then return null; end if;
    new.created_at := old.created_at;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array public.planner_tables() loop
    execute format('create trigger stamp before insert or update on public.%I for each row execute function public.%I()', t, case when t = 'journal_entries' then 'keep_both' else 'keep_latest' end);
  end loop;
end $$;

-- Everything of mine that changed after a point, oldest first, in one request. Runs as the caller, so the rules above still apply.
create function public.pull_changes(since timestamptz, after_table text default '', after_id uuid default '00000000-0000-0000-0000-000000000000', page int default 500)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare q text; result jsonb;
begin
  select string_agg(format('(select %L::text as t, updated_at as u, id, to_jsonb(x) as r from public.%I x where user_id = (select auth.uid()) and updated_at >= $1 and (updated_at, %L::text, id) > ($1, $2, $3) order by updated_at, id limit $4)', n, n, n), ' union all ')
    into q from unnest(public.planner_tables()) n;
  execute 'select coalesce(jsonb_agg(jsonb_build_object(''t'', t, ''u'', u, ''id'', id, ''r'', r) order by u, t collate "C", id), ''[]'') from (select * from (' || q || ') a order by u, t collate "C", id limit $4) b'
    into result using since, after_table, after_id, least(greatest(page, 1), 1000);
  return result;
end $$;
revoke all on function public.pull_changes(timestamptz, text, uuid, int) from public, anon;
grant execute on function public.pull_changes(timestamptz, text, uuid, int) to authenticated;
