import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";

import {
  cambiarMedioPago,
  cambiarPreparacion,
  cancelarPedido,
  confirmarPago,
  obtenerPedidoAdmin,
  registrarAviso,
  registrarCobroEfectivo,
} from "@/lib/api/pedidosAdmin.api";
import { ErrorApi } from "@/lib/apiFetch";
import type { PedidoAdminDetalle } from "@/types";

import { accionPedido, cargarPedido } from "./Pedido.action";

vi.mock("@/lib/api/pedidosAdmin.api", () => ({
  cambiarMedioPago: vi.fn(),
  registrarCobroEfectivo: vi.fn(),
  cambiarPreparacion: vi.fn(),
  cancelarPedido: vi.fn(),
  confirmarPago: vi.fn(),
  obtenerPedidoAdmin: vi.fn(),
  registrarAviso: vi.fn(),
}));

/** Arma los argumentos del loader con el id de la ruta ya decodificado. */
const argumentos = (id: string) =>
  ({
    request: new Request(`http://localhost/admin/pedidos/${encodeURIComponent(id)}`),
    params: { id },
    context: {},
  }) as unknown as LoaderFunctionArgs;

/** Arma los argumentos de la action: un POST con los campos del formulario. */
const envio = (campos: Record<string, string | string[]>, id = "12") => {
  const datos = new FormData();
  for (const [clave, valor] of Object.entries(campos)) {
    for (const uno of Array.isArray(valor) ? valor : [valor]) datos.append(clave, uno);
  }

  return {
    request: new Request(`http://localhost/admin/pedidos/${encodeURIComponent(id)}`, {
      method: "POST",
      body: datos,
    }),
    params: { id },
    context: {},
  } as unknown as ActionFunctionArgs;
};

describe("cargarPedido", () => {
  beforeEach(() => {
    vi.mocked(obtenerPedidoAdmin).mockReset();
  });

  test("con un id válido pide ese pedido a la API", async () => {
    const pedido = { id: 12, numero: "VEL-4K7Q2X" } as PedidoAdminDetalle;
    vi.mocked(obtenerPedidoAdmin).mockResolvedValue(pedido);

    await expect(cargarPedido(argumentos("12"))).resolves.toEqual({ pedido });
    expect(obtenerPedidoAdmin).toHaveBeenCalledWith(12, expect.any(AbortSignal));
  });

  test("con un id inválido responde no encontrado sin llamar a la API", async () => {
    for (const id of ["../categorias", "1abc", "0", "1e2"]) {
      await expect(cargarPedido(argumentos(id)), id).rejects.toMatchObject({
        codigo: "NO_ENCONTRADO",
        status: 404,
      });
    }
    expect(obtenerPedidoAdmin).not.toHaveBeenCalled();
  });

  test("deja subir el 401 para que el panel vuelva al login", async () => {
    vi.mocked(obtenerPedidoAdmin).mockRejectedValue(new ErrorApi("NO_AUTORIZADO", 401));

    await expect(cargarPedido(argumentos("12"))).rejects.toMatchObject({ status: 401 });
  });
});

