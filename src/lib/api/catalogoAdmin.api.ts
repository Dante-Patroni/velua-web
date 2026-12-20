import { apiFetch } from "@/lib/apiFetch";
import type {
  CategoriaAdmin,
  Combo,
  ComboGuardado,
  ListadoProductosAdmin,
  ProductoAdmin,
  ProductoCambios,
  ProductoEntrada,
  VarianteCambios,
  VarianteEntrada,
  CategoriaEntrada,
  CategoriaCambios,

} from "@/types";

/** Respuesta de los endpoints que devuelven la lista completa. */
type ListaCategorias = { datos: CategoriaAdmin[] }

/** Filtros del listado de productos del panel. */
export type FiltrosProductos = {
  pagina?: number;
  limite?: number;
  q?: string;
  categoriaId?: number;
  estado?: "todos" | "activos" | "inactivos";
  orden?: "recientes" | "nombre" | "stock";
};

/**
 * @description Arma la cadena de consulta descartando los valores vacíos, para
 * que la URL no se llene de parámetros sin valor.
 * @param filtros Filtros a enviar.
 * @returns La cadena de consulta, con `?` adelante, o vacía si no hay filtros.
 */
const aConsulta = (filtros: FiltrosProductos): string => {
  const parametros = new URLSearchParams();

  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && valor !== "") {
      parametros.set(clave, String(valor));
    }
  }

  const cadena = parametros.toString();
  return cadena ? `?${cadena}` : "";
};

/**
 * @description Lista los productos del panel, incluidos los despublicados.
 * El backend pagina y filtra: acá no se filtra nada sobre el resultado.
 * @param filtros Filtros y paginación.
 * @param signal Señal para cancelar la petición si la navegación cambia.
 * @returns Los productos de la página pedida y el total del catálogo filtrado.
 * @throws {ErrorApi} Con status 401 si no hay sesión.
 */
export const listarProductos = (filtros: FiltrosProductos = {}, signal?: AbortSignal) =>
  apiFetch<ListadoProductosAdmin>(`/admin/productos${aConsulta(filtros)}`, { signal });

/**
 * @description Obtiene la ficha completa de un producto, con todas sus variantes
 * e imágenes.
 * @param id Id del producto.
 * @param signal Señal para cancelar la petición.
 * @returns El producto con sus variantes e imágenes.
 * @throws {ErrorApi} NO_ENCONTRADO si no existe.
 */
export const obtenerProducto = (id: number, signal?: AbortSignal) =>
  apiFetch<ProductoAdmin>(`/admin/productos/${id}`, { signal });

/**
 * @description Publica o despublica un producto.
 * @param id Id del producto.
 * @param activo Estado nuevo.
 * @returns El producto con su estado nuevo.
 * @throws {ErrorApi} NO_ENCONTRADO si no existe.
 */
