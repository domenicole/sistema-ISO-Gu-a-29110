// Navegación principal: todas las rutas de CONTEXTO, sección 8.
// Las rutas dinámicas (/normas/[slug], /evaluaciones/[id], /reportes/…) no tienen
// entrada propia: marcan como activa la sección desde la que se llega a ellas.
import type { Rol } from "@/services/auth";
import type { NombreIcono } from "@/components/ui/icono";

export interface EnlaceNav {
  href: string;
  etiqueta: string;
  icono: NombreIcono;
  /** Resumen para los accesos rápidos de la página de inicio. */
  descripcion: string;
  /** Otras rutas que pertenecen a esta sección. */
  tambien?: string[];
}

export interface GrupoNav {
  titulo: string;
  enlaces: EnlaceNav[];
  /** Si se indica, solo estos roles ven el grupo. El servidor valida igual con requireRol. */
  roles?: Rol[];
}

export const GRUPOS_NAV: GrupoNav[] = [
  {
    titulo: "General",
    enlaces: [
      { href: "/", etiqueta: "Inicio", icono: "house", descripcion: "Resumen y accesos rápidos" },
      {
        href: "/biblioteca",
        etiqueta: "Biblioteca",
        icono: "book-open",
        descripcion: "Índice, buscador y fichas de cada norma",
        tambien: ["/normas"],
      },
      {
        href: "/biblioteca/mapa",
        etiqueta: "Mapa de la familia",
        icono: "network",
        descripcion: "Partes de la familia y sus relaciones",
      },
    ],
  },
  {
    titulo: "Evaluación",
    enlaces: [
      {
        href: "/organizaciones",
        etiqueta: "Organizaciones",
        icono: "building-2",
        descripcion: "Registro de organizaciones y sus evaluaciones",
        tambien: ["/evaluaciones"],
      },
      {
        href: "/tablero",
        etiqueta: "Tablero de estado",
        icono: "chart-column",
        descripcion: "Cumplimiento, brechas, historial y reportes",
        tambien: ["/reportes"],
      },
    ],
  },
  {
    titulo: "Administración",
    roles: ["administrador"],
    enlaces: [
      {
        href: "/admin/contenido",
        etiqueta: "Contenido",
        icono: "library",
        descripcion: "Familias, normas, apartados e ítems",
      },
      { href: "/admin/usuarios", etiqueta: "Usuarios", icono: "users", descripcion: "Cuentas y roles" },
    ],
  },
];

/** Grupos que ve un rol. */
export function gruposPara(rol: Rol, grupos: GrupoNav[] = GRUPOS_NAV): GrupoNav[] {
  return grupos.filter((grupo) => !grupo.roles || grupo.roles.includes(rol));
}

const contiene = (ruta: string, base: string) =>
  base === "/" ? ruta === "/" : ruta === base || ruta.startsWith(`${base}/`);

/**
 * href del enlace activo para la ruta actual: gana la coincidencia más larga,
 * así /biblioteca/mapa activa «Mapa» y no «Biblioteca». null si ninguno aplica.
 */
export function enlaceActivo(ruta: string, grupos: GrupoNav[] = GRUPOS_NAV): string | null {
  let activo: string | null = null;
  let largo = -1;
  for (const { enlaces } of grupos) {
    for (const enlace of enlaces) {
      for (const base of [enlace.href, ...(enlace.tambien ?? [])]) {
        if (contiene(ruta, base) && base.length > largo) {
          activo = enlace.href;
          largo = base.length;
        }
      }
    }
  }
  return activo;
}