describe("accionPedido", () => {
  beforeEach(() => {
    vi.mocked(cambiarPreparacion).mockReset();
    vi.mocked(cancelarPedido).mockReset();
  });

  test.each([
    ["preparar", "en_preparacion"],
    ["enviar", "enviado"],
    ["entregar", "entregado"],
  ])("la intención %s pide el estado %s", async (intencion, estado) => {
    await expect(accionPedido(envio({ intencion }))).resolves.toBeNull();
    expect(cambiarPreparacion).toHaveBeenCalledWith(12, { estado });
  });

  test("al enviar manda el seguimiento sin los espacios de los extremos", async () => {
    await accionPedido(envio({ intencion: "enviar", seguimiento: "  AR123456789  " }));

    expect(cambiarPreparacion).toHaveBeenCalledWith(12, {
      estado: "enviado",
      seguimiento: "AR123456789",
    });
  });

  test("ignora un estado o un seguimiento agregados a mano al formulario", async () => {
    await accionPedido(
      envio({ intencion: "preparar", estado: "entregado", seguimiento: "AR123456789" }),
    );

    expect(cambiarPreparacion).toHaveBeenCalledWith(12, { estado: "en_preparacion" });
  });

  test.each(["", "cancelado", "constructor", "toString"])(
    "una intención desconocida (%j) no llama a la API",
    async (intencion) => {
      await expect(accionPedido(envio({ intencion }))).resolves.toEqual({
        codigo: "DATOS_INVALIDOS",
        intencion,
      });
      expect(cambiarPreparacion).not.toHaveBeenCalled();
      expect(cancelarPedido).not.toHaveBeenCalled();
    },
  );

  test("con un id inválido no llama a la API", async () => {
    for (const id of ["../categorias", "1abc", "0"]) {
      await expect(accionPedido(envio({ intencion: "cancelar" }, id)), id).resolves.toEqual({
        codigo: "NO_ENCONTRADO",
        intencion: "cancelar",
      });
    }
    expect(cancelarPedido).not.toHaveBeenCalled();
  });

  test("cancelar manda confirmaSinPago como booleano verdadero", async () => {
    await accionPedido(
      envio({ intencion: "cancelar", motivo: "Pidió cancelar", confirmaSinPago: "true" }),
    );

    expect(cancelarPedido).toHaveBeenCalledWith(12, {
      motivo: "Pidió cancelar",
      confirmaSinPago: true,
    });
  });

  test.each([
    ["sin el campo", {}],
    ["con otro texto", { confirmaSinPago: "si" }],
  ])("cancelar %s manda confirmaSinPago en false", async (_caso, extra) => {
    await accionPedido(envio({ intencion: "cancelar", motivo: "Pidió cancelar", ...extra }));

    expect(cancelarPedido).toHaveBeenCalledWith(12, {
      motivo: "Pidió cancelar",
      confirmaSinPago: false,
    });
  });

  test("devuelve el código de la API para mostrarlo junto al botón", async () => {
    vi.mocked(cancelarPedido).mockRejectedValue(new ErrorApi("PAGO_EN_CURSO", 409));

    await expect(
      accionPedido(envio({ intencion: "cancelar", motivo: "Pidió cancelar" })),
    ).resolves.toEqual({ codigo: "PAGO_EN_CURSO", details: undefined, intencion: "cancelar" });
  });

  test("un error que no es de la API sube sin tocar", async () => {
    const falla = new TypeError("se rompió algo");
    vi.mocked(cambiarPreparacion).mockRejectedValue(falla);

    await expect(accionPedido(envio({ intencion: "preparar" }))).rejects.toBe(falla);
  });
});

