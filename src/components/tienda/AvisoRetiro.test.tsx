import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { enlaceWhatsApp } from "@/lib/utils";

// El número sale de VITE_WHATSAPP y se lee una vez al cargar el módulo: se simula
// acá para que el test dé lo mismo con o sin .env (en la CI no hay .env).
const NUMERO_DE_PRUEBA = "+54 9 358 000-0000";
const config = vi.hoisted(() => ({ numero: "" }));

vi.mock("@/lib/mappings", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/mappings")>()),
  get WHATSAPP_NUMERO() {
    return config.numero;
  },
}));

import { AvisoRetiro } from "./AvisoRetiro";
import { MENSAJE_RETIRO } from "./AvisoRetiro.utils";

describe("AvisoRetiro con número de WhatsApp", () => {
  beforeEach(() => {
    config.numero = NUMERO_DE_PRUEBA;
  });

  it("dice el texto pedido", () => {
    const html = renderToStaticMarkup(<AvisoRetiro />);

    expect(html.replace(/<[^>]+>/g, "")).toBe(
      "¿Estás en los alrededores de Río Cuarto? Elegí Retiro y coordinamos por WhatsApp.",
    );
  });

  it("usa el link de WhatsApp de la tienda, con el mensaje codificado y sin filtrar el origen", () => {
    const html = renderToStaticMarkup(<AvisoRetiro />);
    const enlace = enlaceWhatsApp(NUMERO_DE_PRUEBA, MENSAJE_RETIRO)!;

    expect(enlace).toBe(`https://wa.me/5493580000000?text=${encodeURIComponent(MENSAJE_RETIRO)}`);
    expect(html).toContain(`href="${enlace}"`);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
});

describe("AvisoRetiro sin número de WhatsApp", () => {
  it.each(["", "  "])("no muestra nada con el número %j: falla cerrado y en silencio", (numero) => {
    config.numero = numero;

    expect(renderToStaticMarkup(<AvisoRetiro />)).toBe("");
  });
});
