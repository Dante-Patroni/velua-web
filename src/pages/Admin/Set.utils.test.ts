import { describe, expect, it } from "vitest";

import type { ComboGuardado, ProductoAdmin } from "@/types";
import {
  LIMITES_SET,
  MAXIMO_PAGINAS_CATEGORIA,
  TEXTO_CONFIRMAR_QUITAR,
  agregarOpciones,
  juntarDeCategoria,
  leerPartes,
  mensajeAviso,
  mensajeQuitado,
  opcionRechazada,
  opcionesDeFicha,
  parteVacia,
  problemasDelEditor,
  resumenAgregado,
  type OpcionEdicion,
} from "./Set.utils";

const opcion = (varianteId: number): OpcionEdicion => ({
  varianteId,
  producto: `Jabón ${varianteId}`,
  variante: "100 g",
  stock: 3,
});

const parte = { nombre: "Jabones", cantidad: 2, opciones: [12, 13] };
const leer = (valor: unknown) => leerPartes(JSON.stringify(valor));

describe("leerPartes (W2: lo que manda el navegador se valida antes de la API)", () => {
  it("acepta partes bien formadas y recorta el nombre", () => {
    expect(leer([{ ...parte, nombre: "  Jabones  " }])).toEqual([parte]);
  });

  it.each([
    ["no es JSON", "{nombre"],
    ["no viene", null],
    ["un archivo en lugar de texto", new File(["x"], "x.txt")],
  ])("%s: null", (_caso, valor) => {
    expect(leerPartes(valor as FormDataEntryValue | null)).toBeNull();
  });

  it.each([
    ["sin partes (eso es «dejar de ser set», que va aparte)", []],
    ["más de 5 partes", Array.from({ length: 6 }, () => parte)],
    ["no es una lista", { partes: [parte] }],
    ["una parte que no es un objeto", [12]],
    ["una clave de más", [{ ...parte, precio: "1.00" }]],
    ["sin opciones", [{ nombre: "J", cantidad: 1 }]],
    ["nombre vacío", [{ ...parte, nombre: "   " }]],
    ["nombre de 61", [{ ...parte, nombre: "x".repeat(61) }]],
    ["nombre que no es texto", [{ ...parte, nombre: 7 }]],
    ["cantidad 0", [{ ...parte, cantidad: 0 }]],
    ["cantidad 11", [{ ...parte, cantidad: 11 }]],
    ["cantidad como texto", [{ ...parte, cantidad: "2" }]],
    ["cantidad con decimales", [{ ...parte, cantidad: 1.5 }]],
    ["opciones vacías", [{ ...parte, opciones: [] }]],
    [
      "51 opciones",
      [{ ...parte, opciones: Array.from({ length: 51 }, (_, i) => i + 1) }],
    ],
    ["una opción como texto", [{ ...parte, opciones: ["12"] }]],
    ["una opción 0", [{ ...parte, opciones: [0] }]],
    ["una opción repetida", [{ ...parte, opciones: [12, 12] }]],
  ])("rechaza %s", (_caso, valor) => {
    expect(leer(valor)).toBeNull();
  });
});

describe("agregarOpciones (W4)", () => {
  it("suma sin repetir y sin la presentación del set misma", () => {
    const base = { ...parteVacia(), opciones: [opcion(12)] };
    const r = agregarOpciones(base, [opcion(12), opcion(13), opcion(40)], 40);

    expect(r.parte.opciones.map((o) => o.varianteId)).toEqual([12, 13]);
    expect(r).toMatchObject({
      agregadas: 1,
      salteadas: { repetida: 1, elSet: 1 },
    });
  });

  it("no pasa el máximo por parte: lo que sobra se saltea", () => {
    const base = {
      ...parteVacia(),
      opciones: Array.from({ length: 48 }, (_, i) => opcion(i + 1)),
    };
    const r = agregarOpciones(
      base,
      [opcion(100), opcion(101), opcion(102)],
      40,
    );

    expect(r.parte.opciones).toHaveLength(LIMITES_SET.opcionesPorParte);
    expect(r).toMatchObject({ agregadas: 2, salteadas: { tope: 1 } });
  });

  it("no modifica la parte original", () => {
    const base = parteVacia();
    agregarOpciones(base, [opcion(12)], 40);
    expect(base.opciones).toEqual([]);
  });
});

