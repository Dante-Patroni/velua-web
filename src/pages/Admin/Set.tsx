import { useState } from "react";
import {
  Link,
  useFetcher,
  useLoaderData,
  type FetcherWithComponents,
} from "react-router-dom";
import { ArrowLeft, Plus, Search, Trash2, X } from "lucide-react";

import { permisosCatalogo } from "@/auth/permisosCatalogo";
import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/Button";
import { listarProductos, obtenerProducto } from "@/lib/api/catalogoAdmin.api";
import { formatearPrecio } from "@/lib/formato";
import { mensajeDeError, obtenerMensajeError } from "@/lib/mappings";
import type { CategoriaAdmin, Combo, ProductoAdminFila } from "@/types";
import type { DatosSet, ResultadoSet } from "./Set.action";
import {
  LIMITES_SET,
  TEXTO_CONFIRMAR_QUITAR,
  aEntrada,
  agregarOpciones,
  desdeCombo,
  juntarDeCategoria,
  mensajeAviso,
  mensajeQuitado,
  opcionRechazada,
  opcionesDeFicha,
  parteVacia,
  problemasDelEditor,
  resumenAgregado,
  sumarSalteadas,
  type OpcionEdicion,
  type ParteEdicion,
  type Salteadas,
} from "./Set.utils";

/**
 * @description Si el resultado de la action es un error (para que TypeScript sepa
 * que tiene código y detalle).
 * @param r Resultado de la action, o undefined si todavía no hubo.
 * @returns true si es un error.
 */
const esError = (
  r: ResultadoSet | undefined,
): r is Extract<ResultadoSet, { ok: false }> => r !== undefined && !r.ok;

/** Cuántas fichas de producto se piden a la vez al copiar una categoría. */
const A_LA_VEZ = 4;

/**
 * @description Las presentaciones de un producto que pueden ser opción: activas y
 * que no son set (W10).
 * @param id Id del producto.
 * @returns Las opciones y las salteadas, por motivo.
 */
const opcionesDeProducto = async (id: number) =>
  opcionesDeFicha(await obtenerProducto(id));

/**
 * @description Nombre legible de una opción.
 * @param o Opción.
 * @returns «Producto (presentación)», o el id si la API no trajo nombres.
 */
const nombreOpcion = (o: OpcionEdicion) =>
  o.producto === null
    ? `Presentación ${o.varianteId}`
    : `${o.producto}${o.variante ? ` (${o.variante})` : ""}`;

/**
 * @description Si se puede armar y los avisos de cada parte, como los devolvió la API.
 * @param props Configuración guardada.
 * @param props.combo Lo que devolvió la API.
 * @returns El resumen.
 */
function Estado({ combo }: { combo: Combo }) {
  if (!combo.esSet) return null;
  return (
    <div
      role="status"
      className={`rounded-lg border px-4 py-3 text-sm ${
        combo.disponible
          ? "border-salvia-hondo text-salvia-hondo"
          : "border-error text-error"
      }`}
    >
      {combo.disponible
        ? "Con el stock de hoy, el set se puede armar."
        : "Con el stock de hoy, el set no se puede armar: en la tienda sale sin stock."}
    </div>
  );
}

/**
 * @description Lista de opciones de una parte, con su stock y si se vende.
 * @param props Opciones y, si se puede editar, cómo quitar una.
 * @param props.opciones Opciones de la parte.
 * @param props.alQuitar Quita una opción por id; sin esto, es de solo lectura.
 * @param props.rechazada La opción que rechazó la API al guardar, con el motivo.
 * @returns La lista.
 */
