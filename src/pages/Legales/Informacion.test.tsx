import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { ENLACES_AYUDA, ENLACES_LEGALES } from "@/lib/mappings";

import { rutasTienda } from "@/app/rutasTienda";

import { Informacion } from "./Informacion";

const html = renderToStaticMarkup(
  <MemoryRouter>
    <Informacion />
  </MemoryRouter>,
);

describe("página de información", () => {
  it("tiene las cuatro secciones comerciales y la de privacidad con sus anclas", () => {
    for (const titulo of ["Quién vende", "Cómo se compra", "Arrepentimiento y devoluciones", "Reclamos", "Privacidad"]) {
      expect(html).toContain(`>${titulo}</h2>`);
    }
    expect(html).toContain('<section id="privacidad"');
    expect(html).toContain('<section id="devoluciones"');
  });

  it("enlaza al botón de arrepentimiento y al contacto, y los enlaces externos no filtran el origen", () => {
    expect(html).toContain('href="/arrepentimiento"');
    expect(html).toContain('href="mailto:veluanature@gmail.com"');
    expect(html).toMatch(/<a href="https:\/\/autogestion\.produccion\.gob\.ar\/consumidores"[^>]*rel="noopener noreferrer"/);
  });
});

describe("enlaces legales del pie", () => {
  it("Términos lleva a /informacion y Privacidad a su ancla", () => {
    const rutas = Object.fromEntries(ENLACES_LEGALES.map(({ texto, ruta }) => [texto, ruta]));

    expect(rutas["Términos y condiciones"]).toBe("/informacion");
    expect(rutas["Política de privacidad"]).toBe("/informacion#privacidad");
    expect(ENLACES_LEGALES[0].ruta).toBe("/arrepentimiento");
  });
});

describe("enlace de devoluciones del pie", () => {
  it("lleva al ancla de la sección y ya no apunta a /cambios", () => {
    const rutas = Object.fromEntries(ENLACES_AYUDA.map(({ texto, ruta }) => [texto, ruta]));

    expect(rutas["Devoluciones"]).toBe("/informacion#devoluciones");
    expect(ENLACES_AYUDA.some(({ ruta }) => ruta === "/cambios")).toBe(false);
  });
});

describe("rutas viejas de la tienda", () => {
  const ruta = (path: string) => rutasTienda[0].children![0].children!.find((r) => r.path === path)!;
  const destino = async (path: string) => {
    const respuesta = (await (ruta(path).loader as () => Response | Promise<Response>)()) as Response;
    return respuesta.headers.get("Location");
  };

  it.each([
    ["terminos", "/informacion"],
    ["privacidad", "/informacion#privacidad"],
    ["cambios", "/informacion#devoluciones"],
  ])("/%s redirige a %s", async (path, esperado) => {
    expect(await destino(path)).toBe(esperado);
  });
});

describe("textos de privacidad (v1)", () => {
  const plano = html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

  it("explican qué se le avisa a Meta, qué no, y cómo cambiar la elección", () => {
    expect(plano).toContain("Si lo aceptás en el aviso de privacidad");
    expect(plano).toContain("el cambio vale para las compras siguientes");
    expect(plano).toContain(
      "tu mail convertido en un código (hash), que no viaja legible y que Meta usa para reconocer tu cuenta,",
    );
    expect(plano).not.toContain("mail cifrado");
    expect(plano).toContain("Meta Platforms, Inc.");
    expect(plano).toContain("Meta no recibe tu nombre, teléfono, DNI, dirección ni qué productos compraste");
    expect(plano).toContain("Preferencias de privacidad");
  });

  it("ya no dice que no se usan para publicidad", () => {
    expect(plano).not.toContain("ni los usamos para publicidad");
    expect(plano).not.toContain("Solo lo necesario para cumplir con tu pedido");
    expect(plano).toContain("Lo necesario para cumplir con tu pedido");
  });
});
