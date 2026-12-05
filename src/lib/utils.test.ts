import { describe, expect, it } from "vitest";

import {
  enlaceWhatsApp,
  esEstadoPago,
  esEstadoPedido,
  srcsetCloudinary,
  srcsetCloudinaryCuadrada,
  textoAlternativo,
  urlCloudinary,
  urlCloudinaryCuadrada,
} from "@/lib/utils";

const FOTO = "https://res.cloudinary.com/velua/image/upload/v1712/productos/eclat-noir.jpg";

describe("urlCloudinary", () => {
  it("inserta la transformación después de /image/upload", () => {
    expect(urlCloudinary(FOTO, 400)).toBe(
      "https://res.cloudinary.com/velua/image/upload/f_auto,q_auto,w_400/v1712/productos/eclat-noir.jpg",
    );
  });

  it("deja igual una URL que no es de Cloudinary", () => {
    const otra = "https://ejemplo.com/foto.jpg";
    expect(urlCloudinary(otra, 400)).toBe(otra);
  });
});

describe("srcsetCloudinary", () => {
  it("ofrece la versión normal y la de doble densidad", () => {
    expect(srcsetCloudinary(FOTO, 400)).toBe(
      `${urlCloudinary(FOTO, 400)} 1x, ${urlCloudinary(FOTO, 800)} 2x`,
    );
  });
});

describe("enlaceWhatsApp", () => {
  it("sin número no arma enlace", () => {
    expect(enlaceWhatsApp("")).toBeNull();
    expect(enlaceWhatsApp("  ")).toBeNull();
  });

  it("deja solo los dígitos del número", () => {
    expect(enlaceWhatsApp("+54 9 358 400-0000")).toBe("https://wa.me/5493584000000");
  });

  it("codifica el mensaje inicial", () => {
    expect(enlaceWhatsApp("5493584000000", "Hola, ¿vuelve Éclat Noir?")).toBe(
      "https://wa.me/5493584000000?text=Hola%2C%20%C2%BFvuelve%20%C3%89clat%20Noir%3F",
    );
  });

  it("ignora un mensaje vacío", () => {
    expect(enlaceWhatsApp("5493584000000", "   ")).toBe("https://wa.me/5493584000000");
  });
});

describe("urlCloudinaryCuadrada", () => {
  it("pide una miniatura cuadrada recortada al centro, con f_auto y q_auto", () => {
    expect(urlCloudinaryCuadrada(FOTO, 160)).toBe(
      "https://res.cloudinary.com/velua/image/upload/c_fill,w_160,h_160,f_auto,q_auto/v1712/productos/eclat-noir.jpg",
    );
  });

  it("si la URL no es de Cloudinary la devuelve igual", () => {
    expect(urlCloudinaryCuadrada("https://example.com/foto.jpg", 160)).toBe("https://example.com/foto.jpg");
  });
});

describe("srcsetCloudinaryCuadrada", () => {
  it("incluye la versión normal y el doble", () => {
    expect(srcsetCloudinaryCuadrada(FOTO, 160)).toBe(
      "https://res.cloudinary.com/velua/image/upload/c_fill,w_160,h_160,f_auto,q_auto/v1712/productos/eclat-noir.jpg 1x, " +
        "https://res.cloudinary.com/velua/image/upload/c_fill,w_320,h_320,f_auto,q_auto/v1712/productos/eclat-noir.jpg 2x",
    );
  });
});

describe("textoAlternativo", () => {
  it("usa el texto alternativo de la imagen si lo hay", () => {
    expect(textoAlternativo("Jabón negro con vetas doradas", "Éclat Noir")).toBe("Jabón negro con vetas doradas");
  });

  it.each([["vacío", ""], ["solo espacios", "   "], ["null", null], ["undefined", undefined]])(
    "con el alt %s usa el nombre del producto",
    (_nombre, alt) => {
      expect(textoAlternativo(alt, "Éclat Noir")).toBe("Éclat Noir");
    },
  );
});

describe("esEstadoPago y esEstadoPedido", () => {
  it.each(["pendiente", "aprobado", "rechazado", "cancelado", "devuelto"])("%s es un estado de pago", (estado) => {
    expect(esEstadoPago(estado)).toBe(true);
  });

  it.each(["nuevo", "en_preparacion", "enviado", "entregado", "cancelado"])(
    "%s es un estado de preparación",
    (estado) => {
      expect(esEstadoPedido(estado)).toBe(true);
    },
  );

  it("no mezclan las listas: aprobado no es de preparación y enviado no es de pago", () => {
    expect(esEstadoPedido("aprobado")).toBe(false);
    expect(esEstadoPago("enviado")).toBe(false);
  });

  it.each([null, "", "APROBADO", "__proto__", "constructor", "toString", "hasOwnProperty"])(
    "%j no es un estado, ni de pago ni de preparación",
    (valor) => {
      expect(esEstadoPago(valor)).toBe(false);
      expect(esEstadoPedido(valor)).toBe(false);
    },
  );
});
