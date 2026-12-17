"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatCurrency, getStockInBranch, getVolumeDiscount } from "@/lib/calculations";

type QuickOrderRow = {
  rowId: number;
  productId: number;
  quantity: number;
};

// Máximo de filas que se pueden cargar de una vez.
const MAX_ROWS = 6;

type QuickOrderModalProps = {
  onClose: () => void;
};

// Pedido rápido (solo B2B): elegir varios productos y cantidades en filas
// y agregarlos todos al carrito de una vez.
export default function QuickOrderModal({ onClose }: QuickOrderModalProps) {
  const { products, branchId, branch, addToCart, setIsCartOpen } = useStore();

  // Solo mostramos productos que tengan stock en la sede elegida.
  const availableProducts = products.filter(
    (product) => getStockInBranch(product, branchId) > 0,
  );

  // Arrancamos con hasta 3 filas ya cargadas.
  const [rows, setRows] = useState<QuickOrderRow[]>(() =>
    availableProducts.slice(0, 3).map((product, index) => ({
      rowId: index + 1,
      productId: product.id,
      quantity: 1,
    })),
  );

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

  function findProduct(productId: number) {
    return products.find((product) => product.id === productId);
  }

  /** Subtotal de una fila, ya con el descuento por cantidad aplicado. */
  function getRowSubtotal(row: QuickOrderRow): number {
    const product = findProduct(row.productId);
    if (!product) {
      return 0;
    }

    const discount = getVolumeDiscount(row.quantity);
    return Math.round(product.priceB2B * row.quantity * ((100 - discount) / 100));
  }

  const total = rows.reduce((sum, row) => sum + getRowSubtotal(row), 0);

  function changeProduct(rowId: number, productId: number) {
    setRows((currentRows) =>
      currentRows.map((row) => {
        if (row.rowId !== rowId) {
          return row;
        }

        const product = findProduct(productId);
        const stock = product ? getStockInBranch(product, branchId) : 1;

        // Si el producto nuevo tiene menos stock, bajamos la cantidad.
        return { ...row, productId, quantity: Math.min(row.quantity, stock) };
      }),
    );
  }

  function changeQuantity(rowId: number, value: number) {
    setRows((currentRows) =>
      currentRows.map((row) => {
        if (row.rowId !== rowId) {
          return row;
        }

        const product = findProduct(row.productId);
        const stock = product ? getStockInBranch(product, branchId) : 1;
        const safeQuantity = Number.isNaN(value) ? 1 : Math.min(Math.max(1, value), stock);

        return { ...row, quantity: safeQuantity };
      }),
    );
  }

  function addRow() {
    const firstProduct = availableProducts[0];
    if (!firstProduct || rows.length >= MAX_ROWS) {
      return;
    }

    const nextRowId = rows.length > 0 ? Math.max(...rows.map((row) => row.rowId)) + 1 : 1;
    setRows((currentRows) => [
      ...currentRows,
      { rowId: nextRowId, productId: firstProduct.id, quantity: 1 },
    ]);
  }

  function removeRow(rowId: number) {
    setRows((currentRows) => currentRows.filter((row) => row.rowId !== rowId));
  }

  function handleAddAll() {
    for (const row of rows) {
      if (row.productId && row.quantity > 0) {
        addToCart(row.productId, row.quantity);
      }
    }

    onClose();
    setIsCartOpen(true);
  }

  const canAddAll = rows.length > 0 && rows.every((row) => row.productId > 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-primary/45 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-order-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-[920px] flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-2xl"
      >
        {/* Encabezado */}
        <header className="flex items-start justify-between gap-lg border-b border-outline-variant px-xl py-lg">
          <div>
            <div className="mb-xs flex items-center gap-sm">
              <span className="rounded-full bg-b2b-tint px-sm py-xs text-label-sm text-on-b2b-tint">
                Empresa (B2B)
              </span>
              <span className="text-body-sm text-on-surface-variant">{branch.name}</span>
            </div>
            <h2 id="quick-order-title" className="text-headline-lg text-on-surface">
              Pedido rápido por referencia
            </h2>
            <p className="mt-xs text-body-sm text-on-surface-variant">
              Elegí productos y cantidades. El descuento por cantidad se calcula solo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pedido rápido"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-base border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Filas */}
        <div className="flex-1 overflow-y-auto p-xl">
          <div className="overflow-x-auto rounded-md border border-outline-variant">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant bg-surface">
                  <th className="px-lg py-md text-label-md text-on-surface-variant">Producto</th>
                  <th className="px-md py-md text-label-md text-on-surface-variant">Stock en sede</th>
                  <th className="px-md py-md text-label-md text-on-surface-variant">Cantidad</th>
                  <th className="px-md py-md text-label-md text-on-surface-variant">Dto.</th>
                  <th className="px-lg py-md text-right text-label-md text-on-surface-variant">
                    Subtotal
                  </th>
                  <th className="w-12 px-md py-md" aria-label="Acciones" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {rows.map((row) => {
                  const product = findProduct(row.productId);
                  const stock = product ? getStockInBranch(product, branchId) : 0;
                  const discount = getVolumeDiscount(row.quantity);

                  return (
                    <tr key={row.rowId}>
                      <td className="px-lg py-md">
                        <label className="sr-only" htmlFor={`quick-product-${row.rowId}`}>
                          Producto de la fila {row.rowId}
                        </label>
                        <select
                          id={`quick-product-${row.rowId}`}
                          value={row.productId}
                          onChange={(event) => changeProduct(row.rowId, Number(event.target.value))}
                          className="h-10 w-full rounded-base border border-outline-variant bg-surface px-md text-body-md text-on-surface focus:border-primary focus:ring-0"
                        >
                          {availableProducts.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.title} — {formatCurrency(option.priceB2B)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-md py-md text-body-sm text-b2b-accent tabular-nums">
                        {stock} uds.
                      </td>
                      <td className="px-md py-md">
                        <input
                          type="number"
                          min={1}
                          max={stock}
                          value={row.quantity}
                          aria-label={`Cantidad de la fila ${row.rowId}`}
                          onChange={(event) =>
                            changeQuantity(row.rowId, Number(event.target.value))
                          }
                          className="h-10 w-24 rounded-base border border-outline-variant bg-surface px-md text-label-md text-on-surface tabular-nums focus:border-primary focus:ring-0"
                        />
                      </td>
                      <td className="px-md py-md">
                        {discount > 0 ? (
                          <span className="rounded-full bg-b2b-tint px-sm py-xs text-label-sm text-on-b2b-tint tabular-nums">
                            -{discount}%
                          </span>
                        ) : (
                          <span className="text-body-sm text-on-surface-variant">—</span>
                        )}
                      </td>
                      <td className="px-lg py-md text-right text-title-md text-on-surface tabular-nums">
                        {formatCurrency(getRowSubtotal(row))}
                      </td>
                      <td className="px-md py-md text-center">
                        <button
                          type="button"
                          onClick={() => removeRow(row.rowId)}
                          aria-label={`Eliminar fila ${row.rowId}`}
                          className="p-xs text-on-surface-variant hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-lg flex flex-wrap items-center justify-between gap-md">
            <button
              type="button"
              onClick={addRow}
              disabled={rows.length >= MAX_ROWS}
              className="inline-flex items-center gap-xs text-label-lg text-b2b-accent hover:underline disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar otra fila
            </button>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              {rows.length} {rows.length === 1 ? "fila cargada" : "filas cargadas"}
            </span>
          </div>
        </div>

        {/* Pie */}
        <footer className="flex flex-wrap items-center justify-between gap-lg border-t border-outline-variant bg-surface px-xl py-lg">
          <div className="flex items-baseline gap-md">
            <span className="text-body-md text-on-surface-variant">Total estimado:</span>
            <span className="text-headline-lg text-on-surface tabular-nums">
              {formatCurrency(total)}
            </span>
          </div>
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={onClose}
              className="rounded-base border border-outline-variant bg-surface-container-lowest px-lg py-sm text-label-lg text-on-surface hover:bg-surface-container"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAddAll}
              disabled={!canAddAll}
              className="rounded-base bg-b2b-accent px-xl py-sm text-label-lg text-on-b2b-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Agregar todo al carrito
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
