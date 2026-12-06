-- Permisos por rol (DOM-04, RNF-03). Matriz: docs/CONTEXTO.md, sección 7.
-- Sustituye la lectura abierta de DOM-02: ahora todo exige una cuenta ACTIVA.
-- "anon" sigue sin ningún permiso sobre las tablas.

-- Funciones internas: viven en un esquema que la API no expone.
create schema privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

-- Rol de quien hace la petición, o null si no tiene perfil o está desactivado.
-- "security definer" evita que la política de usuarios se consulte a sí misma.
create function privado.rol_activo()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.usuarios where id = (select auth.uid()) and activo
$$;
revoke all on function privado.rol_activo() from public;
grant execute on function privado.rol_activo() to authenticated;

-- Quién registra organizaciones y evalúa (tablas y archivos de evidencia).
create function privado.puede_evaluar()
returns boolean
language sql
stable
set search_path = ''
as $$
  select privado.rol_activo() in ('administrador', 'evaluador')
$$;
revoke all on function privado.puede_evaluar() from public;
grant execute on function privado.puede_evaluar() to authenticated;

-- Políticas -------------------------------------------------------------------
-- "(select privado.rol_activo())" se evalúa una vez por consulta, no por fila.

do $$
declare
  tabla text;
begin
  -- Lectura: cualquier rol con la cuenta activa.
  foreach tabla in array array[
    'familias', 'normas', 'apartados', 'items',
    'organizaciones', 'evaluaciones', 'respuestas', 'evidencias'
  ] loop
    execute format('drop policy lectura_autenticados on public.%I', tabla);
    execute format(
      $p$create policy lectura on public.%I for select to authenticated
         using ((select privado.rol_activo()) is not null)$p$,
      tabla);
  end loop;

  -- Contenido de las normas: solo el administrador escribe.
  foreach tabla in array array['familias', 'normas', 'apartados', 'items'] loop
    execute format(
      $p$create policy escritura on public.%I for all to authenticated
         using ((select privado.rol_activo()) = 'administrador')
         with check ((select privado.rol_activo()) = 'administrador')$p$,
      tabla);
  end loop;

  -- Organizaciones y evaluaciones: administrador y evaluador.
  foreach tabla in array array['organizaciones', 'evaluaciones', 'respuestas', 'evidencias'] loop
    execute format(
      $p$create policy escritura on public.%I for all to authenticated
         using ((select privado.puede_evaluar()))
         with check ((select privado.puede_evaluar()))$p$,
      tabla);
  end loop;
end;
$$;

-- Usuarios: cada quien ve su perfil (la aplicación necesita saber si está activo);
-- los demás perfiles solo con la cuenta activa. Solo el administrador modifica.
-- Las altas y bajas se hacen en Auth con la clave secreta (DOM-05).
drop policy lectura_autenticados on public.usuarios;
create policy lectura on public.usuarios for select to authenticated
  using (id = (select auth.uid()) or (select privado.rol_activo()) is not null);
create policy escritura on public.usuarios for update to authenticated
  using ((select privado.rol_activo()) = 'administrador')
  with check ((select privado.rol_activo()) = 'administrador');

-- El id y el correo vienen de Auth: desde la API no se cambian.
revoke insert, update, delete on public.usuarios from authenticated;
grant update (nombre, rol, activo) on public.usuarios to authenticated;

-- Una respuesta solo usa ítems de la norma de su evaluación ---------------------
-- Son disparadores: valen también para la clave secreta, que se salta RLS.

create function privado.comprobar_item_de_la_norma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.evaluaciones e
    join public.apartados a on a.norma_id = e.norma_id
    join public.items i on i.apartado_id = a.id
    where e.id = new.evaluacion_id and i.id = new.item_id
  ) then
    raise exception 'El ítem no pertenece a la norma de la evaluación.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger item_de_la_norma
  before insert or update of evaluacion_id, item_id on public.respuestas
  for each row execute function privado.comprobar_item_de_la_norma();

-- Y lo ya creado no se mueve: cambiar de norma una evaluación, un apartado o un ítem
-- dejaría respuestas apuntando a ítems ajenos.
create function privado.pertenencia_fija()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'No se puede mover a otra norma o apartado.' using errcode = 'check_violation';
end;
$$;

create trigger norma_fija
  before update of norma_id on public.evaluaciones
  for each row when (old.norma_id is distinct from new.norma_id)
  execute function privado.pertenencia_fija();

create trigger norma_fija
  before update of norma_id on public.apartados
  for each row when (old.norma_id is distinct from new.norma_id)
  execute function privado.pertenencia_fija();

create trigger apartado_fijo
  before update of apartado_id on public.items
  for each row when (old.apartado_id is distinct from new.apartado_id)
  execute function privado.pertenencia_fija();
