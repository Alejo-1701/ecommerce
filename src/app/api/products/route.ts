import { connection, NextResponse } from "next/server";
import { getCatalog } from "@/lib/dummyjson";

// GET /api/products
// Devuelve el catálogo con los precios B2C/B2B, el stock por sede
// y el cupo de crédito que la empresa ya usó.
export async function GET() {
  // connection() le dice a Next que esta ruta se ejecute en cada petición,
  // nunca durante el build. El stock cambia y no queremos respuestas viejas.
  await connection();

  try {
    const catalog = await getCatalog();

    return NextResponse.json({
      products: catalog.products,
      creditUsed: catalog.creditUsed,
    });
  } catch (error) {
    console.error("Error al cargar los productos:", error);
    return NextResponse.json(
      { error: "No pudimos cargar el catálogo. Intentá de nuevo." },
      { status: 502 },
    );
  }
}
