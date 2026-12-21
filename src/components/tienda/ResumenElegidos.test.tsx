import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ResumenElegidos } from "./ResumenElegidos";

const renderizar = (elegidos: { varianteId: number; nombre: string; cantidad: number }[]) =>
  renderToStaticMarkup(<ResumenElegidos parteNombre="Jabones" elegidos={elegidos} onQuitar={() => {}} />);

describe("ResumenElegidos", () => {
  it("no muestra nada si no se eligió nada", () => {
    expect(renderizar([])).toBe("");
  });

  it("muestra cada elegido con su cantidad y una × con nombre accesible", () => {
    const html = renderizar([
      { varianteId: 1, nombre: "Lavanda (100 g)", cantidad: 2 },
      { varianteId: 2, nombre: "Coco (100 g)", cantidad: 1 },
    ]);

    expect(html).toContain("Lavanda (100 g)");
    expect(html).toContain('aria-label="Quitar las 2 Lavanda (100 g) de Jabones"');
    expect(html).toContain('aria-label="Quitar Coco (100 g) de Jabones"');
  });

  it("escapa el HTML de un nombre", () => {
    const html = renderizar([{ varianteId: 1, nombre: "<img src=x onerror=alert(1)>", cantidad: 1 }]);

    expect(html).not.toContain("<img src=x onerror=");
  });
});
