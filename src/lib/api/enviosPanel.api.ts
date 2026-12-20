import { apiFetch } from "@/lib/apiFetch";
import type { CotizacionEnvio, CotizacionEnvioEntrada } from "@/types";

/**
 * @description Cotiza un envío con el Correo para los productos de una venta. Solo
 * lectura: no crea ni guarda nada. La caja y el peso los calcula la API con el peso
 * cargado de cada producto; desde acá solo viajan los productos, el CP y si lleva un
 * set. Si no se puede cotizar, responde 200 con `disponible: false` y el motivo:
 * nunca un precio supuesto.
 * @param entrada Productos (`varianteId` y `cantidad`), CP y `cajaMinimaGrande`.
 * @param signal Señal para cancelar la petición.
 * @returns La cotización, o por qué no se pudo cotizar.
 * @throws {ErrorApi} DATOS_INVALIDOS; LIMITE_SUPERADO (30 cada 15 minutos); 401; 403.
 */
export const cotizarEnvioCorreo = (
  entrada: CotizacionEnvioEntrada,
  signal?: AbortSignal,
) =>
  apiFetch<CotizacionEnvio>("/admin/envios/cotizacion", {
    method: "POST",
    body: JSON.stringify(entrada),
    signal,
  });
