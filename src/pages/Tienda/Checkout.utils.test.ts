import { describe, expect, it } from "vitest";

import {
  type CondicionesPago,
  debeCotizarDeNuevo,
  errorDeCampo,
  esSucursalInvalida,
  mediosOfrecidos,
  mensajeFalloCheckout,
  mostrarTotal,
  puedePagarCheckout,
  resolverMedioPago,
} from "@/pages/Tienda/Checkout.utils";
import { cotizacionAlDia } from "@/carrito/cotizacion.utils";
import { MENSAJES_ENVIO_NO_DISPONIBLE, obtenerMensajeError } from "@/lib/mappings";

const cotizacionCon = (mercadopago: boolean, transferencia: boolean) => ({
  mediosPago: {
    mercadopago: { disponible: mercadopago, total: mercadopago ? "39350.00" : null },
    transferencia: { disponible: transferencia, total: transferencia ? "32850.00" : null },
  },
});

describe("mediosOfrecidos", () => {
  it("ofrece los dos medios con el total que informa la API", () => {
    expect(mediosOfrecidos(cotizacionCon(true, true))).toEqual([
      { medio: "mercadopago", total: "39350.00" },
      { medio: "transferencia", total: "32850.00" },
    ]);
  });

  it("no ofrece el que la API marca como no disponible", () => {
    expect(mediosOfrecidos(cotizacionCon(true, false))).toEqual([{ medio: "mercadopago", total: "39350.00" }]);
    expect(mediosOfrecidos(cotizacionCon(false, false))).toEqual([]);
  });

  it("no ofrece un medio disponible que viene sin total", () => {
    const rara = { mediosPago: { ...cotizacionCon(true, true).mediosPago, transferencia: { disponible: true, total: null } } };

    expect(mediosOfrecidos(rara).map(({ medio }) => medio)).toEqual(["mercadopago"]);
  });

  it("sin cotización no ofrece nada", () => {
    expect(mediosOfrecidos(null)).toEqual([]);
  });
});

describe("resolverMedioPago", () => {
  it("respeta lo elegido si la API lo ofrece", () => {
    expect(resolverMedioPago("transferencia", cotizacionCon(true, true))).toBe("transferencia");
  });

  it("pasa al que sí se ofrece si el elegido dejó de estar disponible", () => {
    expect(resolverMedioPago("transferencia", cotizacionCon(true, false))).toBe("mercadopago");
    expect(resolverMedioPago("mercadopago", cotizacionCon(false, true))).toBe("transferencia");
  });

  it("devuelve null si no se ofrece ninguno", () => {
    expect(resolverMedioPago("mercadopago", cotizacionCon(false, false))).toBeNull();
  });

  it("sin cotización respeta lo elegido", () => {
    expect(resolverMedioPago("transferencia", null)).toBe("transferencia");
  });
});

describe("errorDeCampo con el Correo", () => {
  const details = {
    "correo.cp": "El código postal no es válido",
    "entrega.correo": "Faltan datos del envío",
    "entrega.correo.provincia": "Elegí una provincia",
    "entrega.direccion.calle": "Falta la calle",
  };

  it("cada error va a su campo", () => {
    expect(errorDeCampo(details, "cp")).toBe("El código postal no es válido");
    expect(errorDeCampo(details, "correo")).toBe("Faltan datos del envío");
    expect(errorDeCampo(details, "provincia")).toBe("Elegí una provincia");
    expect(errorDeCampo(details, "calle")).toBe("Falta la calle");
    expect(errorDeCampo(details, "sucursal")).toBeUndefined();
  });
});

describe("debeCotizarDeNuevo", () => {
  it.each(["CARRITO_DESACTUALIZADO", "TOTAL_CAMBIO", "STOCK_INSUFICIENTE", "MEDIO_PAGO_NO_DISPONIBLE"])(
    "%s: el estado cambió, hay que volver a cotizar",
    (codigo) => {
      expect(debeCotizarDeNuevo(codigo)).toBe(true);
    },
  );

  it.each(["DATOS_INVALIDOS", "ZONA_INVALIDA", "LIMITE_SUPERADO", "ERROR_INTERNO", "ALGO_NUEVO"])(
    "%s no es un cambio del carrito",
    (codigo) => {
      expect(debeCotizarDeNuevo(codigo)).toBe(false);
    },
  );
});

describe("errorDeCampo", () => {
  const details = {
    "cliente.email": "Email inválido",
    "entrega.direccion.calle": "Falta la calle",
    telefono: "Falta el teléfono",
  };

  it("encuentra el campo por su ruta completa o por su nombre", () => {
    expect(errorDeCampo(details, "email")).toBe("Email inválido");
    expect(errorDeCampo(details, "calle")).toBe("Falta la calle");
    expect(errorDeCampo(details, "telefono")).toBe("Falta el teléfono");
    expect(errorDeCampo(details, "cliente.email")).toBe("Email inválido");
  });

  it("muestra el error de la zona gratis en el código postal, no como error general", () => {
    const deLaApi = { "entrega.direccion.cp": "Ese código postal no corresponde a la zona elegida" };

    expect(errorDeCampo(deLaApi, "cp")).toBe("Ese código postal no corresponde a la zona elegida");
    expect(errorDeCampo(deLaApi, "calle")).toBeUndefined();
    expect(errorDeCampo(deLaApi, "zonaEnvioId")).toBeUndefined();
  });

  it("no confunde un campo con otro que solo termina parecido", () => {
    expect(errorDeCampo({ "cliente.nombre": "Falta" }, "ombre")).toBeUndefined();
  });

  it("sin errores o sin ese campo devuelve undefined", () => {
    expect(errorDeCampo(undefined, "email")).toBeUndefined();
    expect(errorDeCampo({}, "email")).toBeUndefined();
    expect(errorDeCampo(details, "cp")).toBeUndefined();
  });
});

