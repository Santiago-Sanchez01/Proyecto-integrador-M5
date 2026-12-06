# Publicación v0.5.0 e integración AWS

Actualizado el 4 de diciembre de 2026. GitHub `Santiago-Sanchez01/Proyecto-integrador-M5` y Vercel `santiago-sanchez01/proyecto-integrador-m5` coinciden en `main`, SHA `e7565cd6b7587bb52d7ce6df02059bed54b5ff29`. El deployment de producción `dpl_Bi4MgBHUXr9YuMbC2frrj4RMT6BZ` está Ready y apunta a `https://proyecto-integrador-m5.vercel.app`, con funciones administrativas en Node 24. El manifiesto del commit declara v0.5.0. Firebase sigue apuntando a `comic-vault-ecomerce`.

## Lote pendiente de integración AWS

**Estado del lote:** en AWS se verificó el proveedor OIDC existente y se crearon el bucket privado en Ohio, el rol federado y la política de cabeceras. AWS requiere verificar la cuenta para crear la distribución CloudFront. OAC y las alertas de presupuesto quedaron pendientes tras detener el lote. El [plan de medios](aws-catalog-media.md) documenta la recuperación, las variables y la prueba pendiente de STS desde Vercel. El panel ya está publicado. La activación de las subidas, su prueba real y cualquier cambio de Production requieren aprobación posterior.

### Secuencia original de publicación del panel

Se conserva como referencia de recuperación. El estado de reglas e índices de Firebase debe consultarse por separado si se necesita validar el entorno completo.

| Orden | Operación propuesta                                                                                                                                                                                                                                                                                                                                          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | Identificar cuenta y región AWS, confirmar disponibilidad del nombre, plan y estimación, y aprobar la propuesta de [medios de catálogo](aws-catalog-media.md) con trust OIDC limitado a Vercel Production, rol dedicado, bucket privado versionado, CloudFront OAC, CORS, cifrado y monitoreo. Lifecycle de borrado queda fuera hasta aprobación específica. |
| 2     | Con la cuenta AWS aprobada, crear los recursos exactos descritos allí y cargar únicamente en Vercel Production `AWS_CATALOG_REGION`, `AWS_CATALOG_BUCKET`, `AWS_CATALOG_ROLE_ARN` y `AWS_CATALOG_IMAGE_ORIGIN`. Mantener las variables administrativas existentes.                                                                                           |
| 3     | Guardar la versión de reglas activa y verificar que `main` siga en el SHA esperado. Publicar `firebase deploy --only firestore:rules,firestore:indexes --project comic-vault-ecomerce`. Conservar los seis índices actuales y esperar a que los dos nuevos queden `READY`. Verificar la tienda v0.4.0 con las nuevas reglas antes de cambiar el deployment.  |
| 4     | Confirmar UID y correo verificado. Aprovisionar el claim con una identidad distinta del runtime siguiendo el [procedimiento de administración](admin-provisioning.md). Preservar claims y sincronizar perfil. Renovar sesión. Puede posponerse hasta que el panel esté Ready.                                                                                |
| 5     | Revisar staging de cada commit, crear los commits aprobados, hacer `git push origin main` sin fuerza, y comprobar SHA, runtime Node 24, carga de binarios de `sharp` en Linux y alias del deployment automático.                                                                                                                                             |
| 6     | Ejecutar smoke de solo lectura con invitado, comprador y administrador autorizados. Después, pedir autorización específica para la prueba de compra, cancelación y subida de imagen.                                                                                                                                                                         |

Propuesta de commits:

- `feat(admin): add catalog and order management`
- `feat(media): add verified S3 catalog uploads`
- `test(admin): verify administration and media flows`
- `docs(release): prepare v0.5.0 production rollout`

## Firebase, compatibilidad y recuperación

### Publicación del panel independiente de AWS

El dashboard, Analytics, los pedidos y la creación y edición de productos dependen de Firebase. Los placeholders existentes siguen disponibles. El panel ya cuenta con un deployment independiente de AWS. Para la integración pendiente, aplicar el paso 4 solo después de aprobar y comprobar los recursos.

1. Validar la configuración Firebase de v0.4.0 y mantener el entorno Production con `VITE_CATALOG_UPLOADS_ENABLED=false` o sin esa variable. Los endpoints de subida rechazan la operación antes de inicializar AWS y el editor informa que la subida está deshabilitada.
2. Publicar solo las reglas e índices Firebase aprobados, esperar los dos índices administrativos, y validar catálogo, carrito y checkout de v0.4.0. Conservar la configuración de Node 24 y la compatibilidad ESM.
3. Una vez autorizado, publicar el candidato del panel y verificar acceso de clientes y administradores, productos con placeholders, Analytics y el historial de pedidos. Verificar que el editor oculte los controles de subida y que una solicitud de administrador a presign o finalize devuelva `uploads-unavailable`.
4. Después de aprobar y configurar AWS Production, cambiar explícitamente `VITE_CATALOG_UPLOADS_ENABLED=true`, desplegar una versión con ese valor y verificar la subida real con su autorización específica.

