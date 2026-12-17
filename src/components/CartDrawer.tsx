"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatCurrency, getStockInBranch } from "@/lib/calculations";
import type { Order } from "@/types";

type SummaryRowProps = {
  label: string;
  value: string;
  highlight?: boolean;
};

/** Una fila de "etiqueta / valor" para los resúmenes. */
function SummaryRow({ label, value, highlight = false }: SummaryRowProps) {
  return (
    <div className="flex items-center justify-between gap-sm">
      <span className={`text-body-md ${highlight ? "text-on-surface" : "text-on-surface-variant"}`}>
        {label}
      </span>
      <span
        className={`tabular-nums ${highlight ? "text-title-md text-on-surface" : "text-body-md text-on-surface"}`}
      >
        {value}
      </span>
    </div>
  );
}

// Carrito lateral: líneas, totales, cupo de crédito y confirmación de la orden.
export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    channel,
    deliveryMethod,
    branch,
    branchId,
    products,
    cart,
    totals,
    stockIssues,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    loadExampleCart,
    creditUsed,
    creditLimit,
    creditAvailable,
    confirmOrder,
  } = useStore();

  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [exampleError, setExampleError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const isCompany = channel === "b2b";
  const creditExceeded = isCompany && totals.total > creditAvailable;
  const needsAddress = deliveryMethod === "delivery" && address.trim() === "";
  const canConfirm =
    cart.length > 0 &&
    stockIssues.length === 0 &&
    !creditExceeded &&
    customerName.trim() !== "" &&
    !needsAddress &&
    !submitting;

  // Limpia el formulario y cierra el panel.
  // useCallback hace que la función no cambie en cada render.
  const closeAndReset = useCallback(() => {
    setIsCartOpen(false);
    setConfirmedOrder(null);
    setError(null);
    setExampleError(null);
    setCustomerName("");
    setAddress("");
  }, [setIsCartOpen]);

  // Mientras el carrito está abierto, bloqueamos el scroll del fondo.
  useEffect(() => {
    if (!isCartOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isCartOpen]);

  // Cerramos con la tecla Escape.
  useEffect(() => {
    if (!isCartOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAndReset();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen, closeAndReset]);

  if (!isCartOpen) {
    return null;
  }

  async function handleLoadExample() {
    setExampleError(null);
    const result = await loadExampleCart();

    if (result.error) {
      setExampleError(result.error);
    }
  }

  async function handleConfirm() {
    if (!canConfirm) {
      return;
    }

    setSubmitting(true);
    setError(null);

    const result = await confirmOrder(customerName, address);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    if (result.order) {
      setConfirmedOrder(result.order);
    }
  }

  // Porcentaje del cupo de crédito que quedaría usado con esta orden.
  const creditPercentage = Math.min(
    100,
    Math.round(((creditUsed + totals.total) / creditLimit) * 100),
  );

  return (
    <>
      {/* Fondo oscuro: cierra el carrito al hacer click */}
      <div className="fixed inset-0 z-40 bg-primary/40" onClick={closeAndReset} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-outline-variant bg-surface-container-lowest shadow-2xl sm:w-[460px]"
      >
        {/* Encabezado */}
        <header className="flex items-start justify-between gap-md border-b border-outline-variant px-xl py-lg">
          <div className="flex flex-col gap-xs">
            <div className="flex items-center gap-sm">
              <h2 className="text-headline-md text-on-surface">Carrito</h2>
              <span
                className={`rounded-full px-sm py-xs text-label-sm ${
                  isCompany
                    ? "bg-b2b-tint text-on-b2b-tint"
                    : "bg-b2c-tint text-on-b2c-tint"
                }`}
              >
                {isCompany ? "Empresa (B2B)" : "Particular (B2C)"}
              </span>
            </div>

            {!confirmedOrder && (
              <button
                type="button"
                onClick={handleLoadExample}
                className="text-left text-label-md text-on-surface-variant underline underline-offset-2 hover:text-on-surface"
              >
                Cargar carrito de ejemplo (DummyJSON)
              </button>
            )}

            {exampleError && <p className="text-label-sm text-error">{exampleError}</p>}
          </div>

          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Cerrar carrito"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-base border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Resumen de la orden confirmada */}
        {confirmedOrder ? (
          <div className="flex flex-1 flex-col gap-lg overflow-y-auto px-xl py-lg">
            <div className="flex flex-col items-center gap-sm py-lg text-center">
              <CheckCircle2 className="h-12 w-12 text-success" aria-hidden="true" />
              <h3 className="text-headline-lg text-on-surface">¡Orden confirmada!</h3>
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                Orden #{confirmedOrder.id} ·{" "}
                {new Date(confirmedOrder.createdAt).toLocaleDateString("es-CO")}
              </p>
            </div>

            <div className="flex flex-col gap-sm rounded-md border border-outline-variant bg-surface p-md">
              <SummaryRow label="Cliente" value={confirmedOrder.customerName} />
              <SummaryRow
                label="Entrega"
                value={
                  confirmedOrder.deliveryMethod === "pickup"
                    ? `Recoger en ${confirmedOrder.branchName}`
                    : "Envío a domicilio"
                }
              />
              <SummaryRow label="Dirección" value={confirmedOrder.address} />
              <SummaryRow
                label="Productos"
                value={`${confirmedOrder.lines.reduce((sum, line) => sum + line.quantity, 0)} unidades`}
              />
            </div>

            <div className="flex flex-col gap-xs rounded-md border border-outline-variant p-md">
              <SummaryRow label="Subtotal" value={formatCurrency(confirmedOrder.subtotal)} />
              {confirmedOrder.volumeDiscount > 0 && (
                <SummaryRow
                  label="Descuento por volumen"
                  value={`−${formatCurrency(confirmedOrder.volumeDiscount)}`}
                />
              )}
              <SummaryRow
                label="Envío"
                value={
                  confirmedOrder.shippingCost === 0
                    ? "Gratis"
                    : formatCurrency(confirmedOrder.shippingCost)
                }
              />
              <div className="mt-xs border-t border-outline-variant pt-sm">
                <SummaryRow label="Total" value={formatCurrency(confirmedOrder.total)} highlight />
              </div>
            </div>

            <button
              type="button"
              onClick={closeAndReset}
              className={`w-full rounded-base py-md text-label-lg text-on-primary hover:opacity-90 ${
                isCompany ? "bg-b2b-accent" : "bg-primary"
              }`}
            >
              Seguir comprando
            </button>
          </div>
        ) : (
          <>
            {/* Líneas del carrito */}
            <div className="flex flex-1 flex-col gap-lg overflow-y-auto px-xl py-lg">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center gap-md py-2xl text-center">
                  <ShoppingBag className="h-10 w-10 text-on-surface-variant" aria-hidden="true" />
                  <p className="text-body-md text-on-surface-variant">Tu carrito está vacío.</p>
                  <button
                    type="button"
                    onClick={closeAndReset}
                    className="rounded-base border border-outline-variant px-lg py-sm text-label-md text-on-surface hover:bg-surface-container"
                  >
                    Ver catálogo
                  </button>
                </div>
              ) : (
                cart.map((item) => {
                  const product = products.find((candidate) => candidate.id === item.productId);
                  const line = totals.lines.find((candidate) => candidate.productId === item.productId);

                  if (!product || !line) {
                    return null;
                  }

                  const stock = getStockInBranch(product, branchId);

                  return (
                    <div
                      key={item.productId}
                      className="flex gap-md border-b border-outline-variant pb-lg"
                    >
                      <div className="h-20 w-20 shrink-0 rounded-sm bg-surface-container p-xs">
                        <Image
                          src={product.thumbnail}
                          alt={product.title}
                          width={160}
                          height={160}
                          className="h-full w-full rounded-sm object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col gap-xs">
                        <div className="flex items-start justify-between gap-sm">
                          <div>
                            <h3 className="text-title-md text-on-surface">{product.title}</h3>
                            <p className="text-body-sm text-on-surface-variant tabular-nums">
                              {formatCurrency(line.baseUnitPrice)} / und.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId)}
                            aria-label={`Quitar ${product.title} del carrito`}
                            className="p-xs text-on-surface-variant hover:text-error"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-xs flex items-center justify-between gap-sm">
                          {line.discountPercentage > 0 ? (
                            <span className="rounded-full bg-b2b-tint px-sm py-xs text-label-sm text-on-b2b-tint tabular-nums">
                              -{line.discountPercentage}% dto.
                            </span>
                          ) : (
                            <span className="text-label-sm text-on-surface-variant">
                              {stock} en stock
                            </span>
                          )}

                          <div className="flex items-center gap-md">
                            {/* Controles de cantidad: el "+" no pasa el stock */}
                            <div className="inline-flex items-center rounded-base border border-outline-variant bg-surface">
                              <button
                                type="button"
                                onClick={() => decreaseQuantity(item.productId)}
                                aria-label={`Quitar una unidad de ${product.title}`}
                                className="flex h-7 w-7 items-center justify-center text-on-surface-variant hover:text-on-surface"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-8 text-center text-label-md text-on-surface tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => increaseQuantity(item.productId)}
                                disabled={item.quantity >= stock}
                                aria-label={`Agregar una unidad de ${product.title}`}
                                className="flex h-7 w-7 items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <span className="text-title-md text-on-surface tabular-nums">
                              {formatCurrency(line.lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Aviso de stock insuficiente (por ejemplo, al cambiar de sede) */}
              {stockIssues.length > 0 && (
                <div className="flex flex-col gap-xs rounded-md border border-error bg-error-container p-md text-on-error-container">
                  <p className="flex items-center gap-xs text-label-md">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Stock insuficiente en {branch.name}
                  </p>
                  <ul className="flex flex-col gap-xs text-body-sm">
                    {stockIssues.map((issue) => (
                      <li key={issue.productId}>
                        {issue.title}: pediste {issue.requested} y hay {issue.available}.
                      </li>
                    ))}
                  </ul>
                  <p className="text-label-sm">
                    Ajustá las cantidades o cambiá de sede antes de confirmar.
                  </p>
                </div>
              )}
            </div>

            {/* Pie: totales, cupo y confirmación */}
            <footer className="flex flex-col gap-md border-t border-outline-variant bg-surface px-xl py-lg">
              <div className="flex flex-col gap-xs">
                <SummaryRow label="Subtotal" value={formatCurrency(totals.subtotal)} />

                {isCompany && (
                  <SummaryRow
                    label="Descuento por volumen"
                    value={
                      totals.volumeDiscount > 0
                        ? `−${formatCurrency(totals.volumeDiscount)}`
                        : formatCurrency(0)
                    }
                  />
                )}

                <SummaryRow
                  label="Envío"
                  value={
                    deliveryMethod === "pickup"
                      ? `Gratis · ${branch.name}`
                      : formatCurrency(totals.shippingCost)
                  }
                />

                <div className="mt-xs border-t border-outline-variant pt-sm">
                  <SummaryRow label="Total" value={formatCurrency(totals.total)} highlight />
                </div>
              </div>

              {/* Cupo de crédito: solo B2B */}
              {isCompany && (
                <div className="flex flex-col gap-sm rounded-md border border-outline-variant bg-surface-container-lowest p-md">
                  <div className="flex items-center justify-between gap-sm">
                    <span className="text-label-md text-on-surface">Cupo de crédito</span>
                    <span
                      className={`text-label-md tabular-nums ${
                        creditExceeded ? "text-error" : "text-b2b-accent"
                      }`}
                    >
                      {formatCurrency(creditAvailable)} disponible
                    </span>
                  </div>

                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high"
                    role="progressbar"
                    aria-valuenow={creditPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full ${
                        creditExceeded ? "bg-error" : "bg-b2b-accent"
                      }`}
                      style={{ width: `${creditPercentage}%` }}
                    />
                  </div>

                  <p className="text-body-sm text-on-surface-variant tabular-nums">
                    {formatCurrency(creditUsed)} usados de {formatCurrency(creditLimit)} · esta orden{" "}
                    {formatCurrency(totals.total)}
                  </p>

                  {creditExceeded && (
                    <p className="text-label-sm text-error tabular-nums">
                      Te pasás por {formatCurrency(totals.total - creditAvailable)}.
                    </p>
                  )}
                </div>
              )}

              {/* Datos para la orden */}
              <div className="flex flex-col gap-sm">
                <label htmlFor="customer-name" className="text-label-md text-on-surface">
                  Nombre o empresa
                </label>
                <input
                  id="customer-name"
                  type="text"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder={isCompany ? "Ej: Comercial Andina SAS" : "Ej: Ana Gómez"}
                  className="h-10 rounded-base border border-outline-variant bg-surface-container-lowest px-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
                />

                {deliveryMethod === "delivery" ? (
                  <>
                    <label htmlFor="delivery-address" className="text-label-md text-on-surface">
                      Dirección de entrega
                    </label>
                    <input
                      id="delivery-address"
                      type="text"
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                      placeholder="Ej: Calle 45 #12-30"
                      className="h-10 rounded-base border border-outline-variant bg-surface-container-lowest px-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
                    />
                  </>
                ) : (
                  <p className="rounded-base bg-surface-container px-md py-sm text-body-sm text-on-surface-variant">
                    Recogés en <strong className="text-on-surface">{branch.name}</strong> ·{" "}
                    {branch.address}
                  </p>
                )}
              </div>

              {error && (
                <p className="rounded-base bg-error-container px-md py-sm text-label-sm text-on-error-container">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleConfirm}
                disabled={!canConfirm}
                className={`w-full rounded-base py-md text-label-lg text-on-primary transition-opacity ${
                  isCompany ? "bg-b2b-accent" : "bg-primary"
                } ${canConfirm ? "hover:opacity-90" : "cursor-not-allowed opacity-40"}`}
              >
                {submitting ? "Confirmando..." : "Confirmar orden"}
              </button>

              {!canConfirm && cart.length > 0 && (
                <p className="text-label-sm text-on-surface-variant">
                  Completá el nombre (y la dirección si es envío) para poder confirmar.
                </p>
              )}
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
