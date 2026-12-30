import { useEffect, useMemo, useState } from "react";
import { Form, Link, useActionData, useLoaderData, useNavigate, useNavigation } from "react-router-dom";

import { claveLinea } from "@/carrito/carrito.utils";
import { vaciarCarrito } from "@/carrito/carritoStorage";
import { carritoConfirmado } from "@/carrito/cotizacion.utils";
import { useCarrito } from "@/carrito/useCarrito";
import { useCotizacion } from "@/carrito/useCotizacion";
import { AvisosCarrito } from "@/components/tienda/AvisosCarrito";
import { ComponentesSet } from "@/components/tienda/ComponentesSet";
import { componentesDeCotizacion } from "@/components/tienda/ComponentesSet.utils";
import { OpcionMedioPago } from "@/components/tienda/OpcionMedioPago";
import { Button } from "@/components/ui/Button";
import { AvisoRetiro } from "@/components/tienda/AvisoRetiro";
import { Campo } from "@/components/tienda/CampoFormulario";
import { EnvioCorreo } from "@/components/tienda/EnvioCorreo";
import {
  CORREO_INICIAL,
  correoParaCotizar,
  textoDemoraCorreo,
  type EstadoCorreo,
} from "@/components/tienda/EnvioCorreo.utils";
import { useSucursales } from "@/components/tienda/useSucursales";
import { Input } from "@/components/ui/Input";
import { Precio } from "@/components/ui/Precio";
import { Select } from "@/components/ui/Select";
import { hayImporte } from "@/lib/formato";
import { MENSAJE_CARRITO_NO_ACTUALIZADO, mensajeEnvioNoDisponible, obtenerMensajeError } from "@/lib/mappings";
import type { ResultadoCheckout, cargarCheckout } from "./Checkout.action";
import {
  type MedioPago,
  debeCotizarDeNuevo,
  errorDeCampo,
  esSucursalInvalida,
  mediosOfrecidos,
  mensajeFalloCheckout,
  mostrarTotal,
  puedePagarCheckout,
  resolverMedioPago,
} from "./Checkout.utils";

type Metodo = "envio" | "retiro" | "correo";

const claseSeccion = "flex flex-col gap-4";
const claseTituloSeccion = "font-display text-2xl font-medium text-tinta";

/**
 * @description Pantalla de finalizar la compra, con Mercado Pago o transferencia.
 * Ofrece solo los medios que la API informa como disponibles, con el total de
 * cada uno. Pide los datos de la clienta y la entrega, cotiza el carrito con la
 * zona y el medio elegidos y, al
 * confirmar, crea el pedido con el total que se vio en pantalla. Todo importe
 * sale de `/cotizar`: no se suma ni se calcula acá. Los datos personales viajan
 * una sola vez hacia la API: no se guardan en el navegador ni se escriben en la
 * consola. El carrito se vacía al crear el pedido, así que volver atrás desde
 * Mercado Pago no permite crear uno duplicado.
 * @returns La página del checkout.
 */
