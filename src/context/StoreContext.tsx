"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_BRANCH_ID, findBranch } from "@/data/branches";
import {
  calculateCart,
  CREDIT_LIMIT,
  getStockInBranch,
} from "@/lib/calculations";
import type {
  Branch,
  CartItem,
  CartTotals,
  Channel,
  DeliveryMethod,
  Order,
  Product,
  StockIssue,
} from "@/types";

/**
 * Todo el estado de la tienda vive acá.
 * Los componentes leen y modifican este estado con el hook useStore().
 */
type StoreContextValue = {
  // Catálogo
  products: Product[];
  loadingProducts: boolean;
  productsError: string | null;

  // Preferencias de compra
  channel: Channel;
  setChannel: (channel: Channel) => void;
  branchId: string;
  branch: Branch;
  setBranchId: (branchId: string) => void;
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (deliveryMethod: DeliveryMethod) => void;

  // Carrito
  cart: CartItem[];
  totalUnits: number;
  totals: CartTotals;
  stockIssues: StockIssue[];
  addToCart: (productId: number, quantity?: number) => void;
  increaseQuantity: (productId: number) => void;
  decreaseQuantity: (productId: number) => void;
  removeFromCart: (productId: number) => void;
  loadExampleCart: () => Promise<{ error?: string }>;

  // Cupo de crédito (B2B)
  creditUsed: number;
  creditLimit: number;
  creditAvailable: number;

  // Paneles
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
  isQuickOrderOpen: boolean;
  setIsQuickOrderOpen: (isOpen: boolean) => void;

  // Orden
  confirmOrder: (customerName: string, address: string) => Promise<{ order?: Order; error?: string }>;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // Catálogo
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [creditUsed, setCreditUsed] = useState(0);

  // Preferencias de compra
  const [channel, setChannel] = useState<Channel>("b2c");
  const [branchId, setBranchId] = useState(DEFAULT_BRANCH_ID);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup");

  // Carrito y paneles
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);

  const branch = findBranch(branchId);

  // Pide los productos a nuestra propia API.
  // Se usa al iniciar la app y después de confirmar una orden (para ver el stock nuevo).
  // Usamos .then() para que los cambios de estado ocurran dentro de un callback.
  const loadProducts = useCallback(() => {
    return fetch("/api/products")
      .then((response) => {
        if (!response.ok) {
          throw new Error("La API de productos respondió con error.");
        }
        return response.json();
      })
      .then((data) => {
        setProducts(data.products);
        setCreditUsed(data.creditUsed);
        setProductsError(null);
      })
      .catch((error) => {
        console.error(error);
        setProductsError("No pudimos cargar el catálogo. Recargá la página.");
      })
      .finally(() => {
        setLoadingProducts(false);
      });
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // -------------------------------------------------------------------------
  // Carrito
  // -------------------------------------------------------------------------

  /** Agrega unidades al carrito sin pasarse del stock de la sede elegida. */
  function addToCart(productId: number, quantity = 1) {
    const product = products.find((candidate) => candidate.id === productId);
    if (!product) {
      return;
    }

    const stock = getStockInBranch(product, branchId);
    if (stock === 0) {
      return;
    }

    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item.productId === productId);

      // Si el producto ya está en el carrito, solo sumamos unidades.
      if (existingItem) {
        return currentCart.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(item.quantity + quantity, stock) }
            : item,
        );
      }

      return [...currentCart, { productId, quantity: Math.min(quantity, stock) }];
    });
  }

  /** Suma una unidad, pero nunca más que el stock disponible. */
  function increaseQuantity(productId: number) {
    addToCart(productId, 1);
  }

  /** Resta una unidad. Si llega a cero, quitamos el producto. */
  function decreaseQuantity(productId: number) {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function removeFromCart(productId: number) {
    setCart((currentCart) => currentCart.filter((item) => item.productId !== productId));
  }

  /** Carga el carrito de ejemplo de DummyJSON, solo con productos que tengan stock. */
  async function loadExampleCart() {
    try {
      const response = await fetch("/api/carts");
      if (!response.ok) {
        throw new Error("La API del carrito de ejemplo respondió con error.");
      }

      const data = await response.json();
      const exampleItems: CartItem[] = [];

      for (const item of data.items as CartItem[]) {
        const product = products.find((candidate) => candidate.id === item.productId);
        if (!product) {
          continue;
        }

        const stock = getStockInBranch(product, branchId);
        if (stock === 0) {
          continue;
        }

        exampleItems.push({ productId: item.productId, quantity: Math.min(item.quantity, stock) });
      }

      if (exampleItems.length === 0) {
        return { error: "El carrito de ejemplo no tiene productos con stock en esta sede." };
      }

      setCart(exampleItems);
      setIsCartOpen(true);
      return {};
    } catch (error) {
      console.error(error);
      return { error: "No pudimos cargar el carrito de ejemplo. Intentá de nuevo." };
    }
  }

  // -------------------------------------------------------------------------
  // Valores calculados (se recalculan solos en cada render)
  // -------------------------------------------------------------------------

  const totals = calculateCart(cart, products, channel, branch, deliveryMethod);

  // Unidades totales del carrito (para el número del ícono).
  const totalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Avisos de stock: pasa cuando el carrito tiene más unidades
  // de las que hay en la sede elegida (por ejemplo, al cambiar de sede).
  const stockIssues: StockIssue[] = [];
  for (const item of cart) {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) {
      continue;
    }

    const available = getStockInBranch(product, branchId);
    if (item.quantity > available) {
      stockIssues.push({
        productId: product.id,
        title: product.title,
        available,
        requested: item.quantity,
      });
    }
  }

  const creditAvailable = CREDIT_LIMIT - creditUsed;

  // -------------------------------------------------------------------------
  // Confirmar orden
  // -------------------------------------------------------------------------

  async function confirmOrder(customerName: string, address: string) {
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          branchId,
          deliveryMethod,
          customerName,
          address,
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { error: data.error ?? "No pudimos confirmar la orden." };
      }

      setCart([]);
      // Recargamos los productos para mostrar el stock ya descontado.
      await loadProducts();

      return { order: data.order as Order };
    } catch (error) {
      console.error(error);
      return { error: "Hubo un problema de conexión. Intentá de nuevo." };
    }
  }

  return (
    <StoreContext.Provider
      value={{
        products,
        loadingProducts,
        productsError,
        channel,
        setChannel,
        branchId,
        branch,
        setBranchId,
        deliveryMethod,
        setDeliveryMethod,
        cart,
        totalUnits,
        totals,
        stockIssues,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        loadExampleCart,
        creditUsed,
        creditLimit: CREDIT_LIMIT,
        creditAvailable,
        isCartOpen,
        setIsCartOpen,
        isQuickOrderOpen,
        setIsQuickOrderOpen,
        confirmOrder,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

/** Hook para leer el estado de la tienda desde cualquier componente. */
export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore debe usarse dentro de <StoreProvider>.");
  }
  return context;
}
