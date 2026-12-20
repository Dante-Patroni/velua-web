import type { RolUsuario } from "@/types";

/** Lo que el panel deja hacer en el catálogo según el rol. */
export type PermisosCatalogo = {
  /** Crear productos y agregar presentaciones. */
  crear: boolean;
  /** Cambiar precio, precio anterior y peso. */
  editarPreciosYPeso: boolean;
  /** Publicar un producto o activar una presentación. Desactivar puede cualquiera. */
  activar: boolean;
  /** Armar, cambiar o deshacer un set. Ver la configuración puede cualquiera del panel. */
  configurarSets: boolean;
};

/**
 * @description La única regla de permisos del catálogo. El panel solo esconde lo
 * que el operador no puede hacer: el control de verdad es de la API.
 * @param rol Rol del usuario de la sesión.
 * @returns Qué se le ofrece.
 */
export const permisosCatalogo = (rol: RolUsuario): PermisosCatalogo => {
  const esAdmin = rol === "admin";

  return {
    crear: esAdmin,
    editarPreciosYPeso: esAdmin,
    activar: esAdmin,
    configurarSets: esAdmin,
  };
};
