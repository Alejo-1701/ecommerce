import type { CartItem, Product } from "@/types";
import { B2B_DISCOUNT, CREDIT_LIMIT } from "@/lib/calculations";

// Este archivo solo se usa en el servidor (rutas de API).
// Se encarga de hablar con DummyJSON y de guardar el estado de la tienda.

const DUMMYJSON_URL = "https://dummyjson.com";

// Pedimos el catálogo completo de DummyJSON (194 productos)
// y después nos quedamos solo con las categorías de la tienda.
const PRODUCTS_LIMIT = 0;

// Categorías que vende NexaMarket: ropa, accesorios y tecnología.
// Las demás (belleza, hogar, mercado, vehículos) quedan afuera.
const ALLOWED_CATEGORIES = [
  // Ropa
  "mens-shirts",
  "mens-shoes",
  "tops",
  "womens-dresses",
  "womens-shoes",
  // Accesorios
  "mens-watches",
  "womens-watches",
  "womens-bags",
  "womens-jewellery",
  "sunglasses",
  "sports-accessories",
  // Tecnología
  "laptops",
  "smartphones",
  "tablets",
  "mobile-accessories",
];

// DummyJSON devuelve precios en dólares.
// Usamos una tasa de ejemplo para mostrarlos en pesos colombianos.
const COP_RATE = 4000;

/** Forma en la que DummyJSON devuelve un producto. */
type DummyJSONProduct = {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  thumbnail: string;
  images: string[];
};

/** Estado de la tienda que vive en memoria mientras el servidor está encendido. */
type Catalog = {
  products: Product[];
  /** Cupo de crédito que la empresa ya usó. */
  creditUsed: number;
};

let catalog: Catalog | null = null;

/**
 * Reparte el stock total de un producto entre las 3 sedes.
 * Usamos una proporción simple: 50% Norte, 30% Centro y el resto Sur.
 */
function splitStock(stock: number): Record<string, number> {
  const norte = Math.floor(stock * 0.5);
  const centro = Math.floor(stock * 0.3);
  const sur = stock - norte - centro;

  return { norte, centro, sur };
}

/** Convierte "home-decoration" en "Home decoration" para mostrar en pantalla. */
function formatCategory(category: string): string {
  const withSpaces = category.replaceAll("-", " ");
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1);
}

/** Redondea a la centena para que los precios queden lindos (ej: 39600 -> 40000). */
function roundPrice(value: number): number {
  return Math.round(value / 100) * 100;
}

/** Trae los productos de DummyJSON y los adapta a nuestra tienda. */
async function fetchProducts(): Promise<Product[]> {
  const response = await fetch(`${DUMMYJSON_URL}/products?limit=${PRODUCTS_LIMIT}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("DummyJSON no respondió al pedir los productos.");
  }

  const data = await response.json();

  // Nos quedamos solo con los productos de las categorías que vendemos.
  const allowedProducts = (data.products as DummyJSONProduct[]).filter((product) =>
    ALLOWED_CATEGORIES.includes(product.category),
  );

  return allowedProducts.map((product) => {
    const priceB2C = roundPrice(product.price * COP_RATE);

    return {
      id: product.id,
      title: product.title,
      description: product.description,
      category: product.category,
      categoryLabel: formatCategory(product.category),
      thumbnail: product.thumbnail,
      priceB2C,
      // El precio mayorista es un 20% más barato que el de detal.
      priceB2B: roundPrice(priceB2C * ((100 - B2B_DISCOUNT) / 100)),
      stockByBranch: splitStock(product.stock),
    };
  });
}

/**
 * Devuelve el catálogo de la tienda.
 * La primera vez lo pide a DummyJSON y después lo guarda en memoria.
 */
export async function getCatalog(): Promise<Catalog> {
  if (!catalog) {
    catalog = { products: await fetchProducts(), creditUsed: 0 };
  }
  return catalog;
}

/** Devuelve el cupo de crédito que le queda a la empresa. */
export function getCreditAvailable(creditUsed: number): number {
  return CREDIT_LIMIT - creditUsed;
}

/** Trae un carrito de ejemplo desde DummyJSON. */
export async function getExampleCart(): Promise<CartItem[]> {
  const response = await fetch(`${DUMMYJSON_URL}/carts?limit=1`, { cache: "no-store" });

  if (!response.ok) {
    throw new Error("DummyJSON no respondió al pedir el carrito de ejemplo.");
  }

  const data = await response.json();
  const cart = data.carts[0];

  return (cart.products as { id: number; quantity: number }[]).map((product) => ({
    productId: product.id,
    quantity: product.quantity,
  }));
}

/**
 * Envía los ítems de la orden a DummyJSON como simulación externa.
 * DummyJSON responde con un carrito creado (nosotros usamos su id como número de orden).
 */
export async function sendOrderToDummyJSON(items: CartItem[]): Promise<{ id: number }> {
  const response = await fetch(`${DUMMYJSON_URL}/carts/add`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: 1,
      products: items.map((item) => ({ id: item.productId, quantity: item.quantity })),
    }),
  });

  if (!response.ok) {
    throw new Error("DummyJSON no aceptó la orden.");
  }

  return response.json();
}
