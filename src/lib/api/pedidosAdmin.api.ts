import { apiFetch } from "@/lib/apiFetch";
import type {
    AvisoRegistrado,
    CambioMedioEntrada,
    CambioMedioResultado,
    CancelacionEntrada,
    CancelacionResultado,
    CobroEfectivoEntrada,
    CobroEfectivoResultado,
    ConfirmacionPagoEntrada,
    ConfirmacionPagoResultado,
    EstadoPago,
    EstadoPedido,
    ListadoPedidosAdmin,
    PedidoAdminDetalle,
    PreparacionEntrada,
    PreparacionResultado,
} from "@/types";

/** Filtros del listado de pedidos del panel. */
export type FiltrosPedidos = {
    pagina?: number;
    limite?: number;
    estadoPago?: EstadoPago;
    estadoPedido?: EstadoPedido;
};

/**
 * @description Arma la cadena de consulta con los filtros que vinieron.
 * @returns La cadena de consulta, con `?` adelante, o vacía si no hay filtros.
 */
const aConsulta = (filtros: FiltrosPedidos): string => {
    const parametros = new URLSearchParams();

    for (const [clave, valor] of Object.entries(filtros)) {
        if (valor !== undefined) {
            parametros.set(clave, String(valor));
        }
    }

    const cadena = parametros.toString();
    return cadena ? `?${cadena}` : "";
};

/**
 * @description Lista los pedidos del panel, del más nuevo al más viejo.
 * El backend pagina y filtra: acá no se filtra nada sobre el resultado.
 * @param filtros Filtros y paginación.
 * @param signal Señal para cancelar la petición si la navegación cambia.
 * @returns Los pedidos de la página pedida y el total filtrado.
 * @throws {ErrorApi} 401 sin sesión, 403 sin permiso de ver pedidos.
 */
export const listarPedidos = (filtros: FiltrosPedidos = {}, signal?: AbortSignal) =>
    apiFetch<ListadoPedidosAdmin>(`/admin/pedidos${aConsulta(filtros)}`, { signal });

/**
 * @description Obtiene el detalle de un pedido: contacto, entrega, totales,
 * pago, ítems e historial.
 * @param id Id del pedido, ya validado como entero positivo.
 * @param signal Señal para cancelar la petición.
 * @returns El detalle del pedido.
 * @throws {ErrorApi} NO_ENCONTRADO si no existe; 401 o 403 como el listado.
 */
export const obtenerPedidoAdmin = (id: number, signal?: AbortSignal) =>
    apiFetch<PedidoAdminDetalle>(`/admin/pedidos/${id}`, { signal });

/**
 * @description Cambia el estado de preparación de un pedido: en preparación,
 * enviado o entregado. La API decide si el paso es válido.
 * @param id Id del pedido, ya validado como entero positivo.
 * @param entrada Estado nuevo y, para enviar, el código de seguimiento.
 * @returns Si cambió y el número. `cambiado: false` es un doble clic, no un error.
 * @throws {ErrorApi} TRANSICION_INVALIDA, PAGO_NO_APROBADO, SEGUIMIENTO_REQUERIDO
 *   o DATOS_INVALIDOS; NO_ENCONTRADO; 401 o 403 como el listado.
 */
export const cambiarPreparacion = (id: number, entrada: PreparacionEntrada) =>
    apiFetch<PreparacionResultado>(`/admin/pedidos/${id}/preparacion`, {
        method: "PATCH",
        body: JSON.stringify(entrada),
    });

/**
 * @description Cancela a mano un pedido nuevo y sin pagar, y repone el stock.
 * Solo admin. Un pedido con link de Mercado Pago no se cancela acá: lo cancela
 * el job, que consulta a Mercado Pago.
 * @param id Id del pedido, ya validado como entero positivo.
 * @param entrada Motivo para el historial y la confirmación de que no llegó la
 *   transferencia (true solo si la clienta avisó que transfirió).
 * @returns Si se canceló y el número. `cancelado: false` si ya estaba cancelado.
 * @throws {ErrorApi} DATOS_INVALIDOS o TRANSICION_INVALIDA (400); PEDIDO_PAGADO,
 *   COMPROBANTE_INFORMADO o PAGO_EN_CURSO (409); NO_ENCONTRADO; 401 o 403.
 */
export const cancelarPedido = (id: number, entrada: CancelacionEntrada) =>
    apiFetch<CancelacionResultado>(`/admin/pedidos/${id}/cancelacion`, {
        method: "POST",
        body: JSON.stringify(entrada),
    });

/**
 * @description Registra que la clienta avisó que transfirió (por ejemplo, por
 * WhatsApp, sin apretar "Ya transferí"). Solo admin. Frena el vencimiento del
 * pedido; NO aprueba el pago. Va sin cuerpo.
 * @param id Id del pedido, ya validado como entero positivo.
 * @returns Si se registró y el número. `registrado: false` si ya estaba avisado.
 * @throws {ErrorApi} PEDIDO_NO_PAGABLE o PEDIDO_YA_PAGADO (409); NO_ENCONTRADO;
 *   401 sin sesión, 403 sin PAGOS_CONFIRMAR.
 */
