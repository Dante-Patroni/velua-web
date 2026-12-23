import type { EnvioCorreoEntrada, ProvinciaCorreo, SucursalCorreo } from "@/types";
import { PROVINCIAS_CORREO } from "@/lib/mappings";

/** Tipo de envío por Correo, tal como lo define el contrato. */
export type TipoCorreo = EnvioCorreoEntrada["tipo"];

/** Lo que la clienta eligió o escribió del envío por Correo. Vive solo en pantalla: no se guarda. */
export type EstadoCorreo = {
  tipo: TipoCorreo;
  provincia: ProvinciaCorreo | "";
  cp: string;
  sucursal: string;
};

/** El envío por Correo sin nada elegido todavía. */
export const CORREO_INICIAL: EstadoCorreo = { tipo: "domicilio", provincia: "", cp: "", sucursal: "" };

/**
 * @description Indica si un texto es una de las 24 provincias del Correo.
 * @param valor Letra recibida, por ejemplo del formulario.
 * @returns true si es una letra de provincia válida.
 */
export const esProvinciaCorreo = (valor: unknown): valor is ProvinciaCorreo =>
  PROVINCIAS_CORREO.some(({ codigo }) => codigo === valor);

/**
 * @description Indica si un código postal tiene la forma que pide el Correo: 4
 * números. No dice si corresponde a la provincia: eso lo decide la API.
 * @param cp Texto del campo.
 * @returns true si son exactamente 4 dígitos.
 */
export const esCpCorreo = (cp: string): boolean => /^\d{4}$/.test(cp);

/**
 * @description Arma el `correo` que se manda a `/cotizar` solo cuando la elección
 * está completa, para no cotizar con cada tecla (la API limita las cotizaciones
 * por Correo). A domicilio hacen falta provincia y 4 números de CP; a sucursal,
 * provincia y una sucursal de la lista que trajo la API. Las claves son exactas:
 * nunca un costo ni un CP en una sucursal. No decide nada del envío.
 * @param estado Lo que la clienta eligió.
 * @param sucursales Sucursales de la provincia elegida, si ya llegaron.
 * @returns El `correo` listo para enviar, o undefined si falta algo.
 */
export const correoParaCotizar = (
  estado: EstadoCorreo,
  sucursales: readonly SucursalCorreo[] | null,
): EnvioCorreoEntrada | undefined => {
  if (!esProvinciaCorreo(estado.provincia)) return undefined;

  if (estado.tipo === "domicilio") {
    return esCpCorreo(estado.cp) ? { tipo: "domicilio", provincia: estado.provincia, cp: estado.cp } : undefined;
  }

  return sucursales?.some(({ codigo }) => codigo === estado.sucursal)
    ? { tipo: "sucursal", provincia: estado.provincia, sucursal: estado.sucursal }
    : undefined;
};

/**
 * @description Texto de una sucursal para la lista: nombre, dirección y localidad.
 * Es texto plano: el nombre viene de afuera y se muestra siempre como texto.
 * @param sucursal Sucursal que devolvió la API.
 * @returns Por ejemplo «Sucursal Centro · San Martín 120, Río Cuarto».
 */
export const textoSucursal = ({ nombre, calle, numero, localidad }: SucursalCorreo): string =>
  `${nombre} · ${calle} ${numero ?? "s/n"}, ${localidad}`;

/**
 * @description Texto de la demora del envío por Correo con los dos números que
 * informa la API. Si son iguales dice uno solo.
 * @param minimo Días hábiles mínimos (`demoraMinDias`).
 * @param maximo Días hábiles máximos (`demoraMaxDias`).
 * @returns Por ejemplo «Llega en 3 a 5 días hábiles».
 */
export const textoDemoraCorreo = (minimo: number, maximo: number): string =>
  minimo === maximo
    ? `Llega en ${minimo} ${minimo === 1 ? "día hábil" : "días hábiles"}`
    : `Llega en ${minimo} a ${maximo} días hábiles`;
