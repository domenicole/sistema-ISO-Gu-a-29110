-- Esquema inicial (DOM-02). Modelo de datos: docs/CONTEXTO.md, sección 6.

-- Contenido de las normas -----------------------------------------------------

create table public.familias (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  descripcion text not null default ''
);

create table public.normas (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references public.familias (id) on delete restrict,
  codigo text not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null,
  edicion text not null default '',
  tipo text not null,
  proposito text not null default '',
  introduccion text not null default '',
  audiencia text not null default '',
  perfiles text[] not null default '{}',
  contenido_principal text[] not null default '{}',
  normas_vinculadas text[] not null default '{}',
  fuentes jsonb not null default '[]' check (jsonb_typeof(fuentes) = 'array'),
  enlace_oficial text check (enlace_oficial ~* '^https?://'),
  tipo_acceso text check (tipo_acceso in ('gratuito', 'pago', 'institucional')),
  enlace_verificado_el date,
  orden integer not null default 0
);
create index normas_familia_idx on public.normas (familia_id);

create table public.apartados (
  id uuid primary key default gen_random_uuid(),
  norma_id uuid not null references public.normas (id) on delete cascade,
  codigo text not null,
  nombre text not null,
  proceso text not null default '',
  actividad text not null default '',
  orden integer not null default 0,
  unique (norma_id, codigo)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  apartado_id uuid not null references public.apartados (id) on delete cascade,
  codigo text not null,
  enunciado text not null,
  producto_esperado text not null default '',
  rol_responsable text not null default '',
  orden integer not null default 0,
  unique (apartado_id, codigo)
);

-- Usuarios: la contraseña cifrada vive en auth.users; esta tabla es el perfil.

create table public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  correo text not null,
  rol text not null default 'consultor'
    check (rol in ('administrador', 'evaluador', 'consultor')),
  activo boolean not null default true
);

-- Evaluaciones ----------------------------------------------------------------
-- Los "on delete restrict" impiden borrar normas o ítems que ya se evaluaron.

create table public.organizaciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  num_personas integer not null check (num_personas > 0),
  perfil_objetivo text not null default '',
  creado_por uuid default auth.uid() references public.usuarios (id),
  creado_en timestamptz not null default now()
);
create index organizaciones_creado_por_idx on public.organizaciones (creado_por);

create table public.evaluaciones (
  id uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null references public.organizaciones (id) on delete restrict,
  norma_id uuid not null references public.normas (id) on delete restrict,
  evaluador_id uuid default auth.uid() references public.usuarios (id),
  fecha date not null default current_date,
  porcentaje numeric(5, 2) not null default 0 check (porcentaje between 0 and 100),
  estado text not null default 'No iniciado'
    check (estado in ('No iniciado', 'En inicio', 'En progreso', 'Casi conforme', 'Conforme')),
  cerrada boolean not null default false,
  creado_en timestamptz not null default now()
);
create index evaluaciones_organizacion_idx on public.evaluaciones (organizacion_id);
create index evaluaciones_norma_idx on public.evaluaciones (norma_id);
create index evaluaciones_evaluador_idx on public.evaluaciones (evaluador_id);

-- Un ítem sin responder no tiene fila.
create table public.respuestas (
  id uuid primary key default gen_random_uuid(),
  evaluacion_id uuid not null references public.evaluaciones (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete restrict,
  valor text not null check (valor in ('C', 'P', 'NC', 'NA')),
  observacion text not null default '',
  responsable text not null default '',
  fecha date,
  accion_mejora text not null default '',
  unique (evaluacion_id, item_id)
);
create index respuestas_item_idx on public.respuestas (item_id);

create table public.evidencias (
  id uuid primary key default gen_random_uuid(),
  respuesta_id uuid not null references public.respuestas (id) on delete cascade,
  tipo text not null check (tipo in ('archivo', 'enlace')),
  ruta text not null,
  descripcion text not null default '',
  creado_en timestamptz not null default now(),
  -- Evita guardar enlaces del tipo "javascript:".
  check (tipo <> 'enlace' or ruta ~* '^https?://')
);
create index evidencias_respuesta_idx on public.evidencias (respuesta_id);

-- Perfil automático al crear una cuenta ---------------------------------------
-- Toda cuenta nace como consultor; el rol lo cambia un administrador.

create function public.crear_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.usuarios (id, nombre, correo)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

revoke all on function public.crear_perfil_usuario() from public, anon, authenticated;

create trigger al_crear_cuenta
  after insert on auth.users
  for each row execute function public.crear_perfil_usuario();

-- Acceso ----------------------------------------------------------------------
-- La exposición automática está desactivada: todo se concede de forma explícita.
-- Por ahora un usuario con sesión solo puede LEER. Las políticas de escritura
-- por rol llegan en DOM-04. "anon" no recibe nada.

do $$
declare
  tabla text;
begin
  foreach tabla in array array[
    'familias', 'normas', 'apartados', 'items', 'usuarios',
    'organizaciones', 'evaluaciones', 'respuestas', 'evidencias'
  ] loop
    execute format('alter table public.%I enable row level security', tabla);
    execute format('revoke all on public.%I from anon, authenticated', tabla);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', tabla);
    execute format('create policy lectura_autenticados on public.%I for select to authenticated using (true)', tabla);
  end loop;
end;
$$;
