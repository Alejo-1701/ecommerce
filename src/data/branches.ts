import type { Branch } from "@/types";

// Las 3 sedes de NexaMarket.
// Cada sede tiene su dirección y su costo de envío a domicilio.
export const BRANCHES: Branch[] = [
  {
    id: "norte",
    name: "Sede Norte",
    address: "Calle 100 #15-20, Bogotá",
    shippingCost: 8000,
  },
  {
    id: "centro",
    name: "Sede Centro",
    address: "Carrera 7 #32-18, Bogotá",
    shippingCost: 6000,
  },
  {
    id: "sur",
    name: "Sede Sur",
    address: "Avenida 68 #45-10, Bogotá",
    shippingCost: 5000,
  },
];

// Sede que se muestra al abrir la tienda.
export const DEFAULT_BRANCH_ID = "norte";

/**
 * Busca una sede por su id.
 * Si el id no existe, devuelve la primera sede para que la app no se rompa.
 */
export function findBranch(branchId: string): Branch {
  return BRANCHES.find((branch) => branch.id === branchId) ?? BRANCHES[0];
}
