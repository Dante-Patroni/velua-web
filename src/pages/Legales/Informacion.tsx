import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { DEFENSA_CONSUMIDOR } from "@/lib/mappings";

const claseEnlace =
  "font-bold text-dorado-texto underline decoration-dorado-hondo decoration-2 underline-offset-4 hover:text-tinta";

/** Título de una sección de la página. El `id` permite enlazarla (por ejemplo #privacidad). */
function Seccion({ id, titulo, children }: { id?: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-6">
      <h2 className="font-display text-3xl font-medium text-tinta">{titulo}</h2>
      <div className="mt-3 flex flex-col gap-4 text-texto-suave">{children}</div>
    </section>
  );
}

/**
 * @description Información comercial y política de privacidad de Veluá, en una
 * sola página: quién vende, cómo se compra, el botón de arrepentimiento, los
 * reclamos y el tratamiento de los datos personales. A Privacidad se llega con
 * `/informacion#privacidad`. El texto lo define la titular de la marca; los
 * importes y plazos de cada pedido se informan en el checkout y en la página del
 * pedido, que los toman de la API.
 * @returns La página de información.
 */
export function Informacion() {
  return (
    <>
      <title>Información y privacidad · Veluá</title>

      <article className="mx-auto max-w-3xl px-4 py-8 md:px-8 md:py-14">
        <h1 className="text-4xl font-medium text-tinta md:text-5xl">Información</h1>

        <Seccion titulo="Quién vende">
          <p>
            <strong className="font-medium text-tinta">Veluá – Cosmética natural artesanal</strong>, de{" "}
            <strong className="font-medium text-tinta">Veronica Paola Patroni</strong>, CUIT{" "}
            <strong className="font-medium text-tinta">27-31451239-7</strong>, Río Cuarto, Córdoba.
          </p>
          <p>
            Para cualquier consulta sobre tu pedido:{" "}
            <a href="mailto:veluanature@gmail.com" className={claseEnlace}>
              veluanature@gmail.com
            </a>{" "}
            o WhatsApp <strong className="font-medium text-tinta">358 484-5543</strong>.
          </p>
        </Seccion>

        <Seccion titulo="Cómo se compra">
          <ul className="flex list-disc flex-col gap-3 pl-5 marker:text-dorado-hondo">
            <li>
              <strong className="font-medium text-tinta">Precios:</strong> en pesos argentinos, finales. Los del sitio
              son los que se cobran al confirmar.
            </li>
            <li>
              <strong className="font-medium text-tinta">Mercado Pago</strong> (tarjeta, débito o dinero en cuenta): al
              confirmar te llevamos a pagar. Guardamos tus productos <strong className="font-medium text-tinta">1 hora</strong>{" "}
              para que completes el pago.
            </li>
            <li>
              <strong className="font-medium text-tinta">Transferencia bancaria:</strong> tiene un{" "}
              <strong className="font-medium text-tinta">10 % de descuento</strong>. Al confirmar te mostramos los datos
              de la cuenta. Guardamos tus productos <strong className="font-medium text-tinta">2 horas</strong>: transferí
              y tocá <strong className="font-medium text-tinta">«Ya transferí»</strong> en la página de tu pedido. Si no
              avisás en ese plazo, el pedido se cancela. Hacé una transferencia por cada pedido.
            </li>
            <li>
              <strong className="font-medium text-tinta">Ofertas:</strong> un producto en oferta tiene el mismo precio con
              cualquier medio de pago; el descuento por transferencia no se suma a la oferta.
            </li>
            <li>
              <strong className="font-medium text-tinta">Envíos:</strong> por zona, con el costo que ves antes de pagar, o{" "}
              <strong className="font-medium text-tinta">retiro en persona</strong> en Río Cuarto (a coordinar por
              WhatsApp).
            </li>
            <li>Cuando se confirma el pago, te avisamos por mail y preparamos tu pedido.</li>
          </ul>
        </Seccion>

        <Seccion id="devoluciones" titulo="Arrepentimiento y devoluciones">
          <p>
            Podés arrepentirte de la compra dentro de los <strong className="font-medium text-tinta">10 días corridos</strong>{" "}
            desde que recibís el producto, sin explicar el motivo y sin costo: los gastos de devolución los paga Veluá.
            Usá el{" "}
            <Link to="/arrepentimiento" className={claseEnlace}>
              Botón de arrepentimiento
            </Link>{" "}
            (no hace falta registrarte) y te respondemos con un número de solicitud. Te devolvemos el dinero por el mismo
            medio con el que pagaste.
          </p>
          <p>Si un producto llegó dañado o no es el que pediste, escribinos y lo resolvemos.</p>
        </Seccion>

        <Seccion titulo="Reclamos">
          <p>
            Esta compra se rige por la ley argentina. Si tenés un reclamo que no resolvimos, podés presentarlo en{" "}
            <a href={DEFENSA_CONSUMIDOR.url} target="_blank" rel="noopener noreferrer" className={claseEnlace}>
              Defensa de las y los Consumidores
            </a>{" "}
            o ante los tribunales de tu domicilio.
          </p>
        </Seccion>

        <Seccion id="privacidad" titulo="Privacidad">
          <p>
            <strong className="font-medium text-tinta">Qué datos pedimos y para qué.</strong> Para tu pedido: nombre,
            mail y teléfono (obligatorios, sin ellos no podemos tomarlo), DNI (opcional) y, si es con envío, la dirección.
            Los usamos solo para preparar y entregar tu pedido, avisarte cómo va y emitir la factura.{" "}
            <strong className="font-medium text-tinta">No los vendemos.</strong> Si lo aceptás en el aviso de privacidad,
            cuando se aprueba el pago de una compra hecha en la tienda le avisamos a{" "}
            <strong className="font-medium text-tinta">Meta</strong> (Facebook e Instagram) que hubo una compra, con el
            importe, tu mail convertido en un código (hash), que no viaja legible y que Meta usa para reconocer tu cuenta, y el tipo de navegador y
            dispositivo que usás, para medir nuestros anuncios. Meta puede relacionar esa compra con tu cuenta de
            Facebook o Instagram, según su propia política de privacidad. Meta no recibe tu nombre, teléfono, DNI,
            dirección ni qué productos compraste. Si no lo aceptás, no le enviamos nada y comprás igual. Podés cambiar tu
            elección cuando quieras desde «Preferencias de privacidad», al pie de la página: el cambio vale para las
            compras siguientes, y lo que ya se envió de compras anteriores no se puede retirar de Meta desde la tienda.
            No hay cuentas de cliente: el carrito y tu elección del aviso de privacidad quedan guardados solo en tu
            navegador.
          </p>
          <p>
            <strong className="font-medium text-tinta">Quién más los recibe.</strong> Lo necesario para cumplir con
            tu pedido: <strong className="font-medium text-tinta">Mercado Pago</strong>, si pagás por ahí;{" "}
            <strong className="font-medium text-tinta">la empresa de envíos</strong>, tu nombre y dirección; y los{" "}
            <strong className="font-medium text-tinta">proveedores técnicos</strong> que alojan la tienda y envían los
            mails (<strong className="font-medium text-tinta">Railway, Vercel y Resend</strong>).{" "}
            Y, solo si lo aceptaste, <strong className="font-medium text-tinta">Meta Platforms, Inc.</strong>, con sede
            en Estados Unidos, para medir los anuncios, como se explica arriba.
          </p>
          <p>
            <strong className="font-medium text-tinta">Cuánto los guardamos.</strong> Mientras haga falta para tu pedido y
            lo que exijan las normas fiscales.
          </p>
          <p>
            <strong className="font-medium text-tinta">Tus derechos.</strong> Podés pedirnos ver tus datos, corregirlos o
            borrarlos escribiendo a{" "}
            <a href="mailto:veluanature@gmail.com" className={claseEnlace}>
              veluanature@gmail.com
            </a>
            . Respondemos los pedidos de acceso dentro de los 10 días corridos y los de corrección o supresión dentro de
            los 5 días hábiles (Ley 25.326).
          </p>
          <p>
            La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene
            la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos
            por incumplimiento de las normas vigentes en materia de protección de datos personales.
          </p>
        </Seccion>
      </article>
    </>
  );
}
