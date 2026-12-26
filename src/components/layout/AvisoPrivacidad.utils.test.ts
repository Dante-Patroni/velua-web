import { describe, expect, it } from "vitest";

import { valorAltoAviso } from "./AvisoPrivacidad.utils";

describe("valorAltoAviso", () => {
  it("redondea hacia arriba, para no dejar una franja tapada", () => {
    expect(valorAltoAviso(96)).toBe("96px");
    expect(valorAltoAviso(96.2)).toBe("97px");
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])("toma %s como 0px", (alto) => {
    expect(valorAltoAviso(alto)).toBe("0px");
  });
});
