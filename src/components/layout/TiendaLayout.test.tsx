/// <reference types="node" />
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { TiendaLayout } from "./TiendaLayout";
import { ATRIBUTO_AVISO_PRIVACIDAD, CLASE_RESERVA_AVISO, VARIABLE_ALTO_AVISO } from "./AvisoPrivacidad.utils";
import { ATRIBUTO_BARRA_SET, CLASE_RESERVA_BARRA_SET } from "./TiendaLayout.utils";
import { OFERTAS_TIENDA } from "@/lib/mappings";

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
      /@media \(width < 48rem\) \{\s*html:has\(\[data-barra-set\]\) \{\s*scroll-padding-bottom:\s*calc\(\s*var\(--alto-barra-set\) \+ env\(safe-area-inset-bottom\) \+ var\(--alto-aviso-privacidad\)\s*\);\s*\}\s*\}/;

    expect(indexCss).toMatch(regla);
    // El mismo atributo que marca la barra: si cambia, la regla dejaría de aplicarse.
    expect(ATRIBUTO_BARRA_SET).toBe("data-barra-set");
  });
});

describe("el aviso de privacidad como barra fija", () => {
  const indexCss = () => readFileSync(new URL("../../index.css", import.meta.url), "utf-8");

  it("el layout reserva abajo el alto del aviso, en todas las pantallas", async () => {
    const html = await renderizar();

    expect(html).toContain(CLASE_RESERVA_AVISO);
    expect(CLASE_RESERVA_AVISO).toBe(`pb-[var(${VARIABLE_ALTO_AVISO})]`);
    expect(CLASE_RESERVA_AVISO).not.toMatch(/max-md|md:/);
  });

  it("el aviso va primero en el HTML: con Tab se llega a sus botones antes que al menú", async () => {
    const html = await renderizar();
    const aviso = html.indexOf(`${ATRIBUTO_AVISO_PRIVACIDAD}=""`);

    expect(aviso).toBeGreaterThan(-1);
    expect(html.indexOf(">No, gracias<")).toBeGreaterThan(aviso);
    expect(html.indexOf(">Sí, acepto<")).toBeGreaterThan(html.indexOf(">No, gracias<"));
    // Antes que cualquier enlace, botón o campo del encabezado, el menú y el pie.
    const primerFocoDeLaTienda = html.indexOf("<header");

    expect(primerFocoDeLaTienda).toBeGreaterThan(-1);
    expect(html.indexOf(">Sí, acepto<")).toBeLessThan(primerFocoDeLaTienda);
    expect(html.indexOf(">Sí, acepto<")).toBeLessThan(html.indexOf("<footer"));
    expect(html.indexOf(">Sí, acepto<")).toBeLessThan(html.indexOf("<main"));
  });

  it("con la barra de un set, la reserva suma el alto del aviso", () => {
    expect(CLASE_RESERVA_BARRA_SET).toContain(`var(${VARIABLE_ALTO_AVISO})`);
  });

  it("la barra del set se apoya encima del aviso y no debajo", () => {
    const fuente = readFileSync(new URL("../tienda/CompraProducto.tsx", import.meta.url), "utf-8");

    expect(fuente).toContain(`max-md:bottom-[var(${VARIABLE_ALTO_AVISO})]`);
  });

  it("el alto del aviso vale 0px por defecto y el foco no queda debajo de la barra", () => {
    expect(indexCss()).toMatch(/--alto-aviso-privacidad:\s*0px/);
    expect(indexCss()).toMatch(/html\s*\{\s*scroll-padding-bottom:\s*var\(--alto-aviso-privacidad\);\s*\}/);
  });
});

describe("franja de ofertas", () => {
  it("muestra las dos ofertas arriba de todo, antes del logo", async () => {
    const html = await renderizar();
    const inicioOfertas = html.indexOf('aria-label="Ofertas"');

    expect(inicioOfertas).toBeGreaterThan(-1);
    expect(inicioOfertas).toBeLessThan(html.indexOf("<img"));
    for (const oferta of OFERTAS_TIENDA) {
      // React escapa el espacio duro como carácter, no como entidad.
      expect(html).toContain(oferta);
    }
  });

  it("dice exactamente el 10 % de las dos variables de la API (si cambian, cambia esto)", () => {
    expect(OFERTAS_TIENDA).toEqual([
      "10\u00a0% OFF pagando por transferencia",
      "10\u00a0% OFF en efectivo comprando en persona",
      "No se suma a los productos en oferta",
    ]);
  });

  it("dice la condición del servidor: el descuento no se suma a una oferta", () => {
    // velua-api, services/cotizador.js: el descuento del medio se calcula solo sobre
    // lo que no está en oferta. Sacar esta línea es prometer más de lo que se cobra.
    expect(OFERTAS_TIENDA.some((texto) => /no se suma.*oferta/i.test(texto))).toBe(true);
  });
});
