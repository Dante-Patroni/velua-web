import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CarritoProvider } from "@/carrito/CarritoContext";
import { ATRIBUTO_BARRA_SET } from "@/components/layout/TiendaLayout.utils";
import type { Variante } from "@/types";
import { CompraProducto } from "./CompraProducto";

const set: Variante = {
  id: 40,
  nombre: "Set",
  precio: "9000.00",
  precioAnterior: null,
  sku: null,
  hayStock: true,
  esSet: true,
  partes: [
    {
      id: 7,
      nombre: "Jabones",
      cantidad: 2,
      opciones: [
        { varianteId: 12, producto: "Lavanda", variante: "100 g", hayStock: true, imagen: null },
        { varianteId: 18, producto: "Rosa", variante: "100 g", hayStock: false, imagen: null },
      ],
    },
  ],
};

const renderizar = (variante: Variante) =>
  renderToStaticMarkup(
    <CarritoProvider>
      <CompraProducto
        nombre="Set Navidad"
        variantes={[variante]}
        proximamente={false}
        disponibleDesde={null}
        diasRestantes={null}
      />
    </CarritoProvider>,
  );

/** true si la etiqueta tiene el atributo `disabled` (no la clase `disabled:...` de Tailwind). */
const estaDeshabilitado = (etiqueta: string) => /\sdisabled(=|\s|>)/.test(etiqueta);

/** La etiqueta de apertura del botón "Agregar al carrito", o "" si no está. */
const botonAgregar = (html: string) => {
  const trozo = html.split("<button").find((parte) => parte.includes("Agregar al carrito"));

  return trozo ? `<button${trozo.slice(0, trozo.indexOf(">") + 1)}` : "";
};

describe("CompraProducto con un set", () => {
  it("muestra un selector por parte y deja el botón deshabilitado con la elección incompleta", () => {
    const html = renderizar(set);

    expect(html).toContain("Jabones: elegí 2");
    expect(html).toContain("Lavanda (100 g)");
    expect(botonAgregar(html)).not.toBe("");
    expect(estaDeshabilitado(botonAgregar(html))).toBe(true);
  });

  it("muestra deshabilitada, no oculta, una opción sin stock", () => {
    const html = renderizar(set);

    expect(html).toContain("Rosa (100 g)");
    expect(html).toContain("sin stock");
  });

  it("no muestra ningún número de stock", () => {
    expect(renderizar(set)).not.toMatch(/quedan|unidades disponibles/i);
  });

  it("una parte sin opciones deja el set en Sin stock", () => {
    const html = renderizar({ ...set, hayStock: false, partes: [{ ...set.partes[0]!, opciones: [] }] });

    expect(html).toContain("Sin stock");
    expect(html).not.toContain("Agregar al carrito");
  });

  it("un producto común no muestra selector y el botón está habilitado", () => {
    const html = renderizar({ ...set, id: 1, nombre: "100 g", esSet: false, partes: [] });

    expect(html).not.toContain("elegí");
    expect(botonAgregar(html)).not.toBe("");
    expect(estaDeshabilitado(botonAgregar(html))).toBe(false);
  });

  it("escapa el HTML de un nombre de parte", () => {
    const html = renderizar({ ...set, partes: [{ ...set.partes[0]!, nombre: "<img src=x onerror=alert(1)>" }] });

    expect(html).not.toContain("<img src=x onerror=");
  });
});

