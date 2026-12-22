import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { WHATSAPP_NUMERO } from "@/lib/mappings";
import { enlaceWhatsApp } from "@/lib/utils";
import { AvisoRetiro } from "./AvisoRetiro";
import { MENSAJE_RETIRO } from "./AvisoRetiro.utils";

describe("AvisoRetiro", () => {
  const html = renderToStaticMarkup(<AvisoRetiro />);
  const enlace = enlaceWhatsApp(WHATSAPP_NUMERO, MENSAJE_RETIRO)!;

  it("dice el texto pedido", () => {
    expect(html.replace(/<[^>]+>/g, "")).toBe(
      "¿Estás cerca de Río Cuarto? Elegí Retiro y coordinamos por WhatsApp.",
    );
  });

  it("usa el mismo link de WhatsApp de la tienda, con el mensaje codificado y sin filtrar el origen", () => {
    expect(enlace).toContain(`?text=${encodeURIComponent(MENSAJE_RETIRO)}`);
    expect(html).toContain(`href="${enlace.replace(/&/g, "&amp;")}"`);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
});
