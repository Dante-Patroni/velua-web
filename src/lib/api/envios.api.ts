import { apiFetch } from "@/lib/apiFetch";
import type { ProvinciaCorreo, SucursalCorreo } from "@/types";

/** Respuesta de GET /envios/sucursales. */
type ListaSucursales = { datos: SucursalCorreo[] };

/**
 * @description Lista las sucursales del Correo donde se puede retirar un envío,
 * de una provincia. La API guarda la lista 24 horas y comparte el límite de
 * pedidos con la cotización por Correo: se pide una vez por provincia.
 * @param provincia Letra de la provincia, tal como la usa el Correo.
 * @param signal Señal para cancelar la petición si la clienta cambia de provincia.
 * @returns Las sucursales activas de esa provincia.
 * @throws {ErrorApi} DATOS_INVALIDOS, LIMITE_SUPERADO o ENVIO_NO_DISPONIBLE (con `details.motivo`).
 */
export const listarSucursales = (provincia: ProvinciaCorreo, signal?: AbortSignal) =>
  apiFetch<ListaSucursales>(`/envios/sucursales?provincia=${encodeURIComponent(provincia)}`, { signal });
