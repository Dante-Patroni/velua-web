import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { Precio } from "@/components/ui/Precio";
import { cotizarEnvioCorreo } from "@/lib/api/enviosPanel.api";
import { ErrorApi } from "@/lib/apiFetch";
import { obtenerMensajeError } from "@/lib/mappings";
import type { CotizacionEnvio } from "@/types";

import {
  NOMBRES_CAJA,
  entradaCotizacionCorreo,
  mensajeAvisoCorreo,
  mensajeMotivoCorreo,
} from "./CotizacionCorreo.utils";
import type { LineaVenta } from "./VentaNueva.utils";

type Tarifa = NonNullable<NonNullable<CotizacionEnvio["tarifas"]>["domicilio"]>;

/**
 * @description Una tarifa del Correo: precio y demora.
 * @param props Título y tarifa (null si el Correo no la devolvió).
 * @returns La fila.
 */
function FilaTarifa({
  titulo,
  tarifa,
}: {
  titulo: string;
  tarifa: Tarifa | null | undefined;
}) {
  return (
    <p className="flex items-baseline justify-between gap-3 text-tinta">
      <span>
        {titulo}
        {tarifa?.demoraMinDias !== undefined &&
          tarifa.demoraMaxDias !== undefined && (
            <span className="text-sm text-texto-suave">
              {" "}
              · {tarifa.demoraMinDias} a {tarifa.demoraMaxDias} días hábiles
            </span>
          )}
      </span>
      {tarifa?.precio ? (
        <Precio valor={tarifa.precio} className="text-lg" />
      ) : (
        <span className="text-sm text-texto-tenue">sin precio</span>
      )}
    </p>
  );
}

/**
 * @description Lo que respondió la API, para mostrar. Separado del botón para
 * poder probarlo sin red.
 * @param props La cotización y el nombre de cada variante de la venta.
 * @returns El resultado.
 */
export function ResultadoCorreo({
  cotizacion,
  etiquetas,
}: {
  cotizacion: CotizacionEnvio;
  etiquetas: Readonly<Record<number, string>>;
}) {
  const { paquete } = cotizacion;

  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-lg border border-borde bg-crema-calida p-3"
    >
      {paquete && (
        <p className="text-sm text-texto-suave">
          {(paquete.caja && NOMBRES_CAJA[paquete.caja]) ?? "Caja"} ·{" "}
          {paquete.pesoGramos} g · {paquete.largoCm} × {paquete.anchoCm} ×{" "}
          {paquete.altoCm} cm
        </p>
      )}

      {cotizacion.disponible && cotizacion.tarifas ? (
        <>
          <FilaTarifa
            titulo="Clásico a domicilio"
            tarifa={cotizacion.tarifas.domicilio}
          />
          <FilaTarifa
            titulo="Clásico a sucursal"
            tarifa={cotizacion.tarifas.sucursal}
          />
          <p className="text-sm text-texto-tenue">
            Es para comparar con el portal: todavía no se suma a la venta. Elegí
            la zona como siempre.
          </p>
        </>
      ) : (
        <p className="text-sm text-error">
          {mensajeMotivoCorreo(cotizacion.motivo)}
        </p>
      )}

      {cotizacion.avisos.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-error">
          {cotizacion.avisos.map((aviso, indice) => (
            <li key={`${aviso.varianteId}-${aviso.codigo}-${indice}`}>
              {mensajeAvisoCorreo(aviso, etiquetas)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Resultado = {
  clave: string;
  cotizacion: CotizacionEnvio | null;
  error: string | null;
};

/**
 * @description Cotiza el envío de la venta con el Correo, a pedido (con un botón,
 * no al tipear: cada cotización usa la cuenta de MiCorreo de la dueña). Solo
 * lectura. Un resultado viejo no se muestra: si cambian los productos, el CP o la
 * marca del set, hay que volver a cotizar.
 * @param props Líneas de la venta, nombre de cada variante y CP escrito.
 * @returns La sección de cotización.
 */
export function CotizacionCorreo({
  lineas,
  etiquetas,
  cp,
}: {
  lineas: readonly LineaVenta[];
  etiquetas: Readonly<Record<number, string>>;
  cp: string;
}) {
  const [llevaSet, setLlevaSet] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [cargando, setCargando] = useState(false);
  const controlador = useRef<AbortController | null>(null);

  const entrada = entradaCotizacionCorreo(lineas, cp, llevaSet);
  const clave = entrada ? JSON.stringify(entrada) : null;
  const vigente =
    resultado !== null && resultado.clave === clave ? resultado : null;

  // Al desmontar, se cancela lo que esté en curso.
  useEffect(() => () => controlador.current?.abort(), []);

  const cotizar = () => {
    if (entrada === null || clave === null || cargando) return;
    controlador.current?.abort();
    const actual = new AbortController();
    controlador.current = actual;
    setCargando(true);

    cotizarEnvioCorreo(entrada, actual.signal)
      .then((cotizacion) => setResultado({ clave, cotizacion, error: null }))
      .catch((error: unknown) => {
        if (actual.signal.aborted) return;
        setResultado({
          clave,
          cotizacion: null,
          error: error instanceof ErrorApi ? error.codigo : "ERROR_DESCONOCIDO",
        });
      })
      .finally(() => {
        if (controlador.current === actual) setCargando(false);
      });
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-borde p-3">
      <div className="flex items-start gap-3">
        <input
          id="venta-llevaSet"
          type="checkbox"
          checked={llevaSet}
          onChange={(evento) => setLlevaSet(evento.target.checked)}
          className="mt-0.5 size-5 accent-tinta"
        />
        <div>
          <Label htmlFor="venta-llevaSet">Lleva un set</Label>
          <p className="text-sm text-texto-suave">
            Se cotiza con la caja grande.
          </p>
        </div>
      </div>

      <Button
        type="button"
        variante="secundario"
        onClick={cotizar}
        disabled={entrada === null || cargando}
      >
        {cargando ? "Cotizando…" : "Cotizar con el Correo"}
      </Button>
      {entrada === null && (
        <p className="text-sm text-texto-tenue">
          Agregá los productos y un CP de 4 números para cotizar.
        </p>
      )}

      {vigente?.cotizacion && (
        <ResultadoCorreo
          cotizacion={vigente.cotizacion}
          etiquetas={etiquetas}
        />
      )}
      {vigente?.error && (
        <p role="alert" className="text-sm text-error">
          {obtenerMensajeError(vigente.error, "venta")}
        </p>
      )}
    </div>
  );
}
