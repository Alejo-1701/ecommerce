"use client";

import { useState } from "react";
import CartDrawer from "@/components/CartDrawer";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import ProductFilters, { type SortOption } from "@/components/ProductFilters";
import ProductModal from "@/components/ProductModal";
import QuickOrderModal from "@/components/QuickOrderModal";
import { useStore } from "@/context/StoreContext";
import { getStockInBranch, getUnitPrice } from "@/lib/calculations";
import type { Product } from "@/types";

// Pantalla principal: catálogo con filtros, detalle de producto,
// pedido rápido (B2B) y carrito lateral.
export default function HomePage() {
  const {
    products,
    loadingProducts,
    productsError,
    channel,
    branchId,
    branch,
    isQuickOrderOpen,
    setIsQuickOrderOpen,
  } = useStore();

  // Estado de los filtros. Vive solo en esta pantalla.
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sort, setSort] = useState<SortOption>("price-asc");

  // Producto que se está viendo en el modal de detalle.
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const isCompany = channel === "b2b";

  // Categorías únicas para el selector.
  const categories = [...new Set(products.map((product) => product.categoryLabel))].sort(
    (first, second) => first.localeCompare(second),
  );

  // 1. Filtramos la lista de productos.
  const filteredProducts = products.filter((product) => {
    if (query.trim() !== "" && !product.title.toLowerCase().includes(query.trim().toLowerCase())) {
      return false;
    }

    if (category !== "all" && product.categoryLabel !== category) {
      return false;
    }

    if (onlyAvailable && getStockInBranch(product, branchId) === 0) {
      return false;
    }

    return true;
  });

  // 2. Ordenamos la lista ya filtrada.
  const visibleProducts = [...filteredProducts].sort((first, second) => {
    if (sort === "name") {
      return first.title.localeCompare(second.title);
    }

    const firstPrice = getUnitPrice(first, channel);
    const secondPrice = getUnitPrice(second, channel);

    return sort === "price-asc" ? firstPrice - secondPrice : secondPrice - firstPrice;
  });

  /** Vuelve todos los filtros a su estado inicial. */
  function clearFilters() {
    setQuery("");
    setCategory("all");
    setOnlyAvailable(false);
    setSort("price-asc");
  }

  return (
    <>
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-xl px-4 py-2xl md:px-2xl">
        {/* Encabezado de la tienda */}
        <section className="flex flex-wrap items-end justify-between gap-lg border-b border-outline-variant pb-lg">
          <div className="flex flex-col gap-xs">
            <div className="flex flex-wrap items-center gap-sm">
              <span
                className={`rounded-full px-sm py-xs text-label-sm ${
                  isCompany ? "bg-b2b-tint text-on-b2b-tint" : "bg-b2c-tint text-on-b2c-tint"
                }`}
              >
                {isCompany ? "Portal mayorista" : "Tienda particular"}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                Stock por sede · {branch.name}
              </span>
            </div>

            <h1 className="text-headline-lg text-on-surface text-balance md:text-display-lg">
              {isCompany
                ? "Catálogo empresarial y descuentos por volumen"
                : "Equipamiento esencial para trabajo y hogar"}
            </h1>
          </div>

          {isCompany && (
            <p className="text-body-sm text-on-surface-variant">
              Descuentos por cantidad de 5% (10+ unidades) y 10% (20+ unidades).
            </p>
          )}
        </section>

        <ProductFilters
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          categories={categories}
          onlyAvailable={onlyAvailable}
          onOnlyAvailableChange={setOnlyAvailable}
          sort={sort}
          onSortChange={setSort}
          resultCount={visibleProducts.length}
          totalCount={products.length}
        />

        {/* Estados de carga y error */}
        {loadingProducts && (
          <p className="rounded-md border border-outline-variant bg-surface-container-lowest p-xl text-body-md text-on-surface-variant">
            Cargando catálogo...
          </p>
        )}

        {productsError && (
          <p className="rounded-md border border-error bg-error-container p-xl text-body-md text-on-error-container">
            {productsError}
          </p>
        )}

        {/* Sin resultados */}
        {!loadingProducts && !productsError && visibleProducts.length === 0 && (
          <div className="flex flex-col items-center gap-md rounded-md border border-outline-variant bg-surface-container-lowest py-2xl text-center">
            <p className="text-headline-md text-on-surface">No encontramos productos con esos filtros</p>
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-base border border-outline-variant px-lg py-sm text-label-md text-on-surface hover:bg-surface-container"
            >
              Limpiar filtros
            </button>
          </div>
        )}

        {/* Grilla de productos */}
        <section
          aria-label="Catálogo de productos"
          className="grid grid-cols-1 gap-xl sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} onOpenDetails={setSelectedProduct} />
          ))}
        </section>
      </main>

      <footer className="border-t border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-sm px-4 py-2xl text-body-sm text-on-surface-variant md:px-2xl">
          <span>NexaMarket · Catálogo particular y empresarial</span>
          <span>{branch.name} · {branch.address}</span>
        </div>
      </footer>

      {/* Modal de detalle: la key reinicia la cantidad al abrir otro producto */}
      {selectedProduct && (
        <ProductModal
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {isQuickOrderOpen && <QuickOrderModal onClose={() => setIsQuickOrderOpen(false)} />}

      <CartDrawer />
    </>
  );
}
