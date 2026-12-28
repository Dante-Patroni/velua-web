import { describe, expect, it } from "vitest";

import { ErrorApi } from "./apiFetch";
import {
  ETIQUETAS_ESTADO_PEDIDO,
  ETIQUETAS_ENTREGA,
  ETIQUETAS_MEDIO_PAGO,
  MENSAJES_AVISO,
  MENSAJES_AVISO_VENTA,
  MENSAJES_ERROR,
  TEXTOS_ESTADO_PAGO,
  MENSAJE_ERROR_POR_DEFECTO,
  MENSAJES_ENVIO_NO_DISPONIBLE,
  PROVINCIAS_CORREO,
  mensajeDeError,
  mensajeEnvioNoDisponible,
  obtenerMensajeError,
  AYUDA_OLVIDE_CONTRASENA,
} from "./mappings";

// Lista de códigos de la API (OpenAPI y errorMapper.js). Se repite acá a propósito: si alguien borra un
// código del diccionario y del tipo a la vez, este test lo detecta.
const CODIGOS_DE_LA_API = [
  "DATOS_INVALIDOS", "JSON_INVALIDO", "NO_ENCONTRADO",
  "NO_AUTORIZADO", "TOKEN_INVALIDO", "TOKEN_EXPIRADO",
  "CREDENCIALES_INVALIDAS", "USUARIO_INACTIVO", "SIN_PERMISO",
  "CONFLICTO_DE_DATOS", "LIMITE_SUPERADO", "TRANSICION_INVALIDA",
  "PAGO_NO_APROBADO", "SEGUIMIENTO_REQUERIDO", "SIN_VARIANTES",
  "ULTIMA_VARIANTE_ACTIVA", "LIMITE_IMAGENES", "ARCHIVO_REQUERIDO",
  "TIPO_ARCHIVO_INVALIDO", "ARCHIVO_DEMASIADO_GRANDE", "ERROR_AL_SUBIR",
  "CATEGORIA_PADRE_INVALIDA", "CATEGORIA_CON_HIJAS", "CATEGORIA_CON_PRODUCTOS", "PRODUCTO_CON_VENTAS",
  "CARRITO_DESACTUALIZADO", "CARRITO_SIN_ITEMS_VALIDOS", "ERROR_INTERNO", "ORIGEN_NO_PERMITIDO", "PEDIDO_NO_PAGABLE", "PEDIDO_VENCIDO", "PEDIDO_YA_PAGADO", "PAGO_EN_PROCESO", "PEDIDO_EN_REVISION", "PROCESADOR_NO_CONFIGURADO", "PROCESADOR_NO_DISPONIBLE", "MEDIO_PAGO_NO_DISPONIBLE", "STOCK_INSUFICIENTE", "TOTAL_CAMBIO", "CLAVE_REUTILIZADA", "ZONA_INVALIDA",
  "OPERACION_YA_USADA", "REVISION_DE_PAGO_PENDIENTE", "CONFLICTO_REINTENTABLE", "ENVIO_NO_DISPONIBLE",
];

