import { describe, expect, it } from "vitest";

import type { ParteSetPublica } from "@/types";
import {
  UMBRAL_BUSCADOR,
  construirElecciones,
  contarTotales,
  eleccionCompleta,
  filtrarOpciones,
  hayBuscador,
  nombreOpcion,
  ordenarOpciones,
  puedeSumarOpcion,
  quitarTodas,
  resumenDeParte,
  restarOpcion,
  sumarOpcion,
  textoQuitarTodas,
  CUENTA_CLOUDINARY,
  miniaturaDeOpcion,
} from "./SelectorSet.utils";

const partes: ParteSetPublica[] = [
  {
    id: 7,
    nombre: "Jabones",
    cantidad: 2,
    opciones: [
      { varianteId: 12, producto: "Lavanda", variante: "100 g", hayStock: true, imagen: null },
      { varianteId: 15, producto: "Coco", variante: "100 g", hayStock: true, imagen: null },
      { varianteId: 18, producto: "Rosa", variante: "100 g", hayStock: false, imagen: null },
    ],
  },
  {
    id: 8,
    nombre: "Velas",
    cantidad: 1,
    opciones: [{ varianteId: 20, producto: "Vela", variante: "Chica", hayStock: true, imagen: null }],
  },
];

describe("eleccionCompleta", () => {
  it("no se habilita con una parte incompleta", () => {
    expect(eleccionCompleta(partes, {})).toBe(false);
    expect(eleccionCompleta(partes, { 7: [12, 15] })).toBe(false);
    expect(eleccionCompleta(partes, { 7: [12], 8: [20] })).toBe(false);
  });

  it("se habilita con cada parte en su cantidad exacta, repitiendo si hace falta", () => {
    expect(eleccionCompleta(partes, { 7: [12, 12], 8: [20] })).toBe(true);
    expect(eleccionCompleta(partes, { 7: [12, 15], 8: [20] })).toBe(true);
  });

  it("no se habilita con de más", () => {
    expect(eleccionCompleta(partes, { 7: [12, 12, 15], 8: [20] })).toBe(false);
  });

  it("no se habilita con algo sin stock o ajeno a la parte", () => {
    expect(eleccionCompleta(partes, { 7: [12, 18], 8: [20] })).toBe(false);
    expect(eleccionCompleta(partes, { 7: [12, 99], 8: [20] })).toBe(false);
  });

  it("no se habilita si una parte no tiene opciones, ni sin partes", () => {
    expect(eleccionCompleta([{ ...partes[0]!, opciones: [] }], { 7: [] })).toBe(false);
    expect(eleccionCompleta([], {})).toBe(false);
  });
});

describe("sumar y restar opciones", () => {
  it("permite repetir una opción", () => {
    const una = sumarOpcion(partes, {}, 7, 12);

    expect(sumarOpcion(partes, una, 7, 12)).toEqual({ 7: [12, 12] });
  });

  it("no deja pasar la cantidad de la parte", () => {
    const llena = { 7: [12, 15] };

    expect(puedeSumarOpcion(partes[0]!, llena, 12)).toBe(false);
    expect(sumarOpcion(partes, llena, 7, 12)).toBe(llena);
  });

  it("no suma una opción sin stock ni una que no es de la parte", () => {
    expect(sumarOpcion(partes, {}, 7, 18)).toEqual({});
    expect(sumarOpcion(partes, {}, 7, 20)).toEqual({});
    expect(sumarOpcion(partes, {}, 99, 12)).toEqual({});
  });

  it("resta una unidad y no falla si no estaba", () => {
    expect(restarOpcion({ 7: [12, 12, 15] }, 7, 12)).toEqual({ 7: [12, 15] });
    expect(restarOpcion({ 7: [15] }, 7, 12)).toEqual({ 7: [15] });
  });
});

describe("construirElecciones", () => {
  it("arma una entrada por parte, normalizada", () => {
    expect(construirElecciones(partes, { 8: [20], 7: [15, 12] })).toEqual([
      { parteId: 7, componentes: [12, 15] },
      { parteId: 8, componentes: [20] },
    ]);
  });
});

