"use client";

import Image from "next/image";
import { useStore } from "@/context/StoreContext";
import {
  formatCurrency,
  getStockInBranch,
  getUnitPrice,
  VOLUME_TIERS,
} from "@/lib/calculations";
import type { Product } from "@/types";

type ProductCardProps = {
  product: Product;
  onOpenDetails: (product: Product) => void;
};

// Tarjeta del catálogo. Muestra precio y stock según el canal y la sede elegidos.
export default function ProductCard({ product, onOpenDetails }: ProductCardProps) {
  const { channel, branchId, branch, addToCart } = useStore();

  const isCompany = channel === "b2b";
  const stock = getStockInBranch(product, branchId);
  const price = getUnitPrice(product, channel);
  const hasStock = stock > 0;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm transition-shadow hover:shadow-md">
      {/* Imagen: también abre el detalle */}
      <button
        type="button"
        onClick={() => onOpenDetails(product)}
        aria-label={`Ver detalle de ${product.title}`}
        className="aspect-square bg-surface-container p-lg"
      >
        <Image
          src={product.thumbnail}
          alt={product.title}
          width={400}
          height={400}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className={`h-full w-full rounded-sm object-cover ${hasStock ? "" : "opacity-50"}`}
        />
      </button>

      <div className="flex flex-1 flex-col gap-sm p-lg">
        <div className="flex items-center justify-between gap-sm">
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            NX-{String(product.id).padStart(4, "0")}
          </span>
          <span className="rounded-full bg-surface-container px-sm py-xs text-label-sm text-on-surface-variant">
            {product.categoryLabel}
          </span>
        </div>

        <h2 className="text-title-md text-on-surface">
          <button
            type="button"
            onClick={() => onOpenDetails(product)}
            className="text-left hover:underline"
          >
            {product.title}
          </button>
        </h2>

        {/* Aviso de descuento por cantidad (solo B2B) */}
        {isCompany && (
          <span className="w-fit rounded-full bg-b2b-tint px-sm py-xs text-label-sm text-on-b2b-tint">
            Hasta {VOLUME_TIERS[0].percentage}% dto. por cantidad
          </span>
        )}

        {/* Stock en la sede elegida */}
        <div className="mt-auto flex items-center gap-xs pt-xs">
          <span
            className={`h-2 w-2 rounded-full ${hasStock ? "bg-b2b-accent" : "bg-error"}`}
            aria-hidden="true"
          />
          <span
            className={`text-body-sm tabular-nums ${hasStock ? "text-b2b-accent" : "text-error"}`}
          >
            {hasStock ? `${stock} disponibles en ${branch.name}` : "Sin stock en esta sede"}
          </span>
        </div>
      </div>

      <footer className="flex items-center justify-between gap-md border-t border-outline-variant px-lg py-md">
        <span className="text-headline-md text-on-surface tabular-nums">
          {formatCurrency(price)}
        </span>
        <button
          type="button"
          onClick={() => addToCart(product.id)}
          disabled={!hasStock}
          className={`rounded-base px-md py-sm text-label-md transition-opacity ${
            isCompany
              ? "bg-b2b-accent text-on-b2b-accent"
              : "bg-primary text-on-primary"
          } ${hasStock ? "hover:opacity-90" : "cursor-not-allowed opacity-40"}`}
        >
          {hasStock ? "Agregar" : "Agotado"}
        </button>
      </footer>
    </article>
  );
}
