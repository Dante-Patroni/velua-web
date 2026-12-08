import type { ActionFunctionArgs } from "react-router-dom";

import { solicitarArrepentimiento } from "@/lib/api/arrepentimientos.api";
import { ErrorApi } from "@/lib/apiFetch";

/** Resultado de enviar el formulario de arrepentimiento. */
export type ResultadoArrepentimiento =
  | { ok: true; codigo: string }
  | { ok: false; codigo: string; details?: Record<string, string> };

const texto = (datos: FormData, campo: string): string => {
  const valor = datos.get(campo);

  return typeof valor === "string" ? valor.trim() : "";
};

/**
 * @description Action de `/arrepentimiento`. Manda la solicitud sin los campos
 * opcionales vacíos. La validación la hace la API, que responde por campo.
 * @param args Argumentos del action de react-router.
 * @returns El código de trámite, o el código de error.
 */
export async function enviarArrepentimiento({ request }: ActionFunctionArgs): Promise<ResultadoArrepentimiento> {
  const datos = await request.formData();

  try {
    const { codigo } = await solicitarArrepentimiento({
      nombre: texto(datos, "nombre"),
      email: texto(datos, "email"),
      pedidoNumero: texto(datos, "pedidoNumero") || undefined,
      telefono: texto(datos, "telefono") || undefined,
      motivo: texto(datos, "motivo") || undefined,
    });

    return { ok: true, codigo };
  } catch (error) {
    if (error instanceof ErrorApi) return { ok: false, codigo: error.codigo, details: error.details };

    return { ok: false, codigo: "ERROR_DESCONOCIDO" };
  }
}
