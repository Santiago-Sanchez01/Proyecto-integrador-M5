# Candidato v0.6.0 - Medios de catálogo en R2

La base inicial está activa con subidas apagadas. El primer hotfix de BUG-003 se promovió, pero fallaron dos controles de query y se restauró la base. El segundo candidato quedó autorizado para publicación controlada.

## Publicación y rollback de BUG-003

- GitHub recibió `2403462` (fix), `25ef5f9` (pruebas) y `ec9d1c8` (documentación). El push solo generó el deployment del proyecto oficial `dpl_3pjzkMKJWhah3ZqHMSrWSstX56n7`. El duplicado conservó el dominio, diez deployments y la configuración de variables, con enlace Git ausente. El temporal autorizado `dpl_8uwLhYFfaucuLrBWuKDLazdEWk8p` quedó retirado y su ID devolvió 404.
- El deployment del hotfix estaba `READY` y se promovió explícitamente. El WebP del smoke devolvió GET 200, HEAD 200 sin cuerpo, `Content-Type: image/webp`, `Content-Length: 68`, `nosniff`, CSP de sandbox y caché pública inmutable. El SHA-256 `df78619c8bcb4f039668e9cf7056f30242228e2bf105c6399d006ba56428299d` coincidió con R2 y con el nombre del archivo.
- La query con un `name` conflictivo y la de dos parámetros `name` iguales devolvieron HTTP 200. Otras queries, filenames codificados o inválidos, nombres inexistentes, traversal y staging devolvieron 404. Los resultados muestran que el tratamiento en producción del parámetro de la ruta dinámica no coincide con lo observado en Vercel Dev. La sobrescritura o normalización exacta del parámetro en el edge queda por confirmar.
- Se restauró inmediatamente `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp` en el dominio oficial. Con la sesión administradora, presign y finalize devolvieron 503. Sin token devolvieron 401. Chrome verificó tienda, carrito, filtros de administración y navegación autenticada de checkout y pedidos. El placeholder de Mafalda siguió visible. No se crearon órdenes, asociaron imágenes ni escribieron nuevos objetos. El ruleset y los ocho índices `READY` se mantuvieron.

### Segundo candidato local

La función pasa a un destino estático. El rewrite explícito conserva el pathname público y la query original sin inyectar `name`. El BFF vuelve a rechazar toda query en el handler y resuelve la clave exclusivamente a partir del filename validado en el path. En el build local de Vercel el destino quedó en `/api/catalog-media` sin parámetros agregados. Vercel Dev conservó un `name` conflictivo, dos `name` iguales y otros parámetros tal como llegaron. Con el WebP real de R2, el candidato local respondió 200 en GET y HEAD, devolvió 404 para las tres queries y Chrome renderizó la imagen de 12 × 12. Pasaron 485 pruebas en 43 archivos con 69,17 % de líneas y 62,90 % de ramas. La corrección local sigue sin publicar.

El titular autorizó publicar este segundo candidato con subidas apagadas. El push debe generar un candidato Production sin asignarle el dominio, aprovechando que la reasignación automática está apagada después del rollback. Verificar la URL del deployment con acceso autorizado si está disponible. Si la protección impide la validación, promover con rollback preparado y ejecutar de inmediato GET y HEAD del WebP existente, Chrome contra el dominio oficial, y la matriz de rechazos antes y después de comprobar un `HIT` de la caché. Después de superar esos controles, el smoke complementario requiere autorización distinta para volver a abrir el alcance temporal de un solo UID y SKU y cerrar la ventana con restauración del producto.

## BUG-003 · Entrega de medios

El handler de la base `b85323d` devolvió HTTP 404 para GET y HEAD de un WebP existente en R2, con `nosniff` y `no-store`. POST devolvió 405 con las mismas cabeceras, lo que ubica el fallo dentro de la función. El GET autenticado directo a R2 devolvió HTTP 200, MIME `image/webp`, 68 bytes y SHA-256 coincidente. El handler original sirvió el mismo objeto localmente con URL limpia y devolvió 404 al agregar `?name=<archivo>`.

