/** Clave de la elección en localStorage. Con versión, por si cambia la forma. */
export const CLAVE_CONSENTIMIENTO = "velua.consentimiento.v1";

/** Versión de los textos de privacidad. Si cambia el texto, cambia esta constante. */
export const VERSION_PRIVACIDAD = "1";

/** Lo que se guarda: la elección y la versión del texto que se vio. Nada más. */
export type Consentimiento = { marketing: boolean; version: string };

/** Las únicas claves que puede tener lo guardado. */
const CLAVES: readonly string[] = ["marketing", "version"];

/** Lo mínimo de Storage que se usa. Permite probar sin navegador. */
type Almacen = Pick<Storage, "getItem" | "setItem">;

/**
 * @description Devuelve el localStorage del navegador, o null si no está
 * disponible (modo privado, cookies bloqueadas o tests).
 * @returns El almacén, o null.
 */
const almacenPorDefecto = (): Almacen | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/**
 * @description Convierte lo guardado en una elección válida. Falla cerrado:
 * cualquier cosa que no sea un objeto con exactamente `marketing` (booleano) y
 * `version` (texto) da null.
 * @param crudo Texto leído del almacén.
 * @returns La elección, o null si no sirve.
 */
export const interpretarConsentimiento = (
  crudo: string | null,
): Consentimiento | null => {
  if (!crudo) return null;

  let datos: unknown;

  try {
    datos = JSON.parse(crudo);
  } catch {
    return null;
  }

  if (typeof datos !== "object" || datos === null || Array.isArray(datos))
    return null;

  const claves = Object.keys(datos);

  if (
    claves.length !== CLAVES.length ||
    !claves.every((clave) => CLAVES.includes(clave))
  )
    return null;

  const { marketing, version } = datos as Record<string, unknown>;

  if (typeof marketing !== "boolean" || typeof version !== "string")
    return null;

  return { marketing, version };
};

/**
 * @description Lee la elección guardada. Nunca lanza.
 * @param almacen Dónde leer. Por defecto, localStorage.
 * @returns La elección con su versión, o null si no hay o no es válida.
 */
export const leerConsentimiento = (
  almacen: Almacen | null = almacenPorDefecto(),
): Consentimiento | null => {
  if (!almacen) return null;

  try {
    return interpretarConsentimiento(almacen.getItem(CLAVE_CONSENTIMIENTO));
  } catch {
    return null;
  }
};

/**
 * @description Lee la elección que corresponde a la versión vigente del texto.
 * Una elección de otra versión cuenta como «sin elección»: el aviso vuelve a aparecer.
 * @param almacen Dónde leer. Por defecto, localStorage.
 * @returns La elección vigente, o null si no hay.
 */
export const leerEleccionVigente = (
  almacen: Almacen | null = almacenPorDefecto(),
): Consentimiento | null => {
  const eleccion = leerConsentimiento(almacen);

  return eleccion && eleccion.version === VERSION_PRIVACIDAD ? eleccion : null;
};

/**
 * @description Dice si la clienta aceptó, con la versión vigente del texto.
 * Sin elección, con rechazo, con versión vieja o con el almacén roto da false:
 * «no contestó» nunca se toma como aceptar.
 * @param almacen Dónde leer. Por defecto, localStorage.
 * @returns true solo si hay una aceptación de la versión vigente.
 */
export const consentimientoVigente = (
  almacen: Almacen | null = almacenPorDefecto(),
): boolean => leerEleccionVigente(almacen)?.marketing === true;

/**
 * @description Guarda la elección con la versión vigente. Nunca lanza: si el
 * almacén falla, la elección vale solo durante la visita.
 * @param marketing true si aceptó, false si rechazó.
 * @param almacen Dónde escribir. Por defecto, localStorage.
 */
export const guardarConsentimiento = (
  marketing: boolean,
  almacen: Almacen | null = almacenPorDefecto(),
): void => {
  if (!almacen) return;

  const eleccion: Consentimiento = { marketing, version: VERSION_PRIVACIDAD };

  try {
    almacen.setItem(CLAVE_CONSENTIMIENTO, JSON.stringify(eleccion));
  } catch {
    // Sin espacio o sin permiso: el aviso volverá en la próxima visita.
  }
};
