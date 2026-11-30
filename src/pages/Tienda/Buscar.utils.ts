/**
 * Largo máximo de una búsqueda. Es el mismo límite que valida la API en
 * `GET /productos?q=` (velua-api): con más, la API responde 400.
 */
export const LARGO_MAXIMO_BUSQUEDA = 80;

/**
 * @description Normaliza el texto buscado tal como llega en la URL: sin espacios
 * en los extremos, con los espacios repetidos reducidos a uno y recortado al
 * largo que acepta la API. Una URL armada a mano puede traer cualquier cosa:
 * acá solo se ajusta la forma; el contenido se muestra siempre como texto.
 *
 * El recorte cuenta caracteres (`Array.from`), no unidades UTF-16 (`slice`): así
 * un emoji en el límite no queda partido, y el largo coincide con cómo cuenta la
 * API (`isLength` de express-validator cuenta un par sustituto como uno).
 * @param valor Valor del parámetro `q`, o null si no vino.
 * @returns La búsqueda normalizada, o "" si no hay nada que buscar.
 */
export const busquedaDesdeUrl = (valor: string | null): string =>
  Array.from((valor ?? "").trim().replace(/\s+/g, " "))
    .slice(0, LARGO_MAXIMO_BUSQUEDA)
    .join("")
    .trim();