describe("accionPedido: transferencia", () => {
  beforeEach(() => {
    vi.mocked(registrarAviso).mockReset();
    vi.mocked(confirmarPago).mockReset();
  });

  test("registrarAviso llama a la API solo con el id, aunque el formulario traiga más", async () => {
    await expect(
      accionPedido(envio({ intencion: "registrarAviso", usuarioId: "999999", origen: "cliente" })),
    ).resolves.toBeNull();

    expect(registrarAviso).toHaveBeenCalledWith(12);
    expect(vi.mocked(registrarAviso).mock.calls[0]).toHaveLength(1);
    // Avisar nunca aprueba el pago.
    expect(confirmarPago).not.toHaveBeenCalled();
  });

  test("confirmarPago con la casilla manda verificadoEnBanco true y el número, y nada más", async () => {
    await expect(
      accionPedido(
        envio({
          intencion: "confirmarPago",
          verificadoEnBanco: "true",
          numeroOperacion: "000123-456",
          // Un campo agregado a mano no viaja.
          pagoCompartido: "true",
          usuarioId: "999999",
          estadoPago: "aprobado",
        }),
      ),
    ).resolves.toBeNull();

    expect(confirmarPago).toHaveBeenCalledWith(12, { verificadoEnBanco: true, numeroOperacion: "000123-456" });
    expect(vi.mocked(confirmarPago).mock.calls[0]?.[1]).not.toHaveProperty("pagoCompartido");
  });

  /** Lo que el segundo paso manda: el número, la casilla y la huella del 409. */
  const COMPARTIDO = {
    intencion: "confirmarPagoCompartido",
    verificadoEnBanco: "true",
    numeroOperacion: "ABC123",
    pedidosVistos: ["41", "44"],
    sumaVista: "31200.00",
  };

  test("confirmarPagoCompartido, y solo ese botón, manda pagoCompartido true con la huella tal como vino", async () => {
    await expect(accionPedido(envio(COMPARTIDO))).resolves.toBeNull();

    expect(confirmarPago).toHaveBeenCalledWith(12, {
      verificadoEnBanco: true,
      numeroOperacion: "ABC123",
      pagoCompartido: true,
      pedidosVistos: [41, 44],
      sumaVista: "31200.00",
    });
  });

  test("la suma viaja como texto, sin pasar por un número", async () => {
    await accionPedido(envio({ ...COMPARTIDO, sumaVista: "031200.50" }));

    expect(vi.mocked(confirmarPago).mock.calls[0]?.[1]).toMatchObject({ sumaVista: "031200.50" });
  });

  test("el primer intento ignora una huella agregada a mano: la API la rechazaría", async () => {
    await accionPedido(
      envio({
        intencion: "confirmarPago",
        verificadoEnBanco: "true",
        numeroOperacion: "ABC123",
        pedidosVistos: ["41"],
        sumaVista: "31200.00",
      }),
    );

    expect(confirmarPago).toHaveBeenCalledWith(12, { verificadoEnBanco: true, numeroOperacion: "ABC123" });
  });

  test.each([
    ["sin pedidosVistos", { pedidosVistos: [] }],
    ["sin sumaVista", { sumaVista: "" }],
    ["con un id de texto", { pedidosVistos: ["41", "abc"] }],
    ["con un id con ruta", { pedidosVistos: ["41/../x"] }],
    ["con un id cero", { pedidosVistos: ["0"] }],
    ["con un id decimal", { pedidosVistos: ["4.5"] }],
    ["con un id negativo", { pedidosVistos: ["-1"] }],
  ])("confirmarPagoCompartido %s no llama a la API", async (_caso, cambios) => {
    await expect(accionPedido(envio({ ...COMPARTIDO, ...cambios }))).resolves.toEqual({
      codigo: "DATOS_INVALIDOS",
      intencion: "confirmarPagoCompartido",
    });
    expect(confirmarPago).not.toHaveBeenCalled();
  });

  test("confirmarPagoCompartido sin la casilla no llama a la API", async () => {
    await expect(accionPedido(envio({ ...COMPARTIDO, verificadoEnBanco: "false" }))).resolves.toEqual({
      codigo: "DATOS_INVALIDOS",
      intencion: "confirmarPagoCompartido",
    });
    expect(confirmarPago).not.toHaveBeenCalled();
  });

  test.each([
    ["con pedidos", [{ id: 41, numero: "VEL-4K7Q2X", total: "18500.00", estadoPago: "aprobado", estadoPedido: "nuevo" }]],
    ["con el grupo vacío (el número quedó libre)", []],
  ])("GRUPO_CAMBIO %s devuelve el grupo actual y el número, para mostrarlo", async (_caso, pedidos) => {
    const details = { pedidos, sumaConEste: "12700.00" };
    vi.mocked(confirmarPago).mockRejectedValue(
      new ErrorApi("GRUPO_CAMBIO", 409, details as unknown as ConstructorParameters<typeof ErrorApi>[2]),
    );

    await expect(accionPedido(envio(COMPARTIDO))).resolves.toEqual({
      codigo: "GRUPO_CAMBIO",
      intencion: "confirmarPagoCompartido",
      grupo: details,
      numeroOperacion: "ABC123",
    });
  });

  test("un GRUPO_CAMBIO mal formado se trata como un error común, sin grupo", async () => {
    vi.mocked(confirmarPago).mockRejectedValue(new ErrorApi("GRUPO_CAMBIO", 409));

    const resultado = await accionPedido(envio(COMPARTIDO));

    expect(resultado).toEqual({ codigo: "GRUPO_CAMBIO", details: undefined, intencion: "confirmarPagoCompartido" });
  });

  test("OPERACION_YA_USADA devuelve el grupo, la suma y el número para el segundo paso", async () => {
    const details = {
      pedidos: [
        { id: 41, numero: "VEL-4K7Q2X", total: "18500.00", estadoPago: "aprobado", estadoPedido: "nuevo" },
        { id: 44, numero: "VEL-9P2M3A", total: "5200.00", estadoPago: "devuelto", estadoPedido: "cancelado" },
      ],
      sumaConEste: "31200.00",
    };
    vi.mocked(confirmarPago).mockRejectedValue(
      new ErrorApi("OPERACION_YA_USADA", 409, details as unknown as ConstructorParameters<typeof ErrorApi>[2]),
    );

    await expect(
      accionPedido(envio({ intencion: "confirmarPago", verificadoEnBanco: "true", numeroOperacion: "ABC123" })),
    ).resolves.toEqual({
      codigo: "OPERACION_YA_USADA",
      intencion: "confirmarPago",
      grupo: details,
      numeroOperacion: "ABC123",
    });
  });

  test("un OPERACION_YA_USADA mal formado se trata como un error común, sin grupo", async () => {
    vi.mocked(confirmarPago).mockRejectedValue(new ErrorApi("OPERACION_YA_USADA", 409));

    const resultado = await accionPedido(
      envio({ intencion: "confirmarPago", verificadoEnBanco: "true", numeroOperacion: "ABC123" }),
    );

    expect(resultado).toEqual({ codigo: "OPERACION_YA_USADA", details: undefined, intencion: "confirmarPago" });
  });

  test.each([
    ["sin la casilla", {}],
    ["con false", { verificadoEnBanco: "false" }],
    ["con otro texto", { verificadoEnBanco: "si" }],
  ])("confirmarPago %s no llama a la API", async (_caso, extra) => {
    await expect(accionPedido(envio({ intencion: "confirmarPago", ...extra }))).resolves.toEqual({
      codigo: "DATOS_INVALIDOS",
      intencion: "confirmarPago",
    });
    expect(confirmarPago).not.toHaveBeenCalled();
  });

  test.each(["registrarAviso", "confirmarPago"])(
    "%s con un id inválido no llama a la API",
    async (intencion) => {
      for (const id of ["../categorias", "1abc", "0"]) {
        await expect(
          accionPedido(envio({ intencion, verificadoEnBanco: "true" }, id)),
          id,
        ).resolves.toEqual({ codigo: "NO_ENCONTRADO", intencion });
      }
      expect(registrarAviso).not.toHaveBeenCalled();
      expect(confirmarPago).not.toHaveBeenCalled();
    },
  );

  test.each([
    ["registrarAviso", "PEDIDO_YA_PAGADO"],
    ["confirmarPago", "PEDIDO_NO_PAGABLE"],
  ])("%s devuelve el %s de la API junto a su botón", async (intencion, codigo) => {
    vi.mocked(registrarAviso).mockRejectedValue(new ErrorApi(codigo, 409));
    vi.mocked(confirmarPago).mockRejectedValue(new ErrorApi(codigo, 409));

    await expect(
      accionPedido(envio({ intencion, verificadoEnBanco: "true" })),
    ).resolves.toEqual({ codigo, details: undefined, intencion });
  });

  test("una intención desconocida no registra el aviso ni confirma el pago", async () => {
    await accionPedido(envio({ intencion: "aprobar", verificadoEnBanco: "true" }));

    expect(registrarAviso).not.toHaveBeenCalled();
    expect(confirmarPago).not.toHaveBeenCalled();
  });
});

