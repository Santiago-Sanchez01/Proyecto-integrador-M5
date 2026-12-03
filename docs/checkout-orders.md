# Checkout y pedidos

El Milestone 07 agrega `/checkout`, `/orders` y `/orders/:id` detrás del guard de autenticación. El carrito guarda el destino local al redirigir al acceso. El checkout conserva el formulario en memoria mientras avanzás o volvés entre envío, pago y revisión. La confirmación se muestra en el detalle del pedido y recargarla solo ejecuta una lectura.

## Envío y pago

Las tarifas académicas compartidas entre interfaz y servidor son $5.990 para estándar y $9.990 para express. El envío estándar es gratis desde $150.000 de subtotal. El envío express mantiene su tarifa. Todos los importes se calculan como centavos enteros de ARS. Tarjeta de crédito, débito, Mercado Pago y transferencia son simulaciones y el formulario solo pide seleccionar un método.

## POST /api/orders

La función Node de Vercel recibe JSON de hasta 16 KiB con el encabezado `Authorization: Bearer <ID_TOKEN>`. Firebase Admin verifica el token, incluida su revocación, y toma exclusivamente de él el UID y el correo. El nombre de cuenta se lee de `users/{uid}`.

| Campo          | Contrato                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------- |
| `checkoutId`   | UUID v4 generado una vez por intención.                                                      |
| `items`        | Entre una y cuatro líneas únicas con `productId` y `quantity`. Cantidad entera entre 1 y 99. |
| `shipping`     | `method` estándar o express y `address` de Argentina con los campos del formulario.          |
| `payment`      | `method` admitido y `simulated: true`.                                                       |
| `review`       | Mapa `prices` por producto y `shippingInCents` que el cliente confirmó.                      |
| `cartRevision` | Último `updatedAt` del carrito observado como `segundos:nanosegundos`, o `null`.             |

El éxito y la repetición idempotente devuelven HTTP 200 con `orderId` y `cartCleaned`. Los errores devuelven un `code` sin datos personales, con `Cache-Control: no-store`. HTTP 400 indica datos inválidos, 401 una sesión inválida, 403 un perfil incompleto, 405 un método no admitido, 413 un cuerpo excesivo, 415 un tipo de contenido no admitido y 503 una indisponibilidad. HTTP 409 indica diferencias de precio o tarifa, falta de stock, producto no disponible o conflicto de idempotencia. En `price-changed`, la respuesta incluye una revisión actualizada que requiere confirmación explícita. Un cambio de disponibilidad requiere revisar el carrito.

## Transacción, idempotencia y concurrencia

El ID de la orden es SHA-256 del par UID y checkoutId. La orden guarda una huella canónica de la solicitud que incluye el contenido de la compra, envío, pago y revisión. La revisión del carrito queda fuera de la huella porque describe una condición de limpieza. Repetir el mismo intento devuelve el mismo comprobante. Reutilizar la clave con una intención distinta devuelve un conflicto. La pestaña conserva solo el identificador en `sessionStorage`, por UID. Tras una respuesta ambigua se reintenta con la solicitud original en memoria. Al recargar, primero se consulta por el ID calculado. Si se cierra la pestaña o se borra su almacenamiento, buscá el pedido en **Mis pedidos** antes de empezar otro.

La transacción lee primero orden, perfil, carrito y productos. Valida stock, actividad y precios autoritativos. Si coinciden con la revisión, crea la orden pendiente con snapshots históricos y descuenta todas las unidades en la misma transacción. Los reintentos transaccionales releen el inventario. La operación no reserva stock antes de confirmar ni ejecuta pagos, envíos o notificaciones. El historial usa Timestamp explícito en cada entrada del arreglo.

La transacción ajusta únicamente las cantidades confirmadas y solo si coincide la revisión exacta del carrito de Firestore. Una escritura concurrente obliga a releer la revisión. Si difiere, la orden queda confirmada y el carrito queda disponible para revisión sin intentar un segundo descuento. El estado del carrito puede necesitar reintentarse desde la interfaz ante una desconexión posterior.

El historial carga los 50 pedidos más recientes por UID y fecha descendente usando el índice existente. La interfaz verifica el propietario y las reglas también permiten lectura con claim administrativo. Las escrituras de órdenes desde clientes siguen bloqueadas.

## Estados y retención

`pending` pasa a `processing` o `cancelled`. `processing` pasa a `completed` o `cancelled`. Los dos últimos estados son terminales. La función interna de transición exige un token verificado con `admin: true`. La cancelación actualiza estado, historial e inventario en una transacción y repetirla después del éxito deja el inventario intacto. Los productos inactivos conservan su documento, por lo que pueden recibir la restitución. Ante un documento faltante o stock restaurado fuera del rango, la cancelación se detiene y el operador debe recuperar el inventario antes de reintentar. Las reglas locales impiden eliminar productos, incluso desde el frontend administrativo. Preservá también esa restricción en herramientas privilegiadas. El Milestone 08 puede conectar un endpoint administrativo con estos controles y su auditoría.

## Desarrollo local

1. Iniciá `firebase emulators:start --only auth,firestore --project demo-comic-vault` en una terminal.
2. En otra terminal, asigná `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` y ejecutá `npm run seed:catalog`.
3. Iniciá Vite con `VITE_FIREBASE_USE_EMULATORS=true` en el entorno del proceso. En PowerShell usá `$env:VITE_FIREBASE_USE_EMULATORS='true'` y luego `npm run dev`.
4. Registrá una cuenta de prueba en el emulador, agregá un producto y completá el flujo. Para automatizarlo, ejecutá `firebase emulators:exec --only auth,firestore --project demo-comic-vault "npm run test:emulator"` con los emuladores anteriores detenidos.

El middleware de Vite usa la misma función HTTP y solo se activa con el flag explícito. El Admin SDK exige loopback y el proyecto demo en ese modo. Vercel deja `/api/*` fuera del fallback de la SPA. Firebase Admin está en `api/` y `server/`, fuera de los imports del navegador.

## Publicación pendiente de una autorización consolidada

El [plan de publicación v0.4.0](release-v0.4.0.md) detalla la cuenta dedicada, el rol mínimo, la comprobación del candidato, la secuencia de despliegue y el respaldo de las reglas. La compra de verificación requiere autorización específica.

La configuración local no modifica Firebase ni Vercel de producción.
