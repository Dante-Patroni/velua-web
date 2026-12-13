import { formatearPrecio } from "@/lib/formato";
import { obtenerMensajeError } from "@/lib/mappings";
import type { ErrorAccionPedido } from "@/pages/Admin/Pedido.action";

/**
 * @description Texto del error del cobro en efectivo. Si el total cambió, suma
 * el total nuevo que informó la API (`details.totalActual`), ya formateado; el
 * pedido se vuelve a pedir solo y la pantalla ya lo muestra.
 * @param error Error de la action del pedido.
 * @returns El mensaje para la dueña.
 */
export function textoErrorCobro(error: ErrorAccionPedido): string {
  const mensaje = obtenerMensajeError(error.codigo, "panel");
  const totalActual = error.codigo === "TOTAL_CAMBIO" ? error.details?.totalActual : undefined;

  return totalActual ? `${mensaje} Ahora es ${formatearPrecio(totalActual)}.` : mensaje;
}
