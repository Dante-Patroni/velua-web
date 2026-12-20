/// <reference types="node" />
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { TiendaLayout } from "./TiendaLayout";
import { ATRIBUTO_BARRA_SET, CLASE_RESERVA_BARRA_SET } from "./TiendaLayout.utils";

const renderizar = async () => {
  const rutas = [
    {
      path: "/",
      Component: TiendaLayout,
      loader: () => ({ categorias: [] }),
      children: [{ index: true, Component: () => <p>contenido</p> }],
    },
  ];
  const manejador = createStaticHandler(rutas);
  const contexto = await manejador.query(new Request("http://localhost/"));

  if (contexto instanceof Response) throw new Error("redirección inesperada");

  const router = createStaticRouter(manejador.dataRoutes, contexto);

  return renderToStaticMarkup(<StaticRouterProvider router={router} context={contexto} />);
};

describe("reserva de lugar para la barra fija de un set", () => {
  it("el layout reserva abajo el alto de la barra más la zona segura, solo en el teléfono", async () => {
    const html = await renderizar();

    expect(html).toContain(CLASE_RESERVA_BARRA_SET);
    expect(CLASE_RESERVA_BARRA_SET).toMatch(/^max-md:/);
    expect(CLASE_RESERVA_BARRA_SET).toContain("var(--alto-barra-set)");
    expect(CLASE_RESERVA_BARRA_SET).toContain("env(safe-area-inset-bottom)");
  });

  it("la reserva solo se activa si la página tiene la barra", () => {
    expect(CLASE_RESERVA_BARRA_SET).toContain(`has-[[${ATRIBUTO_BARRA_SET}]]`);
  });

  it("el alto de la barra se define una sola vez, en index.css", () => {
    // Vitest deja vacío todo `.css` importado, aun con ?raw: se lee el archivo.
    const indexCss = readFileSync(new URL("../../index.css", import.meta.url), "utf-8");

    expect(indexCss).toMatch(/--alto-barra-set:\s*[\d.]+rem/);
  });

  it("con la barra, lo que recibe el foco no queda debajo de ella (scroll-padding), solo en el teléfono", () => {
    const indexCss = readFileSync(new URL("../../index.css", import.meta.url), "utf-8");
    const regla =
      /@media \(width < 48rem\) \{\s*html:has\(\[data-barra-set\]\) \{\s*scroll-padding-bottom:\s*calc\(var\(--alto-barra-set\) \+ env\(safe-area-inset-bottom\)\);\s*\}\s*\}/;

    expect(indexCss).toMatch(regla);
    // El mismo atributo que marca la barra: si cambia, la regla dejaría de aplicarse.
    expect(ATRIBUTO_BARRA_SET).toBe("data-barra-set");
  });
});
