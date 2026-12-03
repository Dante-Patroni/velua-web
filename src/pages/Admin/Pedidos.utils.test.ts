import { describe, expect, test } from "vitest";

import { etiquetaEstadoEvento, textoCambioEvento } from "./Pedidos.utils";

describe("etiquetaEstadoEvento", () => {
  test("traduce pago y preparación, y deja el resto como texto", () => {
    expect(etiquetaEstadoEvento("pago", "aprobado")).toBe("Pagado");
    expect(etiquetaEstadoEvento("preparacion", "en_preparacion")).toBe("En preparación");
    expect(etiquetaEstadoEvento("pago", null)).toBe("—");
    expect(etiquetaEstadoEvento("pago", "constructor")).toBe("constructor");
    expect(etiquetaEstadoEvento("aviso", "comprobante")).toBe("comprobante");
  });
});
describe("textoCambioEvento", () => {
  test("muestra el campo y el cambio de estado", () => {
    expect(textoCambioEvento("pago", "pendiente", "aprobado")).toBe("Pago: Pendiente → Pagado");
  });

  test("un estado que no cambió muestra solo el campo", () => {
    expect(textoCambioEvento("pago", "aprobado", "aprobado")).toBe("Pago");
  });

  test("sin estado anterior sigue mostrando la flecha", () => {
    expect(textoCambioEvento("pago", null, "pendiente")).toBe("Pago: — → Pendiente");
  });
});
