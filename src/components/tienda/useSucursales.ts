import { useEffect, useRef, useState } from "react";

import { listarSucursales } from "@/lib/api/envios.api";
import { ErrorApi } from "@/lib/apiFetch";
import type { ProvinciaCorreo, SucursalCorreo } from "@/types";

type Respuesta = {
  provincia: ProvinciaCorreo;
  version: number;
  datos: SucursalCorreo[] | null;
  error: { codigo: string; motivo?: string } | null;
};

/** Lo que el hook deja para mostrar la lista de sucursales. */
export type EstadoSucursales = {
  /** Sucursales de la provincia elegida, o null si todavía no llegaron o falló. */
  datos: SucursalCorreo[] | null;
  cargando: boolean;
  /** Código de la API (y `details.motivo`) si la lista no se pudo traer. */
  error: { codigo: string; motivo?: string } | null;
};

/**
 * @description Trae las sucursales del Correo de una provincia, una sola vez por
 * provincia durante la visita (la API limita los pedidos por Correo). Cambiar de
 * provincia cancela el pedido en vuelo. Las sucursales viven solo en memoria.
 * @param provincia Provincia elegida, o "" si no hay.
 * @param activo true si está elegido el envío a sucursal.
 * @param version Subirla vuelve a pedir la lista aunque ya esté guardada (por ejemplo, si la API dijo que una sucursal ya no está).
 * @returns La lista, si está cargando y el error.
 */
export function useSucursales(provincia: ProvinciaCorreo | "", activo: boolean, version = 0): EstadoSucursales {
  const guardadas = useRef(new Map<string, SucursalCorreo[]>());
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);

  useEffect(() => {
    if (!activo || provincia === "") return;

    const controlador = new AbortController();

    const cargar = async () => {
      const clave = `${provincia}:${version}`;
      const guardada = guardadas.current.get(clave);

      if (guardada) {
        await Promise.resolve();
        if (!controlador.signal.aborted) setRespuesta({ provincia, version, datos: guardada, error: null });
        return;
      }

      try {
        const { datos } = await listarSucursales(provincia, controlador.signal);

        if (controlador.signal.aborted) return;
        guardadas.current.set(clave, datos);
        setRespuesta({ provincia, version, datos, error: null });
      } catch (error) {
        if (controlador.signal.aborted) return;

        const codigo = error instanceof ErrorApi ? error.codigo : "ERROR_DESCONOCIDO";
        const motivo = error instanceof ErrorApi ? error.details?.motivo : undefined;

        setRespuesta({ provincia, version, datos: null, error: { codigo, motivo } });
      }
    };

    void cargar();

    return () => controlador.abort();
  }, [provincia, activo, version]);

  const vigente = respuesta?.provincia === provincia && respuesta.version === version ? respuesta : null;

  return {
    datos: activo ? (vigente?.datos ?? null) : null,
    cargando: activo && provincia !== "" && vigente === null,
    error: activo ? (vigente?.error ?? null) : null,
  };
}
