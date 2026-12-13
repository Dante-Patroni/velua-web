/** Lo mínimo que se necesita de un documento: así se prueba sin navegador. */
export type BuscadorDeAncla = {
  getElementById(id: string): { scrollIntoView(): void } | null;
};

/**
 * @description Baja hasta el elemento cuyo id es el ancla de la URL. Si no hay
 * ancla o no existe el elemento, no hace nada.
 * @param hash Ancla con el numeral, como la entrega la ubicación (`#devoluciones`).
 * @param documento Documento donde buscar el elemento.
 * @returns `true` si encontró el elemento y se desplazó hasta él.
 */
export function desplazarAlAncla(hash: string, documento: BuscadorDeAncla): boolean {
  if (hash.length < 2) return false;

  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Un ancla mal codificada se busca tal cual.
  }

  const elemento = documento.getElementById(id);
  if (!elemento) return false;

  elemento.scrollIntoView();
  return true;
}
