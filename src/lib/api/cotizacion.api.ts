import { apiFetch } from "@/lib/apiFetch";
import type { Cotizacion, CotizacionEntrada } from "@/types";

/**
 * Datos opcionales de la cotización: con zona o con `correo` se suma el envío (nunca los
 * dos a la vez) y con medio de pago se aplica su ajuste.
 */
export type OpcionesCotizacion = Pick<CotizacionEntrada, "zonaEnvioId" | "medioPago" | "correo">;

/**
 * @description Con envío por Correo la cotización va sin `zonaEnvioId`: son dos
 * envíos distintos y la API no los acepta juntos.
 * @param opciones Zona o Correo, y medio de pago.
 * @returns Las opciones listas para el cuerpo de la petición.
 */
const cuerpoDeOpciones = ({ zonaEnvioId, ...resto }: OpcionesCotizacion): OpcionesCotizacion =>
  resto.correo ? resto : { zonaEnvioId, ...resto };

/**
 * @description Cotiza un carrito. El carrito viaja como ids y cantidades: los
 * precios, los nombres y el stock los pone el servidor, y la respuesta trae los
 * avisos de lo que cambió (producto sin stock, Próximamente, cantidad ajustada).
 * No crea ni reserva nada. Sin zona se cotiza como retiro en persona.
 * @param items Carrito: variante y cantidad de cada línea.
 * @param signal Señal para cancelar la petición si el carrito cambia antes de que responda.
 * @param opciones Zona de envío o envío por Correo, y medio de pago, para el checkout.
 * @returns La cotización con las líneas, los avisos y los totales.
 * @throws {ErrorApi} CARRITO_SIN_ITEMS_VALIDOS si ninguno de los productos se puede vender; ENVIO_NO_DISPONIBLE (con `details.motivo`) si el Correo no puede cotizar.
 */
export const cotizarCarrito = (
  items: CotizacionEntrada["items"],
  signal?: AbortSignal,
  opciones: OpcionesCotizacion = {},
) =>
  apiFetch<Cotizacion>("/cotizar", {
    method: "POST",
    body: JSON.stringify({ items, ...cuerpoDeOpciones(opciones) }),
    signal,
  });
