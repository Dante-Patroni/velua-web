/// <reference types="node" />
import { createHash } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AvisoPrivacidad } from "@/components/layout/AvisoPrivacidad";
import { Informacion } from "@/pages/Legales/Informacion";
import { PrivacidadProvider } from "./PrivacidadProvider";
import { CLAVE_CONSENTIMIENTO, VERSION_PRIVACIDAD } from "./consentimiento";

/**
 * Huella SHA-256 del texto de las dos capas de cada versión de privacidad: la
 * capa 1 (el aviso) y la capa 2 (la sección «Privacidad» de /informacion).
 * La clave es la versión. Una versión publicada no se toca: si el texto cambia,
 * se agrega una versión nueva con su huella.
 */
const HUELLAS: Record<string, string> = {
  "2": "1ae764982157fa4eaeabd5f8795b8638d9abf55b00eb6e2eb02039248a391260",
};

const AVISO_CAMBIO =
  "El texto de privacidad cambió: es una versión nueva. Subí VERSION_PRIVACIDAD, agregá su huella " +
  "y registrá el texto en velua-api docs/privacidad/versiones.md y en VERSIONES_PRIVACIDAD.";

/** Los cierres de estos elementos separan texto: se dejan como un espacio. */
const CIERRE_DE_BLOQUE = /<\/(?:p|div|section|article|h[1-6]|li|ul|button|header|footer)>|<br\s*\/?>/g;

/** Texto visible de un fragmento de HTML: sin marcado, con espacios normalizados. */
const textoDe = (html: string): string =>
  html
    .replace(CIERRE_DE_BLOQUE, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const enRouter = (ui: React.ReactElement) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PrivacidadProvider>{ui}</PrivacidadProvider>
    </MemoryRouter>,
  );

/** Capa 1: el aviso, tal como lo ve quien todavía no eligió. */
const capa1 = (): string => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });

  return textoDe(enRouter(<AvisoPrivacidad />));
};

/** Capa 2: la sección «Privacidad» de /informacion, de su título al final de la sección. */
const capa2 = (): string => {
  const html = enRouter(<Informacion />);
  const desde = html.indexOf('<section id="privacidad"');
  const hasta = html.indexOf("</section>", desde);

  if (desde < 0 || hasta < 0) throw new Error("No se encontró la sección Privacidad en /informacion");

  return textoDe(html.slice(desde, hasta + "</section>".length));
};

const huella = (): string =>
  createHash("sha256").update(`${capa1()}\n${capa2()}`, "utf8").digest("hex");

afterEach(() => vi.unstubAllGlobals());

describe("huellas del texto de privacidad por versión", () => {
  it("la clave de la elección sigue siendo la misma", () => {
    expect(CLAVE_CONSENTIMIENTO).toBe("velua.consentimiento.v1");
  });

  it("la versión vigente tiene su huella", () => {
    expect(Object.keys(HUELLAS), `Falta la huella de la versión ${VERSION_PRIVACIDAD}. ${AVISO_CAMBIO}`).toContain(
      VERSION_PRIVACIDAD,
    );
  });

  it("el texto de las dos capas coincide con la huella de la versión vigente", () => {
    expect(huella(), `Huella actual: ${huella()}. ${AVISO_CAMBIO}`).toBe(HUELLAS[VERSION_PRIVACIDAD]);
  });

  it("la capa 1 es exactamente el texto registrado", () => {
    expect(capa1()).toBe(
      "Tu privacidad nos importa 💚 " +
        "Queremos mejorar nuestra tienda y saber si nuestros anuncios llegan a las personas interesadas en nuestros productos. " +
        "Si aceptás, compartiremos con Facebook e Instagram información sobre tus compras para medir el resultado de nuestros anuncios. Podés comprar igualmente si preferís no aceptar. " +
        "No, gracias Sí, acepto Más información sobre el uso de tus datos",
    );
  });

  it("las dos capas tienen texto", () => {
    expect(capa1().length).toBeGreaterThan(200);
    expect(capa2().length).toBeGreaterThan(1000);
  });
});
