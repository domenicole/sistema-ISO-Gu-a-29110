-- Datos de DESARROLLO para la base local (`npm run db:reset`). `db push` no los sube.
-- La contraseña de estas cuentas es pública: nunca crearlas en la nube.
--   admin@ejemplo.test · evaluador@ejemplo.test · consultor@ejemplo.test
--   Contraseña: Local-29110
-- La norma DEMO-1 es ficticia: el contenido real se importa desde content/.

-- Cuentas (el trigger crea el perfil en public.usuarios) ----------------------

with cuentas (id, correo, nombre) as (
  values
    ('00000000-0000-4000-a000-000000000001'::uuid, 'admin@ejemplo.test', 'Administrador de prueba'),
    ('00000000-0000-4000-a000-000000000002'::uuid, 'evaluador@ejemplo.test', 'Evaluador de prueba'),
    ('00000000-0000-4000-a000-000000000003'::uuid, 'consultor@ejemplo.test', 'Consultor de prueba')
),
creadas as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', correo,
    extensions.crypt('Local-29110', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('nombre', nombre), now(), now(),
    '', '', '', ''
  from cuentas
  returning id, email
)
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select
  id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  'email', now(), now(), now()
from creadas;

update public.usuarios set rol = 'administrador' where id = '00000000-0000-4000-a000-000000000001';
update public.usuarios set rol = 'evaluador' where id = '00000000-0000-4000-a000-000000000002';

-- Una familia, una norma, 2 apartados y 6 ítems -------------------------------

insert into public.familias (id, codigo, nombre, descripcion) values
  ('10000000-0000-4000-a000-000000000001', 'DEMO', 'Familia de ejemplo', 'Datos de desarrollo; no es una norma real.');

insert into public.normas (id, familia_id, codigo, slug, titulo, edicion, tipo, introduccion, orden) values
  ('20000000-0000-4000-a000-000000000001', '10000000-0000-4000-a000-000000000001',
   'DEMO-1', 'demo-1', 'Norma de ejemplo', '2026', 'Guías', 'Texto de ejemplo para desarrollo.', 99);

insert into public.apartados (id, norma_id, codigo, nombre, proceso, actividad, orden) values
  ('30000000-0000-4000-a000-000000000001', '20000000-0000-4000-a000-000000000001', 'A.1', 'Planificación de ejemplo', 'Gestión de ejemplo', 'A.1', 1),
  ('30000000-0000-4000-a000-000000000002', '20000000-0000-4000-a000-000000000001', 'A.2', 'Construcción de ejemplo', 'Implementación de ejemplo', 'A.2', 2);

insert into public.items (id, apartado_id, codigo, enunciado, producto_esperado, rol_responsable, orden) values
  ('40000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000001', 'A.1.1', 'Ítem de ejemplo 1', 'Producto de ejemplo', 'GP', 1),
  ('40000000-0000-4000-a000-000000000002', '30000000-0000-4000-a000-000000000001', 'A.1.2', 'Ítem de ejemplo 2', 'Producto de ejemplo', 'GP', 2),
  ('40000000-0000-4000-a000-000000000003', '30000000-0000-4000-a000-000000000001', 'A.1.3', 'Ítem de ejemplo 3', 'Producto de ejemplo', 'LT', 3),
  ('40000000-0000-4000-a000-000000000004', '30000000-0000-4000-a000-000000000002', 'A.2.1', 'Ítem de ejemplo 4', 'Producto de ejemplo', 'PR', 1),
  ('40000000-0000-4000-a000-000000000005', '30000000-0000-4000-a000-000000000002', 'A.2.2', 'Ítem de ejemplo 5', 'Producto de ejemplo', 'PR', 2),
  ('40000000-0000-4000-a000-000000000006', '30000000-0000-4000-a000-000000000002', 'A.2.3', 'Ítem de ejemplo 6', 'Producto de ejemplo', 'AN', 3);

-- Una organización con una evaluación -----------------------------------------
-- C, C, P, NC, NA y un ítem sin responder: (2 + 0,5) / (6 - 1) = 50 %.

insert into public.organizaciones (id, nombre, num_personas, perfil_objetivo, creado_por) values
  ('50000000-0000-4000-a000-000000000001', 'Organización de ejemplo', 4, 'Básico', '00000000-0000-4000-a000-000000000002');

insert into public.evaluaciones (id, organizacion_id, norma_id, evaluador_id, porcentaje, estado) values
  ('60000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001',
   '20000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000002', 50.00, 'En progreso');

insert into public.respuestas (id, evaluacion_id, item_id, valor, responsable, fecha, accion_mejora) values
  ('70000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000001', 'C', 'Persona de ejemplo', current_date, ''),
  ('70000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000002', 'C', 'Persona de ejemplo', current_date, ''),
  ('70000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000003', 'P', 'Persona de ejemplo', current_date, 'Completar el producto'),
  ('70000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000004', 'NC', 'Persona de ejemplo', current_date, 'Definir y ejecutar la tarea'),
  ('70000000-0000-4000-a000-000000000005', '60000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000005', 'NA', 'Persona de ejemplo', current_date, '');

insert into public.evidencias (respuesta_id, tipo, ruta, descripcion) values
  ('70000000-0000-4000-a000-000000000001', 'enlace', 'https://example.com/evidencia', 'Evidencia de ejemplo');
