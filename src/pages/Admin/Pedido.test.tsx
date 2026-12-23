import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, test } from "vitest";

import { AuthProvider } from "@/auth/AuthContext";
import { formatearFechaHora, formatearPrecio } from "@/lib/formato";
import type { PedidoAdminDetalle, RolUsuario } from "@/types";

import { AccionesPedido, DetallePedido } from "./Pedido";

const ATAQUE = '<img src=x onerror="alert(1)">';
const ATAQUE_ESCAPADO = "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;";

/** Pedido con envío, con lo que se cambie en cada test. */
const detalle = (cambios: Partial<PedidoAdminDetalle> = {}): PedidoAdminDetalle => ({
  id: 12,
  numero: "VEL-4K7Q2X",
  canal: "tienda",
  creadoEn: "2026-10-20T15:00:00.000Z",
  clienteNombre: "Lucía Fernández",
  total: "39350.00",
  medioPago: "mercadopago",
  estadoPago: "aprobado",
  estadoPedido: "en_preparacion",
  metodoEntrega: "envio",
  expiraEn: null,
  avisoVencido: false,
  revisionPagoDesde: null,
  inconsistente: false,
  cliente: {
    nombre: "Lucía Fernández",
    email: "lucia@example.com",
    telefono: "358 412-3344",
    documento: null,
  },
  entrega: {
    metodo: "envio",
    zona: "Provincia de Córdoba",
    correo: null,
    direccion: {
      calle: "San Martín",
      numero: "123",
      extra: null,
      ciudad: "Río Cuarto",
      provincia: "Córdoba",
      cp: "5800",
    },
    seguimiento: null,
  },
  totales: {
    subtotal: "36500.00",
    descuentoCupon: "0.00",
    ajusteMedioPago: "3650.00",
    costoEnvio: "6500.00",
    total: "39350.00",
  },
  pago: { pagoId: "987654", metodo: "visa", comprobanteInformadoEn: null, tieneLinkMercadoPago: true },
  notasCliente: null,
  notasInternas: null,
  items: [
    {
      producto: "Éclat Noir",
      variante: "100 g",
      sku: "VEL-ECLAT-NOIR",
      precioUnitario: "8500.00",
      cantidad: 2,
      subtotal: "17000.00",
      esSet: false,
      inconsistente: false,
      componentes: [],
    },
  ],
  eventos: [
    {
      campo: "pago",
      estadoAnterior: "pendiente",
      estadoNuevo: "aprobado",
      origen: "webhook",
      usuarioId: null,
      detalle: null,
      creadoEn: "2026-10-20T15:10:00.000Z",
    },
  ],
  ...cambios,
});

describe("DetallePedido", () => {
  test("muestra como texto el HTML de cada campo que escribe la clienta", () => {
    const base = detalle();
    const html = renderToStaticMarkup(
      <DetallePedido
        pedido={detalle({
          cliente: { ...base.cliente, nombre: ATAQUE },
          entrega: { ...base.entrega, direccion: { ...base.entrega.direccion!, calle: ATAQUE } },
          notasCliente: ATAQUE,
        })}
      />
    );

    expect(html).not.toContain("<img");
    expect(html.split(ATAQUE_ESCAPADO).length - 1).toBe(3);
  });

  test("una venta del panel sin email muestra 'Sin email', no null ni un hueco", () => {
    const html = renderToStaticMarkup(
      <DetallePedido pedido={detalle({ cliente: { ...detalle().cliente, email: null as unknown as string } })} />,
    );

    expect(html).toContain("Sin email");
    expect(html).not.toContain("null");
  });

  test("muestra los totales tal como vienen, sin recalcularlos", () => {
    // Total incoherente a propósito: si la pantalla sumara, no aparecería.
    const base = detalle();
    const html = renderToStaticMarkup(
      <DetallePedido pedido={detalle({ totales: { ...base.totales, total: "99999.00" } })} />
    );

    expect(html).toContain(formatearPrecio("99999.00"));
  });

  test("un retiro con los opcionales en null no muestra null ni undefined", () => {
    const base = detalle();
    const html = renderToStaticMarkup(
      <DetallePedido
        pedido={detalle({
          metodoEntrega: "retiro",
          entrega: { metodo: "retiro", zona: null, correo: null, direccion: null, seguimiento: null },
          pago: { pagoId: null, metodo: null, comprobanteInformadoEn: null, tieneLinkMercadoPago: false },
          items: [{ ...base.items[0], sku: null }],
          eventos: [],
        })}
      />
    );

    expect(html).not.toMatch(/null|undefined/);
    expect(html).toContain("Retiro");
    expect(html).toContain("Sin movimientos.");
  });

  test("con el aviso de transferencia muestra la fecha de la reserva y qué pasa al vencer, nunca \"No vence\"", () => {
    const base = detalle();
    const expiraEn = "2026-11-04T20:13:00.000Z";
    const pendiente = {
      medioPago: "transferencia" as const,
      estadoPago: "pendiente" as const,
      expiraEn,
    };

    const sinAviso = renderToStaticMarkup(<DetallePedido pedido={detalle(pendiente)} />);
    expect(sinAviso).toContain(formatearFechaHora(expiraEn));
    expect(sinAviso).not.toContain("No vence");
    expect(sinAviso).not.toContain("espera tu decisión");

    const conAviso = renderToStaticMarkup(
      <DetallePedido
        pedido={detalle({
          ...pendiente,
          pago: { ...base.pago, comprobanteInformadoEn: "2026-11-03T20:21:00.000Z" },
        })}
      />
    );
    expect(conAviso).toContain(
      `Hasta el ${formatearFechaHora(expiraEn)} (la clienta avisó que transfirió; al vencer espera tu decisión, no se cancela sola)`,
    );
    expect(conAviso).not.toContain("No vence");
  });

  test("el historial traduce el origen y los estados", () => {
    const html = renderToStaticMarkup(<DetallePedido pedido={detalle()} />);

    expect(html).toContain("Origen: Mercado Pago");
    expect(html).toContain("Pago: Pendiente → Pagado");
    expect(html).not.toContain("webhook");
  });
});

