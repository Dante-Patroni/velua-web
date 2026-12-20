import type { ActionFunctionArgs } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api/catalogoAdmin.api";
import { ErrorApi } from "@/lib/apiFetch";
import { accionSet } from "./Set.action";

vi.mock("@/lib/api/catalogoAdmin.api", () => ({
  guardarCombo: vi.fn(async () => ({
    varianteId: 40,
    esSet: true,
    disponible: true,
    partes: [],
    ofrecidaPor: [],
    avisos: [],
  })),
  listarCategoriasAdmin: vi.fn(),
  obtenerCombo: vi.fn(),
  obtenerProducto: vi.fn(),
}));

const pedir = (
  pares: Array<[string, string]>,
  params = { id: "7", varianteId: "40" },
) => {
  const datos = new FormData();
  for (const [k, v] of pares) datos.append(k, v);
  const request = new Request(
    "http://localhost/admin/productos/7/variantes/40/set",
    {
      method: "POST",
      body: datos,
    },
  );
  return accionSet({ params, request } as unknown as ActionFunctionArgs);
};

const PARTES = [{ nombre: "Jabones", cantidad: 2, opciones: [12, 13] }];

describe("accionSet", () => {
  beforeEach(() => vi.mocked(api.guardarCombo).mockClear());

  it("guardar: manda las partes validadas", async () => {
    const r = await pedir([
      ["intencion", "guardar"],
      ["partes", JSON.stringify(PARTES)],
    ]);

    expect(api.guardarCombo).toHaveBeenCalledWith(7, 40, PARTES);
    expect(r).toMatchObject({ ok: true, intencion: "guardar" });
  });

  it("W2: partes con forma rara no llegan a la API", async () => {
    const r = await pedir([
      ["intencion", "guardar"],
      ["partes", JSON.stringify([{ ...PARTES[0], precio: "1.00" }])],
    ]);

    expect(api.guardarCombo).not.toHaveBeenCalled();
    expect(r).toMatchObject({ ok: false, codigo: "DATOS_INVALIDOS" });
  });

  it("W5: guardar con la lista vacía no borra el set", async () => {
    const r = await pedir([
      ["intencion", "guardar"],
      ["partes", "[]"],
    ]);

    expect(api.guardarCombo).not.toHaveBeenCalled();
    expect(r).toMatchObject({ ok: false });
  });

  it("quitar: el único camino que manda la lista vacía", async () => {
    await pedir([["intencion", "quitar"]]);

    expect(api.guardarCombo).toHaveBeenCalledWith(7, 40, []);
  });

  it.each([
    [{ id: "7", varianteId: "../1" }],
    [{ id: "abc", varianteId: "40" }],
    [{ id: "7", varianteId: undefined }],
  ])("ids de ruta inválidos (%o): no se manda nada", async (params) => {
    const r = await pedir(
      [["intencion", "quitar"]],
      params as { id: string; varianteId: string },
    );

    expect(api.guardarCombo).not.toHaveBeenCalled();
    expect(r).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
  });

  it("una intención desconocida no manda nada", async () => {
    await pedir([["intencion", "borrar"]]);
    expect(api.guardarCombo).not.toHaveBeenCalled();
  });

  it("W1: el 403 de la API vuelve como error para mostrar", async () => {
    vi.mocked(api.guardarCombo).mockRejectedValueOnce(
      new ErrorApi("SIN_PERMISO", 403),
    );

    const r = await pedir([
      ["intencion", "guardar"],
      ["partes", JSON.stringify(PARTES)],
    ]);

    expect(r).toMatchObject({
      ok: false,
      codigo: "SIN_PERMISO",
      intencion: "guardar",
    });
  });

  it("DATOS_INVALIDOS de la API trae el detalle de las partes", async () => {
    vi.mocked(api.guardarCombo).mockRejectedValueOnce(
      new ErrorApi("DATOS_INVALIDOS", 400, {
        partes: "Una opción es otro set",
      }),
    );

    const r = await pedir([
      ["intencion", "guardar"],
      ["partes", JSON.stringify(PARTES)],
    ]);

    expect(r).toMatchObject({
      ok: false,
      details: { partes: "Una opción es otro set" },
    });
  });
});
