import { ErrorApi } from "@/lib/apiFetch";
import { formatearDiaMes } from "@/lib/fechas";
import type {
  AvisoCotizacion,
  CodigoError,
  ContextoError,
  EstadoPago,
  EstadoPedido,
  MotivoAviso,
  ProvinciaCorreo,
  EntregaPanel,
  EventoPedido,
  MedioPago,
  MedioPagoPanel,
  MetodoEntrega,
} from "@/types";

type Enlace = { ruta: string; texto: string };

/** Enlace del panel. `soloAdmin` lo esconde al operador; el permiso real lo valida la API. */
export type EnlaceAdmin = Enlace & { soloAdmin?: boolean };

/** Columna de ayuda del pie de la tienda. */
export const ENLACES_AYUDA: readonly Enlace[] = [
  { ruta: "/la-marca", texto: "La marca" },
  { ruta: "/informacion#devoluciones", texto: "Devoluciones" },
];

/**
 * Botón de arrepentimiento (Disposición 954/2025): va primero en los enlaces
 * legales del pie.
 */
export const ENLACE_ARREPENTIMIENTO: Enlace = { ruta: "/arrepentimiento", texto: "Botón de arrepentimiento" };

/**
 * Enlaces legales del pie. El botón de arrepentimiento es obligatorio y va
 * primero, a la vista desde cualquier página.
 */
export const ENLACES_LEGALES: readonly Enlace[] = [
  ENLACE_ARREPENTIMIENTO,
  { ruta: "/informacion", texto: "Términos y condiciones" },
  { ruta: "/informacion#privacidad", texto: "Política de privacidad" },
];

/** Navegación del panel. */
export const ENLACES_ADMIN: readonly EnlaceAdmin[] = [
  { ruta: "/admin", texto: "Pedidos" },
  { ruta: "/admin/ventas/nueva", texto: "Nueva venta", soloAdmin: true },
  { ruta: "/admin/productos", texto: "Productos" },
  { ruta: "/admin/categorias", texto: "Categorías" },
  { ruta: "/admin/mi-cuenta", texto: "Mi cuenta" },
];

/** Enlaces fijos del menú de la tienda, después de las colecciones. */
export const ENLACES_MENU_TIENDA: readonly Enlace[] = [
  { ruta: "/la-marca", texto: "La marca" },
];

/**
 * Promesas de la franja superior. Son de la marca y no cambian con la
 * configuración comercial (las ofertas van aparte, en OFERTAS_TIENDA).
 */
export const PROMESAS_TIENDA: readonly string[] = [
  "Cosmética natural",
  "Ingredientes naturales",
  "Hecho a mano en Río Cuarto",
];

/**
 * Ofertas de la franja de arriba de todo (pedido de la dueña, 28/12/2026).
 *
 * **Texto fijo que copia la configuración de velua-api:** `DESCUENTO_TRANSFERENCIA`
 * y `DESCUENTO_EFECTIVO`, en Railway, las dos en 10 (verificado en producción el
 * 28/12: −$ 944,50 sobre $ 9.445). Si cambia una de esas variables, se cambia esto
 * en el mismo momento: una oferta publicada obliga a cumplirla, y la tienda no puede
 * anunciar un porcentaje que el servidor no cobra. Backlog: que la API exponga los
 * porcentajes y la franja los lea (así no hay dos lugares que mantener).
 *
 * **La condición va en el texto:** el descuento por medio de pago se calcula solo
 * sobre lo que no está en oferta (velua-api, `services/cotizador.js`, decidido con la
 * dueña). Sin esa línea, la franja promete más de lo que el servidor cobra.
 * El espacio entre el número y el % es duro, para que no se corte la línea ahí.
 */
export const OFERTAS_TIENDA: readonly string[] = [
  "10\u00a0% OFF pagando por transferencia",
  "10\u00a0% OFF en efectivo comprando en persona",
  "No se suma a los productos en oferta",
];

/** Cuenta de Instagram de la marca. El handle lleva punto. */
export const INSTAGRAM = {
  handle: "@velua.nature",
  url: "https://www.instagram.com/velua.nature/",
} as const;

/** Créditos del desarrollo, al pie de la tienda. */
export const CREDITOS_DESARROLLO = [
  { nombre: "Dante Patroni", url: "https://www.linkedin.com/in/dantepatroni-dev/" },
  { nombre: "Koda Logics", url: "https://kodalogics.com/" },
] as const;

/**
 * Número de WhatsApp de la marca, desde VITE_WHATSAPP. Vacío mientras no esté
 * configurado: en ese caso los enlaces a WhatsApp no se muestran.
 */
export const WHATSAPP_NUMERO = import.meta.env.VITE_WHATSAPP ?? "";

