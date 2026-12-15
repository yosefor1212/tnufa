-- 12ב: a checklist (subtasks) inside a task, with a "2/5" counter.
-- Stored on the task itself, so the task's RLS (owner/editor may update) covers it, and
-- edits go through one function that changes the list atomically (two people ticking at once).
-- Re-runnable; no drop, no data removed.

alter table public.tasks add column if not exists checklist jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_checklist_valid') then
    alter table public.tasks add constraint tasks_checklist_valid check (
      jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 50
    );
  end if;
end $$;

-- p_op: add (p_title), toggle (p_id, p_done), rename (p_id, p_title), remove (p_id).
-- Security invoker: the update runs under the caller's RLS, so a viewer changes nothing (returns null).
create or replace function public.edit_task_checklist(
  p_task uuid,
  p_op text,
  p_id text default null,
  p_title text default null,
  p_done boolean default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_title text := nullif(btrim(coalesce(p_title, '')), '');
  v_list jsonb;
begin
  if p_op not in ('add', 'toggle', 'rename', 'remove') then
    raise exception 'unknown checklist op' using errcode = '22023';
  end if;
  if p_op in ('add', 'rename') and (v_title is null or char_length(v_title) > 200) then
    raise exception 'checklist title' using errcode = '22023';
  end if;

  update public.tasks t
     set checklist = case p_op
       when 'add' then t.checklist || jsonb_build_array(jsonb_build_object(
         'id', substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
         'title', v_title,
         'done', false))
       else coalesce((
         select jsonb_agg(
                  case
                    when e->>'id' <> p_id then e
                    when p_op = 'toggle' then jsonb_set(e, '{done}', to_jsonb(coalesce(p_done, false)))
                    when p_op = 'rename' then jsonb_set(e, '{title}', to_jsonb(v_title))
                  end
                  order by ord)
           from jsonb_array_elements(t.checklist) with ordinality as x(e, ord)
          where not (p_op = 'remove' and e->>'id' = p_id)
       ), '[]'::jsonb)
     end
   where t.id = p_task
  returning t.checklist into v_list;
  return v_list;
end;
$$;

revoke all on function public.edit_task_checklist(uuid, text, text, text, boolean) from public;
grant execute on function public.edit_task_checklist(uuid, text, text, text, boolean) to authenticated;
