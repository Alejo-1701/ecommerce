import { connection, NextResponse } from "next/server";
import { getExampleCart } from "@/lib/dummyjson";

// GET /api/carts
// Trae un carrito de ejemplo desde DummyJSON para probar la tienda
// sin tener que agregar productos a mano.
export async function GET() {
  // Igual que en /api/products: siempre se ejecuta en cada petición.
  await connection();

  try {
    const items = await getExampleCart();

    return NextResponse.json({ items });
  } catch (error) {
    console.error("Error al cargar el carrito de ejemplo:", error);
    return NextResponse.json(
      { error: "No pudimos cargar el carrito de ejemplo. Intentá de nuevo." },
      { status: 502 },
    );
  }
}