/**
 * Renderiza las acciones con la sesión del rol pedido, dentro de un router de
 * memoria: useFetcher lo necesita.
 */
const acciones = (pedido: PedidoAdminDetalle, rol: RolUsuario = "admin") => {
  const usuario = { id: 1, nombre: "Prueba", email: "prueba@example.com", rol, permisos: [] };
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <AuthProvider usuario={usuario}>
          <AccionesPedido pedido={pedido} />
        </AuthProvider>
      ),
    },
  ]);

  return renderToStaticMarkup(<RouterProvider router={router} />);
};

/** Pedido nuevo, pendiente de pago, sin link de Mercado Pago: se puede cancelar. */
const cancelable = (cambios: Partial<PedidoAdminDetalle> = {}) => {
  const base = detalle();
  return detalle({
    estadoPago: "pendiente",
    estadoPedido: "nuevo",
    pago: { ...base.pago, tieneLinkMercadoPago: false },
    ...cambios,
  });
};

describe("AccionesPedido", () => {
  test("en preparación con envío pide el seguimiento y ofrece marcar enviado", () => {
    const html = acciones(detalle());

    expect(html).toContain('name="intencion" value="enviar"');
    expect(html).toContain('name="seguimiento"');
    expect(html).toContain("Marcar como enviado");
  });

  test("un retiro no pide seguimiento", () => {
    const base = detalle();
    const html = acciones(detalle({ entrega: { ...base.entrega, metodo: "retiro" } }));

    expect(html).toContain('value="enviar"');
    expect(html).not.toContain('name="seguimiento"');
  });

  test("sin acciones posibles no muestra el bloque", () => {
    expect(acciones(detalle({ estadoPedido: "entregado" }))).toBe("");
  });

  test("un admin puede cancelar un pedido nuevo sin pagar", () => {
    const html = acciones(cancelable());

    expect(html).toContain('value="cancelar"');
    expect(html).toContain('name="motivo"');
    expect(html).not.toContain('name="confirmaSinPago"');
  });

  test("un operador no ve la cancelación", () => {
    expect(acciones(cancelable(), "operador")).toBe("");
  });

  test("con link de Mercado Pago el botón está deshabilitado y explica por qué", () => {
    const base = detalle();
    const html = acciones(cancelable({ pago: { ...base.pago, tieneLinkMercadoPago: true } }));

    expect(html).not.toContain('value="cancelar"');
    expect(html).toMatch(/<button[^>]*disabled[^>]*aria-describedby="aviso-mercado-pago"/);
    expect(html).toContain("puede haber un pago en proceso");
  });

  test("si la clienta avisó que transfirió, pide la confirmación", () => {
    const base = detalle();
    const html = acciones(
      cancelable({
        pago: { ...base.pago, tieneLinkMercadoPago: false, comprobanteInformadoEn: "2026-10-30T12:00:00.000Z" },
      }),
    );

    // React no respeta el orden de los atributos: se revisa cada uno.
    const casilla = html.match(/<input type="checkbox"[^>]*>/)?.[0] ?? "";
    expect(casilla).toContain('name="confirmaSinPago"');
    expect(casilla).toContain('value="true"');
    expect(casilla).toContain("required");
  });

  test("confirmar pide el número de operación, obligatorio y con tope", () => {
    const html = acciones(transferencia());

    const campo = html.match(/<input[^>]*name="numeroOperacion"[^>]*>/)?.[0] ?? "";
    expect(campo).toContain("required");
    expect(campo).toContain('maxLength="60"');
    expect(campo).toContain('autoComplete="off"');
    // El segundo paso no se ofrece hasta que la API responda OPERACION_YA_USADA.
    expect(html).not.toContain("confirmarPagoCompartido");
    expect(html).not.toContain("Es un pago compartido");
  });
});

