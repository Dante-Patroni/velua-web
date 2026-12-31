import { normalizarElecciones } from "@/carrito/carrito.utils";
import { urlCloudinaryCuadrada } from "@/lib/utils";
import type { EleccionSet, OpcionSetPublica, ParteSetPublica } from "@/types";

/** Lo elegido en cada parte de un set: `parteId` → ids de variante, con repetidos. */
export type Elegidos = Record<number, number[]>;

/**
 * @description Cuántas veces se eligió una opción dentro de una parte.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte del set.
 * @param varianteId Variante de la opción.
 * @returns La cantidad de veces elegida.
 */
export const contarElegida = (elegidos: Elegidos, parteId: number, varianteId: number): number =>
  (elegidos[parteId] ?? []).filter((id) => id === varianteId).length;

/**
 * @description Indica si se puede sumar una unidad de una opción: la opción
 * existe en la parte, tiene stock y la parte todavía no tiene todos sus
 * lugares ocupados. La cantidad de cada parte no se puede pasar.
 * @param parte Parte del set, tal como la devuelve la ficha.
 * @param elegidos Lo elegido hasta ahora.
 * @param varianteId Opción a sumar.
 * @returns true si se puede sumar.
 */
export const puedeSumarOpcion = (
  parte: ParteSetPublica,
  elegidos: Elegidos,
  varianteId: number,
): boolean => {
  const opcion = parte.opciones.find((candidata) => candidata.varianteId === varianteId);

  return Boolean(opcion?.hayStock) && (elegidos[parte.id] ?? []).length < parte.cantidad;
};

/**
 * @description Suma una unidad de una opción. Se pueden repetir opciones. Si no
 * se puede sumar (sin stock, fuera de la parte o parte llena), devuelve lo mismo.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte donde se elige.
 * @param varianteId Opción a sumar.
 * @returns Lo elegido, actualizado sin modificar lo recibido.
 */
export const sumarOpcion = (
  partes: ParteSetPublica[],
  elegidos: Elegidos,
  parteId: number,
  varianteId: number,
): Elegidos => {
  const parte = partes.find(({ id }) => id === parteId);

  if (!parte || !puedeSumarOpcion(parte, elegidos, varianteId)) return elegidos;

  return { ...elegidos, [parteId]: [...(elegidos[parteId] ?? []), varianteId] };
};

/**
 * @description Quita una unidad de una opción, si estaba elegida.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte donde se elige.
 * @param varianteId Opción a restar.
 * @returns Lo elegido, actualizado sin modificar lo recibido.
 */
export const restarOpcion = (elegidos: Elegidos, parteId: number, varianteId: number): Elegidos => {
  const actuales = elegidos[parteId] ?? [];
  const posicion = actuales.lastIndexOf(varianteId);

  if (posicion === -1) return elegidos;

  return { ...elegidos, [parteId]: actuales.filter((_, indice) => indice !== posicion) };
};

/**
 * @description Indica si el set está completo: tiene partes, y cada una tiene
 * exactamente su cantidad de elegidos, todos de su lista y con stock. Compara
 * por igualdad: ni de más ni de menos. Es solo experiencia de usuario; la API
 * valida igual la elección al cotizar.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @returns true si se puede agregar al carrito.
 */
export const eleccionCompleta = (partes: ParteSetPublica[], elegidos: Elegidos): boolean =>
  partes.length > 0 &&
  partes.every((parte) => {
    const lista = elegidos[parte.id] ?? [];

    return (
      parte.opciones.length > 0 &&
      lista.length === parte.cantidad &&
      lista.every((id) => parte.opciones.some((opcion) => opcion.varianteId === id && opcion.hayStock))
    );
  });

/**
 * @description Convierte lo elegido en las `elecciones` que viajan al carrito y
 * a la API: una entrada por parte, normalizada.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @returns Las elecciones normalizadas.
 */
export const construirElecciones = (partes: ParteSetPublica[], elegidos: Elegidos): EleccionSet[] =>
  normalizarElecciones(
    partes.map(({ id }) => ({ parteId: id, componentes: elegidos[id] ?? [] })),
  );

/** Desde cuántas opciones en una parte aparece el buscador (con más de este número). */
export const UMBRAL_BUSCADOR = 10;

/** Un elegido del resumen: una opción de una parte, con cuántas veces se eligió. */
export type ElegidoResumen = { varianteId: number; nombre: string; cantidad: number };

/**
 * @description Nombre con el que se muestra una opción: "Lavanda (100 g)".
 * @param opcion Opción de una parte.
 * @returns El nombre, para renderizar como texto.
 */
export const nombreOpcion = ({ producto, variante }: OpcionSetPublica): string =>
  `${producto} (${variante})`;

/**
 * @description Indica si una parte lleva buscador: cuando tiene más de
 * UMBRAL_BUSCADOR opciones.
 * @param parte Parte del set.
 * @returns true si hay que mostrar el buscador.
 */
export const hayBuscador = (parte: ParteSetPublica): boolean =>
  parte.opciones.length > UMBRAL_BUSCADOR;

/**
 * @description Deja las opciones con stock primero y las sin stock al final,
 * respetando el orden original dentro de cada grupo.
 * @param opciones Opciones de una parte.
 * @returns Una lista nueva, ordenada.
 */
export const ordenarOpciones = (opciones: OpcionSetPublica[]): OpcionSetPublica[] => [
  ...opciones.filter(({ hayStock }) => hayStock),
  ...opciones.filter(({ hayStock }) => !hayStock),
];

