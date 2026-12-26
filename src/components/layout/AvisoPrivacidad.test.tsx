/// <reference types="node" />
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CLAVE_CONSENTIMIENTO } from "@/privacidad/consentimiento";
import { PrivacidadProvider } from "@/privacidad/PrivacidadProvider";
import { PrivacidadContext, type ValorPrivacidad } from "@/privacidad/usePrivacidad";
import { AvisoPrivacidad } from "./AvisoPrivacidad";
import { ATRIBUTO_AVISO_PRIVACIDAD, textoEleccionActual } from "./AvisoPrivacidad.utils";
import { PieTienda } from "./PieTienda";

const guardado = (valor: string | null) =>
  vi.stubGlobal("localStorage", {
    getItem: (clave: string) => (clave === CLAVE_CONSENTIMIENTO ? valor : null),
    setItem: () => {},
  });

const conProveedor = (ui: React.ReactElement) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PrivacidadProvider>{ui}</PrivacidadProvider>
    </MemoryRouter>,
  );

const conValor = (valor: ValorPrivacidad, ui: React.ReactElement) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PrivacidadContext.Provider value={valor}>{ui}</PrivacidadContext.Provider>
    </MemoryRouter>,
  );

afterEach(() => vi.unstubAllGlobals());

describe("AvisoPrivacidad", () => {
  it("aparece sin elección, con el texto v2 exacto y los dos botones", () => {
    guardado(null);
    const html = conProveedor(<AvisoPrivacidad />);

    expect(html).toContain('aria-label="Aviso de privacidad"');
    expect(html).toContain("Tu privacidad nos importa 💚");
    expect(html).toContain(
      "Queremos mejorar nuestra tienda y saber si nuestros anuncios llegan a las personas interesadas en nuestros productos.",
    );
    expect(html).toContain(
      "Si aceptás, compartiremos con Facebook e Instagram información sobre tus compras para medir el resultado de nuestros anuncios. Podés comprar igualmente si preferís no aceptar.",
    );
    expect(html).toContain(">No, gracias<");
    expect(html).toContain(">Sí, acepto<");
    expect(html).toContain(">Más información sobre el uso de tus datos<");
    expect(html).toContain('href="/informacion#privacidad"');
    expect(html).not.toContain("Meta");
  });

  it("aparece con una elección de una versión vieja, incluida la 1", () => {
    for (const version of ["0", "1"]) {
      guardado(JSON.stringify({ marketing: true, version }));

      expect(conProveedor(<AvisoPrivacidad />)).toContain("Aviso de privacidad");
    }
  });

  it.each([true, false])("no aparece con una elección vigente (marketing: %s)", (marketing) => {
    guardado(JSON.stringify({ marketing, version: "2" }));

    expect(conProveedor(<AvisoPrivacidad />)).toBe("");
  });

  it("«No, gracias» y «Sí, acepto» son el mismo componente con las mismas clases, sin ninguno destacado", () => {
    guardado(null);
    const html = conProveedor(<AvisoPrivacidad />);
    const botones = [...html.matchAll(/<button([^>]*)>(No, gracias|Sí, acepto)<\/button>/g)];

    expect(botones).toHaveLength(2);

    const clases = botones.map(([, atributos]) => /class="([^"]*)"/.exec(atributos)?.[1]);

    expect(clases[0]).toBeTruthy();
    expect(clases[0]).toBe(clases[1]);
    expect(botones.map(([, , texto]) => texto)).toEqual(["No, gracias", "Sí, acepto"]);
  });

  it("es una barra fija en la base, sin fondo oscuro ni modal, sin cierre y sin robar el foco", () => {
    guardado(null);
    const html = conProveedor(<AvisoPrivacidad />);

    expect(html).toMatch(/<section[^>]*class="[^"]*\bfixed\b[^"]*\binset-x-0\b[^"]*\bbottom-0\b/);
    expect(html).toContain(`${ATRIBUTO_AVISO_PRIVACIDAD}=""`);
    expect(html).not.toMatch(/Cerrar|×|aria-label="Cerrar/);
    expect(html).not.toMatch(/inset-0|bg-tinta\/|backdrop/);
    expect(html).not.toContain("autofocus");
    // Los botones traen tabindex="0" (se llega con Tab); nada con -1 ni positivo: no se atrapa el foco.
    expect(html).not.toMatch(/tabindex="(-\d+|[1-9]\d*)"/);
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("aria-modal");
    expect(html).not.toMatch(/type="checkbox"|checked/);
  });

  it("deja la zona segura del dispositivo debajo de los botones", () => {
    guardado(null);

    expect(conProveedor(<AvisoPrivacidad />)).toContain("pb-[env(safe-area-inset-bottom)]");
  });

  it("solo se monta en la tienda: el panel no lo usa", () => {
    const admin = readFileSync("src/components/layout/AdminLayout.tsx", "utf8");
    const tienda = readFileSync("src/components/layout/TiendaLayout.tsx", "utf8");

    expect(admin).not.toMatch(/AvisoPrivacidad|PrivacidadProvider/);
    expect(tienda).toContain("<AvisoPrivacidad />");
    expect(tienda).toContain("<PrivacidadProvider>");
  });
});

describe("Preferencias de privacidad en el pie", () => {
  it("muestra el botón con la elección actual en texto", () => {
    expect(textoEleccionActual(null)).toBe("Hoy: sin elegir");
    expect(textoEleccionActual(true)).toBe("Hoy: aceptado");
    expect(textoEleccionActual(false)).toBe("Hoy: rechazado");

    guardado(JSON.stringify({ marketing: false, version: "2" }));
    const html = conProveedor(<PieTienda categorias={[]} />);

    expect(html).toContain("Preferencias de privacidad (Hoy: rechazado)");
  });

  it("es un botón, no un enlace, y no depende de la elección para estar", () => {
    const valor: ValorPrivacidad = { eleccion: true, avisoVisible: false, elegir: vi.fn(), reabrirAviso: vi.fn() };
    const html = conValor(valor, <PieTienda categorias={[]} />);

    expect(html).toContain("Preferencias de privacidad (Hoy: aceptado)");
    expect(html).toMatch(/<button type="button"[^>]*>Preferencias de privacidad/);
  });
});
