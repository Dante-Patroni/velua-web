import { beforeEach, describe, expect, it, vi } from "vitest";

import { cotizarCarrito } from "@/lib/api/cotizacion.api";
import { apiFetch } from "@/lib/apiFetch";

vi.mock("@/lib/apiFetch", () => ({ apiFetch: vi.fn() }));

describe("cotizarCarrito", () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset();
  });

  it("envía por POST solo ids y cantidades, sin precios", async () => {
    vi.mocked(apiFetch).mockResolvedValue({});
    const señal = new AbortController().signal;

    await cotizarCarrito([{ varianteId: 16, cantidad: 2 }], señal);

    expect(apiFetch).toHaveBeenCalledWith("/cotizar", {
      method: "POST",
      body: JSON.stringify({ items: [{ varianteId: 16, cantidad: 2 }] }),
      signal: señal,
    });
  });

  it("con envío por Correo manda `correo` sin zonaEnvioId, a domicilio y a sucursal", async () => {
    vi.mocked(apiFetch).mockResolvedValue({});
    const items = [{ varianteId: 16, cantidad: 1 }];

    await cotizarCarrito(items, undefined, {
      zonaEnvioId: 2,
      correo: { tipo: "domicilio", provincia: "X", cp: "5000" },
      medioPago: "mercadopago",
    });
    await cotizarCarrito(items, undefined, {
      correo: { tipo: "sucursal", provincia: "B", sucursal: "B0123" },
      medioPago: "transferencia",
    });

    const cuerpos = vi.mocked(apiFetch).mock.calls.map(([, opciones]) => JSON.parse(opciones!.body as string));

    expect(cuerpos[0]).toEqual({
      items,
      correo: { tipo: "domicilio", provincia: "X", cp: "5000" },
      medioPago: "mercadopago",
    });
    expect(cuerpos[0]).not.toHaveProperty("zonaEnvioId");
    expect(cuerpos[1]).toEqual({
      items,
      correo: { tipo: "sucursal", provincia: "B", sucursal: "B0123" },
      medioPago: "transferencia",
    });
  });

  it("con zona y medio de pago los manda junto con el carrito, para el checkout", async () => {
    vi.mocked(apiFetch).mockResolvedValue({});

    await cotizarCarrito([{ varianteId: 16, cantidad: 1 }], undefined, {
      zonaEnvioId: 2,
      medioPago: "mercadopago",
    });

    expect(apiFetch).toHaveBeenCalledWith("/cotizar", {
      method: "POST",
      body: JSON.stringify({
        items: [{ varianteId: 16, cantidad: 1 }],
        zonaEnvioId: 2,
        medioPago: "mercadopago",
      }),
      signal: undefined,
    });
  });
});
