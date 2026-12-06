import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina } from "@/components/ui/estados";
import { Table, Th } from "@/components/ui/table";
import { FilaCuenta } from "@/components/usuarios/fila-cuenta";
import { FormularioCuenta } from "@/components/usuarios/formulario-cuenta";
import { requireRol } from "@/services/auth";
import { listarCuentas } from "@/services/usuarios";

export const metadata: Metadata = { title: "Usuarios · ISO-Guía 29110" };

/** Administración de cuentas y roles (M7, RF-15). Solo administradores. */
export default async function PaginaUsuarios() {
  const usuario = await requireRol("administrador");
  const cuentas = await listarCuentas();

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Crea cuentas, asigna roles y activa o desactiva el acceso."
      />
      <Card titulo="Nueva cuenta">
        <FormularioCuenta />
      </Card>
      <Table titulo="Cuentas registradas">
        <thead>
          <tr>
            <Th>Nombre</Th>
            <Th>Correo</Th>
            <Th>Rol</Th>
            <Th>Estado</Th>
            <Th>Acceso</Th>
          </tr>
        </thead>
        <tbody>
          {cuentas.map((cuenta) => (
            <FilaCuenta key={cuenta.id} cuenta={cuenta} esPropia={cuenta.id === usuario.id} />
          ))}
        </tbody>
      </Table>
    </>
  );
}