/**
 * Enlace obligatorio a la Ventanilla Federal de reclamos (Resolución 274/2021
 * de la Secretaría de Comercio Interior). El texto es el que exige la norma y
 * no se modifica. La URL es la que indica la página oficial del trámite en
 * argentina.gob.ar, y vive solo acá: si el organismo la cambia, se toca este
 * lugar.
 */
export const DEFENSA_CONSUMIDOR = {
  texto: "Defensa de las y los Consumidores. Para reclamos. Ingrese aquí",
  url: "https://autogestion.produccion.gob.ar/consumidores",
} as const;

/**
 * Data Fiscal de ARCA (Formulario 960), obligatorio para vender online. La
 * imagen se sirve desde el propio sitio: el código original de ARCA la pide por
 * `http` y el navegador la bloquea en una página `https` (contenido mixto). Las
 * dos comas finales de la URL son parte del código y no se sacan. El parámetro
 * `qr` no es secreto: identifica el Data Fiscal de la tienda y es público a
 * propósito.
 */
export const DATA_FISCAL = {
  url: "https://qr.afip.gob.ar/?qr=BdlWUM5ko53WPnBwNFHFog,,",
  imagen: "/data-fiscal.jpg",
  alt: "Data Fiscal (ARCA)",
} as const;

/** Cómo se nombra un producto en un aviso cuando la API no manda el nombre. */
const nombreEnAviso = ({ producto }: AvisoCotizacion): string => producto?.trim() || "Un producto";

/**
 * Mensajes de los avisos que devuelve `/cotizar`, uno por motivo. Está tipado
 * como Record sobre el enum generado del contrato: si la API suma un motivo y
 * falta acá, la compilación rompe. La API no manda textos, solo el motivo y los
 * datos para armarlo. El carrito es una canastita, por eso "tu canasta".
 */
export const MENSAJES_AVISO: Record<MotivoAviso, (aviso: AvisoCotizacion) => string> = {
  VARIANTE_INEXISTENTE: () => "Uno de los productos de tu canasta ya no existe. Lo quitamos.",
  VARIANTE_INACTIVA: (aviso) =>
    `${nombreEnAviso(aviso)} ya no está disponible. Lo quitamos de tu canasta.`,
  PRODUCTO_INACTIVO: (aviso) =>
    `${nombreEnAviso(aviso)} ya no está disponible. Lo quitamos de tu canasta.`,
  CATEGORIA_INACTIVA: (aviso) =>
    `${nombreEnAviso(aviso)} ya no está disponible. Lo quitamos de tu canasta.`,
  PROXIMAMENTE: (aviso) => {
    const fecha = formatearDiaMes(aviso.disponibleDesde);

    return fecha
      ? `${nombreEnAviso(aviso)} sale el ${fecha}. Lo quitamos de tu canasta.`
      : `${nombreEnAviso(aviso)} todavía no salió a la venta. Lo quitamos de tu canasta.`;
  },
  SIN_STOCK: (aviso) => `${nombreEnAviso(aviso)} se quedó sin stock. Lo quitamos de tu canasta.`,
  AJUSTADO_POR_STOCK: (aviso) => {
    const { disponible } = aviso;

    if (disponible === undefined) {
      return `Ajustamos la cantidad de ${nombreEnAviso(aviso)} al stock que tenemos.`;
    }

    return disponible === 1
      ? `Nos queda 1 unidad de ${nombreEnAviso(aviso)}. Ajustamos la cantidad.`
      : `Nos quedan ${disponible} unidades de ${nombreEnAviso(aviso)}. Ajustamos la cantidad.`;
  },
  AJUSTADO_POR_TOPE: (aviso) =>
    aviso.maximo === undefined
      ? `Ajustamos la cantidad de ${nombreEnAviso(aviso)} al máximo por compra.`
      : `Podés llevar hasta ${aviso.maximo} de ${nombreEnAviso(aviso)} por compra. Ajustamos la cantidad.`,
  // Sets (H8). A la tienda no le llegan SET_SIN_ELECCION ni COMPONENTE_NO_DISPONIBLE
  // (sale VARIANTE_INACTIVA o ELECCION_INVALIDA), pero el Record exige un texto.
  SET_SIN_ELECCION: (aviso) =>
    `Falta elegir qué lleva ${nombreEnAviso(aviso)}. Lo quitamos de tu canasta.`,
  ELECCION_INVALIDA: (aviso) =>
    `Cambió lo que se puede elegir en ${nombreEnAviso(aviso)}. Volvé a armarlo.`,
  COMPONENTE_NO_DISPONIBLE: (aviso) =>
    `Cambió lo que se puede elegir en ${nombreEnAviso(aviso)}. Volvé a armarlo.`,
};

/**
 * Avisos de la cotización de una venta del panel. Le hablan a la dueña, no a la
 * clienta, y no dicen "lo quitamos": en el panel la API no corrige la venta, así
 * que hay que arreglarla antes de registrar. La cotización del panel sí trae el
 * motivo real y el nombre del producto.
 */
