import { ETIQUETAS_CAMPO_EVENTO, ETIQUETAS_ESTADO_PAGO, ETIQUETAS_ESTADO_PEDIDO } from "@/lib/mappings";
import { esEstadoPago, esEstadoPedido } from "@/lib/utils";
import type { EventoPedido } from "@/types";

/**
 * @description Etiqueta de un estado del historial. Los de pago y preparación
 * usan sus etiquetas; los avisos se muestran como vienen, siempre como texto.
 * @param campo Qué parte del pedido cambió.
 * @param estado Estado anterior o nuevo, o null si no había.
 * @returns La etiqueta para mostrar.
 */
export function etiquetaEstadoEvento(campo: EventoPedido["campo"], estado: string | null): string {
  if (estado === null) return "—";
  if (campo === "pago" && esEstadoPago(estado)) return ETIQUETAS_ESTADO_PAGO[estado];
  if (campo === "preparacion" && esEstadoPedido(estado)) return ETIQUETAS_ESTADO_PEDIDO[estado];
  return estado;
}
/**
 * @description Texto del cambio de un evento del historial: "Pago: Pendiente →
 * Pagado". Si el estado no cambió (un pedido que ya estaba pagado y se anota
 * que su transferencia es compartida), "Pagado → Pagado" no dice nada y confunde:
 * va solo el nombre del campo, y el detalle del evento cuenta qué pasó.
 * @param campo Qué parte del pedido cambió.
 * @param anterior Estado anterior, o null si no había.
 * @param nuevo Estado nuevo.
 * @returns El texto del cambio.
 */
export function textoCambioEvento(campo: EventoPedido["campo"], anterior: string | null, nuevo: string): string {
  const etiqueta = ETIQUETAS_CAMPO_EVENTO[campo];
  if (anterior === nuevo) return etiqueta;
  return `${etiqueta}: ${etiquetaEstadoEvento(campo, anterior)} → ${etiquetaEstadoEvento(campo, nuevo)}`;
}
