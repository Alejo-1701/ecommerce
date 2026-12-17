"use client";

import { Building2, ShoppingBag, User, Zap } from "lucide-react";
import { BRANCHES } from "@/data/branches";
import { useStore } from "@/context/StoreContext";
import { formatCurrency } from "@/lib/calculations";

// Barra superior: cambia de canal, de sede, de forma de entrega y abre el carrito.
export default function Navbar() {
  const {
    channel,
    setChannel,
    branchId,
    branch,
    setBranchId,
    deliveryMethod,
    setDeliveryMethod,
    totalUnits,
    creditAvailable,
    setIsCartOpen,
    setIsQuickOrderOpen,
  } = useStore();

  const isCompany = channel === "b2b";

  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-md px-4 py-2 md:h-16 md:px-2xl md:py-0">
        {/* Logo */}
        <a href="#" className="flex shrink-0 items-center gap-sm">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="10" height="10" rx="2" fill="#18181B" />
            <rect x="16" y="2" width="10" height="10" rx="2" fill={isCompany ? "#14532D" : "#C2410C"} />
            <rect x="2" y="16" width="10" height="10" rx="2" fill="#E7E5E4" />
            <rect x="16" y="16" width="10" height="10" rx="2" fill="#18181B" />
          </svg>
          <span className="text-headline-md text-on-surface">NexaMarket</span>
        </a>

        {/* Canal + entrega + sede */}
        <div className="flex flex-wrap items-center gap-md">
          {/* Selector Particular / Empresa */}
          <div
            role="group"
            aria-label="Modo de compra"
            className="inline-flex items-center gap-xs rounded-md border border-outline-variant bg-surface-container p-xs"
          >
            <button
              type="button"
              aria-pressed={!isCompany}
              onClick={() => setChannel("b2c")}
              className={`flex items-center gap-xs rounded-base px-md py-xs text-label-md transition-colors ${
                !isCompany
                  ? "bg-b2c-accent text-on-b2c-accent"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              Particular
            </button>
            <button
              type="button"
              aria-pressed={isCompany}
              onClick={() => setChannel("b2b")}
              className={`flex items-center gap-xs rounded-base px-md py-xs text-label-md transition-colors ${
                isCompany
                  ? "bg-b2b-accent text-on-b2b-accent"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Empresa
            </button>
          </div>

          {/* Forma de entrega */}
          <div
            role="group"
            aria-label="Método de entrega"
            className="inline-flex items-center gap-xs rounded-md border border-outline-variant bg-surface-container p-xs"
          >
            <button
              type="button"
              aria-pressed={deliveryMethod === "pickup"}
              onClick={() => setDeliveryMethod("pickup")}
              className={`rounded-base px-md py-xs text-label-md transition-colors ${
                deliveryMethod === "pickup"
                  ? "bg-surface-container-lowest text-on-surface shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Recoger en sede
            </button>
            <button
              type="button"
              aria-pressed={deliveryMethod === "delivery"}
              onClick={() => setDeliveryMethod("delivery")}
              className={`rounded-base px-md py-xs text-label-md transition-colors ${
                deliveryMethod === "delivery"
                  ? "bg-surface-container-lowest text-on-surface shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Envío a domicilio
            </button>
          </div>

          {/* Sede */}
          <label className="sr-only" htmlFor="branch-select">
            Seleccionar sede
          </label>
          <select
            id="branch-select"
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
            className="h-9 rounded-base border border-outline-variant bg-surface-container-lowest pl-md pr-2xl text-label-md text-on-surface focus:border-primary focus:ring-0"
          >
            {BRANCHES.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        {/* Acciones de la derecha */}
        <div className="flex shrink-0 items-center gap-sm">
          {/* Cupo de crédito: solo para empresas */}
          {isCompany && (
            <span className="hidden items-center gap-xs rounded-full border border-outline-variant bg-b2b-tint px-md py-xs text-label-md text-on-b2b-tint lg:inline-flex">
              <span className="h-2 w-2 rounded-full bg-b2b-accent" aria-hidden="true" />
              Cupo: {formatCurrency(creditAvailable)}
            </span>
          )}

          {/* Pedido rápida: solo para empresas */}
          {isCompany && (
            <button
              type="button"
              onClick={() => setIsQuickOrderOpen(true)}
              className="inline-flex items-center gap-xs rounded-base border border-outline-variant bg-surface-container-lowest px-md py-sm text-label-md text-on-surface hover:bg-surface-container"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Pedido Rápido</span>
            </button>
          )}

          {/* Carrito */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center gap-sm rounded-base bg-primary px-md py-sm text-label-md text-on-primary hover:opacity-90"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Carrito
            {totalUnits > 0 && (
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-xs text-label-sm tabular-nums ${
                  isCompany ? "bg-b2b-accent text-on-b2b-accent" : "bg-b2c-accent text-on-b2c-accent"
                }`}
              >
                {totalUnits}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* En móvil mostramos la sede elegida como referencia rápida */}
      <p className="border-t border-outline-variant px-4 py-1 text-label-sm text-on-surface-variant md:hidden">
        {branch.name} · {branch.address}
      </p>
    </header>
  );
}
