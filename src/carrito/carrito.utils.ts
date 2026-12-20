import type { EleccionSet } from "@/types";
import type { ItemCarrito } from "./types";

/** Máximo de líneas distintas que acepta `/cotizar` y `POST /pedidos`. */
export const MAX_ITEMS_CARRITO = 30;

/**
 * @description Indica si un valor sirve como id de variante o como cantidad:
 * un entero seguro mayor que cero. Un número como 1e21 es entero pero viaja
 * como "1e+21" y la API lo rechaza.
 * @param valor Valor a revisar.
 * @returns true si es un entero positivo.
 */
export const esEnteroPositivo = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;

/** Máximo de partes de un set y de componentes por parte, según el contrato. */
export const MAX_PARTES_SET = 5;
export const MAX_COMPONENTES_PARTE = 10;

/**
 * @description Indica si un valor tiene la forma de las elecciones de un set:
 * de 1 a MAX_PARTES_SET partes, cada una con exactamente las claves `parteId`
 * y `componentes`, ids enteros positivos y de 1 a MAX_COMPONENTES_PARTE
 * componentes. Una parte repetida tampoco sirve. Es solo la forma: qué se puede
 * elegir lo decide la API.
 * @param valor Valor a revisar.
 * @returns true si tiene la forma esperada.
 */
export const esEleccionValida = (valor: unknown): valor is EleccionSet[] => {
  if (!Array.isArray(valor) || valor.length < 1 || valor.length > MAX_PARTES_SET) return false;

  const partes = new Set<number>();

  for (const parte of valor) {
    if (typeof parte !== "object" || parte === null || Array.isArray(parte)) return false;

    const claves = Object.keys(parte);

    if (claves.length !== 2 || !claves.includes("parteId") || !claves.includes("componentes")) {
      return false;
    }

    const { parteId, componentes } = parte as { parteId: unknown; componentes: unknown };

    if (!esEnteroPositivo(parteId) || partes.has(parteId)) return false;
    partes.add(parteId);

    if (
      !Array.isArray(componentes) ||
      componentes.length < 1 ||
      componentes.length > MAX_COMPONENTES_PARTE ||
      !componentes.every(esEnteroPositivo)
    ) {
      return false;
    }
  }

  return true;
};

/**
 * @description Deja las elecciones de un set en su forma canónica: las partes
 * ordenadas por `parteId` y los componentes de cada una de menor a mayor. Así
 * "Lavanda + Coco" y "Coco + Lavanda" son la misma elección. No modifica lo
 * recibido.
 * @param elecciones Elecciones de un set, o nada si no es un set.
 * @returns Las elecciones normalizadas. Vacío si no hay.
 */
export const normalizarElecciones = (elecciones?: EleccionSet[]): EleccionSet[] =>
  (elecciones ?? [])
    .map(({ parteId, componentes }) => ({ parteId, componentes: [...componentes].sort((a, b) => a - b) }))
    .sort((a, b) => a.parteId - b.parteId);

/**
 * @description Identidad de una línea del carrito: la variante más sus
 * elecciones normalizadas. Dos líneas con la misma clave son la misma y se
 * juntan; el mismo set con elecciones distintas son dos. Se arma con
 * JSON.stringify de la estructura, no concatenando texto, para que dos
 * elecciones distintas nunca den la misma clave.
 * @param linea Variante y elecciones de la línea.
 * @returns Una cadena estable que identifica la línea.
 */
export const claveLinea = ({
  varianteId,
  elecciones,
}: Pick<ItemCarrito, "varianteId" | "elecciones">): string =>
  JSON.stringify([varianteId, normalizarElecciones(elecciones)]);

/**
 * @description Arma una línea del carrito con sus elecciones normalizadas. Un
 * carrito guarda siempre líneas en esta forma.
 * @param varianteId Variante.
 * @param cantidad Cantidad.
 * @param elecciones Elecciones del set, si es un set.
 * @returns La línea. Sin `elecciones` si no es un set.
 */
