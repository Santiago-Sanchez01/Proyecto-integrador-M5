# Candidato v0.6.0 - Medios de catálogo en R2

Publicación inicial autorizada con subidas apagadas. La prueba de imagen, la activación general y el tag v0.6.0 requieren aprobación aparte.

## Evidencia previa a publicar

- El proyecto oficial está vinculado a `Santiago-Sanchez01/Proyecto-integrador-M5`. Un push a `main` crea el deployment automático. El deployment previo del dominio oficial era `dpl_Bi4MgBHUXr9YuMbC2frrj4RMT6BZ`, en el commit `e7565cd`.
- Vercel confirmó las cuatro variables R2 exclusivamente en Production como sensibles. La bandera de subidas era `false` y `CATALOG_UPLOAD_SMOKE_TARGET` estaba ausente. El Project Owner confirmó en Cloudflare el alcance del token, privacidad y lifecycle. La verificación de API comprobó además TLS, acceso autenticado y preflight CORS.
- La release de Firestore anterior apuntaba al ruleset `25d05385-0e32-4b4b-ac62-be8f5686f79b` en `comic-vault-ecomerce`. Su fuente quedó respaldada fuera del staging. El diff contra producción solo restringe las imágenes en escrituras directas de productos. Los ocho índices estaban `READY`.

## Configuración Production

| Variable                       | Valor o alcance                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------- |
| `R2_ACCOUNT_ID`                | Los 32 caracteres hexadecimales del endpoint S3 del bucket. Solo servidor.        |
| `R2_ACCESS_KEY_ID`             | Access Key ID del token de objeto acotado al bucket. Solo servidor.               |
| `R2_SECRET_ACCESS_KEY`         | Secret Access Key del token. Solo servidor.                                       |
| `R2_BUCKET_NAME`               | `comic-vault-catalog`. Solo servidor.                                             |
| `VITE_CATALOG_UPLOADS_ENABLED` | `false` para el primer despliegue. Activar únicamente después del smoke aprobado. |

`CATALOG_UPLOAD_SMOKE_TARGET` es opcional y solo vive en el servidor. Su formato es `<UID Firebase>:<ID del producto>`. Se deja sin definir en el primer despliegue y en la operación normal. Si está definida, prevalece sobre la bandera pública y restringe la emisión y finalización al administrador y SKU autorizados. Una configuración inválida bloquea las subidas.

