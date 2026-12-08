# COMIC VAULT

E-commerce académico argentino de cómics, coleccionables y merchandising. Proyecto Integrador del Módulo 5.

Producción oficial · [Comic Vault](https://proyecto-integrador-m5.vercel.app/)

La [versión 0.9.0](docs/release-v0.9.0.md) integra los recursos de la portada, categorías, universos y piezas de colección. La [dirección artística](docs/homepage-art-direction.md) detalla la procedencia disponible y el estado de los permisos de terceros.

El checkout de compra simulada y el historial de pedidos están disponibles en producción. Consultá el [plan de publicación de v0.4.0](docs/release-v0.4.0.md) para conocer su historial de despliegue y recuperación.

La [versión 0.6.0](docs/release-v0.6.0.md) integra la gestión de imágenes del [panel administrativo](docs/admin-dashboard.md) con Cloudflare R2 privado. Firebase verifica el claim de administrador y el backend valida y publica las imágenes como WebP. En local se puede probar con emuladores sin credenciales R2. El cambio de proveedor respondió al bloqueo de verificación de la cuenta AWS y todavía requiere aceptación académica. Consultá la [decisión de arquitectura](docs/adr/001-cloud-storage-provider.md), la [resolución de filtros](docs/admin-filters-hotfix.md) y el [registro histórico de infraestructura AWS](docs/aws-catalog-media.md).

## Desarrollo local

[Premium Experience](docs/premium-experience.md) incorpora Mi Bóveda y vista rápida. El [procedimiento de publicación v0.7.0](docs/release-v0.7.0.md) documenta las reglas requeridas y los destinos de recuperación.

El [candidato del Milestone 10](docs/release-candidate.md) documenta el carrito de doce líneas, la recuperación del checkout, las verificaciones y los pasos de migración.

El [procedimiento v0.8.0](docs/release-v0.8.0.md) detalla la activación gradual, la recuperación compatible con v2 y la evidencia para la entrega académica.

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
npm run test:emulator
npm run test:coverage
npm run build
npm audit
npm install-scripts ls
```

Con Authentication y Firestore Emulator iniciados para `demo-comic-vault`, ejecutá `npm run test:emulator` y `npm run seed:catalog`. Corré la suite de emuladores de manera independiente de las pruebas unitarias.

La documentación incluye el [procedimiento de aprovisionamiento administrativo](docs/admin-provisioning.md) y el [plan de referencia de los milestones 04 y 05](docs/next-milestone.md).
