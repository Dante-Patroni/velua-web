import type { ActionFunctionArgs } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { crearPedido } from "@/lib/api/pedidos.api";
import { ErrorApi } from "@/lib/apiFetch";
import { enviarPedido, leerPedido } from "@/pages/Tienda/Checkout.action";
import { CLAVE_CONSENTIMIENTO } from "@/privacidad/consentimiento";
import type { PedidoCreado } from "@/types";

vi.mock("@/lib/api/pedidos.api", () => ({ crearPedido: vi.fn(), listarZonasEnvio: vi.fn() }));

const formulario = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [clave, valor] of Object.entries(campos)) datos.set(clave, valor);
  return datos;
};

const retiro = {
  items: JSON.stringify([{ varianteId: 9, cantidad: 2 }]),
  totalEsperado: "17000.00",
  medioPago: "mercadopago",
  metodo: "retiro",
  nombre: "  Lucía Fernández ",
  email: "lucia@example.com",
  telefono: "358 412-3344",
  documento: "",
};

const envio = {
  ...retiro,
  metodo: "envio",
  zonaEnvioId: "2",
  calle: "San Martín",
  numero: "123",
  extra: "",
  ciudad: "Río Cuarto",
  provincia: "Córdoba",
  cp: "5800",
};

describe("leerPedido", () => {
  it("arma un pedido de retiro, sin zona ni dirección", () => {
    expect(leerPedido(formulario(retiro))).toEqual({
      items: [{ varianteId: 9, cantidad: 2 }],
      cliente: {
        nombre: "Lucía Fernández",
        email: "lucia@example.com",
        telefono: "358 412-3344",
        documento: null,
      },
      entrega: { metodo: "retiro" },
      medioPago: "mercadopago",
      totalEsperado: "17000.00",
      consentimientoMeta: false,
      versionPrivacidad: "2",
    });
  });

  it("acepta la transferencia y la manda tal cual al pedido", () => {
    expect(leerPedido(formulario({ ...retiro, medioPago: "transferencia" }))?.medioPago).toBe("transferencia");
  });

  it("arma un pedido con envío: zona numérica y dirección, con el extra vacío como null", () => {
    const pedido = leerPedido(formulario(envio));

    expect(pedido?.entrega).toEqual({
      metodo: "envio",
      zonaEnvioId: 2,
      direccion: {
        calle: "San Martín",
        numero: "123",
        extra: null,
        ciudad: "Río Cuarto",
        provincia: "Córdoba",
        cp: "5800",
      },
    });
  });

  it("manda el total esperado como texto, sin convertirlo a número", () => {
    expect(leerPedido(formulario(retiro))?.totalEsperado).toBe("17000.00");
  });

  it("sanea el carrito: descarta las líneas con precio y las inválidas", () => {
    const sucio = JSON.stringify([
      { varianteId: 9, cantidad: 2, precio: "1.00" },
      { varianteId: -1, cantidad: 1 },
      { varianteId: 5, cantidad: 1 },
    ]);

    expect(leerPedido(formulario({ ...retiro, items: sucio }))?.items).toEqual([
      { varianteId: 5, cantidad: 1 },
    ]);
  });

  it("no arma el pedido si solo quedan líneas con claves de más", () => {
    const sucio = JSON.stringify([{ varianteId: 9, cantidad: 2, precio: "1.00" }]);

    expect(leerPedido(formulario({ ...retiro, items: sucio }))).toBeNull();
  });

  it.each([
    ["sin carrito", { items: "[]" }],
    ["carrito roto", { items: "no es json" }],
    ["total con formato raro", { totalEsperado: "17,000" }],
    ["total vacío", { totalEsperado: "" }],
    ["medio de pago desconocido", { medioPago: "efectivo" }],
    ["sin medio de pago", { medioPago: "" }],
    ["método de entrega desconocido", { metodo: "drone" }],
    ["envío sin zona", { ...envio, zonaEnvioId: "" }],
    ["envío con zona inválida", { ...envio, zonaEnvioId: "-3" }],
  ])("devuelve null: %s", (_nombre, cambio) => {
    expect(leerPedido(formulario({ ...retiro, ...cambio }))).toBeNull();
  });
});

