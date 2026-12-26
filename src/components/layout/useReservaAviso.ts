import { useEffect, type RefObject } from "react";

import { VARIABLE_ALTO_AVISO, valorAltoAviso } from "./AvisoPrivacidad.utils";

/**
 * @description Mide la barra del aviso y publica su alto en la variable CSS
 * `--alto-aviso-privacidad`, que el layout usa para reservar ese lugar abajo y
 * la barra de un set para ubicarse encima. Se actualiza si la barra cambia de
 * alto (rotar el teléfono, texto más grande) y vuelve a 0 al desmontarse.
 * @param ref La barra a medir.
 * @returns Nada.
 */
export function useReservaAviso(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const elemento = ref.current;
    const raiz = document.documentElement;

    if (!elemento) return;

    const publicar = () => raiz.style.setProperty(VARIABLE_ALTO_AVISO, valorAltoAviso(elemento.offsetHeight));

    publicar();

    const observador = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publicar);

    observador?.observe(elemento);

    return () => {
      observador?.disconnect();
      raiz.style.removeProperty(VARIABLE_ALTO_AVISO);
    };
  }, [ref]);
}
