import { describe, expect, it } from "vitest";

import {
  entradaCotizacionCorreo,
  mensajeAvisoCorreo,
  mensajeMotivoCorreo,
} from "./CotizacionCorreo.utils";

describe("entradaCotizacionCorreo", () => {
  const lineas = [{ varianteId: 7, cantidad: 2 }];

  it("arma solo productos, CP y la marca del set", () => {
    expect(entradaCotizacionCorreo(lineas, "5800", true)).toEqual({
      items: [{ varianteId: 7, cantidad: 2 }],
      cp: "5800",
      cajaMinimaGrande: true,
    });
  });

  it("sin la marca del set, cajaMinimaGrande va en false", () => {
    expect(
      entradaCotizacionCorreo(lineas, "5800", false)?.cajaMinimaGrande,
    ).toBe(false);
  });

  it("no copia nada más de la línea, aunque venga con otros campos", () => {
    const conDeMas = [
      { varianteId: 7, cantidad: 1, pesoGramos: 1 } as {
        varianteId: number;
        cantidad: number;
      },
    ];

    expect(entradaCotizacionCorreo(conDeMas, "5800", false)?.items).toEqual([
      { varianteId: 7, cantidad: 1 },
    ]);
  });

  it("recorta los espacios del CP", () => {
    expect(entradaCotizacionCorreo(lineas, " 5800 ", false)?.cp).toBe("5800");
  });

  it.each(["", "580", "58000", "X5800ABC", "58a0"])(
    "con el CP %j no hay nada que cotizar",
    (cp) => {
      expect(entradaCotizacionCorreo(lineas, cp, false)).toBeNull();
    },
  );

  it("sin productos no hay nada que cotizar", () => {
    expect(entradaCotizacionCorreo([], "5800", false)).toBeNull();
  });
});

describe("mensajeMotivoCorreo", () => {
  it.each([
    "DESHABILITADO",
    "PESO_INVALIDO",
    "NO_ENTRA",
    "EXCEDE_LIMITES",
    "SIN_TARIFA",
    "CREDENCIAL_RECHAZADA",
    "TIMEOUT",
    "RED",
  ])("%s tiene su mensaje y no muestra el código", (motivo) => {
    const mensaje = mensajeMotivoCorreo(motivo);
    expect(mensaje).not.toContain(motivo);
    expect(mensaje).not.toBe(mensajeMotivoCorreo(null));
  });

  it.each(["HTTP_500", "ALGO_NUEVO", "constructor", "__proto__", null])(
    "%j cae al mensaje genérico",
    (motivo) => {
      expect(mensajeMotivoCorreo(motivo)).toBe(
        "No se pudo cotizar con el Correo. Cotizalo en el portal.",
      );
    },
  );
});

describe("mensajeAvisoCorreo", () => {
  const etiquetas = { 7: "Jabón de lavanda · 100 g" };

  it("usa el nombre del producto tal como está en la venta", () => {
    expect(
      mensajeAvisoCorreo({ varianteId: 7, codigo: "SIN_PESO" }, etiquetas),
    ).toBe(
      "Jabón de lavanda · 100 g: no tiene el peso cargado. Cargalo en el producto.",
    );
    expect(
      mensajeAvisoCorreo({ varianteId: 7, codigo: "NO_SE_VENDE" }, etiquetas),
    ).toContain("no está a la venta");
  });

  it("una variante que no está en la venta se nombra en genérico", () => {
    expect(
      mensajeAvisoCorreo({ varianteId: 99, codigo: "SIN_PESO" }, etiquetas),
    ).toMatch(/^Un producto:/);
  });

  it("un código desconocido no se muestra crudo", () => {
    const aviso = { varianteId: 7, codigo: "OTRO" } as unknown as Parameters<
      typeof mensajeAvisoCorreo
    >[0];
    expect(mensajeAvisoCorreo(aviso, etiquetas)).not.toContain("OTRO");
  });
});
