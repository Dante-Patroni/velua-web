import type { LoaderFunctionArgs } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listarProductosTienda } from "@/lib/api/catalogo.api";
import { ErrorApi } from "@/lib/apiFetch";
import { cargarBusqueda } from "@/pages/Tienda/Buscar.action";
import type { ListadoProductos } from "@/types";

vi.mock("@/lib/api/catalogo.api", () => ({ listarProductosTienda: vi.fn() }));

const listado = { datos: [], meta: { pagina: 1, limite: 12, total: 0 } } as unknown as ListadoProductos;

const argumentos = (consulta = "") =>
  ({
    request: new Request(`http://localhost/buscar${consulta}`),
    params: {},
    context: {},
  }) as unknown as LoaderFunctionArgs;

describe("cargarBusqueda", () => {
  beforeEach(() => {
    vi.mocked(listarProductosTienda).mockReset().mockResolvedValue(listado);
  });

  it("sin q no consulta la API", async () => {
    await expect(cargarBusqueda(argumentos())).resolves.toEqual({
      q: "",
      datos: [],
      meta: { pagina: 1, limite: 12, total: 0 },
    });

    expect(listarProductosTienda).not.toHaveBeenCalled();
  });

  it("con q vacío o solo espacios tampoco", async () => {
    await cargarBusqueda(argumentos("?q=%20%20%20"));

    expect(listarProductosTienda).not.toHaveBeenCalled();
  });

  it("pide los productos con la búsqueda normalizada y la página", async () => {
    await expect(cargarBusqueda(argumentos("?q=%20jab%C3%B3n%20%20lavanda&pagina=2"))).resolves.toEqual({
      q: "jabón lavanda",
      ...listado,
    });

    expect(listarProductosTienda).toHaveBeenCalledWith(
      { q: "jabón lavanda", pagina: 2, limite: 12 },
      expect.any(AbortSignal),
    );
  });

  it("recorta una búsqueda más larga que la que acepta la API", async () => {
    await cargarBusqueda(argumentos(`?q=${"a".repeat(200)}`));

    expect(vi.mocked(listarProductosTienda).mock.calls[0][0].q).toHaveLength(80);
  });

  it("pasa el texto tal cual al cliente de la API, que lo codifica con URLSearchParams", async () => {
    await cargarBusqueda(argumentos("?q=%25%26pagina%3D99"));

    expect(listarProductosTienda).toHaveBeenCalledWith(
      expect.objectContaining({ q: "%&pagina=99", pagina: 1 }),
      expect.any(AbortSignal),
    );
  });

  it("un error de la API sube al error boundary", async () => {
    vi.mocked(listarProductosTienda).mockRejectedValue(new ErrorApi("ERROR_DE_RED", 0));

    await expect(cargarBusqueda(argumentos("?q=jabon"))).rejects.toBeInstanceOf(ErrorApi);
  });
});
