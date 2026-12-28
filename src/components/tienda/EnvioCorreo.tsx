import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { mensajeEnvioNoDisponible, obtenerMensajeError, PROVINCIAS_CORREO } from "@/lib/mappings";
import { esProvinciaCorreo, textoSucursal, type EstadoCorreo, type TipoCorreo } from "./EnvioCorreo.utils";
import { Campo } from "./CampoFormulario";
import type { EstadoSucursales } from "./useSucursales";

type EnvioCorreoProps = {
  estado: EstadoCorreo;
  onCambiar: (cambios: Partial<EstadoCorreo>) => void;
  sucursales: EstadoSucursales;
  /** Error de un campo por nombre ("cp", "calle"…), tal como lo devolvió la API. */
  errorDeCampo: (campo: string) => string | undefined;
};

/**
 * @description Campos del envío por Correo en el checkout: a domicilio (provincia,
 * código postal y dirección) o a sucursal (provincia y una sucursal de la lista).
 * Solo junta datos: el costo, la demora y si el destino es válido los decide la
 * API. Los errores por campo van debajo de cada campo, y el de la lista de
 * sucursales sale por código, nunca con el texto de la API.
 * @param props La elección actual, cómo cambiarla, las sucursales y los errores.
 * @returns Los campos del envío por Correo.
 */
export function EnvioCorreo({ estado, onCambiar, sucursales, errorDeCampo }: EnvioCorreoProps) {
  const aDomicilio = estado.tipo === "domicilio";

  const errorLista = sucursales.error
    ? sucursales.error.codigo === "ENVIO_NO_DISPONIBLE"
      ? mensajeEnvioNoDisponible(sucursales.error.motivo)
      : obtenerMensajeError(sucursales.error.codigo, "checkout")
    : undefined;

  return (
    <>
      <Campo id="correoTipo" etiqueta="Tipo de envío por Correo" error={errorDeCampo("correo")}>
        <Select
          id="correoTipo"
          name="correoTipo"
          value={estado.tipo}
          onChange={(evento) =>
            onCambiar({ tipo: (evento.target.value === "sucursal" ? "sucursal" : "domicilio") satisfies TipoCorreo, sucursal: "" })
          }
        >
          <option value="domicilio">A domicilio</option>
          <option value="sucursal">A una sucursal del Correo</option>
        </Select>
      </Campo>

      <Campo id="correoProvincia" etiqueta="Provincia" error={errorDeCampo("provincia")}>
        <Select
          id="correoProvincia"
          name="correoProvincia"
          required
          value={estado.provincia}
          aria-invalid={Boolean(errorDeCampo("provincia"))}
          aria-describedby="correoProvincia-error"
          onChange={(evento) =>
            onCambiar({
              provincia: esProvinciaCorreo(evento.target.value) ? evento.target.value : "",
              sucursal: "",
            })
          }
        >
          <option value="">Elegí tu provincia</option>
          {PROVINCIAS_CORREO.map(({ codigo, nombre }) => (
            <option key={codigo} value={codigo}>
              {nombre}
            </option>
          ))}
        </Select>
      </Campo>

      {aDomicilio ? (
        <>
          <Campo id="correoCp" etiqueta="Código postal (4 números)" error={errorDeCampo("cp")}>
            <Input
              id="correoCp"
              name="correoCp"
              autoComplete="postal-code"
              inputMode="numeric"
              required
              maxLength={4}
              value={estado.cp}
              onChange={(evento) => onCambiar({ cp: evento.target.value.replace(/\D/g, "") })}
              aria-invalid={Boolean(errorDeCampo("cp"))}
              aria-describedby="correoCp-error"
            />
          </Campo>
          <Campo id="calle" etiqueta="Calle" error={errorDeCampo("calle")}>
            <Input
              id="calle"
              name="calle"
              autoComplete="address-line1"
              required
              maxLength={180}
              aria-invalid={Boolean(errorDeCampo("calle"))}
              aria-describedby="calle-error"
            />
          </Campo>
          <div className="grid grid-cols-2 gap-4">
            <Campo id="numero" etiqueta="Número" error={errorDeCampo("numero")}>
              <Input
                id="numero"
                name="numero"
                autoComplete="off"
                required
                maxLength={20}
                aria-invalid={Boolean(errorDeCampo("numero"))}
                aria-describedby="numero-error"
              />
            </Campo>
            <Campo id="extra" etiqueta="Piso / depto (opcional)" error={errorDeCampo("extra")}>
              <Input
                id="extra"
                name="extra"
                autoComplete="address-line2"
                maxLength={120}
                aria-invalid={Boolean(errorDeCampo("extra"))}
                aria-describedby="extra-error"
              />
            </Campo>
          </div>
          <Campo id="ciudad" etiqueta="Ciudad" error={errorDeCampo("ciudad")}>
            <Input
              id="ciudad"
              name="ciudad"
              autoComplete="address-level2"
              required
              maxLength={120}
              aria-invalid={Boolean(errorDeCampo("ciudad"))}
              aria-describedby="ciudad-error"
            />
          </Campo>
        </>
      ) : (
        <Campo
          id="correoSucursal"
          etiqueta="Sucursal del Correo"
          error={errorLista ?? errorDeCampo("sucursal")}
        >
          <Select
            id="correoSucursal"
            name="correoSucursal"
            required
            disabled={estado.provincia === "" || sucursales.cargando || sucursales.datos === null}
            value={estado.sucursal}
            aria-invalid={Boolean(errorLista ?? errorDeCampo("sucursal"))}
            aria-describedby="correoSucursal-error"
            onChange={(evento) => onCambiar({ sucursal: evento.target.value })}
          >
            <option value="">
              {estado.provincia === ""
                ? "Primero elegí la provincia"
                : sucursales.cargando
                  ? "Buscando sucursales…"
                  : "Elegí una sucursal"}
            </option>
            {/* El nombre y la dirección vienen de afuera: se muestran como texto, nunca como HTML. */}
            {sucursales.datos?.map((sucursal) => (
              <option key={sucursal.codigo} value={sucursal.codigo}>
                {textoSucursal(sucursal)}
              </option>
            ))}
          </Select>
        </Campo>
      )}
    </>
  );
}
