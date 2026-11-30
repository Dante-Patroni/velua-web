import { describe, expect, it } from "vitest";

import { busquedaDesdeUrl, LARGO_MAXIMO_BUSQUEDA } from "./Buscar.utils";

describe("busquedaDesdeUrl", () => {
  it("sin parámetro, no hay búsqueda", () => {
    expect(busquedaDesdeUrl(null)).toBe("");
  });

  it("saca los espacios de los extremos y reduce los repetidos", () => {
    expect(busquedaDesdeUrl("   jabón    de   lavanda  ")).toBe("jabón de lavanda");
  });

  it("solo espacios no es una búsqueda", () => {
    expect(busquedaDesdeUrl(" \t \n ")).toBe("");
  });

  it("recorta al largo que acepta la API", () => {
    const larga = "a".repeat(LARGO_MAXIMO_BUSQUEDA + 20);

    expect(busquedaDesdeUrl(larga)).toHaveLength(LARGO_MAXIMO_BUSQUEDA);
  });

  it("no deja un espacio al final después de recortar", () => {
    const valor = `${"a".repeat(LARGO_MAXIMO_BUSQUEDA - 1)} b`;

    expect(busquedaDesdeUrl(valor)).toBe("a".repeat(LARGO_MAXIMO_BUSQUEDA - 1));
  });

  it("no parte un emoji en el límite: cuenta caracteres, no unidades UTF-16", () => {
    const valor = `${"a".repeat(LARGO_MAXIMO_BUSQUEDA - 1)}🌿🌿`;
    const recortado = busquedaDesdeUrl(valor);

    expect(Array.from(recortado)).toHaveLength(LARGO_MAXIMO_BUSQUEDA);
    expect(recortado.endsWith("🌿")).toBe(true);
    expect(recortado).not.toMatch(/[\uD800-\uDBFF]$/);
  });

  it("no toca el contenido: el texto con HTML se conserva tal cual (se escapa al mostrarlo)", () => {
    expect(busquedaDesdeUrl("<b>hola</b>")).toBe("<b>hola</b>");
  });

  it("el límite es el mismo que valida la API", () => {
    expect(LARGO_MAXIMO_BUSQUEDA).toBe(80);
  });
});
