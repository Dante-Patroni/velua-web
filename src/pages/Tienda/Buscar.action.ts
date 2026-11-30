import { redirect, type LoaderFunctionArgs } from "react-router-dom";

import { listarProductosTienda } from "@/lib/api/catalogo.api";
import type { ListadoProductos } from "@/types";
import { busquedaDesdeUrl } from "./Buscar.utils";
import { paginaDesdeUrl, PRODUCTOS_POR_PAGINA } from "./Categoria.utils";

/** Lo que recibe la página de búsqueda. */
export type ResultadoBusqueda = ListadoProductos & {
  /** La búsqueda normalizada; "" si no se buscó nada. */
  q: string;
};

/**
 * @description Loader de `/buscar`. Lee `q` y `pagina` de la URL y pide los
 * productos publicados que coinciden. Sin `q` no consulta la API: la página
 * muestra solo el buscador. Si la página pedida quedó fuera de rango (hay
 * resultados, pero no en esa página), redirige a la primera, en vez de mostrar
 * "Sin resultados" con resultados. Un error de la API sube al error boundary de la
 * tienda. El texto viaja a la API dentro de `URLSearchParams` (en
 * `listarProductosTienda`), nunca concatenado.
 * @param args Argumentos del loader de react-router.
 * @returns La búsqueda y los productos de la página pedida.
 */
export async function cargarBusqueda({ request }: LoaderFunctionArgs): Promise<ResultadoBusqueda> {
  const parametros = new URL(request.url).searchParams;
  const q = busquedaDesdeUrl(parametros.get("q"));
  const pagina = paginaDesdeUrl(parametros.get("pagina"));

  if (!q) {
    return { q, datos: [], meta: { pagina: 1, limite: PRODUCTOS_POR_PAGINA, total: 0 } };
  }

  const listado = await listarProductosTienda(
    { q, pagina, limite: PRODUCTOS_POR_PAGINA },
    request.signal,
  );

  if (listado.datos.length === 0 && listado.meta.total > 0 && pagina > 1) {
    throw redirect(`/buscar?${new URLSearchParams({ q })}`);
  }

  return { q, ...listado };
}
