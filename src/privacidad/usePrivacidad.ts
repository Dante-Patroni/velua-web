import { createContext, useContext } from "react";

/** Lo que el aviso y el pie comparten sobre la elección de privacidad. */
export type ValorPrivacidad = {
  /** Elección de la versión vigente: true acepta, false rechaza, null sin elegir. */
  eleccion: boolean | null;
  /** Si el aviso está a la vista: sin elección, o reabierto desde el pie. */
  avisoVisible: boolean;
  elegir: (marketing: boolean) => void;
  reabrirAviso: () => void;
};

export const PrivacidadContext = createContext<ValorPrivacidad | null>(null);

/**
 * @description Devuelve la elección de privacidad y sus operaciones dentro de la tienda.
 * @returns El estado y las funciones para elegir o reabrir el aviso.
 * @throws Si se usa fuera de PrivacidadProvider, es decir, fuera de la tienda.
 */
export function usePrivacidad(): ValorPrivacidad {
  const valor = useContext(PrivacidadContext);

  if (!valor) {
    throw new Error(
      "usePrivacidad debe utilizarse dentro de PrivacidadProvider",
    );
  }

  return valor;
}
