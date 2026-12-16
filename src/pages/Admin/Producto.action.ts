import { redirect } from "react-router-dom";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router-dom";

import {
  actualizarProducto,
  actualizarVariante,
  agregarVariante,
  borrarProducto,
  cambiarEstadoProducto,
  cambiarEstadoVariante,
  crearProducto,
  listarCategoriasAdmin,
  obtenerProducto,
} from "@/lib/api/catalogoAdmin.api";

import { ErrorApi } from "@/lib/apiFetch";
import { leerIdRuta } from "@/lib/idRuta";
import type {
  CategoriaAdmin,
  ProductoAdmin,
  ProductoCambios,
  VarianteCambios,
  VarianteEntrada,
} from "@/types";

/** Lo que el loader deja disponible para la ficha. */
export type DatosFicha = {
  /** Null cuando se está creando un producto nuevo. */
  producto: ProductoAdmin | null;
  categorias: CategoriaAdmin[];
};

/** Lo que devuelve la action cuando algo falla. */
export type ErrorFicha = {
  codigo: string;
  details?: Record<string, string>;
  /** Qué formulario falló, para mostrar el error donde corresponde. */
  intencion: string;
};

/**
 * @description Loader de la ficha. Sirve a las dos rutas: `/nuevo`, donde no hay
 * producto que traer, y `/:id`, donde se pide el producto y las categorías en
 * paralelo para que la pantalla aparezca completa.
 * @param args Argumentos del loader de react-router.
 * @returns El producto, o null si es uno nuevo, más las categorías.
 */
export async function cargarFicha({
  params,
  request,
}: LoaderFunctionArgs): Promise<DatosFicha> {
  const categorias = listarCategoriasAdmin(request.signal);

  if (!params.id) {
    return { producto: null, categorias: (await categorias).datos };
  }

  const id = leerIdRuta(params.id);
  if (id === null) throw new ErrorApi("NO_ENCONTRADO", 404);

  const [producto, listaCategorias] = await Promise.all([
    obtenerProducto(id, request.signal),
    categorias,
  ]);

  return { producto, categorias: listaCategorias.datos };
}

/**
 * @description Lee un texto del formulario, devolviendo undefined si vino vacío.
 * Un campo vacío no es lo mismo que un campo sin enviar: el backend solo
 * modifica los campos que llegan.
 * @param datos Datos del formulario.
 * @param nombre Nombre del campo.
 * @returns El texto recortado, o undefined si está vacío.
 */
const texto = (datos: FormData, nombre: string): string | undefined => {
  const valor = datos.get(nombre);
  if (valor === null) return undefined;
  const limpio = String(valor).trim();
  return limpio === "" ? undefined : limpio;
};

/**
 * @description Arma una variante a partir de los campos del formulario.
 *
 * El precio viaja como texto, tal como se escribió: el backend acepta coma o
 * punto y normaliza a dos decimales. Convertirlo a número acá sería
 * exactamente lo que la regla del proyecto prohíbe.
 *
 * @param datos Datos del formulario.
 * @param prefijo Prefijo de los campos, para las variantes de la creación.
 * @returns La variante lista para enviar.
 */
export function leerVariante(datos: FormData, prefijo = ""): VarianteEntrada {
  const campo = (nombre: string) => texto(datos, `${prefijo}${nombre}`);
  const stock = campo("stock");

  return {
    nombre: campo("nombre") ?? "",
    sku: campo("sku") ?? null,
    precio: campo("precio") ?? "",
    precioAnterior: campo("precioAnterior") ?? null,
    stock: stock === undefined ? 0 : Number(stock),
    pesoGramos: campo("pesoGramos") === undefined ? null : Number(campo("pesoGramos")),
  };
}

/**
 * @description Arma el producto nuevo a partir del formulario de creación,
 * incluidas todas sus variantes.
 *
 * Las variantes llegan numeradas: `variantes.0.nombre`, `variantes.1.nombre` y
 * así. Se recorren los índices presentes en vez de asumir que son correlativos,
 * porque si se agregan tres y se quita la del medio, los índices quedan con
 * huecos.
 *
 * @param datos Datos del formulario.
 * @returns El producto con sus variantes, listo para enviar.
 */
export function leerProductoNuevo(datos: FormData) {
  const indices = [
    ...new Set(
      [...datos.keys()]
        .map((clave) => clave.match(/^variantes\.(\d+)\./)?.[1])
        .filter((i): i is string => i !== undefined)
    ),
  ];

  return {
    categoriaId: Number(datos.get("categoriaId")),
    nombre: texto(datos, "nombre") ?? "",
    slug: texto(datos, "slug") ?? null,
    descripcionCorta: texto(datos, "descripcionCorta") ?? null,
    descripcion: texto(datos, "descripcion") ?? null,
    ingredientes: texto(datos, "ingredientes") ?? null,
    modoUso: texto(datos, "modoUso") ?? null,
    destacado: datos.get("destacado") === "true",
    disponibleDesde: texto(datos, "disponibleDesde") ?? null,
    variantes: indices.map((i) => leerVariante(datos, `variantes.${i}.`)),
  };
}

/**
 * @description Arma los cambios del producto a partir del formulario de edición.
 * Solo se envían los campos presentes: el backend deja sin tocar los que no llegan.
 * @param datos Datos del formulario.
 * @returns Los campos a modificar.
 */
