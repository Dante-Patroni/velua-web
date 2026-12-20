import {
  MAX_ITEMS_CARRITO,
  armarLinea,
  claveLinea,
  esEleccionValida,
  esEnteroPositivo,
} from "./carrito.utils";
import type { ItemCarrito } from "./types";

/** Clave del carrito en localStorage. Con versión, por si cambia la forma. */
export const CLAVE_CARRITO = "velua.carrito.v1";

/** Las únicas claves que puede tener una línea guardada. Cualquier otra, y la línea se descarta. */
const CLAVES_LINEA: readonly string[] = ["varianteId", "cantidad", "elecciones"];

/** Lo mínimo de Storage que se usa. Permite probar sin navegador. */
type Almacen = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * @description Devuelve el localStorage del navegador, o null si no está
 * disponible: modo privado de algunos navegadores, cookies bloqueadas o tests.
 * @returns El almacén, o null.
 */
const almacenPorDefecto = (): Almacen | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/**
 * @description Convierte lo guardado en un carrito válido. Falla cerrado: una
 * línea se descarta entera si no es un objeto con enteros positivos en
 * `varianteId` y `cantidad`, o si trae cualquier clave fuera de `varianteId`,
 * `cantidad` y `elecciones` (por ejemplo un precio o un nombre). Si la línea
 * trae `elecciones` con una forma inválida (texto en lugar de número, más de 5
 * partes, 0 u 11 componentes, claves de más), descarta la línea entera. Las
 * elecciones se normalizan, y dos líneas con la misma variante y las mismas
 * elecciones se juntan sumando cantidades. Conserva como máximo
 * MAX_ITEMS_CARRITO líneas. Qué se puede elegir lo decide la API al cotizar.
 * @param crudo Texto leído del almacén.
 * @returns El carrito saneado. Vacío si el texto no sirve.
 */
export const interpretarCarrito = (crudo: string | null): ItemCarrito[] => {
  if (!crudo) return [];

  let datos: unknown;

  try {
    datos = JSON.parse(crudo);
  } catch {
    return [];
  }

  if (!Array.isArray(datos)) return [];

  const lineas = new Map<string, ItemCarrito>();

  for (const item of datos) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    if (!Object.keys(item).every((clave) => CLAVES_LINEA.includes(clave))) continue;

    const { varianteId, cantidad, elecciones } = item as Partial<ItemCarrito>;

    if (!esEnteroPositivo(varianteId) || !esEnteroPositivo(cantidad)) continue;
    if (elecciones !== undefined && !esEleccionValida(elecciones)) continue;

    const linea = armarLinea(varianteId, cantidad, elecciones);
    const clave = claveLinea(linea);
    const existente = lineas.get(clave);

    lineas.set(clave, existente ? { ...existente, cantidad: existente.cantidad + cantidad } : linea);
  }

  // Lo que pase del máximo del contrato se descarta: la API rechazaría el carrito entero.
  return [...lineas.values()].slice(0, MAX_ITEMS_CARRITO);
};

/**
 * @description Lee el carrito guardado. Nunca lanza: si no hay almacén o los
 * datos están rotos, devuelve un carrito vacío.
 * @param almacen Dónde leer. Por defecto, localStorage.
 * @returns El carrito guardado y saneado.
 */
export const leerCarrito = (almacen: Almacen | null = almacenPorDefecto()): ItemCarrito[] => {
  if (!almacen) return [];

  try {
    return interpretarCarrito(almacen.getItem(CLAVE_CARRITO));
  } catch {
    return [];
  }
};

/**
 * @description Borra el carrito guardado: elimina la entrada del almacén, no
 * la deja como una lista vacía. Nunca lanza.
 * @param almacen Dónde borrar. Por defecto, localStorage.
 */
export const vaciarCarrito = (almacen: Almacen | null = almacenPorDefecto()): void => {
  if (!almacen) return;

  try {
    almacen.removeItem(CLAVE_CARRITO);
  } catch {
    // Sin permiso sobre el almacén: el carrito ya está vacío en memoria.
  }
};

/**
 * @description Guarda el carrito. Solo ids, cantidades y elecciones, aunque
 * reciba algo más. Un carrito vacío no se guarda como lista vacía: se borra la entrada. Si
 * el almacén falla, por ejemplo por cuota llena, el carrito sigue en memoria
 * durante la visita.
 * @param items Carrito a guardar.
 * @param almacen Dónde escribir. Por defecto, localStorage.
 */
export const guardarCarrito = (
  items: ItemCarrito[],
  almacen: Almacen | null = almacenPorDefecto(),
): void => {
  if (!almacen) return;

  if (items.length === 0) {
    vaciarCarrito(almacen);
    return;
  }

  const soloIds = items.map(({ varianteId, cantidad, elecciones }) =>
    armarLinea(varianteId, cantidad, elecciones),
  );

  try {
    almacen.setItem(CLAVE_CARRITO, JSON.stringify(soloIds));
  } catch {
    // Sin espacio o sin permiso: no hay nada útil que mostrarle a la clienta.
  }
};