describe("problemasDelEditor (W5)", () => {
  it("sin partes, no se puede guardar", () => {
    expect(problemasDelEditor([])).toHaveProperty("general");
  });

  it("una parte sin nombre o sin opciones, tampoco", () => {
    const sinNombre = { ...parteVacia(), opciones: [opcion(1)] };
    const sinOpciones = { ...parteVacia(), nombre: "Jabones" };
    const problemas = problemasDelEditor([sinNombre, sinOpciones]);

    expect(problemas[sinNombre.clave]).toMatch(/nombre/);
    expect(problemas[sinOpciones.clave]).toMatch(/opción/);
  });

  it("una parte completa no tiene problemas", () => {
    expect(
      problemasDelEditor([
        { ...parteVacia(), nombre: "Jabones", opciones: [opcion(1)] },
      ]),
    ).toEqual({});
  });
});

describe("mensajeAviso", () => {
  it("traduce los avisos conocidos", () => {
    expect(mensajeAviso("PARTE_SIN_STOCK_SUFICIENTE")).toMatch(
      /stock suficiente/,
    );
    expect(mensajeAviso("OPCION_NO_SE_VENDE")).toMatch(/no se vende/);
  });

  it.each([["CODIGO_NUEVO"], ["constructor"], [undefined]])(
    "un código que no conoce (%p) tiene un mensaje de respaldo",
    (codigo) => {
      expect(mensajeAviso(codigo)).toBe("Hay algo para revisar en esta parte.");
    },
  );
});

/** Ficha mínima de un producto, con sus presentaciones. */
const ficha = (
  id: number,
  variantes: { id: number; activa?: boolean; esSet?: unknown }[],
  activo = true,
): ProductoAdmin =>
  ({
    id,
    nombre: `Producto ${id}`,
    activo,
    variantes: variantes.map((v) => ({
      id: v.id,
      nombre: "100 g",
      stock: 3,
      activa: v.activa ?? true,
      esSet: "esSet" in v ? v.esSet : false,
    })),
  }) as unknown as ProductoAdmin;

describe("opcionesDeFicha (W10)", () => {
  it("ofrece solo presentaciones activas, de un producto activo, que no son set", () => {
    const r = opcionesDeFicha(
      ficha(1, [
        { id: 10 },
        { id: 11, activa: false },
        { id: 12, esSet: true },
      ]),
    );
    expect(r.opciones.map((o) => o.varianteId)).toEqual([10]);
    expect(r.salteadas).toEqual({ inactiva: 1, esSet: 1 });
  });

  it("un producto despublicado no aporta ninguna", () => {
    const r = opcionesDeFicha(ficha(1, [{ id: 10 }, { id: 11 }], false));
    expect(r.opciones).toEqual([]);
    expect(r.salteadas).toEqual({ inactiva: 2 });
  });

  it.each([[undefined], [null], [1], ["false"]])(
    "esSet falla cerrado: %s se trata como set y se saltea",
    (valor) => {
      const r = opcionesDeFicha(ficha(1, [{ id: 10, esSet: valor }]));
      expect(r.opciones).toEqual([]);
      expect(r.salteadas).toEqual({ esSet: 1 });
    },
  );
});

/**
 * @description Un listado falso de una categoría, paginado como la API.
 * @param ids Ids de los productos de la categoría.
 * @param limite Productos por página.
 * @returns La función de listado y las páginas pedidas.
 */
