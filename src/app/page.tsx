import { gruposPara } from "@/components/marco/navegacion";
import { CardEnlace } from "@/components/ui/card";
import { EncabezadoPagina } from "@/components/ui/estados";
import { requireRol } from "@/services/auth";

/** Inicio: saludo y accesos rápidos a los módulos que el rol puede abrir. */
export default async function Inicio() {
  const usuario = await requireRol();
  const grupos = gruposPara(usuario.rol);

  return (
    <>
      <EncabezadoPagina
        titulo={`Hola, ${usuario.nombre}`}
        descripcion="Consulta la familia de normas, evalúa organizaciones y sigue su estado de aplicación."
      />
      {grupos.map((grupo) => {
        const enlaces = grupo.enlaces.filter((enlace) => enlace.href !== "/");
        return (
          <section key={grupo.titulo} className="flex flex-col gap-3">
            <h2 className="font-headline text-title-lg text-on-surface">
              {grupo.titulo}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {enlaces.map((enlace) => (
                <CardEnlace
                  key={enlace.href}
                  href={enlace.href}
                  titulo={enlace.etiqueta}
                  descripcion={enlace.descripcion}
                  icono={enlace.icono}
                />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
