import { describe, expect, it } from "vitest";

import {
  MAX_ITEMS_CARRITO,
  agregarItem,
  cambiarCantidadItem,
  claveLinea,
  contarUnidades,
  esEleccionValida,
  normalizarElecciones,
  puedeAgregarItem,
  quitarItem,
} from "@/carrito/carrito.utils";
import type { ItemCarrito } from "@/carrito/types";

const carrito: ItemCarrito[] = [
  { varianteId: 1, cantidad: 2 },
  { varianteId: 2, cantidad: 1 },
];

const clave = (varianteId: number) => claveLinea({ varianteId });

describe("agregarItem", () => {
  it("agrega una variante nueva con una unidad por defecto", () => {
    expect(agregarItem([], 5)).toEqual([{ varianteId: 5, cantidad: 1 }]);
  });

  it("suma a la línea existente en vez de duplicarla", () => {
    expect(agregarItem(carrito, 1, 3)).toEqual([
      { varianteId: 1, cantidad: 5 },
      { varianteId: 2, cantidad: 1 },
    ]);
  });

  it("no modifica el carrito original", () => {
    agregarItem(carrito, 1);
    expect(carrito[0].cantidad).toBe(2);
  });

  it("ignora ids o cantidades que no son enteros positivos", () => {
    expect(agregarItem(carrito, 0)).toBe(carrito);
    expect(agregarItem(carrito, 3, 0)).toBe(carrito);
    expect(agregarItem(carrito, 3, -2)).toBe(carrito);
    expect(agregarItem(carrito, 3, 1.5)).toBe(carrito);
  });
});

describe("quitarItem", () => {
  it("quita la variante pedida", () => {
    expect(quitarItem(carrito, clave(1))).toEqual([{ varianteId: 2, cantidad: 1 }]);
  });

  it("no falla si la variante no estaba", () => {
    expect(quitarItem(carrito, clave(99))).toEqual(carrito);
  });
});

describe("cambiarCantidadItem", () => {
  it("fija la cantidad nueva", () => {
    expect(cambiarCantidadItem(carrito, clave(2), 4)).toEqual([
      { varianteId: 1, cantidad: 2 },
      { varianteId: 2, cantidad: 4 },
    ]);
  });

  it("bajar a cero quita la línea", () => {
    expect(cambiarCantidadItem(carrito, clave(1), 0)).toEqual([{ varianteId: 2, cantidad: 1 }]);
  });

  it("ignora una cantidad que no es entera", () => {
    expect(cambiarCantidadItem(carrito, clave(1), 2.5)).toBe(carrito);
    expect(cambiarCantidadItem(carrito, clave(1), Number.NaN)).toBe(carrito);
  });
});

describe("contarUnidades", () => {
  it("suma las cantidades de todas las líneas", () => {
    expect(contarUnidades(carrito)).toBe(3);
  });

  it("un carrito vacío tiene cero unidades", () => {
    expect(contarUnidades([])).toBe(0);
  });
});

describe("máximo de líneas del carrito", () => {
  const lleno: ItemCarrito[] = Array.from({ length: MAX_ITEMS_CARRITO }, (_, i) => ({
    varianteId: i + 1,
    cantidad: 1,
  }));

  it("no agrega una variante nueva si ya hay 30 líneas", () => {
    expect(agregarItem(lleno, 999)).toBe(lleno);
  });

  it("sí suma unidades a una variante que ya está, aunque el carrito esté lleno", () => {
    expect(agregarItem(lleno, 1, 2)[0]).toEqual({ varianteId: 1, cantidad: 3 });
  });

  it("no acepta cantidades que no son enteros seguros", () => {
    expect(agregarItem([], 1, 1e21)).toEqual([]);
  });
});

describe("puedeAgregarItem", () => {
  const lleno: ItemCarrito[] = Array.from({ length: MAX_ITEMS_CARRITO }, (_, i) => ({
    varianteId: i + 1,
    cantidad: 1,
  }));

  it("hay lugar mientras el carrito tenga menos de 30 líneas", () => {
    expect(puedeAgregarItem([], 1)).toBe(true);
    expect(puedeAgregarItem(lleno.slice(0, MAX_ITEMS_CARRITO - 1), 999)).toBe(true);
  });

  it("con 30 líneas, una variante nueva no entra", () => {
    expect(puedeAgregarItem(lleno, 999)).toBe(false);
  });

  it("con 30 líneas, una variante que ya está sí se puede agregar: suma unidades", () => {
    expect(puedeAgregarItem(lleno, 5)).toBe(true);
  });

  it("coincide con lo que hace agregarItem: no agrega justo cuando dice que no se puede", () => {
    expect(agregarItem(lleno, 999)).toBe(lleno);
    expect(agregarItem(lleno, 5)).not.toBe(lleno);
  });
});