describe("enviarPedido", () => {
  const argumentos = (campos: Record<string, string>) =>
    ({
      request: new Request("http://localhost/checkout", { method: "POST", body: formulario(campos) }),
      params: {},
      context: {},
    }) as unknown as ActionFunctionArgs;

  beforeEach(() => {
    vi.mocked(crearPedido).mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("con link de Mercado Pago, manda a pagar", async () => {
    vi.mocked(crearPedido).mockResolvedValue({
      numero: "VEL-4K7Q2X",
      urlPago: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1",
    } as PedidoCreado);

    await expect(enviarPedido(argumentos(retiro))).resolves.toEqual({
      ok: true,
      numero: "VEL-4K7Q2X",
      destino: { tipo: "externo", url: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1" },
    });
  });

  it("si Mercado Pago no respondió (urlPago null), va a la página del pedido", async () => {
    vi.mocked(crearPedido).mockResolvedValue({ numero: "VEL-4K7Q2X", urlPago: null } as PedidoCreado);

    await expect(enviarPedido(argumentos(retiro))).resolves.toEqual({
      ok: true,
      numero: "VEL-4K7Q2X",
      destino: { tipo: "interno", ruta: "/pedido/VEL-4K7Q2X" },
    });
  });

  it("devuelve el código de la API y los errores por campo, sin mensajes", async () => {
    vi.mocked(crearPedido).mockRejectedValue(
      new ErrorApi("DATOS_INVALIDOS", 400, { "cliente.email": "Email inválido" }),
    );

    await expect(enviarPedido(argumentos(retiro))).resolves.toEqual({
      ok: false,
      codigo: "DATOS_INVALIDOS",
      details: { "cliente.email": "Email inválido" },
    });
  });

  it.each(["CARRITO_DESACTUALIZADO", "TOTAL_CAMBIO", "STOCK_INSUFICIENTE"])(
    "%s vuelve como código para que la página vuelva a cotizar",
    async (codigo) => {
      vi.mocked(crearPedido).mockRejectedValue(new ErrorApi(codigo, 409));

      await expect(enviarPedido(argumentos(retiro))).resolves.toMatchObject({ ok: false, codigo });
    },
  );

  it("un formulario mal formado no llega a la API", async () => {
    await expect(enviarPedido(argumentos({ ...retiro, items: "[]" }))).resolves.toEqual({
      ok: false,
      codigo: "DATOS_INVALIDOS",
    });
    expect(crearPedido).not.toHaveBeenCalled();
  });

  it("un error que no es de la API no se pierde ni se muestra crudo", async () => {
    vi.mocked(crearPedido).mockRejectedValue(new Error("boom con datos de Lucía"));

    await expect(enviarPedido(argumentos(retiro))).resolves.toEqual({
      ok: false,
      codigo: "ERROR_DESCONOCIDO",
    });
  });

  it("no escribe los datos personales en la consola, ni al fallar", async () => {
    const consola = [
      vi.spyOn(console, "log").mockImplementation(() => {}),
      vi.spyOn(console, "error").mockImplementation(() => {}),
      vi.spyOn(console, "warn").mockImplementation(() => {}),
      vi.spyOn(console, "info").mockImplementation(() => {}),
      vi.spyOn(console, "debug").mockImplementation(() => {}),
    ];
    vi.mocked(crearPedido)
      .mockResolvedValueOnce({ numero: "VEL-1", urlPago: null } as PedidoCreado)
      .mockRejectedValueOnce(new ErrorApi("ERROR_INTERNO", 500))
      .mockRejectedValueOnce(new Error("falla"));

    await enviarPedido(argumentos(retiro));
    await enviarPedido(argumentos(retiro));
    await enviarPedido(argumentos(retiro));

    for (const espia of consola) expect(espia).not.toHaveBeenCalled();
  });
});

describe("elección de privacidad en el pedido", () => {
  const guardado = (valor: string | null) =>
    vi.stubGlobal("localStorage", {
      getItem: (clave: string) => (clave === CLAVE_CONSENTIMIENTO ? valor : null),
      setItem: () => {},
    });

  afterEach(() => vi.unstubAllGlobals());

  it("manda true solo con una aceptación de la versión vigente", () => {
    guardado(JSON.stringify({ marketing: true, version: "2" }));

    const pedido = leerPedido(formulario(retiro));

    expect(pedido?.consentimientoMeta).toBe(true);
    expect(pedido?.versionPrivacidad).toBe("2");
  });

  it.each([
    ["sin elección", null],
    ["con rechazo", JSON.stringify({ marketing: false, version: "2" })],
    ["con una aceptación de la versión 1 (el texto cambió)", JSON.stringify({ marketing: true, version: "1" })],
    ["con una versión vieja", JSON.stringify({ marketing: true, version: "0" })],
    ["con marketing como texto", JSON.stringify({ marketing: "true", version: "2" })],
    ["con claves de más", JSON.stringify({ marketing: true, version: "2", extra: 1 })],
    ["con JSON roto", "{no es json"],
  ])("manda false %s, siempre booleano y con la versión vigente", (_caso, valor) => {
    guardado(valor);

    for (const campos of [retiro, envio]) {
      const pedido = leerPedido(formulario(campos));

      expect(pedido?.consentimientoMeta).toBe(false);
      expect(pedido?.versionPrivacidad).toBe("2");
    }
  });

  it("manda false si el localStorage lanza, y el pedido sigue igual", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("sin permiso");
      },
    });

    const pedido = leerPedido(formulario(retiro));

    expect(pedido?.consentimientoMeta).toBe(false);
    expect(pedido?.totalEsperado).toBe("17000.00");
  });

  it("lee la elección al enviar, no al cargar el módulo", () => {
    guardado(null);
    expect(leerPedido(formulario(retiro))?.consentimientoMeta).toBe(false);

    guardado(JSON.stringify({ marketing: true, version: "2" }));
    expect(leerPedido(formulario(retiro))?.consentimientoMeta).toBe(true);
  });
});

