import type { ComponenteVisible } from "./ComponentesSet.utils";
import { textoComponente } from "./ComponentesSet.utils";

type ComponentesSetProps = {
  componentes: ComponenteVisible[];
  /** true si hay más de un set en la línea: se aclara que cada uno lleva esto. */
  cadaSet?: boolean;
};

/**
 * @description Lista de lo que lleva un set, una línea por elegido. Muestra lo
 * que devolvió la API (cotización o seguimiento), nunca lo guardado en el
 * navegador. Sin componentes no muestra nada.
 * @param props Los componentes y si hay que aclarar "Cada set lleva".
 * @returns La lista, o nada si está vacía.
 */
export function ComponentesSet({ componentes, cadaSet = false }: ComponentesSetProps) {
  if (componentes.length === 0) return null;

  return (
    <div className="text-sm text-texto-suave">
      {cadaSet && <p>Cada set lleva:</p>}
      <ul className="flex flex-col gap-0.5">
        {componentes.map((componente, indice) => (
          <li key={`${componente.parte}-${componente.producto}-${componente.variante}-${indice}`}>
            {textoComponente(componente)}
          </li>
        ))}
      </ul>
    </div>
  );
}
