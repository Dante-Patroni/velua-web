import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router-dom";

import {
  cambiarMedioPago,
  cambiarPreparacion,
  cancelarPedido,
  confirmarPago,
  obtenerPedidoAdmin,
  registrarAviso,
  registrarCobroEfectivo,
} from "@/lib/api/pedidosAdmin.api";
import { esOperacionYaUsada } from "@/components/admin/ConfirmarPago.utils";
import { ErrorApi } from "@/lib/apiFetch";
import { leerIdRuta } from "@/lib/idRuta";
import type { ErrorOperacionYaUsada, PedidoAdminDetalle, PreparacionEntrada } from "@/types";

/** Lo que el loader deja disponible para la pantalla. */
export type DatosPedido = { pedido: PedidoAdminDetalle };

/** Lo que devuelve la action cuando algo falla. */
export type ErrorAccionPedido = {
  codigo: string;
  details?: Record<string, string>;
  /** Qué botón falló, para mostrar el error donde corresponde. */
  intencion: string;
  /** Solo en OPERACION_YA_USADA y GRUPO_CAMBIO: los otros pedidos que usan el número y la suma. */
  grupo?: ErrorOperacionYaUsada["details"];
  /** Solo en OPERACION_YA_USADA y GRUPO_CAMBIO: el número que se mandó, para el segundo intento. */
  numeroOperacion?: string;
};

/**
 * Estado que pide cada botón de preparación. El estado nunca se lee del
 * formulario: solo estas intenciones existen, así un campo agregado a mano no
 * puede elegir otro.
 */
const ESTADO_POR_INTENCION = {
  preparar: "en_preparacion",
  enviar: "enviado",
  entregar: "entregado",
} as const satisfies Record<string, PreparacionEntrada["estado"]>;

export type IntencionPreparacion = keyof typeof ESTADO_POR_INTENCION;

/**
 * @description Dice si la intención es uno de los botones de preparación.
 * `Object.hasOwn` evita que "constructor" o "toString" cuenten como válidas.
 * @param intencion Valor del campo oculto del formulario.
 * @returns true si es preparar, enviar o entregar.
 */
const esIntencionPreparacion = (intencion: string): intencion is IntencionPreparacion =>
  Object.hasOwn(ESTADO_POR_INTENCION, intencion);

/**
 * @description Lee del formulario lo que vio la dueña en el 409: los id de los
 * pedidos del grupo y la suma, tal como vinieron. No calcula nada: los reenvía
 * para que la API los compare con el grupo de ahora. Cada id se valida como
 * entero positivo (el mismo control que el de la ruta); la suma solo tiene que
 * venir, y su formato lo vuelve a exigir la API.
 * @param datos Campos del formulario del segundo paso.
 * @returns La huella, o null si falta algún id o la suma, o si algún id no es válido.
 */
const leerHuella = (datos: FormData): { pedidosVistos: number[]; sumaVista: string } | null => {
  const ids = datos.getAll("pedidosVistos").map((valor) => leerIdRuta(String(valor)));
  const sumaVista = String(datos.get("sumaVista") ?? "");

  if (ids.length === 0 || sumaVista === "") return null;
  const pedidosVistos = ids.filter((id): id is number => id !== null);
  // Un id inválido invalida todo: la huella a medias compararía otro grupo.
  return pedidosVistos.length === ids.length ? { pedidosVistos, sumaVista } : null;
};

/**
 * @description Loader del detalle de un pedido. Valida el id ANTES de llamar a
 * la API: si no es un entero válido, responde "no encontrado" sin hacer ninguna
 * petición, así un `..%2F` en la URL nunca llega a armar otra ruta.
 * @param args Argumentos del loader de react-router.
 * @returns El detalle del pedido.
 * @throws {ErrorApi} NO_ENCONTRADO si el id no es válido o el pedido no existe;
 *   401 o 403 los resuelve la pantalla de error del panel.
 */
export async function cargarPedido({ params, request }: LoaderFunctionArgs): Promise<DatosPedido> {
  const id = leerIdRuta(params.id);
  if (id === null) throw new ErrorApi("NO_ENCONTRADO", 404);

  const pedido = await obtenerPedidoAdmin(id, request.signal);
  return { pedido };
}