/** Transferencia nueva y sin pagar, sin aviso de la clienta. */
const transferencia = (cambios: Partial<PedidoAdminDetalle> = {}) => {
  const base = detalle();
  return detalle({
    medioPago: "transferencia",
    estadoPago: "pendiente",
    estadoPedido: "nuevo",
    pago: { pagoId: null, metodo: null, comprobanteInformadoEn: null, tieneLinkMercadoPago: false },
    totales: { ...base.totales, total: "32850.00" },
    ...cambios,
  });
};

describe("AccionesPedido: transferencia", () => {
  test("un admin ve registrar el aviso, con la advertencia de que no confirma el pago", () => {
    const html = acciones(transferencia());

    expect(html).toContain("Pago por transferencia");
    expect(html).toContain('value="registrarAviso"');
    expect(html).toContain("Registrar aviso");
    expect(html).toContain("El pedido deja de vencer. No confirma el pago.");
    expect(html).toMatch(/<button[^>]*aria-describedby="explicacion-aviso"/);
  });

  test("confirmar pide la casilla obligatoria y muestra el total que manda la API", () => {
    const html = acciones(transferencia());

    expect(html).toContain('value="confirmarPago"');
    expect(html).toContain("Confirmar pago recibido");
    expect(html).toContain(formatearPrecio("32850.00"));

    const casilla = html.match(/<input type="checkbox"[^>]*name="verificadoEnBanco"[^>]*>/)?.[0] ?? "";
    expect(casilla).toContain('value="true"');
    expect(casilla).toContain("required");
  });

  test("con el aviso ya registrado ofrece confirmar, pero no avisar otra vez", () => {
    const html = acciones(
      transferencia({
        pago: {
          pagoId: null,
          metodo: null,
          comprobanteInformadoEn: "2026-11-03T12:00:00.000Z",
          tieneLinkMercadoPago: false,
        },
      }),
    );

    expect(html).not.toContain('value="registrarAviso"');
    expect(html).toContain('value="confirmarPago"');
  });

  test("con el aviso ya registrado, el operador tampoco ve el número ni los botones de confirmar", () => {
    const base = transferencia();
    const html = acciones(
      transferencia({ pago: { ...base.pago, comprobanteInformadoEn: "2026-11-03T20:21:00.000Z" } }),
      "operador",
    );

    expect(html).toBe("");
    expect(html).not.toContain("numeroOperacion");
  });

  test("un operador no ve nada de la transferencia", () => {
    expect(acciones(transferencia(), "operador")).toBe("");
  });

  test("con el pago aprobado no se ofrece ni avisar ni confirmar", () => {
    const html = acciones(transferencia({ estadoPago: "aprobado" }));

    expect(html).not.toContain("Pago por transferencia");
    expect(html).not.toContain('value="confirmarPago"');
  });

  test("con Mercado Pago no aparece la parte de transferencia", () => {
    expect(acciones(cancelable({ medioPago: "mercadopago" }))).not.toContain("Pago por transferencia");
  });
});


describe("AccionesPedido: venta en persona", () => {
  /** Venta del panel pendiente. `canal: undefined` simula una respuesta sin el campo. */
  const enPersona = (
    cambios: Partial<PedidoAdminDetalle> = {},
    extra: { canal?: "panel" | "tienda" } = { canal: "panel" },
  ) => ({ ...cancelable({ medioPago: "efectivo", ...cambios }), ...extra }) as PedidoAdminDetalle;

  test("efectivo: «Registrar cobro» pregunta por el total de la API y lo manda como totalVisto", () => {
    const html = acciones(enPersona());

    expect(html).toContain("Registrar cobro");
    expect(html).toContain("¿Cobraste ");
    expect(html.replace(/&nbsp;|00a0/g, " ")).toContain(formatearPrecio("39350.00").replace(/00a0/g, " ") + " en efectivo?");
    expect(html).toContain('value="cobrarEfectivo"');
    expect(html).toMatch(/<input type="hidden" name="totalVisto" value="39350.00"/);
    expect(html).toContain("Cambiar a transferencia");
    expect(html).toContain('value="transferencia"');
  });

  test("transferencia: no hay «Registrar cobro», sí «Cambiar a efectivo» y el Confirmar pago recibido de siempre", () => {
    const html = acciones(enPersona({ medioPago: "transferencia" }));

    expect(html).not.toContain("Registrar cobro");
    expect(html).toContain("Cambiar a efectivo");
    expect(html).toContain("Confirmar pago recibido");
  });

  test.each([undefined, "tienda"] as const)("con canal %s no muestra ninguno de los dos botones", (canal) => {
    const html = acciones(enPersona({}, { canal }));

    expect(html).not.toContain("Registrar cobro");
    expect(html).not.toContain("Cambiar a transferencia");
    expect(html).not.toContain("Venta en persona");
  });

  test("el operador no ve los botones: piden PAGOS_CONFIRMAR", () => {
    const html = acciones(enPersona(), "operador");

    expect(html).not.toContain("Registrar cobro");
    expect(html).not.toContain("Cambiar a transferencia");
  });
});
