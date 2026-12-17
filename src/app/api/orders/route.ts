import { NextResponse } from "next/server";
import { BRANCHES } from "@/data/branches";
import { calculateCart, formatCurrency } from "@/lib/calculations";
import { getCatalog, getCreditAvailable, sendOrderToDummyJSON } from "@/lib/dummyjson";
import type { CartItem, Order, OrderRequest } from "@/types";

/** Respuesta de error con status 400 (datos inválidos). */
function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

// POST /api/orders
// Recibe la orden, valida stock y cupo, la envía a DummyJSON
// y descuenta el stock de la sede y el cupo usado.
export async function POST(request: Request) {
  // 1. Leemos el cuerpo de la petición.
  let body: OrderRequest;
  try {
    body = (await request.json()) as OrderRequest;
  } catch {
    return badRequest("El cuerpo de la petición no es un JSON válido.");
  }

  // 2. Validamos los datos obligatorios.
  if (body.channel !== "b2c" && body.channel !== "b2b") {
    return badRequest("El canal de venta debe ser b2c o b2b.");
  }

  if (body.deliveryMethod !== "pickup" && body.deliveryMethod !== "delivery") {
    return badRequest("La forma de entrega debe ser pickup o delivery.");
  }

  if (!body.customerName || body.customerName.trim() === "") {
    return badRequest("Falta el nombre del cliente o de la empresa.");
  }

  if (body.deliveryMethod === "delivery" && (!body.address || body.address.trim() === "")) {
    return badRequest("Falta la dirección de entrega.");
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return badRequest("La orden no tiene productos.");
  }

  const branch = BRANCHES.find((candidate) => candidate.id === body.branchId);
  if (!branch) {
    return badRequest("La sede elegida no existe.");
  }

  // 3. Juntamos las cantidades repetidas del mismo producto.
  //    Así validamos el stock real y no dos líneas por separado.
  const items: CartItem[] = [];
  for (const item of body.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return badRequest("Las cantidades deben ser números enteros mayores a cero.");
    }

    const existing = items.find((candidate) => candidate.productId === item.productId);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      items.push({ productId: item.productId, quantity: item.quantity });
    }
  }

  // 4. Validamos el stock de cada producto en la sede elegida.
  const catalog = await getCatalog();

  for (const item of items) {
    const product = catalog.products.find((candidate) => candidate.id === item.productId);

    if (!product) {
      return badRequest(`El producto ${item.productId} no existe en el catálogo.`);
    }

    const stock = product.stockByBranch[branch.id] ?? 0;
    if (stock < item.quantity) {
      return badRequest(
        `No hay stock suficiente de "${product.title}" en ${branch.name}. ` +
          `Pediste ${item.quantity} y hay ${stock}.`,
      );
    }
  }

  // 5. Calculamos los totales con las mismas reglas que usa el carrito.
  const totals = calculateCart(items, catalog.products, body.channel, branch, body.deliveryMethod);

  if (totals.total <= 0) {
    return badRequest("El total de la orden no es válido.");
  }

  // 6. Si es una empresa, validamos que el total entre en el cupo de crédito.
  const creditAvailable = getCreditAvailable(catalog.creditUsed);

  if (body.channel === "b2b" && totals.total > creditAvailable) {
    return badRequest(
      `El total de ${formatCurrency(totals.total)} supera el cupo disponible de ` +
        `${formatCurrency(creditAvailable)}.`,
    );
  }

  // 7. Enviamos la orden a DummyJSON (simulación externa).
  let dummyOrder: { id: number };
  try {
    dummyOrder = await sendOrderToDummyJSON(items);
  } catch (error) {
    console.error("Error al enviar la orden a DummyJSON:", error);
    return NextResponse.json(
      { error: "No pudimos registrar la orden en el servicio externo." },
      { status: 502 },
    );
  }

  // 8. Descontamos el stock de la sede y el cupo de crédito usado.
  for (const item of items) {
    const product = catalog.products.find((candidate) => candidate.id === item.productId);

    if (product) {
      product.stockByBranch[branch.id] -= item.quantity;
    }
  }

  if (body.channel === "b2b") {
    catalog.creditUsed += totals.total;
  }

  // 9. Armamos la orden confirmada para mostrarla en el frontend.
  const order: Order = {
    id: dummyOrder.id,
    channel: body.channel,
    branchId: branch.id,
    branchName: branch.name,
    deliveryMethod: body.deliveryMethod,
    customerName: body.customerName.trim(),
    address: body.deliveryMethod === "delivery" ? body.address.trim() : branch.address,
    lines: totals.lines,
    subtotal: totals.subtotal,
    volumeDiscount: totals.volumeDiscount,
    shippingCost: totals.shippingCost,
    total: totals.total,
    createdAt: new Date().toISOString(),
  };

  return NextResponse.json({ order }, { status: 201 });
}
