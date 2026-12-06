# COMIC VAULT

E-commerce académico argentino de cómics, coleccionables y merchandising. Proyecto Integrador del Módulo 5.

Producción oficial · [Comic Vault](https://proyecto-integrador-m5.vercel.app/)

La versión 0.4.0 agrega el checkout de compra simulada y el historial de pedidos. Consultá el [plan de publicación de v0.4.0](docs/release-v0.4.0.md) para conocer el estado de la infraestructura y las verificaciones pendientes.

El [panel administrativo del Milestone 08](docs/admin-dashboard.md) está publicado en v0.5.0. El [candidato v0.6.0](docs/release-v0.6.0.md) prepara imágenes en Cloudflare R2 privado y se puede probar en local con emuladores sin credenciales R2. Consultá la [decisión de arquitectura](docs/adr/001-cloud-storage-provider.md), el [plan independiente de filtros](docs/admin-filters-hotfix.md) y el [registro histórico de infraestructura AWS](docs/aws-catalog-media.md).

## Desarrollo local

Usá Node.js 24 y npm 11. Instalá con `npm ci`. Copiá `.env.example` a `.env.local` y completá los valores públicos de la app web de Firebase. Ejecutá `npm run dev` para abrir Vite.

La tienda incluye Home, catálogo con paginación Firestore, ficha de producto, carrito persistente y flujos de autenticación y perfil. Para probar estos recorridos con el catálogo local y sin credenciales de producción, seguí la [guía de storefront y emuladores](docs/storefront-auth.md).

El [carrito y su estrategia de sincronización](docs/shopping-experience.md) se prueban en el entorno demo. El [registro de integración de producción](docs/production-integration.md) incluye el diagnóstico previo y el procedimiento de recuperación.

El [checkout y el historial de pedidos](docs/checkout-orders.md) se pueden recorrer con emuladores. La guía explica el pago simulado, el contrato de la función Node, las transacciones de stock y el procedimiento de publicación pendiente.

La capa Firestore separa los tipos de dominio, la validación de documentos y los servicios de productos, perfiles, carritos y órdenes. Consultá el [modelo, las reglas y las instrucciones de seed](docs/firestore-data-layer.md) y el [registro de implementación](docs/ai-development-log.md).

## Verificación local

```bash
npm run format
npm run format:check
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run build
npm audit
npm install-scripts ls
```

Con Authentication y Firestore Emulator iniciados para `demo-comic-vault`, ejecutá `npm run test:emulator` y `npm run seed:catalog`. Corré la suite de emuladores de manera independiente de las pruebas unitarias.

La documentación incluye el [procedimiento de aprovisionamiento administrativo](docs/admin-provisioning.md) y el [plan de referencia de los milestones 04 y 05](docs/next-milestone.md).
