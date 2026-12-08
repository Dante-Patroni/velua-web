import type { ActionFunctionArgs } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { solicitarArrepentimiento } from "@/lib/api/arrepentimientos.api";
import { ErrorApi } from "@/lib/apiFetch";
import { obtenerMensajeError } from "@/lib/mappings";

import { enviarArrepentimiento } from "./Arrepentimiento.action";

vi.mock("@/lib/api/arrepentimientos.api", () => ({ solicitarArrepentimiento: vi.fn() }));

const enviar = (campos: Record<string, string>) =>
  enviarArrepentimiento({
    request: new Request("http://localhost/arrepentimiento", { method: "POST", body: new URLSearchParams(campos) }),
    params: {},
    context: {},
  } as unknown as ActionFunctionArgs);

const minimos = { nombre: " Ana Prueba ", email: "ana@velua.test", pedidoNumero: "", telefono: "  ", motivo: "" };

describe("enviarArrepentimiento", () => {
  beforeEach(() => {
    vi.mocked(solicitarArrepentimiento).mockReset();
  });

  it("no manda los opcionales vacíos y devuelve el código de trámite", async () => {
    vi.mocked(solicitarArrepentimiento).mockResolvedValue({ codigo: "ARR-K7Q2XM", creadoEn: "2026-12-08T12:00:00Z" });

    await expect(enviar(minimos)).resolves.toEqual({ ok: true, codigo: "ARR-K7Q2XM" });
    expect(solicitarArrepentimiento).toHaveBeenCalledWith({ nombre: "Ana Prueba", email: "ana@velua.test" });
  });

  it("devuelve el código de error y el detalle por campo", async () => {
    const details = { pedidoNumero: "El número de pedido tiene la forma VEL-XXXXXX" };
    vi.mocked(solicitarArrepentimiento).mockRejectedValue(new ErrorApi("DATOS_INVALIDOS", 400, details));

    await expect(enviar(minimos)).resolves.toEqual({ ok: false, codigo: "DATOS_INVALIDOS", details });
  });

  it("ante un fallo que no es de la API devuelve un error desconocido", async () => {
    vi.mocked(solicitarArrepentimiento).mockRejectedValue(new Error("x"));

    await expect(enviar(minimos)).resolves.toEqual({ ok: false, codigo: "ERROR_DESCONOCIDO" });
  });

  it("el límite de solicitudes tiene su propio mensaje", () => {
    expect(obtenerMensajeError("LIMITE_SUPERADO", "arrepentimiento")).toContain("solicitudes");
  });
});
