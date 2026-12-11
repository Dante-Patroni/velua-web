import { redirect, type RouteObject } from "react-router-dom";

import { TiendaLayout } from "@/components/layout/TiendaLayout";
import {
  cargarTiendaLayout,
  ID_RUTA_TIENDA,
  revalidarTiendaLayout,
} from "@/components/layout/TiendaLayout.action";
import { ErrorTienda } from "@/pages/Errores/ErrorTienda";
import { Cambios } from "@/pages/Legales/Cambios";
import { Informacion } from "@/pages/Legales/Informacion";
import { Arrepentimiento } from "@/pages/Tienda/Arrepentimiento";
import { enviarArrepentimiento } from "@/pages/Tienda/Arrepentimiento.action";
import { Buscar } from "@/pages/Tienda/Buscar";
import { cargarBusqueda } from "@/pages/Tienda/Buscar.action";
import { Carrito } from "@/pages/Tienda/Carrito";
import { Catalogo } from "@/pages/Tienda/Catalogo";
import { cargarCatalogo } from "@/pages/Tienda/Catalogo.action";
import { Categoria } from "@/pages/Tienda/Categoria";
import { cargarCategoria } from "@/pages/Tienda/Categoria.action";
import { Checkout } from "@/pages/Tienda/Checkout";
import { cargarCheckout, enviarPedido } from "@/pages/Tienda/Checkout.action";
import { LaMarca } from "@/pages/Tienda/LaMarca";
import { Pedido } from "@/pages/Tienda/Pedido";
import { cargarPedido, gestionarPedido } from "@/pages/Tienda/Pedido.action";
import { Portada } from "@/pages/Tienda/Portada";
import { cargarPortada } from "@/pages/Tienda/Portada.action";
import { Producto } from "@/pages/Tienda/Producto";
import { cargarProducto } from "@/pages/Tienda/Producto.action";

/**
 * Rama pública, sin autenticación. Las rutas estáticas le ganan a /:categoria
 * por ranking de react-router, así que /carrito nunca se toma como categoría.
 * Por lo mismo, ninguna colección puede usar un slug igual a una ruta fija.
 */
export const rutasTienda: RouteObject[] = [
  {
    id: ID_RUTA_TIENDA,
    Component: TiendaLayout,
    loader: cargarTiendaLayout,
    shouldRevalidate: revalidarTiendaLayout,
    children: [
      {
        // Sin path: solo aporta el boundary. Un error de página se dibuja dentro
        // del layout y la clienta conserva el menú. Los errores del layout mismo
        // siguen yendo al boundary de la raíz.
        ErrorBoundary: ErrorTienda,
        children: [
          { index: true, Component: Portada, loader: cargarPortada },
          { path: "catalogo", Component: Catalogo, loader: cargarCatalogo },
          { path: ":categoria", Component: Categoria, loader: cargarCategoria },
          { path: "productos/:slug", Component: Producto, loader: cargarProducto },
          { path: "buscar", Component: Buscar, loader: cargarBusqueda },
          { path: "carrito", Component: Carrito },
          { path: "checkout", Component: Checkout, loader: cargarCheckout, action: enviarPedido },
          { path: "pedido/:numero", Component: Pedido, loader: cargarPedido, action: gestionarPedido },
          { path: "la-marca", Component: LaMarca },
          { path: "arrepentimiento", Component: Arrepentimiento, action: enviarArrepentimiento },
          { path: "informacion", Component: Informacion },
          // Los enlaces viejos siguen funcionando: Términos y Privacidad viven en /informacion.
          { path: "terminos", loader: () => redirect("/informacion") },
          { path: "privacidad", loader: () => redirect("/informacion#privacidad") },
          { path: "cambios", Component: Cambios },
          {
            // Cualquier URL que no coincide con nada, por ejemplo /a/b.
            path: "*",
            loader: () => {
              throw new Response(null, { status: 404, statusText: "Not Found" });
            },
          },
        ],
      },
    ],
  },
];
