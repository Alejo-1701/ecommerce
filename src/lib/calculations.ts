import type {
  Branch,
  CartItem,
  CartTotals,
  Channel,
  DeliveryMethod,
  DiscountTier,
  PricedLine,
  Product,
} from "@/types";

// ---------------------------------------------------------------------------
// Reglas de negocio de precios
// ---------------------------------------------------------------------------

/** El precio mayorista (B2B) es 20% más barato que el precio de detal (B2C). */
export const B2B_DISCOUNT = 20;

/** Cupo de crédito que tiene una empresa para comprar a crédito. */
export const CREDIT_LIMIT = 5_000_000;

/**
 * Descuentos por cantidad para empresas.
 * Están ordenados de mayor a menor para poder cortar en el primer escalón que cumple.
 */
export const VOLUME_TIERS: DiscountTier[] = [
  { minQuantity: 20, percentage: 10 },
  { minQuantity: 10, percentage: 5 },
];

/**
 * Devuelve el porcentaje de descuento por volumen para una cantidad.
 * Ejemplo: 12 unidades devuelven 5, y 25 unidades devuelven 10.
 */
export function getVolumeDiscount(quantity: number): number {
  for (const tier of VOLUME_TIERS) {
    if (quantity >= tier.minQuantity) {
      return tier.percentage;
    }
  }
  return 0;
}

/** Devuelve el precio unitario del producto según el canal de venta. */
export function getUnitPrice(product: Product, channel: Channel): number {
  return channel === "b2b" ? product.priceB2B : product.priceB2C;
}

/** Devuelve cuántas unidades hay de un producto en una sede. */
export function getStockInBranch(product: Product, branchId: string): number {
  return product.stockByBranch[branchId] ?? 0;
}

/** Formatea un número como precio en pesos: 899900 -> "$ 899.900". */
export function formatCurrency(value: number): string {
  return `$ ${value.toLocaleString("es-CO")}`;
}

// ---------------------------------------------------------------------------
// Cálculo del carrito
// ---------------------------------------------------------------------------

/**
 * Calcula los totales del carrito.
 * - Subtotal: suma de precio unitario por cantidad (sin descuento por volumen).
 * - Descuento por volumen: solo aplica en B2B y depende de la cantidad de cada línea.
 * - Envío: $0 si se recoge en sede, o el costo de envío de la sede si es a domicilio.
 */
export function calculateCart(
  items: CartItem[],
  products: Product[],
  channel: Channel,
  branch: Branch,
  deliveryMethod: DeliveryMethod,
): CartTotals {
  const lines: PricedLine[] = [];
  let subtotal = 0;
  let volumeDiscount = 0;

  for (const item of items) {
    const product = products.find((candidate) => candidate.id === item.productId);

    // Si el producto no existe o la cantidad no sirve, ignoramos la línea.
    if (!product || item.quantity <= 0) {
      continue;
    }

    const baseUnitPrice = getUnitPrice(product, channel);
    const lineSubtotal = baseUnitPrice * item.quantity;

    // El descuento por volumen solo existe para empresas (B2B).
    const discountPercentage = channel === "b2b" ? getVolumeDiscount(item.quantity) : 0;
    const lineDiscount = Math.round(lineSubtotal * (discountPercentage / 100));
    const lineTotal = lineSubtotal - lineDiscount;

    subtotal += lineSubtotal;
    volumeDiscount += lineDiscount;

    lines.push({
      productId: product.id,
      title: product.title,
      quantity: item.quantity,
      baseUnitPrice,
      discountPercentage,
      // El precio unitario final es solo informativo.
      // El dato que manda es el total de la línea.
      unitPrice: Math.round(lineTotal / item.quantity),
      lineTotal,
    });
  }

  // Si el carrito está vacío no cobramos envío.
  let shippingCost = 0;
  if (lines.length > 0 && deliveryMethod === "delivery") {
    shippingCost = branch.shippingCost;
  }

  return {
    lines,
    subtotal,
    volumeDiscount,
    shippingCost,
    total: subtotal - volumeDiscount + shippingCost,
  };
}
