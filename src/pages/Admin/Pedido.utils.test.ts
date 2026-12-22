import { describe, expect, test } from "vitest";

import type { ErrorAccionPedido } from "./Pedido.action";
import {
  accionesDelPedido,
  erroresSinBoton,
  formulariosVisibles,
  puedeVerCancelacion,
  type DatosAcciones,
  type FormularioAccion,
} from "./Pedido.utils";

/**
 * Acciones de un pedido sano. `roto` es obligatorio en `accionesDelPedido`
 * (revisión del mentor, #78): estos tests prueban las reglas de un pedido bien
 * guardado, y lo dicen explícitamente. Los de un pedido roto están en
 * Pedido.sets.test.tsx.
 */
const accionesSanas = (datos: DatosAcciones) => accionesDelPedido(datos, false);

/** Pedido nuevo, pagado, con envío y sin link de Mercado Pago. */
const pedido = (cambios: Partial<DatosAcciones> = {}): DatosAcciones => ({
  canal: "tienda",
  estadoPago: "aprobado",
  estadoPedido: "nuevo",
  medioPago: "mercadopago",
  entrega: { metodo: "envio" },
  pago: { tieneLinkMercadoPago: false, comprobanteInformadoEn: null },
  ...cambios,
});

describe("accionesDelPedido: preparación", () => {
  test.each([
    ["nuevo", "preparar"],
    ["en_preparacion", "enviar"],
    ["enviado", "entregar"],
    ["entregado", null],
    ["cancelado", null],
  ] as const)("pagado y %s ofrece %s", (estadoPedido, avance) => {
    expect(accionesSanas(pedido({ estadoPedido })).avance).toBe(avance);
  });

  test.each(["pendiente", "rechazado", "devuelto", "cancelado"] as const)(
    "sin pago aprobado (%s) no ofrece avanzar",
    (estadoPago) => {
      expect(accionesSanas(pedido({ estadoPago })).avance).toBeNull();
    },
  );

  test("pide seguimiento solo al enviar por correo", () => {
    expect(accionesSanas(pedido({ estadoPedido: "en_preparacion" })).pideSeguimiento).toBe(true);
    expect(
      accionesSanas(pedido({ estadoPedido: "en_preparacion", entrega: { metodo: "retiro" } }))
        .pideSeguimiento,
    ).toBe(false);
    expect(accionesSanas(pedido({ estadoPedido: "nuevo" })).pideSeguimiento).toBe(false);
  });
});

describe("accionesDelPedido: cancelación", () => {
  test.each(["pendiente", "rechazado"] as const)("nuevo y %s se puede cancelar", (estadoPago) => {
    expect(accionesSanas(pedido({ estadoPago })).cancelacion).toBe("disponible");
  });

  test.each(["aprobado", "devuelto", "cancelado"] as const)(
    "con el pago %s no se ofrece cancelar",
    (estadoPago) => {
      expect(accionesSanas(pedido({ estadoPago })).cancelacion).toBeNull();
    },
  );

  test("fuera de nuevo no se ofrece cancelar", () => {
    expect(
      accionesSanas(pedido({ estadoPago: "pendiente", estadoPedido: "cancelado" })).cancelacion,
    ).toBeNull();
  });

  test("con link de Mercado Pago el botón queda bloqueado", () => {
    const resultado = accionesSanas(
      pedido({ estadoPago: "pendiente", pago: { tieneLinkMercadoPago: true, comprobanteInformadoEn: null } }),
    );

    expect(resultado.cancelacion).toBe("mercado-pago");
  });

  test("si la clienta avisó que transfirió, pide confirmar que no llegó", () => {
    const conAviso = pedido({
      estadoPago: "pendiente",
      pago: { tieneLinkMercadoPago: false, comprobanteInformadoEn: "2026-10-30T12:00:00.000Z" },
    });

    expect(accionesSanas(conAviso).pideConfirmacionSinPago).toBe(true);
    expect(accionesSanas(pedido({ estadoPago: "pendiente" })).pideConfirmacionSinPago).toBe(false);
  });
});

