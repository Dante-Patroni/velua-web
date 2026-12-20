import { describe, expect, it } from "vitest";

import {
  CLAVE_CARRITO,
  guardarCarrito,
  interpretarCarrito,
  leerCarrito,
  vaciarCarrito,
} from "@/carrito/carritoStorage";

/**
 * Almacén en memoria con la misma interfaz que localStorage.
 */
const crearAlmacen = (inicial: Record<string, string> = {}) => {
  const datos = new Map(Object.entries(inicial));

  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
    removeItem: (clave: string) => void datos.delete(clave),
    datos,
  };
};

describe("interpretarCarrito", () => {
  it("sin datos devuelve un carrito vacío", () => {
    expect(interpretarCarrito(null)).toEqual([]);
    expect(interpretarCarrito("")).toEqual([]);
  });

  it("con JSON roto devuelve un carrito vacío", () => {
    expect(interpretarCarrito("{no es json")).toEqual([]);
    expect(interpretarCarrito('{"varianteId":1}')).toEqual([]);
  });

  it("descarta la línea entera si trae precios, nombres o imágenes: falla cerrado", () => {
    const viejo = JSON.stringify([
      { varianteId: 3, cantidad: 2, precio: "8500.00", nombre: "Éclat Noir", imagen: "x.jpg" },
      { varianteId: 4, cantidad: 1 },
    ]);

    expect(interpretarCarrito(viejo)).toEqual([{ varianteId: 4, cantidad: 1 }]);
  });

  it("descarta una línea común y una de set con una clave de más", () => {
    const elecciones = [{ parteId: 7, componentes: [12, 15] }];
    const crudo = JSON.stringify([
      { varianteId: 1, cantidad: 1, precio: "1.00" },
      { varianteId: 40, cantidad: 1, elecciones, precio: "1.00" },
      { varianteId: 2, cantidad: 1 },
      { varianteId: 41, cantidad: 1, elecciones },
    ]);

    expect(interpretarCarrito(crudo)).toEqual([
      { varianteId: 2, cantidad: 1 },
      { varianteId: 41, cantidad: 1, elecciones },
    ]);
  });

  it("descarta líneas con ids o cantidades inválidas", () => {
    const sucio = JSON.stringify([
      { varianteId: 1, cantidad: 1 },
      { varianteId: "2", cantidad: 1 },
      { varianteId: 3, cantidad: 0 },
      { varianteId: 4, cantidad: 1.5 },
      null,
      "texto",
    ]);

    expect(interpretarCarrito(sucio)).toEqual([{ varianteId: 1, cantidad: 1 }]);
  });

  it("descarta negativos, NaN, nulos, textos numéricos y enteros que no son seguros", () => {
    const sucio = JSON.stringify([
      { varianteId: 1, cantidad: 1 },
      { varianteId: -2, cantidad: 1 },
      { varianteId: 3, cantidad: -1 },
      { varianteId: null, cantidad: 1 },
      { varianteId: 5, cantidad: "2" },
      { varianteId: 6, cantidad: 1e21 },
      { varianteId: 7 },
      {},
    ]);

    expect(interpretarCarrito(sucio)).toEqual([{ varianteId: 1, cantidad: 1 }]);
  });

  it("si el contenido no es una lista, lo descarta", () => {
    expect(interpretarCarrito(JSON.stringify({ varianteId: 1, cantidad: 1 }))).toEqual([]);
    expect(interpretarCarrito(JSON.stringify("hola"))).toEqual([]);
  });

  it("conserva como máximo 30 líneas, el tope del contrato", () => {
    const muchas = JSON.stringify(
      Array.from({ length: 35 }, (_, i) => ({ varianteId: i + 1, cantidad: 1 })),
    );
    const carrito = interpretarCarrito(muchas);

    expect(carrito).toHaveLength(30);
    expect(carrito[0]).toEqual({ varianteId: 1, cantidad: 1 });
    expect(carrito[29]).toEqual({ varianteId: 30, cantidad: 1 });
  });

  it("exactamente 30 líneas pasan completas", () => {
    const treinta = JSON.stringify(
      Array.from({ length: 30 }, (_, i) => ({ varianteId: i + 1, cantidad: 2 })),
    );

    expect(interpretarCarrito(treinta)).toHaveLength(30);
  });

  it("junta una variante repetida en una sola línea", () => {
    const repetido = JSON.stringify([
      { varianteId: 7, cantidad: 1 },
      { varianteId: 7, cantidad: 2 },
    ]);

    expect(interpretarCarrito(repetido)).toEqual([{ varianteId: 7, cantidad: 3 }]);
  });
});