/** Una parte con `cuantas` opciones; las que están en `sinStock` no tienen stock. */
const parteGrande = (cuantas: number, sinStock: number[] = [], cantidad = 4): ParteSetPublica => ({
  id: 3,
  nombre: "Jabones",
  cantidad,
  opciones: Array.from({ length: cuantas }, (_, i) => ({
    varianteId: i + 1,
    producto: i === 4 ? "Rosa Mosqueta" : `Jabón ${i + 1}`,
    variante: "100 g",
    hayStock: !sinStock.includes(i + 1),
    imagen: null,
  })),
});

describe("buscador", () => {
  it("aparece con más de 10 opciones y no con 10 o menos", () => {
    expect(UMBRAL_BUSCADOR).toBe(10);
    expect(hayBuscador(parteGrande(10))).toBe(false);
    expect(hayBuscador(parteGrande(11))).toBe(true);
    expect(hayBuscador(parteGrande(30))).toBe(true);
  });

  it("filtra por nombre sin distinguir mayúsculas ni tildes", () => {
    const { opciones } = parteGrande(30);

    expect(filtrarOpciones(opciones, "rósa").map(nombreOpcion)).toEqual(["Rosa Mosqueta (100 g)"]);
    expect(filtrarOpciones(opciones, "  ROSA ")).toHaveLength(1);
    expect(filtrarOpciones(opciones, "jabón 2")).toHaveLength(11);
  });

  it("también busca en la presentación", () => {
    expect(filtrarOpciones(parteGrande(30).opciones, "100 g")).toHaveLength(30);
  });

  it("un texto vacío no filtra y uno sin coincidencias deja la lista vacía", () => {
    const { opciones } = parteGrande(30);

    expect(filtrarOpciones(opciones, "")).toBe(opciones);
    expect(filtrarOpciones(opciones, "   ")).toBe(opciones);
    expect(filtrarOpciones(opciones, "zzz")).toEqual([]);
  });

  it("no interpreta el texto como expresión regular", () => {
    expect(filtrarOpciones(parteGrande(30).opciones, ".*")).toEqual([]);
  });
});

describe("ordenarOpciones", () => {
  it("deja las sin stock al final y respeta el orden dentro de cada grupo", () => {
    const { opciones } = parteGrande(6, [1, 4]);

    expect(ordenarOpciones(opciones).map(({ varianteId }) => varianteId)).toEqual([2, 3, 5, 6, 1, 4]);
  });

  it("no modifica la lista original", () => {
    const { opciones } = parteGrande(4, [1]);

    ordenarOpciones(opciones);

    expect(opciones[0]?.varianteId).toBe(1);
  });
});

describe("resumen y quitar todas", () => {
  const parte = parteGrande(30);

  it("agrupa lo elegido, en el orden de las opciones", () => {
    expect(resumenDeParte(parte, { 3: [7, 2, 7, 2, 7] })).toEqual([
      { varianteId: 2, nombre: "Jabón 2 (100 g)", cantidad: 2 },
      { varianteId: 7, nombre: "Jabón 7 (100 g)", cantidad: 3 },
    ]);
  });

  it("sin elegidos, el resumen está vacío", () => {
    expect(resumenDeParte(parte, {})).toEqual([]);
  });

  it("el filtro no saca nada del resumen: sale de lo elegido, no de lo visible", () => {
    const elegidos = { 3: [1, 2] };
    const visibles = filtrarOpciones(parte.opciones, "mosqueta");

    expect(visibles.some(({ varianteId }) => varianteId === 1)).toBe(false);
    expect(resumenDeParte(parte, elegidos).map(({ varianteId }) => varianteId)).toEqual([1, 2]);
  });

  it("quitarTodas saca todas las unidades de esa opción y deja las demás", () => {
    expect(quitarTodas({ 3: [7, 2, 7, 7] }, 3, 7)).toEqual({ 3: [2] });
  });

  it("quitarTodas no modifica lo recibido ni falla si no estaba", () => {
    const elegidos = { 3: [2] };

    expect(quitarTodas(elegidos, 3, 99)).toBe(elegidos);
    expect(quitarTodas({ 3: [7, 7] }, 3, 7)).toEqual({ 3: [] });
  });

  it("el nombre accesible de la × dice cuántas unidades quita", () => {
    expect(textoQuitarTodas("Jabones", "Lavanda (100 g)", 2)).toBe("Quitar las 2 Lavanda (100 g) de Jabones");
    expect(textoQuitarTodas("Jabones", "Lavanda (100 g)", 1)).toBe("Quitar Lavanda (100 g) de Jabones");
  });
});