export function Checkout() {
  const { zonas } = useLoaderData<typeof cargarCheckout>();
  // react-router serializa el tipo y pierde el discriminante `ok`; se vuelve a afirmar el tipo real.
  const resultado = useActionData() as ResultadoCheckout | undefined;
  const navegacion = useNavigation();
  const navigate = useNavigate();
  const { items, reemplazar, vaciar } = useCarrito();

  const [metodo, setMetodo] = useState<Metodo>("envio");
  const [zonaId, setZonaId] = useState<number | null>(null);
  const [correo, setCorreo] = useState<EstadoCorreo>(CORREO_INICIAL);
  const [medioElegido, setMedioElegido] = useState<MedioPago>("mercadopago");

  const [versionSucursales, setVersionSucursales] = useState(0);
  // Sigue en pantalla después de quitar la sucursal, hasta que la clienta cambie algo del envío.
  const [sucursalRechazada, setSucursalRechazada] = useState(false);
  const [falloAtendido, setFalloAtendido] = useState<ResultadoCheckout | null>(null);
  const sucursales = useSucursales(correo.provincia, metodo === "correo" && correo.tipo === "sucursal", versionSucursales);

  // Con el Correo se cotiza solo con la elección completa, y sin zona: son envíos distintos.
  const envioCorreo = useMemo(
    () => (metodo === "correo" ? correoParaCotizar(correo, sucursales.datos) : undefined),
    [metodo, correo, sucursales.datos],
  );
  const opciones = useMemo(
    () => ({
      zonaEnvioId: metodo === "envio" ? zonaId : metodo === "correo" ? undefined : null,
      correo: envioCorreo,
      medioPago: medioElegido,
    }),
    [metodo, zonaId, envioCorreo, medioElegido],
  );
  const { cotizacion, avisos, error, errorEnvio, cargando, alDia, descartarAvisos, reintentar } = useCotizacion(
    items,
    reemplazar,
    vaciar,
    opciones,
  );

  const ofrecidos = mediosOfrecidos(cotizacion);
  const medioPago = resolverMedioPago(medioElegido, cotizacion);

  // Si la API dejó de ofrecer el medio elegido, se pasa al que sí ofrece y se vuelve a cotizar con él.
  if (medioPago !== null && medioPago !== medioElegido) setMedioElegido(medioPago);

  const enviando = navegacion.state === "submitting";
  const fallo = resultado?.ok === false ? resultado : null;

  useEffect(() => {
    if (!resultado) return;

    if (resultado.ok === true) {
      // El pedido ya está creado y el stock apartado. Se borra el carrito del almacén antes de
      // salir: la página puede descargarse antes de que el estado se persista.
      vaciarCarrito();
      vaciar();

      if (resultado.destino.tipo === "externo") window.location.assign(resultado.destino.url);
      else navigate(resultado.destino.ruta, { replace: true });
    } else if (debeCotizarDeNuevo(resultado.codigo)) {
      reintentar();
    }
  }, [resultado, vaciar, navigate, reintentar]);

  const confirmado = carritoConfirmado(items, cotizacion, cargando) && alDia;
  const faltaZona = metodo === "envio" && zonaId === null;
  const faltaCorreo = metodo === "correo" && envioCorreo === undefined;
  const sucursalInvalida = errorEnvio?.motivo === "SUCURSAL_INVALIDA";
  const falloSucursal = fallo !== null && esSucursalInvalida(fallo.codigo, fallo.details);

  // La sucursal que la API rechazó ya no vale: se quita y se vuelve a pedir la lista.
  if (sucursalInvalida && correo.sucursal !== "") {
    setCorreo({ ...correo, sucursal: "" });
    setVersionSucursales(versionSucursales + 1);
    setSucursalRechazada(true);
  }

  // Lo mismo si falla el pedido. Es una sola vez por respuesta: el aviso queda en pantalla
  // y no debe borrar la sucursal que la clienta elija después.
  if (falloSucursal && falloAtendido !== fallo) {
    setFalloAtendido(fallo);
    setCorreo({ ...correo, sucursal: "" });
    setVersionSucursales(versionSucursales + 1);
    setSucursalRechazada(true);
  }
  const sinMedios = cotizacion !== null && ofrecidos.length === 0;
  const puedePagar = puedePagarCheckout({
    confirmado,
    faltaZona,
    faltaCorreo,
    errorEnvio: errorEnvio !== null,
    enviando,
    medioPago,
    sinMedios,
  });
  const verTotal = mostrarTotal(metodo, faltaCorreo, errorEnvio !== null);
  const esTransferencia = medioPago === "transferencia";
  const campo = (nombre: string) => errorDeCampo(fallo?.details, nombre);

  if (resultado?.ok === true) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 md:px-8">
        <h1 className="text-4xl font-medium text-tinta">Ya casi está</h1>
        <p role="status" className="mt-3 text-texto-suave">
          {resultado.destino.tipo === "externo"
            ? "Te llevamos a Mercado Pago para completar el pago…"
            : "Creamos tu pedido. Te llevamos a su página para completar el pago…"}
        </p>
      </section>
    );
  }

  return (
    <>
      <title>Finalizar compra · Veluá</title>

      <section className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-14">
        <h1 className="text-5xl leading-[0.98] font-medium text-tinta md:text-6xl">Finalizar compra</h1>

        <AvisosCarrito avisos={avisos} onDescartar={descartarAvisos} />

        {fallo && (
          <p role="alert" className="mt-6 rounded-2xl border border-borde bg-crema-calida p-4 text-error md:p-5">
            {mensajeFalloCheckout(fallo.codigo, fallo.details)}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-col gap-3 rounded-2xl border border-borde bg-crema-calida p-4 text-error md:p-5"
          >
            <p>
              {error === "sin_items_validos"
                ? obtenerMensajeError("CARRITO_SIN_ITEMS_VALIDOS")
                : MENSAJE_CARRITO_NO_ACTUALIZADO}
            </p>
            {error === "no_actualizado" && (
              <Button variante="enlace" className="self-start text-sm" onClick={reintentar}>
                Reintentar
              </Button>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-borde bg-crema-calida px-6 py-14 text-center">
            <p className="font-display text-3xl font-medium text-tinta">Tu carrito está vacío</p>
            <p className="mt-2 text-texto-suave">Agregá algo para poder finalizar la compra.</p>
            <Button nativeButton={false} render={<Link to="/catalogo" />} className="mt-6 h-13 px-9">
              Ver el catálogo
            </Button>
          </div>
        ) : (
          <Form method="post" className="mt-8 grid gap-10 md:grid-cols-[1fr_22rem] md:gap-12" noValidate={false}>
            {/* El carrito viaja con solo ids y cantidades; el total esperado es el que se ve en pantalla. */}
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="totalEsperado" value={cotizacion?.totales.total ?? ""} />

            <div className="flex flex-col gap-10">
              <fieldset className={claseSeccion}>
                <legend className={claseTituloSeccion}>Tus datos</legend>
                <Campo id="nombre" etiqueta="Nombre y apellido" error={campo("nombre")}>
                  <Input
                    id="nombre"
                    name="nombre"
                    autoComplete="name"
                    required
                    maxLength={140}
                    aria-invalid={Boolean(campo("nombre"))}
                    aria-describedby="nombre-error"
                  />
                </Campo>
                <Campo id="email" etiqueta="Email" error={campo("email")}>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={180}
                    aria-invalid={Boolean(campo("email"))}
                    aria-describedby="email-error"
                  />
                </Campo>
                <Campo id="telefono" etiqueta="Teléfono" error={campo("telefono")}>
                  <Input
                    id="telefono"
                    name="telefono"
                    type="tel"
                    autoComplete="tel"
                    required
                    maxLength={40}
                    aria-invalid={Boolean(campo("telefono"))}
                    aria-describedby="telefono-error"
                  />
                </Campo>
                <Campo id="documento" etiqueta="DNI (opcional)" error={campo("documento")}>
                  <Input
                    id="documento"
                    name="documento"
                    autoComplete="off"
                    inputMode="numeric"
                    maxLength={20}
                    aria-invalid={Boolean(campo("documento"))}
                    aria-describedby="documento-error"
                  />
                </Campo>
              </fieldset>

              <fieldset className={claseSeccion}>
                <legend className={claseTituloSeccion}>Entrega</legend>
                <Campo id="metodo" etiqueta="Cómo querés recibirlo">
                  <Select
                    id="metodo"
                    name="metodo"
                    value={metodo}
                    onChange={(evento) => setMetodo(evento.target.value === "retiro" || evento.target.value === "correo" ? evento.target.value : "envio")}
                  >
                    <option value="envio">Entrega en mano en Río Cuarto</option>
                    <option value="correo">Envío por Correo</option>
                    <option value="retiro">Retiro en persona</option>
                  </Select>
                </Campo>

                {metodo === "envio" && <AvisoRetiro />}

                {metodo === "envio" && (
                  <>
                    <Campo id="zonaEnvioId" etiqueta="Zona de envío" error={campo("zonaEnvioId")}>
                      <Select
                        id="zonaEnvioId"
                        name="zonaEnvioId"
                        required
                        value={zonaId ?? ""}
                        onChange={(evento) =>
                          setZonaId(evento.target.value ? Number(evento.target.value) : null)
                        }
                      >
                        <option value="">Elegí tu zona</option>
                        {zonas.map((zona) => (
                          <option key={zona.id} value={zona.id}>
                            {zona.demora ? `${zona.nombre} · ${zona.demora}` : zona.nombre}
                          </option>
                        ))}
                      </Select>
                    </Campo>
                    <Campo id="calle" etiqueta="Calle" error={campo("calle")}>
                      <Input
                        id="calle"
                        name="calle"
                        autoComplete="address-line1"
                        required
                        maxLength={180}
                        aria-invalid={Boolean(campo("calle"))}
                        aria-describedby="calle-error"
                      />
                    </Campo>
                    <div className="grid grid-cols-2 gap-4">
                      <Campo id="numero" etiqueta="Número" error={campo("numero")}>
                        {/* No existe un valor de autocompletado para el número de la calle por separado. */}
                        <Input
                          id="numero"
                          name="numero"
                          autoComplete="off"
                          required
                          maxLength={20}
                          aria-invalid={Boolean(campo("numero"))}
                          aria-describedby="numero-error"
                        />
                      </Campo>
                      <Campo id="extra" etiqueta="Piso / depto (opcional)" error={campo("extra")}>
                        <Input
                          id="extra"
                          name="extra"
                          autoComplete="address-line2"
                          maxLength={120}
                          aria-invalid={Boolean(campo("extra"))}
                          aria-describedby="extra-error"
                        />
                      </Campo>
                    </div>
                    <Campo id="ciudad" etiqueta="Ciudad" error={campo("ciudad")}>
                      <Input
                        id="ciudad"
                        name="ciudad"
                        autoComplete="address-level2"
                        required
                        maxLength={120}
                        aria-invalid={Boolean(campo("ciudad"))}
                        aria-describedby="ciudad-error"
                      />
                    </Campo>
                    <div className="grid grid-cols-2 gap-4">
                      <Campo id="provincia" etiqueta="Provincia" error={campo("provincia")}>
                        <Input
                          id="provincia"
                          name="provincia"
                          autoComplete="address-level1"
                          required
                          maxLength={80}
                          aria-invalid={Boolean(campo("provincia"))}
                          aria-describedby="provincia-error"
                        />
                      </Campo>
                      <Campo id="cp" etiqueta="Código postal" error={campo("cp")}>
                        <Input
                          id="cp"
                          name="cp"
                          autoComplete="postal-code"
                          inputMode="numeric"
                          required
                          maxLength={20}
                          aria-invalid={Boolean(campo("cp"))}
                          aria-describedby="cp-error"
                        />
                      </Campo>
                    </div>
                  </>
                )}

                {metodo === "correo" && (
                  <>
                    <EnvioCorreo
                      estado={correo}
                      onCambiar={(cambios) => {
                        setSucursalRechazada(false);
                        setCorreo((actual) => ({ ...actual, ...cambios }));
                      }}
                      sucursales={sucursales}
                      errorDeCampo={campo}
                    />
                    {(errorEnvio || sucursalRechazada) && (
                      <p role="alert" className="text-error">
                        {mensajeEnvioNoDisponible(sucursalRechazada ? "SUCURSAL_INVALIDA" : errorEnvio?.motivo)}
                      </p>
                    )}
                  </>
                )}
              </fieldset>

              <fieldset className={claseSeccion}>
                <legend className={claseTituloSeccion}>Pago</legend>
                {sinMedios && (
                  <p role="alert" className="text-error">
                    {obtenerMensajeError("PROCESADOR_NO_CONFIGURADO", "checkout")}
                  </p>
                )}
                {!cotizacion && <p className="text-texto-suave">Estamos viendo cómo podés pagar…</p>}
                {ofrecidos.map(({ medio, total }) =>
                  medio === "mercadopago" ? (
                    <OpcionMedioPago
                      key={medio}
                      valor={medio}
                      titulo="Mercado Pago"
                      detalle="Tarjeta, débito o dinero en cuenta. Al confirmar te llevamos ahí, y guardamos tus productos durante una hora para que completes el pago."
                      total={verTotal ? total : null}
                      elegido={medioPago === medio}
                      onElegir={() => setMedioElegido(medio)}
                    />
                  ) : (
                    <OpcionMedioPago
                      key={medio}
                      valor={medio}
                      titulo="Transferencia bancaria"
                      detalle="Al confirmar te mostramos los datos de la cuenta y hasta cuándo guardamos tus productos. Después de transferir, nos avisás desde tu pedido."
                      total={verTotal ? total : null}
                      elegido={medioPago === medio}
                      onElegir={() => setMedioElegido(medio)}
                    />
                  ),
                )}
              </fieldset>
            </div>

            <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-borde bg-crema-clara p-5 md:p-6">
              <h2 className={claseTituloSeccion}>Tu pedido</h2>

              {cotizacion ? (
                <>
                  <ul className="flex flex-col gap-3">
                    {cotizacion.items.map((linea) => (
                      <li key={claveLinea(linea)} className="flex flex-col gap-1 text-sm">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-texto-suave">
                            {linea.productoNombre ?? "Producto"}
                            {linea.varianteNombre ? ` · ${linea.varianteNombre}` : ""} ×{" "}
                            <span className="lining-nums tabular-nums">{linea.cantidad}</span>
                          </span>
                          <Precio valor={linea.subtotal} className="font-sans text-sm font-normal" />
                        </div>
                        <ComponentesSet componentes={componentesDeCotizacion(linea)} cadaSet={linea.cantidad > 1} />
                      </li>
                    ))}
                  </ul>

                  <dl className="flex flex-col gap-2 border-t border-borde pt-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-texto-suave">Subtotal</dt>
                      <dd>
                        <Precio valor={cotizacion.totales.subtotal} className="text-xl" />
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-texto-suave">Envío</dt>
                      <dd>
                        {faltaZona ? (
                          <span className="text-sm text-texto-suave">Elegí tu zona</span>
                        ) : faltaCorreo ? (
                          <span className="text-sm text-texto-suave">Completá los datos del envío</span>
                        ) : errorEnvio ? (
                          <span className="text-sm text-texto-suave">No disponible</span>
                        ) : cotizacion.envio.gratis ? (
                          <span className="font-medium text-salvia-hondo">Gratis</span>
                        ) : (
                          <Precio valor={cotizacion.totales.costoEnvio ?? "0.00"} className="text-xl" />
                        )}
                      </dd>
                    </div>
                    {metodo === "correo" &&
                      alDia &&
                      !errorEnvio &&
                      cotizacion.envio.modo === "correo" &&
                      cotizacion.envio.demoraMinDias !== undefined &&
                      cotizacion.envio.demoraMaxDias !== undefined && (
                        <p className="text-sm text-texto-suave">
                          {textoDemoraCorreo(cotizacion.envio.demoraMinDias, cotizacion.envio.demoraMaxDias)}
                        </p>
                      )}
                    {hayImporte(cotizacion.totales.ajusteMedioPago) && cotizacion.totales.ajusteMedioPago && (
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-texto-suave">Descuento por medio de pago</dt>
                        <dd className="flex items-baseline gap-1">
                          <span aria-hidden>−</span>
                          <span className="sr-only">Menos </span>
                          <Precio valor={cotizacion.totales.ajusteMedioPago} className="text-xl text-salvia-hondo" />
                        </dd>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between gap-4 border-t border-borde pt-3">
                      <dt className="font-medium text-tinta">Total</dt>
                      <dd>
                        {verTotal ? (
                          <Precio
                            valor={cotizacion.totales.total}
                            className={confirmado && !faltaZona ? "text-3xl" : "text-3xl opacity-50"}
                          />
                        ) : (
                          <span className="text-right text-sm text-texto-suave">
                            {faltaCorreo
                              ? "Completá los datos del envío para ver el total"
                              : mensajeEnvioNoDisponible(errorEnvio?.motivo)}
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p role="status" className="text-texto-suave">
                  {error ? "No pudimos cargar tu pedido." : "Armando tu pedido…"}
                </p>
              )}

              <Button type="submit" disabled={!puedePagar} className="h-13 w-full">
                {enviando
                  ? "Creando tu pedido…"
                  : cargando || !confirmado
                    ? "Actualizando tu pedido…"
                    : esTransferencia
                      ? "Confirmar pedido"
                      : "Pagar con Mercado Pago"}
              </Button>
              {faltaZona && (
                <p className="text-sm text-texto-suave">Elegí tu zona de envío para ver el total.</p>
              )}

              <Link
                to="/carrito"
                className="text-center text-sm font-bold text-dorado-texto underline decoration-dorado-hondo decoration-2 underline-offset-4 hover:text-tinta"
              >
                Volver al carrito
              </Link>
            </aside>
          </Form>
        )}
      </section>
    </>
  );
}
