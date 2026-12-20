import { describe, expect, it } from "vitest";

import type { ParteSetPublica } from "@/types";
import {
  construirElecciones,
  eleccionCompleta,
  puedeSumarOpcion,
  restarOpcion,
  sumarOpcion,
} from "./SelectorSet.utils";

const partes: ParteSetPublica[] = [
  {
    id: 7,
    nombre: "Jabones",
    cantidad: 2,
    opciones: [
      { varianteId: 12, producto: "Lavanda", variante: "100 g", hayStock: true },
      { varianteId: 15, producto: "Coco", variante: "100 g", hayStock: true },
      { varianteId: 18, producto: "Rosa", variante: "100 g", hayStock: false },
    ],
  },
  {
    id: 8,
    nombre: "Velas",
    cantidad: 1,
    opciones: [{ varianteId: 20, producto: "Vela", variante: "Chica", hayStock: true }],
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
