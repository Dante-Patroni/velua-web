import type { ReactNode } from "react";

import { ErrorCampo } from "@/components/ui/ErrorCampo";
import { Label } from "@/components/ui/Label";

type CampoProps = {
  id: string;
  etiqueta: string;
  error?: string;
  children: ReactNode;
};

/**
 * @description Etiqueta, control y error de un campo de formulario. El error se
 * muestra debajo del control, con el id `<id>-error`.
 * @param props Id del campo, etiqueta, error y el control.
 * @returns El campo completo.
 */
export function Campo({ id, etiqueta, error, children }: CampoProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      <ErrorCampo id={`${id}-error`} mensaje={error} />
    </div>
  );
}