const listadoFalso = (ids: number[], limite = 2) => {
  const pedidas: number[] = [];
  const listarPagina = async (pagina: number) => {
    pedidas.push(pagina);
    return {
      datos: ids
        .slice((pagina - 1) * limite, pagina * limite)
        .map((id) => ({ id })),
      meta: { pagina, limite, total: ids.length },
    };
  };
  return { listarPagina, pedidas };
};

describe("juntarDeCategoria (W10: recorre todas las páginas)", () => {
  it("pide todas las páginas y junta lo de cada producto", async () => {
    const { listarPagina, pedidas } = listadoFalso([1, 2, 3, 4, 5]);
    const r = await juntarDeCategoria({
      listarPagina,
      ficha: async (id) => ficha(id, [{ id: id * 10 }]),
      yaEstan: new Set(),
      varianteDelSet: 999,
      aLaVez: 2,
    });

    expect(pedidas).toEqual([1, 2, 3]);
    expect(r.opciones.map((o) => o.varianteId)).toEqual([10, 20, 30, 40, 50]);
    expect(r.sinRevisar).toBe(false);
  });

  it("saltea los sets y las inactivas, y lo cuenta", async () => {
    const { listarPagina } = listadoFalso([1, 2]);
    const r = await juntarDeCategoria({
      listarPagina,
      ficha: async (id) =>
        id === 1
          ? ficha(1, [{ id: 10, esSet: true }])
          : ficha(2, [{ id: 20 }, { id: 21, activa: false }]),
      yaEstan: new Set(),
      varianteDelSet: 999,
      aLaVez: 4,
    });

    expect(r.opciones.map((o) => o.varianteId)).toEqual([20]);
    expect(r.salteadas).toEqual({ esSet: 1, inactiva: 1 });
  });

  it("cuando ya alcanza para llenar la parte, deja de pedir y avisa que quedó algo sin revisar", async () => {
    const ids = Array.from({ length: 30 }, (_, i) => i + 1);
    const { listarPagina } = listadoFalso(ids, 10);
    const fichasPedidas: number[] = [];
    const r = await juntarDeCategoria({
      listarPagina,
      ficha: async (id) => {
        fichasPedidas.push(id);
        return ficha(id, [{ id: id * 10 }, { id: id * 10 + 1 }]);
      },
      yaEstan: new Set(Array.from({ length: 40 }, (_, i) => 5000 + i)),
      varianteDelSet: 999,
      aLaVez: 4,
    });

    // Quedaban 10 lugares: con 5 productos (2 presentaciones cada uno) se llena, y
    // se piden de a 4 fichas: 8 fichas, no 30.
    expect(fichasPedidas).toHaveLength(8);
    expect(r.sinRevisar).toBe(true);
  });

  it("lo que ya está o es el set mismo no cuenta para llenar la parte", async () => {
    const { listarPagina } = listadoFalso([1, 2, 3], 3);
    const r = await juntarDeCategoria({
      listarPagina,
      ficha: async (id) => ficha(id, [{ id: id * 10 }]),
      yaEstan: new Set([10, ...Array.from({ length: 48 }, (_, i) => 5000 + i)]),
      varianteDelSet: 20,
      aLaVez: 1,
    });

    // Lugar para 1 nueva (49 ya están, una es la 10): la 10 y la 20 no cuentan, la
    // 30 sí, y no queda nada sin revisar.
    expect(r.opciones.map((o) => o.varianteId)).toEqual([10, 20, 30]);
    expect(r.sinRevisar).toBe(false);
  });

  it("no pide más de MAXIMO_PAGINAS_CATEGORIA páginas aunque el total diga otra cosa", async () => {
    const pedidas: number[] = [];
    const r = await juntarDeCategoria({
      listarPagina: async (pagina) => {
        pedidas.push(pagina);
        return { datos: [], meta: { pagina, limite: 50, total: 1_000_000 } };
      },
      ficha: async (id) => ficha(id, []),
      yaEstan: new Set(),
      varianteDelSet: 999,
      aLaVez: 4,
    });
    // Una página vacía corta (no se confía en el total).
    expect(pedidas).toEqual([1]);
    expect(r.sinRevisar).toBe(false);

    let n = 0;
    const r2 = await juntarDeCategoria({
      listarPagina: async (pagina) => {
        n += 1;
        return {
          datos: [{ id: pagina }],
          meta: { pagina, limite: 1, total: 1_000_000 },
        };
      },
      ficha: async (id) => ficha(id, [{ id: id * 10, activa: false }]),
      yaEstan: new Set(),
      varianteDelSet: 999,
      aLaVez: 1,
    });
    expect(n).toBe(MAXIMO_PAGINAS_CATEGORIA);
    expect(r2.sinRevisar).toBe(true);
  });
});

