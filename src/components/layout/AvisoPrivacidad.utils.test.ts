import { describe, expect, it } from "vitest";

import { ALTO_AVISO_DE_RESPALDO, valorAltoAviso } from "./AvisoPrivacidad.utils";

describe("valorAltoAviso", () => {
  it("redondea hacia arriba, para no dejar una franja tapada", () => {
    expect(valorAltoAviso(96)).toBe("96px");
    expect(valorAltoAviso(96.2)).toBe("97px");
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    "con el alto medido en %s publica el respaldo conservador, nunca 0px",
    (alto) => {
      expect(valorAltoAviso(alto)).not.toBe("0px");
      expect(valorAltoAviso(alto)).toBe(ALTO_AVISO_DE_RESPALDO);
    },
  );

  it("el respaldo es de 10rem", () => {
    expect(ALTO_AVISO_DE_RESPALDO).toBe("10rem");
  });
});
