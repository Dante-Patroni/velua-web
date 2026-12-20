import { describe, expect, it } from "vitest";

import type { ItemCotizado } from "@/types";
import { componentesDeCotizacion, textoComponente } from "./ComponentesSet.utils";

describe("textoComponente", () => {
  it("arma 'Parte: n × Producto (Variante)'", () => {
    expect(
      textoComponente({ parte: "Jabones", producto: "Lavanda", variante: "100 g", cantidadPorSet: 2 }),
    ).toBe("Jabones: 2 × Lavanda (100 g)");
  });
});

describe("componentesDeCotizacion", () => {
  it("pasa parteNombre a parte y usa lo que devolvió la API", () => {
    const linea = {
      componentes: [{ parteNombre: "Jabones", varianteId: 12, producto: "Lavanda", variante: "100 g", cantidadPorSet: 2 }],
    } as ItemCotizado;

    expect(componentesDeCotizacion(linea)).toEqual([
      { parte: "Jabones", producto: "Lavanda", variante: "100 g", cantidadPorSet: 2 },
    ]);
  });

  it("deja afuera los incompletos y no muestra nada en un producto común", () => {
    expect(componentesDeCotizacion({ componentes: [{ producto: "Lavanda" }] } as ItemCotizado)).toEqual([]);
    expect(componentesDeCotizacion({} as ItemCotizado)).toEqual([]);
  });
});
