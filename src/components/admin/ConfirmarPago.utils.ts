import { esEstadoPago, esEstadoPedido } from "@/lib/utils";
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
 * @description Dice si una respuesta de error es un 409 con el grupo de pedidos
 * que usa el número de operación: OPERACION_YA_USADA (primer intento) o
 * GRUPO_CAMBIO (el grupo ya no es el que vio la dueña). El contrato declara
 * `Error.error` como string libre, así que comparar el código no alcanza para
 * que TypeScript distinga las formas: esta función mira el código y también la
 * forma de `details`, porque la pantalla lo recorre y lo muestra.
 *
 * Un arreglo vacío es válido solo en GRUPO_CAMBIO: significa que el número
 * quedó libre. OPERACION_YA_USADA sin ningún pedido no tiene sentido (`every`
 * sobre `[]` da true, así que hay que pedirlo aparte).
 * @param cuerpo El cuerpo de error: `{ error, details }`.
 * @returns true si es uno de los dos códigos con `pedidos` (arreglo bien
 *   formado) y `sumaConEste` (texto).
 */
export const esOperacionYaUsada = (cuerpo: unknown): cuerpo is ErrorOperacionYaUsada => {
  if (!esObjeto(cuerpo)) return false;
  if (cuerpo.error !== "OPERACION_YA_USADA" && cuerpo.error !== "GRUPO_CAMBIO") return false;

  const { details } = cuerpo;

  return (
    esObjeto(details) &&
    typeof details.sumaConEste === "string" &&
    Array.isArray(details.pedidos) &&
    details.pedidos.every(esPedidoDelGrupo) &&
    (cuerpo.error === "GRUPO_CAMBIO" || details.pedidos.length > 0)
  );
};

/** Lo mínimo que se mira del error de la action para saber si trae un grupo. */
type ErrorConGrupo = { codigo: string; grupo?: { pedidos: readonly unknown[] } };

/**
 * @description Dice si el error trae otros pedidos que usan el número: es el
 * caso que se muestra en el segundo paso, con su lista.
 * @param error El último error de la action, o undefined.
 * @returns true si hay al menos un pedido en el grupo.
 */
export const tieneGrupo = (error: ErrorConGrupo | undefined): boolean => (error?.grupo?.pedidos.length ?? 0) > 0;

/**
 * @description Dice si un GRUPO_CAMBIO dejó el número libre: la dueña vio un grupo
 * y ahora ningún otro pedido usa ese número. No hay nada que revisar en una
 * lista: se vuelve al primer paso y se confirma este pedido solo, sin
 * `pagoCompartido`.
 * @param error El último error de la action, o undefined.
 * @returns true si es GRUPO_CAMBIO con el grupo vacío.
 */
export const esNumeroLibre = (error: ErrorConGrupo | undefined): boolean =>
  error?.codigo === "GRUPO_CAMBIO" && error.grupo?.pedidos.length === 0;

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
 * lista de pedidos (OPERACION_YA_USADA o GRUPO_CAMBIO con pedidos) se muestra en
 * el segundo paso, con su lista; si la dueña toca "Corregir el número" esa lista
 * desaparece y el aviso que la nombra no puede quedar solo junto al botón. Un
 * GRUPO_CAMBIO con el grupo vacío no tiene lista: su aviso sí va junto al botón.
 * @param error El último error de la action, o undefined.
 * @returns El error, o undefined si es el del segundo paso.
 */
export const errorJuntoAlBoton = <T extends ErrorConGrupo>(error: T | undefined): T | undefined =>
  tieneGrupo(error) ? undefined : error;
