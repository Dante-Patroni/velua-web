import type { ValorPrivacidad } from "@/privacidad/usePrivacidad";

/** Clases de Rechazar y Aceptar: las mismas para los dos, sin ninguno destacado. */
export const CLASE_OPCION_PRIVACIDAD = "min-w-32";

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