describe("accionPedido: venta en persona", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("cobrarEfectivo manda el total que vio la dueña, tal como vino, y cobroConfirmado true", async () => {
    vi.mocked(registrarCobroEfectivo).mockResolvedValue({ registrado: true, numero: "VEL-1" });

    await expect(accionPedido(envio({ intencion: "cobrarEfectivo", totalVisto: "7650.00" }))).resolves.toBeNull();

    expect(registrarCobroEfectivo).toHaveBeenCalledWith(12, { cobroConfirmado: true, totalVisto: "7650.00" });
  });

  test("cobrarEfectivo sin total no llama a la API", async () => {
    await expect(accionPedido(envio({ intencion: "cobrarEfectivo" }))).resolves.toEqual({
      codigo: "DATOS_INVALIDOS",
      intencion: "cobrarEfectivo",
    });

    expect(registrarCobroEfectivo).not.toHaveBeenCalled();
  });

  test("TOTAL_CAMBIO devuelve el total actual para mostrarlo", async () => {
    vi.mocked(registrarCobroEfectivo).mockRejectedValue(
      new ErrorApi("TOTAL_CAMBIO", 409, { totalActual: "8000.00" }),
    );

    await expect(accionPedido(envio({ intencion: "cobrarEfectivo", totalVisto: "7650.00" }))).resolves.toEqual({
      codigo: "TOTAL_CAMBIO",
      details: { totalActual: "8000.00" },
      intencion: "cobrarEfectivo",
    });
  });

  test("cambiarMedio manda el medio y confirmaSinPago false si no se confirmó", async () => {
    vi.mocked(cambiarMedioPago).mockResolvedValue({ cambiado: true, numero: "VEL-1" });

    await accionPedido(envio({ intencion: "cambiarMedio", medioPago: "transferencia" }));

    expect(cambiarMedioPago).toHaveBeenCalledWith(12, { medioPago: "transferencia", confirmaSinPago: false });
  });

  test("cambiarMedio reenvía confirmaSinPago como booleano verdadero", async () => {
    vi.mocked(cambiarMedioPago).mockResolvedValue({ cambiado: true, numero: "VEL-1" });

    await accionPedido(envio({ intencion: "cambiarMedio", medioPago: "efectivo", confirmaSinPago: "true" }));

    expect(cambiarMedioPago).toHaveBeenCalledWith(12, { medioPago: "efectivo", confirmaSinPago: true });
  });

  test.each(["", "mercadopago", "constructor"])("cambiarMedio con el medio %j no llama a la API", async (medioPago) => {
    await expect(accionPedido(envio({ intencion: "cambiarMedio", medioPago }))).resolves.toEqual({
      codigo: "DATOS_INVALIDOS",
      intencion: "cambiarMedio",
    });

    expect(cambiarMedioPago).not.toHaveBeenCalled();
  });

  test("COMPROBANTE_INFORMADO vuelve como error para preguntarle a la dueña", async () => {
    vi.mocked(cambiarMedioPago).mockRejectedValue(new ErrorApi("COMPROBANTE_INFORMADO", 409));

    await expect(accionPedido(envio({ intencion: "cambiarMedio", medioPago: "efectivo" }))).resolves.toMatchObject({
      codigo: "COMPROBANTE_INFORMADO",
      intencion: "cambiarMedio",
    });
  });
});