describe("envío por Correo en el pedido", () => {
  const domicilio = {
    ...retiro,
    metodo: "correo",
    correoTipo: "domicilio",
    correoProvincia: "X",
    correoCp: "5000",
    calle: "San Martín",
    numero: "123",
    extra: "Piso 2",
    ciudad: "Córdoba",
  };

  const sucursal = {
    ...retiro,
    metodo: "correo",
    correoTipo: "sucursal",
    correoProvincia: "B",
    correoSucursal: "B0123",
  };

  it("a domicilio: claves exactas, y provincia y cp solo en `correo`, nunca en la dirección", () => {
    const entrega = leerPedido(formulario(domicilio))?.entrega;

    expect(entrega).toEqual({
      metodo: "correo",
      correo: { tipo: "domicilio", provincia: "X", cp: "5000" },
      direccion: { calle: "San Martín", numero: "123", extra: "Piso 2", ciudad: "Córdoba" },
    });
    expect(Object.keys(entrega!.correo!)).toEqual(["tipo", "provincia", "cp"]);
    expect(entrega!.direccion).not.toHaveProperty("provincia");
    expect(entrega!.direccion).not.toHaveProperty("cp");
    expect(entrega).not.toHaveProperty("zonaEnvioId");
  });

  it("a domicilio: el extra vacío va como null", () => {
    expect(leerPedido(formulario({ ...domicilio, extra: "" }))?.entrega.direccion?.extra).toBeNull();
  });

  it("a sucursal: claves exactas, sin dirección y sin cp", () => {
    const entrega = leerPedido(formulario(sucursal))?.entrega;

    expect(entrega).toEqual({
      metodo: "correo",
      correo: { tipo: "sucursal", provincia: "B", sucursal: "B0123" },
    });
    expect(Object.keys(entrega!.correo!)).toEqual(["tipo", "provincia", "sucursal"]);
    expect(entrega).not.toHaveProperty("direccion");
    expect(entrega).not.toHaveProperty("zonaEnvioId");
  });

  it("a sucursal: ignora una dirección o un cp que lleguen en el formulario", () => {
    const entrega = leerPedido(
      formulario({ ...sucursal, calle: "Falsa", numero: "1", ciudad: "X", correoCp: "5000" }),
    )?.entrega;

    expect(entrega).not.toHaveProperty("direccion");
    expect(entrega!.correo).not.toHaveProperty("cp");
  });

  it("no manda costo ni precio del envío, solo el total que la clienta vio", () => {
    const pedido = leerPedido(formulario({ ...domicilio, costoEnvio: "1.00", precio: "1.00" }))!;

    expect(JSON.stringify(pedido)).not.toMatch(/costo|precio/i);
    expect(pedido.totalEsperado).toBe("17000.00");
  });

  it("lleva igual la elección de privacidad", () => {
    expect(leerPedido(formulario(domicilio))).toMatchObject({ consentimientoMeta: false, versionPrivacidad: "2" });
  });

  it.each([
    ["una provincia que no es del Correo", { ...domicilio, correoProvincia: "I" }],
    ["una provincia vacía", { ...sucursal, correoProvincia: "" }],
    ["un tipo desconocido", { ...domicilio, correoTipo: "puerta" }],
  ])("se rechaza con %s", (_caso, campos) => {
    expect(leerPedido(formulario(campos))).toBeNull();
  });

  it("un CP o una sucursal incompletos se mandan tal cual: lo valida la API, por campo", () => {
    expect(leerPedido(formulario({ ...domicilio, correoCp: "50" }))?.entrega.correo?.cp).toBe("50");
    expect(leerPedido(formulario({ ...sucursal, correoSucursal: "" }))?.entrega.correo?.sucursal).toBe("");
  });
});
