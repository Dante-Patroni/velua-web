/// <reference types="node" />
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CLAVE_CONSENTIMIENTO } from "@/privacidad/consentimiento";
import { PrivacidadProvider } from "@/privacidad/PrivacidadProvider";
import { PrivacidadContext, type ValorPrivacidad } from "@/privacidad/usePrivacidad";
import { AvisoPrivacidad } from "./AvisoPrivacidad";
import { textoEleccionActual } from "./AvisoPrivacidad.utils";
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
  it("aparece sin elección, con el texto v1 y los dos botones", () => {
    guardado(null);
    const html = conProveedor(<AvisoPrivacidad />);

    expect(html).toContain('aria-label="Aviso de privacidad"');
    expect(html).toContain("Tu privacidad.");
    expect(html).toContain("le avisaremos a Meta (Facebook e Instagram)");
    expect(html).toContain("tu mail convertido en un código (hash)");
    expect(html).not.toContain("mail cifrado");
    expect(html).toContain("Si rechazás, comprás igual.");
    expect(html).toContain("Rechazar");
    expect(html).toContain("Aceptar");
    expect(html).toContain('href="/informacion#privacidad"');
  });

  it("aparece con una elección de una versión vieja", () => {
    guardado(JSON.stringify({ marketing: true, version: "0" }));

    expect(conProveedor(<AvisoPrivacidad />)).toContain("Aviso de privacidad");
  });

  it.each([true, false])("no aparece con una elección vigente (marketing: %s)", (marketing) => {
    guardado(JSON.stringify({ marketing, version: "1" }));

    expect(conProveedor(<AvisoPrivacidad />)).toBe("");
  });

  it("Rechazar y Aceptar son el mismo componente con las mismas clases, sin ninguno destacado", () => {
    guardado(null);
    const html = conProveedor(<AvisoPrivacidad />);
    const botones = [...html.matchAll(/<button([^>]*)>(Rechazar|Aceptar)<\/button>/g)];

    expect(botones).toHaveLength(2);

    const clases = botones.map(([, atributos]) => /class="([^"]*)"/.exec(atributos)?.[1]);

    expect(clases[0]).toBeTruthy();
    expect(clases[0]).toBe(clases[1]);
    expect(botones.map(([, , texto]) => texto)).toEqual(["Rechazar", "Aceptar"]);
  });

  it("no tiene botón de cerrar, no es fijo ni flotante y no roba el foco", () => {
    guardado(null);
    const html = conProveedor(<AvisoPrivacidad />);

    expect(html).not.toMatch(/Cerrar|×|aria-label="Cerrar/);
    expect(html).not.toMatch(/\b(fixed|sticky|absolute)\b/);
    expect(html).not.toContain("autofocus");
    expect(html).not.toContain("role=\"dialog\"");
    expect(html).not.toMatch(/type="checkbox"|checked/);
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

    guardado(JSON.stringify({ marketing: false, version: "1" }));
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
