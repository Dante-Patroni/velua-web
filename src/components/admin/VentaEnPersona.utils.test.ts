import { describe, expect, test } from "vitest";

import { formatearPrecio } from "@/lib/formato";

import { textoErrorCobro } from "./VentaEnPersona.utils";

describe("textoErrorCobro", () => {
  test("TOTAL_CAMBIO suma el total nuevo que informó la API", () => {
    const texto = textoErrorCobro({
      codigo: "TOTAL_CAMBIO",
      details: { totalActual: "8000.00" },
      intencion: "cobrarEfectivo",
    });

    expect(texto).toContain("cambió");
    expect(texto).toContain(`Ahora es ${formatearPrecio("8000.00")}.`);
  });

  test("TOTAL_CAMBIO sin el total no inventa uno", () => {
    expect(textoErrorCobro({ codigo: "TOTAL_CAMBIO", intencion: "cobrarEfectivo" })).not.toContain("Ahora es");
  });

  test("un código desconocido usa el mensaje por defecto, nunca el código crudo", () => {
    expect(textoErrorCobro({ codigo: "CODIGO_NUEVO", intencion: "cobrarEfectivo" })).not.toContain("CODIGO_NUEVO");
  });
});
