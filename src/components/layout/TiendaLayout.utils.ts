/** Atributo que marca la barra fija de un set. El layout lo busca para reservarle lugar. */
export const ATRIBUTO_BARRA_SET = "data-barra-set";

/**
 * Reserva abajo, solo en el teléfono y solo si la página tiene una barra fija de
 * set: el alto de la barra más la zona segura del dispositivo más el alto del aviso
 * de privacidad si está a la vista (la barra del set se apoya encima de él). Así el pie
 * termina por encima de la barra y no queda tapado. Sin barra, no cambia nada.
 */
export const CLASE_RESERVA_BARRA_SET =
  "max-md:has-[[data-barra-set]]:pb-[calc(var(--alto-barra-set)_+_env(safe-area-inset-bottom)_+_var(--alto-aviso-privacidad))]";
