import { normalizarElecciones } from "@/carrito/carrito.utils";
import type { EleccionSet, ParteSetPublica } from "@/types";

/** Lo elegido en cada parte de un set: `parteId` → ids de variante, con repetidos. */
export type Elegidos = Record<number, number[]>;

/**
 * @description Cuántas veces se eligió una opción dentro de una parte.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte del set.
 * @param varianteId Variante de la opción.
 * @returns La cantidad de veces elegida.
 */
export const contarElegida = (elegidos: Elegidos, parteId: number, varianteId: number): number =>
  (elegidos[parteId] ?? []).filter((id) => id === varianteId).length;

/**
 * @description Indica si se puede sumar una unidad de una opción: la opción
 * existe en la parte, tiene stock y la parte todavía no tiene todos sus
 * lugares ocupados. La cantidad de cada parte no se puede pasar.
 * @param parte Parte del set, tal como la devuelve la ficha.
 * @param elegidos Lo elegido hasta ahora.
 * @param varianteId Opción a sumar.
 * @returns true si se puede sumar.
 */
export const puedeSumarOpcion = (
  parte: ParteSetPublica,
  elegidos: Elegidos,
  varianteId: number,
): boolean => {
  const opcion = parte.opciones.find((candidata) => candidata.varianteId === varianteId);

  return Boolean(opcion?.hayStock) && (elegidos[parte.id] ?? []).length < parte.cantidad;
};

/**
 * @description Suma una unidad de una opción. Se pueden repetir opciones. Si no
 * se puede sumar (sin stock, fuera de la parte o parte llena), devuelve lo mismo.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte donde se elige.
 * @param varianteId Opción a sumar.
 * @returns Lo elegido, actualizado sin modificar lo recibido.
 */
export const sumarOpcion = (
  partes: ParteSetPublica[],
  elegidos: Elegidos,
  parteId: number,
  varianteId: number,
): Elegidos => {
  const parte = partes.find(({ id }) => id === parteId);

  if (!parte || !puedeSumarOpcion(parte, elegidos, varianteId)) return elegidos;

  return { ...elegidos, [parteId]: [...(elegidos[parteId] ?? []), varianteId] };
};

/**
 * @description Quita una unidad de una opción, si estaba elegida.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte donde se elige.
 * @param varianteId Opción a restar.
 * @returns Lo elegido, actualizado sin modificar lo recibido.
 */
export const restarOpcion = (elegidos: Elegidos, parteId: number, varianteId: number): Elegidos => {
  const actuales = elegidos[parteId] ?? [];
  const posicion = actuales.lastIndexOf(varianteId);

  if (posicion === -1) return elegidos;

  return { ...elegidos, [parteId]: actuales.filter((_, indice) => indice !== posicion) };
};

/**
 * @description Indica si el set está completo: tiene partes, y cada una tiene
 * exactamente su cantidad de elegidos, todos de su lista y con stock. Compara
 * por igualdad: ni de más ni de menos. Es solo experiencia de usuario; la API
 * valida igual la elección al cotizar.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @returns true si se puede agregar al carrito.
 */
export const eleccionCompleta = (partes: ParteSetPublica[], elegidos: Elegidos): boolean =>
  partes.length > 0 &&
  partes.every((parte) => {
    const lista = elegidos[parte.id] ?? [];

    return (
      parte.opciones.length > 0 &&
      lista.length === parte.cantidad &&
      lista.every((id) => parte.opciones.some((opcion) => opcion.varianteId === id && opcion.hayStock))
    );
  });

/**
 * @description Convierte lo elegido en las `elecciones` que viajan al carrito y
 * a la API: una entrada por parte, normalizada.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @returns Las elecciones normalizadas.
 */
export const construirElecciones = (partes: ParteSetPublica[], elegidos: Elegidos): EleccionSet[] =>
  normalizarElecciones(
    partes.map(({ id }) => ({ parteId: id, componentes: elegidos[id] ?? [] })),
  );