describe("contarTotales", () => {
  it("suma lo elegido y lo que pide cada parte", () => {
    expect(contarTotales([...partes, parteGrande(30)], { 7: [12], 8: [20], 3: [1, 2, 3] })).toEqual({
      elegidos: 5,
      requeridos: 7,
    });
  });

  it("no cuenta de más aunque el estado se pase", () => {
    expect(contarTotales(partes, { 7: [12, 12, 12] }).elegidos).toBe(2);
  });
});

describe("una parte de 30 opciones", () => {
  const parte = parteGrande(30, [3, 9], 4);

  it("se completa solo con 4 exactos, repitiendo si hace falta, y no con sin stock", () => {
    expect(eleccionCompleta([parte], { 3: [1, 1, 2, 2] })).toBe(true);
    expect(eleccionCompleta([parte], { 3: [1, 2, 4] })).toBe(false);
    expect(eleccionCompleta([parte], { 3: [1, 2, 4, 5, 6] })).toBe(false);
    expect(eleccionCompleta([parte], { 3: [1, 2, 4, 3] })).toBe(false);
  });

  it("sumar no pasa de la cantidad aunque haya 30 opciones", () => {
    let elegidos = {};

    for (const id of [1, 2, 4, 5, 6, 7]) elegidos = sumarOpcion([parte], elegidos, 3, id);

    expect(elegidos).toEqual({ 3: [1, 2, 4, 5] });
  });
});


describe("miniaturaDeOpcion: solo fotos de la cuenta de Velua (D6, condición 1 del mentor)", () => {
  const VELUA = `https://res.cloudinary.com/${CUENTA_CLOUDINARY}/image/upload/v1/velua/productos/a.png`;
  const opcionCon = (url: string) => ({
    varianteId: 1,
    producto: "Lavanda",
    variante: "100 g",
    hayStock: true,
    imagen: { url, alt: "Jabón de lavanda" },
  });

  it("una foto de Velua: miniatura cuadrada de 96 px, recortada al centro", () => {
    expect(miniaturaDeOpcion(opcionCon(VELUA))).toBe(
      `https://res.cloudinary.com/${CUENTA_CLOUDINARY}/image/upload/c_fill,w_96,h_96,f_auto,q_auto/v1/velua/productos/a.png`
    );
  });

  it("sin foto: null", () => {
    expect(miniaturaDeOpcion({ ...opcionCon(VELUA), imagen: null })).toBeNull();
  });

  it.each([
    ["otro sitio con https (un píxel de seguimiento)", "https://otro-sitio.com/pixel.gif"],
    ["http", VELUA.replace("https:", "http:")],
    ["javascript:", "javascript:alert(1)"],
    ["otra cuenta de Cloudinary", "https://res.cloudinary.com/otra/image/upload/v1/a.png"],
    ["un host que empieza igual", `https://res.cloudinary.com.evil.com/${CUENTA_CLOUDINARY}/image/upload/a.png`],
    ["el host de Cloudinary como usuario", `https://res.cloudinary.com@evil.com/${CUENTA_CLOUDINARY}/image/upload/a.png`],
    ["la cuenta en otro host", `https://evil.com/res.cloudinary.com/${CUENTA_CLOUDINARY}/image/upload/a.png`],
    ["con puerto", `https://res.cloudinary.com:8443/${CUENTA_CLOUDINARY}/image/upload/a.png`],
    ["con usuario delante del host de Cloudinary", `https://algo@res.cloudinary.com/${CUENTA_CLOUDINARY}/image/upload/a.png`],
    ["con usuario y contraseña", `https://u:p@res.cloudinary.com/${CUENTA_CLOUDINARY}/image/upload/a.png`],
    ["la cuenta como prefijo de otra", `https://res.cloudinary.com/${CUENTA_CLOUDINARY}x/image/upload/a.png`],
    ["una URL rota", "no es una url"],
    ["vacía", ""],
  ])("%s: null, no se pide nada", (_caso, url) => {
    expect(miniaturaDeOpcion(opcionCon(url))).toBeNull();
  });
});
