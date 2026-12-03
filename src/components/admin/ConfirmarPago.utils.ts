import { esEstadoPago, esEstadoPedido } from "@/pages/Admin/Pedidos.utils";
import type { ErrorOperacionYaUsada } from "@/types";

/** Un pedido que ya usa el número de operación, tal como lo informa el 409. */
export type PedidoDelGrupo = ErrorOperacionYaUsada["details"]["pedidos"][number];

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null;

const esPedidoDelGrupo = (valor: unknown): valor is PedidoDelGrupo =>
  esObjeto(valor) &&
  // Entero positivo: el id arma el enlace al detalle, y nada más del pedido entra en la URL.
  Number.isInteger(valor.id) &&
  (valor.id as number) > 0 &&
  typeof valor.numero === "string" &&
  typeof valor.total === "string" &&
  // Con las listas del contrato, no con "es un texto": estos estados se usan como clave
  // de un diccionario de etiquetas, y "__proto__" o "constructor" no son estados.
  typeof valor.estadoPago === "string" &&
  esEstadoPago(valor.estadoPago) &&
  typeof valor.estadoPedido === "string" &&
  esEstadoPedido(valor.estadoPedido);

/**
 * @description Dice si una respuesta de error es el 409 OPERACION_YA_USADA con
 * el detalle que la pantalla necesita. El contrato declara `Error.error` como
 * string libre, así que comparar el código no alcanza para que TypeScript
 * distinga las dos formas: esta función mira el código y también la forma de
 * `details`, porque la pantalla lo recorre y lo muestra.
 * @param cuerpo El cuerpo de error: `{ error, details }`.
 * @returns true si es OPERACION_YA_USADA con `pedidos` (arreglo bien formado) y
 *   `sumaConEste` (texto).
 */
export const esOperacionYaUsada = (cuerpo: unknown): cuerpo is ErrorOperacionYaUsada => {
  if (!esObjeto(cuerpo) || cuerpo.error !== "OPERACION_YA_USADA") return false;

  const { details } = cuerpo;

  return (
    esObjeto(details) &&
    typeof details.sumaConEste === "string" &&
    Array.isArray(details.pedidos) &&
    details.pedidos.every(esPedidoDelGrupo)
  );
};

/**
 * @description Dice si un pedido del grupo no entra en la suma: la plata volvió.
 * Es solo para rotularlo en pantalla ("devuelto: no suma"); la suma la calcula
 * la API y viene en `sumaConEste`.
 * @param pedido Un pedido del grupo.
 * @returns true si su pago está devuelto.
 */
export const pedidoNoSuma = (pedido: Pick<PedidoDelGrupo, "estadoPago">): boolean =>
  pedido.estadoPago === "devuelto";

/**
 * @description Qué error se muestra junto al botón de confirmar. El que trae la
 * lista de pedidos (OPERACION_YA_USADA) se muestra en el segundo paso, con su
 * lista; si la dueña toca "Corregir el número" esa lista desaparece y el aviso
 * que la nombra no puede quedar solo junto al botón.
 * @param error El último error de la action, o undefined.
 * @returns El error, o undefined si es el del segundo paso.
 */
export const errorJuntoAlBoton = <T extends { codigo: string; grupo?: unknown }>(error: T | undefined): T | undefined =>
  error?.grupo ? undefined : error;
