import { ErrorApi } from "@/lib/apiFetch";
import type { OpcionesCotizacion } from "@/lib/api/cotizacion.api";
import type { AvisoCotizacion, Cotizacion } from "@/types";
import { armarLinea, claveLinea, esEleccionValida } from "./carrito.utils";
import type { ItemCarrito } from "./types";

/**
 * @description Convierte las líneas de una cotización en un carrito. La API
 * quita lo que no se puede vender y baja las cantidades que pasaban el stock o
 * el tope, así que esto es lo que realmente se puede comprar.
 * @param cotizacion Respuesta de `/cotizar`.
 * @returns El carrito con solo ids, cantidades y elecciones, nunca precios. Las
 * elecciones son las normalizadas que devuelve la API, si tienen la forma esperada.
 */
export const itemsDeCotizacion = (cotizacion: Cotizacion): ItemCarrito[] =>
  cotizacion.items.map(({ varianteId, cantidad, elecciones }) =>
    armarLinea(varianteId, cantidad, esEleccionValida(elecciones) ? elecciones : undefined),
  );

/**
 * @description Indica si un carrito es exactamente lo que devolvió una
 * cotización: las mismas variantes con las mismas cantidades, sin importar el
 * orden. Sirve para no volver a cotizar lo que ya está cotizado.
 * @param items Carrito actual.
 * @param cotizacion Última cotización recibida, o null si todavía no hay.
 * @returns true si no hace falta cotizar de nuevo.
 */
export const coincideConCotizacion = (
  items: ItemCarrito[],
  cotizacion: Cotizacion | null,
): boolean => {
  if (!cotizacion || items.length !== cotizacion.items.length) return false;

  const cotizadas = new Map(cotizacion.items.map((linea) => [claveLinea(linea), linea.cantidad]));

  return items.every((item) => cotizadas.get(claveLinea(item)) === item.cantidad);
};

/**
 * @description Lo que viaja a `/cotizar` además del carrito: las opciones **tal
 * como las armó la pantalla**, sin normalizar. Con el Correo, el objeto de
 * `correoParaCotizar`, que tiene las claves exactas que exige la API (a
 * domicilio `tipo, provincia, cp`; a sucursal `tipo, provincia, sucursal`).
 *
 * No es la clave: `claveCotizacion` normaliza (completa con null, ordena) para
 * comparar, y una clave de más en el Correo la API la rechaza con 400. Por eso
 * se envía esto y la clave se usa solo para comparar (error del 28/12: se
 * enviaba `JSON.parse(clave)`, con `sucursal: null` en un envío a domicilio).
 * Es texto para que el efecto que cotiza dependa de un valor estable.
 * @param opciones Zona o Correo, y medio de pago.
 * @returns Las opciones serializadas, para `JSON.parse` en el momento de enviar.
 */
export const cuerpoCotizacion = (opciones: OpcionesCotizacion = {}): string => JSON.stringify(opciones);

/**
 * @description Identifica con qué zona, envío por Correo y medio de pago se
 * cotizó. **Solo para comparar, nunca para enviar** (ver `cuerpoCotizacion`). Dos cotizaciones del mismo carrito con distinto envío son distintas:
 * el envío cambia el total. Sirve para saber si lo cotizado sigue valiendo.
 * @param opciones Zona o Correo y medio de pago, o nada para el carrito.
 * @returns Una cadena estable: las mismas opciones dan siempre la misma clave.
 */
export const claveCotizacion = (opciones: OpcionesCotizacion = {}): string => {
  const { correo } = opciones;

  return JSON.stringify({
    zonaEnvioId: opciones.zonaEnvioId ?? null,
    correo: correo
      ? { tipo: correo.tipo, provincia: correo.provincia, cp: correo.cp ?? null, sucursal: correo.sucursal ?? null }
      : null,
    medioPago: opciones.medioPago ?? null,
  });
};

/**
 * @description Dice si la cotización guardada vale para lo elegido ahora: se
 * cotizó con la misma clave y el Correo no respondió ENVIO_NO_DISPONIBLE para
 * ella. Con ese error la cotización anterior, aunque tenga la misma clave, ya
 * no vale: el envío no se puede cotizar y el total que quedó es viejo.
 * @param claveCotizada Clave con la que se guardó la última cotización buena, o null.
 * @param clave Clave de lo elegido ahora.
 * @param claveConErrorEnvio Clave para la que el Correo respondió ENVIO_NO_DISPONIBLE, o null.
 * @returns true si la cotización guardada vale.
 */
