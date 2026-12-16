import { useState } from "react";
import type { FetcherWithComponents } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { formatearPrecio } from "@/lib/formato";
import { obtenerMensajeError } from "@/lib/mappings";
import type { ErrorAccionPedido } from "@/pages/Admin/Pedido.action";
import type { AccionesPedido } from "@/pages/Admin/Pedido.utils";

import { textoErrorCobro } from "./VentaEnPersona.utils";

type Fetcher = FetcherWithComponents<ErrorAccionPedido | null>;

/**
 * @description Acciones de una venta en persona con el pago pendiente: registrar
 * el cobro en efectivo y cambiar el medio de pago. Cada formulario tiene su
 * fetcher, así el error aparece junto a su botón. El total es el que mandó la
 * API: se muestra y se reenvía como `totalVisto`, nunca se calcula. Si el total
 * cambió, la API lo informa y la pantalla se recarga con el nuevo. Si el medio
 * actual es transferencia con aviso de la compradora, la API pide confirmar que
 * el dinero no llegó: se le pregunta a la dueña y se reenvía con esa
 * confirmación.
 * @param props Lo que necesita para dibujarse.
 * @param props.total Total del pedido, tal como lo manda la API.
 * @param props.acciones Qué se puede hacer, según accionesDelPedido.
 * @param props.mostrarCobro True si se dibuja el formulario de cobro.
 * @param props.mostrarMedio True si se dibuja el cambio de medio.
 * @param props.cobro Fetcher del cobro.
 * @param props.medio Fetcher del cambio de medio.
 * @param props.enviando True si hay una petición en curso en el bloque de acciones.
 * @returns Los formularios que correspondan.
 */
export function VentaEnPersona({
  total,
  acciones,
  mostrarCobro,
  mostrarMedio,
  cobro,
  medio,
  enviando,
}: {
  total: string;
  acciones: AccionesPedido;
  mostrarCobro: boolean;
  mostrarMedio: boolean;
  cobro: Fetcher;
  medio: Fetcher;
  enviando: boolean;
}) {
  const errorCobro = cobro.data ?? undefined;
  const errorMedio = medio.data ?? undefined;
  const nuevoMedio = acciones.cambiarMedioA;
  const preguntaBanco = errorMedio?.codigo === "COMPROBANTE_INFORMADO";

  // El estado del fetcher llega diferido: un segundo clic entra antes de que el
  // botón se entere. Esta marca lo deshabilita en el mismo evento del envío, y se
  // suelta cuando el fetcher vuelve a quedar libre.
  const [cobroEnviado, setCobroEnviado] = useState(false);
  const [estadoPrevio, setEstadoPrevio] = useState(cobro.state);
  if (estadoPrevio !== cobro.state) {
    setEstadoPrevio(cobro.state);
    if (cobro.state === "idle") setCobroEnviado(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-medium text-tinta">Venta en persona</h3>

      {mostrarCobro && (
        <details>
          <summary className="cursor-pointer text-sm text-dorado-texto">Registrar cobro</summary>
          <cobro.Form method="post" className="mt-3 flex flex-col gap-3" onSubmit={() => setCobroEnviado(true)}>
            <input type="hidden" name="intencion" value="cobrarEfectivo" />
            <input type="hidden" name="totalVisto" value={total} />
            <p className="text-sm text-tinta">¿Cobraste {formatearPrecio(total)} en efectivo?</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={enviando || cobroEnviado} className="w-auto">
                {cobro.state === "idle" && !cobroEnviado ? "Sí, cobré" : "Guardando…"}
              </Button>
              {errorCobro && (
                <span role="alert" className="text-sm text-error">
                  {textoErrorCobro(errorCobro)}
                </span>
              )}
            </div>
          </cobro.Form>
        </details>
      )}

      {mostrarMedio && nuevoMedio && (
        <medio.Form method="post" className="flex flex-col gap-3">
          <input type="hidden" name="intencion" value="cambiarMedio" />
          <input type="hidden" name="medioPago" value={nuevoMedio} />
          {preguntaBanco && <input type="hidden" name="confirmaSinPago" value="true" />}
          {preguntaBanco && (
            <p role="alert" className="text-sm text-error">
              La compradora avisó que transfirió. ¿Revisaste el banco y la plata no llegó?
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variante="secundario" disabled={enviando} className="w-auto">
              {medio.state !== "idle"
                ? "Guardando…"
                : preguntaBanco
                  ? `Sí, no llegó: cambiar a ${nuevoMedio}`
                  : `Cambiar a ${nuevoMedio}`}
            </Button>
            {errorMedio && !preguntaBanco && (
              <span role="alert" className="text-sm text-error">
                {obtenerMensajeError(errorMedio.codigo, "panel")}
              </span>
            )}
          </div>
        </medio.Form>
      )}
    </div>
  );
}
