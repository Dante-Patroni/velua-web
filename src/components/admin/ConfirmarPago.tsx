import { useState } from "react";
import { Link, type FetcherWithComponents } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { ErrorCampo } from "@/components/ui/ErrorCampo";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { formatearPrecio } from "@/lib/formato";
import {
  ETIQUETAS_ESTADO_PAGO,
  ETIQUETAS_ESTADO_PEDIDO,
  RECORDATORIO_CONFIRMAR_PAGO,
  obtenerMensajeError,
} from "@/lib/mappings";
import { falloPendiente } from "@/pages/Admin/VentaNueva.utils";
import type { ErrorAccionPedido } from "@/pages/Admin/Pedido.action";

import { errorJuntoAlBoton, esNumeroLibre, pedidoNoSuma, tieneGrupo } from "./ConfirmarPago.utils";

/**
 * Recordatorio de la regla antes de confirmar. Va justo arriba del botón, en los dos pasos.
 */
function Recordatorio() {
  return (
    <p role="note" className="rounded-lg border border-dorado-hondo bg-crema-calida p-3 text-sm text-tinta">
      {RECORDATORIO_CONFIRMAR_PAGO}
    </p>
  );
}

/**
 * @description Formulario para confirmar que una transferencia entró. Pide el
 * número de operación del comprobante. Si otros pedidos ya usan ese número, la
 * API responde OPERACION_YA_USADA y la pantalla pasa a mostrar esos pedidos con
 * su suma, para que la dueña decida: corregir el número o confirmar que la
 * transferencia es compartida. Al confirmarla, se reenvía lo que ella vio (los id
 * y la suma, tal como vinieron). Si entre tanto el grupo cambió, la API responde
 * GRUPO_CAMBIO: se muestra el grupo nuevo con la casilla destildada, para que
 * revise el banco de nuevo; y si el número quedó libre, se vuelve al primer paso.
 * La suma la calcula la API; acá solo se formatea.
 * Los dos botones se deshabilitan mientras viaja cualquier petición.
 * @param props Lo que necesita para dibujarse.
 * @param props.total Total de este pedido, tal como lo manda la API.
 * @param props.fetcher Fetcher del formulario de confirmación.
 * @param props.enviando true si hay una petición en curso en el bloque de acciones.
 * @returns El formulario, o el segundo paso si el número ya lo usan otros pedidos.
 */