function ListaOpciones({
  opciones,
  alQuitar,
  rechazada,
}: {
  opciones: OpcionEdicion[];
  alQuitar?: (varianteId: number) => void;
  rechazada?: { varianteId: number; mensaje: string } | null;
}) {
  if (opciones.length === 0) {
    return <p className="text-sm text-texto-tenue">Todavía no hay opciones.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-borde rounded-lg border border-borde">
      {opciones.map((o) => (
        <li
          key={o.varianteId}
          className={`flex items-center justify-between gap-3 px-3 py-2 text-sm${
            rechazada?.varianteId === o.varianteId ? " bg-crema-calida" : ""
          }`}
        >
          <span className="text-tinta">
            {nombreOpcion(o)}
            {o.vendible === false && (
              <span className="ml-2 rounded bg-crema-calida px-2 py-0.5 text-xs text-error">
                no se vende
              </span>
            )}
            {rechazada?.varianteId === o.varianteId && (
              <span className="mt-1 block text-xs text-error">
                {rechazada.mensaje}
              </span>
            )}
          </span>
          <span className="flex items-center gap-3">
            {o.stock !== undefined && (
              <span className="text-texto-suave">stock {o.stock}</span>
            )}
            {alQuitar && (
              <button
                type="button"
                onClick={() => alQuitar(o.varianteId)}
                aria-label={`Quitar ${nombreOpcion(o)}`}
                className="text-texto-suave hover:text-error"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * @description Busca productos para sumar como opciones: por nombre (y se elige la
 * presentación), o todos los activos de una categoría (copia, K2).
 * @param props Datos del buscador.
 * @param props.categorias Categorías para «agregar los de una categoría».
 * @param props.yaEstan Ids que ya están en la parte (para saber cuándo se llena).
 * @param props.varianteDelSet Presentación que se arma como set.
 * @param props.alAgregar Suma opciones a la parte; devuelve cuántas entraron y cuántas
 *   no, por motivo.
 * @returns El buscador.
 */
function BuscadorOpciones({
  categorias,
  yaEstan,
  varianteDelSet,
  alAgregar,
}: {
  categorias: CategoriaAdmin[];
  yaEstan: ReadonlySet<number>;
  varianteDelSet: number;
  alAgregar: (opciones: OpcionEdicion[]) => {
    agregadas: number;
    salteadas: Salteadas;
  };
}) {
  const [texto, setTexto] = useState("");
  const [resultados, setResultados] = useState<ProductoAdminFila[] | null>(
    null,
  );
  const [variantes, setVariantes] = useState<OpcionEdicion[] | null>(null);
  const [categoriaId, setCategoriaId] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  /**
   * @description Corre una búsqueda mostrando «buscando» y el error, si hay.
   * @param tarea Lo que hay que hacer.
   * @returns Nada.
   */
  const correr = async (tarea: () => Promise<void>) => {
    setOcupado(true);
    setMensaje(null);
    try {
      await tarea();
    } catch (error) {
      setMensaje(mensajeDeError(error, "panel"));
    } finally {
      setOcupado(false);
    }
  };

  const buscar = () =>
    correr(async () => {
      const { datos } = await listarProductos({
        q: texto.trim(),
        estado: "activos",
        limite: 10,
      });
      setResultados(datos);
      setVariantes(null);
    });

  const elegirProducto = (id: number) =>
    correr(async () => {
      const { opciones, salteadas } = await opcionesDeProducto(id);
      setVariantes(opciones);
      if (opciones.length === 0 && Object.keys(salteadas).length > 0) {
        setMensaje(
          "Ese producto no tiene presentaciones que puedan ser opción: son sets o no están a la venta.",
        );
      }
    });

  /**
   * @description Suma opciones a la parte y dice qué entró y qué no, con el motivo.
   * @param opciones Candidatas.
   * @param previas Las que ya se saltearon al juntarlas (sets, inactivas).
   * @param sinRevisar Si quedaron productos de la categoría sin revisar.
   */
  const sumar = (
    opciones: OpcionEdicion[],
    previas: Salteadas = {},
    sinRevisar = false,
  ) => {
    const { agregadas, salteadas } = alAgregar(opciones);
    setMensaje(
      resumenAgregado(
        agregadas,
        sumarSalteadas(previas, salteadas),
        sinRevisar,
      ),
    );
  };

  const copiarCategoria = () =>
    correr(async () => {
      const id = Number(categoriaId);
      const r = await juntarDeCategoria({
        listarPagina: (pagina) =>
          listarProductos({
            categoriaId: id,
            estado: "activos",
            pagina,
            limite: LIMITES_SET.opcionesPorParte,
          }),
        ficha: (productoId) => obtenerProducto(productoId),
        yaEstan,
        varianteDelSet,
        aLaVez: A_LA_VEZ,
      });
      sumar(r.opciones, r.salteadas, r.sinRevisar);
    });

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-crema-calida p-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-1 flex-col gap-1 text-sm text-texto-suave">
          Buscar un producto
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={100}
            className="h-10 rounded-lg border border-borde bg-crema-clara px-3 text-tinta"
          />
        </label>
        <button
          type="button"
          onClick={buscar}
          disabled={ocupado || texto.trim() === ""}
          className="flex h-10 items-center gap-2 rounded-lg border border-borde px-3 text-sm disabled:opacity-50"
        >
          <Search aria-hidden className="size-4" />
          Buscar
        </button>
      </div>

      {resultados !== null && variantes === null && (
        <ul className="flex flex-col gap-1 text-sm">
          {resultados.length === 0 && (
            <li className="text-texto-tenue">
              No hay productos activos con ese nombre.
            </li>
          )}
          {resultados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => elegirProducto(p.id)}
                disabled={ocupado}
                className="text-left text-dorado-texto underline-offset-4 hover:underline"
              >
                {p.nombre}
              </button>
            </li>
          ))}
        </ul>
      )}

      {variantes !== null && (
        <div className="flex flex-col gap-2 text-sm">
          {variantes.length === 0 && (
            <p className="text-texto-tenue">No tiene presentaciones activas.</p>
          )}
          {variantes.map((v) => (
            <button
              key={v.varianteId}
              type="button"
              onClick={() => sumar([v])}
              className="flex w-fit items-center gap-2 text-dorado-texto underline-offset-4 hover:underline"
            >
              <Plus aria-hidden className="size-4" />
              {nombreOpcion(v)} · stock {v.stock}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setVariantes(null)}
            className="w-fit text-texto-suave"
          >
            Volver a los resultados
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-1 flex-col gap-1 text-sm text-texto-suave">
          O todos los activos de una categoría
          <select
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className="h-10 rounded-lg border border-borde bg-crema-clara px-3 text-tinta"
          >
            <option value="">Elegí una categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={copiarCategoria}
          disabled={ocupado || categoriaId === ""}
          className="h-10 rounded-lg border border-borde px-3 text-sm disabled:opacity-50"
        >
          Agregar los de esta categoría
        </button>
      </div>
      <p className="text-xs text-texto-tenue">
        Se copian los de hoy: un producto que cargues después no entra solo.
      </p>

      {ocupado && <p className="text-sm text-texto-suave">Buscando…</p>}
      {mensaje && (
        <p role="status" className="text-sm text-texto-suave">
          {mensaje}
        </p>
      )}
    </div>
  );
}

/**
 * @description Editor de las partes. Arranca con lo guardado y manda todo junto: la
 * API reemplaza la configuración entera.
 * @param props Datos del editor.
 * @param props.combo Configuración guardada.
 * @param props.varianteId Presentación que se arma como set.
 * @param props.categorias Categorías para el buscador.
 * @param props.guardado Envío del formulario; vive en la pantalla para sobrevivir al
 *   remontaje del editor después de guardar.
 * @returns El editor con su botón de guardar.
 */
function EditorPartes({
  combo,
  varianteId,
  categorias,
  guardado,
}: {
  combo: Combo;
  varianteId: number;
  categorias: CategoriaAdmin[];
  guardado: FetcherWithComponents<ResultadoSet>;
}) {
  const [partes, setPartes] = useState<ParteEdicion[]>(() =>
    combo.esSet ? desdeCombo(combo) : [parteVacia()],
  );
  const enviando = guardado.state !== "idle";
  const problemas = problemasDelEditor(partes);
  const resultado = guardado.data;
  // La opción que rechazó la API, para marcarla en su lista (details.opcion).
  const rechazada =
    esError(resultado) && resultado.intencion === "guardar" && !enviando
      ? opcionRechazada(resultado.details)
      : null;

  const cambiar = (clave: string, cambio: (p: ParteEdicion) => ParteEdicion) =>
    setPartes((ps) => ps.map((p) => (p.clave === clave ? cambio(p) : p)));

  /**
   * @description Suma opciones a una parte (sin repetir, sin el set mismo, con tope).
   * @param clave Parte.
   * @param nuevas Opciones.
   * @returns Cuántas entraron y cuántas no.
   */
  const sumarOpciones = (clave: string, nuevas: OpcionEdicion[]) => {
    const actual = partes.find((p) => p.clave === clave);
    if (!actual) return { agregadas: 0, salteadas: {} };
    const r = agregarOpciones(actual, nuevas, varianteId);
    cambiar(clave, () => r.parte);
    return r;
  };

  return (
    <guardado.Form method="post" className="flex flex-col gap-6">
      <input type="hidden" name="intencion" value="guardar" />
      <input
        type="hidden"
        name="partes"
        value={JSON.stringify(aEntrada(partes))}
      />

      {partes.map((p, i) => (
        <fieldset
          key={p.clave}
          className="flex flex-col gap-4 rounded-lg border border-borde p-5"
        >
          <legend className="px-2 font-display text-xl text-tinta">
            Parte {i + 1}
          </legend>
          <div className="flex flex-wrap gap-4">
            <label className="flex flex-1 flex-col gap-1 text-sm text-texto-suave">
              Nombre (lo ve la clienta)
              <input
                value={p.nombre}
                onChange={(e) =>
                  cambiar(p.clave, (x) => ({ ...x, nombre: e.target.value }))
                }
                maxLength={LIMITES_SET.largoNombre}
                placeholder="Por ejemplo: Elegí 2 jabones"
                className="h-10 rounded-lg border border-borde bg-crema-clara px-3 text-tinta"
              />
            </label>
            <label className="flex w-32 flex-col gap-1 text-sm text-texto-suave">
              Cuántas elige
              <input
                type="number"
                min={LIMITES_SET.cantidadMinima}
                max={LIMITES_SET.cantidadMaxima}
                value={p.cantidad}
                onChange={(e) => {
                  const n = Math.trunc(Number(e.target.value));
                  const valida = Math.min(
                    Math.max(n || 1, LIMITES_SET.cantidadMinima),
                    LIMITES_SET.cantidadMaxima,
                  );
                  cambiar(p.clave, (x) => ({ ...x, cantidad: valida }));
                }}
                className="h-10 rounded-lg border border-borde bg-crema-clara px-3 text-tinta"
              />
            </label>
          </div>

          <ListaOpciones
            opciones={p.opciones}
            rechazada={rechazada}
            alQuitar={(id) =>
              cambiar(p.clave, (x) => ({
                ...x,
                opciones: x.opciones.filter((o) => o.varianteId !== id),
              }))
            }
          />
          <BuscadorOpciones
            categorias={categorias}
            yaEstan={new Set(p.opciones.map((o) => o.varianteId))}
            varianteDelSet={varianteId}
            alAgregar={(nuevas) => sumarOpciones(p.clave, nuevas)}
          />

          {problemas[p.clave] && (
            <p className="text-sm text-error">{problemas[p.clave]}</p>
          )}

          {partes.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setPartes((ps) => ps.filter((x) => x.clave !== p.clave))
              }
              className="flex w-fit items-center gap-2 text-sm text-error underline-offset-4 hover:underline"
            >
              <Trash2 aria-hidden className="size-4" />
              Quitar esta parte
            </button>
          )}
        </fieldset>
      ))}

      {partes.length < LIMITES_SET.partes && (
        <button
          type="button"
          onClick={() => setPartes((ps) => [...ps, parteVacia()])}
          className="flex w-fit items-center gap-2 text-sm text-dorado-texto underline-offset-4 hover:underline"
        >
          <Plus aria-hidden className="size-4" />
          Agregar otra parte
        </button>
      )}

      {esError(resultado) && resultado.intencion === "guardar" && (
        <p
          role="alert"
          className="rounded-lg border border-error px-4 py-3 text-sm text-error"
        >
          {obtenerMensajeError(resultado.codigo, "panel")}
          {resultado.details?.partes && <> {resultado.details.partes}</>}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={enviando || Object.keys(problemas).length > 0}
          className="w-auto"
        >
          {enviando ? "Guardando…" : "Guardar el set"}
        </Button>
        {resultado?.ok && resultado.intencion === "guardar" && !enviando && (
          <span role="status" className="text-sm text-salvia-hondo">
            Guardado
          </span>
        )}
      </div>
    </guardado.Form>
  );
}

/**
 * @description Botón para que la presentación deje de ser set, con confirmación
 * (W5): es el único camino que manda una lista vacía. La confirmación dice antes lo
 * que va a pasar (W9): la presentación queda desactivada y, si era la única, el
 * producto se despublica.
 * @param props Envío.
 * @param props.quitado Envío del formulario; vive en la pantalla, porque al dejar de
 *   ser set este botón desaparece y el resultado se mostraría en ningún lado.
 * @returns El botón y la confirmación.
 */
function DejarDeSerSet({
  quitado,
}: {
  quitado: FetcherWithComponents<ResultadoSet>;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const error = esError(quitado.data) ? quitado.data : null;

  return (
    <section className="rounded-lg border border-borde p-5">
      <h2 className="font-display text-2xl text-tinta">Dejar de ser set</h2>
      <p className="mt-2 text-sm text-texto-suave">
        Vuelve a ser una presentación común. Los pedidos que ya se hicieron no
        cambian: guardan lo que eligió cada clienta.
      </p>
      {confirmando ? (
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-sm text-tinta">{TEXTO_CONFIRMAR_QUITAR}</p>
          <div className="flex flex-wrap items-center gap-3">
            <quitado.Form method="post">
              <input type="hidden" name="intencion" value="quitar" />
              <button
                type="submit"
                disabled={quitado.state !== "idle"}
                className="h-11 rounded-lg bg-error px-5 text-crema disabled:opacity-50"
              >
                {quitado.state !== "idle"
                  ? "Guardando…"
                  : "Sí, dejar de ser set"}
              </button>
            </quitado.Form>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              className="text-sm text-texto-suave"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className="mt-4 text-sm text-error underline-offset-4 hover:underline"
        >
          Dejar de ser set
        </button>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-error">
          {obtenerMensajeError(error.codigo, "panel")}
        </p>
      )}
    </section>
  );
}

/**
 * @description Pantalla de un set: ver su configuración y, el admin, armarla,
 * cambiarla o deshacerla. El operador la ve sin controles: esconder es solo
 * experiencia, la API rechaza el cambio (W1).
 * @returns La pantalla.
 */
export function ConfigurarSet() {
  const { producto, variante, combo, categorias } = useLoaderData() as DatosSet;
  const permisos = permisosCatalogo(useAuth().usuario.rol);
  const [convirtiendo, setConvirtiendo] = useState(false);
  // El envío vive acá y no en el editor: después de guardar, el editor se vuelve a
  // montar con lo que tiene la API, y así el «Guardado» no se pierde.
  const guardado = useFetcher<ResultadoSet>();
  const quitado = useFetcher<ResultadoSet>();
  const esOpcionDeOtro = combo.ofrecidaPor.length > 0;
  const resultadoQuitar =
    quitado.data?.ok && quitado.state === "idle" && !combo.esSet
      ? quitado.data.combo
      : null;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <Link
        to={`/admin/productos/${producto.id}`}
        className="flex w-fit items-center gap-2 text-sm text-texto-suave hover:text-tinta"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Volver a {producto.nombre}
      </Link>

      <header>
        <h1 className="font-display text-3xl font-medium text-tinta">
          Set: {producto.nombre} · {variante.nombre}
        </h1>
        <p className="mt-1 text-sm text-texto-suave">
          {combo.esSet
            ? `La clienta elige lo que lleva. Se cobra ${formatearPrecio(variante.precio)}, elija lo que elija; el stock que se descuenta es el de lo elegido.`
            : "Es una presentación común."}
        </p>
      </header>

      {resultadoQuitar && (
        <p
          role="status"
          className="rounded-lg border border-borde px-4 py-3 text-sm text-tinta"
        >
          {mensajeQuitado(resultadoQuitar)}
        </p>
      )}

      <Estado combo={combo} />

      {combo.avisos.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-error">
          {combo.avisos.map((a, i) => {
            const parte = combo.partes.find((p) => p.id === a.parteId);
            return (
              <li key={`${a.parteId}-${a.codigo}-${i}`}>
                {parte ? `${parte.nombre}: ` : ""}
                {mensajeAviso(a.codigo)}
              </li>
            );
          })}
        </ul>
      )}

      {esOpcionDeOtro && (
        <p className="rounded-lg border border-borde px-4 py-3 text-sm text-texto-suave">
          Esta presentación es una opción de{" "}
          {combo.ofrecidaPor
            .map(
              (o) =>
                `${o.producto ?? "otro set"}${o.variante ? ` (${o.variante})` : ""}`,
            )
            .join(", ")}
          . Por eso no puede ser un set: un set no puede ir adentro de otro.
        </p>
      )}

      {!permisos.configurarSets ? (
        combo.partes.map((p) => (
          <section key={p.id} className="flex flex-col gap-3">
            <h2 className="font-display text-xl text-tinta">
              {p.nombre} · elige {p.cantidad}
            </h2>
            <ListaOpciones opciones={p.opciones} />
          </section>
        ))
      ) : combo.esSet || convirtiendo ? (
        <>
          {/* La clave cambia con lo guardado: después de guardar, el editor vuelve a
              arrancar con lo que la API tiene ahora (stock y si se vende). */}
          <EditorPartes
            key={JSON.stringify(combo.partes)}
            combo={combo}
            varianteId={variante.id}
            categorias={categorias}
            guardado={guardado}
          />
          {combo.esSet && <DejarDeSerSet quitado={quitado} />}
        </>
      ) : (
        !esOpcionDeOtro && (
          <Button
            type="button"
            onClick={() => setConvirtiendo(true)}
            className="w-auto"
          >
            Convertir en set
          </Button>
        )
      )}
    </div>
  );
}
