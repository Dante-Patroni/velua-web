import { useCallback, useMemo, useState, type ReactNode } from "react";

import { guardarConsentimiento, leerEleccionVigente } from "./consentimiento";
import { alElegir, alReabrir, avisoVisibleEn, type EstadoPrivacidad } from "./privacidad.utils";
import { PrivacidadContext } from "./usePrivacidad";

/**
 * @description Estado de la elección de privacidad de la tienda. Lee lo guardado
 * al montar y lo escribe al elegir. El panel no lo usa.
 * @param props Los hijos que acceden a la elección.
 * @returns El proveedor del contexto.
 */
export function PrivacidadProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoPrivacidad>(() => ({
    eleccion: leerEleccionVigente()?.marketing ?? null,
    reabierto: false,
  }));

  const elegir = useCallback((marketing: boolean) => {
    guardarConsentimiento(marketing);
    setEstado(alElegir(marketing));
  }, []);

  const reabrirAviso = useCallback(() => setEstado(alReabrir), []);

  const valor = useMemo(
    () => ({ eleccion: estado.eleccion, avisoVisible: avisoVisibleEn(estado), elegir, reabrirAviso }),
    [estado, elegir, reabrirAviso],
  );

  return <PrivacidadContext.Provider value={valor}>{children}</PrivacidadContext.Provider>;
}