export function ConfirmarPago({
  total,
  fetcher,
  enviando,
}: {
  total: string;
  fetcher: FetcherWithComponents<ErrorAccionPedido | null>;
  enviando: boolean;
}) {
  const error = fetcher.data ?? undefined;
  // "Corregir el número" descarta este error; uno nuevo, aunque sea igual, vuelve a mostrarse.
  const [descartado, setDescartado] = useState<ErrorAccionPedido | null>(null);
  const conGrupo = falloPendiente(tieneGrupo(error) ? error : null, descartado);
  // La casilla del segundo paso se destilda con cada respuesta nueva: si el grupo
  // cambió, confirmar lo de antes no vale, hay que revisar el banco otra vez.
  const [verificado, setVerificado] = useState(false);
  const [grupoVisto, setGrupoVisto] = useState(conGrupo);
  if (grupoVisto !== conGrupo) {
    setGrupoVisto(conGrupo);
    setVerificado(false);
  }
  const errorNumero = error?.details?.numeroOperacion;
  const pedidoEnRevision = error?.codigo === "REVISION_DE_PAGO_PENDIENTE" ? error.details?.pedido : undefined;
  // El OPERACION_YA_USADA ya se mostró en el segundo paso. Al corregir el número esa
  // lista desaparece, y el aviso que la nombra no puede quedar colgado junto al botón.
  const errorDelBoton = errorJuntoAlBoton(error);

  if (conGrupo?.grupo) {
    const { pedidos, sumaConEste } = conGrupo.grupo;

    return (
      <div className="mt-3 flex flex-col gap-3">
        <p role="alert" className="text-sm text-error">
          {obtenerMensajeError(conGrupo.codigo, "confirmacion")}
        </p>
        <p className="text-sm text-tinta">
          Número de operación: <strong className="font-medium">{conGrupo.numeroOperacion}</strong>
        </p>

        <ul className="divide-y divide-borde rounded-lg border border-borde bg-crema-clara px-3">
          {pedidos.map((pedido) => (
            <li key={pedido.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <div>
                {/* Otra pestaña: así el segundo paso sigue a la vista. noreferrer: no manda la URL de este pedido. */}
                <Link
                  to={`/admin/pedidos/${pedido.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-dorado-texto underline underline-offset-4"
                >
                  {pedido.numero}
                </Link>
                <span className="block text-xs text-texto-suave">
                  {ETIQUETAS_ESTADO_PAGO[pedido.estadoPago]} · {ETIQUETAS_ESTADO_PEDIDO[pedido.estadoPedido]}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-tinta">{formatearPrecio(pedido.total)}</span>
                {/* Texto, no solo color: el devuelto aparece en la lista pero no entra en la suma. */}
                {pedidoNoSuma(pedido) && <span className="block text-xs text-texto-suave">devuelto: no suma</span>}
              </div>
            </li>
          ))}
        </ul>

        <dl>
          <div className="flex flex-wrap justify-between gap-2 py-1 text-sm">
            <dt className="text-texto-suave">Total de este pedido</dt>
            <dd className="text-tinta">{formatearPrecio(total)}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-1 text-sm">
            <dt className="text-texto-suave">Suma con este pedido</dt>
            <dd className="text-tinta">{formatearPrecio(sumaConEste)}</dd>
          </div>
        </dl>
        <p className="text-sm text-texto-suave">
          Comparala con el importe de la transferencia en el banco. Si coincide, es un pago compartido; si no, corregí el número.
        </p>

        <fetcher.Form method="post" className="flex flex-col gap-3">
          <input type="hidden" name="intencion" value="confirmarPagoCompartido" />
          <input type="hidden" name="numeroOperacion" value={conGrupo.numeroOperacion ?? ""} />
          {/* Lo que vio la dueña, tal como vino: la API lo compara con el grupo de ahora. */}
          {pedidos.map((pedido) => (
            <input key={pedido.id} type="hidden" name="pedidosVistos" value={pedido.id} />
          ))}
          <input type="hidden" name="sumaVista" value={sumaConEste} />
          <label className="flex items-start gap-2 text-sm text-tinta">
            <input
              type="checkbox"
              name="verificadoEnBanco"
              value="true"
              required
              checked={verificado}
              onChange={(evento) => setVerificado(evento.target.checked)}
              className="mt-1"
            />
            <span>Revisé el banco: esta transferencia cubre este pedido y los de la lista.</span>
          </label>
          <Recordatorio />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={enviando} className="w-auto">
              {fetcher.state === "idle" ? "Es un pago compartido" : "Confirmando…"}
            </Button>
            <Button
              type="button"
              variante="secundario"
              disabled={enviando}
              onClick={() => setDescartado(conGrupo)}
              className="w-auto"
            >
              Corregir el número
            </Button>
          </div>
        </fetcher.Form>
      </div>
    );
  }

  return (
    <fetcher.Form method="post" className="mt-3 flex flex-col gap-3">
      <input type="hidden" name="intencion" value="confirmarPago" />
      <dl>
        {/* El total tal como lo manda la API, sin recalcular. */}
        <div className="flex flex-wrap justify-between gap-2 py-1 text-sm">
          <dt className="text-texto-suave">Total a buscar en el banco</dt>
          <dd className="text-right text-tinta">{formatearPrecio(total)}</dd>
        </div>
      </dl>
      <div>
        <Label htmlFor="numeroOperacion">Número de operación (figura en el comprobante del banco)</Label>
        <Input
          id="numeroOperacion"
          name="numeroOperacion"
          required
          maxLength={60}
          autoComplete="off"
          defaultValue={error?.numeroOperacion}
          aria-invalid={errorNumero ? true : undefined}
          aria-describedby={errorNumero ? "error-numero-operacion" : undefined}
          className="mt-1"
        />
        <ErrorCampo id="error-numero-operacion" mensaje={errorNumero} />
      </div>
      <p className="text-sm text-texto-suave">
        El pago queda aprobado. No se puede deshacer.
      </p>
      <label className="flex items-start gap-2 text-sm text-tinta">
        <input type="checkbox" name="verificadoEnBanco" value="true" required className="mt-1" />
        <span>Revisé el banco y el dinero de este pedido entró.</span>
      </label>
      <Recordatorio />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={enviando} className="w-auto">
          {fetcher.state === "idle" ? "Sí, confirmar el pago" : "Confirmando…"}
        </Button>
        {errorDelBoton && !errorNumero && (
          <span role="alert" className="text-sm text-error">
            {obtenerMensajeError(errorDelBoton.codigo, esNumeroLibre(errorDelBoton) ? "confirmacionSinGrupo" : "confirmacion")}
            {pedidoEnRevision && ` Pedido ${pedidoEnRevision}.`}
          </span>
        )}
      </div>
    </fetcher.Form>
  );
}
