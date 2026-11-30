/**
 * Parámetros de la URL que la paginación conserva al cambiar de página. Es una
 * lista cerrada: lo demás (por ejemplo `fbclid` o `utm_*`, con los que llegan las
 * visitas de Instagram) no se arrastra a las páginas siguientes.
 */
const PARAMETROS_CONSERVADOS = ["q"] as const;

/**
 * @description Arma la búsqueda de la URL para ir a otra página. Conserva solo
 * los parámetros de `PARAMETROS_CONSERVADOS` (hoy, `q` en `/buscar`). La página 1
 * no lleva `pagina=`, así la URL de la primera página queda limpia.
 * @param busquedaActual La parte `?…` de la URL actual (puede estar vacía).
 * @param destino Número de página al que se va.
 * @returns La búsqueda nueva, con `?` adelante, o "" si no queda ningún parámetro.
 */
export const busquedaDePagina = (busquedaActual: string, destino: number): string => {
  const actuales = new URLSearchParams(busquedaActual);
  const parametros = new URLSearchParams();

  for (const nombre of PARAMETROS_CONSERVADOS) {
    const valor = actuales.get(nombre);
    if (valor !== null) parametros.set(nombre, valor);
  }
  if (destino > 1) parametros.set("pagina", String(destino));

  const cadena = parametros.toString();
  return cadena ? `?${cadena}` : "";
};