export const MENSAJES_AVISO_VENTA: Record<MotivoAviso, (aviso: AvisoCotizacion) => string> = {
  VARIANTE_INEXISTENTE: () => "Una de las variantes elegidas ya no existe. Quitala de la venta.",
  VARIANTE_INACTIVA: (aviso) =>
    `${nombreEnAviso(aviso)}: esa variante está desactivada. Quitala de la venta.`,
  PRODUCTO_INACTIVO: (aviso) =>
    `${nombreEnAviso(aviso)} está despublicado. Quitalo de la venta.`,
  CATEGORIA_INACTIVA: (aviso) =>
    `${nombreEnAviso(aviso)} está en una colección desactivada. Quitalo de la venta.`,
  PROXIMAMENTE: (aviso) => {
    const fecha = formatearDiaMes(aviso.disponibleDesde);

    return fecha
      ? `${nombreEnAviso(aviso)} sale el ${fecha}: todavía no se puede vender. Quitalo de la venta.`
      : `${nombreEnAviso(aviso)} todavía no salió a la venta. Quitalo de la venta.`;
  },
  SIN_STOCK: (aviso) => `${nombreEnAviso(aviso)} no tiene stock. Quitalo de la venta.`,
  AJUSTADO_POR_STOCK: (aviso) =>
    aviso.disponible === undefined
      ? `No alcanza el stock de ${nombreEnAviso(aviso)}. Bajá la cantidad.`
      : `De ${nombreEnAviso(aviso)} hay ${aviso.disponible} en stock. Bajá la cantidad.`,
  AJUSTADO_POR_TOPE: (aviso) =>
    aviso.maximo === undefined
      ? `${nombreEnAviso(aviso)} supera el máximo por venta. Bajá la cantidad.`
      : `De ${nombreEnAviso(aviso)} se pueden vender hasta ${aviso.maximo} por venta. Bajá la cantidad.`,
  // Sets (H8): la venta en persona con sets todavía no está en el panel, pero el
  // Record exige un texto para cada motivo.
  SET_SIN_ELECCION: (aviso) =>
    `${nombreEnAviso(aviso)} es un set: falta elegir qué lleva. Quitalo de la venta.`,
  ELECCION_INVALIDA: (aviso) =>
    `${nombreEnAviso(aviso)}: lo elegido no corresponde a la configuración del set. Quitalo de la venta.`,
  COMPONENTE_NO_DISPONIBLE: (aviso) =>
    `${nombreEnAviso(aviso)}: algo de lo elegido hoy no se vende. Quitalo de la venta.`,
};

/**
 * Dominios a los que se puede mandar a la clienta a pagar. El link viene de
 * nuestra API, pero antes de redirigir se comprueba que sea https y de Mercado
 * Pago: la redirección saca a la clienta del sitio y no debe poder apuntar a
 * cualquier lado.
 */
export const DOMINIOS_MERCADO_PAGO: readonly string[] = ["mercadopago.com.ar", "mercadopago.com"];

/**
 * Qué se le dice a la clienta según el estado del pago del pedido. Es un
 * Record sobre el enum generado: si la API suma un estado y falta acá, la
 * compilación rompe.
 */
export const TEXTOS_ESTADO_PAGO: Record<EstadoPago, { titulo: string; detalle: string }> = {
  pendiente: {
    titulo: "Estamos esperando tu pago",
    detalle:
      "Cuando Mercado Pago nos avise, vas a ver acá la confirmación. Si ya pagaste, puede tardar unos minutos.",
  },
  aprobado: {
    titulo: "¡Recibimos tu pago!",
    detalle: "Ya estamos preparando tu pedido. Te escribimos con novedades.",
  },
  rechazado: {
    titulo: "El pago no fue aprobado",
    detalle: "Podés intentar de nuevo mientras sigamos guardando tus productos.",
  },
  devuelto: {
    titulo: "Devolvimos tu pago",
    detalle: "Si tenés dudas, escribinos por WhatsApp.",
  },
  cancelado: {
    titulo: "El pedido fue cancelado",
    detalle: "Si querés, podés armar uno nuevo desde el carrito.",
  },
};

/**
 * Qué se le dice a la clienta de un pedido por transferencia con el pago
 * pendiente. Textos provisorios hasta que la dueña defina los finales (t12).
 * `informado` nunca habla de pago confirmado: avisar no es que la dueña haya
 * verificado el dinero.
 */
export const TEXTOS_TRANSFERENCIA = {
  pendiente: {
    titulo: "Falta tu transferencia",
    detalle: "Transferí con los datos de abajo. Después tocá “Ya transferí” para que lo sepamos.",
  },
  informado: {
    titulo: "Avisaste que transferiste",
    detalle: "Vamos a revisar el banco y te confirmamos. Mientras tanto, guardamos tus productos.",
  },
  sinDatos: {
    titulo: "Estamos esperando tu transferencia",
    detalle: "Ahora no podemos mostrarte los datos para transferir. Escribinos por WhatsApp con tu número de pedido.",
  },
} as const;

