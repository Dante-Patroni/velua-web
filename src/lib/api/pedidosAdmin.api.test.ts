import { beforeEach, describe, expect, it, vi } from "vitest";

import { confirmarPago, registrarAviso } from "@/lib/api/pedidosAdmin.api";
import { apiFetch } from "@/lib/apiFetch";
import type { ConfirmacionPagoEntrada } from "@/types";

vi.mock("@/lib/apiFetch", () => ({ apiFetch: vi.fn() }));

describe("pago por transferencia desde el panel", () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset();
    vi.mocked(apiFetch).mockResolvedValue({});
  });

  it("registrarAviso hace POST a la ruta del aviso, sin cuerpo", async () => {
    await registrarAviso(12);

    expect(apiFetch).toHaveBeenCalledWith("/admin/pedidos/12/aviso", { method: "POST" });
  });

  it("confirmarPago hace POST con verificadoEnBanco y el número, y nada más", async () => {
    // Un objeto con campos de más, como si alguien los agregara al formulario.
    const entrada = {
      verificadoEnBanco: true,
      numeroOperacion: "ABC123",
      usuarioId: 999999,
      estadoPago: "aprobado",
    } as unknown as ConfirmacionPagoEntrada;

    await confirmarPago(12, entrada);

    expect(apiFetch).toHaveBeenCalledWith("/admin/pedidos/12/pago-confirmado", {
      method: "POST",
      body: JSON.stringify({ verificadoEnBanco: true, numeroOperacion: "ABC123" }),
    });
  });

  it("pagoCompartido viaja solo si es true, con la huella tal como vino", async () => {
    await confirmarPago(12, {
      verificadoEnBanco: true,
      numeroOperacion: "ABC123",
      pagoCompartido: true,
      pedidosVistos: [41, 44],
      sumaVista: "31200.00",
    });

    expect(apiFetch).toHaveBeenLastCalledWith("/admin/pedidos/12/pago-confirmado", {
      method: "POST",
      body: JSON.stringify({
        verificadoEnBanco: true,
        numeroOperacion: "ABC123",
        pagoCompartido: true,
        pedidosVistos: [41, 44],
        sumaVista: "31200.00",
      }),
    });
  });

  it("sin pagoCompartido la huella no viaja, aunque venga en la entrada: la API daría 400", async () => {
    await confirmarPago(12, {
      verificadoEnBanco: true,
      numeroOperacion: "ABC123",
      pedidosVistos: [41],
      sumaVista: "31200.00",
    });

    const cuerpo = JSON.parse(String(vi.mocked(apiFetch).mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
    expect(cuerpo).toEqual({ verificadoEnBanco: true, numeroOperacion: "ABC123" });
  });

  it.each([false, "true", 1, null])("pagoCompartido %j no viaja: la API lo rechazaría con 400", async (valor) => {
    const entrada = {
      verificadoEnBanco: true,
      numeroOperacion: "ABC123",
      pagoCompartido: valor,
      pedidosVistos: [41],
      sumaVista: "31200.00",
    };

    await confirmarPago(12, entrada as unknown as ConfirmacionPagoEntrada);

    const cuerpo = JSON.parse(String(vi.mocked(apiFetch).mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
    expect(cuerpo).not.toHaveProperty("pagoCompartido");
    expect(cuerpo).not.toHaveProperty("pedidosVistos");
    expect(cuerpo).not.toHaveProperty("sumaVista");
  });
});
