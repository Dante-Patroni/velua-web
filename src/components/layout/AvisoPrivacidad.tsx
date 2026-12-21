import { Link } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { usePrivacidad } from "@/privacidad/usePrivacidad";
import { CLASE_OPCION_PRIVACIDAD } from "./AvisoPrivacidad.utils";

/**
 * @description Aviso de privacidad de la tienda (texto v1). Va en el flujo de la
 * página, arriba de todo: no es fijo ni flotante, así no tapa la barra de un set,
 * el pie ni el elemento con el foco. No bloquea nada, no tiene cierre y no roba el
 * foco. Rechazar y Aceptar son el mismo componente con las mismas clases.
 * @returns El aviso, o nada si ya hay una elección de la versión vigente.
 */
export function AvisoPrivacidad() {
  const { avisoVisible, elegir } = usePrivacidad();

  if (!avisoVisible) return null;

  return (
    <section
      aria-label="Aviso de privacidad"
      className="border-b border-borde bg-crema-calida text-sm text-texto-suave"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between md:gap-8 md:px-8">
        <p className="max-w-3xl">
          <strong className="font-medium text-tinta">Tu privacidad.</strong>{" "}
          Usamos solo lo necesario para que la tienda funcione. Si aceptás,
          cuando compres le avisaremos a Meta (Facebook e Instagram) de esa
          compra —el importe, tu mail convertido en un código (hash) y el tipo de navegador— para medir
          nuestros anuncios. Si rechazás, comprás igual.
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Button
            variante="secundario"
            tamano="chico"
            className={CLASE_OPCION_PRIVACIDAD}
            onClick={() => elegir(false)}
          >
            Rechazar
          </Button>
          <Button
            variante="secundario"
            tamano="chico"
            className={CLASE_OPCION_PRIVACIDAD}
            onClick={() => elegir(true)}
          >
            Aceptar
          </Button>
          <Link
            to="/informacion#privacidad"
            className="text-dorado-texto underline underline-offset-4 hover:text-tinta"
          >
            Más información
          </Link>
        </div>
      </div>
    </section>
  );
}