/**
 * Lo que se le dice a la clienta cuando el pedido sigue pendiente pero la
 * reserva ya venció: los productos dejaron de estar apartados y no se puede
 * pagar. El mismo texto que el código PEDIDO_VENCIDO de la API.
 */
export const TEXTO_PEDIDO_VENCIDO = {
  titulo: "Tu pedido venció",
  detalle: "Pasó el tiempo en que guardamos tus productos. Podés armarlo de nuevo desde el catálogo.",
} as const;

/** Cómo se nombra cada estado del pedido (el envío), también tipado sobre el enum generado. */
export const ETIQUETAS_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  nuevo: "Recibido",
  en_preparacion: "En preparación",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/**
 * Etiqueta corta de cada estado de pago, para el panel. La tienda usa
 * TEXTOS_ESTADO_PAGO, que le habla a la clienta.
 */
export const ETIQUETAS_ESTADO_PAGO: Record<EstadoPago, string> = {
  pendiente: "Pendiente",
  aprobado: "Pagado",
  rechazado: "Rechazado",
  cancelado: "Cancelado",
  devuelto: "Devuelto",
};

/**
 * Cómo se nombra cada medio de pago. `efectivo` es de las ventas del panel; el
 * contrato ya lo lista, así que TypeScript marca el que falte.
 */
export const ETIQUETAS_MEDIO_PAGO: Record<MedioPago, string> = {
  mercadopago: "Mercado Pago",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
};

/**
 * Cómo se nombra cada método de entrega. `en_mano` es de las ventas del panel;
 * el contrato ya lo lista, así que TypeScript marca el que falte.
 */
export const ETIQUETAS_ENTREGA: Record<MetodoEntrega, string> = {
  envio: "Envío",
  retiro: "Retiro",
  en_mano: "En mano",
};

/**
 * Recordatorio fijo de "Confirmar pago recibido": la regla de
 * ops/transferencia-tras-cancelacion.md de velua-api, a la vista donde la
 * dueña decide. No cambia con el pedido.
 */
export const RECORDATORIO_CONFIRMAR_PAGO =
  "Antes de confirmar: mirá la transferencia en el banco, no en una captura. Si el número de operación está en tu lista de transferencias devueltas, no confirmes. Si la cuenta no es de la clienta, preguntale de quién es.";

/** Medios de cobro de una venta del panel, en el orden en que se ofrecen. */
export const MEDIOS_VENTA: readonly MedioPagoPanel[] = ["efectivo", "transferencia"];

/** Cómo se entrega una venta del panel, en el orden en que se ofrecen. */
export const ENTREGAS_VENTA: readonly EntregaPanel[] = ["en_mano", "retiro", "envio"];

/** Qué dice cada medio de cobro al elegirlo en "Registrar venta". */
export const TEXTOS_MEDIO_VENTA: Record<MedioPagoPanel, { titulo: string; detalle: string }> = {
  efectivo: {
    titulo: "Efectivo",
    detalle: "Se cobra en mano. Si ya cobraste, marcalo abajo y el pago queda aprobado.",
  },
  transferencia: {
    titulo: "Transferencia",
    detalle: "Queda pendiente hasta que confirmes la transferencia desde el pedido.",
  },
};

/**
 * Desde dónde se hizo cada cambio del historial del pedido. Es el origen, no
 * quién: el evento trae el id del usuario, no su nombre.
 */
export const ETIQUETAS_ORIGEN_EVENTO: Record<EventoPedido["origen"], string> = {
  checkout: "Checkout",
  webhook: "Mercado Pago",
  job: "Automático",
  panel: "Panel",
  cliente: "Clienta",
};

/** Qué parte del pedido cambió en cada evento del historial. */
export const ETIQUETAS_CAMPO_EVENTO: Record<EventoPedido["campo"], string> = {
  pago: "Pago",
  preparacion: "Preparación",
  aviso: "Aviso",
};

/**
 * Lo que dice la ficha cuando el carrito ya tiene el máximo de productos
 * distintos que acepta la API y la clienta quiere sumar uno más.
 */
export const MENSAJE_CARRITO_LLENO =
  "Tu carrito ya tiene el máximo de productos distintos. Finalizá la compra o quitá alguno para seguir.";

/**
 * Cuando no se pudo cotizar (sin conexión, error de la API o demasiados
 * pedidos). El carrito queda como estaba: lo que se ve puede no estar al día.
 */
export const MENSAJE_CARRITO_NO_ACTUALIZADO =
  "No pudimos actualizar tu carrito. Lo que ves puede no estar al día: probá de nuevo en unos minutos.";

/**
 * Provincias del envío por Correo: la letra que usa el Correo y el nombre que se
 * muestra. No existen I, O ni Ñ. Viaja la letra; el nombre es solo para mostrar.
 */