export const registrarAviso = (id: number) =>
    apiFetch<AvisoRegistrado>(`/admin/pedidos/${id}/aviso`, { method: "POST" });

/**
 * @description Confirma que el dinero de una transferencia entró. Solo admin.
 * Es la única forma de aprobar una transferencia: le encola a la clienta el
 * mail de pago confirmado y no se deshace desde el panel.
 * @param id Id del pedido, ya validado como entero positivo.
 * @param entrada `verificadoEnBanco: true` (la dueña revisó el banco),
 *   `numeroOperacion` (el del comprobante, la API lo normaliza) y, solo en el
 *   segundo intento tras un OPERACION_YA_USADA, `pagoCompartido: true` con
 *   `pedidosVistos` y `sumaVista`: lo que la dueña vio en el 409, tal como vino.
 *   Sin `pagoCompartido`, la huella no viaja (la API responde 400 si llega).
 * @returns Si se confirmó y el número. `confirmado: false` si ya estaba aprobado;
 *   `compartidaCon`, los números de los otros pedidos de la transferencia.
 * @throws {ErrorApi} DATOS_INVALIDOS (400, con details.numeroOperacion);
 *   PEDIDO_NO_PAGABLE, OPERACION_YA_USADA y GRUPO_CAMBIO (details.pedidos y
 *   details.sumaConEste), REVISION_DE_PAGO_PENDIENTE o CONFLICTO_REINTENTABLE
 *   (409); NO_ENCONTRADO;
 *   401 sin sesión, 403 sin PAGOS_CONFIRMAR.
 */
export const confirmarPago = (id: number, entrada: ConfirmacionPagoEntrada) =>
    apiFetch<ConfirmacionPagoResultado>(`/admin/pedidos/${id}/pago-confirmado`, {
        method: "POST",
        // Campo por campo: aunque llegue un objeto con más datos, solo viaja este.
        // pagoCompartido solo viaja si es true: la API rechaza cualquier otro valor. La
        // huella (lo que vio la dueña) va con él y solo con él: sin él, la API da 400.
        body: JSON.stringify({
            verificadoEnBanco: entrada.verificadoEnBanco,
            numeroOperacion: entrada.numeroOperacion,
            ...(entrada.pagoCompartido === true
                ? {
                      pagoCompartido: true,
                      pedidosVistos: entrada.pedidosVistos,
                      sumaVista: entrada.sumaVista,
                  }
                : {}),
        }),
    });

/**
 * @description Registra que se cobró en efectivo una venta en persona que
 * había quedado pendiente. Solo admin. La vendedora manda el total que vio en
 * el botón: si no coincide con el del pedido, la API no aprueba y responde con
 * el total actual. El total no se calcula acá: es el que vino de la API.
 * @param id Id del pedido, ya validado como entero positivo.
 * @param entrada `cobroConfirmado: true` y `totalVisto`, tal como lo mostró la API.
 * @returns Si se registró y el número. `registrado: false` (motivo YA_COBRADO)
 *   si ya estaba cobrada: no es un error.
 * @throws {ErrorApi} DATOS_INVALIDOS (400); PEDIDO_NO_PAGABLE, TOTAL_CAMBIO
 *   (details.totalActual) o CONFLICTO_REINTENTABLE (409); NO_ENCONTRADO;
 *   401 sin sesión, 403 sin PAGOS_CONFIRMAR.
 */
export const registrarCobroEfectivo = (id: number, entrada: CobroEfectivoEntrada) =>
    apiFetch<CobroEfectivoResultado>(`/admin/pedidos/${id}/cobro-efectivo`, {
        method: "POST",
        body: JSON.stringify({ cobroConfirmado: true, totalVisto: entrada.totalVisto }),
    });

/**
 * @description Cambia el medio de pago de una venta en persona pendiente, entre
 * efectivo y transferencia. Solo admin. El total no cambia nunca.
 * @param id Id del pedido, ya validado como entero positivo.
 * @param entrada Medio nuevo y `confirmaSinPago`, que solo debe ser true si la
 *   dueña confirmó que revisó el banco y el dinero de la transferencia no llegó.
 * @returns Si cambió y el número. `cambiado: false` (motivo MISMO_MEDIO) si ya
 *   tenía ese medio.
 * @throws {ErrorApi} DATOS_INVALIDOS (400); PEDIDO_NO_PAGABLE o
 *   COMPROBANTE_INFORMADO (409); MEDIO_PAGO_NO_DISPONIBLE (503); NO_ENCONTRADO;
 *   401 sin sesión, 403 sin PAGOS_CONFIRMAR.
 */
export const cambiarMedioPago = (id: number, entrada: CambioMedioEntrada) =>
    apiFetch<CambioMedioResultado>(`/admin/pedidos/${id}/medio-pago`, {
        method: "PATCH",
        body: JSON.stringify({ medioPago: entrada.medioPago, confirmaSinPago: entrada.confirmaSinPago }),
    });