export const armarLinea = (
  varianteId: number,
  cantidad: number,
  elecciones?: EleccionSet[],
): ItemCarrito =>
  elecciones && elecciones.length > 0
    ? { varianteId, cantidad, elecciones: normalizarElecciones(elecciones) }
    : { varianteId, cantidad };

/**
 * @description Indica si una línea se puede agregar al carrito: o ya está (se
 * suman unidades a su línea) o todavía hay lugar para una línea nueva. Con
 * MAX_ITEMS_CARRITO líneas distintas, una nueva no entra.
 * @param items Carrito actual.
 * @param varianteId Variante que se quiere agregar.
 * @param elecciones Elecciones, si es un set.
 * @returns true si agregarla modifica el carrito.
 */
export const puedeAgregarItem = (
  items: ItemCarrito[],
  varianteId: number,
  elecciones?: EleccionSet[],
): boolean => {
  const clave = claveLinea({ varianteId, elecciones });

  return items.length < MAX_ITEMS_CARRITO || items.some((item) => claveLinea(item) === clave);
};

/**
 * @description Agrega unidades de una línea. Si ya estaba en el carrito (misma
 * variante y mismas elecciones), suma a la línea existente en vez de duplicarla:
 * la API rechaza dos líneas iguales. No aplica topes: el máximo por compra y el
 * stock los decide el backend al cotizar. Sí respeta el máximo de líneas del
 * contrato: una línea nueva no entra si el carrito ya tiene MAX_ITEMS_CARRITO.
 * @param items Carrito actual.
 * @param varianteId Variante a agregar.
 * @param cantidad Unidades a sumar. Por defecto, una.
 * @param elecciones Elecciones, si es un set. Con una forma inválida no se agrega nada.
 * @returns Un carrito nuevo. Si los datos no sirven o no hay lugar, el mismo carrito.
 */
export const agregarItem = (
  items: ItemCarrito[],
  varianteId: number,
  cantidad = 1,
  elecciones?: EleccionSet[],
): ItemCarrito[] => {
  if (!esEnteroPositivo(varianteId) || !esEnteroPositivo(cantidad)) return items;
  if (elecciones !== undefined && !esEleccionValida(elecciones)) return items;

  const linea = armarLinea(varianteId, cantidad, elecciones);
  const clave = claveLinea(linea);

  if (!items.some((item) => claveLinea(item) === clave)) {
    return items.length >= MAX_ITEMS_CARRITO ? items : [...items, linea];
  }

  return items.map((item) =>
    claveLinea(item) === clave ? { ...item, cantidad: item.cantidad + cantidad } : item,
  );
};

/**
 * @description Quita una línea del carrito.
 * @param items Carrito actual.
 * @param clave Clave de la línea (ver `claveLinea`).
 * @returns Un carrito nuevo, sin esa línea.
 */
export const quitarItem = (items: ItemCarrito[], clave: string): ItemCarrito[] =>
  items.filter((item) => claveLinea(item) !== clave);

/**
 * @description Fija la cantidad de una línea que ya está en el carrito. Una
 * cantidad menor que uno la quita: es lo que espera quien baja el contador
 * hasta cero.
 * @param items Carrito actual.
 * @param clave Clave de la línea (ver `claveLinea`).
 * @param cantidad Cantidad nueva.
 * @returns Un carrito nuevo. Si la cantidad no es un entero, el mismo carrito.
 */
export const cambiarCantidadItem = (
  items: ItemCarrito[],
  clave: string,
  cantidad: number,
): ItemCarrito[] => {
  if (!Number.isInteger(cantidad)) return items;
  if (cantidad < 1) return quitarItem(items, clave);

  return items.map((item) => (claveLinea(item) === clave ? { ...item, cantidad } : item));
};

/**
 * @description Cuenta las unidades del carrito para el contador del
 * encabezado. Suma cantidades, no importes.
 * @param items Carrito actual.
 * @returns El total de unidades.
 */
export const contarUnidades = (items: ItemCarrito[]): number =>
  items.reduce((total, item) => total + item.cantidad, 0);
