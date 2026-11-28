/**
 * @description Arma la búsqueda de la URL para ir a otra página, conservando los
 * demás parámetros (por ejemplo `q` en `/buscar`). La página 1 no lleva
 * `pagina=`, así la URL de la primera página queda limpia.
 * @param busquedaActual La parte `?…` de la URL actual (puede estar vacía).
 * @param destino Número de página al que se va.
 * @returns La búsqueda nueva, con `?` adelante, o "" si no queda ningún parámetro.
 */
export const busquedaDePagina = (busquedaActual: string, destino: number): string => {
  const parametros = new URLSearchParams(busquedaActual);

  if (destino > 1) parametros.set("pagina", String(destino));
  else parametros.delete("pagina");

  const cadena = parametros.toString();
  return cadena ? `?${cadena}` : "";
};
