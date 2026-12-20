import type { EleccionSet } from "@/types";

/**
 * Una línea del carrito tal como se guarda. Solo ids y cantidad: el nombre, el
 * precio y la imagen se piden al backend al cotizar, para no mostrar nunca
 * datos viejos. `elecciones` existe solo en un set y guarda ids de variantes:
 * qué lleva adentro lo devuelve la cotización.
 */
export type ItemCarrito = {
  varianteId: number;
  cantidad: number;
  elecciones?: EleccionSet[];
};

/** Lo que el CarritoContext expone a la tienda. */
export type ValorCarrito = {
  items: ItemCarrito[];
  /** Unidades en total, para el contador del encabezado. No es un importe. */
  unidades: number;
  /** Suma una línea. En un set, `elecciones` forma parte de su identidad. */
  agregar: (varianteId: number, cantidad?: number, elecciones?: EleccionSet[]) => void;
  /** Quita la línea con esa clave (ver `claveLinea`). */
  quitar: (clave: string) => void;
  /** Fija la cantidad de la línea con esa clave (ver `claveLinea`). */
  cambiarCantidad: (clave: string, cantidad: number) => void;
  /** Reemplaza el carrito entero, por ejemplo con lo que devolvió la cotización. */
  reemplazar: (items: ItemCarrito[]) => void;
  vaciar: () => void;
};
