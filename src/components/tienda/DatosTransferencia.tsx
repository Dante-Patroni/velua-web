import type { ReactNode } from "react";

import { formatearFechaHora, formatearPrecio, montoParaCopiar } from "@/lib/formato";
import type { DatosTransferencia as Datos } from "@/types";

import { DatoCopiable } from "./DatoCopiable";

type DatosTransferenciaProps = {
  numero: string;
  datos: Datos;
  /** Hasta cuándo se guarda el pedido, tal como lo informa la API. */
  expiraEn?: string | null;
  /**
   * La acción de avisar ("Ya transferí"). Si viene, se muestra dentro del mismo
   * recuadro, justo debajo del plazo, para que el texto y el botón se vean juntos.
   */
  children?: ReactNode;
};

/**
 * @description Los datos para transferir: alias, CBU, titular y monto, cada uno
 * con su botón de copiar, más el número del pedido para poner en el concepto y
 * hasta cuándo hay que avisar. Todo sale de la respuesta de la API y se muestra
 * como texto: nada de HTML ni de enlaces armados con estos datos.
 * @param props Número del pedido, datos, vencimiento de la reserva y la acción de avisar.
 * @returns El bloque con los datos.
 */
export function DatosTransferencia({ numero, datos, expiraEn, children }: DatosTransferenciaProps) {
  return (
    <div className="rounded-2xl border border-borde bg-crema-clara p-5 md:p-6">
      <h2 className="font-display text-2xl font-medium text-tinta">Datos para transferir</h2>

      {/* En el teléfono los datos ocupan más de una pantalla: el plazo se ve arriba, sin bajar hasta el botón. La fecha sale de expiraEn. */}
      {children && expiraEn && (
        <p className="mt-2 text-base font-medium text-tinta">
          Tenés hasta el {formatearFechaHora(expiraEn)} para transferir y tocar “Ya transferí” (abajo).
        </p>
      )}

      <dl className="mt-2">
        <DatoCopiable etiqueta="Alias" mostrar={datos.alias} />
        <DatoCopiable etiqueta="CBU" mostrar={datos.cbu} />
        <DatoCopiable etiqueta="Titular" mostrar={datos.titular} />
        <DatoCopiable etiqueta="Monto" mostrar={formatearPrecio(datos.monto)} copiar={montoParaCopiar(datos.monto)} />
      </dl>

      <p className="mt-2 text-sm text-texto-suave">
        En el concepto, poné <strong className="font-medium text-tinta">{numero}</strong>.
      </p>

      {children && (
        <>
          {/* El plazo es lo que decide si el pedido sigue en pie: va a la vista, junto al botón, no en letra chica. */}
          <p role="note" className="mt-5 rounded-xl border border-dorado-hondo bg-crema-calida p-4 text-base text-tinta">
            Después de transferir, tocá <strong>Ya transferí</strong>.{" "}
            {expiraEn ? (
              <>
                Si no avisás antes del <strong>{formatearFechaHora(expiraEn)}</strong>, el pedido se cancela.
              </>
            ) : (
              "Si no avisás a tiempo, el pedido se cancela."
            )}
          </p>
          {children}
        </>
      )}
    </div>
  );
}
