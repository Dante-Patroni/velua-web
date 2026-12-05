import { describe, expect, it } from "vitest";

import { errorJuntoAlBoton, esNumeroLibre, esOperacionYaUsada, pedidoNoSuma, tieneGrupo } from "./ConfirmarPago.utils";

const pedido = {
  id: 41,
  numero: "VEL-4K7Q2X",
  total: "18500.00",
  estadoPago: "aprobado",
  estadoPedido: "nuevo",
};

const cuerpo = (cambios: Record<string, unknown> = {}) => ({
  error: "OPERACION_YA_USADA",
  details: { pedidos: [pedido], sumaConEste: "31200.00" },
  ...cambios,
});

describe("esOperacionYaUsada", () => {
  it("reconoce el 409 con el detalle completo", () => {
    expect(esOperacionYaUsada(cuerpo())).toBe(true);
  });

  it("OPERACION_YA_USADA sin ningún pedido no tiene sentido: se rechaza", () => {
    expect(esOperacionYaUsada(cuerpo({ details: { pedidos: [], sumaConEste: "12700.00" } }))).toBe(false);
  });

  it("GRUPO_CAMBIO con el grupo nuevo se reconoce igual", () => {
    expect(esOperacionYaUsada(cuerpo({ error: "GRUPO_CAMBIO" }))).toBe(true);
  });

  it("GRUPO_CAMBIO con el grupo vacío (el número quedó libre) se reconoce", () => {
    expect(esOperacionYaUsada(cuerpo({ error: "GRUPO_CAMBIO", details: { pedidos: [], sumaConEste: "12700.00" } }))).toBe(true);
  });

  it.each([
    ["sin sumaConEste", { pedidos: [] }],
    ["con pedidos que no es un arreglo", { pedidos: "x", sumaConEste: "1.00" }],
    ["con un pedido mal formado", { pedidos: [{ ...pedido, estadoPago: "__proto__" }], sumaConEste: "1.00" }],
  ])("GRUPO_CAMBIO %s se rechaza como el otro código", (_caso, details) => {
    expect(esOperacionYaUsada(cuerpo({ error: "GRUPO_CAMBIO", details }))).toBe(false);
  });

  it.each([
    ["otro código", cuerpo({ error: "PEDIDO_NO_PAGABLE" })],
    ["sin details", { error: "OPERACION_YA_USADA" }],
    ["details que no es un objeto", cuerpo({ details: "x" })],
    ["pedidos que no es un arreglo", cuerpo({ details: { pedidos: "VEL-1", sumaConEste: "1.00" } })],
    ["sin sumaConEste", cuerpo({ details: { pedidos: [pedido] } })],
    ["sumaConEste numérica", cuerpo({ details: { pedidos: [pedido], sumaConEste: 31200 } })],
    ["un pedido sin id", cuerpo({ details: { pedidos: [{ ...pedido, id: undefined }], sumaConEste: "1.00" } })],
    ["un pedido con total numérico", cuerpo({ details: { pedidos: [{ ...pedido, total: 18500 }], sumaConEste: "1.00" } })],
    ["un id decimal", cuerpo({ details: { pedidos: [{ ...pedido, id: 1.5 }], sumaConEste: "1.00" } })],
    ["un id cero", cuerpo({ details: { pedidos: [{ ...pedido, id: 0 }], sumaConEste: "1.00" } })],
    ["un id negativo", cuerpo({ details: { pedidos: [{ ...pedido, id: -3 }], sumaConEste: "1.00" } })],
    ["un id de texto con ruta", cuerpo({ details: { pedidos: [{ ...pedido, id: "41/../x" }], sumaConEste: "1.00" } })],
    ["un estadoPago que no existe", cuerpo({ details: { pedidos: [{ ...pedido, estadoPago: "reembolsado" }], sumaConEste: "1.00" } })],
    ["un estadoPago __proto__", cuerpo({ details: { pedidos: [{ ...pedido, estadoPago: "__proto__" }], sumaConEste: "1.00" } })],
    ["un estadoPago constructor", cuerpo({ details: { pedidos: [{ ...pedido, estadoPago: "constructor" }], sumaConEste: "1.00" } })],
    ["un estadoPedido que no existe", cuerpo({ details: { pedidos: [{ ...pedido, estadoPedido: "perdido" }], sumaConEste: "1.00" } })],
    ["un estadoPedido __proto__", cuerpo({ details: { pedidos: [{ ...pedido, estadoPedido: "__proto__" }], sumaConEste: "1.00" } })],
    ["un estadoPedido toString", cuerpo({ details: { pedidos: [{ ...pedido, estadoPedido: "toString" }], sumaConEste: "1.00" } })],
    ["un elemento que no es un objeto", cuerpo({ details: { pedidos: [null], sumaConEste: "1.00" } })],
  ])("rechaza %s", (_caso, valor) => {
    expect(esOperacionYaUsada(valor)).toBe(false);
  });

  it.each([null, undefined, "OPERACION_YA_USADA", 409])("rechaza %j", (valor) => {
    expect(esOperacionYaUsada(valor)).toBe(false);
  });

  it("el código REVISION_DE_PAGO_PENDIENTE, con details.pedido, no es este error", () => {
    expect(esOperacionYaUsada({ error: "REVISION_DE_PAGO_PENDIENTE", details: { pedido: "VEL-1" } })).toBe(false);
  });
});

