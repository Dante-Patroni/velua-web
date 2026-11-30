import { useLoaderData } from "react-router-dom";

import { FormBusqueda } from "@/components/layout/FormBusqueda";
import { GrillaProductos } from "@/components/tienda/GrillaProductos";
import { MigaDePan } from "@/components/tienda/MigaDePan";
import type { cargarBusqueda } from "./Buscar.action";
import type { TramoMiga } from "./Categoria.utils";

const MIGA: TramoMiga[] = [{ texto: "Inicio", ruta: "/" }, { texto: "Buscar" }];

/**
 * @description Página de `/buscar`: el buscador y, si hay una búsqueda, los
 * productos publicados que coinciden, en la misma grilla paginada del catálogo.
 *
 * Seguridad: lo buscado viene de la URL y cualquiera puede armar un enlace con
 * otro texto. Se muestra **solo como texto de JSX** (en el título, el encabezado
 * y el aviso vacío), que React escapa; nunca se arma HTML con él.
 * @returns La página de búsqueda.
 */
export function Buscar() {
  const { q, datos, meta } = useLoaderData<typeof cargarBusqueda>();

  return (
    <>
      <title>{q ? `Resultados para «${q}» · Veluá` : "Buscar · Veluá"}</title>

      <section className="mx-auto max-w-6xl px-4 pt-6 md:px-8 md:pt-10">
        <MigaDePan tramos={MIGA} />
        <h1 className="mt-5 text-5xl leading-[0.98] font-medium text-tinta md:text-6xl">
          {q ? `Resultados para «${q}»` : "Buscar"}
        </h1>
        {q && (
          <p className="mt-3 text-texto-suave">
            {meta.total === 1 ? "1 producto" : `${meta.total} productos`}
          </p>
        )}
        <div className="mt-6 max-w-xl">
          <FormBusqueda key={q} valorInicial={q} />
        </div>
      </section>

      {q && (
        <section className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-16">
          <GrillaProductos
            productos={datos}
            meta={meta}
            mostrarCategoria
            tituloVacio="Sin resultados"
            mensajeVacio={`No encontramos productos para «${q}». Probá con otra palabra, un aroma o un ingrediente.`}
          />
        </section>
      )}
    </>
  );
}
