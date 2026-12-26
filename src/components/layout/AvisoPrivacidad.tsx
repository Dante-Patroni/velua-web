import { useRef } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { usePrivacidad } from "@/privacidad/usePrivacidad";
import { ATRIBUTO_AVISO_PRIVACIDAD, CLASE_OPCION_PRIVACIDAD } from "./AvisoPrivacidad.utils";
import { useReservaAviso } from "./useReservaAviso";

/** La barra del aviso, ya a la vista. Separada para medirla solo mientras existe. */
function BarraPrivacidad({ elegir }: { elegir: (marketing: boolean) => void }) {
  const barra = useRef<HTMLElement>(null);

  useReservaAviso(barra);

  return (
    <section
      ref={barra}
      aria-label="Aviso de privacidad"
      {...{ [ATRIBUTO_AVISO_PRIVACIDAD]: "" }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-borde bg-crema-calida pb-[env(safe-area-inset-bottom)] text-xs text-texto-suave md:text-sm"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:justify-between md:gap-8 md:px-8 md:py-4">
        <div className="max-w-3xl">
          <p>
            <strong className="font-medium text-tinta">Tu privacidad nos importa 💚</strong>
          </p>
          <p>
            Queremos mejorar nuestra tienda y saber si nuestros anuncios llegan a las personas interesadas en nuestros
            productos.
          </p>
          <p>
            Si aceptás, compartiremos con Facebook e Instagram información sobre tus compras para medir el resultado de
            nuestros anuncios. Podés comprar igualmente si preferís no aceptar.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Button
            variante="secundario"
            tamano="chico"
            className={CLASE_OPCION_PRIVACIDAD}
            onClick={() => elegir(false)}
          >
            No, gracias
          </Button>
          <Button
            variante="secundario"
            tamano="chico"
            className={CLASE_OPCION_PRIVACIDAD}
            onClick={() => elegir(true)}
          >
            Sí, acepto
          </Button>
          <Link
            to="/informacion#privacidad"
            className="text-dorado-texto underline underline-offset-4 hover:text-tinta"
          >
            Más información sobre el uso de tus datos
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * @description Aviso de privacidad de la tienda (texto v2): una barra fija en la
 * base de la pantalla que queda hasta que la clienta elige. No bloquea (sin
 * fondo oscuro ni modal), no tapa nada (el layout reserva su alto abajo y la
 * barra de un set se apoya encima), no tiene cierre y no roba ni atrapa el
 * foco. «No, gracias» y «Sí, acepto» son el mismo componente con las mismas clases.
 * @returns El aviso, o nada si ya hay una elección de la versión vigente.
 */
export function AvisoPrivacidad() {
  const { avisoVisible, elegir } = usePrivacidad();

  if (!avisoVisible) return null;

  return <BarraPrivacidad elegir={elegir} />;
}
