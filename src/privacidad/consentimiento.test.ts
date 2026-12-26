import { describe, expect, it } from "vitest";

import {
  CLAVE_CONSENTIMIENTO,
  VERSION_PRIVACIDAD,
  consentimientoVigente,
  guardarConsentimiento,
  interpretarConsentimiento,
  leerConsentimiento,
  leerEleccionVigente,
} from "./consentimiento";

const crearAlmacen = (inicial: Record<string, string> = {}) => {
  const datos = new Map(Object.entries(inicial));

  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
    datos,
  };
};

const con = (valor: unknown) => crearAlmacen({ [CLAVE_CONSENTIMIENTO]: JSON.stringify(valor) });

describe("interpretarConsentimiento", () => {
  it("acepta la forma exacta", () => {
    expect(interpretarConsentimiento('{"marketing":true,"version":"1"}')).toEqual({ marketing: true, version: "1" });
    expect(interpretarConsentimiento('{"version":"1","marketing":false}')).toEqual({ marketing: false, version: "1" });
  });

  it.each([
    ["sin datos", null],
    ["vacío", ""],
    ["JSON roto", "{no es json"],
    ["una lista", "[]"],
    ["un número", "1"],
    ["null", "null"],
    ["marketing como texto", '{"marketing":"true","version":"1"}'],
    ["marketing como número", '{"marketing":1,"version":"1"}'],
    ["versión como número", '{"marketing":true,"version":1}'],
    ["sin versión", '{"marketing":true}'],
    ["sin marketing", '{"version":"1"}'],
    ["una clave de más", '{"marketing":true,"version":"1","email":"a@b.c"}'],
  ])("falla cerrado con %s", (_caso, crudo) => {
    expect(interpretarConsentimiento(crudo)).toBeNull();
  });
});

describe("leerConsentimiento", () => {
  it("sin almacén o con un almacén que lanza devuelve null", () => {
    expect(leerConsentimiento(null)).toBeNull();
    expect(
      leerConsentimiento({
        getItem: () => {
          throw new Error("sin permiso");
        },
        setItem: () => {},
      }),
    ).toBeNull();
  });

  it("devuelve la elección guardada, aunque sea de otra versión", () => {
    expect(leerConsentimiento(con({ marketing: true, version: "0" }))).toEqual({ marketing: true, version: "0" });
  });
});

describe("consentimientoVigente y leerEleccionVigente", () => {
  it("es true solo con aceptación de la versión vigente", () => {
    expect(consentimientoVigente(con({ marketing: true, version: VERSION_PRIVACIDAD }))).toBe(true);
  });

  it("es false sin elección, con rechazo, con versión vieja o con el almacén roto", () => {
    expect(consentimientoVigente(crearAlmacen())).toBe(false);
    expect(consentimientoVigente(con({ marketing: false, version: VERSION_PRIVACIDAD }))).toBe(false);
    expect(consentimientoVigente(con({ marketing: true, version: "0" }))).toBe(false);
    // La versión 1 tenía otro texto: una aceptación de entonces ya no cuenta.
    expect(consentimientoVigente(con({ marketing: true, version: "1" }))).toBe(false);
    expect(consentimientoVigente(crearAlmacen({ [CLAVE_CONSENTIMIENTO]: "{roto" }))).toBe(false);
    expect(consentimientoVigente(null)).toBe(false);
  });

  it("una versión vieja cuenta como sin elección (el aviso vuelve)", () => {
    expect(leerEleccionVigente(con({ marketing: false, version: "0" }))).toBeNull();
    expect(leerEleccionVigente(con({ marketing: true, version: "1" }))).toBeNull();
    expect(leerEleccionVigente(con({ marketing: false, version: VERSION_PRIVACIDAD }))).toEqual({
      marketing: false,
      version: VERSION_PRIVACIDAD,
    });
  });
});

describe("guardarConsentimiento", () => {
  it("escribe exactamente { marketing, version: '2' } en la clave versionada", () => {
    const almacen = crearAlmacen();

    guardarConsentimiento(true, almacen);

    expect(CLAVE_CONSENTIMIENTO).toBe("velua.consentimiento.v1");
    expect(VERSION_PRIVACIDAD).toBe("2");
    expect(JSON.parse(almacen.datos.get(CLAVE_CONSENTIMIENTO)!)).toEqual({ marketing: true, version: "2" });

    guardarConsentimiento(false, almacen);

    expect(JSON.parse(almacen.datos.get(CLAVE_CONSENTIMIENTO)!)).toEqual({ marketing: false, version: "2" });
  });

  it("no lanza si el almacén falla o no existe", () => {
    expect(() => guardarConsentimiento(true, null)).not.toThrow();
    expect(() =>
      guardarConsentimiento(true, {
        getItem: () => null,
        setItem: () => {
          throw new Error("cuota llena");
        },
      }),
    ).not.toThrow();
  });
});