describe("sets: normalización y clave de línea", () => {
  const lavandaCoco = [{ parteId: 7, componentes: [15, 12] }];
  const cocoLavanda = [{ parteId: 7, componentes: [12, 15] }];

  it("normaliza: partes por parteId y componentes de menor a mayor, sin tocar lo recibido", () => {
    const original = [
      { parteId: 9, componentes: [3] },
      { parteId: 7, componentes: [15, 12] },
    ];

    expect(normalizarElecciones(original)).toEqual([
      { parteId: 7, componentes: [12, 15] },
      { parteId: 9, componentes: [3] },
    ]);
    expect(original[1]?.componentes).toEqual([15, 12]);
  });

  it("el mismo set con el orden cambiado es una sola línea", () => {
    const una = agregarItem([], 40, 1, lavandaCoco);
    const dos = agregarItem(una, 40, 2, cocoLavanda);

    expect(dos).toEqual([{ varianteId: 40, cantidad: 3, elecciones: cocoLavanda }]);
  });

  it("el mismo set con otra elección son dos líneas", () => {
    const una = agregarItem([], 40, 1, cocoLavanda);
    const dos = agregarItem(una, 40, 1, [{ parteId: 7, componentes: [12, 12] }]);

    expect(dos).toHaveLength(2);
  });

  it("una variante común y un set de la misma variante no se mezclan", () => {
    expect(claveLinea({ varianteId: 40 })).not.toBe(claveLinea({ varianteId: 40, elecciones: lavandaCoco }));
  });

  it("la clave no colisiona entre elecciones distintas", () => {
    const a = claveLinea({ varianteId: 1, elecciones: [{ parteId: 1, componentes: [23] }] });
    const b = claveLinea({ varianteId: 1, elecciones: [{ parteId: 12, componentes: [3] }] });
    const c = claveLinea({ varianteId: 1, elecciones: [{ parteId: 1, componentes: [2, 3] }] });

    expect(new Set([a, b, c]).size).toBe(3);
  });

  it("quitar y cambiar cantidad actúan solo sobre la línea con esa clave", () => {
    const items = [
      { varianteId: 40, cantidad: 1, elecciones: cocoLavanda },
      { varianteId: 40, cantidad: 1, elecciones: [{ parteId: 7, componentes: [12, 12] }] },
    ];
    const clave = claveLinea(items[0]!);

    expect(quitarItem(items, clave)).toEqual([items[1]]);
    expect(cambiarCantidadItem(items, clave, 4)[0]?.cantidad).toBe(4);
    expect(cambiarCantidadItem(items, clave, 4)[1]?.cantidad).toBe(1);
  });

  it("no agrega un set con elecciones de forma inválida", () => {
    const vacio: ItemCarrito[] = [];

    expect(agregarItem(vacio, 40, 1, [])).toBe(vacio);
    expect(agregarItem(vacio, 40, 1, [{ parteId: 7, componentes: [] }])).toBe(vacio);
  });

  it("respeta el máximo de líneas también con sets distintos", () => {
    const lleno = Array.from({ length: MAX_ITEMS_CARRITO }, (_, i) => ({ varianteId: 100 + i, cantidad: 1 }));

    expect(agregarItem(lleno, 40, 1, cocoLavanda)).toBe(lleno);
    expect(puedeAgregarItem(lleno, 40, cocoLavanda)).toBe(false);
    expect(puedeAgregarItem(lleno, 100)).toBe(true);
  });
});

describe("esEleccionValida", () => {
  it("acepta la forma del contrato", () => {
    expect(esEleccionValida([{ parteId: 7, componentes: [12, 12] }])).toBe(true);
  });

  it.each([
    ["texto en lugar de número", [{ parteId: "7", componentes: [12] }]],
    ["componente de texto", [{ parteId: 7, componentes: ["12"] }]],
    ["componente cero", [{ parteId: 7, componentes: [0] }]],
    ["más de 5 partes", Array.from({ length: 6 }, (_, i) => ({ parteId: i + 1, componentes: [1] }))],
    ["sin partes", []],
    ["0 componentes", [{ parteId: 7, componentes: [] }]],
    ["11 componentes", [{ parteId: 7, componentes: Array.from({ length: 11 }, () => 1) }]],
    ["clave de más", [{ parteId: 7, componentes: [1], precio: "1.00" }]],
    ["falta una clave", [{ parteId: 7 }]],
    ["parte repetida", [{ parteId: 7, componentes: [1] }, { parteId: 7, componentes: [2] }]],
    ["no es una lista", { parteId: 7, componentes: [1] }],
  ])("rechaza %s", (_, valor) => {
    expect(esEleccionValida(valor)).toBe(false);
  });
});
