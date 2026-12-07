# Milestone 10 — Candidato v0.8.0-rc.1

Esta página conserva la evidencia del candidato. La [revisión de v0.8.0](release-v0.8.0.md) endurece la validación de revisiones heredadas y define el deployment de recuperación antes de permitir migraciones.

## Carrito y recuperación

- Firestore conserva `carts/{uid}`. La primera escritura mediante `PATCH /api/cart` migra el documento a `version: 2`. La lectura sigue aceptando documentos heredados de hasta cuatro líneas. La versión nueva acepta hasta 12 productos distintos y 99 unidades por línea. Mantiene UID, líneas, fecha y un registro acotado de reintentos. Las reglas limitan el acceso al titular, preservan las escrituras heredadas sobre documentos sin versión y bloquean la escritura directa y el borrado de documentos migrados.
- El backend valida el ID Token, incluida revocación, y obtiene el UID de la sesión. Valida tamaño de solicitud, versión, IDs únicos, importes enteros, cantidades y forma de los snapshots. El precio y el stock del snapshot sirven para mostrar el carrito. Checkout recalcula con el catálogo dentro de la transacción de orden.
- La escritura compara el `updatedAt` de revisión antes de actualizar. Si otra sesión ganó, el cliente vuelve a leer y aplica la operación sobre la revisión nueva. Para una respuesta ambigua reenvía exactamente el mismo cuerpo. El servidor conserva hasta 64 identificadores recientes en una ventana de cinco minutos, rechaza reuso del mismo ID con otro cuerpo y bloquea la repetición fuera de ventana. El vencimiento pide revisar el estado confirmado antes de repetir la acción. Los cambios fallidos de cuenta quedan en memoria por UID durante la sesión. Si se cierra la pestaña antes de confirmar una edición, la fuente de recuperación es el carrito confirmado en Firestore.
- El almacenamiento invitado usa una clave v2 separada y lee la anterior cuando todavía no existe una versión nueva. El merge conserva el máximo de unidades según disponibilidad, evita duplicados y conserva por separado las líneas que exceden el máximo. Antes de borrar líneas invitadas, verifica que el borrador sea el mismo y que la escritura de la cuenta haya terminado. La marca de merge vincula el borrador con su UID. Las pestañas recargan cambios por el evento `storage`; donde existen Web Locks se serializan las ediciones invitadas. Ante una revisión local distinta, se solicita repetir la edición sobre el estado actualizado.
- El navegador guarda por UID exclusivamente el identificador aleatorio del intento y su fecha. Puede leer la marca antigua de la pestaña. Los intentos de más de 24 horas se limpian después de consultar al servidor y confirmar que la orden no existe. `GET /api/orders?checkoutId=…` exige una sesión válida y responde con ID de orden, estado e indicador de limpieza del carrito. La creación tiene identidad estable e idempotencia por UID. La confirmación nueva exige que coincidan la revisión y las líneas exactas. Una venta consume esa revisión en la misma transacción que registra la orden y descuenta stock. Una orden recuperada que ya fue procesada, completada o cancelada se abre como detalle histórico.
- La API agregó una lectura autenticada y un `PATCH` autenticado. No se agregaron índices ni variables de entorno. Las credenciales Firebase Admin y R2 siguen en el servidor y conservan su alcance. El checkout continúa simulado.

## Publicación y recuperación

1. Preservar v0.7.0, deployment `dpl_7S1PhXUkNb59fHttAfnTsR5SvBDf`, código `04bbce705e684286e7d65019e8940d83bcf5e784` y ruleset `b2803ccf-fba9-4073-8c57-4f5d1b303ba6`. Respaldar las reglas y confirmar los ocho índices antes de una publicación autorizada.
2. Publicar primero las reglas revisadas. Verificar el checkout v0.7.0 con un carrito heredado y comprobar que los documentos v2 quedan protegidos. Luego preparar un deployment Production sin asignación automática del dominio. Verificar que la identidad de servidor accede a `carts` y que los logs muestran Node 24.x por `engines.node`.
3. Preparar y probar un deployment de recuperación que incluya lector y escritor v2, reglas compatibles, consulta de intento y cancelación de órdenes de 12 líneas. Promover el candidato después de comprobarlo. Para la prueba autenticada que cree una orden se necesita autorización específica.
4. Antes de la primera escritura v2, v0.7.0 sigue siendo la reversión directa. Después de migraciones, usar el deployment compatible del paso anterior. No reactivar reglas heredadas sobre documentos v2 ni recortar carritos. El rollback retiene compras históricas y permite cancelar órdenes ampliadas. v0.7.0 puede servir de fallback de navegación mientras se recupera el servicio de compra; su cliente no sabe operar carritos ampliados. Los datos invitados v2 siguen separados de la clave antigua.

