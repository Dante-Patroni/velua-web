import { renderToStaticMarkup } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { ProductoListado } from "@/types";

import { Buscar } from "./Buscar";
import type { ResultadoBusqueda } from "./Buscar.action";

const producto = {
  id: 7,
  nombre: "Amande Sereine",
  slug: "amande-sereine",
  descripcionCorta: "Leche de almendras y lavanda.",
  categoria: { id: 1, padreId: null, nombre: "L’Essence Botanique", slug: "essence-botanique" },
  imagen: null,
  precioDesde: "8500.00",
  precioAnteriorDesde: null,
  hayStock: true,
  destacado: false,
  disponibleDesde: null,
  proximamente: false,
  diasRestantes: null,
} as unknown as ProductoListado;

/** Renderiza la página con lo que dejaría el loader, sin red. */
const renderizar = async (resultado: ResultadoBusqueda) => {
  const rutas = [{ path: "/buscar", Component: Buscar, loader: () => resultado }];
  const manejador = createStaticHandler(rutas);
  const contexto = await manejador.query(new Request("http://localhost/buscar"));

  if (contexto instanceof Response) throw new Error("redirección inesperada");

  const router = createStaticRouter(manejador.dataRoutes, contexto);

  // hydrate={false}: sin el <script> de hidratación que agrega el router en el
  // servidor (la tienda es una SPA y no lo usa), así cualquier <script> en el HTML
  // sería de la página.
  return renderToStaticMarkup(
    <StaticRouterProvider router={router} context={contexto} hydrate={false} />,
  );
};

/** Escapa un texto para usarlo literal dentro de una RegExp. */
const escaparRegExp = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const vacio = (q: string): ResultadoBusqueda => ({ q, datos: [], meta: { pagina: 1, limite: 12, total: 0 } });

describe("Buscar", () => {
  it("sin búsqueda muestra solo el buscador, sin resultados", async () => {
    const html = await renderizar(vacio(""));

    expect(html).toContain("<title>Buscar · Veluá</title>");
    expect(html).toContain('role="search"');
    expect(html).not.toContain("Resultados para");
    expect(html).not.toContain("Sin resultados");
  });

  it("con resultados muestra la búsqueda, la cantidad y los productos", async () => {
    const html = await renderizar({ q: "lavanda", datos: [producto], meta: { pagina: 1, limite: 12, total: 1 } });

    expect(html).toContain("Resultados para «lavanda»");
    expect(html).toContain("1 producto");
    expect(html).toContain("Amande Sereine");
  });

  it("sin resultados muestra un aviso con la búsqueda", async () => {
    const html = await renderizar(vacio("vainilla"));

    expect(html).toContain("Sin resultados");
    expect(html).toContain("No encontramos productos para «vainilla»");
  });

  it("el buscador conserva lo buscado y limita el largo como la API", async () => {
    const html = await renderizar(vacio("lavanda"));

    expect(html).toContain('value="lavanda"');
    expect(html).toContain('maxLength="80"');
  });

  describe("lo buscado viene de la URL: se muestra solo como texto", () => {
    it.each([
      ["<script>alert(1)</script>", "&lt;script&gt;alert(1)&lt;/script&gt;", /<script/i],
      ["<b>hola</b>", "&lt;b&gt;hola&lt;/b&gt;", /<b>hola/i],
      ['"><img src=x onerror=alert(1)>', "&quot;&gt;&lt;img src=x onerror=alert(1)&gt;", /<img src=x/i],
    ])("%s queda escapado en el título, el encabezado, el aviso y el campo", async (q, escapado, etiquetaReal) => {
      const html = await renderizar(vacio(q));

      expect(html).not.toMatch(etiquetaReal);
      // Cada zona por separado: si una dejara de mostrar q, o lo mostrara sin
      // escapar, falla su aserción.
      expect(html).toContain(`<title>Resultados para «${escapado}» · Veluá</title>`);
      expect(html).toMatch(new RegExp(`<h1[^>]*>Resultados para «${escaparRegExp(escapado)}»</h1>`));
      expect(html).toContain(`No encontramos productos para «${escapado}»`);
      expect(html).toContain(`value="${escapado}"`);
    });
  });
});
