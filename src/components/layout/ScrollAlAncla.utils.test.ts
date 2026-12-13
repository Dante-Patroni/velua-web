import { describe, expect, it, vi } from "vitest";

import { desplazarAlAncla } from "./ScrollAlAncla.utils";

const documentoCon = (id: string, bajar = vi.fn()) => ({
  getElementById: (buscado: string) => (buscado === id ? { scrollIntoView: bajar } : null),
});

describe("desplazarAlAncla", () => {
  it("se desplaza hasta el elemento del ancla", () => {
    const bajar = vi.fn();

    expect(desplazarAlAncla("#devoluciones", documentoCon("devoluciones", bajar))).toBe(true);
    expect(bajar).toHaveBeenCalledOnce();
  });

  it("decodifica el ancla antes de buscarla", () => {
    expect(desplazarAlAncla("#qui%C3%A9n-vende", documentoCon("quién-vende"))).toBe(true);
  });

  it("tolera un ancla mal codificada", () => {
    expect(desplazarAlAncla("#100%", documentoCon("100%"))).toBe(true);
  });

  it.each(["", "#", "#no-existe"])("con %j no hace nada", (hash) => {
    expect(desplazarAlAncla(hash, documentoCon("devoluciones"))).toBe(false);
  });
});
