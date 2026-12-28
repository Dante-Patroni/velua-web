import { renderToStaticMarkup } from "react-dom/server";
import {
  MemoryRouter,
  createMemoryRouter,
  RouterProvider,
} from "react-router-dom";
import { describe, expect, test } from "vitest";

import { AuthProvider } from "@/auth/AuthContext";
import { ListaPedidos } from "@/components/admin/ListaPedidos";
import { ProductosPedido } from "@/components/admin/ProductosPedido";
import { obtenerMensajeError } from "@/lib/mappings";
import type { PedidoAdminDetalle, PedidoAdminFila, RolUsuario } from "@/types";

import fuenteProductos from "@/components/admin/ProductosPedido.tsx?raw";

import { AccionesPedido, Pedido } from "./Pedido";
import fuenteAccion from "./Pedido.action.ts?raw";
import fuentePantalla from "./Pedido.tsx?raw";
import {
  TEXTO_PEDIDO_ROTO,
  agruparPorParte,
  filaParaRevisar,
  itemRoto,
  pedidoRoto,
  unidadesParaArmar,
  type ItemPedido,
} from "./Pedido.sets";
import { accionesDelPedido } from "./Pedido.utils";

const ATAQUE = '<img src=x onerror="alert(1)">';
const ATAQUE_ESCAPADO = "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;";

/** Un elegido de un set. */
const elegido = (
  parte: string,
  producto: string,
  cantidadPorSet = 1,
  varianteId = 3,
) => ({
  parte,
  varianteId,
  producto,
  variante: "100 g",
  cantidadPorSet,
});

/** Un ítem de set con lo elegido, con lo que se cambie en cada test. */
const itemSet = (cambios: Partial<ItemPedido> = {}): ItemPedido => ({
  producto: "Set Navidad",
  variante: "Caja",
  sku: null,
  precioUnitario: "20000.00",
  cantidad: 2,
  subtotal: "40000.00",
  esSet: true,
  inconsistente: false,
  componentes: [
    elegido("Jabones", "Lavanda", 2, 3),
    elegido("Jabones", "Coco", 1, 4),
    elegido("Bolsita", "Lienzo", 1, 5),
  ],
  ...cambios,
});

/** Un ítem común. */
const itemComun = (cambios: Partial<ItemPedido> = {}): ItemPedido => ({
  producto: "Éclat Noir",
  variante: "100 g",
  sku: "VEL-ECLAT",
  precioUnitario: "8500.00",
  cantidad: 1,
  subtotal: "8500.00",
  esSet: false,
  inconsistente: false,
  componentes: [],
  ...cambios,
});

/** Detalle mínimo de un pedido pagado y nuevo, listo para preparar. */
const detalle = (
  cambios: Partial<PedidoAdminDetalle> = {},
): PedidoAdminDetalle => ({
  id: 12,
  numero: "VEL-4K7Q2X",
  canal: "tienda",
  creadoEn: "2026-12-20T15:00:00.000Z",
  clienteNombre: "Clienta",
  total: "48500.00",
  medioPago: "transferencia",
  estadoPago: "aprobado",
  estadoPedido: "nuevo",
  metodoEntrega: "retiro",
  expiraEn: null,
  avisoVencido: false,
  revisionPagoDesde: null,
  inconsistente: false,
  cliente: {
    nombre: "Clienta",
    email: null,
    telefono: "358 400-0000",
    documento: null,
  },
  entrega: { metodo: "retiro", zona: null, correo: null, direccion: null, seguimiento: null },
  totales: {
    subtotal: "48500.00",
    descuentoCupon: "0.00",
    ajusteMedioPago: "0.00",
    costoEnvio: "0.00",
    total: "48500.00",
  },
  pago: {
    pagoId: null,
    metodo: null,
    comprobanteInformadoEn: null,
    tieneLinkMercadoPago: false,
  },
  notasCliente: null,
  notasInternas: null,
  items: [itemComun(), itemSet()],
  eventos: [],
  ...cambios,
});

const oGuion = (v: string | null | undefined) => v ?? "—";

/**
 * @description Renderiza la pantalla del pedido con la sesión del rol pedido, con
 * el pedido ya cargado (sin red).
 */