export const cambiarEstadoProducto = (id: number, activo: boolean) =>
  apiFetch<ProductoAdmin>(`/admin/productos/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ activo }),
  });

/**
 * @description Lista las categorías del panel, con la cantidad de productos
 * activos de cada una.
 * @param signal Señal para cancelar la petición.
 * @returns Las categorías, activas e inactivas.
 * @throws {ErrorApi} Con status 401 si no hay sesión.
 */
export const listarCategoriasAdmin = (signal?: AbortSignal) =>
  apiFetch<{ datos: CategoriaAdmin[] }>("/admin/categorias", { signal });

/**
 * @description Borra un producto que nunca se vendió, con sus variantes e
 * imágenes.
 * @param id Id del producto.
 * @returns Nada.
 * @throws {ErrorApi} NO_ENCONTRADO, o PRODUCTO_CON_VENTAS si alguna variante
 *   figura en un pedido: en ese caso hay que despublicarlo, no borrarlo.
 */
export const borrarProducto = (id: number) =>
  apiFetch<void>(`/admin/productos/${id}`, { method: "DELETE" });
 
/**
 * @description Agrega una variante a un producto existente.
 * @param productoId Id del producto.
 * @param datos Datos de la variante.
 * @returns El producto con la variante agregada.
 * @throws {ErrorApi} DATOS_INVALIDOS, o CONFLICTO_DE_DATOS si el SKU ya existe.
 */
export const agregarVariante = (productoId: number, datos: VarianteEntrada) =>
  apiFetch<ProductoAdmin>(`/admin/productos/${productoId}/variantes`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
 
/**
 * @description Edita una variante. Si se cambia el precio anterior sin cambiar
 * el precio, el backend lo valida contra el que ya tiene guardado.
 * @param productoId Id del producto.
 * @param varianteId Id de la variante.
 * @param cambios Solo los campos que se modifican.
 * @returns El producto con la variante actualizada.
 * @throws {ErrorApi} NO_ENCONTRADO si la variante no es de ese producto, DATOS_INVALIDOS o CONFLICTO_DE_DATOS.
 */
export const actualizarVariante = (
  productoId: number,
  varianteId: number,
  cambios: VarianteCambios
) =>
  apiFetch<ProductoAdmin>(`/admin/productos/${productoId}/variantes/${varianteId}`, {
    method: "PATCH",
    body: JSON.stringify(cambios),
  });
 
/**
 * @description Activa o desactiva una variante. No se borran nunca: los pedidos
 * históricos las referencian.
 * @param productoId Id del producto.
 * @param varianteId Id de la variante.
 * @param activa Estado nuevo.
 * @returns El producto con la variante actualizada.
 * @throws {ErrorApi} NO_ENCONTRADO, o ULTIMA_VARIANTE_ACTIVA si es la única
 *   activa: quedaría un producto visible que no se puede comprar.
 */
export const cambiarEstadoVariante = (
  productoId: number,
  varianteId: number,
  activa: boolean
) =>
  apiFetch<ProductoAdmin>(
    `/admin/productos/${productoId}/variantes/${varianteId}/estado`,
    { method: "PATCH", body: JSON.stringify({ activa }) }
  );

  /**
 * @description Crea un producto con todas sus variantes en una sola operación.
 * El backend las guarda juntas en una transacción: el esquema no admite un
 * producto sin variantes, así que no se pueden crear por separado.
 * @param datos Producto y sus variantes.
 * @returns El producto creado, con su ficha completa.
 * @throws {ErrorApi} DATOS_INVALIDOS, SIN_VARIANTES o CONFLICTO_DE_DATOS si el slug está tomado.
 */
export const crearProducto = (datos: ProductoEntrada) =>
  apiFetch<ProductoAdmin>("/admin/productos", {
    method: "POST",
    body: JSON.stringify(datos),
  });

  /**
 * @description Edita los datos de un producto. No toca las variantes: cada una
 * tiene sus propios endpoints.
 * @param id Id del producto.
 * @param cambios Solo los campos que se modifican.
 * @returns El producto actualizado.
 * @throws {ErrorApi} NO_ENCONTRADO, DATOS_INVALIDOS o CONFLICTO_DE_DATOS.
 */
export const actualizarProducto = (id: number, cambios: ProductoCambios) =>
  apiFetch<ProductoAdmin>(`/admin/productos/${id}`, {
    method: "PATCH",
    body: JSON.stringify(cambios),
  });
/**
 * @description Crea una categoría. Queda activa y al final del menú.
 *
 * Si no se indica slug, se genera del nombre y se le agrega un sufijo si ya
 * existe. Si se indica a mano y está tomado, se rechaza: poner un sufijo sin
 * avisar daría una dirección distinta a la que se pidió.
 *
 * @param datos Nombre y campos opcionales.
 * @returns La categoría creada.
 * @throws {ErrorApi} DATOS_INVALIDOS, o CONFLICTO_DE_DATOS si el slug está tomado.
 */
export const crearCategoria = (datos: CategoriaEntrada) =>
  apiFetch<CategoriaAdmin>("/admin/categorias", {
    method: "POST",
    body: JSON.stringify(datos),
  });
   
/**
 * @description Edita una categoría. Cambiar el nombre no cambia el slug: si se
 * regenerara, cada corrección rompería los links que ya circularon.
 * @param id Id de la categoría.
 * @param cambios Solo los campos que se modifican.
 * @returns La categoría actualizada.
 * @throws {ErrorApi} NO_ENCONTRADO, DATOS_INVALIDOS o CONFLICTO_DE_DATOS.
 */
export const actualizarCategoria = (id: number, cambios: CategoriaCambios) =>
  apiFetch<CategoriaAdmin>(`/admin/categorias/${id}`, {
    method: "PATCH",
    body: JSON.stringify(cambios),
  });
 
/**
 * @description Activa o desactiva una categoría.
 *
 * Desactivarla oculta de la tienda TODOS sus productos, aunque cada uno siga
 * activo. La respuesta trae `cantidadProductos` para poder informarlo.
 *
 * @param id Id de la categoría.
 * @param activa Estado nuevo.
 * @returns La categoría con su estado nuevo.
 * @throws {ErrorApi} NO_ENCONTRADO.
 */
export const cambiarEstadoCategoria = (id: number, activa: boolean) =>
  apiFetch<CategoriaAdmin>(`/admin/categorias/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ activa }),
  });
 