Vercel CLI 65.2.0 generó localmente el destino `/api/catalog-media/[name]?name=$1` para el mismo patrón y el mismo fallback SPA de producción. Una réplica aislada de Vercel Dev confirmó que el objeto `Request` conserva el pathname público y agrega el parámetro `name` con ese mismo filename. También conservó los parámetros adicionales, el valor conflictivo y las repeticiones enviados por el cliente. El rechazo de todo query string explica el 404 reproducido. Falta verificar el hotfix en el runtime oficial. [Funciones Node.js en Vercel](https://vercel.com/docs/functions/runtimes/node-js) · [Parámetros dinámicos en Vercel](https://vercel.com/docs/frameworks/frontend/gatsby)

El adaptador Vercel permite únicamente el eco literal `?name=<filename canónico>`. La clave de R2 se deriva del pathname canónico bajo `published/`. El adaptador local directo conserva el rechazo de query strings. El handler rechaza valores distintos, repetidos, adicionales o codificados antes de leer R2. Se conservan las validaciones de contenido, hash, tamaño, métodos y cabeceras. Con el hotfix local, el mismo WebP de producción devolvió 200 con y sin el eco de ruta.

En la validación local aprobaron 485 pruebas unitarias en 43 archivos, incluidas 19 regresiones de medios, y 18 pruebas de emulador en cuatro archivos. La cobertura global pasó de 69,12 % a 69,19 % de líneas y de 62,86 % a 62,95 % de ramas. El servicio de medios obtuvo 100 % de líneas y ramas. El wrapper `[name].ts` figura sin cobertura en el informe V8 aunque se invoca desde las pruebas. El build, TypeScript, ESLint y auditoría aprobaron.

### Puerta de publicación

Tras la autorización, se desconectó exclusivamente el enlace GitHub de `proyecto-integrador-m5-zomp`. Antes del cambio se comprobó que su único dominio era `proyecto-integrador-m5-zomp.vercel.app` y que Vercel CLI no encontraba recursos Marketplace. Después, la API devolvió vínculo nulo y el inventario mantuvo el mismo dominio, diez deployments y configuración de variables. El enlace del proyecto oficial a `main` se conservó. [Desconexión Git en Vercel](https://vercel.com/docs/project-configuration/git-settings)

1. Tras la aprobación, verificar que el duplicado quede sin enlace y que el proyecto oficial conserve el enlace y la bandera de subidas en `false`. Crear los commits `fix(media): handle Vercel dynamic route parameters`, `test(media): cover catalog delivery routing` y `docs(release): record BUG-003 validation`. Empujar solo cuando el disparador duplicado esté aislado.
2. Esperar el deployment oficial `READY`. La reasignación automática del dominio sigue apagada desde el rollback, por lo que hay que promover explícitamente el SHA verificado si corresponde. Mantener `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp` como base segura hasta verificar la corrección.
3. Sobre el dominio oficial, validar GET y HEAD del WebP existente, 68 bytes y SHA-256, cabeceras y visualización directa en Chrome. Confirmar 404 sin caché para staging y queries no conformes. Verificar presign y finalize con el administrador real en 503, rechazo anónimo, tienda y páginas autenticadas. La comprobación reutiliza la única imagen publicada. Si falla, restaurar la base.

Se retiró únicamente el deployment temporal `dpl_8uwLhYFfaucuLrBWuKDLazdEWk8p`, con autorización explícita. Se comprobó que el dominio oficial y el rollback apuntaban a `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp`. El único alias del temporal era el alias Git generado, sin dependencia de un dominio del proyecto. La API devolvió HTTP 404 al consultar el ID retirado. Se conservaron la evidencia local de alias y estado, los objetos R2, la intención Firestore y la regla previa de denegación.

## Smoke de una imagen · 6 de diciembre de 2026

- El administrador confirmado ingresó personalmente y Firebase verificó correo y claim `admin: true`. La base `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp` con SHA `b85323d` bloqueó presign y finalize con HTTP 503 para el administrador y HTTP 401 sin token. La sesión accedió al panel, Cómics + Activo, Mis pedidos y la ruta de checkout sin crear órdenes.
- Se guardó la revisión `2026-12-02T15:12:45.717Z` de `seed-comic-mafalda` con su placeholder y el alt «Imagen provisoria de Mafalda, tomo 1». El deployment temporal `dpl_8uwLhYFfaucuLrBWuKDLazdEWk8p` se creó desde la base sin otro push. Se configuró Production con el alcance por UID y SKU y se probó una única intención.

| Verificación                                  | Resultado real                                                                                                                                |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Otro SKU con sesión administradora            | HTTP 403 `permission-denied`.                                                                                                                 |
| Presign del UID y SKU autorizados             | HTTP 200. Firma de 300 segundos con tipo y longitud.                                                                                          |
| MIME y longitud alterados                     | HTTP 403 `SignatureDoesNotMatch` en ambos. Finalize corroboró HTTP 404 sin objeto.                                                            |
| SHA-256 distinto con el mismo tipo y longitud | PUT HTTP 200, finalize HTTP 422 `image-metadata-mismatch`.                                                                                    |
| PUT válido desde Chrome en el dominio oficial | HTTP 200, ETag accesible. El preflight oficial de lectura dio HTTP 204 y el origen ajeno HTTP 403.                                            |
| Staging                                       | HEAD anónimo S3 HTTP 400. BFF HTTP 404.                                                                                                       |
| Dos finalizaciones paralelas y una repetición | HTTP 200 las tres, misma referencia. Listado autenticado HTTP 200 con un objeto para la intención. No se observó un HTTP 412 en el proveedor. |
| Entrega del WebP                              | R2 devolvió HTTP 200, `image/webp`, 68 bytes y SHA-256 coincidente. Vercel devolvió HTTP 404 para GET y HEAD, con `nosniff` y `no-store`.     |

El adaptador de entrega local del mismo SHA devolvió HTTP 200 al leer ese objeto real. Al simular el parámetro de ruta `?name=…`, reprodujo HTTP 404. Se confirmó que el handler se ejecuta en Vercel. La diferencia exacta del URL que recibe el runtime sigue por comprobarse. El smoke se detuvo antes de asociar la imagen. Firestore confirmó idénticas la revisión, la fecha de actualización, las imágenes y el alt. Se comprobó el placeholder original a 393 px tras el rollback y se cerró la sesión de la ventana aislada. No se obtuvo captura del WebP ni se ejecutó la prueba de expiración. Las pruebas con una cuenta de cliente y otro administrador tampoco se ejecutaron en producción.

Se restauró la base en el dominio oficial, con `VITE_CATALOG_UPLOADS_ENABLED=false` y `CATALOG_UPLOAD_SMOKE_TARGET` ausente. Presign y finalize volvieron a HTTP 503 con la sesión administradora. Las credenciales de lectura R2 siguen configuradas. El ruleset `8010a6aa-fa01-4b8f-864c-5758f8a6f640` y los ocho índices `READY` quedaron intactos. El rollback de Vercel desactivó la reasignación automática de dominios. La próxima promoción debe ser explícita. [Instant Rollback de Vercel](https://vercel.com/docs/instant-rollback)

Se instaló una regla activa de denegación para los dos hosts que todavía resolvían al deployment temporal: su URL propia y el alias de rama. Ambos devolvieron HTTP 302 de autenticación de Vercel a la sonda anónima. La regla fue verificada en configuración y no se hizo una prueba de bypass con sesión Vercel. El dominio oficial está fuera de la regla. Revisar el alias de rama si se reasigna en una publicación futura. El deployment temporal se conservó.

Objetos y registro que quedaron de la prueba:

- Staging: `staging/96b4ed19-469b-4cd3-bb91-fe6fe6dcd27d`. La limpieza corresponde al lifecycle.
- Publicado: `published/96b4ed19-469b-4cd3-bb91-fe6fe6dcd27d-df78619c8bcb4f039668e9cf7056f30242228e2bf105c6399d006ba56428299d.webp`. Quedó sin referencia de producto.
- Firestore: `catalogMedia/96b4ed19-469b-4cd3-bb91-fe6fe6dcd27d`. El registro de finalización se conserva, junto al contador de cuota actualizado por la única intención.

Antes de pedir la aprobación final, corregir la ruta de entrega, probar el objeto publicado existente con subidas apagadas y resolver el disparador del proyecto duplicado antes de cualquier push. Luego pedir la autorización para promover el fix oficial y repetir los controles pendientes de cliente, otro administrador, expiración, integración y restauración. La activación general y el tag v0.6.0 requieren una aprobación expresa posterior.

## Resultado de la publicación inicial · 6 de diciembre de 2026

- El SHA `b85323d0bba3d501ced677c41536d42997fcf9ec` quedó en `origin/main`. Los cuatro commits fueron `4bbbe29` (filtros), `f2b4623` (R2), `f709482` (pruebas) y `b85323d` (documentación).
- Firestore publicó solo reglas. `projects/comic-vault-ecomerce/releases/cloud.firestore` sirve el ruleset `8010a6aa-fa01-4b8f-864c-5758f8a6f640` desde las 18:29 ART. Su SHA-256 normalizado `a7e8e914cbd1667693ae36669fe7eb232ea61de233a4898c7ff67d3d724917ee` coincide con el archivo revisado. El ruleset previo es `25d05385-0e32-4b4b-ac62-be8f5686f79b`. Los ocho índices permanecen `READY`.
- El dominio oficial sirve `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp`, en estado `READY`. Vercel usó Node.js 24.x por la restricción de `package.json`. Este deployment es la **base de rollback con soporte R2**. El deployment anterior es `dpl_Bi4MgBHUXr9YuMbC2frrj4RMT6BZ`.
- Chrome verificó inicio, catálogo, búsqueda, paginación, detalle y placeholder, carrito invitado persistente y guards de administración, checkout y pedidos. Se probaron anchos de 393, 768 y 1440 px. Las 18 combinaciones de Firestore devolvieron HTTP 200. Cómics activos paginó 12 y 2 productos sin duplicados. Los endpoints de subidas y pedidos rechazaron tokens ausentes e inválidos con HTTP 401 y GET con HTTP 405.
- El probe de la ruta pública de entrega usó una clave canónica inexistente. Devolvió HTTP 404, `nosniff` y `no-store`, lo que confirmó la lectura desde el runtime de Vercel. La ruta inválida de staging devolvió HTTP 404. No se subieron objetos. Vercel confirmó bandera `false` y ausencia de alcance temporal. El rechazo con sesión de administrador quedó cubierto en local. La prueba autenticada del panel y el checkout en producción sigue pendiente.
- La auditoría posterior mostró que `proyecto-integrador-m5-zomp` también está vinculado a `main`. El push generó automáticamente el deployment `dpl_5mMECzyq6JSemNj5BThbTtZGZqP4` en ese proyecto. La verificación previa se limitó al vínculo oficial y no detectó este disparador adicional. No se hicieron cambios directos en el duplicado. Usar un redeploy desde el proyecto oficial, con el mismo SHA, para el próximo smoke. Revisar la integración compartida antes de cualquier otro push.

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
