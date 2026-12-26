import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PrivacidadProvider } from "@/privacidad/PrivacidadProvider";
import { AvisoPrivacidad } from "./AvisoPrivacidad";

/**
 * Vitest corre sin navegador (no hay jsdom), así que no se puede hacer clic de
 * verdad. Lo más cercano: se renderiza el aviso dentro del PrivacidadProvider real
 * y se toma el `onClick` que el aviso le pone a cada botón, que es el que
 * dispararía el clic. Ese `onClick` llama al `elegir` del proveedor, que escribe
 * en el almacén (falso, acá).
 */
const botonesDelAviso = (): Record<string, () => void> => {
  const botones: Record<string, () => void> = {};

  const recorrer = (nodo: ReactNode) => {
    Children.forEach(nodo, (hijo) => {
      if (!isValidElement(hijo)) return;

      const { children, onClick } = (hijo as ReactElement<{ children?: ReactNode; onClick?: () => void }>).props;

      if (typeof onClick === "function" && typeof children === "string") botones[children] = onClick;

      recorrer(children);

      // AvisoPrivacidad devuelve la barra como componente: se la despliega para llegar a sus botones.
      if (typeof hijo.type === "function" && hijo.type.name === "BarraPrivacidad") {
        recorrer((hijo.type as (props: unknown) => ReactNode)(hijo.props));
      }
    });
  };

  // Se llama al componente dentro del render del proveedor, que es donde tiene su contexto.
  const Capturar = () => {
    recorrer(AvisoPrivacidad());

    return null;
  };

  renderToStaticMarkup(
    <MemoryRouter>
      <PrivacidadProvider>
        <Capturar />
      </PrivacidadProvider>
    </MemoryRouter>,
  );

  return botones;
};

describe("AvisoPrivacidad: lo que guarda cada botón", () => {
  const setItem = vi.fn();

  const almacenFalso = () => {
    setItem.mockReset();
    vi.stubGlobal("localStorage", { getItem: () => null, setItem });
  };

  afterEach(() => vi.unstubAllGlobals());

  it("tiene los dos botones", () => {
    almacenFalso();

    expect(Object.keys(botonesDelAviso()).sort()).toEqual(["No, gracias", "Sí, acepto"]);
  });

  it("«No, gracias» guarda { marketing: false, version: '2' }", () => {
    almacenFalso();

    botonesDelAviso()["No, gracias"]();

    expect(setItem).toHaveBeenCalledTimes(1);
    expect(setItem.mock.calls[0][0]).toBe("velua.consentimiento.v1");
    expect(JSON.parse(setItem.mock.calls[0][1])).toEqual({ marketing: false, version: "2" });
  });

  it("«Sí, acepto» guarda { marketing: true, version: '2' }", () => {
    almacenFalso();

    botonesDelAviso()["Sí, acepto"]();

    expect(setItem).toHaveBeenCalledTimes(1);
    expect(setItem.mock.calls[0][0]).toBe("velua.consentimiento.v1");
    expect(JSON.parse(setItem.mock.calls[0][1])).toEqual({ marketing: true, version: "2" });
  });
});