export const PROVINCIAS_CORREO: readonly { codigo: ProvinciaCorreo; nombre: string }[] = [
  { codigo: "A", nombre: "Salta" },
  { codigo: "B", nombre: "Buenos Aires" },
  { codigo: "C", nombre: "CABA" },
  { codigo: "D", nombre: "San Luis" },
  { codigo: "E", nombre: "Entre Ríos" },
  { codigo: "F", nombre: "La Rioja" },
  { codigo: "G", nombre: "Santiago del Estero" },
  { codigo: "H", nombre: "Chaco" },
  { codigo: "J", nombre: "San Juan" },
  { codigo: "K", nombre: "Catamarca" },
  { codigo: "L", nombre: "La Pampa" },
  { codigo: "M", nombre: "Mendoza" },
  { codigo: "N", nombre: "Misiones" },
  { codigo: "P", nombre: "Formosa" },
  { codigo: "Q", nombre: "Neuquén" },
  { codigo: "R", nombre: "Río Negro" },
  { codigo: "S", nombre: "Santa Fe" },
  { codigo: "T", nombre: "Tucumán" },
  { codigo: "U", nombre: "Chubut" },
  { codigo: "V", nombre: "Tierra del Fuego" },
  { codigo: "W", nombre: "Corrientes" },
  { codigo: "X", nombre: "Córdoba" },
  { codigo: "Y", nombre: "Jujuy" },
  { codigo: "Z", nombre: "Santa Cruz" },
];

/** Motivos con mensaje propio de ENVIO_NO_DISPONIBLE (`details.motivo`) al cotizar un envío por Correo. */
export type MotivoEnvio =
  | "DESHABILITADO"
  | "CORREO_NO_DISPONIBLE"
  | "SIN_TARIFA"
  | "PESO_INVALIDO"
  | "NO_ENTRA"
  | "EXCEDE_LIMITES"
  | "SUCURSAL_INVALIDA";

const MENSAJE_ENVIO_SIN_COTIZAR =
  "No pudimos cotizar el envío por Correo en este momento. Podés elegir Retiro o escribirnos por WhatsApp.";
const MENSAJE_ENVIO_NO_ENVIABLE =
  "Este pedido no se puede enviar por Correo desde la tienda. Escribinos por WhatsApp y lo coordinamos.";

/** Mensaje de cada motivo de ENVIO_NO_DISPONIBLE. Para un motivo desconocido rige MENSAJE_ENVIO_SIN_COTIZAR. */
export const MENSAJES_ENVIO_NO_DISPONIBLE: Record<MotivoEnvio, string> = {
  DESHABILITADO: MENSAJE_ENVIO_SIN_COTIZAR,
  CORREO_NO_DISPONIBLE: MENSAJE_ENVIO_SIN_COTIZAR,
  SIN_TARIFA: MENSAJE_ENVIO_SIN_COTIZAR,
  PESO_INVALIDO: MENSAJE_ENVIO_NO_ENVIABLE,
  NO_ENTRA: MENSAJE_ENVIO_NO_ENVIABLE,
  EXCEDE_LIMITES: MENSAJE_ENVIO_NO_ENVIABLE,
  SUCURSAL_INVALIDA: "Esa sucursal ya no está disponible. Elegí otra.",
};

/**
 * @description Mensaje para un ENVIO_NO_DISPONIBLE según su `details.motivo`.
 * Nunca muestra el texto de la API ni el motivo crudo: un motivo desconocido o
 * ausente dice lo mismo que no poder cotizar.
 * @param motivo Valor de `details.motivo`, si vino.
 * @returns El texto para mostrar.
 */
export const mensajeEnvioNoDisponible = (motivo?: string): string =>
  motivo && Object.hasOwn(MENSAJES_ENVIO_NO_DISPONIBLE, motivo)
    ? MENSAJES_ENVIO_NO_DISPONIBLE[motivo as MotivoEnvio]
    : MENSAJE_ENVIO_SIN_COTIZAR;

/** Mensaje para un código que el frontend todavía no contempla. */
export const MENSAJE_ERROR_POR_DEFECTO =
  "Algo salió mal. Probá de nuevo en unos minutos.";

type DiccionarioErrores = Partial<Record<CodigoError, string>>;

/**
 * Ayuda del login mientras no exista la recuperación por mail (t42). Nombra un
 * rol y no una persona: el login es público, y un nombre facilita el engaño.
 */
export const AYUDA_OLVIDE_CONTRASENA =
  "Pedile al administrador del panel que la restablezca. Después, cambiala desde Mi cuenta.";

/**
 * Mensajes legibles por código de dominio, agrupados por contexto. El mismo
 * código dice cosas distintas según dónde aparece.
 *
 * `general` está tipado como Record completo: si se agrega un código a
 * CodigoError y falta acá, la compilación rompe. Los demás contextos solo
 * sobrescriben lo que necesitan decir distinto.
 */