En Vercel, seleccionar el proyecto **proyecto-integrador-m5**, confirmar el dominio **proyecto-integrador-m5.vercel.app** y abrir **Settings → Environment Variables → Add New**. Para cada fila seleccionar solo **Production**. Usar **Secret** para el ID de acceso y la clave secreta, o **Sensitive** si aparece la interfaz anterior. El ID de cuenta, el bucket y la bandera pública pueden guardarse como **Config**. Mantener las credenciales sin prefijo `VITE_` y copiar solo el ID de cuenta del hostname, sin protocolo ni dominio. Cada cambio de variables se aplica al siguiente deployment. Conservar Firebase Production y los valores existentes de AWS durante la primera publicación. [Variables de entorno de Vercel](https://vercel.com/docs/environment-variables) · [Tipos Config y Secret](https://vercel.com/changelog/environment-variables-now-use-config-and-secret-types)

El runtime nuevo no lee `AWS_CATALOG_REGION`, `AWS_CATALOG_BUCKET`, `AWS_CATALOG_ROLE_ARN` ni `AWS_CATALOG_IMAGE_ORIGIN`. Su eventual retiro se revisará por separado después del rollback. `AWS_REGION` puede seguir en uso en otros runtimes.

## Verificación pendiente en Cloudflare

En **Storage & databases → R2 → Overview → API Tokens → Manage**, comprobar que el Account API Token utilizado figura activo con **Object Read & Write** y **Apply to specific buckets only → comic-vault-catalog**. La prueba real dio TLS 1.3 y 1.2 autorizados, HEAD y listado autenticados HTTP 200 y ningún resultado bajo `published/`. Eso confirma que la credencial funciona para esas lecturas. La prueba no verifica el alcance total ni el permiso de escritura.

En **R2 → comic-vault-catalog → Settings**, comprobar acceso público de desarrollo deshabilitado, ausencia de dominios personalizados y la regla **cleanup-staging-uploads** habilitada. Su filtro debe ser exactamente `staging/` y la expiración de un día. Revisar que ninguna regla general borre `published/` y que se conserve la regla existente que aborta multipart. La prueba anónima S3 devolvió HTTP 400. Ese resultado no comprueba el estado de `r2.dev` ni el acceso anónimo a un objeto existente. El preflight real de Production devolvió HTTP 204 para PUT y `Content-Type`, sin comodín. El origen ajeno devolvió HTTP 403.

## Secuencia con aprobación

1. [BUG-001](admin-filters-hotfix.md) quedó resuelto en la API de producción el 6 de diciembre de 2026. Ambos índices están `READY`, se conservaron los seis previos y las consultas de catálogo devolvieron HTTP 200. El ajuste de interfaz permanece separado.
2. Completar la revisión en el panel de Cloudflare. Registrar SHA candidato, deployment actual del dominio oficial y versión activa de reglas. Verificar la identidad del proyecto Firebase y guardar la fuente del ruleset que hoy está desplegado, con su ID de release, para poder restaurarlo.
3. Con aprobación expresa, desplegar solo las reglas desde el SHA revisado mediante `firebase deploy --only firestore:rules --project comic-vault-ecomerce`. Las reglas conservan las lecturas del catálogo, carrito y checkout. Las escrituras directas de productos solo admiten el placeholder. El panel guarda medios a través del BFF y Firebase Admin, que valida propiedad, SKU y referencia registrada. La cuota y las intenciones quedan privadas. Verificar lectura de catálogo, carrito y checkout sin crear una compra y confirmar que los ocho índices siguen `READY`.
4. Crear el primer deployment de Production con las credenciales server-side, bandera en `false` y sin configuración de smoke. Comprobar que, con token ausente, comprador y administrador respectivamente, ambos endpoints de carga responden 401, 403 y 503. Verificar 404 sin caché para rutas de imagen inválidas. Registrar el identificador de este deployment como destino de rollback con entrega R2.
5. Pedir aprobación específica para el fixture, operador, SKU, asociación temporal y restauración. Crear un deployment de prueba con `CATALOG_UPLOAD_SMOKE_TARGET` y la bandera en `true` solo para habilitar el editor durante la ventana. El BFF rechazará las subidas de cualquier otro administrador y las del operador sobre otro SKU. Se necesita el dominio oficial para comprobar la política CORS existente. Ejecutar el protocolo de prueba indicado abajo.
6. Para cerrar la ventana, restaurar el deployment inicial o publicar con la bandera en `false` y sin el alcance temporal. Registrar resultados por operación. Habilitar a todos los administradores mediante un deployment explícito con la bandera en `true` y sin el alcance temporal solo después de aprobar las pruebas. Acordar por separado commit, tag y publicación de v0.6.0.

## Protocolo de prueba autorizada

1. Usar **Mafalda, tomo 1** (`seed-comic-mafalda`) con aprobación. La lectura pública del 6 de diciembre confirmó que está activo y tiene un único placeholder. Antes de comenzar, releer la revisión y guardar la lista original de imágenes y sus textos alternativos. Elegir un PNG sintético pequeño sin datos personales y una sola intención generada por el backend. Registrar el ID de intención y los estados HTTP. Mantener los tokens y el PUT firmado en memoria y excluir cabeceras de autenticación y URLs firmadas de HAR, capturas y logs.
2. Comprobar 401 sin sesión, 403 con comprador, y rechazo de otro administrador o SKU. Comprobar desde el origen oficial el preflight de PUT con `Content-Type` y ausencia de autorización CORS desde un origen ajeno.
3. Usar la misma clave de staging para todas las pruebas. Alterar el MIME con un cuerpo del mismo tamaño y después enviar una longitud distinta con el MIME correcto. Ambos PUT deben fallar y la finalización debe indicar que falta el objeto. Si alguno escribe, cerrar la ventana sin publicar. A continuación enviar bytes distintos con el mismo MIME y longitud que los firmados, y exigir rechazo por SHA-256 al finalizar. Reutilizar la URL dentro de su vigencia para subir el PNG original desde el navegador. Verificar que ese PUT sí funciona. Mientras el objeto existe, comprobar que un HEAD o GET directo sin firma no devuelve el objeto y que el BFF no sirve el path de staging.
4. Enviar dos finalizaciones simultáneas y repetir después de que ambas respondan. Las tres deben devolver la misma referencia de `published/`. Comprobar que solo existe esa clave de publicación para la intención y que el SHA-256 del cuerpo WebP coincide con el hash incluido en el nombre. Validar tipo, `nosniff`, caché y tamaño. El adaptador emite `If-None-Match: *`. Si la prueba concurrente no llega al camino de HTTP 412, dejar asentado que la respuesta condicional de R2 no fue observada en vivo. Después de los 300 segundos, verificar que el mismo PUT es rechazado sin modificar el objeto, confirmándolo por ETag o checksum. CORS regula el acceso desde navegadores. La firma autoriza la operación y puede reutilizarse desde otros clientes mientras siga vigente.
5. Vincular la referencia al producto mediante el BFF. Releer Firestore y comprobar el detalle público, la grilla del catálogo y el editor administrativo en móvil. Revisar filtros, checkout y órdenes en lectura. Restaurar las imágenes originales con la revisión vigente. Si hubo otra edición, retirar solo la referencia de prueba y preservar esos cambios. Confirmar que el producto vuelve a renderizar igual.
6. Registrar la única clave `staging/` para comprobar que el lifecycle de un día la retiró. Confirmar que el WebP publicado quedó sin referencias y conservarlo hasta una aprobación explícita de borrado que indique la clave exacta. Revisar por separado cualquier limpieza del registro de intención en Firestore. La referencia deja de verse en el catálogo al restaurar el producto, pero una copia WebP cacheada puede seguir accesible mediante su URL.

## Rollback

Al cerrar el smoke, dejar en la configuración de Production la bandera en `false` y el alcance temporal sin definir. Reasignar el dominio al primer deployment R2 con subidas apagadas o publicar otro con esa configuración. Verificar que las referencias ya guardadas sirven el WebP. El deployment anterior a R2 solo es un destino válido mientras no haya referencias nuevas registradas. Conservar índices y objetos. Si las reglas nuevas provocan una regresión comprobada, restaurar el ruleset previamente respaldado mediante una operación separada y autorizada, y volver a verificar las reglas de productos. Mantener la versión restrictiva una vez asociadas referencias R2. Si falla una credencial, una rotación aprobada exige un nuevo deployment R2 que use los valores nuevos.

La [decisión y las limitaciones](adr/001-cloud-storage-provider.md) documentan la conectividad restablecida, las pruebas pendientes de escritura y la aceptación de la rúbrica aún no confirmada. El flujo para poblar los 30 productos comienza después de aprobar el smoke y activar el servicio.

## Aprobaciones y commits

- Primera aprobación. Crear los commits y publicarlos en GitHub, configurar variables de Vercel Production, publicar solo las reglas de Firestore y desplegar con subidas apagadas. Verificar el contenido de cada commit y el SHA que use Vercel. Conservar las notas históricas de AWS y excluir `.env.local`, logs, artefactos del emulador y otros archivos ignorados.
- Segunda aprobación. Habilitar el deployment temporal para el UID y SKU confirmados, ejecutar una prueba de imagen, asociar y restaurar las referencias del producto. Cerrar la ventana de prueba después de restaurar.
- Tercera aprobación. Habilitar el servicio general, publicar o etiquetar v0.6.0 y decidir si se borra el objeto publicado de prueba. El borrado requiere confirmar la clave exacta y ausencia de referencias. La población de catálogo completa se ejecuta como tarea posterior.

Orden propuesto de commits locales:

1. `fix(admin): improve catalog filter recovery` agrupa únicamente el hotfix visual y su regresión.
2. `feat(media): migrate catalog storage to private R2` incluye el adaptador, entrega, formulario, barrera cliente, contrato, reglas y dependencias.
3. `test(media): verify upload gates and R2 rollout` incluye pruebas de rutas, SDK, emulador y la sonda de solo lectura.
4. `docs(release): prepare v0.6.0 production rollout` incluye ADR, configuración, release y registro del trabajo.