La comprobación local incluye rechazo de escrituras directas de un cliente antiguo sobre un carrito migrado. El deployment compatible de recuperación y su smoke en producción son condiciones de promoción futura.

Si se usa v0.7.0 como fallback después de una migración, la capa de compra debe quedar en mantenimiento o seguir atendida por el backend compatible. Las API antiguas no comprueban el contrato de revisión nuevo y sus cancelaciones solo admiten cuatro líneas.

## Rúbrica y riesgos

| Área            | Evidencia verificable                                                                                       | Riesgo abierto                                                                                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquitectura    | React 18, TypeScript estricto, rutas lazy y guards, Context y reducers de carrito y favoritos               | Mantener el contrato de rutas y el aislamiento conforme se incorporen cambios                                                                                                                     |
| Firebase        | Auth con Firebase, claims verificados, reglas privadas, consultas paginadas y ocho índices en la línea base | Verificar las reglas del candidato en el proyecto oficial tras aprobación                                                                                                                         |
| Ciclo académico | Carrito, checkout sin cobros, historial, administración y restitución transaccional                         | Preparar una demo de recuperación de respuesta y cancelación en emulador                                                                                                                          |
| Medios          | BFF con carga firmada, verificación y WebP en Cloudflare R2 privado                                         | La consigna original pedía AWS S3. La verificación administrativa de AWS bloqueó CloudFront. Está pendiente la aceptación docente de R2. Los permisos de imágenes comerciales se gestionan aparte |
| Entrega         | README, setup, historial, runbooks y registro de IA reproducibles                                           | No se localizó la rúbrica oficial completa en los materiales disponibles. La revisión cubre los requisitos informados y deja pendiente el cotejo de ponderaciones o entregables externos          |

## Seguridad operativa

El ID del documento y el rol provienen de autenticación verificada en las funciones. Los guards de React acompañan las reglas y las comprobaciones del servidor. Las respuestas de compra y carrito llevan `no-store` y errores de dominio acotados. La entrega R2 mantiene namespace publicado, control de hash, tamaño y cabeceras, mientras que la carga requiere claim y revocación verificada. Se conservan cuota y vencimiento de la carga firmada. El rate limit de reintentos del carrito limita por documento las escrituras aceptadas, pero no reemplaza controles de consumo a nivel de plataforma.

