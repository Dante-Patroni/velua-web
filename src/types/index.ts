import type { components, paths } from "./api.generated";

type Esquemas = components["schemas"];

// Alias de los tipos generados desde el OpenAPI. No se redefinen a mano.
export type Usuario = Esquemas["Usuario"];
export type RolUsuario = Usuario["rol"];
export type RespuestaError = Esquemas["Error"];

// Catálogo público
export type ProductoListado = Esquemas["ProductoListado"];
export type ProductoDetalle = Esquemas["ProductoDetalle"];
export type Categoria = Esquemas["Categoria"];
export type Variante = Esquemas["Variante"];
export type ParteSetPublica = Esquemas["ParteSetPublica"];
export type OpcionSetPublica = Esquemas["OpcionSetPublica"];
export type Imagen = Esquemas["Imagen"];
export type Meta = Esquemas["Meta"];

// Carrito y cotización
export type Cotizacion = Esquemas["Cotizacion"];
export type CotizacionEntrada = Esquemas["CotizacionEntrada"];
export type ItemCotizado = Esquemas["ItemCotizado"];
export type EleccionesSet = Esquemas["EleccionesSet"];
export type EleccionSet = EleccionesSet[number];
export type ComponentePedido = Esquemas["ComponentePedido"];
export type AvisoCotizacion = Esquemas["AvisoCotizacion"];
export type MotivoAviso = AvisoCotizacion["motivo"];
export type ZonaEnvio = Esquemas["ZonaEnvio"];
export type EnvioCorreoEntrada = Esquemas["EnvioCorreoEntrada"];
export type ProvinciaCorreo = EnvioCorreoEntrada["provincia"];
export type SucursalCorreo = Esquemas["SucursalCorreo"];

// Pedidos y pago
export type PedidoEntrada = Esquemas["PedidoEntrada"];
export type PedidoCreado = Esquemas["PedidoCreado"];
export type PedidoPublico = Esquemas["PedidoPublico"];
export type PagoIniciado = Esquemas["PagoIniciado"];
export type AvisoTransferencia = Esquemas["AvisoTransferencia"];
export type DatosTransferencia = NonNullable<PedidoPublico["transferencia"]>;
export type EstadoPago = PedidoPublico["estadoPago"];
export type EstadoPedido = PedidoPublico["estadoPedido"];

// Arrepentimiento
type OperacionArrepentimiento = paths["/arrepentimientos"]["post"];
export type SolicitudArrepentimiento = OperacionArrepentimiento["requestBody"]["content"]["application/json"];
export type ArrepentimientoRegistrado = OperacionArrepentimiento["responses"][201]["content"]["application/json"];

// Catálogo del panel
export type ProductoAdminFila = Esquemas["ProductoAdminFila"];
export type ProductoAdmin = Esquemas["ProductoAdmin"];
export type VarianteAdmin = Esquemas["VarianteAdmin"];
export type Combo = Esquemas["Combo"];
export type ComboGuardado = Esquemas["ComboGuardado"];
export type ParteCombo = Esquemas["ParteCombo"];
export type OpcionCombo = Esquemas["OpcionCombo"];
export type ImagenAdmin = Esquemas["ImagenAdmin"];
export type CategoriaAdmin = Esquemas["CategoriaAdmin"];
export type ProductoEntrada = Esquemas["ProductoEntrada"];
export type ProductoCambios = Esquemas["ProductoCambios"];
export type VarianteEntrada = Esquemas["VarianteEntrada"];
export type VarianteCambios = Esquemas["VarianteCambios"];
export type CategoriaEntrada = Esquemas["CategoriaEntrada"];
export type CategoriaCambios = Esquemas["CategoriaCambios"];

// Pedidos del panel
export type PedidoAdminFila = Esquemas["PedidoAdminFila"];
export type PedidoAdminDetalle = Esquemas["PedidoAdminDetalle"];
export type PreparacionEntrada = Esquemas["PreparacionEntrada"];
export type PreparacionResultado = Esquemas["PreparacionResultado"];
export type CancelacionEntrada = Esquemas["CancelacionEntrada"];
export type CancelacionResultado = Esquemas["CancelacionResultado"];
export type AvisoRegistrado = Esquemas["AvisoRegistrado"];
export type ConfirmacionPagoEntrada = Esquemas["ConfirmacionPagoEntrada"];
export type ConfirmacionPagoResultado = Esquemas["ConfirmacionPagoResultado"];
export type ErrorOperacionYaUsada = Esquemas["ErrorOperacionYaUsada"];
export type CambioMedioEntrada = Esquemas["CambioMedioEntrada"];
export type CambioMedioResultado = Esquemas["CambioMedioResultado"];
export type CobroEfectivoEntrada = Esquemas["CobroEfectivoEntrada"];
export type CobroEfectivoResultado = Esquemas["CobroEfectivoResultado"];

// Ventas en persona (panel)
export type VentaPanelEntrada = Esquemas["VentaPanelEntrada"];
export type VentaPanelResultado = Esquemas["VentaPanelResultado"];
export type VentaCotizacionEntrada = Esquemas["VentaCotizacionEntrada"];
export type VentaCotizacion = Esquemas["VentaCotizacion"];
export type MedioPagoPanel = VentaPanelEntrada["medioPago"];
export type EntregaPanel = VentaPanelEntrada["entrega"]["metodo"];

// Cotización de envío con el Correo (panel, solo lectura). El contrato la define en
// línea, sin esquema con nombre: se toma de la operación.
type OperacionCotizacionEnvio = paths["/admin/envios/cotizacion"]["post"];
export type CotizacionEnvioEntrada = NonNullable<OperacionCotizacionEnvio["requestBody"]>["content"]["application/json"];
export type CotizacionEnvio = OperacionCotizacionEnvio["responses"][200]["content"]["application/json"];
export type AvisoEnvio = CotizacionEnvio["avisos"][number];

/** Respuesta del listado público de productos. */
export type ListadoProductos = { datos: ProductoListado[]; meta: Meta };

/** Respuesta del listado de productos del panel. */
export type ListadoProductosAdmin = { datos: ProductoAdminFila[]; meta: Meta };

/** Respuesta del listado de pedidos del panel. */
export type ListadoPedidosAdmin = { datos: PedidoAdminFila[]; meta: Meta };

export type MedioPago = PedidoAdminFila["medioPago"];
export type MetodoEntrega = PedidoAdminFila["metodoEntrega"];
export type EventoPedido = PedidoAdminDetalle["eventos"][number];
export type * from "./error.types";
