-- Siempre queda al menos un administrador activo (DOM-05, M7).
-- Es un disparador: vale para la aplicación, para la API y para la clave secreta.

create function privado.exigir_otro_administrador()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Un cambio de administradores a la vez: si dos se quitan el rol mutuamente,
  -- el segundo espera y ya ve el cambio del primero.
  perform pg_advisory_xact_lock(hashtext('public.usuarios:administradores'));
  if not exists (
    select 1 from public.usuarios
    where id <> old.id and rol = 'administrador' and activo
  ) then
    raise exception 'Debe quedar al menos un administrador activo.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger queda_un_administrador
  before update of rol, activo on public.usuarios
  for each row
  when (old.rol = 'administrador' and old.activo and (new.rol <> 'administrador' or not new.activo))
  execute function privado.exigir_otro_administrador();