La línea base v0.7.0 usó Node 24.x en Vercel con Firebase Admin 14.5.1 y Sharp 0.35.6. El candidato conserva sus versiones y requiere nueva evidencia de runtime en un deployment de prueba. [Transacciones de Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions) · [Runtime Node.js en Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

## Accesibilidad de la prueba

Se verificó Chrome con Firebase Emulator a 393, 768 y 1440 px para invitado, cliente y administrador. Se comprobó foco al abrir la vista rápida, Tab en su interior, Escape, restitución de foco y control de cierre de 44 px. Con movimiento reducido, el navegador informó la preferencia y aplicó transiciones prácticamente nulas. El árbol de accesibilidad expuso el nombre del diálogo, los campos de checkout, el paso actual, la alerta de validación y la navegación administrativa. El error de envío llevó el foco al resumen. Se incorporaron claves de autocompletado y gestión de foco al navegar en el panel.

La revisión puntual de contraste dio 17,45:1 para texto principal sobre fondo, 6,65:1 para texto secundario sobre superficie, 7,20:1 para dorado sobre superficie elevada y 5,16:1 para texto atenuado sobre el fondo. El entorno permitió inspeccionar el árbol de accesibilidad de Chrome y careció de una forma de verificar la salida hablada del Narrador de Windows. La revisión no constituye una auditoría de conformidad integral. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Controles y cobertura

Se ejecutaron 502 pruebas unitarias en 46 archivos y 23 casos de emulador en cuatro suites. La cobertura global unitaria quedó en 69,69 % de líneas y 61,34 % de ramas, frente a 70,60 % y 63,27 % de v0.7.0. La ejecución con emulador mide por separado el código de servidor cubierto por reglas, Auth y transacciones reales locales.

| Módulo                                | Medición              |  Líneas |   Ramas |
| ------------------------------------- | --------------------- | ------: | ------: |
| Reducer de carrito                    | Vitest                |   100 % | 88,57 % |
| Servicio de carrito                   | Vitest                | 61,81 % | 36,73 % |
| Proveedor de carrito                  | Vitest                | 67,81 % | 58,04 % |
| Proveedor de Mi Bóveda                | Vitest                | 87,35 % | 68,62 % |
| Checkout UI                           | Vitest                | 81,67 % | 70,00 % |
| Recuperación de checkout en navegador | Vitest                | 53,12 % | 46,03 % |
| Cart write y CAS                      | Emulador              | 96,42 % | 94,11 % |
| Validador de escritura de carrito     | Emulador              |   100 % |   100 % |
| Handler de órdenes                    | Emulador              | 82,75 % | 65,21 % |
| Transacciones de órdenes              | Emulador              | 95,95 % | 84,15 % |
| Endpoint de estado administrativo     | Emulador              | 83,33 % | 71,42 % |
| Carga y finalización de catálogo      | Emulador, R2 simulado | 83,78 % | 84,21 % |
| Adaptador R2                          | Vitest                | 97,82 % | 92,15 % |

Las pruebas de reglas del emulador cubrieron aislamiento de wishlist y límite por consulta. El límite de 60 entradas totales continúa en la UI. Las pruebas del emulador verificaron una compra de cinco líneas, recuperación autenticada, doble envío, rechazo de una segunda orden con la misma revisión y cancelación repetida con una sola restitución. También rechazaron un cliente y un administrador deshabilitado en la finalización de medios.

Formato, TypeScript, ESLint, build y revisión de Git aprobados. npm informó cero vulnerabilidades y cero scripts de instalación pendientes. El escaneo de valores locales en Git, bundle y logs no encontró coincidencias y el bundle web no incluyó marcadores de módulos de almacenamiento servidor.

## Rendimiento de laboratorio

Dos builds minificados con la misma instrumentación local y datos sembrados en Firestore Emulator. Chrome headless a 393 × 850, caché HTTP deshabilitada, gzip, 50 ms de latencia simulada, 5 Mbps de descarga y CPU ×2. Se midió transferencia de JS de la app con Resource Timing y LCP/CLS con PerformanceObserver. Las mediciones de LCP y CLS son de laboratorio. La caché, red y datos de usuarios reales pueden producir otros resultados.

El contenido reserva altura durante la carga para evitar que el pie aparezca y se desplace al resolver la ruta. Las estanterías de Home solicitan cuatro documentos por consulta frente a los 13 de lectura anticipada anteriores. El máximo pedido por ambas estanterías bajó de 26 a 8 documentos. Catálogo y detalle conservan Firebase Web y sus lecturas de servidor. Las rutas de administración y checkout siguen diferidas. El SDK Web conserva la advertencia de Vite, con 740,63 kB minificados en el build de producción del candidato.

| Ruta     | JS transferido, bytes | LCP mediano, ms |   CLS mediano |
| -------- | --------------------: | --------------: | ------------: |
| Home     |     270.528 → 270.914 |     1.216 → 916 | 0,063 → 0,062 |
| Catálogo |     272.753 → 273.138 |       990 → 904 | 0,872 → 0,069 |
| Detalle  |     274.125 → 274.509 |   1.378 → 1.078 | 0,741 → 0,062 |

Se informan dos pares completos del último ensayo. La tercera repetición quedó incompleta por un timeout de datos en el emulador y se excluyó de la comparación. El JS total de los builds de laboratorio pasó de 1.075.809 a 1.080.462 bytes minificados y de 306.216 a 307.813 bytes gzip. La mejora de CLS fue consistente en los ensayos completos. La muestra de LCP es pequeña y no permite afirmar una mejora equivalente en producción.