/**
 * @description Reordena el menú. Hay que mandar los ids de TODAS las categorías:
 * un orden parcial dejaría dos en la misma posición.
 * @param ids Ids de todas las categorías, en el orden deseado.
 * @returns Las categorías en el orden nuevo.
 * @throws {ErrorApi} DATOS_INVALIDOS si la lista está incompleta.
 */
export const reordenarCategorias = (ids: number[]) =>
  apiFetch<ListaCategorias>("/admin/categorias/orden", {
    method: "PUT",
    body: JSON.stringify({ ids }),
  });

/** Una parte tal como se guarda: el nombre, cuántas se eligen y la lista de opciones. */
export type ParteComboEntrada = { nombre: string; cantidad: number; opciones: number[] };

/**
 * @description Configuración de set de una presentación: sus partes, con el stock
 * y si se vende cada opción, y los avisos de lo que no alcanza.
 * @param productoId Id del producto.
 * @param varianteId Id de la presentación.
 * @param signal Señal para cancelar la petición.
 * @returns La configuración. Si no es set, `esSet: false` y sin partes.
 * @throws {ErrorApi} NO_ENCONTRADO si la presentación no es de ese producto.
 */
export const obtenerCombo = (productoId: number, varianteId: number, signal?: AbortSignal) =>
  apiFetch<Combo>(`/admin/productos/${productoId}/variantes/${varianteId}/combo`, { signal });

/**
 * @description Reemplaza la configuración entera del set. Una lista vacía de partes
 * hace que la presentación deje de ser set. Solo el admin (CATALOGO_EDITAR).
 * @param productoId Id del producto.
 * @param varianteId Id de la presentación.
 * @param partes Partes completas: lo que no venga, se borra.
 * @returns La configuración guardada, con sus avisos, y si al dejar de ser set la
 *   presentación quedó desactivada y el producto despublicado (W9).
 * @throws {ErrorApi} DATOS_INVALIDOS (con details.partes y, si fue una opción,
 *   details.opcion y details.motivoOpcion), NO_ENCONTRADO o SIN_PERMISO.
 */
export const guardarCombo = (productoId: number, varianteId: number, partes: ParteComboEntrada[]) =>
  apiFetch<ComboGuardado>(`/admin/productos/${productoId}/variantes/${varianteId}/combo`, {
    method: "PUT",
    body: JSON.stringify({ partes }),
  });
