import type { ValorPrivacidad } from "@/privacidad/usePrivacidad";

/** Variable CSS con el alto de la barra del aviso. Vale 0px cuando no está (ver index.css). */
export const VARIABLE_ALTO_AVISO = "--alto-aviso-privacidad";

/** Atributo que marca la barra del aviso, para pruebas y reglas de CSS. */
export const ATRIBUTO_AVISO_PRIVACIDAD = "data-aviso-privacidad";

/**
 * Reserva abajo, en todas las pantallas, el alto de la barra del aviso mientras
 * está a la vista. Así el pie y el botón de pagar nunca quedan debajo de ella.
 */
export const CLASE_RESERVA_AVISO = `pb-[var(${VARIABLE_ALTO_AVISO})]`;

/**
 * @description Convierte el alto medido de la barra en el valor de la variable CSS.
 * Redondea hacia arriba para no dejar una franja de un píxel tapada.
 * @param alto Alto en píxeles. Un valor inválido o negativo se toma como 0.
 * @returns El valor, por ejemplo «96px».
 */
export const valorAltoAviso = (alto: number): string =>
  `${Number.isFinite(alto) && alto > 0 ? Math.ceil(alto) : 0}px`;

/** Clases de Rechazar y Aceptar: las mismas para los dos, sin ninguno destacado. */
export const CLASE_OPCION_PRIVACIDAD = "min-w-28 flex-1 md:flex-none";

/**
 * @description Texto que dice qué eligió la clienta, para el botón del pie.
 * @param eleccion La elección vigente: true acepta, false rechaza, null sin elegir.
 * @returns «Hoy: aceptado», «Hoy: rechazado» o «Hoy: sin elegir».
 */
export const textoEleccionActual = (
  eleccion: ValorPrivacidad["eleccion"],
): string => {
  if (eleccion === null) return "Hoy: sin elegir";

  return eleccion ? "Hoy: aceptado" : "Hoy: rechazado";
};
