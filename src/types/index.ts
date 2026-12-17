// Tipos compartidos por la tienda.
// Los usamos tanto en el cliente como en las rutas de API.

/** Canal de venta: particular (B2C) o empresa (B2B). */
export type Channel = "b2c" | "b2b";

/** Forma de entrega del pedido. */
export type DeliveryMethod = "pickup" | "delivery";

/** Una sede física de NexaMarket. */
export type Branch = {
  id: string;
  name: string;
  address: string;
  shippingCost: number;
};

/** Un producto ya listo para mostrar en la tienda. */
export type Product = {
  id: number;
  title: string;
  description: string;
  /** Nombre de la categoría tal como llega de DummyJSON (ej: "home-decoration"). */
  category: string;
  /** Nombre de la categoría listo para mostrar (ej: "Home decoration"). */
  categoryLabel: string;
  thumbnail: string;
  /** Precio al detal (B2C) en pesos. */
  priceB2C: number;
  /** Precio mayorista (B2B) en pesos: 20% menos que el de detal. */
  priceB2B: number;
  /** Unidades disponibles por sede. La llave es el id de la sede. */
  stockByBranch: Record<string, number>;
};

/** Una línea del carrito: qué producto y cuántas unidades. */
export type CartItem = {
  productId: number;
  quantity: number;
};

/** Escalón de descuento por cantidad (solo B2B). */
export type DiscountTier = {
  minQuantity: number;
  /** Porcentaje de descuento, por ejemplo 10 = 10%. */
  percentage: number;
};

/** Línea del carrito ya calculada, con precios y descuento aplicados. */
export type PricedLine = {
  productId: number;
  title: string;
  quantity: number;
  /** Precio unitario antes del descuento por volumen. */
  baseUnitPrice: number;
  /** Descuento por volumen aplicado a esta línea (0 si es B2C). */
  discountPercentage: number;
  /** Precio unitario final, redondeado solo para mostrar. */
  unitPrice: number;
  /** Total de la línea (precio base por cantidad, menos el descuento). */
  lineTotal: number;
};

/** Totales del carrito. */
export type CartTotals = {
  lines: PricedLine[];
  subtotal: number;
  volumeDiscount: number;
  shippingCost: number;
  total: number;
};

/** Problema de stock de un producto del carrito en la sede elegida. */
export type StockIssue = {
  productId: number;
  title: string;
  available: number;
  requested: number;
};

/** Datos que el cliente envía para confirmar una orden. */
export type OrderRequest = {
  channel: Channel;
  branchId: string;
  deliveryMethod: DeliveryMethod;
  customerName: string;
  address: string;
  items: CartItem[];
};

/** Orden confirmada que devuelve la API. */
export type Order = {
  id: number;
  channel: Channel;
  branchId: string;
  branchName: string;
  deliveryMethod: DeliveryMethod;
  customerName: string;
  address: string;
  lines: PricedLine[];
  subtotal: number;
  volumeDiscount: number;
  shippingCost: number;
  total: number;
  createdAt: string;
};
