import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { AuthProvider } from "@/auth/AuthContext";
import type { Combo, RolUsuario } from "@/types";
import type { DatosSet } from "./Set.action";
import { ConfigurarSet } from "./Set";

const comboSet = (cambios: Partial<Combo> = {}): Combo => ({
  varianteId: 40,
  esSet: true,
  disponible: true,
  partes: [
    {
      id: 7,
      nombre: "Jabones",
      cantidad: 2,
      opciones: [
        {
          varianteId: 12,
          producto: "Lavanda",
          variante: "100 g",
          stock: 4,
          vendible: true,
        },
        {
          varianteId: 13,
          producto: "Coco",
          variante: "100 g",
          stock: 0,
          vendible: false,
        },
      ],
    },
  ],
  ofrecidaPor: [],
  avisos: [],
  ...cambios,
});

const datos = (combo: Combo): DatosSet =>
  ({
    producto: { id: 1, nombre: "Set Navidad", variantes: [], imagenes: [] },
    variante: {
      id: 40,
      nombre: "Set",
      precio: "9000.00",
      stock: 0,
      activa: true,
    },
    combo,
    categorias: [],
  }) as unknown as DatosSet;

const dibujar = (d: DatosSet, rol: RolUsuario) => {
  const usuario = {
    id: 1,
    nombre: "Prueba",
    email: "prueba@example.com",
    rol,
    permisos: [],
  };
  const router = createMemoryRouter(
    [
      {
        id: "pantalla",
        path: "/",
        loader: () => d,
        element: (
          <AuthProvider usuario={usuario}>
            <ConfigurarSet />
          </AuthProvider>
        ),
      },
    ],
    { hydrationData: { loaderData: { pantalla: d } } },
  );
  return renderToStaticMarkup(<RouterProvider router={router} />);
};

describe("pantalla del set", () => {
  it("el admin ve el editor, guardar y dejar de ser set", () => {
    const html = dibujar(datos(comboSet()), "admin");

    expect(html).toContain("Guardar el set");
    expect(html).toContain("Dejar de ser set");
    expect(html).toContain('name="partes"');
  });

  it("W1: el operador ve la configuración, sin ningún control de edición", () => {
    const html = dibujar(datos(comboSet()), "operador");

    expect(html).toContain("Lavanda (100 g)");
    expect(html).not.toContain("Guardar el set");
    expect(html).not.toContain("Dejar de ser set");
    expect(html).not.toContain("Convertir en set");
    expect(html).not.toContain('name="partes"');
  });

  it("marca la opción que no se vende y muestra el stock (es el panel)", () => {
    const html = dibujar(datos(comboSet()), "admin");

    expect(html).toContain("no se vende");
    expect(html).toContain("stock 4");
  });

  it("dice si se puede armar, y los avisos de cada parte en palabras", () => {
    const html = dibujar(
      datos(
        comboSet({
          disponible: false,
          avisos: [{ parteId: 7, codigo: "PARTE_SIN_STOCK_SUFICIENTE" }],
        }),
      ),
      "admin",
    );

    expect(html).toContain("no se puede armar");
    expect(html).toContain(
      "Jabones: Entre lo que se vende no hay stock suficiente",
    );
  });

  it("una presentación común ofrece convertirla, sin el editor ni dejar de ser set", () => {
    const html = dibujar(
      datos(comboSet({ esSet: false, disponible: false, partes: [] })),
      "admin",
    );

    expect(html).toContain("Convertir en set");
    expect(html).not.toContain("Guardar el set");
    expect(html).not.toContain("Dejar de ser set");
  });

  it("C12: si es opción de otro set, lo explica y no ofrece convertirla", () => {
    const html = dibujar(
      datos(
        comboSet({
          esSet: false,
          partes: [],
          ofrecidaPor: [
            { varianteId: 50, producto: "Set Verano", variante: "Set" },
          ],
        }),
      ),
      "admin",
    );

    expect(html).toContain("Set Verano (Set)");
    expect(html).not.toContain("Convertir en set");
  });

  it("W3: un nombre con HTML se muestra como texto", () => {
    const conHtml = comboSet();
    conHtml.partes[0].opciones[0].producto = '<img src=x onerror="alert(1)">';
    const html = dibujar(datos(conHtml), "admin");

    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x");
  });
});