export const MENSAJES_ERROR: { general: Record<CodigoError, string> } & Record<
  Exclude<ContextoError, "general">,
  DiccionarioErrores
> = {
  general: {
    DATOS_INVALIDOS: "Revisá los datos marcados.",
    JSON_INVALIDO:
      "No pudimos procesar la información enviada. Probá de nuevo.",
    CUERPO_DEMASIADO_GRANDE: "La información enviada es demasiado grande.",
    NO_ENCONTRADO: "No encontramos lo que buscabas.",
    NO_AUTORIZADO: "Tenés que iniciar sesión para continuar.",
    TOKEN_INVALIDO: "Tu sesión no es válida. Iniciá sesión de nuevo.",
    TOKEN_EXPIRADO: "Tu sesión venció. Iniciá sesión de nuevo.",
    SESION_REVOCADA: "Tu sesión se cerró porque se cambió la contraseña. Ingresá de nuevo.",
    CONTRASENA_ACTUAL_INCORRECTA: "La contraseña actual no es correcta.",
    CREDENCIALES_INVALIDAS: "El mail o la contraseña no son correctos.",
    USUARIO_INACTIVO: "Este usuario está desactivado.",
    SIN_PERMISO: "No tenés permiso para hacer esto.",
    CONFLICTO_DE_DATOS: "Ya existe un registro con esos datos.",
    LIMITE_SUPERADO:
      "Hiciste demasiados intentos. Esperá unos minutos y volvé a probar.",
    ENVIO_NO_DISPONIBLE:
      "No pudimos cotizar el envío por Correo en este momento. Podés elegir Retiro o escribirnos por WhatsApp.",
    TRANSICION_INVALIDA: "Ese cambio de estado no está permitido.",
    CATEGORIA_PADRE_INVALIDA: "Esa ubicación no es válida para la categoría.",
    CATEGORIA_CON_HIJAS: "La categoría agrupa otras y no se puede mover.",
    CATEGORIA_CON_PRODUCTOS:
      "La categoría tiene productos y no puede agrupar otras.",
    PRODUCTO_CON_VENTAS: "El producto tiene ventas y no se puede borrar.",
    PAGO_NO_APROBADO: "El pago no fue aprobado.",
    CARRITO_DESACTUALIZADO: "Tu carrito cambió. Revisalo antes de continuar.",
    CARRITO_SIN_ITEMS_VALIDOS:
      "Ninguno de los productos de tu carrito está disponible.",
    STOCK_INSUFICIENTE: "No hay stock suficiente.",
    TOTAL_CAMBIO: "El total cambió desde la última vez que lo viste. Revisalo antes de pagar.",
    CLAVE_REUTILIZADA:
      "Esa operación ya se había enviado con otros datos. Revisá si quedó registrada antes de repetirla.",
    ZONA_INVALIDA: "No pudimos reconocer la zona de envío. Revisala y probá de nuevo.",
    PEDIDO_NO_PAGABLE: "Este pedido no se puede pagar desde acá. Si tenés dudas, escribinos por WhatsApp.",
    PEDIDO_VENCIDO: "Tu pedido venció: pasó el tiempo en que guardamos tus productos. Podés armarlo de nuevo desde el catálogo.",
    PEDIDO_YA_PAGADO: "Tu pago ya está acreditado.",
    PAGO_EN_PROCESO:
      "Tenés un pago en proceso. Si querés pagar de otra forma, escribinos por WhatsApp.",
    PEDIDO_EN_REVISION: "Estamos revisando tu pedido y te vamos a escribir.",
    PROCESADOR_NO_DISPONIBLE:
      "No pudimos conectar con Mercado Pago, probá en unos minutos.",
    PROCESADOR_NO_CONFIGURADO:
      "El pago online no está disponible por ahora. Escribinos por WhatsApp.",
    MEDIO_PAGO_NO_DISPONIBLE:
      "Ese medio de pago no está disponible por ahora. Elegí otro o escribinos por WhatsApp.",
    ORIGEN_NO_PERMITIDO: "No pudimos completar la operación. Probá recargando la página.",
    ERROR_INTERNO: "Tuvimos un problema de nuestro lado. Probá de nuevo en unos minutos.",
    SEGUIMIENTO_REQUERIDO: "Falta cargar el código de seguimiento del envío.",
    PEDIDO_PAGADO: "Este pedido ya está pagado. Para cancelarlo, primero hay que devolver el pago.",
    PEDIDO_INCONSISTENTE:
      "El pedido está mal guardado: no se puede preparar, despachar, entregar ni cancelar hasta revisarlo. Avisale a Dante con el número de pedido.",
    COMPROBANTE_INFORMADO: "La clienta avisó que transfirió. Revisá el banco y confirmá que el dinero no llegó antes de cancelar.",
    PAGO_EN_CURSO: "Este pedido tiene un link de Mercado Pago y no se cancela a mano. Si no se paga, el sistema lo cancela al vencer, después de consultar a Mercado Pago.",
    SIN_VARIANTES: "El producto necesita al menos una variante.",
    ULTIMA_VARIANTE_ACTIVA:
      "No podés desactivar la última variante activa del producto.",
    LIMITE_IMAGENES: "El producto ya tiene el máximo de imágenes permitido.",
    ARCHIVO_REQUERIDO: "Elegí un archivo para subir.",
    TIPO_ARCHIVO_INVALIDO: "La imagen tiene que ser JPG, PNG o WebP.",
    ARCHIVO_DEMASIADO_GRANDE: "La imagen supera los 5 MB.",
    ERROR_AL_SUBIR: "No pudimos subir la imagen. Probá de nuevo.",
    OPERACION_YA_USADA: "Ese número de operación ya lo usan otros pedidos.",
    REVISION_DE_PAGO_PENDIENTE:
      "Hay un pago en revisión: hasta que un administrador lo resuelva, el pedido no avanza.",
    CONFLICTO_REINTENTABLE: "Dos cambios chocaron al mismo tiempo. Volvé a intentar.",
    GRUPO_CAMBIO: "Los pedidos de esa transferencia cambiaron. Revisá de nuevo antes de confirmar.",
    ERROR_DE_RED:
      "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.",
    ERROR_DESCONOCIDO: MENSAJE_ERROR_POR_DEFECTO,
  },
  tienda: {
    NO_ENCONTRADO:
      "No encontramos lo que buscabas. Puede que ya no esté disponible.",
  },
  ficha: {
    STOCK_INSUFICIENTE: "Nos quedan menos unidades de las que pediste.",
  },
  checkout: {
    STOCK_INSUFICIENTE: "Alguien se adelantó. Revisá tu carrito antes de pagar.",
    MEDIO_PAGO_NO_DISPONIBLE:
      "Ese medio de pago dejó de estar disponible. Revisá las opciones y elegí otro para continuar.",
  },
  login: {
    DATOS_INVALIDOS: "Completá el mail y la contraseña.",
    LIMITE_SUPERADO:
      "Demasiados intentos de ingreso. Esperá unos minutos y volvé a probar.",
    NO_AUTORIZADO: "Tu sesión terminó. Ingresá de nuevo.",
    TOKEN_INVALIDO: "Tu sesión terminó. Ingresá de nuevo.",
    TOKEN_EXPIRADO: "Tu sesión venció. Ingresá de nuevo.",
    SESION_REVOCADA: "Tu sesión se cerró porque se cambió la contraseña. Ingresá de nuevo.",
  },
  panel: {
    CONFLICTO_DE_DATOS: "Ese slug ya está en uso. Elegí otro.",
    NO_ENCONTRADO: "Ese registro ya no existe. Puede que lo hayan eliminado.",
    CATEGORIA_PADRE_INVALIDA:
      "Esa colección no puede ir ahí. Solo se puede poner dentro de una categoría del primer nivel.",
    CATEGORIA_CON_HIJAS:
      "Esta categoría agrupa otras colecciones, así que tiene que quedar en el primer nivel.",
    CATEGORIA_CON_PRODUCTOS:
      "Esa categoría tiene productos, así que no puede agrupar colecciones. Mové sus productos a otra antes.",
    PRODUCTO_CON_VENTAS:
      "Este producto ya se vendió, así que no se puede borrar. Despublicalo para que no aparezca en la tienda.",
    // La tienda le habla a la clienta con estos códigos; en el panel, a la dueña.
    PEDIDO_NO_PAGABLE:
      "Este pedido ya no admite ese cambio en el pago: puede que ya esté cobrado o cancelado, o que el pago se haya devuelto. Recargá la página para ver su estado.",
    PEDIDO_YA_PAGADO: "El pago de este pedido ya está confirmado.",
    // Venta en persona: registrar el cobro y cambiar el medio de pago.
    TOTAL_CAMBIO: "El total del pedido cambió desde que lo viste. Revisalo y volvé a confirmar el cobro.",
    COMPROBANTE_INFORMADO:
      "La compradora avisó que transfirió. Revisá el banco y confirmá que el dinero no llegó antes de cambiar el medio.",
    MEDIO_PAGO_NO_DISPONIBLE: "Ese medio de cobro no está disponible por ahora.",
  },

  // "Ya transferí": el aviso de una transferencia desde la página del pedido.
  aviso: {
    LIMITE_SUPERADO:
      "Recibimos muchos avisos desde tu conexión. Esperá unos minutos o escribinos por WhatsApp con tu número de pedido.",
    PEDIDO_VENCIDO:
      "Pasó el tiempo en que guardamos tus productos antes de que avisaras. Escribinos por WhatsApp con tu número de pedido.",
    PEDIDO_YA_PAGADO: "Ya confirmamos tu pago: no hace falta que avises.",
    PEDIDO_NO_PAGABLE: "Este pedido no admite el aviso de transferencia. Si tenés dudas, escribinos por WhatsApp.",
  },

  // "Registrar venta": la dueña cargando una venta hecha fuera de la tienda.
  venta: {
    STOCK_INSUFICIENTE:
      "No alcanza el stock de alguno de los productos. Tocá Volver a calcular el total para ver qué cambió.",
    TOTAL_CAMBIO:
      "El total cambió mientras cargabas la venta (precio, descuento o envío). Tocá Volver a calcular el total para ver el total nuevo.",
    CARRITO_DESACTUALIZADO:
      "Algún producto cambió de precio o de stock, o dejó de venderse. Tocá Volver a calcular el total para ver qué cambió.",
    CARRITO_SIN_ITEMS_VALIDOS: "Ninguno de los productos elegidos se puede vender.",
    MEDIO_PAGO_NO_DISPONIBLE: "Ese medio de cobro no está disponible por ahora. Elegí otro.",
    CLAVE_REUTILIZADA:
      "Esta venta ya se había enviado con otros datos. Mirá en Pedidos si quedó registrada; si no está, empezá una venta nueva.",
    ZONA_INVALIDA: "La zona de envío no es válida. Elegila de nuevo.",
    SIN_PERMISO: "Solo el administrador puede registrar ventas.",
  },

  // "Confirmar pago recibido": la dueña confirmando una transferencia con su número de operación.
  confirmacion: {
    DATOS_INVALIDOS: "Revisá el número de operación del comprobante.",
    OPERACION_YA_USADA:
      "Otros pedidos ya usan ese número de operación. Revisá la lista antes de confirmar.",
    REVISION_DE_PAGO_PENDIENTE:
      "Otro pedido de esa transferencia tiene un pago en revisión. Resolvelo desde ese pedido y volvé a confirmar.",
    CONFLICTO_REINTENTABLE:
      "Dos confirmaciones chocaron al mismo tiempo. No se guardó nada: volvé a confirmar.",
    PEDIDO_NO_PAGABLE:
      "Este pedido ya no admite cambios en el pago: no es por transferencia, está cancelado o el pago fue devuelto. Recargá la página para ver su estado.",
    // Entre que la dueña vio la lista y confirmó, el grupo no es el mismo: no se confirmó nada.
    GRUPO_CAMBIO: "El grupo cambió desde que lo viste: revisá de nuevo el banco.",
  },

  // Lo mismo, pero el número quedó libre: ya no lo usa ningún otro pedido y se confirma como siempre.
  confirmacionSinGrupo: {
    GRUPO_CAMBIO:
      "Ese número ya no lo usa ningún otro pedido. Revisá el banco y confirmá este pedido solo.",
  },

  arrepentimiento: {
    LIMITE_SUPERADO:
      "Recibimos muchas solicitudes desde tu conexión. Esperá unos minutos y volvé a probar.",
  },

  cuenta: {
    DATOS_INVALIDOS: "Revisá la contraseña nueva.",
    LIMITE_SUPERADO:
      "Hiciste demasiados intentos con la contraseña actual. Esperá 15 minutos y volvé a probar.",
  },
};

