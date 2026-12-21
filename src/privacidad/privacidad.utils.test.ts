import { describe, expect, it } from "vitest";

import { alElegir, alReabrir, avisoVisibleEn } from "./privacidad.utils";

describe("estado del aviso de privacidad", () => {
  it("sin elección el aviso se ve", () => {
    expect(avisoVisibleEn({ eleccion: null, reabierto: false })).toBe(true);
  });

  it("elegir guarda true o false y oculta el aviso", () => {
    expect(alElegir(true)).toEqual({ eleccion: true, reabierto: false });
    expect(alElegir(false)).toEqual({ eleccion: false, reabierto: false });
    expect(avisoVisibleEn(alElegir(false))).toBe(false);
  });

  it("reabrir desde el pie muestra el aviso y conserva la elección hasta que se vuelva a elegir", () => {
    const reabierto = alReabrir(alElegir(false));

    expect(reabierto).toEqual({ eleccion: false, reabierto: true });
    expect(avisoVisibleEn(reabierto)).toBe(true);
    expect(alElegir(true)).toEqual({ eleccion: true, reabierto: false });
    expect(avisoVisibleEn(alElegir(true))).toBe(false);
  });
});
