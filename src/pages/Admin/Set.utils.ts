import type { ParteComboEntrada } from "@/lib/api/catalogoAdmin.api";
import type { Combo, ComboGuardado, ProductoAdmin } from "@/types";

/**
 * Límites de un set. Son los de la API (`LIMITES_SET`, H8-1): acá sirven para
 * avisar antes de mandar; la API los vuelve a exigir.
 */
export const LIMITES_SET = Object.freeze({
  partes: 5,
  cantidadMinima: 1,
  cantidadMaxima: 10,
  opcionesPorParte: 50,
  largoNombre: 60,
});

/** Una opción en el editor: lo que se muestra de ella, y su id para guardar. */
export type OpcionEdicion = {
  varianteId: number;
  producto: string | null;
  variante: string | null;
  /** Solo si la conocemos (vino del combo o de la ficha del producto). */
  stock?: number;
  /** Solo si vino del combo: false si hoy no se vende. */
  vendible?: boolean;
};

/** Una parte en el editor. `clave` es local, para React: no viaja a la API. */
export type ParteEdicion = {
  clave: string;
  nombre: string;
  cantidad: number;
  opciones: OpcionEdicion[];
};

let siguienteClave = 0;
/**
 * @description Una clave local nueva para una parte.
 * @returns Clave única en esta pestaña.
 */
export const nuevaClave = (): string => `parte-${(siguienteClave += 1)}`;

/**
 * @description Una parte vacía, para empezar.
 * @returns Parte sin nombre, de a uno, sin opciones.
 */
export const parteVacia = (): ParteEdicion => ({
  clave: nuevaClave(),
  nombre: "",
  cantidad: 1,
  opciones: [],
});

/**
 * @description Las partes del editor a partir de lo que guardó la API.
 * @param combo Configuración leída.
 * @returns Partes para editar.
 */
export const desdeCombo = (combo: Combo): ParteEdicion[] =>
  combo.partes.map((p) => ({
    clave: nuevaClave(),
    nombre: p.nombre,
    cantidad: p.cantidad,
    opciones: p.opciones.map((o) => ({ ...o })),
  }));

/**
 * @description Lo que se manda a la API: solo nombre, cantidad y los ids.
 * @param partes Partes del editor.
 * @returns Partes con la forma de la API.
 */
export const aEntrada = (partes: ParteEdicion[]): ParteComboEntrada[] =>
  partes.map((p) => ({
    nombre: p.nombre.trim(),
    cantidad: p.cantidad,
    opciones: p.opciones.map((o) => o.varianteId),
  }));

/**
 * @description Qué le falta a cada parte para poder guardarse. Es una ayuda para
 * la dueña: la API igual decide.
 * @param partes Partes del editor.
 * @returns Un mensaje por clave de parte (solo las que tienen algo que corregir), y
 *   uno general si no hay ninguna parte.
 */
export const problemasDelEditor = (
  partes: ParteEdicion[],
): Record<string, string> => {
  const problemas: Record<string, string> = {};
  if (partes.length === 0) problemas.general = "Agregá al menos una parte.";
  if (partes.length > LIMITES_SET.partes) {
    problemas.general = `Un set tiene hasta ${LIMITES_SET.partes} partes.`;
  }
  for (const p of partes) {
    const nombre = p.nombre.trim();
    if (nombre.length === 0)
      problemas[p.clave] = "Ponele un nombre a la parte.";
    else if (nombre.length > LIMITES_SET.largoNombre) {
      problemas[p.clave] =
        `El nombre tiene hasta ${LIMITES_SET.largoNombre} letras.`;
    } else if (p.opciones.length === 0)
      problemas[p.clave] = "Agregá al menos una opción.";
  }
  return problemas;
};

/**
 * Por qué una opción candidata no entró a la lista:
 * - `repetida`: ya estaba en la parte.
 * - `elSet`: es la presentación que se está armando como set.
 * - `tope`: la parte llegó al máximo de opciones.
 * - `esSet`: es otro set (un set no va dentro de otro; W10).
 * - `inactiva`: la presentación o su producto no están a la venta.
 */
export type MotivoSalteo = "repetida" | "elSet" | "tope" | "esSet" | "inactiva";

/** Cuántas se saltearon, por motivo (solo los motivos que pasaron). */
export type Salteadas = Partial<Record<MotivoSalteo, number>>;

/**
 * @description Suma dos conteos de salteadas.
 * @param a Un conteo.
 * @param b Otro conteo.
 * @returns La suma, motivo por motivo.
 */
export const sumarSalteadas = (a: Salteadas, b: Salteadas): Salteadas => {
  const total: Salteadas = { ...a };
  for (const [motivo, n] of Object.entries(b) as [MotivoSalteo, number][]) {
    total[motivo] = (total[motivo] ?? 0) + n;
  }
  return total;
};

