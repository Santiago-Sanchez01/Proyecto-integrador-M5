# COMIC VAULT

E-commerce académico argentino de cómics, coleccionables y merchandising. Proyecto Integrador del Módulo 5.

## Desarrollo local

Usá Node.js 24 y npm 11. Instalá con `npm ci`. Copiá `.env.example` a `.env.local` y completá los valores públicos de la app web de Firebase. Ejecutá `npm run dev` para abrir Vite.

La tienda incluye Home, catálogo con paginación Firestore, ficha de producto y flujos de autenticación y perfil. Para probar estos recorridos con el catálogo local y sin credenciales de producción, seguí la [guía de storefront y emuladores](docs/storefront-auth.md).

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
