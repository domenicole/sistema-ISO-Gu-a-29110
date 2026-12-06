// Almacén privado de evidencias (RF-08, RNF-03).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteAnonimo, clienteDe, clienteServicio, hayLocal } from "./apoyo";

type Cliente = ReturnType<typeof clienteAnonimo>;

const CARPETA = "pruebas-integracion";
const RUTA = `${CARPETA}/acta.pdf`;

const pdf = (bytes = 100) => new Blob([new Uint8Array(bytes)], { type: "application/pdf" });

describe.skipIf(!hayLocal)("bucket de evidencias (Supabase local)", () => {
  let servicio: Cliente;
  let evaluador: Cliente;
  let consultor: Cliente;

  const bucket = (cliente: Cliente) => cliente.storage.from("evidencias");

  async function limpiar() {
    const { data } = await bucket(servicio).list(CARPETA);
    if (data?.length) await bucket(servicio).remove(data.map((archivo) => `${CARPETA}/${archivo.name}`));
  }

  beforeAll(async () => {
    servicio = clienteServicio();
    await limpiar();
    [evaluador, consultor] = await Promise.all(
      ["evaluador@ejemplo.test", "consultor@ejemplo.test"].map(clienteDe),
    );
  });

  afterAll(limpiar);

  it("el evaluador sube un archivo y puede pedir una URL firmada de subida", async () => {
    expect((await bucket(evaluador).upload(RUTA, pdf())).error).toBeNull();
    expect((await bucket(evaluador).createSignedUploadUrl(`${CARPETA}/otra.pdf`)).error).toBeNull();
  });

  it("el consultor descarga con URL firmada, pero no sube ni borra", async () => {
    const firmada = await bucket(consultor).createSignedUrl(RUTA, 60);
    expect(firmada.error).toBeNull();
    expect((await fetch(firmada.data!.signedUrl)).status).toBe(200);

    expect((await bucket(consultor).upload(`${CARPETA}/no.pdf`, pdf())).error).not.toBeNull();
    expect((await bucket(consultor).createSignedUploadUrl(`${CARPETA}/no.pdf`)).error).not.toBeNull();
    expect((await bucket(consultor).remove([RUTA])).data).toEqual([]);
    expect((await bucket(servicio).download(RUTA)).error).toBeNull();
  });

  it("sin sesión no se accede, ni con la URL pública", async () => {
    const anonimo = clienteAnonimo();
    expect((await bucket(anonimo).download(RUTA)).error).not.toBeNull();
    expect((await bucket(anonimo).createSignedUrl(RUTA, 60)).error).not.toBeNull();
    const publica = bucket(anonimo).getPublicUrl(RUTA).data.publicUrl;
    expect((await fetch(publica)).ok).toBe(false);
  });

  it("rechaza tipos no permitidos y archivos de más de 5 MB", async () => {
    const html = new Blob(["<script></script>"], { type: "text/html" });
    expect((await bucket(evaluador).upload(`${CARPETA}/pagina.html`, html)).error?.message).toMatch(/mime type/i);
    const grande = pdf(5 * 1024 * 1024 + 1);
    expect((await bucket(evaluador).upload(`${CARPETA}/grande.pdf`, grande)).error?.message).toMatch(/maximum/i);
  });
});