/**
 * @description Suma opciones a una parte, sin repetir, sin la presentación del set
 * misma y sin pasar el máximo por parte (W4). Es una **copia**: si mañana se carga
 * otro producto en esa categoría, no entra solo (K2).
 * @param parte Parte a la que se suman.
 * @param nuevas Opciones candidatas.
 * @param varianteDelSet Id de la presentación que se está armando como set.
 * @returns La parte nueva, cuántas se agregaron y cuántas se salteó, por motivo.
 */
export const agregarOpciones = (
  parte: ParteEdicion,
  nuevas: OpcionEdicion[],
  varianteDelSet: number,
): { parte: ParteEdicion; agregadas: number; salteadas: Salteadas } => {
  const ya = new Set(parte.opciones.map((o) => o.varianteId));
  const opciones = [...parte.opciones];
  let salteadas: Salteadas = {};
  for (const o of nuevas) {
    const motivo: MotivoSalteo | null =
      o.varianteId === varianteDelSet
        ? "elSet"
        : ya.has(o.varianteId)
          ? "repetida"
          : opciones.length >= LIMITES_SET.opcionesPorParte
            ? "tope"
            : null;
    if (motivo !== null) {
      salteadas = sumarSalteadas(salteadas, { [motivo]: 1 });
      continue;
    }
    ya.add(o.varianteId);
    opciones.push(o);
  }
  return {
    parte: { ...parte, opciones },
    agregadas: opciones.length - parte.opciones.length,
    salteadas,
  };
};

/**
 * @description Las presentaciones de una ficha de producto que pueden ser opción:
 * activas, de un producto activo, y que **no** son set (W10). `esSet` falla
 * cerrado: si no es exactamente `false`, se trata como set y se saltea. La API
 * igual lo rechaza (OPCION_ES_SET); esto es para no ofrecerlo.
 * @param producto Ficha del producto.
 * @returns Las opciones y las salteadas, por motivo.
 */
export const opcionesDeFicha = (
  producto: ProductoAdmin,
): { opciones: OpcionEdicion[]; salteadas: Salteadas } => {
  const opciones: OpcionEdicion[] = [];
  let salteadas: Salteadas = {};
  for (const v of producto.variantes) {
    const motivo: MotivoSalteo | null =
      !producto.activo || !v.activa
        ? "inactiva"
        : v.esSet !== false
          ? "esSet"
          : null;
    if (motivo !== null) {
      salteadas = sumarSalteadas(salteadas, { [motivo]: 1 });
      continue;
    }
    opciones.push({
      varianteId: v.id,
      producto: producto.nombre,
      variante: v.nombre,
      stock: v.stock,
    });
  }
  return { opciones, salteadas };
};

/** Tope de páginas al copiar una categoría: 20 × 50 = 1000 productos. */
export const MAXIMO_PAGINAS_CATEGORIA = 20;

/**
 * @description Junta las opciones de todos los productos de una categoría,
 * **recorriendo todas las páginas** del listado (W10). Para de pedir fichas cuando
 * ya hay suficientes opciones nuevas para llenar la parte, y en ese caso avisa que
 * quedaron productos sin revisar. Las funciones de red vienen de afuera, para
 * poder probarla sin red.
 * @param args Datos de la copia.
 * @param args.listarPagina Pide una página del listado (activos de la categoría).
 * @param args.ficha Pide la ficha completa de un producto.
 * @param args.yaEstan Ids que ya están en la parte (no cuentan para llenarla).
 * @param args.varianteDelSet Presentación que se arma como set (no cuenta).
 * @param args.aLaVez Cuántas fichas se piden juntas.
 * @returns Las candidatas, las salteadas (sets e inactivas) y si quedó algo sin revisar.
 */
export const juntarDeCategoria = async ({
  listarPagina,
  ficha,
  yaEstan,
  varianteDelSet,
  aLaVez,
}: {
  listarPagina: (pagina: number) => Promise<{
    datos: { id: number }[];
    meta: { total: number; limite: number };
  }>;
  ficha: (id: number) => Promise<ProductoAdmin>;
  yaEstan: ReadonlySet<number>;
  varianteDelSet: number;
  aLaVez: number;
}): Promise<{
  opciones: OpcionEdicion[];
  salteadas: Salteadas;
  sinRevisar: boolean;
}> => {
  const capacidad = LIMITES_SET.opcionesPorParte - yaEstan.size;
  const opciones: OpcionEdicion[] = [];
  let salteadas: Salteadas = {};
  let nuevas = 0;
  const vistas = new Set<number>();

  for (let pagina = 1; pagina <= MAXIMO_PAGINAS_CATEGORIA; pagina += 1) {
    const { datos, meta } = await listarPagina(pagina);
    for (let i = 0; i < datos.length; i += aLaVez) {
      if (nuevas >= capacidad) return { opciones, salteadas, sinRevisar: true };
      const fichas = await Promise.all(
        datos.slice(i, i + aLaVez).map((p) => ficha(p.id)),
      );
      for (const f of fichas) {
        const r = opcionesDeFicha(f);
        salteadas = sumarSalteadas(salteadas, r.salteadas);
        for (const o of r.opciones) {
          opciones.push(o);
          if (
            !yaEstan.has(o.varianteId) &&
            o.varianteId !== varianteDelSet &&
            !vistas.has(o.varianteId)
          ) {
            nuevas += 1;
          }
          vistas.add(o.varianteId);
        }
      }
    }
    const recorridos = (pagina - 1) * meta.limite + datos.length;
    if (datos.length === 0 || recorridos >= meta.total) {
      return { opciones, salteadas, sinRevisar: false };
    }
  }
  // Más de 1000 productos en una categoría: se avisa en vez de seguir pidiendo.
  return { opciones, salteadas, sinRevisar: true };
};

