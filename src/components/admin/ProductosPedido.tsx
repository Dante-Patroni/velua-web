import { formatearPrecio } from "@/lib/formato";
import {
  agruparPorParte,
  itemRoto,
  unidadesParaArmar,
  type ItemPedido,
} from "@/pages/Admin/Pedido.sets";

/**
 * @description Lo elegido en un set, agrupado por parte: «Jabones: 2 × Lavanda
 * (100 g)». Si el pedido tiene más de un set de ese ítem, dice además cuántas
 * unidades de cada elegido hay que separar para armarlos todos. Solo muestra lo
 * **congelado** al vender (P2): nunca consulta cómo está el set hoy.
 * @param props Datos del ítem.
 * @param props.item Ítem de set del pedido.
 * @returns La lista de partes y elegidos.
 */
function ElegidosDelSet({ item }: { item: ItemPedido }) {
  return (
    <ul className="mt-2 flex flex-col gap-2 border-l-2 border-borde pl-3 text-xs text-tinta">
      {agruparPorParte(item.componentes).map((parte, i) => (
        <li key={`${i}-${parte.parte}`}>
          <span className="block text-texto-suave">{parte.parte}:</span>
          <ul>
            {parte.elegidos.map((c, j) => {
              const unidades = unidadesParaArmar(
                item.cantidad,
                c.cantidadPorSet,
              );
              return (
                <li key={`${j}-${c.varianteId}`}>
                  {c.cantidadPorSet} × {c.producto} ({c.variante})
                  {item.cantidad !== 1 && (
                    <span className="text-dorado-texto">
                      {" "}
                      · para armar: {unidades === null ? "?" : unidades}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/**
 * @description Los productos del pedido, con lo elegido en cada set y la marca de
 * los ítems mal guardados. Todo se muestra como texto (P1).
 * @param props Ítems.
 * @param props.items Ítems del pedido.
 * @param props.oGuion Cómo se muestra un dato vacío.
 * @returns La lista.
 */
export function ProductosPedido({
  items,
  oGuion,
}: {
  items: ItemPedido[];
  oGuion: (valor: string | null | undefined) => string;
}) {
  return (
    <ul className="divide-y divide-borde">
      {items.map((item, i) => {
        const roto = itemRoto(item);
        return (
          <li key={i} className="flex justify-between gap-3 py-2 text-sm">
            <div>
              <span className="block text-tinta">
                {item.producto}
                {item.esSet === true && (
                  <span className="ml-2 rounded bg-crema-calida px-2 py-0.5 text-xs text-dorado-texto">
                    Set
                  </span>
                )}
                {roto && (
                  <span className="ml-2 rounded bg-crema-calida px-2 py-0.5 text-xs text-error">
                    Mal guardado
                  </span>
                )}
              </span>
              <span className="block text-xs text-texto-suave">
                {item.variante} · {oGuion(item.sku)} · {item.cantidad} ×{" "}
                {formatearPrecio(item.precioUnitario)}
              </span>
              {item.esSet === true && Array.isArray(item.componentes) && (
                <ElegidosDelSet item={item} />
              )}
            </div>
            <span className="text-tinta">{formatearPrecio(item.subtotal)}</span>
          </li>
        );
      })}
    </ul>
  );
}