export const cotizacionAlDia = (
  claveCotizada: string | null,
  clave: string,
  claveConErrorEnvio: string | null,
): boolean => claveCotizada === clave && claveConErrorEnvio !== clave;

/**
 * @description Decide si lo que la clienta ve está confirmado por la API: el
 * carrito es exactamente lo que devolvió la última cotización (mismas
 * variantes y mismas cantidades) y no hay una cotización en curso. Mientras no
 * lo esté, no se puede seguir al checkout ni mostrar el subtotal como vigente.
 * @param items Carrito actual.
 * @param cotizacion Última cotización recibida, o null si todavía no hay.
 * @param cargando true si hay una cotización en curso.
 * @returns true si el carrito está confirmado.
 */
export const carritoConfirmado = (
  items: ItemCarrito[],
  cotizacion: Cotizacion | null,
  cargando: boolean,
): boolean => !cargando && coincideConCotizacion(items, cotizacion);

/**
 * @description Mensaje que se precarga en WhatsApp cuando la clienta quiere
 * más unidades que el tope por compra. Nombra el producto.
 * @param producto Nombre del producto, si la API lo mandó.
 * @returns El texto del mensaje.
 */
export const mensajeMasUnidades = (producto?: string): string =>
  producto?.trim()
    ? `Hola, quiero comprar más unidades de ${producto.trim()}.`
    : "Hola, quiero comprar más unidades de un producto.";

/** Qué pasó al cotizar el carrito. */
export type ResultadoCotizacion =
  /** El carrito cambió mientras tanto: esta respuesta no vale y no se toca nada. */
  | { tipo: "obsoleta" }
  /** La API respondió. `items` es el carrito corregido, solo si respondió con avisos que lo cambian. */
  | { tipo: "cotizado"; cotizacion: Cotizacion; avisos: AvisoCotizacion[]; items: ItemCarrito[] | null }
  /** Ninguno de los productos se puede vender. */
  | { tipo: "sin_items_validos" }
  /** Falló la red o la API respondió un error: el carrito queda como estaba. */
  | { tipo: "error"; codigo: string; motivo?: string };

/**
 * @description Cotiza un carrito y decide qué hacer con la respuesta, sin
 * tocar ningún estado. Una respuesta que llega después de que la petición se
 * canceló nunca se aplica, aunque haya alcanzado a resolverse. El carrito solo
 * se corrige cuando la API responde con avisos y las líneas cotizadas son
 * distintas de las enviadas; un error de red o un 500 no lo modifican.
 * @param items Carrito que se envía.
 * @param cotizar Función que llama a `/cotizar`.
 * @param signal Señal de cancelación: se aborta cuando el carrito cambia o la pantalla se cierra.
 * @returns El resultado, para que el hook lo aplique.
 */
export const resolverCotizacion = async (
  items: ItemCarrito[],
  cotizar: (items: ItemCarrito[], signal: AbortSignal) => Promise<Cotizacion>,
  signal: AbortSignal,
): Promise<ResultadoCotizacion> => {
  try {
    const cotizacion = await cotizar(items, signal);

    if (signal.aborted) return { tipo: "obsoleta" };

    const corregir = cotizacion.avisos.length > 0 && !coincideConCotizacion(items, cotizacion);

    return {
      tipo: "cotizado",
      cotizacion,
      avisos: cotizacion.avisos,
      items: corregir ? itemsDeCotizacion(cotizacion) : null,
    };
  } catch (error) {
    if (signal.aborted) return { tipo: "obsoleta" };

    const codigo = error instanceof ErrorApi ? error.codigo : "ERROR_DESCONOCIDO";

    if (codigo === "CARRITO_SIN_ITEMS_VALIDOS") return { tipo: "sin_items_validos" };

    // Solo se conserva el motivo, un código de la API: nunca su texto.
    const motivo = error instanceof ErrorApi ? error.details?.motivo : undefined;

    return motivo ? { tipo: "error", codigo, motivo } : { tipo: "error", codigo };
  }
};
