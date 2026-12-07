# ADR 001 - Cloudflare R2 para imágenes de catálogo

**Estado.** Integración R2 validada en producción mediante dos pruebas acotadas. El titular aceptó las limitaciones y autorizó la activación general para v0.6.0. La aceptación académica del cambio de proveedor sigue pendiente.

## Contexto y decisión

La rúbrica del Proyecto Integrador pedía AWS S3. COMIC VAULT preparó S3 privado, OIDC de Vercel y distribución CloudFront. AWS bloqueó CloudFront hasta verificar la cuenta. El titular informó el 6 de diciembre de 2026 que AWS suspendió la cuenta durante la verificación administrativa de identidad y pago. El titular eligió Cloudflare R2 para continuar el proyecto.

Se mantiene React, Firebase Auth, Firestore y Vercel. R2 ofrece la API compatible que usa el SDK S3 existente para PUT, GET y HEAD. Las imágenes quedan en un bucket privado y se sirven desde una función Vercel en el dominio de la tienda. El repositorio conserva el adaptador AWS y sus pruebas históricas. Las funciones activas dejaron de referenciar las dependencias de POST y OIDC. Su retiro se puede evaluar en un cambio independiente.

| Opción                                  | Motivo                                                                                                                                                    |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Esperar AWS                             | Respeta el proveedor pedido. El bloqueo de cuenta impide validar CloudFront en un plazo conocido.                                                         |
| Publicar `r2.dev` o adquirir un dominio | Expondría la entrega directa o sumaría infraestructura y costos. Se eligió mantener el bucket privado.                                                    |
| R2 privado y entrega por Vercel         | Reutiliza SDK, validadores, Firebase y el editor. Agrega invocaciones y transferencia en Vercel y precisa una credencial de objeto rotada por el titular. |

## Compatibilidad y seguridad

