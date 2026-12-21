import type { ParteSetPublica } from "@/types";
import { ParteSet } from "./ParteSet";
import type { Elegidos } from "./SelectorSet.utils";

type SelectorSetProps = {
  partes: ParteSetPublica[];
  elegidos: Elegidos;
  onSumar: (parteId: number, varianteId: number) => void;
  onRestar: (parteId: number, varianteId: number) => void;
  onQuitarTodas: (parteId: number, varianteId: number) => void;
};

/**
 * @description Selector de lo que lleva un set: un grupo por parte. Una opción
 * sin stock se muestra deshabilitada, no oculta, para que se entienda por qué no
 * se puede elegir. Nunca muestra cuántas unidades quedan: la API solo dice si
 * hay. No deja pasar la cantidad de cada parte. Los nombres se renderizan como
 * texto.
 * @param props Las partes, lo elegido y los manejadores.
 * @returns El selector.
 */
export function SelectorSet({ partes, elegidos, onSumar, onRestar, onQuitarTodas }: SelectorSetProps) {
  return (
    <div className="flex flex-col gap-5">
      {partes.map((parte) => (
        <ParteSet
          key={parte.id}
          parte={parte}
          elegidos={elegidos}
          onSumar={onSumar}
          onRestar={onRestar}
          onQuitarTodas={onQuitarTodas}
        />
      ))}
    </div>
  );
}
