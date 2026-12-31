import { useState } from "react";
import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import type { ParteSetPublica } from "@/types";
import { cn } from "@/lib/utils";
import { ResumenElegidos } from "./ResumenElegidos";
import {
  contarElegida,
  filtrarOpciones,
  hayBuscador,
  LADO_MINIATURA,
  miniaturaDeOpcion,
  nombreOpcion,
  ordenarOpciones,
  puedeSumarOpcion,
  resumenDeParte,
  type Elegidos,
} from "./SelectorSet.utils";

type ParteSetProps = {
  parte: ParteSetPublica;
  elegidos: Elegidos;
  onSumar: (parteId: number, varianteId: number) => void;
  onRestar: (parteId: number, varianteId: number) => void;
  onQuitarTodas: (parteId: number, varianteId: number) => void;
};

/**
 * @description Una parte de un set: encabezado "elegí N", cuántas lleva elegidas,
 * resumen de lo elegido, buscador si tiene más de 10 opciones y la lista de
 * opciones (con stock primero, sin stock al final y en dos columnas en la
 * computadora), cada una con la miniatura de su foto si es de Velua. El buscador filtra por nombre en el navegador, no llama a la
 * API y no saca nada del resumen. Nunca muestra cuántas unidades quedan.
 * @param props La parte, lo elegido y los manejadores.
 * @returns El grupo de la parte.
 */
export function ParteSet({ parte, elegidos, onSumar, onRestar, onQuitarTodas }: ParteSetProps) {
  const [texto, setTexto] = useState("");

  const elegidasEnParte = (elegidos[parte.id] ?? []).length;
  const conBuscador = hayBuscador(parte);
  const visibles = filtrarOpciones(ordenarOpciones(parte.opciones), conBuscador ? texto : "");
  const idBuscador = `buscar-parte-${parte.id}`;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-xs font-bold tracking-[0.18em] text-etiqueta uppercase">
        {parte.nombre}: elegí {parte.cantidad}
      </legend>
      <p aria-live="polite" className="text-sm text-texto-suave lining-nums tabular-nums">
        Elegiste {elegidasEnParte} de {parte.cantidad}
      </p>

      <ResumenElegidos
        parteNombre={parte.nombre}
        elegidos={resumenDeParte(parte, elegidos)}
        onQuitar={(varianteId) => onQuitarTodas(parte.id, varianteId)}
      />

      {conBuscador && (
        <div className="flex flex-col gap-1">
          <Label htmlFor={idBuscador}>Buscar en {parte.nombre}</Label>
          <Input
            id={idBuscador}
            type="search"
            autoComplete="off"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
          />
          <p aria-live="polite" className="min-h-5 text-sm text-texto-suave">
            {visibles.length === 0 && "No encontramos opciones con ese nombre."}
          </p>
        </div>
      )}

      {parte.opciones.length === 0 ? (
        <p className="text-sm font-bold text-tinta">Sin stock</p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {visibles.map((opcion) => {
            const nombre = nombreOpcion(opcion);
            const cuantas = contarElegida(elegidos, parte.id, opcion.varianteId);
            const miniatura = miniaturaDeOpcion(opcion);

            return (
              <li
                key={opcion.varianteId}
                className="flex items-center justify-between gap-3 rounded-xl border border-borde bg-crema-clara px-3 py-2"
              >
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                  {/* La foto, arriba; el nombre, abajo y con todo el ancho de la tarjeta (en dos
                      columnas, al lado de la foto no entraba y se montaba sobre los botones).
                      La foto repite el nombre: es decorativa (alt vacío, D4). Sin foto, un cuadrado
                      del mismo tamaño para que las tarjetas queden alineadas (D5). */}
                  {miniatura ? (
                    <img
                      src={miniatura}
                      alt=""
                      width={LADO_MINIATURA}
                      height={LADO_MINIATURA}
                      loading="lazy"
                      decoding="async"
                      className={cn("size-12 shrink-0 rounded-lg object-cover", !opcion.hayStock && "opacity-50")}
                    />
                  ) : (
                    <span aria-hidden className="size-12 shrink-0 rounded-lg bg-crema-calida" />
                  )}
                  <span
                    className={cn("text-sm break-words text-tinta", !opcion.hayStock && "text-texto-tenue")}
                  >
                    {nombre}
                    {!opcion.hayStock && " · sin stock"}
                  </span>
                </span>
                <div role="group" aria-label={nombre} className="flex shrink-0 items-center gap-1">
                  <Button
                    variante="secundario"
                    tamano="icono"
                    aria-label={`Quitar ${nombre} de ${parte.nombre}`}
                    disabled={cuantas === 0}
                    onClick={() => onRestar(parte.id, opcion.varianteId)}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <output className="w-8 text-center font-display text-xl text-tinta lining-nums tabular-nums">
                    {cuantas}
                  </output>
                  <Button
                    variante="secundario"
                    tamano="icono"
                    aria-label={`Sumar ${nombre} a ${parte.nombre}`}
                    disabled={!puedeSumarOpcion(parte, elegidos, opcion.varianteId)}
                    onClick={() => onSumar(parte.id, opcion.varianteId)}
                  >
                    <Plus aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
