-- Consulta mínima para la tarea programada que evita que Supabase pause el proyecto
-- (DOM-06, .github/workflows/keep-alive.yml). Es lo único que "anon" puede ejecutar:
-- no lee ninguna tabla.
create function public.latido()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true
$$;

revoke all on function public.latido() from public;
grant execute on function public.latido() to anon;