describe("puedePagarCheckout", () => {
  const listo: CondicionesPago = {
    confirmado: true,
    faltaZona: false,
    faltaCorreo: false,
    errorEnvio: false,
    enviando: false,
    medioPago: "mercadopago",
    sinMedios: false,
  };

  it("con todo en orden se puede pagar", () => {
    expect(puedePagarCheckout(listo)).toBe(true);
  });

  it.each([
    ["no está confirmado", { confirmado: false }],
    ["falta la zona", { faltaZona: true }],
    ["falta elegir algo del Correo", { faltaCorreo: true }],
    ["el Correo no pudo cotizar", { errorEnvio: true }],
    ["se está enviando", { enviando: true }],
    ["no hay medio de pago", { medioPago: null }],
    ["la API no ofrece medios", { sinMedios: true }],
  ] as const)("no se puede pagar si %s", (_caso, cambio) => {
    expect(puedePagarCheckout({ ...listo, ...cambio })).toBe(false);
  });

  it("cotización buena con la misma clave y 503 al recotizar: no se puede pagar", () => {
    // La cotización anterior sigue guardada con la clave K; el Correo responde ENVIO_NO_DISPONIBLE para K.
    const alDia = cotizacionAlDia("K", "K", "K");

    expect(alDia).toBe(false);
    expect(puedePagarCheckout({ ...listo, confirmado: alDia, errorEnvio: true })).toBe(false);
    // Aunque la pantalla creyera estar al día, el error por sí solo frena el pago.
    expect(puedePagarCheckout({ ...listo, confirmado: true, errorEnvio: true })).toBe(false);
  });
});

describe("cotizacionAlDia", () => {
  it("vale con la misma clave y sin error del Correo", () => {
    expect(cotizacionAlDia("K", "K", null)).toBe(true);
  });

  it("no vale con otra clave, sin cotización, o con ENVIO_NO_DISPONIBLE para esta clave", () => {
    expect(cotizacionAlDia("K", "otra", null)).toBe(false);
    expect(cotizacionAlDia(null, "K", null)).toBe(false);
    expect(cotizacionAlDia("K", "K", "K")).toBe(false);
  });

  it("un error del Correo de otra clave no invalida esta", () => {
    expect(cotizacionAlDia("K", "K", "vieja")).toBe(true);
  });
});

describe("mostrarTotal", () => {
  it("con el Correo, sin total mientras falta el envío o hay error", () => {
    expect(mostrarTotal("correo", true, false)).toBe(false);
    expect(mostrarTotal("correo", false, true)).toBe(false);
    expect(mostrarTotal("correo", true, true)).toBe(false);
    expect(mostrarTotal("correo", false, false)).toBe(true);
  });

  it("con otra entrega siempre se muestra", () => {
    expect(mostrarTotal("envio", false, false)).toBe(true);
    expect(mostrarTotal("retiro", false, false)).toBe(true);
    // faltaCorreo y errorEnvio solo cuentan con el Correo.
    expect(mostrarTotal("retiro", true, true)).toBe(true);
  });
});

describe("mensajeFalloCheckout", () => {
  it.each(["PESO_INVALIDO", "SUCURSAL_INVALIDA", "DESHABILITADO", "SIN_TARIFA"])(
    "ENVIO_NO_DISPONIBLE con motivo %s dice el mensaje de su motivo",
    (motivo) => {
      expect(mensajeFalloCheckout("ENVIO_NO_DISPONIBLE", { motivo })).toBe(
        MENSAJES_ENVIO_NO_DISPONIBLE[motivo as keyof typeof MENSAJES_ENVIO_NO_DISPONIBLE],
      );
    },
  );

  it("ENVIO_NO_DISPONIBLE sin motivo o con uno desconocido dice el genérico, sin el código", () => {
    for (const details of [undefined, {}, { motivo: "TIMEOUT" }]) {
      const mensaje = mensajeFalloCheckout("ENVIO_NO_DISPONIBLE", details);

      expect(mensaje).toBe(MENSAJES_ENVIO_NO_DISPONIBLE.DESHABILITADO);
      expect(mensaje).not.toContain("TIMEOUT");
    }
  });

  it("los demás códigos siguen por código y contexto del checkout", () => {
    expect(mensajeFalloCheckout("STOCK_INSUFICIENTE")).toBe(obtenerMensajeError("STOCK_INSUFICIENTE", "checkout"));
    expect(mensajeFalloCheckout("CODIGO_NUEVO")).toBe(obtenerMensajeError("CODIGO_NUEVO", "checkout"));
  });
});

describe("esSucursalInvalida", () => {
  it("solo con ENVIO_NO_DISPONIBLE y el motivo SUCURSAL_INVALIDA", () => {
    expect(esSucursalInvalida("ENVIO_NO_DISPONIBLE", { motivo: "SUCURSAL_INVALIDA" })).toBe(true);
    expect(esSucursalInvalida("ENVIO_NO_DISPONIBLE", { motivo: "PESO_INVALIDO" })).toBe(false);
    expect(esSucursalInvalida("ENVIO_NO_DISPONIBLE")).toBe(false);
    expect(esSucursalInvalida("DATOS_INVALIDOS", { motivo: "SUCURSAL_INVALIDA" })).toBe(false);
  });
});