/**
 * @description Action del detalle: preparar, enviar, entregar, cancelar,
 * registrar el aviso de una transferencia, registrar el cobro en efectivo de una
 * venta en persona, cambiar su medio de pago o confirmar un pago (con el número de
 * operación; `confirmarPagoCompartido` es el segundo intento, después de ver los
 * otros pedidos de ese número, y reenvía lo que vio la dueña: sin esa huella no
 * sale ninguna petición). Cada botón manda un campo oculto `intencion`. Arma el
 * cuerpo campo por campo, nunca con el formulario entero. La API decide si el cambio vale; esconder botones en la
 * pantalla es solo comodidad. El usuario sale de la sesión, en la API.
 * @param args Argumentos de la action de react-router.
 * @returns null si salió bien (react-router vuelve a pedir el detalle), o el error.
 */
export async function accionPedido({ params, request }: ActionFunctionArgs) {
  const datos = await request.formData();
  const intencion = String(datos.get("intencion") ?? "");

  // Mismo control que el loader: sin id válido no sale ninguna petición.
  const id = leerIdRuta(params.id);
  if (id === null) {
    return { codigo: "NO_ENCONTRADO", intencion } satisfies ErrorAccionPedido;
  }

  let numeroOperacion = "";

  try {
    if (esIntencionPreparacion(intencion)) {
      const entrada: PreparacionEntrada = { estado: ESTADO_POR_INTENCION[intencion] };
      const seguimiento = String(datos.get("seguimiento") ?? "").trim();
      if (intencion === "enviar" && seguimiento !== "") entrada.seguimiento = seguimiento;

      await cambiarPreparacion(id, entrada);
      return null;
    }

    if (intencion === "cancelar") {
      await cancelarPedido(id, {
        motivo: String(datos.get("motivo") ?? ""),
        // Booleano de verdad: la API no acepta el texto "true".
        confirmaSinPago: datos.get("confirmaSinPago") === "true",
      });
      return null;
    }

    if (intencion === "registrarAviso") {
      await registrarAviso(id);
      return null;
    }

    if (intencion === "cobrarEfectivo") {
      // Lo que viaja es el total que la dueña tenía en pantalla, tal como vino de la API.
      const totalVisto = String(datos.get("totalVisto") ?? "").trim();
      if (totalVisto === "") return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorAccionPedido;

      await registrarCobroEfectivo(id, { cobroConfirmado: true, totalVisto });
      return null;
    }

    if (intencion === "cambiarMedio") {
      const medioPago = String(datos.get("medioPago") ?? "");
      if (medioPago !== "efectivo" && medioPago !== "transferencia") {
        return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorAccionPedido;
      }

      await cambiarMedioPago(id, {
        medioPago,
        // Booleano de verdad: solo llega en true después de que la dueña respondió la pregunta.
        confirmaSinPago: datos.get("confirmaSinPago") === "true",
      });
      return null;
    }

    if (intencion === "confirmarPago" || intencion === "confirmarPagoCompartido") {
      // Sin la casilla marcada no sale ninguna petición: el contrato solo
      // acepta verificadoEnBanco en true, y la API lo vuelve a exigir.
      if (datos.get("verificadoEnBanco") !== "true") {
        return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorAccionPedido;
      }
      numeroOperacion = String(datos.get("numeroOperacion") ?? "");

      // Solo el botón "Es un pago compartido" manda pagoCompartido, y siempre con su
      // huella. En el primer intento los campos de la huella se ignoran: la API los
      // rechazaría sin pagoCompartido.
      const compartido = intencion === "confirmarPagoCompartido";
      const huella = compartido ? leerHuella(datos) : null;
      if (compartido && huella === null) {
        return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorAccionPedido;
      }

      await confirmarPago(id, {
        verificadoEnBanco: true,
        numeroOperacion,
        ...(huella ? { pagoCompartido: true as const, ...huella } : {}),
      });
      return null;
    }

    return { codigo: "DATOS_INVALIDOS", intencion } satisfies ErrorAccionPedido;
  } catch (error) {
    if (error instanceof ErrorApi) {
      // El 409 con el grupo (número ya usado, o grupo cambiado) trae lo que la pantalla necesita.
      const cuerpo = { error: error.codigo, details: error.details };
      if (esOperacionYaUsada(cuerpo)) {
        return { codigo: error.codigo, intencion, grupo: cuerpo.details, numeroOperacion } satisfies ErrorAccionPedido;
      }
      return { codigo: error.codigo, details: error.details, intencion } satisfies ErrorAccionPedido;
    }
    throw error;
  }
}
