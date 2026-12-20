import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import type { ParteSetPublica } from "@/types";
import { cn } from "@/lib/utils";
import { contarElegida, puedeSumarOpcion, type Elegidos } from "./SelectorSet.utils";

type SelectorSetProps = {
  partes: ParteSetPublica[];
  elegidos: Elegidos;
  onSumar: (parteId: number, varianteId: number) => void;
  onRestar: (parteId: number, varianteId: number) => void;
};

/**
 * @description Selector de lo que lleva un set: un grupo por parte ("Jabones:
 * elegí 2") con sus opciones, y se puede repetir una. Una opción sin stock se
 * muestra deshabilitada, no oculta, para que se entienda por qué no se puede
 * elegir. Nunca muestra cuántas unidades quedan: la API solo dice si hay. No
 * deja pasar la cantidad de cada parte. Los nombres se renderizan como texto.
 * @param props Las partes, lo elegido y los manejadores de sumar y restar.
 * @returns El selector.
 */
export function SelectorSet({ partes, elegidos, onSumar, onRestar }: SelectorSetProps) {
  return (
    <div className="flex flex-col gap-5">
      {partes.map((parte) => {
        const elegidasEnParte = (elegidos[parte.id] ?? []).length;

        return (
          <fieldset key={parte.id} className="flex flex-col gap-3">
            <legend className="text-xs font-bold tracking-[0.18em] text-etiqueta uppercase">
              {parte.nombre}: elegí {parte.cantidad}
            </legend>
            <p role="status" className="text-sm text-texto-suave lining-nums tabular-nums">
              Elegiste {elegidasEnParte} de {parte.cantidad}
            </p>

            {parte.opciones.length === 0 ? (
              <p className="text-sm font-bold text-tinta">Sin stock</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {parte.opciones.map((opcion) => {
                  const nombre = `${opcion.producto} (${opcion.variante})`;
                  const cuantas = contarElegida(elegidos, parte.id, opcion.varianteId);

                  return (
                    <li
                      key={opcion.varianteId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-borde bg-crema-clara px-3 py-2"
                    >
                      <span className={cn("text-sm text-tinta", !opcion.hayStock && "text-texto-tenue")}>
                        {nombre}
                        {!opcion.hayStock && " · sin stock"}
                      </span>
                      <div role="group" aria-label={nombre} className="flex items-center gap-1">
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
      })}
    </div>
  );
}
