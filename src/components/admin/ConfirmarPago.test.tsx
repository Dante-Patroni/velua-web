import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { formatearPrecio } from "@/lib/formato";
import { RECORDATORIO_CONFIRMAR_PAGO } from "@/lib/mappings";
import type { ErrorAccionPedido } from "@/pages/Admin/Pedido.action";

import { ConfirmarPago } from "./ConfirmarPago";

const grupo = {
  pedidos: [
    { id: 41, numero: "VEL-4K7Q2X", total: "18500.00", estadoPago: "aprobado", estadoPedido: "nuevo" },
    { id: 44, numero: "VEL-9P2M3A", total: "5200.00", estadoPago: "devuelto", estadoPedido: "cancelado" },
  ],
  sumaConEste: "31200.00",
} as const;

/** Un fetcher mínimo: solo lo que el componente lee. */
const fetcherCon = (data: ErrorAccionPedido | null, state: "idle" | "submitting" = "idle") =>
  ({ Form: "form", data, state }) as unknown as Parameters<typeof ConfirmarPago>[0]["fetcher"];

const dibujar = (data: ErrorAccionPedido | null, enviando = false) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ConfirmarPago total="12700.00" fetcher={fetcherCon(data)} enviando={enviando} />
    </MemoryRouter>,
  );

const ERROR_GRUPO: ErrorAccionPedido = {
  codigo: "OPERACION_YA_USADA",
  intencion: "confirmarPago",
  grupo: grupo as unknown as NonNullable<ErrorAccionPedido["grupo"]>,
  numeroOperacion: "ABC123",
};

describe("ConfirmarPago: recordatorio de la regla", () => {
  it("está arriba del botón de confirmar, en el primer paso y en el segundo", () => {
    const primero = dibujar(null);
    const segundo = dibujar(ERROR_GRUPO);

    expect(primero).toContain(RECORDATORIO_CONFIRMAR_PAGO);
    expect(primero.indexOf(RECORDATORIO_CONFIRMAR_PAGO)).toBeLessThan(primero.indexOf("Sí, confirmar el pago"));
    expect(segundo).toContain(RECORDATORIO_CONFIRMAR_PAGO);
    expect(segundo.indexOf(RECORDATORIO_CONFIRMAR_PAGO)).toBeLessThan(segundo.indexOf("Es un pago compartido"));
  });

  it("dice las tres cosas de la regla, con las palabras acordadas", () => {
    expect(RECORDATORIO_CONFIRMAR_PAGO).toBe(
      "Antes de confirmar: mirá la transferencia en el banco, no en una captura. Si el número de operación está en tu lista de transferencias devueltas, no confirmes. Si la cuenta no es de la clienta, preguntale de quién es.",
    );
  });
});

