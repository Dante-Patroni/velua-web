import { apiFetch } from "@/lib/apiFetch";
import type { ArrepentimientoRegistrado, SolicitudArrepentimiento } from "@/types";

/**
 * @description Registra una solicitud de arrepentimiento de compra. No requiere
 * registrarse, y la API no confirma si el pedido existe. Los datos personales
 * viajan solo en esta petición.
 * @param solicitud Nombre y email; el resto es opcional.
 * @returns El código de trámite y la fecha de registro.
 * @throws {ErrorApi} DATOS_INVALIDOS (con el campo en details) o LIMITE_SUPERADO.
 */
export const solicitarArrepentimiento = (solicitud: SolicitudArrepentimiento) =>
  apiFetch<ArrepentimientoRegistrado>("/arrepentimientos", {
    method: "POST",
    body: JSON.stringify(solicitud),
  });
