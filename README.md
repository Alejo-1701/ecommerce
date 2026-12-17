# NexaMarket

NexaMarket es una tienda web omnicanal de demostración. Permite comprar como **cliente particular (B2C)** o como **empresa (B2B)**, usando el mismo catálogo pero con reglas distintas de precio, descuentos y cupo de crédito.

El proyecto está hecho con Next.js (App Router) y usa datos de [DummyJSON](https://dummyjson.com) para simular productos, carritos y órdenes.

## Qué hace la tienda

- **Cambio de canal:** selector `Particular / Empresa` en la barra superior.
- **Sedes y entrega:** 3 sedes (Norte, Centro, Sur) y opción de recoger en sede o envío a domicilio.
- **Catálogo:** búsqueda por nombre, filtro por categoría, filtro de stock en la sede elegida y ordenamiento por precio o nombre.
- **Ficha de producto:** descripción, precio según canal, stock por sede, descuentos por cantidad (B2B) y selector de cantidad.
- **Pedido rápido (solo B2B):** carga varias referencias en filas y las agrega al carrito en una sola acción.
- **Carrito lateral:** suma/resta unidades sin pasar el stock, cálculo de subtotal, descuento por volumen, envío y total.
- **Cupo de crédito (B2B):** muestra cupo disponible y bloquea la compra si el total lo supera.
- **Confirmación de orden:** valida datos, envía la orden a DummyJSON, descuenta stock/cupo y muestra el resumen.

## Stack

- [Next.js 16](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4
- [lucide-react](https://lucide.dev) (iconos)
- Estado global con React Context (`useState` + `useEffect`)
- Route Handlers de Next.js en `src/app/api/`

## Cómo ejecutar el proyecto

1. Instalar dependencias:

```bash
npm install
```

2. Levantar el servidor de desarrollo:

```bash
npm run dev
```

3. Abrir en el navegador:

[http://localhost:3000](http://localhost:3000)

Para producción:

```bash
npm run build
npm start
```

## Reglas de negocio

| Regla | Valor |
| --- | --- |
| Precio B2C | Precio de detal (base) |
| Precio B2B | 20% menos que el precio de detal |
| Descuento por volumen (B2B) | 10+ unidades: 5% · 20+ unidades: 10% |
| Cupo de crédito empresarial | $ 5.000.000 |
| Envío Sede Norte | $ 8.000 |
| Envío Sede Centro | $ 6.000 |
| Envío Sede Sur | $ 5.000 |
| Recoger en sede | $ 0 |

Notas:
- El descuento por volumen se aplica por línea de producto (según la cantidad de esa referencia).
- El descuento por volumen solo aplica en canal B2B.

## API interna (Route Handlers)

- `GET /api/products`: arma el catálogo con precio B2C/B2B y stock por sede.
- `GET /api/carts`: trae un carrito de ejemplo desde DummyJSON.
- `POST /api/orders`: valida stock y cupo, registra la orden en DummyJSON (`/carts/add`) y devuelve la confirmación.

## Datos y catálogo

- Productos tomados de `https://dummyjson.com/products`.
- El catálogo se filtra a categorías de **ropa, accesorios y tecnología**.
- DummyJSON entrega precios en USD; la app los convierte a COP con una tasa fija de ejemplo (`1 USD = 4.000 COP`) y los redondea a la centena para mostrarlos fácil.
- El stock de cada producto se reparte entre sedes con la proporción: 50% Norte, 30% Centro y 20% Sur.

## Estructura del proyecto

```text
src/
├── app/
│   ├── api/
│   │   ├── products/route.ts
│   │   ├── carts/route.ts
│   │   └── orders/route.ts
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── Navbar.tsx
│   ├── ProductCard.tsx
│   ├── ProductFilters.tsx
│   ├── ProductModal.tsx
│   ├── QuickOrderModal.tsx
│   └── CartDrawer.tsx
├── context/
│   └── StoreContext.tsx
├── data/
│   └── branches.ts
├── lib/
│   ├── calculations.ts
│   └── dummyjson.ts
└── types/
    └── index.ts
```

## Limitaciones (por ser una demo)

- El stock y el cupo de crédito se guardan en **memoria del servidor**: al reiniciar, vuelven al estado inicial.
- No hay autenticación real de usuarios ni base de datos.
- No se persisten órdenes/carritos entre sesiones.
- La integración con DummyJSON es de simulación (no procesa pagos reales).