/**
 * @description Devuelve el mensaje legible para un código de dominio. Busca
 * primero en el contexto, después en `general`, y si el código no existe
 * devuelve el mensaje por defecto. Nunca devuelve el código crudo.
 * @param codigo Código recibido de la API. Puede ser uno que el frontend no conoce.
 * @param contexto Pantalla o flujo donde se muestra. Por defecto, `general`.
 * @returns El texto para mostrar al usuario.
 */
export const obtenerMensajeError = (
  codigo: string,
  contexto: ContextoError = "general",
): string => {
  return (
    buscarMensaje(MENSAJES_ERROR[contexto], codigo) ??
    buscarMensaje(MENSAJES_ERROR.general, codigo) ??
    MENSAJE_ERROR_POR_DEFECTO
  );
};

// hasOwn evita que un código como "constructor" devuelva algo del prototipo.
const buscarMensaje = (diccionario: DiccionarioErrores, codigo: string) =>
  Object.hasOwn(diccionario, codigo)
    ? diccionario[codigo as CodigoError]
    : undefined;

/**
 * @description Devuelve el mensaje legible para cualquier error capturado.
 * Solo los ErrorApi tienen código; el resto cae al mensaje por defecto.
 * @param error Lo que llegó al catch o al error boundary.
 * @param contexto Pantalla o flujo donde se muestra.
 * @returns El texto para mostrar al usuario.
 */
export const mensajeDeError = (
  error: unknown,
  contexto: ContextoError = "general",
): string =>
  error instanceof ErrorApi
    ? obtenerMensajeError(error.codigo, contexto)
    : MENSAJE_ERROR_POR_DEFECTO;
