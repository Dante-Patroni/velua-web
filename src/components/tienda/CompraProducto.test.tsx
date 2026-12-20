import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CarritoProvider } from "@/carrito/CarritoContext";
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
        { varianteId: 12, producto: "Lavanda", variante: "100 g", hayStock: true },
        { varianteId: 18, producto: "Rosa", variante: "100 g", hayStock: false },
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
