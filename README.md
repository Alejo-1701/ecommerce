# NexaMarket

Tienda omnicanal de demostración con dos canales de venta:

- **Particular (B2C):** precio de detal, sin descuentos por cantidad ni cupo de crédito.
- **Empresa (B2B):** precio mayorista, descuentos por cantidad, pedido rápido y cupo de crédito.

Los productos, precios y stock de ejemplo se construyen a partir de [DummyJSON](https://dummyjson.com).

## Funcionalidades

- Cambiar entre canal **Particular** y **Empresa** desde la barra superior.
- Elegir **sede** (Norte, Centro o Sur) y forma de entrega (**recoger en sede** o **envío a domicilio**).
- Catálogo con buscador, filtro por categoría, filtro de stock en la sede elegida y tres formas de ordenar.
- Ficha de producto con descripción, stock en las tres sedes, tabla de descuentos por cantidad (B2B) y selector de cantidad.
- **Pedido rápido (B2B):** cargar varias referencias en filas, ver el descuento y el subtotal de cada fila, y agregarlas todas al carrito.
- **Carrito lateral:** sumar y restar unidades (sin pasar el stock de la sede), quitar productos y cargar un carrito de ejemplo de DummyJSON.
- Aviso claro cuando el carrito tiene más unidades de las disponibles en la sede elegida.
- Validación del **cupo de crédito** para empresas antes de confirmar.
- Confirmación de la orden con resumen, descuento de stock y limpieza del carrito.

## Stack

- [Next.js](https://nextjs.org) (App Router) con TypeScript
- Tailwind CSS
- [lucide-react](https://lucide.dev) para los iconos
- Estado global con React Context (`useState` + `useEffect`)
- Route Handlers de Next.js como backend (`src/app/api/`)

## Cómo correr el proyecto

```bash
npm install
npm run dev
```

La tienda queda disponible en `http://localhost:3000`.

Para probar la versión de producción:

```bash
npm run build
npm start
```

## Estructura

```text
src/
├── app/
│   ├── api/
│   │   ├── products/route.ts   # GET  /api/products
│   │   ├── carts/route.ts      # GET  /api/carts
│   │   └── orders/route.ts     # POST /api/orders
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css             # tokens del design system
├── components/
│   ├── Navbar.tsx
│   ├── ProductCard.tsx
│   ├── ProductFilters.tsx
│   ├── ProductModal.tsx
│   ├── QuickOrderModal.tsx
│   └── CartDrawer.tsx
├── context/
│   └── StoreContext.tsx        # estado global de la tienda
├── data/
│   └── branches.ts             # las 3 sedes y sus costos de envío
├── lib/
│   ├── calculations.ts         # precios, descuentos y totales
│   └── dummyjson.ts            # contacto con DummyJSON
└── types/
    └── index.ts
```

## Reglas de negocio

| Regla | Valor |
| --- | --- |
| Precio mayorista (B2B) | 20% menos que el precio de detal |
| Descuento por cantidad | 10+ unidades: 5% · 20+ unidades: 10% |
| Cupo de crédito empresarial | $ 5.000.000 |
| Envío a domicilio | Sede Norte $ 8.000 · Sede Centro $ 6.000 · Sede Sur $ 5.000 |
| Recoger en sede | Sin costo |

El descuento por volumen se calcula por producto (según la cantidad de esa línea) y solo aplica en B2B.

## Rutas de API

- `GET /api/products`: devuelve el catálogo con precio B2C, precio B2B, stock por sede y el cupo de crédito ya usado.
- `GET /api/carts`: trae un carrito de ejemplo desde DummyJSON.
- `POST /api/orders`: valida los datos, el stock y el cupo, envía la orden a DummyJSON (`/carts/add`) y devuelve la orden confirmada con estado `201`. Si algo falla devuelve `400` con un mensaje claro.

## Datos de ejemplo

- Los productos vienen de `https://dummyjson.com/products` y se filtran a las categorías de la tienda: **ropa, accesorios y tecnología** (alrededor de 100 referencias).
- El precio de DummyJSON está en dólares: se convierte a pesos con una tasa de ejemplo de 4.000 y se redondea a la centena.
- El stock de cada producto se reparte entre las sedes en proporción 50% Norte, 30% Centro y 20% Sur.
- Al confirmar una orden, los ítems se envían a `https://dummyjson.com/carts/add` como simulación de un servicio externo.

## Limitaciones

Este proyecto es una demostración, sin base de datos:

- El stock y el cupo de crédito se guardan **en memoria del servidor**. Al reiniciar el servidor vuelven a su estado inicial.
- No hay autenticación: el canal y el cupo se manejan del lado del cliente y se validan de nuevo en el servidor.
- No se persisten órdenes ni carritos entre sesiones.
