"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Minus, Plus, X } from "lucide-react";
import { BRANCHES } from "@/data/branches";
import { useStore } from "@/context/StoreContext";
import {
  formatCurrency,
  getStockInBranch,
  getUnitPrice,
  getVolumeDiscount,
  VOLUME_TIERS,
} from "@/lib/calculations";
import type { Product } from "@/types";

type ProductModalProps = {
  product: Product;
  onClose: () => void;
};

// Ficha de producto: descripción, stock por sede, descuentos por cantidad
// (solo B2B) y botón para agregar al carrito.
export default function ProductModal({ product, onClose }: ProductModalProps) {
  const { channel, branchId, addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);

  const isCompany = channel === "b2b";
  const stock = getStockInBranch(product, branchId);
  const price = getUnitPrice(product, channel);
  const hasStock = stock > 0;

  // Descuento por cantidad (solo aplica a empresas).
  const volumeDiscount = isCompany ? getVolumeDiscount(quantity) : 0;
  const totalPrice = Math.round(price * quantity * ((100 - volumeDiscount) / 100));

  // Cerramos el modal con la tecla Escape.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleAdd() {
    if (!hasStock) {
      return;
    }
    addToCart(product.id, quantity);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-primary/45 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="grid max-h-[90vh] w-full max-w-[960px] grid-cols-1 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest shadow-2xl md:grid-cols-12"
      >
        {/* Imagen */}
        <div className="flex items-center justify-center bg-surface-container p-xl md:col-span-5 md:border-r md:border-outline-variant">
          <Image
            src={product.thumbnail}
            alt={product.title}
            width={600}
            height={600}
            className="aspect-square w-full rounded-md object-cover"
          />
        </div>

        {/* Información */}
        <div className="flex flex-col gap-lg p-xl md:col-span-7">
          <div className="flex items-start justify-between gap-md">
            <div className="flex items-center gap-sm">
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                NX-{String(product.id).padStart(4, "0")}
              </span>
              <span className="rounded-full bg-surface-container px-sm py-xs text-label-sm text-on-surface-variant">
                {product.categoryLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ficha de producto"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-base border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-sm">
            <h2 id="product-modal-title" className="text-headline-lg text-on-surface text-balance">
              {product.title}
            </h2>
            <div className="flex items-baseline gap-md">
              <span className="text-headline-lg text-on-surface tabular-nums md:text-display-lg">
                {formatCurrency(price)}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                {isCompany ? "Precio empresa" : "Precio particular"}
              </span>
            </div>
            <p className="text-body-md text-on-surface-variant text-pretty">
              {product.description}
            </p>
          </div>

          {/* Descuentos por cantidad: solo B2B */}
          {isCompany && (
            <div className="overflow-hidden rounded-md border border-outline-variant">
              <div className="flex items-center justify-between border-b border-outline-variant bg-b2b-tint px-md py-sm">
                <span className="text-label-md text-on-b2b-tint">Descuentos por cantidad</span>
                <span className="text-label-sm text-on-b2b-tint">Se aplica automático</span>
              </div>
              <table className="w-full text-left">
                <tbody className="divide-y divide-outline-variant">
                  {VOLUME_TIERS.map((tier) => {
                    const discountedPrice = Math.round(
                      product.priceB2B * ((100 - tier.percentage) / 100),
                    );

                    return (
                      <tr key={tier.minQuantity}>
                        <td className="px-md py-sm text-body-sm text-on-surface tabular-nums">
                          {tier.minQuantity}+ unidades
                        </td>
                        <td className="px-md py-sm text-right text-label-md text-b2b-accent tabular-nums">
                          {tier.percentage}% dto. ({formatCurrency(discountedPrice)} / und.)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Stock por sede */}
          <div className="flex flex-col gap-sm">
            <span className="text-label-md text-on-surface">Disponibilidad por sede</span>
            <div className="grid grid-cols-3 gap-sm">
              {BRANCHES.map((branchOption) => {
                const branchStock = getStockInBranch(product, branchOption.id);
                const isSelected = branchOption.id === branchId;

                return (
                  <div
                    key={branchOption.id}
                    className={`flex flex-col gap-xs rounded-base border px-md py-sm ${
                      isSelected
                        ? "border-primary bg-surface-container"
                        : "border-outline-variant bg-surface"
                    }`}
                  >
                    <span className="text-label-sm text-on-surface-variant">{branchOption.name}</span>
                    <span
                      className={`text-label-lg tabular-nums ${
                        branchStock > 0 ? "text-b2b-accent" : "text-error"
                      }`}
                    >
                      {branchStock} uds.
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cantidad + agregar */}
          <div className="mt-auto flex flex-col gap-sm border-t border-outline-variant pt-md">
            <div className="flex items-center gap-md">
              <div className="inline-flex h-11 items-center rounded-base border border-outline-variant bg-surface">
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  disabled={quantity <= 1}
                  aria-label="Disminuir cantidad"
                  className="flex h-full w-10 items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-10 text-center text-label-lg text-on-surface tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.min(stock, current + 1))}
                  disabled={quantity >= stock}
                  aria-label="Aumentar cantidad"
                  className="flex h-full w-10 items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!hasStock}
                className={`h-11 flex-1 rounded-base text-label-lg transition-opacity ${
                  isCompany
                    ? "bg-b2b-accent text-on-b2b-accent"
                    : "bg-primary text-on-primary"
                } ${hasStock ? "hover:opacity-90" : "cursor-not-allowed opacity-40"}`}
              >
                {hasStock ? "Agregar al carrito" : "Sin stock en esta sede"}
              </button>
            </div>

            {hasStock && (
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                Total: {formatCurrency(totalPrice)}
                {volumeDiscount > 0 && ` · ${volumeDiscount}% de descuento por cantidad`}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
