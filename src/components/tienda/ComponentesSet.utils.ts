import type { ComponentePedido, ItemCotizado } from "@/types";

/** Un componente listo para mostrar, venga de la cotización o del seguimiento. */
export type ComponenteVisible = ComponentePedido;

/**
 * @description Arma el texto de un componente: "Jabones: 2 × Lavanda (100 g)".
 * @param componente El componente.
 * @returns El texto, que se renderiza como texto (React escapa).
 */
export const textoComponente = ({
  parte,
  producto,
  variante,
  cantidadPorSet,
}: ComponenteVisible): string => `${parte}: ${cantidadPorSet} × ${producto} (${variante})`;

/**
 * @description Toma los componentes que devolvió la cotización, donde la parte
 * se llama `parteNombre` y todos los campos son opcionales, y deja solo los
 * completos, con la forma del seguimiento. Lo que se muestra es lo que dice la
 * API, no lo que había guardado el carrito.
 * @param linea Línea cotizada.
 * @returns Los componentes completos. Vacío si no es un set.
 */
export const componentesDeCotizacion = (linea: ItemCotizado): ComponenteVisible[] =>
  (linea.componentes ?? []).flatMap(({ parteNombre, producto, variante, cantidadPorSet }) =>
    parteNombre && producto && variante && cantidadPorSet
      ? [{ parte: parteNombre, producto, variante, cantidadPorSet }]
      : [],
  );