El ruleset de recuperación de v0.4.0 es `25d05385-0e32-4b4b-ac62-be8f5686f79b`. La copia consultada se guarda localmente fuera del seguimiento de Git. Los dos índices candidatos son `category + nameNormalized` y `category + active + nameNormalized` sobre `products`. Las reglas mantienen lecturas públicas de productos activos, usuarios y carritos privados, límites vigentes de carrito y órdenes sin escrituras desde cliente. Los placeholders de v0.4.0 siguen siendo válidos. Los documentos de imágenes gestionadas solo se asocian mediante el backend.

Se comprobó un único binding de proyecto de `comic-vault-checkout` al rol `comicVaultCheckout`, sin actor de organización. `firebaseauth.users.get` cubre la consulta durante la verificación de revocación, `datastore.databases.get` el inicio y rollback de transacciones y `datastore.entities.get/create/update` las lecturas por ID y escrituras transaccionales del código. Los listados y agregaciones administrativas usan el SDK web y reglas con claim. El backend no ejecuta `RunQuery`, por lo que el rol no necesita `datastore.entities.list`. Policy Troubleshooter respondió `403 SERVICE_DISABLED`. No se habilitaron APIs ni se amplió IAM. La comprobación del runtime con un ID token real queda para el smoke autorizado.

Si falla la aplicación, restaurar el deployment v0.4.0 y conservar las reglas e índices compatibles. Si las reglas causan una regresión demostrada, detener la operación del panel y restaurar solo el ruleset anterior respaldado, con su propia autorización cuando corresponda. Mantener objetos CloudFront que figuren en productos u órdenes. Si hubo una compra confirmada, el rollback del deployment no repone inventario. Conciliar por ID y cancelar por la transacción auditada. No borrar órdenes de evidencia.

## Plan de prueba integral de producción

1. **Smoke previo, solo lectura.** Confirmar alias, SHA, versión, Node y carga del backend. Consultar catálogo y carrito invitado. Verificar que un invitado y un cliente común no entren a administración. Confirmar 401 sin token o inválido y 403 sin claim en los endpoints administrativos de solo rechazo. Confirmar que el administrador autorizado pueda ver dashboard, filtros, catálogo y órdenes. Revisar que Firestore mantenga las lecturas privadas, que una orden ajena se deniegue y que el bucket no entregue objetos directamente.
2. **Compra, con aprobación específica.** Usar una cuenta de comprador autorizada. Registrar UID, `checkoutId`, SKU, precio, stock y orden esperado antes de enviar. La lectura de preparación de `seed-comic-mafalda` (Mafalda, tomo 1) devolvió **17 unidades**, precio ARS **59.390,00** y total simulado ARS **65.380,00** con envío estándar de ARS **5.990,00**. Releer justo antes de aprobar y ejecutar. Agregar una unidad, finalizar, reintentar únicamente con el mismo ID si se pierde la respuesta, confirmar un pedido pendiente, stock 16 si no hubo movimiento concurrente, y que historial y detalle solo sean visibles para los actores autorizados.
3. **Cancelación, con aprobación específica.** Identificar administrador y orden antes de actuar. Confirmar desde el diálogo, verificar estado anterior y nuevo, UID del operador y timestamp. Si no hubo otros movimientos, comprobar que el stock vuelva de 16 a 17. Si hubo movimientos, verificar el delta de exactamente una unidad sobre el inventario previo a cancelar. Repetir la operación sobre el mismo ID solo en el marco autorizado y comprobar que no vuelva a incrementar. Preservar la orden cancelada.
4. **Imagen, con aprobación específica.** Elegir una imagen de prueba con derechos y un producto autorizado. Verificar presign, subida directa, finalización idempotente y entrega por CloudFront, rechazo del bucket directo y bloqueos de visitante, otro producto, MIME y tamaño inválidos. Comprobar el campo `storageKey` y URL estable, y la visualización en storefront. Conservar registros sin tokens, firmas, cuentas ni direcciones personales. Para retirar la asociación, usar el panel con autorización. El borrado del objeto es una operación distinta.
5. **Cierre.** Registrar evidencia, SHA, deployment, ruleset, índices y resultado de conciliación en el registro de release. Mantener el límite del carrito. La meta del Release Candidate es superar 85 % de líneas y 80 % de ramas con pruebas representativas. Las pruebas de emulador y la verificación de AWS real se reportan por separado.
