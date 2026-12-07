-- Una evaluación cerrada es de solo lectura (SAR-05, RF-14): conserva sus respuestas,
-- evidencias, porcentaje y estado para compararla con las siguientes.
-- Son disparadores: valen también para la clave secreta, que se salta RLS.
-- Fallan con 55000 (object_not_in_prerequisite_state) para que la aplicación muestre
-- «la evaluación está cerrada» y no lo confunda con otro error.
-- Borrar una evaluación no se impide: la aplicación no lo ofrece y las pruebas lo usan
-- para limpiar (en el borrado en cascada sus respuestas ya no encuentran la evaluación).

-- Una vez cerrada, la evaluación no cambia ni se reabre.
create function privado.evaluacion_fija()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'La evaluación está cerrada: es de solo lectura.'
    using errcode = 'object_not_in_prerequisite_state';
end;
$$;

create trigger cerrada_fija
  before update on public.evaluaciones
  for each row when (old.cerrada)
  execute function privado.evaluacion_fija();

-- Respuestas: ni altas, ni cambios, ni bajas en una evaluación cerrada. Se miran la
-- evaluación de antes y la de después, por si la fila cambia de evaluación.
create function privado.respuesta_de_evaluacion_abierta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.evaluaciones
    where cerrada and id in (old.evaluacion_id, new.evaluacion_id)
  ) then
    raise exception 'La evaluación está cerrada: es de solo lectura.'
      using errcode = 'object_not_in_prerequisite_state';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger evaluacion_abierta
  before insert or update or delete on public.respuestas
  for each row execute function privado.respuesta_de_evaluacion_abierta();

-- Evidencias: lo mismo, a través de la respuesta a la que pertenecen.
create function privado.evidencia_de_evaluacion_abierta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.respuestas r
    join public.evaluaciones e on e.id = r.evaluacion_id
    where e.cerrada and r.id in (old.respuesta_id, new.respuesta_id)
  ) then
    raise exception 'La evaluación está cerrada: es de solo lectura.'
      using errcode = 'object_not_in_prerequisite_state';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger evaluacion_abierta
  before insert or update or delete on public.evidencias
  for each row execute function privado.evidencia_de_evaluacion_abierta();
