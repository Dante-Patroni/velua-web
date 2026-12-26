import { Outlet, ScrollRestoration, useLoaderData } from "react-router-dom";

import { CarritoProvider } from "@/carrito/CarritoContext";
import { PrivacidadProvider } from "@/privacidad/PrivacidadProvider";
import { AvisoPrivacidad } from "./AvisoPrivacidad";
import type { cargarTiendaLayout } from "./TiendaLayout.action";
import { EncabezadoTienda } from "./EncabezadoTienda";
import { PieTienda } from "./PieTienda";
import { ScrollAlAncla } from "./ScrollAlAncla";
import { CLASE_RESERVA_AVISO } from "./AvisoPrivacidad.utils";
import { CLASE_RESERVA_BARRA_SET } from "./TiendaLayout.utils";
import { cn } from "@/lib/utils";

/**
 * @description Layout de la tienda pública: encabezado, contenido y pie. El
 * CarritoProvider vive acá y no en main.tsx, así el panel no carga nada de la
 * canasta. Mobile first. En el teléfono, si la página tiene la barra fija de un
 * set, deja abajo el lugar de la barra para que no tape el pie. Mientras el aviso
 * de privacidad está a la vista, reserva también su alto, en todas las pantallas. El
 * aviso va primero en el HTML (se ve abajo porque es fijo): con teclado o lector de
 * pantalla se llega a él antes de recorrer la tienda.
 * @returns El layout con el Outlet de la ruta hija.
 */
export function TiendaLayout() {
  const { categorias } = useLoaderData<typeof cargarTiendaLayout>();

  return (
    <PrivacidadProvider>
      <CarritoProvider>
        <div className={cn("flex min-h-dvh flex-col bg-crema", CLASE_RESERVA_AVISO, CLASE_RESERVA_BARRA_SET)}>
          <AvisoPrivacidad />
          <EncabezadoTienda categorias={categorias} />

          <main className="flex-1">
            <Outlet />
          </main>

          <PieTienda categorias={categorias} />
          <ScrollRestoration />
          <ScrollAlAncla />
        </div>
      </CarritoProvider>
    </PrivacidadProvider>
  );
}
