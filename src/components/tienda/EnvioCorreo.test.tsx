import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { EnvioCorreo } from "./EnvioCorreo";
import { CORREO_INICIAL, type EstadoCorreo } from "./EnvioCorreo.utils";
import type { EstadoSucursales } from "./useSucursales";

const ATAQUE = '<img src=x onerror="alert(1)">';

const sucursalesCon = (cambios: Partial<EstadoSucursales> = {}): EstadoSucursales => ({
  datos: null,
  cargando: false,
  error: null,
  ...cambios,
});

const dibujar = (
  estado: EstadoCorreo,
  sucursales: EstadoSucursales = sucursalesCon(),
  errores: Record<string, string> = {},
) =>
  renderToStaticMarkup(
    <EnvioCorreo
      estado={estado}
      onCambiar={vi.fn()}
      sucursales={sucursales}
      errorDeCampo={(campo) => errores[campo]}
    />,
  );

describe("EnvioCorreo a domicilio", () => {
  const html = dibujar({ ...CORREO_INICIAL, provincia: "X", cp: "5000" });

  it("pide provincia, código postal de 4 números y dirección", () => {
    for (const id of ["correoProvincia", "correoCp", "calle", "numero", "extra", "ciudad"]) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain('name="correoCp"');
    expect(html).toMatch(/id="correoCp"[^>]*maxLength="4"|maxlength="4"/i);
    expect(html).not.toContain('name="correoSucursal"');
  });

  it("lista las 24 provincias con el nombre, y viaja la letra", () => {
    expect(html).toContain('<option value="X" selected="">Córdoba</option>');
    expect(html).toContain('<option value="C">CABA</option>');
    expect(html.match(/<option value="[A-Z]"/g)).toHaveLength(24);
  });
});

describe("EnvioCorreo a sucursal", () => {
  const estado: EstadoCorreo = { tipo: "sucursal", provincia: "B", cp: "", sucursal: "" };

  it("no pide dirección ni CP", () => {
    const html = dibujar(estado);

    expect(html).toContain('name="correoSucursal"');
    for (const id of ["correoCp", "calle", "numero", "ciudad"]) expect(html).not.toContain(`id="${id}"`);
  });

  it("un nombre de sucursal con HTML se muestra como texto", () => {
    const html = dibujar(
      estado,
      sucursalesCon({
        datos: [{ codigo: "B1", nombre: ATAQUE, calle: "<b>Calle</b>", numero: "1", localidad: "<script>x</script>" }],
      }),
    );

    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Calle");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("mientras llega la lista dice que busca; sin provincia, que se elija primero", () => {
    expect(dibujar(estado, sucursalesCon({ cargando: true }))).toContain("Buscando sucursales…");
    expect(dibujar({ ...estado, provincia: "" })).toContain("Primero elegí la provincia");
  });

  it("si la lista falla muestra un mensaje por código, nunca el código ni el texto de la API", () => {
    const sinCotizar = dibujar(
      estado,
      sucursalesCon({ error: { codigo: "ENVIO_NO_DISPONIBLE", motivo: "DESHABILITADO" } }),
    );
    const limite = dibujar(estado, sucursalesCon({ error: { codigo: "LIMITE_SUPERADO" } }));
    const raro = dibujar(estado, sucursalesCon({ error: { codigo: "ALGO_NUEVO" } }));

    expect(sinCotizar).toContain("No pudimos cotizar el envío por Correo en este momento.");
    expect(limite).toContain("Esperá unos minutos");
    for (const html of [sinCotizar, limite, raro]) {
      expect(html).not.toContain("DESHABILITADO");
      expect(html).not.toContain("ENVIO_NO_DISPONIBLE");
      expect(html).not.toContain("ALGO_NUEVO");
    }
  });
});

describe("EnvioCorreo, errores por campo", () => {
  it("cada error de la API va debajo de su campo, con aria-invalid", () => {
    const html = dibujar(
      { ...CORREO_INICIAL, provincia: "X", cp: "50" },
      sucursalesCon(),
      { cp: "Código postal inválido", calle: "Falta la calle", provincia: "Elegí una provincia" },
    );

    expect(html).toMatch(/id="correoCp-error"[^>]*>[^<]*Código postal inválido/);
    expect(html).toMatch(/id="calle-error"[^>]*>[^<]*Falta la calle/);
    expect(html).toMatch(/id="correoProvincia-error"[^>]*>[^<]*Elegí una provincia/);
    expect(html).toMatch(/id="correoCp"[^>]*aria-invalid="true"/);
  });
});
