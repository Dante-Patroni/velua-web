import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { textoQuitarTodas, type ElegidoResumen } from "./SelectorSet.utils";

type ResumenElegidosProps = {
  parteNombre: string;
  elegidos: ElegidoResumen[];
  /** Quita todas las unidades de ese elegido. */
  onQuitar: (varianteId: number) => void;
};

/**
 * @description Resumen de lo elegido en una parte, arriba de su lista: una fila
 * por opción, con cuántas veces se eligió y una × que quita todas sus
 * unidades. Siempre muestra todo lo elegido, aunque el buscador esté filtrando.
 * Los nombres se renderizan como texto.
 * @param props Nombre de la parte, los elegidos agrupados y el manejador de quitar.
 * @returns El resumen, o nada si no se eligió nada.
 */
export function ResumenElegidos({ parteNombre, elegidos, onQuitar }: ResumenElegidosProps) {
  if (elegidos.length === 0) return null;

  return (
    <ul aria-label={`Lo que elegiste en ${parteNombre}`} className="flex flex-col gap-1 rounded-xl bg-crema-calida p-2">
      {elegidos.map(({ varianteId, nombre, cantidad }) => (
        <li key={varianteId} className="flex items-center justify-between gap-2 pl-2 text-sm text-tinta">
          <span>
            <span className="lining-nums tabular-nums">{cantidad}</span> × {nombre}
          </span>
          <Button
            variante="fantasma"
            tamano="icono"
            aria-label={textoQuitarTodas(parteNombre, nombre, cantidad)}
            onClick={() => onQuitar(varianteId)}
          >
            <X aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}