describe("accionesDelPedido: transferencia", () => {
  /** Transferencia sin pagar y sin aviso: el caso en que se ofrecen los dos botones. */
  const transferencia = (cambios: Partial<DatosAcciones> = {}) =>
    pedido({ medioPago: "transferencia", estadoPago: "pendiente", ...cambios });

  const AVISADO = { tieneLinkMercadoPago: false, comprobanteInformadoEn: "2026-11-03T12:00:00.000Z" };

  test.each(["pendiente", "rechazado"] as const)(
    "con el pago %s ofrece registrar el aviso y confirmar el pago",
    (estadoPago) => {
      const resultado = accionesSanas(transferencia({ estadoPago }));

      expect(resultado.registrarAviso).toBe(true);
      expect(resultado.confirmarPago).toBe(true);
    },
  );

  test("con el aviso ya registrado sigue ofreciendo confirmar, pero no avisar", () => {
    const resultado = accionesSanas(transferencia({ pago: AVISADO }));

    expect(resultado.registrarAviso).toBe(false);
    expect(resultado.confirmarPago).toBe(true);
  });

  test.each(["aprobado", "devuelto", "cancelado"] as const)(
    "con el pago %s no ofrece ninguno",
    (estadoPago) => {
      const resultado = accionesSanas(transferencia({ estadoPago }));

      expect(resultado.registrarAviso).toBe(false);
      expect(resultado.confirmarPago).toBe(false);
    },
  );

  test("con el pedido cancelado no ofrece ninguno, aunque el pago siga pendiente", () => {
    const resultado = accionesSanas(transferencia({ estadoPedido: "cancelado" }));

    expect(resultado.registrarAviso).toBe(false);
    expect(resultado.confirmarPago).toBe(false);
  });

  test("con Mercado Pago no ofrece ninguno", () => {
    const resultado = accionesSanas(pedido({ medioPago: "mercadopago", estadoPago: "pendiente" }));

    expect(resultado.registrarAviso).toBe(false);
    expect(resultado.confirmarPago).toBe(false);
  });
});

describe("puedeVerCancelacion", () => {
  const disponible = accionesSanas(pedido({ medioPago: "transferencia", estadoPago: "pendiente" }));
  const conMercadoPago = accionesSanas(
    pedido({ estadoPago: "pendiente", pago: { tieneLinkMercadoPago: true, comprobanteInformadoEn: null } }),
  );

  test("admin ve la cancelación, disponible o bloqueada por Mercado Pago", () => {
    expect(disponible.cancelacion).toBe("disponible");
    expect(conMercadoPago.cancelacion).toBe("mercado-pago");
    expect(puedeVerCancelacion(disponible, true)).toBe(true);
    expect(puedeVerCancelacion(conMercadoPago, true)).toBe(true);
  });

  test("el operador no ve nada de la cancelación, tampoco el botón bloqueado", () => {
    expect(puedeVerCancelacion(disponible, false)).toBe(false);
    expect(puedeVerCancelacion(conMercadoPago, false)).toBe(false);
  });

  test("sin cancelación posible, no la ve nadie", () => {
    const pagado = accionesSanas(pedido({ estadoPago: "aprobado" }));

    expect(pagado.cancelacion).toBeNull();
    expect(puedeVerCancelacion(pagado, true)).toBe(false);
  });
});

describe("formulariosVisibles", () => {
  const transferenciaPendiente = accionesSanas(
    pedido({ medioPago: "transferencia", estadoPago: "pendiente" }),
  );

  test("un admin ve cancelar, registrar el aviso y confirmar el pago", () => {
    expect(formulariosVisibles(transferenciaPendiente, true)).toEqual({
      avance: false,
      cancelacion: true,
      aviso: true,
      confirmacion: true,
      cobro: false,
      medio: false,
    });
  });

  test("un operador no ve ninguno de los tres", () => {
    expect(formulariosVisibles(transferenciaPendiente, false)).toEqual({
      avance: false,
      cancelacion: false,
      aviso: false,
      confirmacion: false,
      cobro: false,
      medio: false,
    });
  });

  test("con link de Mercado Pago no hay formulario de cancelar, solo el botón bloqueado", () => {
    const acciones = accionesSanas(
      pedido({ estadoPago: "pendiente", pago: { tieneLinkMercadoPago: true, comprobanteInformadoEn: null } }),
    );

    expect(formulariosVisibles(acciones, true).cancelacion).toBe(false);
  });

  test("el avance lo ve cualquier rol", () => {
    const pagado = accionesSanas(pedido());

    expect(formulariosVisibles(pagado, false).avance).toBe(true);
  });
});

