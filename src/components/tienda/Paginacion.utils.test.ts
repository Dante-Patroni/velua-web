import { describe, expect, it } from "vitest";

import { busquedaDePagina } from "./Paginacion.utils";

describe("busquedaDePagina", () => {
  it("sin otros parámetros, solo cambia la página", () => {
    expect(busquedaDePagina("", 3)).toBe("?pagina=3");
    expect(busquedaDePagina("?pagina=3", 4)).toBe("?pagina=4");
  });

  it("la página 1 no lleva pagina=", () => {
    expect(busquedaDePagina("?pagina=2", 1)).toBe("");
  });

  it("conserva la búsqueda al cambiar de página", () => {
    expect(busquedaDePagina("?q=lavanda", 2)).toBe("?q=lavanda&pagina=2");
    expect(busquedaDePagina("?q=lavanda&pagina=2", 1)).toBe("?q=lavanda");
  });

  it("conserva la búsqueda codificada, sin decodificarla en la URL", () => {
    expect(busquedaDePagina("?q=jab%C3%B3n+%26+miel", 2)).toBe("?q=jab%C3%B3n+%26+miel&pagina=2");
  });
});