describe("ConfirmarPago: segundo paso con OPERACION_YA_USADA", () => {
  it("lista cada pedido con enlace por id, su estado y su total", () => {
    const html = dibujar(ERROR_GRUPO);

    expect(html).toContain('href="/admin/pedidos/41"');
    expect(html).toContain('href="/admin/pedidos/44"');
    expect(html).toContain("VEL-4K7Q2X");
    expect(html).toContain(formatearPrecio("18500.00"));
  });

  it("muestra la suma que manda la API, tal cual", () => {
    expect(dibujar(ERROR_GRUPO)).toContain(formatearPrecio("31200.00"));
  });

  it("rotula con texto al devuelto y solo a ese", () => {
    const html = dibujar(ERROR_GRUPO);

    expect(html.match(/devuelto: no suma/g)).toHaveLength(1);
  });

  it("el botón compartido manda la intención, el número del 409 y exige la casilla", () => {
    const html = dibujar(ERROR_GRUPO);

    expect(html).toContain('value="confirmarPagoCompartido"');
    expect(html).toContain("Es un pago compartido");
    expect(html).toMatch(/<input type="hidden" name="numeroOperacion" value="ABC123"/);
    const casilla = html.match(/<input type="checkbox"[^>]*name="verificadoEnBanco"[^>]*>/)?.[0] ?? "";
    expect(casilla).toContain("required");
  });

  it("el enlace lleva solo el id numérico: ningún otro dato del pedido entra en la URL", () => {
    const html = dibujar({
      ...ERROR_GRUPO,
      grupo: {
        pedidos: [{ id: 41, numero: "VEL-4K7Q2X/../?x=1", total: "1.00", estadoPago: "aprobado", estadoPedido: "nuevo" }],
        sumaConEste: "2.00",
      },
    });

    const enlaces = html.match(/href="[^"]*"/g) ?? [];
    expect(enlaces).toEqual(['href="/admin/pedidos/41"']);
  });

  it("el enlace abre en otra pestaña, sin mandar la URL de este pedido", () => {
    const enlace = dibujar(ERROR_GRUPO).match(/<a [^>]*href="\/admin\/pedidos\/41"[^>]*>/)?.[0] ?? "";

    expect(enlace).toContain('target="_blank"');
    expect(enlace).toContain('rel="noopener noreferrer"');
  });

  it("el número que viaja es el del 409, y no hay otro campo de número que se pueda cambiar", () => {
    const html = dibujar(ERROR_GRUPO);

    expect(html.match(/name="numeroOperacion"/g)).toHaveLength(1);
    expect(html).toMatch(/<input type="hidden" name="numeroOperacion" value="ABC123"/);
    expect(html).not.toMatch(/<input(?![^>]*type="hidden")[^>]*name="numeroOperacion"/);
  });

  it("no ofrece confirmar el primer intento otra vez: solo compartido o corregir", () => {
    const html = dibujar(ERROR_GRUPO);

    expect(html).not.toContain('value="confirmarPago"');
    expect(html).toContain("Corregir el número");
  });

  it("con una petición en curso, los dos botones están deshabilitados", () => {
    const html = dibujar(ERROR_GRUPO, true);

    const botones: string[] = html.match(/<button[^>]*>/g) ?? [];
    expect(botones).toHaveLength(2);
    expect(botones.every((b) => b.includes("disabled"))).toBe(true);
  });

  it("no muestra el código crudo", () => {
    expect(dibujar(ERROR_GRUPO)).not.toContain("OPERACION_YA_USADA");
  });
});

describe("ConfirmarPago: la huella viaja con el reenvío", () => {
  it("manda un campo oculto por cada id del grupo, y la suma tal como vino", () => {
    const html = dibujar(ERROR_GRUPO);

    expect(html).toMatch(/<input type="hidden" name="pedidosVistos" value="41"/);
    expect(html).toMatch(/<input type="hidden" name="pedidosVistos" value="44"/);
    expect(html.match(/name="pedidosVistos"/g)).toHaveLength(2);
    expect(html).toMatch(/<input type="hidden" name="sumaVista" value="31200.00"/);
  });

  it("incluye también al pedido devuelto: la huella son los pedidos que se vieron, sumen o no", () => {
    expect(dibujar(ERROR_GRUPO)).toMatch(/name="pedidosVistos" value="44"/);
  });

  it("el primer paso no manda huella", () => {
    const html = dibujar(null);

    expect(html).not.toContain("pedidosVistos");
    expect(html).not.toContain("sumaVista");
  });
});

describe("ConfirmarPago: GRUPO_CAMBIO con el grupo nuevo", () => {
  const grupoNuevo = {
    pedidos: [
      { id: 41, numero: "VEL-4K7Q2X", total: "18500.00", estadoPago: "aprobado", estadoPedido: "nuevo" },
      { id: 52, numero: "VEL-7H3N8B", total: "5000.00", estadoPago: "aprobado", estadoPedido: "nuevo" },
    ],
    sumaConEste: "36200.00",
  };
  const ERROR_CAMBIO: ErrorAccionPedido = {
    codigo: "GRUPO_CAMBIO",
    intencion: "confirmarPagoCompartido",
    grupo: grupoNuevo as unknown as NonNullable<ErrorAccionPedido["grupo"]>,
    numeroOperacion: "ABC123",
  };

  it("avisa que el grupo cambió y pide revisar el banco, sin el código crudo", () => {
    const html = dibujar(ERROR_CAMBIO);

    expect(html).toContain("El grupo cambió desde que lo viste: revisá de nuevo el banco.");
    expect(html).not.toContain("GRUPO_CAMBIO");
  });

  it("muestra el grupo nuevo, con su suma, y reenvía esa huella", () => {
    const html = dibujar(ERROR_CAMBIO);

    expect(html).toContain('href="/admin/pedidos/52"');
    expect(html).toContain(formatearPrecio("36200.00"));
    expect(html).toMatch(/name="pedidosVistos" value="52"/);
    expect(html).toMatch(/name="sumaVista" value="36200.00"/);
  });

  it("la casilla llega destildada: hay que revisar el banco otra vez", () => {
    const casilla = dibujar(ERROR_CAMBIO).match(/<input type="checkbox"[^>]*name="verificadoEnBanco"[^>]*>/)?.[0] ?? "";

    expect(casilla).toContain("required");
    expect(casilla).not.toContain("checked");
  });

  it("sigue ofreciendo solo compartido o corregir, y no el aviso del primer intento", () => {
    const html = dibujar(ERROR_CAMBIO);

    expect(html).toContain("Es un pago compartido");
    expect(html).toContain("Corregir el número");
    expect(html).not.toContain("Otros pedidos ya usan ese número");
  });
});

