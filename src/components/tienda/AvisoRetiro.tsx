import { WHATSAPP_NUMERO } from "@/lib/mappings";
import { enlaceWhatsApp } from "@/lib/utils";
import { MENSAJE_RETIRO } from "./AvisoRetiro.utils";

/**
 * @description Texto del checkout junto a las opciones de entrega: invita a
 * quien está en los alrededores de Río Cuarto a elegir Retiro y coordinar por WhatsApp. Es
 * solo texto: el checkout no decide nada por el código postal, eso lo controla la API.
 * @returns El párrafo, o nada si la tienda no tiene número de WhatsApp.
 */
export function AvisoRetiro() {
  const whatsapp = enlaceWhatsApp(WHATSAPP_NUMERO, MENSAJE_RETIRO);

  if (!whatsapp) return null;

  return (
    <p className="text-sm text-texto-suave">
      ¿Estás en los alrededores de Río Cuarto? Elegí Retiro y coordinamos por{" "}
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-dorado-texto underline decoration-dorado-hondo decoration-2 underline-offset-4 hover:text-tinta"
      >
        WhatsApp
      </a>
      .
    </p>
  );
}
