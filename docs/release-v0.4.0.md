# Publicación v0.4.0

Publicado el 3 de diciembre de 2026. Destino: `Santiago-Sanchez01/Proyecto-integrador-M5`, rama `main`, Firebase `comic-vault-ecomerce` (proyecto `276013435510`) y Vercel `santiago-sanchez01/proyecto-integrador-m5` (`prj_I8DzERErPWdPxMYcP2i9T4roK1bO`). La URL oficial es https://proyecto-integrador-m5.vercel.app/.

## Resultado de publicación

- Cuenta `comic-vault-checkout` creada con un único binding al rol personalizado de los cinco permisos indicados abajo. El proyecto es independiente de una organización. Se verificaron la definición del rol y su asignación. Las tres variables de Firebase Admin figuran como sensibles y exclusivas de Production. La clave se transfirió en memoria sin escribir un archivo de credenciales. La comprobación adicional mediante un token de servicio no terminó y el smoke autenticado sigue pendiente.
- Las reglas activas corresponden a `25d05385-0e32-4b4b-ac62-be8f5686f79b`. Se publicaron antes del push. Los índices y los documentos de inventario se conservaron.
- Commits publicados: `a23fd81`, `7bbfa30`, `01a8041`, `e353a81` y `529ddc1`. Los dos últimos corrigen imports ESM y habilitan `require(esm)` en el runtime Node de Vercel. El deployment activo es `dpl_8Cnp7x6t5j3xj2gzFWdcrFPFoibR`, asociado a `529ddc1`.
- El smoke sin compra devuelve HTTP 405 para GET del handler y 401 para POST sin token y con token inválido. El SKU de referencia conserva 17 unidades. El Project Owner pospuso la compra hasta que la cancelación administrativa esté publicada, auditada y autorizada.

## Estado previo

