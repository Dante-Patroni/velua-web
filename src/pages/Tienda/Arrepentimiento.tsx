import type { ReactNode } from "react";
import { Form, Link, useActionData, useNavigation } from "react-router-dom";

import { DatoCopiable } from "@/components/tienda/DatoCopiable";
import { Button } from "@/components/ui/Button";
import { ErrorCampo } from "@/components/ui/ErrorCampo";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { obtenerMensajeError } from "@/lib/mappings";

import type { ResultadoArrepentimiento } from "./Arrepentimiento.action";
import { errorDeCampo } from "./Checkout.utils";

type CampoProps = { id: string; etiqueta: string; error?: string; children: ReactNode };

/** Etiqueta, control y error de un campo. */
function Campo({ id, etiqueta, error, children }: CampoProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      <ErrorCampo id={`${id}-error`} mensaje={error} />
    </div>
  );
}

/**
 * @description Botón de arrepentimiento (Disposición 954/2025): formulario sin
 * registro para pedir la revocación de una compra. Al enviarlo muestra el
 * código de trámite que devuelve la API.
 * @returns La página del arrepentimiento.
 */
export function Arrepentimiento() {
  const resultado = useActionData() as ResultadoArrepentimiento | undefined;
  const navegacion = useNavigation();

  const enviando = navegacion.state === "submitting";
  const fallo = resultado?.ok === false ? resultado : null;

  /** Propiedades comunes de cada control: nombre, id y enlace con su error. */
  const control = (nombre: string) => {
    const error = errorDeCampo(fallo?.details, nombre);

    return {
      id: nombre,
      name: nombre,
      "aria-invalid": Boolean(error),
      "aria-describedby": `${nombre}-error`,
    };
  };

  return (
    <>
      <title>Botón de arrepentimiento · Veluá</title>

      <section className="mx-auto max-w-2xl px-4 py-8 md:px-8 md:py-14">
        <h1 className="text-4xl font-medium text-tinta md:text-5xl">Botón de arrepentimiento</h1>

        {resultado?.ok === true ? (
          <div className="mt-6 rounded-2xl border border-borde bg-crema-calida p-5 md:p-6">
            <p role="status" className="text-lg text-tinta">
              Recibimos tu solicitud.
            </p>
            <dl className="mt-3">
              <DatoCopiable etiqueta="Código de trámite" mostrar={resultado.codigo} />
            </dl>
            <p className="mt-3 text-texto-suave">Guardalo. También te lo mandamos por mail.</p>
            <Button nativeButton={false} render={<Link to="/catalogo" />} variante="enlace" className="mt-4">
              Seguir mirando
            </Button>
          </div>
        ) : (
          <>
            <p className="mt-4 text-texto-suave">
              Si querés arrepentirte de una compra, completá este formulario. No hace falta registrarte ni explicar el
              motivo.
            </p>

            {fallo && (
              <p role="alert" className="mt-6 rounded-2xl border border-borde bg-crema-calida p-4 text-error">
                {obtenerMensajeError(fallo.codigo, "arrepentimiento")}
              </p>
            )}

            <Form method="post" className="mt-8 flex flex-col gap-4">
              <Campo id="nombre" etiqueta="Nombre y apellido" error={errorDeCampo(fallo?.details, "nombre")}>
                <Input {...control("nombre")} autoComplete="name" required minLength={2} maxLength={140} />
              </Campo>
              <Campo id="email" etiqueta="Email" error={errorDeCampo(fallo?.details, "email")}>
                <Input {...control("email")} type="email" autoComplete="email" required maxLength={180} />
              </Campo>
              <Campo
                id="pedidoNumero"
                etiqueta="Número de pedido (opcional)"
                error={errorDeCampo(fallo?.details, "pedidoNumero")}
              >
                <Input {...control("pedidoNumero")} placeholder="VEL-XXXXXX" autoComplete="off" maxLength={10} />
              </Campo>
              <Campo id="telefono" etiqueta="Teléfono (opcional)" error={errorDeCampo(fallo?.details, "telefono")}>
                <Input {...control("telefono")} type="tel" autoComplete="tel" maxLength={40} />
              </Campo>
              <Campo id="motivo" etiqueta="Motivo (opcional)" error={errorDeCampo(fallo?.details, "motivo")}>
                <Textarea {...control("motivo")} autoComplete="off" maxLength={600} />
              </Campo>

              <Button type="submit" disabled={enviando} className="mt-2 h-13 w-full md:w-auto md:self-start md:px-12">
                {enviando ? "Enviando…" : "Enviar solicitud"}
              </Button>
            </Form>
          </>
        )}
      </section>
    </>
  );
}