/**
 * @description Pasa un texto a minúsculas y sin tildes, para comparar sin
 * distinguir "Rosa" de "rósa".
 * @param texto Texto a normalizar.
 * @returns El texto normalizado y sin espacios en los bordes.
 */
const normalizarTexto = (texto: string): string =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/**
 * @description Filtra las opciones por nombre, en el navegador y sin llamar a
 * la API. No distingue mayúsculas ni tildes. Un texto vacío no filtra.
 * @param opciones Opciones de una parte.
 * @param texto Lo que escribió la clienta.
 * @returns Las opciones cuyo nombre contiene el texto, en el mismo orden.
 */
export const filtrarOpciones = (
  opciones: OpcionSetPublica[],
  texto: string,
): OpcionSetPublica[] => {
  const buscado = normalizarTexto(texto);

  if (!buscado) return opciones;

  return opciones.filter((opcion) => normalizarTexto(nombreOpcion(opcion)).includes(buscado));
};

/**
 * @description Resume lo elegido en una parte: una entrada por opción, con
 * cuántas veces se eligió. Sale de lo elegido, no de lo que muestre el
 * buscador: filtrar la lista no saca nada del resumen.
 * @param parte Parte del set.
 * @param elegidos Lo elegido hasta ahora.
 * @returns Los elegidos agrupados, en el orden de las opciones de la parte.
 */
export const resumenDeParte = (parte: ParteSetPublica, elegidos: Elegidos): ElegidoResumen[] =>
  parte.opciones.flatMap((opcion) => {
    const cantidad = contarElegida(elegidos, parte.id, opcion.varianteId);

    return cantidad > 0 ? [{ varianteId: opcion.varianteId, nombre: nombreOpcion(opcion), cantidad }] : [];
  });

/**
 * @description Quita todas las unidades de una opción en una parte.
 * @param elegidos Lo elegido hasta ahora.
 * @param parteId Parte donde se elige.
 * @param varianteId Opción a quitar.
 * @returns Lo elegido, actualizado sin modificar lo recibido.
 */
export const quitarTodas = (elegidos: Elegidos, parteId: number, varianteId: number): Elegidos => {
  const actuales = elegidos[parteId] ?? [];

  if (!actuales.includes(varianteId)) return elegidos;

  return { ...elegidos, [parteId]: actuales.filter((id) => id !== varianteId) };
};

/**
 * @description Nombre accesible de la × del resumen. Dice cuántas unidades
 * quita: "Quitar las 2 Lavanda (100 g) de Jabones", o "Quitar Lavanda (100 g)
 * de Jabones" si es una sola.
 * @param parteNombre Nombre de la parte.
 * @param nombre Nombre de la opción.
 * @param cantidad Unidades elegidas.
 * @returns El texto para `aria-label`.
 */
export const textoQuitarTodas = (parteNombre: string, nombre: string, cantidad: number): string =>
  cantidad > 1
    ? `Quitar las ${cantidad} ${nombre} de ${parteNombre}`
    : `Quitar ${nombre} de ${parteNombre}`;

/**
 * @description Cuenta lo elegido y lo que pide el set en total, para "Elegiste
 * X de N". Es una cuenta de la clienta, no de stock.
 * @param partes Partes del set.
 * @param elegidos Lo elegido hasta ahora.
 * @returns Elegidos (sin pasar de lo que pide cada parte) y requeridos.
 */
export const contarTotales = (
  partes: ParteSetPublica[],
  elegidos: Elegidos,
): { elegidos: number; requeridos: number } => ({
  elegidos: partes.reduce(
    (total, parte) => total + Math.min((elegidos[parte.id] ?? []).length, parte.cantidad),
    0,
  ),
  requeridos: partes.reduce((total, parte) => total + parte.cantidad, 0),
});

/**
 * Cuenta de Cloudinary de Velua. Es pública (aparece en la URL de cada foto);
 * no es un secreto.
 */
export const CUENTA_CLOUDINARY = "acjqa9li";

/** Lado de la miniatura de una opción: 48 px en pantalla, pedida al doble para 2x. */
export const LADO_MINIATURA = 48;

/**
 * @description La miniatura de una opción de un set, **solo si la foto es de la
 * cuenta de Cloudinary de Velua** (claude/diseno-fotos-opciones-set.md, D6 y
 * condición 1 del mentor). Se valida el origen con `new URL`, no un prefijo de
 * texto: protocolo `https:`, host exactamente `res.cloudinary.com` y la ruta de la
 * cuenta. Una URL de otro sitio sería un pedido a un tercero con la IP de la clienta
 * (un píxel de seguimiento): no se muestra, aunque la CSP también la frene.
 * @param opcion La opción del set.
 * @returns La URL de la miniatura cuadrada (96 px), o null si no hay foto o no es de Velua.
 */
export const miniaturaDeOpcion = ({ imagen }: OpcionSetPublica): string | null => {
  if (!imagen) return null;

  let url: URL;
  try {
    url = new URL(imagen.url);
  } catch {
    return null;
  }

  const esDeVelua =
    url.protocol === "https:" &&
    url.hostname === "res.cloudinary.com" &&
    url.port === "" &&
    url.username === "" &&
    url.password === "" &&
    url.pathname.startsWith(`/${CUENTA_CLOUDINARY}/image/upload/`);

  return esDeVelua ? urlCloudinaryCuadrada(url.href, LADO_MINIATURA * 2) : null;
};