describe("obtenerMensajeError", () => {
  it.each(CODIGOS_DE_LA_API)("%s tiene mensaje propio en el contexto general", (codigo) => {
    const mensaje = obtenerMensajeError(codigo);

    expect(mensaje).not.toBe(MENSAJE_ERROR_POR_DEFECTO);
    expect(mensaje).not.toContain(codigo);
  });

  it("usa el mensaje del contexto cuando existe", () => {
    expect(obtenerMensajeError("CONFLICTO_DE_DATOS", "panel")).toBe(
      MENSAJES_ERROR.panel.CONFLICTO_DE_DATOS,
    );
    expect(obtenerMensajeError("CONFLICTO_DE_DATOS", "panel")).not.toBe(
      MENSAJES_ERROR.general.CONFLICTO_DE_DATOS,
    );
  });

  it("el límite del botón 'Ya transferí' tiene su mensaje propio, distinto del genérico", () => {
    const mensaje = obtenerMensajeError("LIMITE_SUPERADO", "aviso");

    expect(mensaje).toBe(MENSAJES_ERROR.aviso.LIMITE_SUPERADO);
    expect(mensaje).not.toBe(MENSAJES_ERROR.general.LIMITE_SUPERADO);
    expect(mensaje).toMatch(/WhatsApp/);
  });

  it("en el aviso, un código sin mensaje propio cae en el general", () => {
    expect(obtenerMensajeError("ERROR_INTERNO", "aviso")).toBe(MENSAJES_ERROR.general.ERROR_INTERNO);
  });

  it("dice cosas distintas del stock según la pantalla", () => {
    expect(obtenerMensajeError("STOCK_INSUFICIENTE", "ficha")).toBe(
      MENSAJES_ERROR.ficha.STOCK_INSUFICIENTE,
    );
    expect(obtenerMensajeError("STOCK_INSUFICIENTE", "checkout")).toBe(
      MENSAJES_ERROR.checkout.STOCK_INSUFICIENTE,
    );
    expect(obtenerMensajeError("STOCK_INSUFICIENTE")).toBe(
      MENSAJES_ERROR.general.STOCK_INSUFICIENTE,
    );
  });

  it.each([
    ["PEDIDO_NO_PAGABLE", "Este pedido no se puede pagar desde acá. Si tenés dudas, escribinos por WhatsApp."],
    ["PEDIDO_YA_PAGADO", "Tu pago ya está acreditado."],
  ])("%s le habla a la dueña en el panel y no cambia lo que lee la clienta", (codigo, deLaClienta) => {
    expect(obtenerMensajeError(codigo, "panel")).toBe(
      MENSAJES_ERROR.panel[codigo as keyof typeof MENSAJES_ERROR.panel],
    );
    expect(obtenerMensajeError(codigo, "panel")).not.toBe(deLaClienta);
    // La tienda sigue diciendo exactamente lo mismo que antes.
    expect(obtenerMensajeError(codigo)).toBe(deLaClienta);
    expect(obtenerMensajeError(codigo, "checkout")).toBe(deLaClienta);
  });

  it("cae al contexto general si el contexto no define el código", () => {
    expect(obtenerMensajeError("SIN_PERMISO", "login")).toBe(MENSAJES_ERROR.general.SIN_PERMISO);
  });

  it("devuelve el mensaje por defecto para un código desconocido", () => {
    expect(obtenerMensajeError("CODIGO_QUE_LA_API_SUMO_AYER")).toBe(MENSAJE_ERROR_POR_DEFECTO);
    expect(obtenerMensajeError("CODIGO_QUE_LA_API_SUMO_AYER", "panel")).toBe(
      MENSAJE_ERROR_POR_DEFECTO,
    );
  });

  it.each(["constructor", "toString", "__proto__", ""])(
    "no devuelve propiedades del prototipo para %j",
    (codigo) => {
      expect(obtenerMensajeError(codigo)).toBe(MENSAJE_ERROR_POR_DEFECTO);
    },
  );
});

describe("mensajeDeError", () => {
  it("traduce un ErrorApi por su código y contexto", () => {
    const error = new ErrorApi("CREDENCIALES_INVALIDAS", 401);

    expect(mensajeDeError(error, "login")).toBe(MENSAJES_ERROR.general.CREDENCIALES_INVALIDAS);
  });

  it("no expone el mensaje de un Error cualquiera", () => {
    const error = new Error("Cannot read properties of undefined");

    expect(mensajeDeError(error)).toBe(MENSAJE_ERROR_POR_DEFECTO);
  });
});