describe("pedidoNoSuma", () => {
  it("un pedido devuelto no suma", () => {
    expect(pedidoNoSuma({ estadoPago: "devuelto" })).toBe(true);
  });

  it.each(["pendiente", "aprobado", "rechazado", "cancelado"] as const)("%s sí", (estadoPago) => {
    expect(pedidoNoSuma({ estadoPago })).toBe(false);
  });
});

describe("tieneGrupo y esNumeroLibre", () => {
  const conPedidos = { codigo: "GRUPO_CAMBIO", grupo: { pedidos: [pedido] } };
  const libre = { codigo: "GRUPO_CAMBIO", grupo: { pedidos: [] } };

  it("tieneGrupo: sí con al menos un pedido; no con el grupo vacío, sin grupo ni sin error", () => {
    expect(tieneGrupo(conPedidos)).toBe(true);
    expect(tieneGrupo(libre)).toBe(false);
    expect(tieneGrupo({ codigo: "CONFLICTO_REINTENTABLE" })).toBe(false);
    expect(tieneGrupo(undefined)).toBe(false);
  });

  it("esNumeroLibre: solo GRUPO_CAMBIO con el grupo vacío", () => {
    expect(esNumeroLibre(libre)).toBe(true);
    expect(esNumeroLibre(conPedidos)).toBe(false);
    expect(esNumeroLibre({ codigo: "OPERACION_YA_USADA", grupo: { pedidos: [] } })).toBe(false);
    expect(esNumeroLibre({ codigo: "GRUPO_CAMBIO" })).toBe(false);
    expect(esNumeroLibre(undefined)).toBe(false);
  });
});

describe("errorJuntoAlBoton", () => {
  it("el error con la lista de pedidos no se repite junto al botón", () => {
    expect(errorJuntoAlBoton({ codigo: "OPERACION_YA_USADA", grupo: { pedidos: [pedido] } })).toBeUndefined();
    expect(errorJuntoAlBoton({ codigo: "GRUPO_CAMBIO", grupo: { pedidos: [pedido] } })).toBeUndefined();
  });

  it("GRUPO_CAMBIO con el grupo vacío no tiene lista: su aviso va junto al botón", () => {
    const error = { codigo: "GRUPO_CAMBIO", grupo: { pedidos: [] } };

    expect(errorJuntoAlBoton(error)).toBe(error);
  });

  it("un error común sí se muestra", () => {
    const error = { codigo: "CONFLICTO_REINTENTABLE" };

    expect(errorJuntoAlBoton(error)).toBe(error);
  });

  it("sin error, no hay nada", () => {
    expect(errorJuntoAlBoton(undefined)).toBeUndefined();
  });
});