- El browser hace un **PUT firmado de 300 segundos** a una clave impredecible de `staging/`. Se firman `Content-Type` y `Content-Length` exactos. El navegador escribe el cuerpo binario y calcula la longitud de transporte. El código falla de forma controlada si la firma no incluye ambos encabezados. R2 no ofrece la política de formulario `content-length-range` de S3 POST. Las pruebas en producción confirmaron el rechazo de longitudes incorrectas en R2 y el envío automático del encabezado por Chrome. La CORS informada permite solo PUT y `Content-Type` desde el dominio oficial. Si el transporte requiere otra arquitectura, evaluar una pasarela con lectura limitada antes de admitir subidas con una firma más débil. [Presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [CORS](https://developers.cloudflare.com/r2/buckets/cors/)
- Firebase verifica token, revocación y claim de administrador. La intención vincula operador, SKU, MIME, longitud y SHA-256. Una transacción limita a 12 intenciones por administrador en una ventana de una hora. El enlace se puede reutilizar mientras esté vigente. La cuota limita intenciones, y la limpieza de `staging/` limita retención. Un enlace filtrado todavía puede generar múltiples PUT y cargos por operaciones. No se escribe un enlace ni las credenciales en Firestore o logs.
- La finalización exige HEAD válido y GET con `If-Match` del ETag, longitud exacta antes y durante la lectura, MIME y SHA-256 del contenido. El ETag funciona como precondición de lectura. No se usa como checksum ni como versión histórica. La decodificación conserva el límite de 4096 píxeles por lado, 8 millones de píxeles, un solo cuadro y límite de procesamiento. La salida WebP sin metadatos se escribe desde el búfer validado. Se usa `PutObject` con `If-None-Match: *` bajo `published/<uuid>-<sha256>.webp`. Una colisión HTTP 412 se acepta solo si los bytes existentes coinciden. Así una sustitución de staging posterior al GET no altera lo publicado. [Matriz S3](https://developers.cloudflare.com/r2/api/s3/api/) · [Operaciones condicionales](https://developers.cloudflare.com/r2/api/s3/conditional-operations/)
- La función de entrega acepta solo GET/HEAD con nombre canónico de una imagen publicada, valida MIME, tamaño, firma inicial y hash, y emite solo WebP. Usa caché de contenido inmutable, `nosniff` y CSP de sandbox. El cuerpo publicado queda en **4 MiB como máximo**, por debajo de los 4,5 MB de Vercel. La entrega no consulta Firestore ni redirige a URLs firmadas. Las referencias existentes siguen legibles y el backend permite conservarlas. Solo el backend vincula una referencia gestionada nueva al SKU aprobado. [Límites de Vercel Functions](https://vercel.com/docs/functions/limitations) · [Caché de Vercel](https://vercel.com/docs/caching/cache-control-headers)

## Operación, costos y rollback

El bucket Standard informado es `comic-vault-catalog` en ENAM, con acceso público deshabilitado. Se configura el endpoint de la cuenta sin incluir el bucket, región SDK `auto` y credenciales de objeto para el bucket. La sonda autenticada comprobó lectura de metadatos y listado. El titular confirmó en el panel que el token está activo con **Object Read & Write** y alcance exclusivo a ese bucket. También confirmó el acceso de desarrollo deshabilitado y el lifecycle de un día para `staging/`, con `published/` fuera de su alcance. [Tokens de R2](https://developers.cloudflare.com/r2/api/tokens/) · [Lifecycle de R2](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)

R2 Standard incluye 10 GB-mes, 1 millón de operaciones clase A y 10 millones clase B mensuales, con egreso de R2 sin cargo. En el escenario de hasta 120 imágenes de 4 MiB y 10.000 lecturas al mes, el almacenamiento de publicadas es inferior a 0,5 GiB. El consumo se suma al del resto de la cuenta. Vercel también mide invocaciones, cómputo y transferencia. La caché reduce los GET de R2, mientras la transferencia de la CDN sigue sujeta a las cuotas de Vercel. [Precios R2](https://developers.cloudflare.com/r2/pricing/) · [Uso de Vercel](https://vercel.com/docs/usage)

Publicar primero una versión con entrega R2 y subidas deshabilitadas. Conservarla como destino de rollback una vez que haya referencias R2 guardadas. La versión previa a R2 solamente sirve como rollback mientras el catálogo carezca de referencias nuevas. La secuencia exacta y el smoke están en el [plan v0.6.0](../release-v0.6.0.md).

Una imagen publicada se considera un recurso público del catálogo. Quitar su referencia en Firestore no revoca una URL conocida ni vacía las cachés. Si la publicación en R2 llega a completarse y Firestore falla, el reintento recupera el vínculo mientras la intención siga vigente. Los objetos publicados que queden sin referencia requieren inventario y revisión antes de un eventual borrado. El lifecycle de staging solo cubre los originales temporales.

El cambio cumple el flujo académico de almacenamiento de objetos con autorización, subida directa firmada y validación. El reemplazo del proveedor AWS y de CloudFront es una desviación de la consigna y requiere aceptación docente. El [registro de IA](../ai-development-log.md) y el plan de publicación registran pruebas y verificaciones pendientes.

## Evidencia local

La validación del 6 de diciembre agregó una barrera de Vite que rechaza importaciones cliente bajo `server/` y `api/` y permite las del servidor. El primer deployment mantiene deshabilitada la subida. Para el smoke, una restricción server-side temporal vincula tanto la firma como la finalización al UID de Firebase y al SKU aprobados. Se siguen aplicando revocación, claim administrativo, cuota, propiedad de la intención y validación de contenido.

La validación del candidato aprobó 466 pruebas unitarias en 42 archivos y 18 de Firebase Emulator en cuatro archivos. La cobertura global pasó de 68,85 % a 69,12 % de líneas y de 62,77 % a 62,86 % de ramas. El adaptador R2 mantuvo 97,82 % de líneas y la entrega, 94,73 %. Las pruebas con SDK y almacenamiento simulado ejercitaron firmas, reemplazo entre HEAD y GET, escritura condicional, reintentos y cuota. Los dos endpoints de carga fueron probados con la bandera apagada y con el alcance de otro administrador. En ambos casos bloquearon antes de abrir el adaptador R2. La prueba directa de Vite bloqueó accesos cliente al backend y permitió el acceso SSR.

La revisión buscó el ID de cuenta corregido y las dos credenciales R2 locales en 212 archivos del árbol, el historial disponible, 38 archivos del build y 381 logs locales. No hubo coincidencias, marcadores de backend en el bundle ni mapas fuente generados. Los archivos de entorno locales se mantienen ignorados. La credencial administrativa de Firebase no estaba presente en ese entorno, por lo que la búsqueda de valores exactos no la incluyó.

## BUG-002 · Resolución y evidencia

El titular identificó que `R2_ACCOUNT_ID` en `.env.local` era incorrecto y lo sustituyó por el ID del endpoint S3 que muestra Cloudflare para el bucket. La sonda de solo lectura se repitió el 6 de diciembre de 2026 y confirmó la resolución. Se usó `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, con ENAM como ubicación informada. La sonda rechaza valores ausentes o que no consistan en 32 caracteres hexadecimales en minúscula. Un valor con formato válido todavía requiere comparación con el panel y comprobación autenticada contra el bucket. [Ubicación y jurisdicciones de Cloudflare R2](https://developers.cloudflare.com/r2/reference/data-location/)

Con el valor corregido, DNS devolvió dos direcciones IPv4 y dos IPv6, TCP 443 conectó y TLS 1.3 y TLS 1.2 presentaron una cadena autorizada. HEAD y listado autenticados devolvieron HTTP 200, sin objetos bajo `published/`. El HEAD anónimo devolvió HTTP 400, sin acceso concedido a través de esa petición. El preflight del dominio oficial devolvió HTTP 204, autorizó PUT y `Content-Type` con origen exacto y sin comodín. El origen externo devolvió HTTP 403. No hubo cambio de infraestructura, rotación de credenciales ni ajuste de la verificación TLS.

Antes de la corrección, Node recibió alerta TLS 40 (`ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE`), el SDK devolvió `EPROTO` y Schannel devolvió código 35 con `SEC_E_ILLEGAL_MESSAGE (0x80090326)`. En ese momento el servidor no presentó certificado ni respuesta HTTP. El diagnóstico detallado previo queda en el registro de IA.

Para repetir la prueba desde Git Bash normal, abrir la raíz del repositorio, verificar la cuenta y el endpoint en el panel sin compartirlos y ejecutar:

```bash
node --version
curl.exe --version
date -u
node --env-file=.env.local scripts/check-r2-readonly.mjs
```

La sonda genera una firma para los preflights OPTIONS sin ejecutar PUT. CORS aplica a navegadores. Las pruebas controladas confirmaron escritura, rechazo de MIME y longitud alterados, rechazo por SHA-256, expiración y publicación del WebP. El `412 PreconditionFailed` se observó en un PUT condicional directo y el BFF devolvió la misma referencia ante finalizaciones concurrentes. GET y HEAD anónimos de staging devolvieron HTTP 400 sin entregar el objeto. El titular confirmó en el panel el alcance del token, el acceso de desarrollo deshabilitado y el lifecycle. Los resultados y las limitaciones aceptadas quedan en el [registro de la versión](../release-v0.6.0.md).