describe("MENSAJES_AVISO", () => {
  // Se repite acá a propósito: el Record garantiza la cobertura al compilar, y este
  // test avisa si alguien saca un motivo del mapa y del contrato a la vez.
  const MOTIVOS = [
    "VARIANTE_INEXISTENTE",
    "VARIANTE_INACTIVA",
    "PRODUCTO_INACTIVO",
    "PROXIMAMENTE",
    "SIN_STOCK",
    "AJUSTADO_POR_STOCK",
    "AJUSTADO_POR_TOPE",
    "CATEGORIA_INACTIVA",
    "SET_SIN_ELECCION",
    "ELECCION_INVALIDA",
    "COMPONENTE_NO_DISPONIBLE",
  ] as const;

  it("tiene un mensaje para cada motivo del contrato", () => {
    expect(Object.keys(MENSAJES_AVISO).sort()).toEqual([...MOTIVOS].sort());
  });

  it.each(MOTIVOS)("%s da un texto legible, sin mostrar el código", (motivo) => {
    const texto = MENSAJES_AVISO[motivo]({ varianteId: 1, motivo, producto: "Éclat Doré" });

    expect(texto.length).toBeGreaterThan(10);
    expect(texto).not.toContain(motivo);
  });

  it("PROXIMAMENTE nombra el producto y la fecha de salida", () => {
    expect(
      MENSAJES_AVISO.PROXIMAMENTE({
        varianteId: 16,
        motivo: "PROXIMAMENTE",
        producto: "Éclat Doré",
        disponibleDesde: "2026-11-05",
      }),
    ).toBe("Éclat Doré sale el 05/11. Lo quitamos de tu canasta.");
  });

  it("PROXIMAMENTE sin fecha válida no inventa una", () => {
    const texto = MENSAJES_AVISO.PROXIMAMENTE({
      varianteId: 16,
      motivo: "PROXIMAMENTE",
      producto: "Éclat Doré",
      disponibleDesde: "2026-13-45",
    });

    expect(texto).toBe("Éclat Doré todavía no salió a la venta. Lo quitamos de tu canasta.");
  });

  it("sin nombre de producto usa uno genérico", () => {
    expect(MENSAJES_AVISO.SIN_STOCK({ varianteId: 1, motivo: "SIN_STOCK" })).toBe(
      "Un producto se quedó sin stock. Lo quitamos de tu canasta.",
    );
  });

  it("AJUSTADO_POR_STOCK usa el singular cuando queda una unidad", () => {
    const aviso = { varianteId: 1, motivo: "AJUSTADO_POR_STOCK", producto: "Éclat Noir" } as const;

    expect(MENSAJES_AVISO.AJUSTADO_POR_STOCK({ ...aviso, disponible: 1 })).toBe(
      "Nos queda 1 unidad de Éclat Noir. Ajustamos la cantidad.",
    );
    expect(MENSAJES_AVISO.AJUSTADO_POR_STOCK({ ...aviso, disponible: 3 })).toBe(
      "Nos quedan 3 unidades de Éclat Noir. Ajustamos la cantidad.",
    );
  });

  it("AJUSTADO_POR_TOPE dice el máximo por compra", () => {
    expect(
      MENSAJES_AVISO.AJUSTADO_POR_TOPE({
        varianteId: 1,
        motivo: "AJUSTADO_POR_TOPE",
        producto: "Éclat Noir",
        maximo: 5,
      }),
    ).toBe("Podés llevar hasta 5 de Éclat Noir por compra. Ajustamos la cantidad.");
  });
});

describe("estados del pedido", () => {
  it("cada estado de pago tiene título y detalle, sin mostrar el código", () => {
    for (const [estado, { titulo, detalle }] of Object.entries(TEXTOS_ESTADO_PAGO)) {
      expect(titulo.length).toBeGreaterThan(5);
      expect(detalle.length).toBeGreaterThan(10);
      expect(titulo).not.toContain(estado.toUpperCase());
    }
    expect(Object.keys(TEXTOS_ESTADO_PAGO).sort()).toEqual([
      "aprobado",
      "cancelado",
      "devuelto",
      "pendiente",
      "rechazado",
    ]);
  });

  it("cada estado del pedido tiene su etiqueta", () => {
    expect(Object.keys(ETIQUETAS_ESTADO_PEDIDO).sort()).toEqual([
      "cancelado",
      "en_preparacion",
      "entregado",
      "enviado",
      "nuevo",
    ]);
    expect(ETIQUETAS_ESTADO_PEDIDO.en_preparacion).toBe("En preparación");
  });

  describe("AYUDA_OLVIDE_CONTRASENA", () => {
  it("nombra un rol, no a una persona: el login es público", () => {
    expect(AYUDA_OLVIDE_CONTRASENA).toMatch(/administrador/);
    expect(AYUDA_OLVIDE_CONTRASENA).not.toMatch(/Dante|Pablo|Veronica/i);
  });
});
});