- El remoto `main` y el deployment Production Ready `dpl_EicAixcvmTp427Nws9tQ8EEigeRK` parten de v0.3.0. El SHA remoto es `85236ffd875601d5331ed678cc020113b4b3747c`.
- Firestore tiene 30 productos activos y seis índices compuestos `READY`. Auth mantiene Email/Password y Google habilitados con el dominio oficial autorizado. El plan figura sin facturación asociada.
- La release de reglas apunta al ruleset `0e6533d7-8ef4-4715-ab76-81184363a5e5`. Su copia local de recuperación está en `node_modules/.tmp/firestore-production-before.rules` (SHA-256 `2a63b54152e86d39a2e794f0e224f56ce9d1f11a8beba063c9bded772f457307`). La única diferencia con el candidato es el bloqueo del borrado físico de productos. Las reglas conservan lectura pública de activos, perfiles y carritos privados, lectura de órdenes por propietario o administrador, y escrituras de órdenes exclusivas del backend.
- Vercel configura Node 26.x por defecto. El candidato fija `engines.node` en `24.x`, la versión probada, para este release. Production tiene las seis variables públicas de Firebase Web y expone las variables de sistema. Las tres variables de Firebase Admin están pendientes. Confirmá el runtime efectivo en el nuevo deployment. [Versiones de Node.js en Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- El smoke previo confirmó en Chrome las secciones de Home, catálogo paginado de 30 productos, búsqueda, detalle, carrito invitado y su persistencia, y pantallas públicas de autenticación. `/checkout`, `/orders` y el detalle de pedido redirigen al invitado a `/login` con destino de retorno local. `GET /api/orders` devuelve el HTML de la SPA y los POST devuelven 405 de la plataforma. El handler de checkout sigue pendiente de publicación.

## Identidad del backend

Se evaluó Workload Identity Federation con OIDC de Vercel. Está disponible en todos los planes de Vercel. Requiere habilitar y configurar las APIs y el proveedor de Google Cloud, restringir emisor, audiencia y sujeto al proyecto y entorno Production, y adaptar el acceso a credenciales. En Firebase Admin 14.5.1, Auth puede usar una credencial personalizada pero `getFirestore(app)` exige certificado o Application Default Credentials. El token OIDC está ligado a la solicitud. Integrar y probar esa renovación en ambos clientes requiere un cambio de backend separado. Para este release se propone el certificado de la implementación ya probada, con una cuenta dedicada y sin cambio de plan. [OIDC en Vercel](https://vercel.com/docs/oidc/gcp) · [Configuración de Firebase Admin](https://firebase.google.com/docs/admin/setup)

Cuenta propuesta: `comic-vault-checkout@comic-vault-ecomerce.iam.gserviceaccount.com`. Rol personalizado `projects/comic-vault-ecomerce/roles/comicVaultCheckout`.

| Permiso                     | Uso                                                                        |
| --------------------------- | -------------------------------------------------------------------------- |
| `datastore.databases.get`   | Iniciar y revertir transacciones.                                          |
| `datastore.entities.get`    | Leer por ID pedidos, perfil, carrito y productos dentro de la transacción. |
| `datastore.entities.create` | Crear el pedido con precondición de inexistencia.                          |
| `datastore.entities.update` | Actualizar stock y carrito, y efectuar las transiciones internas.          |
| `firebaseauth.users.get`    | Leer el estado de la cuenta para verificar revocación y deshabilitación.   |

El binding se limita al proyecto y a esta cuenta. Los permisos de datos pueden operar sobre los documentos del proyecto fuera de las reglas de cliente. Las colecciones y operaciones permitidas en cada solicitud quedan acotadas por el endpoint. El rol carece de permisos de borrado, despliegue de reglas, edición de Auth y permisos de IAM. [Permisos de Firestore por operación](https://docs.cloud.google.com/firestore/native/docs/security/iam) · [Permisos de Identity Platform](https://docs.cloud.google.com/identity-platform/docs/access-control)

## Procedimiento del lote aprobado

1. Crear la cuenta y el rol, y asignarlo a esa cuenta. Si al ejecutar la operación IAM exige una API que figura deshabilitada, limitarse a `iam.googleapis.com` cuando pueda habilitarse sin facturación ni cambio de plan. Cualquier otra dependencia se vuelve a evaluar.
2. En Google Cloud Console → IAM y administración → Cuentas de servicio → `comic-vault-checkout` → Claves, crear una clave JSON. Usar una ubicación protegida fuera del workspace. En Vercel → proyecto indicado → Settings → Environment Variables, cargar únicamente en **Production** `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL` y `FIREBASE_ADMIN_PRIVATE_KEY`. Marcar la clave como sensible. Verificar disponibilidad de `VERCEL_ENV=production` y retirar la copia temporal de forma segura. El Project Owner puede realizar este paso si se requiere intervención manual. Compartir solo la confirmación de que las variables quedaron configuradas.
3. Revalidar que la release remota siga siendo la registrada. Ejecutar `firebase deploy --only firestore:rules --project comic-vault-ecomerce` y verificar el ruleset activo. Conservar los seis índices y el inventario.
4. Crear los tres commits semánticos acordados, verificar que el remoto `main` siga en el SHA de referencia y ejecutar `git push origin main`. Esperar el deployment automático Ready y verificar su SHA, Node 24.x y alias oficial.
5. Ejecutar el smoke sin compra descrito abajo. Si el despliegue falla, volver al deployment previo. Si las reglas causan una regresión, restaurar el ruleset guardado con el checkout v0.4.0 fuera de servicio. Para revocar la credencial del release, deshabilitar o eliminar su clave en Google Cloud y retirar la variable de Vercel. Para rotarla, cargar una clave nueva, redeplegar, verificar el acceso autorizado y revocar la anterior.

Como alternativa de recuperación de Firestore, volver a publicar la copia registrada usando un config temporal que apunte solo a ese archivo de reglas. Verificar el hash antes del rollback. Una orden confirmada y su inventario requieren reconciliación transaccional independiente del rollback de código.

## Smoke de v0.4.0 sin inventario

- Abrir Home, catálogo, carrito, `/checkout`, `/orders` y un URL de detalle. Validar redirección de invitados y retorno al checkout mediante destino local.
- `GET /api/orders` devuelve JSON HTTP 405 con `Allow: POST`. Un POST sin token devuelve 401. Un POST estructuralmente válido con un token ficticio devuelve 401. Las respuestas de error deben ser breves, sin trazas ni material de credenciales, y llevar `Cache-Control: no-store`.
- Comprobar que el bundle cliente carezca del Admin SDK y variables server-side, que sigan los 30 productos y que el carrito invitado persista al recargar. Revisar los logs del smoke por presencia de errores de inicialización sin emitir secretos.

## Compra de verificación con aprobación específica

Usar una **cuenta de prueba existente autorizada por el Project Owner**, pendiente de identificar. La candidata es una unidad de `seed-comic-mafalda` (Mafalda, tomo 1), envío estándar y pago simulado. La lectura del 2 de diciembre de 2026 devolvió 17 unidades y un precio de $59.390. Con $5.990 de envío estándar, el total simulado de referencia es $65.380. Releer precio y stock inmediatamente antes. Registrar UID, checkoutId, stock inicial y el ID esperado, generado como SHA-256 de `JSON.stringify([uid, checkoutId])`, antes de enviar. La propuesta espera una orden `pending` y una unidad descontada.

Antes de aprobar la compra, acordar quién ejecutará la cancelación autenticada mediante la lógica transaccional existente y cómo confirmará que el stock vuelve a su valor inicial, considerando otras ventas concurrentes. El endpoint administrativo todavía no está publicado. Preservar la orden cancelada y su historial. Ante respuesta ambigua, buscar el pedido por ID antes de reintentar.

## Release Candidate y Milestone 08

La cobertura de funciones transaccionales se mide hoy con emuladores. Antes del Release Candidate quedan por reforzar la integración del runtime real, la recuperación ante respuestas perdidas y el circuito de cancelación con un operador autorizado. El Milestone 08 puede conectar esa operación interna a una ruta administrativa protegida y auditable, y volver a evaluar la migración a credenciales federadas.
