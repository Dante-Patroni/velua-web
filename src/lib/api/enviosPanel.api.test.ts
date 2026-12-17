import { beforeEach, describe, expect, it, vi } from "vitest";

import { cotizarEnvioCorreo } from "@/lib/api/enviosPanel.api";
import { apiFetch } from "@/lib/apiFetch";

vi.mock("@/lib/apiFetch", () => ({ apiFetch: vi.fn() }));

describe("cotizarEnvioCorreo", () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset();
  });

  it("envía por POST solo los productos, el CP y la marca del set: nunca un peso", async () => {
    vi.mocked(apiFetch).mockResolvedValue({});
    const señal = new AbortController().signal;
    const entrada = {
      items: [{ varianteId: 16, cantidad: 2 }],
      cp: "5800",
      cajaMinimaGrande: false,
    };

    await cotizarEnvioCorreo(entrada, señal);

    expect(apiFetch).toHaveBeenCalledWith("/admin/envios/cotizacion", {
      method: "POST",
      body: JSON.stringify(entrada),
      signal: señal,
    });
  });
});
