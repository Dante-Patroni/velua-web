import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CotizacionEnvio } from "@/types";

import { CotizacionCorreo, ResultadoCorreo } from "./CotizacionCorreo";

const PAQUETE = {
  caja: "grande",
  pesoGramos: 1000,
  altoCm: 9,
  anchoCm: 20,
  largoCm: 20,
};

const disponible: CotizacionEnvio = {
  disponible: true,
  motivo: null,
  paquete: PAQUETE,
  tarifas: {
    domicilio: { precio: "5754.00", demoraMinDias: 2, demoraMaxDias: 5 },
    sucursal: { precio: "4980.06", demoraMinDias: 2, demoraMaxDias: 5 },
  },
  validoHasta: "2026-12-18T21:00:00.000Z",
  avisos: [],
};

const sinCotizar = (
  motivo: string,
  cambios: Partial<CotizacionEnvio> = {},
): CotizacionEnvio => ({
  disponible: false,
  motivo,
  paquete: null,
  tarifas: null,
  validoHasta: null,
  avisos: [],
  ...cambios,
});

const html = (
  cotizacion: CotizacionEnvio,
  etiquetas: Record<number, string> = {},
) =>
  renderToStaticMarkup(
    <ResultadoCorreo cotizacion={cotizacion} etiquetas={etiquetas} />,
  );

describe("ResultadoCorreo", () => {
  it("con precio: caja, peso y las dos tarifas, y aclara que no se suma a la venta", () => {
    const salida = html(disponible);

    expect(salida).toContain("Caja grande · 1000 g");
    expect(salida).toContain('value="5754.00"');
    expect(salida).toContain('value="4980.06"');
    expect(salida).toContain("todavía no se suma a la venta");
  });

  it("sin precio: el motivo en palabras, sin el código y sin ningún importe", () => {
    const salida = html(sinCotizar("DESHABILITADO"));

    expect(salida).toContain("todavía no está activada");
    expect(salida).not.toContain("DESHABILITADO");
    expect(salida).not.toContain("<data");
  });

  it("los avisos nombran el producto de la venta", () => {
    const salida = html(
      sinCotizar("PESO_INVALIDO", {
        avisos: [{ varianteId: 7, codigo: "SIN_PESO" }],
      }),
      {
        7: "Jabón de lavanda",
      },
    );

    expect(salida).toContain("Jabón de lavanda: no tiene el peso cargado");
  });

  it("un nombre con HTML se muestra como texto", () => {
    const salida = html(
      sinCotizar("PESO_INVALIDO", {
        avisos: [{ varianteId: 7, codigo: "SIN_PESO" }],
      }),
      {
        7: '<img src=x onerror="alert(1)">',
      },
    );

    expect(salida).not.toContain("<img");
    expect(salida).toContain("&lt;img");
  });
});

describe("CotizacionCorreo", () => {
  it("sin productos o sin CP válido, el botón está deshabilitado y explica qué falta", () => {
    const salida = renderToStaticMarkup(
      <CotizacionCorreo lineas={[]} etiquetas={{}} cp="5800" />,
    );

    expect(salida).toMatch(/<button[^>]* disabled=""[^>]*>Cotizar con el Correo/);
    expect(salida).toContain("un CP de 4 números");
  });

  it("con productos y CP, el botón está habilitado y no cotiza solo al aparecer", () => {
    const salida = renderToStaticMarkup(
      <CotizacionCorreo
        lineas={[{ varianteId: 7, cantidad: 1 }]}
        etiquetas={{}}
        cp="5800"
      />,
    );

    expect(salida).toMatch(
      /<button(?![^>]* disabled="")[^>]*>Cotizar con el Correo/,
    );
    expect(salida).not.toContain('role="status"');
  });
});