const pantalla = (pedido: PedidoAdminDetalle, rol: RolUsuario = "admin") => {
  const usuario = {
    id: 1,
    nombre: "Prueba",
    email: "prueba@example.com",
    rol,
    permisos: [],
  };
  const router = createMemoryRouter(
    [
      {
        id: "pedido",
        path: "/",
        element: (
          <AuthProvider usuario={usuario}>
            <Pedido />
          </AuthProvider>
        ),
      },
    ],
    { hydrationData: { loaderData: { pedido: { pedido } } } },
  );
  return renderToStaticMarkup(<RouterProvider router={router} />);
};

/** Renderiza solo las acciones. */
const acciones = (pedido: PedidoAdminDetalle, rol: RolUsuario = "admin") => {
  const usuario = {
    id: 1,
    nombre: "Prueba",
    email: "prueba@example.com",
    rol,
    permisos: [],
  };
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

describe("itemRoto (P4: falla cerrado)", () => {
  test.each([
    ["común sano", itemComun(), false],
    ["set con lo elegido", itemSet(), false],
    ["la API lo marca", itemComun({ inconsistente: true }), true],
    [
      "set sin elegidos, aunque la API diga false",
      itemSet({ componentes: [] }),
      true,
    ],
    [
      "común con elegidos, aunque la API diga false",
      itemComun({ componentes: [elegido("X", "Y")] }),
      true,
    ],
  ])("%s → %s", (_caso, item, esperado) => {
    expect(itemRoto(item)).toBe(esperado);
  });

  test.each([
    ["esSet null", { esSet: null }],
    ["esSet 1", { esSet: 1 }],
    ["inconsistente ausente", { inconsistente: undefined }],
    ["componentes no es una lista", { componentes: null }],
    ["cantidad rara en un set (P5)", { cantidad: 1.5 }],
  ])("%s: se trata como roto", (_caso, cambios) => {
    expect(itemRoto(itemSet(cambios as unknown as Partial<ItemPedido>))).toBe(
      true,
    );
  });
});

describe("pedidoRoto y filaParaRevisar", () => {
  test("un pedido sano no está roto", () => {
    expect(pedidoRoto(detalle())).toBe(false);
  });

  test("con un ítem roto, el pedido está roto aunque la API diga false", () => {
    expect(
      pedidoRoto(
        detalle({ items: [itemComun(), itemSet({ componentes: [] })] }),
      ),
    ).toBe(true);
  });

  test.each([[true], [undefined], [null], ["false"], [0]])(
    "si la marca del pedido no es exactamente false (%s), está roto",
    (valor) => {
      expect(
        pedidoRoto(detalle({ inconsistente: valor as unknown as boolean })),
      ).toBe(true);
      expect(
        filaParaRevisar({ inconsistente: valor as unknown as boolean }),
      ).toBe(true);
    },
  );

  test("una fila con false no se marca", () => {
    expect(filaParaRevisar({ inconsistente: false })).toBe(false);
  });
});

describe("unidadesParaArmar (P5)", () => {
  test("multiplica sets por unidades por set", () => {
    expect(unidadesParaArmar(3, 2)).toBe(6);
  });

  test.each([
    [0, 2],
    [-1, 2],
    [1.5, 2],
    [2, Number.NaN],
    ["2", 2],
    [null, 2],
    [Number.MAX_SAFE_INTEGER, 2],
    [1000, 100],
  ])("con %s × %s no multiplica", (cantidad, porSet) => {
    expect(unidadesParaArmar(cantidad, porSet)).toBe(null);
  });
});

describe("agruparPorParte", () => {
  test("agrupa por parte en el orden en que llegan, sin reordenar", () => {
    const partes = agruparPorParte(itemSet().componentes);
    expect(partes.map((p) => p.parte)).toEqual(["Jabones", "Bolsita"]);
    expect(partes[0].elegidos.map((e) => e.producto)).toEqual([
      "Lavanda",
      "Coco",
    ]);
  });
});

describe("ProductosPedido: lo elegido en cada set", () => {
  const render = (items: ItemPedido[]) =>
    renderToStaticMarkup(<ProductosPedido items={items} oGuion={oGuion} />);

  test("muestra el set, sus partes y cuántas unidades separar para armar todos", () => {
    const html = render([itemSet()]);
    expect(html).toContain("Set");
    expect(html).toContain("Jabones:");
    expect(html).toContain("2 × Lavanda (100 g)");
    expect(html).toContain("para armar: 4");
    expect(html).toContain("1 × Coco (100 g)");
    expect(html).toContain("para armar: 2");
    expect(html).toContain("Bolsita:");
    expect(html).not.toContain("Mal guardado");
  });

  test("con un solo set no repite «para armar»", () => {
    expect(render([itemSet({ cantidad: 1 })])).not.toContain("para armar");
  });

  test("un ítem común no muestra elegidos ni la etiqueta de set", () => {
    const html = render([itemComun()]);
    expect(html).not.toContain("Jabones");
    expect(html).not.toContain(">Set<");
  });

  test("marca el ítem mal guardado", () => {
    expect(render([itemSet({ componentes: [] })])).toContain("Mal guardado");
  });

  test("un nombre con HTML se muestra como texto (P1)", () => {
    const html = render([itemSet({ componentes: [elegido(ATAQUE, ATAQUE)] })]);
    expect(html).toContain(ATAQUE_ESCAPADO);
    expect(html).not.toContain(ATAQUE);
  });
});

describe("P2: el pedido muestra lo congelado, nunca la configuración actual del set", () => {
  test("ni la pantalla ni su loader consultan el set", () => {
    for (const fuente of [fuentePantalla, fuenteAccion, fuenteProductos]) {
      expect(fuente.length).toBeGreaterThan(100);
      expect(fuente).not.toMatch(/obtenerCombo|\/combo/);
    }
  });
});

describe("pedido mal guardado en la pantalla", () => {
  test("muestra el cartel arriba, con role=alert", () => {
    const html = pantalla(detalle({ items: [itemSet({ componentes: [] })] }));
    expect(html).toContain('role="alert"');
    expect(html).toContain(TEXTO_PEDIDO_ROTO.slice(0, 40));
  });

  test("un pedido sano no muestra el cartel", () => {
    expect(pantalla(detalle())).not.toContain(TEXTO_PEDIDO_ROTO.slice(0, 40));
  });

  test("no ofrece preparar ni cancelar (la API igual lo rechaza)", () => {
    const sano = acciones(detalle());
    expect(sano).toContain('value="preparar"');

    const roto = detalle({ inconsistente: true });
    expect(acciones(roto)).not.toContain('value="preparar"');
    expect(accionesDelPedido(roto, true).avance).toBe(null);
    expect(
      accionesDelPedido(
        detalle({ estadoPago: "pendiente", estadoPedido: "nuevo" }),
        true,
      ).cancelacion,
    ).toBe(null);
  });

  test("el operador ve lo mismo: el cartel y lo elegido", () => {
    const html = pantalla(
      detalle({ items: [itemSet({ componentes: [] }), itemSet()] }),
      "operador",
    );
    expect(html).toContain(TEXTO_PEDIDO_ROTO.slice(0, 40));
    expect(html).toContain("2 × Lavanda (100 g)");
  });

  test("PEDIDO_INCONSISTENTE tiene su texto en el panel", () => {
    expect(obtenerMensajeError("PEDIDO_INCONSISTENTE", "panel")).toContain(
      "mal guardado",
    );
  });
});

describe("ListaPedidos: marca «Revisar» (D2)", () => {
  const fila = (cambios: Partial<PedidoAdminFila> = {}): PedidoAdminFila => ({
    id: 12,
    numero: "VEL-4K7Q2X",
    canal: "tienda",
    creadoEn: "2026-12-20T15:00:00.000Z",
    clienteNombre: "Clienta",
    total: "8500.00",
    medioPago: "transferencia",
    estadoPago: "aprobado",
    estadoPedido: "nuevo",
    metodoEntrega: "retiro",
    expiraEn: null,
    avisoVencido: false,
    revisionPagoDesde: null,
    inconsistente: false,
    ...cambios,
  });
  const render = (datos: PedidoAdminFila[]) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ListaPedidos datos={datos} />
      </MemoryRouter>,
    );

  test("la fila mal guardada se marca en la tabla y en la tarjeta", () => {
    const html = render([fila({ inconsistente: true })]);
    expect(html.match(/Revisar: mal guardado/g)).toHaveLength(2);
  });

  test("la fila sana no", () => {
    expect(render([fila()])).not.toContain("Revisar");
  });

  test("falla cerrado: sin la marca, se marca", () => {
    expect(
      render([fila({ inconsistente: undefined as unknown as boolean })]),
    ).toContain("Revisar");
  });
});
