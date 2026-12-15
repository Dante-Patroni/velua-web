import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { desplazarAlAncla } from "./ScrollAlAncla.utils";

/**
 * @description Lleva la página al ancla de la URL (`#devoluciones`) cuando la
 * clienta entra directo por el enlace. En una navegación interna lo hace
 * ScrollRestoration; en la carga inicial no. Espera al siguiente cuadro porque
 * esa restauración se aplica después de los efectos y lo pisaría.
 * @returns Nada: solo produce el efecto.
 */
export function ScrollAlAncla() {
  const { hash } = useLocation();

  useEffect(() => {
    const cuadro = requestAnimationFrame(() => desplazarAlAncla(hash, document));
    return () => cancelAnimationFrame(cuadro);
  }, [hash]);

  return null;
}
