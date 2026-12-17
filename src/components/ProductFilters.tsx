"use client";

import { Search } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export type SortOption = "price-asc" | "price-desc" | "name";

type ProductFiltersProps = {
  query: string;
  onQueryChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
  onlyAvailable: boolean;
  onOnlyAvailableChange: (value: boolean) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  resultCount: number;
  totalCount: number;
};

// Barra de filtros del catálogo: buscar, categoría, stock y orden.
export default function ProductFilters({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  categories,
  onlyAvailable,
  onOnlyAvailableChange,
  sort,
  onSortChange,
  resultCount,
  totalCount,
}: ProductFiltersProps) {
  const { branch, channel } = useStore();

  return (
    <section
      aria-label="Filtros de catálogo"
      className="flex flex-col gap-md rounded-md border border-outline-variant bg-surface-container-lowest p-md"
    >
      <div className="flex flex-wrap items-center gap-md">
        {/* Buscador */}
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-md top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar por nombre..."
            aria-label="Buscar productos por nombre"
            className="h-10 w-full rounded-base border border-outline-variant bg-surface pl-3xl pr-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
          />
        </div>

        {/* Categoría */}
        <label className="sr-only" htmlFor="category-select">
          Filtrar por categoría
        </label>
        <select
          id="category-select"
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
          className="h-10 rounded-base border border-outline-variant bg-surface pl-md pr-2xl text-body-md text-on-surface focus:border-primary focus:ring-0"
        >
          <option value="all">Todas las categorías</option>
          {categories.map((categoryName) => (
            <option key={categoryName} value={categoryName}>
              {categoryName}
            </option>
          ))}
        </select>

        {/* Solo disponibles en la sede */}
        <label className="inline-flex cursor-pointer select-none items-center gap-sm rounded-base px-md py-sm hover:bg-surface-container">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(event) => onOnlyAvailableChange(event.target.checked)}
            className={`h-4 w-4 rounded-sm border-outline focus:ring-0 ${
              channel === "b2b" ? "text-b2b-accent" : "text-b2c-accent"
            }`}
          />
          <span className="text-body-md text-on-surface">
            Solo disponibles en {branch.name}
          </span>
        </label>

        {/* Orden */}
        <div className="flex items-center gap-sm">
          <span className="text-body-sm text-on-surface-variant">Ordenar:</span>
          <label className="sr-only" htmlFor="sort-select">
            Ordenar productos
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
            className="h-10 rounded-base border border-outline-variant bg-surface pl-md pr-2xl text-label-md text-on-surface focus:border-primary focus:ring-0"
          >
            <option value="price-asc">Precio: menor a mayor</option>
            <option value="price-desc">Precio: mayor a menor</option>
            <option value="name">Nombre (A-Z)</option>
          </select>
        </div>
      </div>

      <p className="text-body-sm text-on-surface-variant tabular-nums">
        Mostrando {resultCount} de {totalCount} referencias
      </p>
    </section>
  );
}