describe("CompraProducto con un set de muchas opciones", () => {
  const opciones = Array.from({ length: 30 }, (_, i) => ({
    varianteId: i + 1,
    producto: `Jabón ${String(i + 1).padStart(2, "0")}`,
    variante: "100 g",
    hayStock: i !== 1 && i !== 5,
    imagen: null,
  }));
  const grande: Variante = { ...set, partes: [{ id: 7, nombre: "Jabones", cantidad: 4, opciones }] };

  it("muestra el buscador y avisa de forma accesible", () => {
    const html = renderizar(grande);

    expect(html).toContain('type="search"');
    expect(html).toContain("Buscar en Jabones");
    // Los avisos de la parte y de la barra se anuncian con aria-live="polite".
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Elegiste 0 de 4");
  });

  it("no muestra el buscador con 10 opciones o menos", () => {
    expect(renderizar(set)).not.toContain('type="search"');
  });

  it("deja las opciones sin stock al final", () => {
    const html = renderizar(grande);

    expect(html.indexOf("Jabón 30 (100 g)")).toBeLessThan(html.indexOf("Jabón 02 (100 g)"));
    expect(html.indexOf("Jabón 02 (100 g)")).toBeLessThan(html.indexOf("Jabón 06 (100 g)"));
    expect(html.indexOf("Jabón 29 (100 g)")).toBeLessThan(html.indexOf("Jabón 06 (100 g)"));
  });

  it("usa dos columnas en la computadora", () => {
    expect(renderizar(grande)).toContain("md:grid-cols-2");
  });

  it("tiene un solo botón de agregar, en una barra fija en el teléfono con la zona segura", () => {
    const html = renderizar(grande);

    expect(html.match(/Agregar al carrito/g)).toHaveLength(1);
    expect(html).toContain("max-md:fixed");
    expect(html).toContain("max-md:bottom-[var(--alto-aviso-privacidad)]");
    expect(html).toContain("env(safe-area-inset-bottom)");
  });

  it("la barra dice 'Elegiste X de N' solo en el teléfono y el botón sigue deshabilitado", () => {
    const html = renderizar(grande);

    expect(html).toMatch(/md:hidden[^>]*>Elegiste 0 de 4/);
    expect(estaDeshabilitado(botonAgregar(html))).toBe(true);
  });

  it("la barra lleva la marca que el layout usa para reservarle lugar, y mide lo mismo", () => {
    const html = renderizar(grande);

    expect(html).toContain(`${ATRIBUTO_BARRA_SET}=""`);
    expect(html).toContain("max-md:min-h-[calc(var(--alto-barra-set)_+_env(safe-area-inset-bottom))]");
    // El lugar lo reserva el layout, no un espaciador dentro del bloque de compra.
    expect(html).not.toContain("h-24");
  });

  it("un producto común no lleva barra fija ni la marca", () => {
    const html = renderizar({ ...set, id: 1, nombre: "100 g", esSet: false, partes: [] });

    expect(html).not.toContain(ATRIBUTO_BARRA_SET);
    expect(html).not.toContain("max-md:fixed");
    expect(html).not.toContain("Elegiste");
  });

  it("no muestra ningún número de stock", () => {
    expect(renderizar(grande)).not.toMatch(/quedan|unidades disponibles|en stock/i);
  });
});


describe("miniaturas de las opciones", () => {
  const FOTO = "https://res.cloudinary.com/acjqa9li/image/upload/v1/velua/productos/lavanda.png";
  const conFotos: Variante = {
    ...set,
    partes: [
      {
        id: 7,
        nombre: "Jabones",
        cantidad: 2,
        opciones: [
          { varianteId: 12, producto: "Lavanda", variante: "100 g", hayStock: true, imagen: { url: FOTO, alt: "Lavanda" } },
          { varianteId: 15, producto: "Coco", variante: "100 g", hayStock: true, imagen: null },
          {
            varianteId: 18,
            producto: "Rosa",
            variante: "100 g",
            hayStock: true,
            imagen: { url: "https://otro-sitio.com/pixel.gif", alt: "Rosa" },
          },
        ],
      },
    ],
  };

  it("la foto de Velua sale chica, diferida y decorativa; sin foto o de otro sitio, el cuadrado vacío", () => {
    const html = renderizar(conFotos);
    const imagenes = html.match(/<img[^>]*>/g) ?? [];

    expect(imagenes).toHaveLength(1);
    expect(imagenes[0]).toContain("c_fill,w_96,h_96");
    expect(imagenes[0]).toContain('loading="lazy"');
    expect(imagenes[0]).toContain('alt=""');
    expect(imagenes[0]).toContain('width="48"');
    expect(html).not.toContain("otro-sitio.com");
    expect(html.match(/size-12 shrink-0 rounded-lg bg-crema-calida/g)).toHaveLength(2);
  });
});
