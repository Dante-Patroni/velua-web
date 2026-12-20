import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router-dom";

import {
  guardarCombo,
  listarCategoriasAdmin,
  obtenerCombo,
  obtenerProducto,
} from "@/lib/api/catalogoAdmin.api";
import { ErrorApi } from "@/lib/apiFetch";
import { leerIdRuta } from "@/lib/idRuta";
import type {
  CategoriaAdmin,
  Combo,
  ComboGuardado,
  ProductoAdmin,
  VarianteAdmin,
} from "@/types";
import { leerPartes } from "./Set.utils";

/** Lo que el loader deja disponible para la pantalla del set. */
export type DatosSet = {
  producto: ProductoAdmin;
  variante: VarianteAdmin;
  combo: Combo;
  categorias: CategoriaAdmin[];
};

/**
 * Lo que devuelve la action: la configuración guardada (con lo que cambió además,
 * W9), o el error.
 */
export type ResultadoSet =
  | { ok: true; combo: ComboGuardado; intencion: "guardar" | "quitar" }
  | {
      ok: false;
      codigo: string;
      details?: Record<string, string>;
      intencion: string;
    };

/**
 * @description Los dos ids de la ruta, validados: si alguno no es un id, no se
 * manda ninguna petición (Client-Side Path Traversal).
 * @param params Parámetros de la ruta.
 * @returns Los ids, o null.
 */
const idsDeRuta = (params: LoaderFunctionArgs["params"]) => {
  const productoId = leerIdRuta(params.id);
  const varianteId = leerIdRuta(params.varianteId);
  return productoId === null || varianteId === null
    ? null
    : { productoId, varianteId };
};

/**
 * @description Loader: el producto (para los nombres), la configuración del set y
 * las categorías (para «agregar los de una categoría»), en paralelo.
 * @param args Argumentos del loader de react-router.
 * @returns Los datos de la pantalla.
 * @throws {ErrorApi} NO_ENCONTRADO si los ids no son válidos o la presentación no
 *   es de ese producto.
 */
export async function cargarSet({
  params,
  request,
}: LoaderFunctionArgs): Promise<DatosSet> {
  const ids = idsDeRuta(params);
  if (ids === null) throw new ErrorApi("NO_ENCONTRADO", 404);

  const [producto, combo, categorias] = await Promise.all([
    obtenerProducto(ids.productoId, request.signal),
    obtenerCombo(ids.productoId, ids.varianteId, request.signal),
    listarCategoriasAdmin(request.signal),
  ]);
  const variante = producto.variantes.find((v) => v.id === ids.varianteId);
  if (!variante) throw new ErrorApi("NO_ENCONTRADO", 404);

  return { producto, variante, combo, categorias: categorias.datos };
}

/**
 * @description Action: `guardar` manda las partes del editor; `quitar` manda una
 * lista vacía (deja de ser set). Solo `quitar` puede mandar una lista vacía: el
 * editor sin partes no guarda (W5).
 * @param args Argumentos de la action de react-router.
 * @returns La configuración guardada, o el error para mostrar.
 */
export async function accionSet({
  params,
  request,
}: ActionFunctionArgs): Promise<ResultadoSet> {
  const datos = await request.formData();
  const intencion = String(datos.get("intencion") ?? "");
  const ids = idsDeRuta(params);
  if (ids === null) return { ok: false, codigo: "NO_ENCONTRADO", intencion };

  try {
    if (intencion === "guardar") {
      const partes = leerPartes(datos.get("partes"));
      if (partes === null)
        return { ok: false, codigo: "DATOS_INVALIDOS", intencion };
      const combo = await guardarCombo(ids.productoId, ids.varianteId, partes);
      return { ok: true, combo, intencion };
    }
    if (intencion === "quitar") {
      const combo = await guardarCombo(ids.productoId, ids.varianteId, []);
      return { ok: true, combo, intencion };
    }
    return { ok: false, codigo: "DATOS_INVALIDOS", intencion };
  } catch (error) {
    if (error instanceof ErrorApi) {
      return {
        ok: false,
        codigo: error.codigo,
        details: error.details,
        intencion,
      };
    }
    throw error;
  }
}
