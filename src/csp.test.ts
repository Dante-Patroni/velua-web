import { describe, expect, test } from "vitest";

import indexHtml from "../index.html?raw";
import vercelJson from "../vercel.json?raw";

/**
 * La CSP del sitio, leída de vercel.json: la que manda Vercel en cada respuesta.
 * Si cambia, este test obliga a revisarla a propósito.
 */
const csp = (): Map<string, string[]> => {
  const config = JSON.parse(vercelJson) as {
    headers: { headers: { key: string; value: string }[] }[];
  };
  const valor = config.headers
    .flatMap((h) => h.headers)
    .find((h) => h.key === "Content-Security-Policy")?.value;
  expect(valor).toBeTruthy();
  return new Map(
    (valor as string)
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((partes) => partes[0])
      .map(([nombre, ...fuentes]) => [nombre, fuentes]),
  );
};

describe("CSP del sitio", () => {
  test("las fuentes y los estilos salen solo del propio sitio (sin Google Fonts)", () => {
    expect(csp().get("font-src")).toEqual(["'self'"]);
    expect(csp().get("style-src")).toEqual(["'self'"]);
  });

  test("ninguna directiva permite scripts o estilos en línea, eval ni comodines", () => {
    for (const [nombre, fuentes] of csp()) {
      expect(fuentes, nombre).not.toContain("'unsafe-inline'");
      expect(fuentes, nombre).not.toContain("'unsafe-eval'");
      expect(fuentes, nombre).not.toContain("*");
    }
  });

  test("los scripts solo del propio sitio y la página no se puede embeber", () => {
    expect(csp().get("script-src")).toEqual(["'self'"]);
    expect(csp().get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp().get("object-src")).toEqual(["'none'"]);
  });

  test("el HTML no carga nada de Google Fonts", () => {
    expect(indexHtml).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  });
});