describe("resumenAgregado (W10: cuántas entraron, cuántas no y por qué)", () => {
  it("sin salteadas dice solo cuántas entraron", () => {
    expect(resumenAgregado(3, {})).toBe("Se agregaron 3.");
    expect(resumenAgregado(1, {})).toBe("Se agregó 1.");
  });

  it("dice cada motivo, en singular o plural", () => {
    expect(
      resumenAgregado(2, { repetida: 1, esSet: 2, inactiva: 1, tope: 3 }),
    ).toBe(
      "Se agregaron 2. 7 no entraron: 1 ya estaba; 2 son sets (un set no va dentro de otro); 1 no está a la venta; 3 no entraron por el máximo de 50.",
    );
  });

  it("avisa si quedaron productos de la categoría sin revisar", () => {
    expect(resumenAgregado(10, {}, true)).toContain(
      "quedaron productos de la categoría sin revisar",
    );
  });
});

describe("opcionRechazada (la opción que rechazó la API)", () => {
  it("lee el id y el motivo", () => {
    expect(
      opcionRechazada({
        partes: "x",
        opcion: "12",
        motivoOpcion: "OPCION_ES_SET",
      }),
    ).toEqual({
      varianteId: 12,
      mensaje: "Es un set: un set no puede ir dentro de otro. Quitala.",
    });
  });

  it("un motivo desconocido lleva un texto genérico", () => {
    expect(
      opcionRechazada({ opcion: "12", motivoOpcion: "OTRO" })?.mensaje,
    ).toBe("Revisá esta opción.");
  });

  it.each([
    [undefined],
    [{}],
    [{ partes: "x" }],
    [{ opcion: "0" }],
    [{ opcion: "-3" }],
    [{ opcion: "12abc" }],
    [{ opcion: "1e3" }],
    [{ opcion: "<b>12</b>" }],
  ])("sin un id válido no marca nada: %j", (details) => {
    expect(opcionRechazada(details as Record<string, string> | undefined)).toBe(
      null,
    );
  });
});

describe("dejar de ser set (W9)", () => {
  const guardado = (cambios: Partial<ComboGuardado>): ComboGuardado =>
    ({
      varianteId: 40,
      esSet: false,
      disponible: false,
      partes: [],
      ofrecidaPor: [],
      avisos: [],
      varianteDesactivada: false,
      productoDespublicado: false,
      ...cambios,
    }) as ComboGuardado;

  it("la confirmación dice antes lo que va a pasar", () => {
    expect(TEXTO_CONFIRMAR_QUITAR).toContain("queda desactivada");
    expect(TEXTO_CONFIRMAR_QUITAR).toContain("el producto se despublica");
  });

  it("dice que el producto se despublicó solo si la API lo informa", () => {
    expect(
      mensajeQuitado(
        guardado({ varianteDesactivada: true, productoDespublicado: true }),
      ),
    ).toContain("el producto se despublicó");
    const soloVariante = mensajeQuitado(
      guardado({ varianteDesactivada: true }),
    );
    expect(soloVariante).toContain("quedó desactivada");
    expect(soloVariante).not.toContain("despublic");
    expect(mensajeQuitado(guardado({}))).toBe("Dejó de ser set.");
  });
});