describe("ConfirmarPago: GRUPO_CAMBIO con el número libre", () => {
  const ERROR_LIBRE: ErrorAccionPedido = {
    codigo: "GRUPO_CAMBIO",
    intencion: "confirmarPagoCompartido",
    grupo: { pedidos: [], sumaConEste: "12700.00" },
    numeroOperacion: "ABC123",
  };

  it("vuelve al primer paso: confirmar normal, y no ofrece el pago compartido", () => {
    const html = dibujar(ERROR_LIBRE);

    expect(html).toContain('value="confirmarPago"');
    expect(html).not.toContain("confirmarPagoCompartido");
    expect(html).not.toContain("Es un pago compartido");
    expect(html).not.toContain("Corregir el número");
  });

  it("no manda huella: sin pagoCompartido la API la rechazaría", () => {
    const html = dibujar(ERROR_LIBRE);

    expect(html).not.toContain("pedidosVistos");
    expect(html).not.toContain("sumaVista");
  });

  it("dice que nadie más usa el número, sin el código crudo, y conserva el número escrito", () => {
    const html = dibujar(ERROR_LIBRE);

    expect(html).toContain("Ese número ya no lo usa ningún otro pedido.");
    expect(html).not.toContain("GRUPO_CAMBIO");
    expect(html).toMatch(/name="numeroOperacion"[^>]*value="ABC123"|value="ABC123"[^>]*name="numeroOperacion"/);
  });

  it("la casilla del primer paso llega destildada", () => {
    const casilla = dibujar(ERROR_LIBRE).match(/<input type="checkbox"[^>]*name="verificadoEnBanco"[^>]*>/)?.[0] ?? "";

    expect(casilla).not.toContain("checked");
  });
});

describe("ConfirmarPago: primer paso", () => {
  it("sin error, el formulario pide el número y no muestra el segundo paso", () => {
    const html = dibujar(null);

    expect(html).toContain('value="confirmarPago"');
    expect(html).not.toContain("Es un pago compartido");
  });

  it("no promete un mail a la clienta: hoy no sale ninguno", () => {
    expect(dibujar(null)).not.toMatch(/mail/i);
  });

  it("un error de número inválido se muestra junto al campo, con su texto", () => {
    const html = dibujar({
      codigo: "DATOS_INVALIDOS",
      intencion: "confirmarPago",
      details: { numeroOperacion: "Número de operación inválido" },
    });

    expect(html).toContain("Número de operación inválido");
    expect(html).toContain('aria-invalid="true"');
  });

  it("REVISION_DE_PAGO_PENDIENTE nombra el pedido que la tiene", () => {
    const html = dibujar({
      codigo: "REVISION_DE_PAGO_PENDIENTE",
      intencion: "confirmarPagoCompartido",
      details: { pedido: "VEL-9P2M3A" },
    });

    expect(html).toContain("VEL-9P2M3A");
    expect(html).not.toContain("REVISION_DE_PAGO_PENDIENTE");
  });

  it("CONFLICTO_REINTENTABLE dice que se vuelva a confirmar", () => {
    const html = dibujar({ codigo: "CONFLICTO_REINTENTABLE", intencion: "confirmarPago" });

    expect(html).toContain("volvé a confirmar");
  });
});
