import type { AvisoEnvio, CotizacionEnvioEntrada } from "@/types";

import type { LineaVenta } from "./VentaNueva.utils";

/** CP argentino de 4 números, como lo exige la API. */
const CP_VALIDO = /^\d{4}$/;

/**
 * @description Arma lo que se le pide a la API para cotizar el envío: solo qué
 * productos, cuántos, el CP y si lleva un set. Nunca un peso ni una caja: eso lo
 * calcula la API con lo cargado en cada producto.
 * @param lineas Líneas de la venta.
 * @param cp CP tal como está escrito en el formulario.
 * @param llevaSet true si la venta lleva un set (se cotiza con la caja grande).
 * @returns La entrada, o null si todavía no hay productos o el CP no tiene 4 números.
 */
export const entradaCotizacionCorreo = (
  lineas: readonly LineaVenta[],
  cp: string,
  llevaSet: boolean,
): CotizacionEnvioEntrada | null => {
  const cpLimpio = cp.trim();
  if (lineas.length === 0 || !CP_VALIDO.test(cpLimpio)) return null;

  return {
    items: lineas.map(({ varianteId, cantidad }) => ({ varianteId, cantidad })),
    cp: cpLimpio,
    cajaMinimaGrande: llevaSet,
  };
};

/**
 * Por qué no se pudo cotizar, en palabras de la dueña. El motivo viene de la API y
 * puede ser uno nuevo (o un HTTP_ con el código): lo que no está acá cae al mensaje
 * genérico. Nunca se muestra el código crudo.
 */
const MENSAJES_MOTIVO: Record<string, string> = {
  DESHABILITADO: "La cotización con el Correo todavía no está activada.",
  PESO_INVALIDO: "Falta cargar el peso de algún producto (abajo te digo cuál).",
  NO_ENTRA:
    "No entra en ninguna caja: dividí el envío o cotizalo en el portal.",
  EXCEDE_LIMITES:
    "El paquete supera el peso o las medidas que acepta el Correo.",
  SIN_TARIFA: "El Correo no devolvió el precio del Clásico para ese CP.",
  CREDENCIAL_RECHAZADA:
    "El Correo rechazó la credencial. Avisale a Dante; mientras tanto, cotizalo en el portal.",
  TIMEOUT: "El Correo no respondió a tiempo. Probá de nuevo en un rato.",
  RED: "No se pudo hablar con el Correo. Probá de nuevo en un rato.",
};

const MENSAJE_MOTIVO_GENERICO =
  "No se pudo cotizar con el Correo. Cotizalo en el portal.";

/**
 * @description Mensaje para un motivo de «no se pudo cotizar».
 * @param motivo Código que mandó la API, o null.
 * @returns El texto para la dueña.
 */
export const mensajeMotivoCorreo = (motivo: string | null): string =>
  motivo !== null && Object.hasOwn(MENSAJES_MOTIVO, motivo)
    ? MENSAJES_MOTIVO[motivo]
    : MENSAJE_MOTIVO_GENERICO;

/** Avisos por producto. Tipado con el contrato: un código nuevo obliga a agregarlo. */
const MENSAJES_AVISO: Record<
  AvisoEnvio["codigo"] & string,
  (nombre: string) => string
> = {
  SIN_PESO: (nombre) =>
    `${nombre}: no tiene el peso cargado. Cargalo en el producto.`,
  NO_SE_VENDE: (nombre) =>
    `${nombre}: no está a la venta. La venta lo va a rechazar.`,
};

/**
 * @description Mensaje para un aviso de la cotización, con el nombre del producto
 * tal como se ve en la venta.
 * @param aviso Aviso de la API.
 * @param etiquetas Nombre de cada variante en la venta.
 * @returns El texto, o un genérico si el código es desconocido.
 */
export const mensajeAvisoCorreo = (
  aviso: AvisoEnvio,
  etiquetas: Readonly<Record<number, string>>,
): string => {
  const nombre =
    aviso.varianteId !== undefined && Object.hasOwn(etiquetas, aviso.varianteId)
      ? etiquetas[aviso.varianteId]
      : "Un producto";
  const codigo = aviso.codigo;

  return codigo !== undefined && Object.hasOwn(MENSAJES_AVISO, codigo)
    ? MENSAJES_AVISO[codigo](nombre)
    : `${nombre}: revisalo antes de cotizar.`;
};

/** Nombre de cada caja, para mostrar. */
export const NOMBRES_CAJA: Record<string, string> = {
  chica: "Caja chica",
  grande: "Caja grande",
};
