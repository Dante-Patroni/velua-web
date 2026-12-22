import type { PedidoAdminDetalle, PedidoAdminFila } from "@/types";

/** Un ítem del detalle del pedido, como lo devuelve la API. */
export type ItemPedido = PedidoAdminDetalle["items"][number];

/** Un elegido de un set, congelado al vender. */
export type ComponentePedido = ItemPedido["componentes"][number];

/**
 * @description Si un ítem está mal guardado (P4 de
 * claude/diseno-pedido-sets-panel.md). Falla cerrado: además de la marca de la
 * API, el panel revisa la forma del ítem, por si la marca y los datos no
 * coinciden. La que decide qué se puede hacer con el pedido es la API (D1).
 * @param item Ítem del detalle.
 * @returns true si la API lo marca, si es un set sin elegidos, un común con
 *   elegidos, o si `esSet` o `componentes` no tienen la forma esperada.
 */
export const itemRoto = (item: ItemPedido): boolean => {
  if (item.inconsistente !== false) return true;
  if (typeof item.esSet !== "boolean" || !Array.isArray(item.componentes))
    return true;
  if (item.esSet && item.componentes.length === 0) return true;
  if (!item.esSet && item.componentes.length > 0) return true;
  // P5: con una cantidad rara no se sabe cuánto armar.
  return (
    item.esSet &&
    item.componentes.some(
      (c) => unidadesParaArmar(item.cantidad, c.cantidadPorSet) === null,
    )
  );
};

/**
 * @description Si el pedido está mal guardado: lo marca la API o algún ítem lo está.
 * @param pedido Detalle del pedido.
 * @returns true si hay que revisarlo antes de armarlo.
 */
export const pedidoRoto = (
  pedido: Pick<PedidoAdminDetalle, "inconsistente" | "items">,
): boolean =>
  pedido.inconsistente !== false ||
  !Array.isArray(pedido.items) ||
  pedido.items.some(itemRoto);

/**
 * @description Si una fila del listado hay que marcarla «Revisar» (D2). Falla
 * cerrado: si la marca no es exactamente `false`, se marca.
 * @param fila Fila del listado.
 * @returns true si hay que revisarlo.
 */
export const filaParaRevisar = (
  fila: Pick<PedidoAdminFila, "inconsistente">,
): boolean => fila.inconsistente !== false;

/** Máximo de unidades que se muestra: 10 sets × 10 por set ya es mucho; más es un dato raro. */
const MAXIMO_UNIDADES = 10_000;

/**
 * @description Cuántas unidades de un elegido hay que separar para armar todos los
 * sets del ítem (`cantidad × cantidadPorSet`). Son enteros chicos, solo para
 * mostrar: no es dinero. Si alguno no es un entero positivo (P5), no multiplica.
 * @param cantidad Cuántos sets del ítem.
 * @param porSet Cuántas unidades del elegido lleva cada set.
 * @returns Las unidades, o null si el dato es raro.
 */
export const unidadesParaArmar = (
  cantidad: unknown,
  porSet: unknown,
): number | null => {
  const valido = (n: unknown): n is number =>
    Number.isSafeInteger(n) && (n as number) > 0;
  if (!valido(cantidad) || !valido(porSet)) return null;
  const total = cantidad * porSet;
  return total <= MAXIMO_UNIDADES ? total : null;
};

/** Los elegidos de una parte, en el orden en que se guardaron. */
export type ParteElegida = { parte: string; elegidos: ComponentePedido[] };

/**
 * @description Agrupa lo elegido por parte, respetando el orden en que la API lo
 * devuelve (el de las partes del set al vender). Muestra **solo** lo congelado:
 * nunca la configuración actual del set (P2).
 * @param componentes Elegidos del ítem.
 * @returns Las partes, cada una con sus elegidos.
 */
export const agruparPorParte = (
  componentes: ComponentePedido[],
): ParteElegida[] => {
  const partes: ParteElegida[] = [];
  for (const c of componentes) {
    const ultima = partes[partes.length - 1];
    if (ultima && ultima.parte === c.parte) ultima.elegidos.push(c);
    else partes.push({ parte: c.parte, elegidos: [c] });
  }
  return partes;
};

/** El cartel de un pedido mal guardado, arriba del detalle. */
export const TEXTO_PEDIDO_ROTO =
  "Este pedido está mal guardado: un set no tiene lo que eligió la clienta, o un producto común trae elegidos. No lo armes ni lo despaches: avisale a Dante con el número de pedido.";
