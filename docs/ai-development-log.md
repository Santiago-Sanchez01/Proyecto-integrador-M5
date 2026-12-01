# Registro de desarrollo con IA

## 1 de diciembre de 2026

### Prompt recibido

«COMIC VAULT — Milestone 02 & 03: Domain Closure and Firebase Data Layer». El pedido abarcó los bloques 16 a 22. Incluyó inspeccionar y preservar el trabajo local, resolver la alerta crítica de `cross-spawn` con el cambio mínimo, modelar cuatro colecciones, agregar reglas, índices y servicios, preparar un seed de 30 productos, cubrir comportamiento con mocks y emulador y cerrar la auditoría con evidencia. Se solicitó mantener React 18 y TypeScript estricto, dejar el checkout bajo un contrato de servidor y evitar cambios de credenciales, despliegues, datos de producción, commits y push. Este registro resume ese pedido.

### Diagnóstico y decisiones

- El repositorio está en `comic-vault/`. La rama local era `main` y el estado inicial incluía modelos, utilidades, pruebas y cambios de configuración del Bloque 16. El remoto coincide con el repositorio indicado.
- Node.js 24.20.0 y npm 11.19.0. ESLint 10.15.0 resolvía `cross-spawn@7.0.6` mediante `^7.0.6`. El comando de simulación de npm informó cero cambios. Se simuló una sustitución dirigida usando los metadatos del registro para 7.1.0 y se verificó que cambiara únicamente la entrada de esa dependencia. El manifiesto conserva las políticas de instalación y el override de gRPC. [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- Se agregaron documentos de persistencia, validación y adaptación de snapshots, operaciones de productos, perfiles y carritos, lecturas de órdenes y el contrato de mutaciones privilegiadas. Las reglas usan un claim administrativo y mantienen la escritura de órdenes fuera del cliente. El seed valida todo el catálogo antes de intentar su escritura transaccional en el emulador.
- El sandbox bloqueó el proceso de esbuild inicialmente. Se ejecutó Vitest y el build con el permiso correspondiente. El emulador rechazó el BOM del archivo inicial de reglas. Se guardó como UTF-8 sin BOM. La JVM en español ocultaba el mensaje de límite de expresiones con un error de recursos, por lo cual se reinició con locale en inglés. Las pruebas de carga máxima guiaron el límite de líneas del carrito y permitieron corregir la preparación de fixtures repetibles.

### Verificaciones

- `npm ci` completó la instalación de 443 paquetes. `npm ls cross-spawn` confirmó 7.1.0 bajo ESLint. `npm audit` devolvió cero vulnerabilidades y `npm install-scripts ls` informó cero scripts sin revisar.
- `npm run test` aprobó 393 casos en 27 suites, con los 376 casos iniciales conservados.
- La verificación real del emulador se ejecutó con el SDK web, el JAR 1.22.0 y Java 21. Las primeras iteraciones expusieron fallas de reglas y de preparación de fixtures.
- `npm run build`, `npm run lint` y `npm run typecheck` aprobaron. La cobertura ejecutable incluye los nuevos módulos.
- La suite de integración aprobó cinco casos en dos pasadas consecutivas sobre una instancia descartable. Se verificaron creación y actualización de productos, permisos de lectura pública, roles, aislamiento de carritos y órdenes, paginación y seed idempotente. El comando de seed en la instancia ya sembrada devolvió 0 creados y 30 omitidos.
- La revisión de Git encontró únicamente el ejemplo de variables de entorno entre los archivos rastreados de configuración sensible. La búsqueda de patrones de credenciales y llaves privadas no devolvió coincidencias. Se encontraron cero archivos de prueba vacíos. `git diff --check` aprobó.
- Ninguna operación usó Firestore de producción. La verificación de índices en staging y el backend transaccional de órdenes quedan pendientes.
- La cobertura unitaria final fue 80,05 % de líneas, 77,41 % de sentencias, 78,57 % de funciones y 79,88 % de ramas. El reporte unitario no incorpora la ejecución del emulador. Quedan ramas de escrituras administrativas, creación y edición de perfiles, transacciones de carrito y conflictos o reintentos para ampliar.

### Revisión de cierre de Fase 02

- Se probó ampliar a cinco líneas de carrito y cinco imágenes de producto con campos opcionales. El emulador rechazó escrituras válidas por el presupuesto de 1.000 expresiones. Se mantuvieron ambos máximos en cuatro como decisión temporal.
- La búsqueda mantiene el intervalo del prefijo en cada página y admite reutilizar el cursor con variantes equivalentes tras normalizar. Se verificaron 13 productos con el mismo nombre en dos páginas, sin duplicados.
- Las reglas limitan las claves de las imágenes del carrito. El mapper rechaza entradas del historial de órdenes fuera de la vida de la orden. El claim `admin` sigue siendo la fuente de autorización y el rol de perfil queda como proyección.
- Se documentaron el aprovisionamiento manual del primer administrador y la estrategia de implementación del próximo milestone. Se usó exclusivamente el emulador para las escrituras de verificación.
- `npm ci` reinstaló 443 paquetes. `npm audit` informó cero vulnerabilidades y `npm install-scripts ls` informó cero scripts sin revisar. Formato, TypeScript, lint y build aprobaron.
- Las suites unitarias y de cobertura aprobaron 393 casos en 27 archivos. Cobertura unitaria de 80,11 % de líneas, 80,74 % de ramas, 77,46 % de sentencias y 78,57 % de funciones. El emulador aprobó 6 casos.