describe("erroresSinBoton", () => {
  const error = (intencion: string, codigo: string): ErrorAccionPedido => ({ codigo, intencion });
  const ninguno: Record<FormularioAccion, boolean> = {
    avance: false,
    cancelacion: false,
    aviso: false,
    confirmacion: false,
    cobro: false,
    medio: false,
  };

  test("el aviso rechazado desde una pestaña vieja se muestra aunque su botón ya no esté", () => {
    const yaPagado = error("registrarAviso", "PEDIDO_YA_PAGADO");

    expect(erroresSinBoton({ aviso: yaPagado }, { ...ninguno, avance: true })).toEqual([yaPagado]);
  });

  test("la cancelación rechazada desde una pestaña vieja también", () => {
    const pagado = error("cancelar", "PEDIDO_PAGADO");

    expect(erroresSinBoton({ cancelacion: pagado }, ninguno)).toEqual([pagado]);
  });

  test("si el botón sigue en la pantalla, el error va junto a él y no arriba", () => {
    expect(
      erroresSinBoton(
        { confirmacion: error("confirmarPago", "DATOS_INVALIDOS") },
        { ...ninguno, confirmacion: true },
      ),
    ).toEqual([]);
  });

  test("sin errores no muestra nada", () => {
    expect(erroresSinBoton({}, ninguno)).toEqual([]);
  });

  test("devuelve los errores siempre en el mismo orden", () => {
    const deAvance = error("preparar", "TRANSICION_INVALIDA");
    const deConfirmacion = error("confirmarPago", "PEDIDO_NO_PAGABLE");

    expect(erroresSinBoton({ confirmacion: deConfirmacion, avance: deAvance }, ninguno)).toEqual([
      deAvance,
      deConfirmacion,
    ]);
  });
});

describe("accionesDelPedido: venta en persona", () => {
  const enPersona = (cambios: Partial<DatosAcciones> = {}) =>
    pedido({ canal: "panel", medioPago: "efectivo", estadoPago: "pendiente", ...cambios });

  test("efectivo pendiente ofrece registrar el cobro y cambiar a transferencia", () => {
    const acciones = accionesSanas(enPersona());

    expect(acciones.registrarCobro).toBe(true);
    expect(acciones.cambiarMedioA).toBe("transferencia");
  });

  test("transferencia pendiente solo ofrece cambiar a efectivo: se confirma con Confirmar pago recibido", () => {
    const acciones = accionesSanas(enPersona({ medioPago: "transferencia" }));

    expect(acciones.registrarCobro).toBe(false);
    expect(acciones.cambiarMedioA).toBe("efectivo");
    expect(acciones.confirmarPago).toBe(true);
  });

  test.each([undefined, "tienda"] as const)("con canal %s no ofrece ninguna de las dos", (canal) => {
    const acciones = accionesSanas(enPersona({ canal }));

    expect(acciones.registrarCobro).toBe(false);
    expect(acciones.cambiarMedioA).toBeNull();
  });

  test.each([
    { estadoPago: "aprobado" as const },
    { estadoPago: "rechazado" as const },
    { estadoPedido: "cancelado" as const },
    { medioPago: "mercadopago" as const },
  ])("con %j no ofrece ninguna de las dos", (cambios) => {
    const acciones = accionesSanas(enPersona(cambios));

    expect(acciones.registrarCobro).toBe(false);
    expect(acciones.cambiarMedioA).toBeNull();
  });

  test("solo el admin ve los formularios", () => {
    const acciones = accionesSanas(enPersona());

    expect(formulariosVisibles(acciones, true)).toMatchObject({ cobro: true, medio: true });
    expect(formulariosVisibles(acciones, false)).toMatchObject({ cobro: false, medio: false });
  });
});
