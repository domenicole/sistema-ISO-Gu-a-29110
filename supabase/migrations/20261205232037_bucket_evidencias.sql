-- Almacén privado de evidencias (DOM-04, RF-08).
-- Máximo 5 MB; sin HTML ni SVG, que podrían ejecutar código al abrirse.
-- Se sube y se descarga con URL firmada, que exige los permisos de abajo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidencias',
  'evidencias',
  false,
  5 * 1024 * 1024,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'text/plain',
    'text/csv',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
);

-- Los mismos permisos que la tabla evidencias.
create policy evidencias_lectura on storage.objects for select to authenticated
  using (bucket_id = 'evidencias' and (select privado.rol_activo()) is not null);

create policy evidencias_escritura on storage.objects for all to authenticated
  using (bucket_id = 'evidencias' and (select privado.puede_evaluar()))
  with check (bucket_id = 'evidencias' and (select privado.puede_evaluar()));