const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`;

/** Cómo se dice cada motivo, en singular y en plural. */
const TEXTO_MOTIVO: Record<MotivoSalteo, [string, string]> = {
  repetida: ["ya estaba", "ya estaban"],
  elSet: ["es este mismo set", "son este mismo set"],
  esSet: [
    "es un set (un set no va dentro de otro)",
    "son sets (un set no va dentro de otro)",
  ],
  inactiva: ["no está a la venta", "no están a la venta"],
  tope: [
    `no entró por el máximo de ${LIMITES_SET.opcionesPorParte}`,
    `no entraron por el máximo de ${LIMITES_SET.opcionesPorParte}`,
  ],
};
const ORDEN_MOTIVOS: MotivoSalteo[] = [
  "repetida",
  "elSet",
  "esSet",
  "inactiva",
  "tope",
];

/**
 * @description El resumen de una copia o de un agregado, en palabras de la dueña:
 * cuántas entraron, cuántas no y por qué (W10).
 * @param agregadas Cuántas entraron.
 * @param salteadas Las que no, por motivo.
 * @param sinRevisar Si quedaron productos de la categoría sin revisar.
 * @returns El texto.
 */
export const resumenAgregado = (
  agregadas: number,
  salteadas: Salteadas,
  sinRevisar = false,
): string => {
  const partes = ORDEN_MOTIVOS.filter((m) => (salteadas[m] ?? 0) > 0).map(
    (m) => {
      const n = salteadas[m] ?? 0;
      return `${n} ${n === 1 ? TEXTO_MOTIVO[m][0] : TEXTO_MOTIVO[m][1]}`;
    },
  );
  const total = ORDEN_MOTIVOS.reduce((t, m) => t + (salteadas[m] ?? 0), 0);
  let texto = `Se ${agregadas === 1 ? "agregó" : "agregaron"} ${agregadas}.`;
  if (total > 0) {
    texto += ` ${plural(total, "no entró", "no entraron")}: ${partes.join("; ")}.`;
  }
  if (sinRevisar) {
    texto += ` Se llegó al máximo de ${LIMITES_SET.opcionesPorParte} opciones: quedaron productos de la categoría sin revisar.`;
  }
  return texto;
};

const esEnteroEntre = (
  valor: unknown,
  min: number,
  max: number,
): valor is number =>
  typeof valor === "number" &&
  Number.isInteger(valor) &&
  valor >= min &&
  valor <= max;

const CLAVES_PARTE = ["cantidad", "nombre", "opciones"];

/**
 * @description Lee las partes que manda el editor en un campo oculto (JSON). Es
 * dato del navegador, así que se valida la forma con una lista blanca antes de
 * mandarlo a la API (W2): exactamente nombre, cantidad y opciones; enteros de
 * verdad; dentro de los límites; sin ids repetidos. Si algo no cumple, no se manda
 * nada. La API igual vuelve a validar forma y significado.
 * @param texto Valor del campo `partes`.
 * @returns Las partes, o null si la forma no es la esperada.
 */
export const leerPartes = (
  texto: FormDataEntryValue | null,
): ParteComboEntrada[] | null => {
  if (typeof texto !== "string") return null;
  let crudo: unknown;
  try {
    crudo = JSON.parse(texto);
  } catch {
    return null;
  }
  if (
    !Array.isArray(crudo) ||
    crudo.length < 1 ||
    crudo.length > LIMITES_SET.partes
  ) {
    return null;
  }

  const partes: ParteComboEntrada[] = [];
  for (const p of crudo) {
    if (typeof p !== "object" || p === null || Array.isArray(p)) return null;
    const claves = Object.keys(p).sort();
    if (
      claves.length !== CLAVES_PARTE.length ||
      claves.some((c, i) => c !== CLAVES_PARTE[i])
    ) {
      return null;
    }
    const { nombre, cantidad, opciones } = p as Record<string, unknown>;
    if (typeof nombre !== "string") return null;
    const limpio = nombre.trim();
    if (limpio.length < 1 || limpio.length > LIMITES_SET.largoNombre)
      return null;
    if (
      !esEnteroEntre(
        cantidad,
        LIMITES_SET.cantidadMinima,
        LIMITES_SET.cantidadMaxima,
      )
    ) {
      return null;
    }
    if (
      !Array.isArray(opciones) ||
      opciones.length < 1 ||
      opciones.length > LIMITES_SET.opcionesPorParte ||
      !opciones.every((id) => esEnteroEntre(id, 1, Number.MAX_SAFE_INTEGER)) ||
      new Set(opciones).size !== opciones.length
    ) {
      return null;
    }
    partes.push({
      nombre: limpio,
      cantidad,
      opciones: [...opciones] as number[],
    });
  }
  return partes;
};

/** Los avisos que devuelve la API sobre una parte, en palabras de la dueña. */
const MENSAJES_AVISO: Record<
  "PARTE_SIN_STOCK_SUFICIENTE" | "OPCION_NO_SE_VENDE",
  string
> = {
  PARTE_SIN_STOCK_SUFICIENTE:
    "Entre lo que se vende no hay stock suficiente para llenar esta parte: el set no se puede comprar.",
  OPCION_NO_SE_VENDE:
    "Alguna opción hoy no se vende (desactivada, despublicada o es otro set): en la tienda no aparece.",
};

/**
 * @description El texto de un aviso de la API, con uno genérico si llega un código
 * que el panel todavía no conoce.
 * @param codigo Código del aviso.
 * @returns El mensaje.
 */
export const mensajeAviso = (codigo: string | undefined): string =>
  codigo !== undefined && Object.hasOwn(MENSAJES_AVISO, codigo)
    ? MENSAJES_AVISO[codigo as keyof typeof MENSAJES_AVISO]
    : "Hay algo para revisar en esta parte.";

/** Por qué la API rechazó una opción (`details.motivoOpcion`), en palabras de la dueña. */
const MENSAJES_OPCION: Record<
  | "OPCION_ES_SET"
  | "OPCION_ES_EL_SET"
  | "OPCION_INEXISTENTE"
  | "OPCION_NO_SE_VENDE",
  string
> = {
  OPCION_ES_SET: "Es un set: un set no puede ir dentro de otro. Quitala.",
  OPCION_ES_EL_SET: "Es esta misma presentación. Quitala.",
  OPCION_INEXISTENTE: "Ya no existe. Quitala.",
  OPCION_NO_SE_VENDE:
    "Hoy no se vende (desactivada o despublicada). Quitala o activala antes.",
};

/**
 * @description La opción que rechazó la API, para marcarla en la lista. Lee
 * `details.opcion` (un id) y `details.motivoOpcion`. Si el id no es un entero
 * positivo, no se marca nada (el mensaje general igual se muestra); si el motivo
 * es desconocido, va un texto genérico.
 * @param details Detalle del error de la API.
 * @returns La opción y su mensaje, o null.
 */
export const opcionRechazada = (
  details: Record<string, string> | undefined,
): { varianteId: number; mensaje: string } | null => {
  const id = details?.opcion;
  if (typeof id !== "string" || !/^[1-9][0-9]{0,14}$/.test(id)) return null;
  const motivo = details?.motivoOpcion;
  const mensaje =
    motivo !== undefined && Object.hasOwn(MENSAJES_OPCION, motivo)
      ? MENSAJES_OPCION[motivo as keyof typeof MENSAJES_OPCION]
      : "Revisá esta opción.";
  return { varianteId: Number(id), mensaje };
};

/** Lo que se le avisa a la dueña antes de confirmar «Dejar de ser set» (W9). */
export const TEXTO_CONFIRMAR_QUITAR =
  "La presentación queda desactivada; si era la única, el producto se despublica. Revisá el stock antes de volver a publicarla.";

/**
 * @description Qué pasó al dejar de ser set, según la respuesta de la API (W9).
 * Solo dice «despublicado» o «desactivada» si la API lo informa con `true`.
 * @param combo Respuesta del PUT.
 * @returns El texto.
 */
export const mensajeQuitado = (combo: ComboGuardado): string => {
  if (combo.productoDespublicado === true) {
    return "Dejó de ser set. La presentación quedó desactivada y el producto se despublicó, porque era su única presentación activa. Revisá el stock antes de volver a publicarlo.";
  }
  if (combo.varianteDesactivada === true) {
    return "Dejó de ser set. La presentación quedó desactivada: revisá el stock antes de volver a activarla.";
  }
  return "Dejó de ser set.";
};
