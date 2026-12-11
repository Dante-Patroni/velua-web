import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { ENLACES_LEGALES } from "@/lib/mappings";

import { Informacion } from "./Informacion";

const html = renderToStaticMarkup(
  <MemoryRouter>
    <Informacion />
  </MemoryRouter>,
);

describe("página de información", () => {
  it("tiene las cuatro secciones comerciales y la de privacidad con su ancla", () => {
    for (const titulo of ["Quién vende", "Cómo se compra", "Botón de arrepentimiento", "Reclamos", "Privacidad"]) {
      expect(html).toContain(`>${titulo}</h2>`);
    }
    expect(html).toContain('<section id="privacidad"');
  });

  it("enlaza al botón de arrepentimiento y al contacto, y los enlaces externos no filtran el origen", () => {
    expect(html).toContain('href="/arrepentimiento"');
    expect(html).toContain('href="mailto:veluanature@gmail.com"');
    expect(html).toMatch(/<a href="https:\/\/autogestion\.produccion\.gob\.ar\/consumidores"[^>]*rel="noopener noreferrer"/);
  });
});

describe("enlaces legales del pie", () => {
  it("Términos lleva a /informacion y Privacidad a su ancla", () => {
    const rutas = Object.fromEntries(ENLACES_LEGALES.map(({ texto, ruta }) => [texto, ruta]));

    expect(rutas["Términos y condiciones"]).toBe("/informacion");
    expect(rutas["Política de privacidad"]).toBe("/informacion#privacidad");
    expect(ENLACES_LEGALES[0].ruta).toBe("/arrepentimiento");
  });
});
