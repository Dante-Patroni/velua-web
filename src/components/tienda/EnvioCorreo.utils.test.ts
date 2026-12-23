import { describe, expect, it } from "vitest";

import type { SucursalCorreo } from "@/types";
import {
  CORREO_INICIAL,
  correoParaCotizar,
  esCpCorreo,
  esProvinciaCorreo,
  textoDemoraCorreo,
  textoSucursal,
} from "./EnvioCorreo.utils";

const sucursales: SucursalCorreo[] = [
  { codigo: "B0123", nombre: "Sucursal Centro", calle: "San Martín", numero: "120", localidad: "La Plata" },
  { codigo: "B0456", nombre: "Sucursal Norte", calle: "Ruta 2", numero: null, localidad: "Gonnet" },
];

describe("correoParaCotizar a domicilio", () => {
  const base = { ...CORREO_INICIAL, tipo: "domicilio", provincia: "X" } as const;

  it("con provincia y 4 números arma `correo` con las claves exactas", () => {
    const correo = correoParaCotizar({ ...base, cp: "5000", sucursal: "B0123" }, null);

    expect(correo).toEqual({ tipo: "domicilio", provincia: "X", cp: "5000" });
    expect(Object.keys(correo!)).toEqual(["tipo", "provincia", "cp"]);
  });

  it.each(["", "5", "500", "50000", "50a0", "5 00", "５０００"])("no cotiza con el CP %j", (cp) => {
    expect(correoParaCotizar({ ...base, cp }, null)).toBeUndefined();
  });

  it("no cotiza sin provincia ni con una provincia inventada", () => {
    expect(correoParaCotizar({ ...base, provincia: "", cp: "5000" }, null)).toBeUndefined();
    expect(correoParaCotizar({ ...base, provincia: "I" as never, cp: "5000" }, null)).toBeUndefined();
  });
});

describe("correoParaCotizar a sucursal", () => {
  const base = { ...CORREO_INICIAL, tipo: "sucursal", provincia: "B" } as const;

  it("con una sucursal de la lista arma `correo` sin cp, con las claves exactas", () => {
    const correo = correoParaCotizar({ ...base, cp: "1900", sucursal: "B0123" }, sucursales);

    expect(correo).toEqual({ tipo: "sucursal", provincia: "B", sucursal: "B0123" });
    expect(Object.keys(correo!)).toEqual(["tipo", "provincia", "sucursal"]);
  });

  it("no cotiza sin sucursal, con una que no está en la lista o sin lista", () => {
    expect(correoParaCotizar({ ...base, sucursal: "" }, sucursales)).toBeUndefined();
    expect(correoParaCotizar({ ...base, sucursal: "B9999" }, sucursales)).toBeUndefined();
    expect(correoParaCotizar({ ...base, sucursal: "B0123" }, null)).toBeUndefined();
  });
});

describe("textos del Correo", () => {
  it("valida la forma de la provincia y del CP, sin decidir nada más", () => {
    expect(esProvinciaCorreo("X")).toBe(true);
    for (const invalida of ["I", "O", "Ñ", "x", "", "XX", 1, null]) expect(esProvinciaCorreo(invalida)).toBe(false);
    expect(esCpCorreo("5000")).toBe(true);
    expect(esCpCorreo("5000 ")).toBe(false);
  });

  it("la sucursal se muestra con nombre, dirección y localidad; sin número dice s/n", () => {
    expect(textoSucursal(sucursales[0])).toBe("Sucursal Centro · San Martín 120, La Plata");
    expect(textoSucursal(sucursales[1])).toBe("Sucursal Norte · Ruta 2 s/n, Gonnet");
  });

  it("la demora usa los dos números de la API", () => {
    expect(textoDemoraCorreo(3, 5)).toBe("Llega en 3 a 5 días hábiles");
    expect(textoDemoraCorreo(2, 2)).toBe("Llega en 2 días hábiles");
    expect(textoDemoraCorreo(1, 1)).toBe("Llega en 1 día hábil");
  });
});