describe("leerCarrito y guardarCarrito", () => {
  it("lo guardado se rehidrata igual", () => {
    const almacen = crearAlmacen();
    const items = [
      { varianteId: 1, cantidad: 2 },
      { varianteId: 5, cantidad: 1 },
    ];

    guardarCarrito(items, almacen);

    expect(leerCarrito(almacen)).toEqual(items);
  });

  it("guarda solo ids y cantidades aunque reciba más datos", () => {
    const almacen = crearAlmacen();
    const conPrecio = [{ varianteId: 1, cantidad: 2, precio: "8500.00" }];

    guardarCarrito(conPrecio, almacen);

    expect(almacen.datos.get(CLAVE_CARRITO)).toBe('[{"varianteId":1,"cantidad":2}]');
  });

  it("sin almacén disponible lee vacío y no lanza al guardar", () => {
    expect(leerCarrito(null)).toEqual([]);
    expect(() => guardarCarrito([{ varianteId: 1, cantidad: 1 }], null)).not.toThrow();
  });

  it("si el almacén falla, no lanza", () => {
    const roto = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("cuota llena");
      },
      removeItem: () => {
        throw new Error("bloqueado");
      },
    };

    expect(leerCarrito(roto)).toEqual([]);
    expect(() => guardarCarrito([{ varianteId: 1, cantidad: 1 }], roto)).not.toThrow();
    expect(() => vaciarCarrito(roto)).not.toThrow();
  });

  it("guardar un carrito vacío borra la entrada en vez de dejar una lista vacía", () => {
    const almacen = crearAlmacen();
    guardarCarrito([{ varianteId: 1, cantidad: 1 }], almacen);

    guardarCarrito([], almacen);

    expect(almacen.datos.has(CLAVE_CARRITO)).toBe(false);
  });
});

describe("vaciarCarrito", () => {
  it("borra la entrada del almacén: no queda ni siquiera como lista vacía", () => {
    const almacen = crearAlmacen();
    guardarCarrito([{ varianteId: 1, cantidad: 2 }], almacen);

    vaciarCarrito(almacen);

    expect(almacen.getItem(CLAVE_CARRITO)).toBeNull();
    expect(almacen.datos.size).toBe(0);
    expect(leerCarrito(almacen)).toEqual([]);
  });

  it("no toca otras claves del almacén", () => {
    const almacen = crearAlmacen({ otra: "valor" });
    guardarCarrito([{ varianteId: 1, cantidad: 1 }], almacen);

    vaciarCarrito(almacen);

    expect(almacen.datos.get("otra")).toBe("valor");
  });

  it("con el carrito ya vacío no falla", () => {
    const almacen = crearAlmacen();

    expect(() => vaciarCarrito(almacen)).not.toThrow();
    expect(almacen.datos.size).toBe(0);
  });

  it("sin almacén disponible no lanza", () => {
    expect(() => vaciarCarrito(null)).not.toThrow();
  });
});

describe("sets en el carrito guardado", () => {
  const set = (extra: object) => ({ varianteId: 40, cantidad: 1, ...extra });
  const leer = (datos: unknown) => interpretarCarrito(JSON.stringify(datos));

  it("conserva las elecciones, normalizadas", () => {
    expect(leer([set({ elecciones: [{ parteId: 7, componentes: [15, 12] }] })])).toEqual([
      { varianteId: 40, cantidad: 1, elecciones: [{ parteId: 7, componentes: [12, 15] }] },
    ]);
  });

  it("junta el mismo set con el orden cambiado y suma cantidades", () => {
    const carrito = leer([
      set({ elecciones: [{ parteId: 7, componentes: [15, 12] }] }),
      set({ cantidad: 2, elecciones: [{ parteId: 7, componentes: [12, 15] }] }),
    ]);

    expect(carrito).toHaveLength(1);
    expect(carrito[0]?.cantidad).toBe(3);
  });

  it.each([
    ["texto en lugar de número", [{ parteId: "7", componentes: [1] }]],
    ["más de 5 partes", Array.from({ length: 6 }, (_, i) => ({ parteId: i + 1, componentes: [1] }))],
    ["0 componentes", [{ parteId: 7, componentes: [] }]],
    ["11 componentes", [{ parteId: 7, componentes: Array.from({ length: 11 }, () => 1) }]],
    ["un precio colado", [{ parteId: 7, componentes: [1], precio: "1.00" }]],
    ["una lista vacía", []],
    ["algo que no es lista", "x"],
  ])("descarta la línea entera con elecciones inválidas: %s", (_, elecciones) => {
    expect(leer([set({ elecciones }), { varianteId: 2, cantidad: 1 }])).toEqual([
      { varianteId: 2, cantidad: 1 },
    ]);
  });

  it("no pasa de 30 líneas aunque sean sets distintos", () => {
    const muchas = Array.from({ length: 40 }, (_, i) =>
      set({ elecciones: [{ parteId: 7, componentes: [i + 1] }] }),
    );

    expect(leer(muchas)).toHaveLength(30);
  });

  it("guarda solo ids, cantidades y elecciones", () => {
    const almacen = crearAlmacen();

    guardarCarrito(
      [{ varianteId: 40, cantidad: 1, elecciones: [{ parteId: 7, componentes: [12, 15] }], precio: "9" } as never],
      almacen,
    );

    expect(JSON.parse(almacen.datos.get(CLAVE_CARRITO) ?? "null")).toEqual([
      { varianteId: 40, cantidad: 1, elecciones: [{ parteId: 7, componentes: [12, 15] }] },
    ]);
  });
});
