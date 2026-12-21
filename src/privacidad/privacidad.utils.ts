/** Lo que el aviso necesita saber: qué eligió y si se reabrió desde el pie. */
export type EstadoPrivacidad = { eleccion: boolean | null; reabierto: boolean };

/**
 * @description Estado después de elegir: queda la elección y el aviso se oculta.
 * @param marketing true si aceptó, false si rechazó.
 * @returns El estado nuevo.
 */
export const alElegir = (marketing: boolean): EstadoPrivacidad => ({ eleccion: marketing, reabierto: false });

/**
 * @description Estado después de tocar «Preferencias de privacidad»: la elección
 * actual se conserva y el aviso vuelve a mostrarse.
 * @param estado Estado actual.
 * @returns El estado nuevo.
 */
export const alReabrir = (estado: EstadoPrivacidad): EstadoPrivacidad => ({ ...estado, reabierto: true });

/**
 * @description Dice si el aviso está a la vista: sin elección, o reabierto.
 * Cerrar sin contestar no existe, así que «no contestó» nunca queda como aceptar.
 * @param estado Estado actual.
 * @returns true si el aviso se muestra.
 */
export const avisoVisibleEn = ({ eleccion, reabierto }: EstadoPrivacidad): boolean => eleccion === null || reabierto;