export function leerCambiosProducto(datos: FormData): ProductoCambios {
  const cambios: ProductoCambios = {};

  if (datos.has("categoriaId")) cambios.categoriaId = Number(datos.get("categoriaId"));
  if (datos.has("nombre")) cambios.nombre = texto(datos, "nombre") ?? "";
  if (datos.has("slug")) cambios.slug = texto(datos, "slug") ?? null;
  if (datos.has("descripcionCorta"))
    cambios.descripcionCorta = texto(datos, "descripcionCorta") ?? null;
  if (datos.has("descripcion")) cambios.descripcion = texto(datos, "descripcion") ?? null;
  if (datos.has("ingredientes")) cambios.ingredientes = texto(datos, "ingredientes") ?? null;
  if (datos.has("modoUso")) cambios.modoUso = texto(datos, "modoUso") ?? null;
  if (datos.has("destacado")) cambios.destacado = datos.get("destacado") === "true";
  if (datos.has("disponibleDesde"))
    cambios.disponibleDesde = texto(datos, "disponibleDesde") ?? null;

  return cambios;
}

/**
 * @description Arma los cambios de una presentación: solo los campos que la
 * persona modificó. El formulario manda, junto a cada campo, el valor con el que
 * se cargó (`original.<campo>`); lo que quedó igual no viaja. Así el precio no se
 * reenvía al guardar el stock, ni se pisa el stock al corregir un nombre. Un campo
 * que el rol no puede editar no tiene nombre en el formulario y tampoco viaja.
 * @param datos Datos del formulario.
 * @returns Los campos a modificar. Vacío si no se cambió nada.
 */
export function leerCambiosVariante(datos: FormData): VarianteCambios {
  const cambiado = (campo: string): string | undefined => {
    const valor = datos.get(campo);
    if (valor === null) return undefined;
    const actual = String(valor).trim();
    const original = datos.get(`original.${campo}`);
    return original !== null && actual === String(original).trim() ? undefined : actual;
  };

  const cambios: VarianteCambios = {};
  const nombre = cambiado("nombre");
  const sku = cambiado("sku");
  const precio = cambiado("precio");
  const precioAnterior = cambiado("precioAnterior");
  const stock = cambiado("stock");
  const pesoGramos = cambiado("pesoGramos");

  if (nombre !== undefined) cambios.nombre = nombre;
  if (sku !== undefined) cambios.sku = sku || null;
  if (precio !== undefined) cambios.precio = precio;
  if (precioAnterior !== undefined) cambios.precioAnterior = precioAnterior || null;
  if (stock !== undefined) cambios.stock = Number(stock);
  if (pesoGramos !== undefined) cambios.pesoGramos = pesoGramos === "" ? null : Number(pesoGramos);

  return cambios;
}

/**
 * @description Lee el id de variante que manda el formulario.
 * @param datos Datos del formulario.
 * @returns El id como número, o null si no es válido.
 */
const leerVarianteId = (datos: FormData) => leerIdRuta(String(datos.get("varianteId")));

/**
 * @description Action de la ficha. React Router permite una sola action por
 * ruta, pero esta pantalla tiene siete operaciones: cada formulario manda un
 * campo oculto `intencion` y acá se despacha según ese valor.
 * @param args Argumentos de la action de react-router.
 * @returns Un redirect al crear o borrar, el error si algo falla, o null si salió bien.
 */
export async function accionFicha({ params, request }: ActionFunctionArgs) {
  const datos = await request.formData();
  const intencion = String(datos.get("intencion") ?? "");

  try {
    if (intencion === "crear") {
      const creado = await crearProducto(leerProductoNuevo(datos));
      return redirect(`/admin/productos/${creado.id}?creado=1`);
    }

    // Todo lo demás es sobre un producto que ya existe: el id de la URL tiene que
    // ser válido, o no se manda ninguna petición (Client-Side Path Traversal).
    const productoId = leerIdRuta(params.id);
    if (productoId === null) {
      return { codigo: "NO_ENCONTRADO", intencion } satisfies ErrorFicha;
    }

    switch (intencion) {
      case "guardar":
        await actualizarProducto(productoId, leerCambiosProducto(datos));
        return null;

      case "estado-producto":
        await cambiarEstadoProducto(productoId, datos.get("activo") === "true");
        return null;

      case "borrar":
        await borrarProducto(productoId);
        return redirect("/admin/productos?borrado=1");

      case "agregar-variante":
        await agregarVariante(productoId, leerVariante(datos));
        return null;

      case "guardar-variante": {
        const varianteId = leerVarianteId(datos);
        if (varianteId === null) {
          return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorFicha;
        }
        const cambios = leerCambiosVariante(datos);
        if (Object.keys(cambios).length > 0) {
          await actualizarVariante(productoId, varianteId, cambios);
        }
        return null;
      }

      case "estado-variante": {
        const varianteId = leerVarianteId(datos);
        if (varianteId === null) {
          return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorFicha;
        }
        await cambiarEstadoVariante(productoId, varianteId, datos.get("activa") === "true");
        return null;
      }

      default:
        return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorFicha;
    }
  } catch (error) {
    if (error instanceof ErrorApi) {
      return { codigo: error.codigo, details: error.details, intencion } satisfies ErrorFicha;
    }
    throw error;
  }
}
