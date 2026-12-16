import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { AuthProvider } from "@/auth/AuthContext";
import type { ProductoAdmin, ProductoAdminFila, RolUsuario } from "@/types";

import { Producto } from "./Producto";
import { Productos } from "./Productos";

const variante = (id: number, activa: boolean) => ({
  id,
  nombre: `Presentación ${id}`,
  sku: null,
  precio: "8500.00",
  precioAnterior: null,
  stock: 5,
  activa,
  pesoGramos: 120,
});

const producto = (activo: boolean) =>
  ({
    id: 12,
    nombre: "Jabón de prueba",
    slug: "jabon-de-prueba",
    activo,
    destacado: false,
    categoria: { id: 1, nombre: "Colección" },
    variantes: [variante(1, true), variante(2, false)],
    imagenes: [],
  }) as unknown as ProductoAdmin;

/** Dibuja una pantalla del panel con los datos del loader y la sesión del rol. */
const dibujar = (Pantalla: () => React.ReactNode, datos: unknown, rol: RolUsuario) => {
  const usuario = { id: 1, nombre: "Prueba", email: "prueba@example.com", rol, permisos: [] };
  const router = createMemoryRouter(
    [
      {
        id: "pantalla",
        path: "/",
        loader: () => datos,
        element: (
          <AuthProvider usuario={usuario}>
            <Pantalla />
          </AuthProvider>
        ),
      },
    ],
    { hydrationData: { loaderData: { pantalla: datos } } },
  );

  return renderToStaticMarkup(<RouterProvider router={router} />);
};

const ficha = (rol: RolUsuario, activo = true) =>
  dibujar(Producto, { producto: producto(activo), categorias: [] }, rol);

/** La etiqueta `input` que tiene ese id. */
const input = (html: string, id: string) =>
  html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0] ?? "";

const boton = (texto: string) => new RegExp(`<button[^>]*>${texto}</button>`);

describe("ficha de producto según el rol", () => {
  it("el admin edita precio, precio anterior y peso", () => {
    const html = ficha("admin");

    for (const campo of ["precio", "precioAnterior", "pesoGramos"]) {
      expect(input(html, campo), campo).toContain(`name="${campo}"`);
      expect(input(html, campo), campo).not.toContain("readOnly");
      expect(html).toContain(`name="original.${campo}"`);
    }
    expect(input(html, "pesoGramos")).toContain('min="1" max="5000"');
    expect(html).toContain("Pesá el producto armado, con su envoltorio.");
  });

  it("el operador los ve de solo lectura y sin nombre, así no viajan", () => {
    const html = ficha("operador");

    for (const campo of ["precio", "precioAnterior", "pesoGramos"]) {
      expect(input(html, campo), campo).toContain("readOnly");
      expect(input(html, campo), campo).not.toContain("name=");
      expect(html).not.toContain(`name="original.${campo}"`);
    }
    for (const campo of ["nombre", "sku", "stock"]) {
      expect(html).toContain(`name="original.${campo}"`);
    }
  });

  it("el operador puede desactivar pero no activar ni agregar presentaciones", () => {
    const html = ficha("operador");

    expect(html).toMatch(boton("Desactivar"));
    expect(html).not.toMatch(boton("Activar"));
    expect(html).toMatch(boton("Despublicar"));
    expect(ficha("operador", false)).not.toMatch(boton("Publicar"));
    expect(html).not.toContain("Agregar otra presentación");
  });

  it("el admin tiene todo", () => {
    const html = ficha("admin", false);

    expect(html).toMatch(boton("Activar"));
    expect(html).toMatch(boton("Publicar"));
    expect(html).toContain("Agregar otra presentación");
  });
});

describe("listado de productos según el rol", () => {
  const fila = {
    id: 12,
    nombre: "Jabón de prueba",
    activo: false,
    categoria: null,
    precioDesde: "8500.00",
    stockTotal: 5,
    cantidadVariantes: 1,
    cantidadImagenes: 1,
  } as unknown as ProductoAdminFila;

  const listado = (rol: RolUsuario) =>
    dibujar(Productos, { listado: { datos: [fila], meta: { total: 1 } }, categorias: [], filtros: {} }, rol);

  it("el admin puede agregar y publicar", () => {
    const html = listado("admin");

    expect(html).toContain('href="/admin/productos/nuevo"');
    expect(html).toContain('name="activo" value="true"');
  });

  it("el operador no ve «Agregar producto» ni un botón para publicar", () => {
    const html = listado("operador");

    expect(html).not.toContain('href="/admin/productos/nuevo"');
    expect(html).not.toContain('name="activo"');
    expect(html).toContain("Despublicado");
  });
});