describe("Registrar venta (contexto venta)", () => {
  it("CLAVE_REUTILIZADA tiene mensaje propio, sin mostrar el código", () => {
    const mensaje = obtenerMensajeError("CLAVE_REUTILIZADA", "venta");

    expect(mensaje).not.toBe(MENSAJE_ERROR_POR_DEFECTO);
    expect(mensaje).not.toContain("CLAVE_REUTILIZADA");
  });

  it.each(["TOTAL_CAMBIO", "CARRITO_DESACTUALIZADO", "MEDIO_PAGO_NO_DISPONIBLE", "STOCK_INSUFICIENTE"])(
    "%s le habla a la dueña, no a la clienta",
    (codigo) => {
      const mensaje = obtenerMensajeError(codigo, "venta");

      expect(mensaje).not.toBe(obtenerMensajeError(codigo, "general"));
      expect(mensaje).not.toContain(codigo);
      expect(mensaje).not.toMatch(/tu carrito|antes de pagar/i);
    },
  );

  it.each(["TOTAL_CAMBIO", "CARRITO_DESACTUALIZADO", "STOCK_INSUFICIENTE"])(
    "%s manda a tocar «Volver a calcular el total»",
    (codigo) => {
      expect(obtenerMensajeError(codigo, "venta")).toContain("Volver a calcular el total");
    },
  );

  it("un código desconocido cae al mensaje por defecto, no al código", () => {
    expect(obtenerMensajeError("CODIGO_NUEVO_DE_LA_API", "venta")).toBe(MENSAJE_ERROR_POR_DEFECTO);
  });

  it("los códigos que la venta no redefine caen al contexto general", () => {
    expect(obtenerMensajeError("DATOS_INVALIDOS", "venta")).toBe(MENSAJES_ERROR.general.DATOS_INVALIDOS);
  });

  it("los medios y entregas de una venta del panel tienen etiqueta", () => {
    expect(ETIQUETAS_MEDIO_PAGO.efectivo).toBe("Efectivo");
    expect(ETIQUETAS_ENTREGA.en_mano).toBe("En mano");
  });
});

describe("MENSAJES_AVISO_VENTA", () => {
  const MOTIVOS = [
    "VARIANTE_INEXISTENTE",
    "VARIANTE_INACTIVA",
    "PRODUCTO_INACTIVO",
    "PROXIMAMENTE",
    "SIN_STOCK",
    "AJUSTADO_POR_STOCK",
    "AJUSTADO_POR_TOPE",
    "CATEGORIA_INACTIVA",
    "SET_SIN_ELECCION",
    "ELECCION_INVALIDA",
    "COMPONENTE_NO_DISPONIBLE",
  ] as const;

  it("tiene un mensaje para cada motivo del contrato", () => {
    expect(Object.keys(MENSAJES_AVISO_VENTA).sort()).toEqual([...MOTIVOS].sort());
  });

  it.each(MOTIVOS)("%s nombra el problema sin mostrar el código y sin hablarle a la clienta", (motivo) => {
    const texto = MENSAJES_AVISO_VENTA[motivo]({ varianteId: 1, motivo, producto: "Éclat Doré" });

    expect(texto.length).toBeGreaterThan(10);
    expect(texto).not.toContain(motivo);
    expect(texto).not.toMatch(/canasta|lo quitamos/i);
  });

  it("AJUSTADO_POR_STOCK dice cuántas unidades hay", () => {
    const texto = MENSAJES_AVISO_VENTA.AJUSTADO_POR_STOCK({
      varianteId: 1, motivo: "AJUSTADO_POR_STOCK", producto: "Éclat Doré", disponible: 3,
    });

    expect(texto).toContain("3");
  });

  it("un motivo sin nombre de producto no muestra undefined", () => {
    expect(MENSAJES_AVISO_VENTA.SIN_STOCK({ varianteId: 1, motivo: "SIN_STOCK" })).not.toContain("undefined");
  });
});

describe("errores de la confirmación de pago", () => {
  it.each(["OPERACION_YA_USADA", "REVISION_DE_PAGO_PENDIENTE", "CONFLICTO_REINTENTABLE", "DATOS_INVALIDOS", "GRUPO_CAMBIO"])(
    "%s tiene un mensaje propio, sin el código crudo",
    (codigo) => {
      const mensaje = obtenerMensajeError(codigo, "confirmacion");

      expect(mensaje).not.toBe(MENSAJE_ERROR_POR_DEFECTO);
      expect(mensaje).not.toContain(codigo);
      expect(mensaje).not.toBe(obtenerMensajeError(codigo));
    },
  );

  it("CONFLICTO_REINTENTABLE dice que se vuelva a intentar", () => {
    expect(obtenerMensajeError("CONFLICTO_REINTENTABLE", "confirmacion")).toMatch(/volvé a confirmar/);
  });

  it("GRUPO_CAMBIO dice que el grupo cambió y que se revise el banco de nuevo", () => {
    const mensaje = obtenerMensajeError("GRUPO_CAMBIO", "confirmacion");

    expect(mensaje).toMatch(/grupo cambió desde que lo viste/);
    expect(mensaje).toMatch(/revisá de nuevo el banco/);
  });

  it("GRUPO_CAMBIO con el número libre dice otra cosa: nadie más lo usa", () => {
    const libre = obtenerMensajeError("GRUPO_CAMBIO", "confirmacionSinGrupo");

    expect(libre).toMatch(/ya no lo usa ningún otro pedido/);
    expect(libre).not.toBe(obtenerMensajeError("GRUPO_CAMBIO", "confirmacion"));
  });

  it("un código que no conoce cae al mensaje por defecto", () => {
    expect(obtenerMensajeError("CODIGO_NUEVO_DE_LA_API", "confirmacion")).toBe(MENSAJE_ERROR_POR_DEFECTO);
  });
});

describe("avisos de sets en la tienda", () => {
  it("ELECCION_INVALIDA invita a volver a elegir y nombra el producto", () => {
    const texto = MENSAJES_AVISO.ELECCION_INVALIDA({
      varianteId: 40,
      motivo: "ELECCION_INVALIDA",
      producto: "Set Navidad",
    });

    expect(texto).toContain("Set Navidad");
    expect(texto).toMatch(/volvé a armarlo/i);
  });

  it("sin nombre de producto, igual da un texto", () => {
    expect(MENSAJES_AVISO.ELECCION_INVALIDA({ varianteId: 40, motivo: "ELECCION_INVALIDA" })).toMatch(
      /volvé a armarlo/i,
    );
  });
});

describe("envío por Correo", () => {
  const SIN_COTIZAR =
    "No pudimos cotizar el envío por Correo en este momento. Podés elegir Retiro o escribirnos por WhatsApp.";
  const NO_ENVIABLE =
    "Este pedido no se puede enviar por Correo desde la tienda. Escribinos por WhatsApp y lo coordinamos.";

  it.each([
    ["DESHABILITADO", SIN_COTIZAR],
    ["CORREO_NO_DISPONIBLE", SIN_COTIZAR],
    ["SIN_TARIFA", SIN_COTIZAR],
    ["PESO_INVALIDO", NO_ENVIABLE],
    ["NO_ENTRA", NO_ENVIABLE],
    ["EXCEDE_LIMITES", NO_ENVIABLE],
    ["SUCURSAL_INVALIDA", "Esa sucursal ya no está disponible. Elegí otra."],
  ])("el motivo %s tiene su mensaje", (motivo, esperado) => {
    expect(mensajeEnvioNoDisponible(motivo)).toBe(esperado);
    expect(MENSAJES_ENVIO_NO_DISPONIBLE).toHaveProperty(motivo);
  });

  it.each([undefined, "", "TIMEOUT", "HTTP_500", "constructor", "__proto__"])(
    "un motivo desconocido (%j) cae en el genérico, sin mostrar el código",
    (motivo) => {
      expect(mensajeEnvioNoDisponible(motivo)).toBe(SIN_COTIZAR);
    },
  );

  it("ENVIO_NO_DISPONIBLE tiene mensaje general, sin el código crudo", () => {
    expect(obtenerMensajeError("ENVIO_NO_DISPONIBLE", "checkout")).toBe(SIN_COTIZAR);
  });

  it("las provincias son las 24 del Correo, sin I, O ni Ñ, con la letra que viaja", () => {
    const letras = PROVINCIAS_CORREO.map(({ codigo }) => codigo);

    expect(letras).toHaveLength(24);
    expect(new Set(letras).size).toBe(24);
    expect(letras.join("")).toBe("ABCDEFGHJKLMNPQRSTUVWXYZ");
    expect(PROVINCIAS_CORREO.find(({ codigo }) => codigo === "X")?.nombre).toBe("Córdoba");
    expect(PROVINCIAS_CORREO.find(({ codigo }) => codigo === "C")?.nombre).toBe("CABA");
  });
});
