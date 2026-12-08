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

## Milestones 04 y 05 · 1 de diciembre de 2026

El pedido fue implementar Design System, layout adaptable y Home Premium, catálogo con cursores de Firestore y autenticación con perfiles y guards. Se partió de `main` limpia con los cinco commits de la fase anterior. El alcance dejó carrito, checkout, administración completa y AWS para hitos posteriores.

- Se mantuvo la identidad Dark Premium con los tokens existentes, el emblema local y placeholders explícitos. Se implementaron controles, navegación responsive, breadcrumbs, grilla, galería y estados de datos.
- ProductsProvider reinicia la paginación al cambiar el filtro efectivo. Una prueba detectó que remontar el provider borraba el foco de búsqueda. Se reinició el estado sin remontar la interfaz. El listado usa lecturas de servidor y un plazo de espera para presentar error cuando Firestore no responde.
- AuthProvider observa el ID token, sincroniza el perfil idempotente y toma la autorización administrativa del claim. Se validaron retornos locales y se refinaron las pruebas de rutas diferidas para esperar su resolución bajo cobertura.
- Se configuraron ambos emuladores para `demo-comic-vault`. El primer intento de revisar el runtime de Vite encontró una caché de optimización compartida con el seed. Se aisló la caché del seed y se excluyó el reporte de cobertura del watcher de desarrollo. No se modificaron las reglas de seguridad ni las credenciales existentes.
- Formato, verificación de formato, TypeScript, lint y build aprobaron. Las suites unitarias y de cobertura aprobaron 408 casos en 28 archivos. Cobertura de 82,59 % de líneas, 76,55 % de ramas, 79,75 % de sentencias y 79,53 % de funciones. La cobertura unitaria se mide por separado de las pruebas reales de emulador. La auditoría de npm informó cero vulnerabilidades y cero scripts de instalación sin revisar. El manifiesto y el lockfile conservaron sus dependencias.
- Authentication y Firestore Emulator aprobaron siete casos. El seed posterior devolvió cero creados y 30 omitidos. Se verificaron registro, perfil idempotente, edición, recuperación de contraseña con el código local, ingreso con la contraseña nueva y cierre de sesión.
- En Chrome, a 390, 768 y 1440 px, se revisaron Home, catálogo, detalle y acceso. Se verificaron 12 + 12 productos con cursores, prefijo, zoom, registro, actualización y persistencia del perfil, cierre de sesión y popup de Google con una cuenta simulada. El build local redirigió rutas SPA y dejó fuera el playground. Con las solicitudes a Firebase remoto bloqueadas, el catálogo mostró un error con reintento.
- Los índices compuestos y Google con credenciales reales quedan para staging. Vite informa que el chunk inicial supera 500 kB minificados. Las capturas se guardaron fuera del repositorio. No se hicieron commits, push, despliegues ni escrituras en producción.

## Production Integration y Milestone 06 · 2 de diciembre de 2026

El pedido combinó diagnóstico remoto de solo lectura, preparación del despliegue y seed, carrito completo y evaluación de rendimiento. La referencia inicial fue `94478c7`, con `main` y `origin/main` alineados. El Project Owner eligió mantener producción sin cambios después de recibir el lote consolidado.

- Vercel CLI y API confirmaron el proyecto principal, rama, SHA, alias y los seis nombres de configuración Firebase. También detectaron el proyecto duplicado. La inspección pública del dominio alternativo devolvió HTTP 200, fuera del scope visible de Vercel. Chrome reprodujo el error de catálogo y confirmó el proyecto Firebase del build.
- Firestore remoto devolvió HTTP 403 `PERMISSION_DENIED` y tenía una release que deniega todas las operaciones. Las APIs de lectura devolvieron cero documentos en `products` y cero índices compuestos. Email/Password y Google estaban habilitados y faltaba el alias actual en los dominios autorizados.
- Se preparó un seed remoto separado con validación local y altas atómicas con precondición de inexistencia. La simulación offline validó 30 IDs. El plan de producción, los comandos y la recuperación se documentaron sin aplicar cambios.
- Se implementaron el reducer, la persistencia y el merge por UID, manejo de reintentos y guardado de invitado. Un caso de emulador mostró que agrupar IDs activos e inactivos puede denegar la consulta. Se optó por lecturas puntuales y comprobación del catálogo activo solo ante una denegación ambigua. Una falla global conserva el snapshot y oculta los precios sin verificar. Se mantuvo el límite de cuatro líneas y el modelo de Firestore.
- Chrome verificó detalle, drawer, cantidades, confirmación, recarga, carrito vacío y tamaños de 390, 768 y 1440 px. En otro recorrido con Auth Emulator se confirmó el merge invitado, restauración de la cuenta y aislamiento al cerrar sesión. También se verificó el build local con Firebase remoto bloqueado.
- El build base midió 976,54 kB de JavaScript inicial y 262,72 kB gzip. La entrada final mide 242,85 kB y 80,77 kB gzip, con el SDK separado de 734,99 kB y 184,71 kB gzip. El total inicial es 977,84 kB y 265,48 kB gzip. La mejora es de carga diferida de rutas y caché separada. La transferencia fría aumentó y Vite conserva el aviso de tamaño.
- El emulador aprobó 8 casos. El seed local devolvió cero creados y 30 omitidos. Formato, TypeScript, lint, build y diff de Git aprobaron. La auditoría informó cero vulnerabilidades y cero scripts de instalación sin revisar. No hubo dependencias nuevas.
- La suite unitaria final y la ejecución con cobertura aprobaron 423 casos en 31 archivos. Cobertura unitaria de 81,08 % de líneas, 74,48 % de ramas, 78,27 % de sentencias y 78,20 % de funciones. El reducer alcanzó 100 % de líneas y 88,57 % de ramas. Las pruebas reales del emulador se reportan por separado.

## Release v0.3 · 2 de diciembre de 2026

El Project Owner autorizó publicar el Milestone 06 y la configuración de Firebase vinculada al dominio oficial. La inspección previa confirmó el commit remoto `94478c7`, el proyecto Firebase `comic-vault-ecomerce`, la release anterior y cero índices compuestos. Se guardó la configuración anterior para recuperación antes de modificar el dominio autorizado.

- Auth confirmó `proyecto-integrador-m5.vercel.app` en su lista. Email/Password y Google ya estaban habilitados.
- Ocho pruebas de emulador y 423 pruebas de Vitest aprobaron. Firebase CLI compiló y publicó las reglas revisadas y solicitó los seis índices compuestos.
- Dry-run remoto con 30 altas planificadas y 0 existentes. Seed aplicado con 30 altas y 0 omitidos. Verificación posterior con 30 existentes y ninguna alta pendiente. Los seis índices aparecían en construcción en el primer control después del seed.
- Las operaciones autorizadas excluyeron cuentas de prueba, administradores y cambios en el dominio alternativo.

## Milestone 07 · Checkout y pedidos · 2 de diciembre de 2026

El pedido fue implementar el circuito de compra académica, desde el carrito hasta el historial, con una función Vercel autenticada y transacciones Firestore. La referencia local y de seguimiento remoto era `85236ff` en `main`. El alcance autorizó desarrollo, dependencias, pruebas y emuladores.

- Se conectó **Finalizar compra** en carrito y drawer a una ruta protegida con retorno seguro. El reducer mantiene envío, pago simulado y revisión en memoria. La pestaña guarda únicamente el identificador del intento para recuperarlo y consultar el pedido ante una respuesta ambigua.
- Se incorporó `firebase-admin@14.5.1` al backend. La función valida el cuerpo y el ID token, relee precios y stock y confirma la orden con snapshots históricos. Una revisión de precio diferente exige volver a confirmar. Cuando coincide la revisión de Firestore, la misma transacción ajusta el carrito. Si otra sesión lo cambió, lo preserva.
- La función interna de transición valida el claim, restringe estados y restituye stock una sola vez al cancelar. Las reglas locales bloquean el borrado físico de SKUs. Se reutilizan los índices existentes para el historial.
- La primera ejecución combinó fixtures de pedidos con el catálogo del emulador persistente. Se aislaron las suites, se retiraron sus fixtures de producto al finalizar y se repitió sobre un entorno demo limpio. Firestore y Auth Emulator aprobaron 12 casos en 3 suites. La prueba de navegación diferida al catálogo pasó aislada y se dio más margen a su espera bajo carga de cobertura. Vitest aprobó 432 casos en 33 suites.
- Chrome recorrió el carrito invitado, retorno tras registro, merge, revisión, POST con HTTP 200, recarga sin POST, historial y detalle. Se registraron cero excepciones de página y seis capturas locales a 390, 768 y 1440 px. La ruta HTTP se ejercitó con el adaptador de Vite y ambos emuladores.
- La ejecución unitaria con cobertura también aprobó los 432 casos. Incluye backend y frontend y registra 72,44 % de líneas, 66,64 % de ramas, 69,65 % de sentencias y 73,57 % de funciones. La cobertura de líneas del código bajo `src/` fue 79,85 %. El handler HTTP registró 95,34 % de líneas. Las transacciones reales ejecutadas en el emulador se miden por separado.
- Formato, TypeScript, lint, build y diff de Git aprobaron. El frontend compilado no incluye Admin SDK ni las variables administrativas. Vite conserva el aviso existente por el tamaño del chunk de Firebase Web. La auditoría de npm devolvió cero vulnerabilidades y cero scripts de instalación sin revisar.
- El [procedimiento consolidado de publicación](checkout-orders.md#publicación-pendiente-de-una-autorización-consolidada) incluye IAM, secretos de Vercel, reglas y recuperación. La función se probó localmente. La ejecución en Vercel y los flujos autenticados de producción quedan pendientes. No se hicieron commits, push, despliegues ni escrituras en el proyecto real.

## Preparación de v0.4.0 · 2 de diciembre de 2026

El pedido fue preparar la publicación de Checkout & Orders y consolidar la aprobación para identidad de servicio, permisos, secretos de Production, reglas y Git. La compra de verificación quedó sujeta a una autorización aparte.

- Se actualizó la versión local a 0.4.0 y se fijó Node 24.x en el manifiesto. Vercel confirma que el deployment activo corresponde a `85236ff` y que su proyecto tiene Node 26.x por defecto y las variables de sistema habilitadas. Se consultaron solo los nombres de las variables de Production.
- El proyecto Firebase sigue sin facturación asociada. La base `(default)` conserva 30 productos activos y seis índices en estado `READY`. Se respaldaron las reglas de producción y se cotejaron con el candidato. El único cambio local es bloquear el borrado físico de productos.
- Se evaluó la federación OIDC. La configuración sin claves requiere integrar credenciales renovables en los clientes de Auth y Firestore. Se preparó el lote para una cuenta dedicada con el rol personalizado de cinco permisos, certificado en Production y procedimiento de revocación. Los detalles y la referencia de rollback quedaron en el [plan de publicación](release-v0.4.0.md).
- Vitest y cobertura volvieron a aprobar 432 pruebas en 33 suites. Auth y Firestore Emulator aprobaron 12 pruebas en 3 suites. Cobertura unitaria de líneas de 72,44 % global y 79,85 % bajo `src/`. El build aprobó con el aviso existente del chunk de Firebase Web y la auditoría de npm devolvió cero vulnerabilidades.
- El smoke de solo lectura del deployment activo confirmó catálogo, carrito invitado, pantallas públicas de Auth y redirecciones de invitado desde checkout y pedidos con retorno local. El GET de API devuelve HTML y los POST devuelven 405 de plataforma. Se dejó preparada una compra de referencia de una unidad de Mafalda, tomo 1, con el stock y precio observados. Los cambios remotos y la compra quedaron pendientes de aprobación.

## Publicación v0.4.0 y Milestone 08 · 3 de diciembre de 2026

El Project Owner aprobó publicar v0.4.0 y pidió implementar el panel administrativo y el flujo AWS S3 en local. Posponer la compra de producción hasta disponer de cancelación administrativa autorizada y comprobada.

- Se creó la identidad de checkout con el único rol de cinco permisos acordado. La clave se trasladó en memoria a tres variables sensibles de Vercel Production. Se comprobó la política IAM y los nombres y destinos de las variables. La prueba adicional mediante el token de la cuenta de servicio no se completó.
- Se publicaron primero las reglas de checkout. El ruleset activo es `25d05385-0e32-4b4b-ac62-be8f5686f79b` y los seis índices siguen `READY`. Los commits `a23fd81`, `7bbfa30` y `01a8041` publicaron v0.4.0. El handler devolvió 500 por imports relativos ESM sin extensión y por el bloqueo de `require(esm)` de Vercel en la dependencia de Firebase Admin. Los commits `e353a81` y `529ddc1` corrigieron el arranque.
- Vercel confirmó el deployment Production Ready `dpl_8Cnp7x6t5j3xj2gzFWdcrFPFoibR` en el dominio oficial. El smoke confirmó catálogo de 30 productos, carrito invitado, guards, 405 y 401 JSON con `no-store`. Mafalda conservó 17 unidades. La compra y cualquier cambio de inventario real quedaron fuera de las pruebas.
- El panel local incorporó filtros por estado y categoría, cursores, formularios discriminados, guardado transaccional con revisión y analytics acotado. El endpoint de cancelación requiere token verificado y claim, registra estado anterior, nuevo, fecha y operador, y conserva la restitución única de checkout.
- Se agregó firma POST de S3 con límite de tamaño, MIME y checksum, seguida de inspección y publicación condicional desde cuarentena. El primer diseño con cuatro verificaciones de imagen en reglas superó el límite de expresiones. El guardado de referencias gestionadas pasó al backend, y las reglas bloquean esas referencias en escrituras directas. Se preparó el lote AWS con OIDC, bucket privado y CloudFront OAC. Las pruebas de almacenamiento usaron mocks.
- Auth y Firestore Emulator aprobaron 15 casos en 4 suites. Chrome verificó el flujo administrativo, creación con imagen, listado y detalle, cancelación y analytics a 390, 768 y 1440 px. Se guardaron nueve capturas con datos del emulador y no se registraron excepciones.
- Vitest y su ejecución con cobertura aprobaron 444 casos en 37 suites. Cobertura unitaria de líneas de 64,10 % global y 71,56 % bajo `src/`. Módulos principales: handler administrativo 86,36 %, formularios de producto 51,16 %, listas 77,77 %, dashboard 64,28 %, cálculo de analytics 86,66 %, almacenamiento simulado 87,17 %, finalización de media 30,55 % y adaptador AWS 25 %. Las escrituras de producto y la cancelación se probaron por separado en el emulador y el recorrido del navegador. Formato, TypeScript, lint, build y diff aprobaron, con el aviso existente de tamaño del chunk Firebase. La auditoría registró cero vulnerabilidades y cero scripts de instalación sin revisar.
- Los cambios del Milestone 08 quedaron locales, incluidos los dos índices administrativos. Aprovisionar AWS, promover administradores reales y publicar v0.5.0 requieren autorización posterior.

## Preparación de v0.5.0 · 3 de diciembre de 2026

El pedido fue preparar AWS, verificar la cuenta administrativa propuesta, reforzar la seguridad de imágenes y dejar listo el lote de publicación. La autorización de este paso se limitó a lecturas y cambios locales.

- GitHub y el alias de Vercel siguen en `529ddc1` con v0.4.0. Firebase conserva el ruleset publicado y 30 productos activos. Mafalda sigue en 17 unidades y el total de referencia es ARS 65.380,00. Se leyó el binding del runtime y sus cinco permisos. Policy Troubleshooter devolvió `403 SERVICE_DISABLED`, por lo que falta el comprobante de una llamada autenticada con la identidad de runtime.
- Se localizó la cuenta indicada por el Project Owner y se corroboraron Auth y perfil de cliente. La cuenta está activa, sin claims personalizados y con el correo sin verificar. El UID queda fuera del repo y la promoción requiere su confirmación explícita y verificación.
- No se detectó AWS CLI ni perfil o sesión AWS. Vercel confirmó OIDC activo en modo `team`. Se documentó el bucket versionado, trust para Production, acceso preciso por prefijo, CORS, OAC, recuperación y estimación de USD 1,10–5,46/mes con tarifas públicas. Cuenta, elegibilidad de créditos y configuración efectiva de AWS quedan pendientes.
- Se incorporó `sharp@0.35.6` con binarios precompilados y sin ejecutar scripts de instalación. El backend valida bytes, SHA-256, formato, dimensiones, píxeles y decodificación completa. La copia fijó la versión inspeccionada y protege el destino contra sobrescritura. La intención vincula UID y SKU. Si se pierde la respuesta de finalización, la interfaz puede reintentar con el mismo ID.
- Se ensayaron operación S3 sin red, lecturas acotadas, cambios de versión, fallos de AWS, copia condicional, recuperación tras copia y asociación a otro SKU denegada. Pasaron 450 pruebas unitarias en 39 suites y 15 pruebas de emulador en 4 suites. La cobertura unitaria llegó a 66,76 % de líneas y 61,39 % de ramas globales, y 73,30 % de líneas bajo `src/`. Adaptador S3 100 % de líneas, decodificador 100 %, editor de imágenes 75,80 %, handler administrativo 86,36 %, cálculo de analytics 86,66 % y transformación de formularios 100 %. Los porcentajes del adaptador provienen de mocks y no verifican permisos efectivos en AWS.
- Formato, TypeScript, lint, build y diff de Git aprobaron. Los cuatro handlers administrativos cargaron en Node 24 local. El bundle cliente quedó libre de SDK administrativos y `sharp`. Vite conserva el aviso existente del chunk Firebase Web. npm registró cero vulnerabilidades y cero scripts de instalación sin revisar.
- Versión local actualizada a 0.5.0. El [plan de release](release-v0.5.0.md) reúne el lote de infraestructura y el recorrido integral. No se publicaron reglas, índices ni cambios en AWS, Firebase, GitHub o Vercel. Tampoco se realizaron compras, cancelaciones, subidas ni promociones de usuarios reales.

## Activación de la cuenta administrativa · 3 de diciembre de 2026

- Se agregó a **Mi cuenta** el envío y reenvío del correo de verificación de Firebase, con actualización explícita del estado. El emulador confirmó el recorrido completo con el código de acción y comprobó que verificar el correo no concede privilegios.
- Tras la verificación del correo por el titular, Firebase confirmó el UID autorizado y `emailVerified: true`. La identidad de aprovisionamiento, separada del runtime de checkout, sincronizó el perfil de Firestore y asignó únicamente el claim `admin: true`, preservando los demás claims. La lectura posterior confirmó el claim y el rol del perfil.
- Se dejó preparada la publicación independiente del panel con la subida deshabilitada por defecto en la interfaz y en el backend. La publicación y la configuración de AWS quedaron pendientes. El [procedimiento de aprovisionamiento](admin-provisioning.md) incluye renovación de sesión y revocación.
- Pasaron 454 pruebas unitarias en 40 suites, 16 pruebas de emulador en 4 suites, formato, TypeScript, lint y build. Sigue el aviso de tamaño del chunk de Firebase Web.

## Validación OIDC y preparación de S3 en Ohio · 4 de diciembre de 2026

- El Project Owner autorizó exclusivamente la creación del proveedor OIDC de Vercel Production. Se comprobó la sesión temporal con STS, el proyecto Vercel con issuer de equipo, el documento público de descubrimiento y las claves públicas. El issuer fue `https://oidc.vercel.com/santiago-sanchez01`, la audiencia `https://vercel.com/santiago-sanchez01` y el sujeto esperado `owner:santiago-sanchez01:project:proyecto-integrador-m5:environment:production`. El sujeto queda para la prueba del rol con el token de runtime.
- AWS aceptó el único intento de `CreateOpenIDConnectProvider`. La lectura posterior confirmó el issuer y la audiencia. La denegación prevista a partir de la documentación de SCP no se manifestó en esa llamada. La cuenta continuó en Free Tier con USD 100 de crédito, vencimiento del plan informado el 4 de junio de 2027 y sin cambios de facturación ni activación de funciones avanzadas.
- Se agregó `AWS_CATALOG_REGION` para configurar S3 y STS sin fijar la región en el código. Se preservó `AWS_REGION` como respaldo y se probaron la prioridad, el rechazo de valores inválidos y la firma del POST para Ohio con credenciales simuladas. El flujo de verificación de imágenes y copia condicional se mantuvo.
- El [plan de infraestructura](aws-catalog-media.md) documenta el rol federado acotado, S3 privado y versionado, CORS, OAC y la validación pendiente de STS desde Vercel. El proveedor fue el único recurso creado. S3, CloudFront, claves, configuración de Vercel y publicación quedaron pendientes.
- Pasaron 11 pruebas específicas de medios y la suite completa de 456 pruebas en 40 archivos. Formato, TypeScript, lint, build y `git diff --check` aprobaron. El build conservó el aviso de tamaño del chunk de Firebase Web.

## Aprovisionamiento AWS parcial · 4 de diciembre de 2026

- El Project Owner aprobó el rol, bucket, lifecycle de staging, CloudFront con OAC y alertas económicas. Se verificó con STS la cuenta y se reutilizó el proveedor OIDC. Se creó el rol con confianza exacta de Vercel Production y una política inline acotada a los dos prefijos. El simulador confirmó los permisos de lectura y escritura previstos y la denegación de listado, borrado, lectura de versiones publicadas y acceso fuera de los prefijos.
- Se creó el bucket de Ohio con Block Public Access, SSE-S3, Object Ownership, versionado, CORS y lifecycle de cuarentena. Una preflight obtuvo HTTP 200 para el origen oficial y 403 para un origen ajeno. Un HEAD público a una clave inexistente devolvió 403. No se escribieron objetos.
- CloudFront aceptó la política de cabeceras. `CreateDistribution` rechazó el intento con `AccessDenied` y exigió verificar la cuenta con AWS Support. Se detuvo el aprovisionamiento antes de OAC y AWS Budgets. Se preservaron los recursos creados. No se generaron claves.
- TypeScript, lint y build aprobaron. Pasaron 456 pruebas unitarias en 40 archivos y 16 casos de emuladores Firebase en 4 archivos. npm audit devolvió 0 vulnerabilidades y no quedaron scripts de instalación sin revisar. El chunk Firebase Web, separado por la configuración existente de Vite, midió 739,14 kB minificados y 185,47 kB gzip. Se mantuvo la configuración de bundling.
- Se consolidó el ejemplo de configuración para Ohio y se documentaron la validación pendiente del runtime, la publicación y el rollback. Firebase y Vercel Production quedaron intactos. No se hicieron commits ni push.

## Migración a Cloudflare R2 · 6 de diciembre de 2026

### Prompt recibido

<details>
<summary>Texto de la solicitud</summary>

```text
# COMIC VAULT — Milestone 08: Cloudflare R2 Migration & Production Integration

## 1. Role and objective

Act as a Senior Full Stack Engineer, Cloud Architect, Security Engineer and QA Engineer responsible for completing the cloud storage integration of COMIC VAULT.

Continue working on the existing repository. Preserve its architecture, design system, business logic, security controls, TypeScript strictness and established development conventions.

Execute this milestone autonomously in consolidated phases. Avoid unnecessary microsteps and interruptions. Request approval only for sensitive operations, external infrastructure changes, production mutations, destructive actions, commits, pushes or deployments.

## 2. Project context

COMIC VAULT is an educational e-commerce application built with:

- React 18, TypeScript, Vite and Tailwind CSS.
- React Router.
- Context API and useReducer.
- Firebase Authentication and Firestore.
- Firebase Admin SDK.
- Vercel Serverless Functions.
- Vitest, React Testing Library and Firebase Emulator Suite.

The original architecture used AWS S3, presigned POST uploads, CloudFront and Vercel OIDC.

AWS suspended the account due to an administrative identity and payment verification process. CloudFront provisioning was blocked.

The project owner has explicitly decided to migrate the storage integration to Cloudflare R2 to avoid further development delays.

This is an architectural adaptation, not a claim that R2 is identical to AWS S3 or that the academic substitution has already been approved.

## 3. Infrastructure already provisioned

Cloudflare R2 is active.

Bucket configuration:

- Bucket: comic-vault-catalog
- Location: Eastern North America (ENAM)
- Storage class: Standard
- Public access: Disabled
- Public development URL: Disabled
- Custom domains: None

CORS configuration:

- Allowed origin: https://proyecto-integrador-m5.vercel.app
- Allowed method: PUT
- Allowed header: Content-Type
- Exposed header: ETag
- Max age: 3600 seconds

Lifecycle configuration:

- Rule: cleanup-staging-uploads
- Prefix: staging/
- Action: Delete objects
- Intended expiration: 1 day
- Default multipart abort rule preserved.

An Account API Token has been created by the project owner. Verify its intended scope is Object Read & Write restricted to comic-vault-catalog without exposing credential values.

Server-side environment variables:

- R2_ACCOUNT_ID
- R2_ACCESS_KEY_ID
- R2_SECRET_ACCESS_KEY
- R2_BUCKET_NAME

The owner will populate these variables in the local environment.

Never print, expose, commit or transmit credential values in reports, logs or prompts.

## 4. Phase A — Repository audit

Before modifying anything:

- Inspect git status, branch, latest commits and uncommitted changes.
- Preserve existing work, including previous AWS hardening changes.
- Review current storage adapters, API handlers, upload contracts, product image editor, Firebase security rules, tests and documentation.
- Inspect existing AWS-specific dependencies and environment variables.
- Identify reusable components and provider-specific assumptions.
- Establish the current test, build, lint and security baseline.
- Review current official Cloudflare R2 documentation and its S3 compatibility matrix.

Do not assume previously reported test counts or implementation details remain unchanged.

Do not discard existing changes, reset branches or rewrite Git history.

## 5. Phase B — Storage provider architecture

Implement a maintainable storage abstraction without unnecessary overengineering.

Reuse the existing AWS SDK S3 client wherever supported by Cloudflare R2.

Configure the R2 client with:

- Region: auto
- Endpoint: https://ACCOUNT_ID.r2.cloudflarestorage.com
- Bucket name from server-side environment variables.
- Restricted R2 access credentials.

Do not include the bucket name twice in the endpoint.

Keep storage credentials exclusively on the server.

Preserve the existing AWS implementation in Git history and retain reusable provider-independent logic. Determine whether retaining an inactive AWS adapter is justified or introduces unnecessary maintenance.

Remove obsolete dependencies only after verifying they are no longer required.

Document all compatibility differences and decisions.

## 6. Phase C — Secure presigned PUT upload flow

Replace the AWS presigned POST mechanism with Cloudflare R2 presigned PUT.

Preserve the existing frontend experience and administrative image editor.

Required security controls:

- Verify Firebase ID tokens server-side, including revocation checks.
- Require the administrator custom claim.
- Validate upload intent ownership and product association.
- Generate unpredictable server-controlled object keys.
- Restrict upload destinations to staging/.
- Use a 300-second URL expiration.
- Allow JPEG, PNG and WebP only.
- Enforce a maximum accepted image size of 5 MiB.
- Validate MIME type, actual file content and image dimensions.
- Preserve SHA-256 integrity verification.
- Reject malformed, animated or unsupported images.
- Preserve existing image decoder limits and resource protections.
- Strip unnecessary sensitive image metadata where feasible.
- Prevent unauthorized object references in Firestore.

Do not assume presigned PUT provides the same content-length-range guarantees as presigned POST.

Investigate supported signed headers and enforceable size restrictions. Document residual oversized-upload and storage-abuse risks. Implement bounded server-side reads, upload intent quotas or other appropriate mitigations.

If stronger upload restrictions cannot be preserved, propose a secure alternative before weakening the existing security contract.

Review the required CORS headers. Do not broaden the production origin policy unnecessarily.

## 7. Phase D — Secure finalization and publication

Review the previous AWS implementation, particularly object versioning and conditional copy guarantees.

Do not assume R2 provides equivalent versioning or conditional copy behavior.

Design finalization so the exact bytes validated by the server are the bytes published.

Prefer publishing from the bounded, validated server-side buffer or a safely re-encoded derivative rather than copying a mutable staging object after validation.

Requirements:

- Verify upload intent ownership and authorization.
- Validate the uploaded object size before and during reads.
- Compute SHA-256 over the actual bytes.
- Decode and validate image content.
- Publish to an immutable or content-addressed key under published/.
- Prevent staging replacement and time-of-check/time-of-use vulnerabilities.
- Ensure safe retries and idempotent finalization.
- Prevent unintended overwrites.
- Persist only validated published image references.
- Preserve staging lifecycle cleanup.

Review R2 conditional operation support and test the actual guarantees.

Do not weaken security simply to achieve API compatibility.

## 8. Phase E — Image delivery

Keep the R2 bucket private.

Do not enable r2.dev public access or purchase a custom domain.

Implement an appropriate Vercel server-side delivery mechanism for published catalog images.

Requirements:

- Only published/ objects may be served.
- Never expose staging/ objects.
- Prevent arbitrary object key access and path traversal.
- Serve validated image content types only.
- Apply appropriate cache headers for immutable images.
- Include X-Content-Type-Options: nosniff.
- Return controlled 404 and error responses.
- Avoid unnecessary Firestore reads for every image request.
- Preserve existing placeholder and legacy image compatibility.
- Ensure no storage credentials or signed upload URLs are exposed through image delivery.

Review Vercel function response limits, execution limits, bandwidth and caching behavior.

If the existing 5 MiB image limit conflicts with Vercel delivery constraints, implement an appropriate bounded image optimization strategy or propose an alternative before proceeding.

Do not introduce a paid service without explicit approval.

## 9. Phase F — Pending admin filter regression

Investigate the previously reported production error in /admin/products when combining the Cómics category with the Activo status.

- Reproduce the issue.
- Capture the original Firestore error.
- Review product service query combinations.
- Compare declared indexes with deployed production indexes using read-only inspection where available.
- Validate category, active status, search and pagination combinations.
- Verify empty states and retry behavior.
- Add regression tests.

Do not assume the missing composite index hypothesis is confirmed.

Prepare any necessary index deployment separately and request approval before modifying production Firebase resources.

## 10. Phase G — Testing and security

Expand automated coverage for:

- R2 configuration validation.
- Missing credentials and controlled errors.
- Authentication and authorization.
- Presigned PUT generation.
- Expired upload intents.
- Invalid MIME types.
- Oversized files.
- Corrupted and malformed images.
- Image decoder resource limits.
- Checksum mismatches.
- Staging replacement attacks.
- Concurrent and repeated finalization.
- Immutable publication.
- Unauthorized object references.
- Private bucket access.
- Published image delivery.
- Staging access rejection.
- CORS behavior.
- Existing product CRUD workflows.
- Admin filtering regression.
- Cart, checkout, orders and authentication regressions.

Run all applicable project scripts for:

- Formatting.
- Type checking.
- ESLint.
- Unit and integration tests.
- Firebase emulator tests.
- Coverage.
- Production build.
- Dependency audit.
- Git diff validation.

Use mocks for automated tests and keep them independent from production infrastructure.

Do not fabricate successful tests or coverage metrics.

## 11. Phase H — Documentation and academic defense

Update the README, environment example, architecture documentation, release documentation and AI development log.

Create:

docs/adr/001-cloud-storage-provider.md

Include:

- Original AWS S3 requirement.
- Administrative account suspension.
- CloudFront provisioning blocker.
- Alternatives considered.
- Reasons for choosing Cloudflare R2.
- S3 API compatibility and limitations.
- Presigned POST versus presigned PUT.
- Security implications and mitigations.
- Cost considerations.
- Migration and rollback strategy.
- Actual test results.
- Remaining limitations.
- Academic rubric deviation and pending acceptance.

Do not include private account verification documents, sensitive AWS correspondence, credentials or personal information.

Update docs/ai-development-log.md with the actual migration prompt, architectural decisions, findings and lessons learned. Do not invent student reflections or claim unperformed validation.

Prepare release documentation for v0.6.0, but do not publish or tag the release yet.

## 12. Phase I — Production integration preparation

Prepare the exact Vercel environment variable requirements.

Use production-only scope for R2 credentials.

Do not expose them through VITE_ variables or frontend bundles.

Prepare a controlled production smoke test covering:

- R2 connectivity.
- Restricted bucket access.
- Administrator authentication.
- Unauthorized upload rejection.
- Presigned PUT upload.
- Image finalization.
- Image delivery.
- Product image persistence.
- Product detail rendering.
- Admin filtering.
- Mobile responsiveness.
- Existing checkout and order functionality.

Prepare rollback instructions and identify any AWS environment variables that can eventually be removed.

Do not modify Vercel environment variables, deploy, upload real objects, delete cloud resources, modify production Firestore or create billable resources without explicit approval.

## 13. Final deliverable

Execute all safe local implementation, documentation and testing tasks in this session.

At the end, provide a consolidated report in Spanish containing:

1. Initial repository state.
2. Architectural decisions.
3. Files created and modified.
4. Implemented upload and publication flow.
5. Security controls and compatibility limitations.
6. Admin filter diagnosis and resolution status.
7. Actual test results and coverage comparison.
8. Build and dependency audit results.
9. Environment variables required.
10. External infrastructure changes still required.
11. Production deployment and rollback plan.
12. Remaining risks and blockers.
13. Recommended semantic commits.
14. Estimated remaining work before release v0.6.0.

Do not commit, push, deploy or publish the release until the project owner approves the final report.

Prioritize completing the milestone efficiently without sacrificing security, maintainability or academic transparency.

Begin with the repository audit and proceed autonomously through all safe local phases.
```

</details>

### Decisiones y resultados

- La base fue `main` en `e7565cd`, con cambios locales de AWS y BUG-001. Se conservaron el adaptador AWS histórico y sus pruebas. Las rutas de carga pasaron a R2. El SDK ahora usa PUT con tipo y longitud firmados. El token se validará desde el panel de Cloudflare como Object Read & Write limitado al bucket.
- La finalización usa GET condicionado por ETag, lectura acotada, SHA-256, decodificación y re-encode WebP de hasta 4 MiB. El backend publica esos bytes con escritura condicional y nombre que incorpora su hash. La cuota transaccional limita intenciones por administrador. Se mantiene entrega en Vercel sin lecturas a Firestore por imagen, con caché inmutable y bucket privado.
- El 6 de diciembre Firestore volvió a devolver `FAILED_PRECONDITION` para categoría sola y para Cómics + Activo. Siguen seis índices `READY`. Los dos que faltan están declarados localmente y requieren aprobación independiente. Los cuatro filtros de pedidos respondieron HTTP 200.
- Las lecturas R2 no superaron el handshake TLS desde Node ni desde curl en Windows. No se pudo validar en vivo el scope, CORS o lifecycle. No se subieron ni se borraron objetos. La firma y las condiciones observadas en pruebas locales no verifican el comportamiento remoto.
- La auditoría detectó avisos en `cross-spawn`, `minimatch` y `websocket-driver` ya presentes en la base. Se simuló y aplicó la actualización compatible del lockfile sin ejecutar scripts de instalación. Producción conservó sus reglas, índices, recursos y variables. No hubo commits ni push.

### Controles

Chrome con Firebase Emulator aprobó a 393, 768 y 1440 px sin desborde global. Se verificaron protección de rutas, filtros, búsqueda por prefijo, vacío, limpieza, paginación en ambas direcciones, filtros de pedidos e indicadores del dashboard con datos de prueba.

| Control                                                 | Resultado                                                                                                                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base                                                    | 457 pruebas en 40 archivos. 67,13 % de líneas y 62,10 % de ramas.                                                                                                                                 |
| Candidato                                               | 463 pruebas en 42 archivos. 68,81 % de líneas y 62,79 % de ramas.                                                                                                                                 |
| Cobertura por módulo                                    | Adaptador R2, 97,82 % de líneas y 92,15 % de ramas. Entrega, 94,73 % de líneas y 95,65 % de ramas.                                                                                                |
| Firebase Emulator                                       | 18 pruebas en cuatro archivos. Se cubrieron cuotas, expiración, idempotencia, asociación por producto y rechazo de referencias ajenas. El emulador no exige los índices compuestos de producción. |
| Formato, TypeScript, ESLint, build y `git diff --check` | Aprobados. Vite conservó el aviso del chunk de Firebase Web de 739,14 kB minificado. La búsqueda de marcadores de R2, S3 y Firebase Admin en el bundle público no obtuvo coincidencias.           |
| Dependencias                                            | `npm audit` devolvió cero vulnerabilidades y no quedaron scripts de instalación para revisar.                                                                                                     |

## Validación de salida y preparación de Production · 6 de diciembre de 2026

- El titular aprobó la implementación local de R2 de forma provisional. Autorizó como única mutación remota dos índices compuestos de `products` en `comic-vault-ecomerce`. Se crearon `CICAgNiav4AK` y `CICAgNjpgYIK`. Ambos quedaron `READY` y se preservaron los seis anteriores. Las 18 combinaciones de categoría, estado y prefijo devolvieron HTTP 200 en la repetición final. Cómics activos paginó 12 más 3 sin superposición. No se publicó el hotfix de interfaz.
- Se compararon Node, curl con Schannel y AWS SDK en la ruta de solo lectura. El endpoint de R2 resolvió DNS y conectó TCP 443, pero respondió con alerta TLS 40 antes de mostrar un certificado. El fallo se reprodujo fuera del sandbox. El control HTTPS contra Cloudflare respondió y su fecha difirió dos segundos. Quedan pendientes la coincidencia exacta del hostname y la jurisdicción del panel, el diagnóstico de la ruta y las comprobaciones de acceso, privacidad y CORS de R2. El [ADR](adr/001-cloud-storage-provider.md) registra los errores y el comando de Git Bash.
- Se agregó una barrera de Vite verificada con importaciones cliente de `server/` y `api/` rechazadas y acceso SSR permitido. El BFF quedó con un alcance opcional de smoke por UID y SKU que prevalece sobre la bandera de activación. El escaneo no halló los valores locales R2 en archivos del árbol, historial, build ni logs. El build no generó mapas fuente ni incluyó marcadores de los módulos del servidor.
- Pasaron 464 pruebas unitarias en 42 archivos y 18 de Firebase Emulator en cuatro archivos. Cobertura de líneas 68,85 % y de ramas 62,77 %. Aprobaron formato, TypeScript, ESLint, build y `git diff --check`. La auditoría devolvió cero vulnerabilidades y cero scripts de instalación sin revisar. El build conservó el aviso de Firebase Web.
- El [runbook de v0.6.0](release-v0.6.0.md) prepara un deployment con subidas bloqueadas, un smoke temporal acotado, restauración de la referencia de prueba y rollback que conserva entrega R2. No hubo uploads, cambios de documentos, despliegues, modificaciones de variables, commits ni push.

## R2 restablecido y preparación de publicación · 6 de diciembre de 2026

- El titular corrigió `R2_ACCOUNT_ID` usando el hostname que muestra el panel para la API S3. La repetición independiente dio DNS y TCP válidos, TLS 1.3 y 1.2 autorizados y HTTP 200 para HEAD y listado autenticados. El HEAD anónimo devolvió HTTP 400. El preflight de Production devolvió HTTP 204 para PUT y `Content-Type` sin comodín, y el ajeno HTTP 403. El listado de `published/` no encontró objetos. Se verificó también que el diagnóstico de un ID con formato inválido termina antes de hacer llamadas de red. El permiso de escritura, el alcance total del token, la privacidad de `r2.dev` y la política de lifecycle quedan para el panel y el smoke.
- Se añadieron pruebas de presign y finalize con bandera apagada y administradores ajenos al alcance de smoke. Las rutas bloquearon las solicitudes sin construir el cliente R2. La suite final con cobertura aprobó 466 pruebas en 42 archivos, con 69,12 % de líneas y 62,86 % de ramas. Pasaron además 18 pruebas del emulador en cuatro archivos. Una ejecución paralela anterior tuvo una colisión en la carpeta de cobertura. La corrida final produjo el informe completo.
- Se verificó en lectura pública que `seed-comic-mafalda` está activo y conserva un placeholder. El [runbook](release-v0.6.0.md) identifica las variables de Production, el comando de solo reglas, la prueba de SHA-256 y expiración, el restore de las imágenes del producto y el rollback con entrega R2. No hubo escrituras, subidas, cambios de infraestructura, commits, push ni despliegues.

## Publicación inicial autorizada · 6 de diciembre de 2026

- El titular confirmó privacidad, alcance del token, lifecycle y configuración de Production. Autorizó commits, push, respaldo de reglas y la publicación inicial sin subidas. La API de Vercel confirmó repositorio y rama `main`, las cuatro variables de R2 sensibles y limitadas a Production, subidas en `false` y alcance de smoke ausente.
- Se identificó el deployment previo `dpl_Bi4MgBHUXr9YuMbC2frrj4RMT6BZ` y se respaldó la fuente activa de Firestore `25d05385-0e32-4b4b-ac62-be8f5686f79b`. Se comprobaron ocho índices en estado `READY` antes de publicar.
- Se crearon cuatro commits con staging revisado y se verificó el push hasta `b85323d`. Se publicó solo el ruleset `8010a6aa-fa01-4b8f-864c-5758f8a6f640`, que coincidió con el archivo revisado por SHA-256. Tras la publicación, los ocho índices seguían `READY` y las 18 consultas de categoría, estado y prefijo devolvieron HTTP 200.
- Vercel marcó `READY` el deployment oficial `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp`. El log de build confirmó Node.js 24.x. Las pruebas públicas de Chrome y HTTP aprobaron después de ajustar el selector global de feedback del carrito y enviar un cuerpo válido al probar el rechazo de un token inválido en checkout. El BFF de medios devolvió HTTP 404 controlado al consultar una clave canónica inexistente. El panel con sesión administrativa y las vistas autenticadas de pedidos y checkout quedaron pendientes.
- Con el mismo push, Vercel creó automáticamente `dpl_5mMECzyq6JSemNj5BThbTtZGZqP4` en el duplicado `proyecto-integrador-m5-zomp`. Se verificó la integración del proyecto oficial antes del push, pero la del duplicado solo se detectó después. No se configuró ni se desplegó el duplicado mediante comandos. Para el smoke se propone volver a desplegar el SHA oficial desde Vercel, evitando un nuevo evento Git.
- El deployment oficial con entrega R2 y subidas apagadas queda como base de rollback. No se subieron objetos ni hubo escrituras de documentos, órdenes, cambios de variables remotas ni etiquetas. La evidencia posterior se deja local para evitar un push adicional mientras ambos proyectos sigan vinculados.

## Smoke acotado de R2 · 6 de diciembre de 2026

- Se verificaron el UID previamente confirmado, correo, claim `admin: true` y sesión del titular en una ventana aislada. La base bloqueó presign y finalize con HTTP 503 autenticado y 401 anónimo. Se comprobó panel, filtro Cómics + Activo, historial y navegación de checkout. Se respaldó la revisión de `seed-comic-mafalda` y su placeholder con alt. El redeploy temporal fue `dpl_8uwLhYFfaucuLrBWuKDLazdEWk8p`, disparado desde el SHA existente sin GitHub.
- Se creó una intención. Otro SKU recibió HTTP 403. R2 rechazó MIME y longitud alterados con HTTP 403, el BFF rechazó SHA-256 discordante con HTTP 422 y Chrome subió el PNG válido con HTTP 200. Staging quedó bloqueado para el HEAD anónimo y la ruta pública. Dos solicitudes paralelas y una repetición devolvieron el mismo objeto. Se observó un único WebP y no un HTTP 412 del proveedor.
- La imagen WebP real tenía 68 bytes y el SHA-256 correcto en R2. La entrega en Vercel devolvió HTTP 404 y se abortó antes de asociar la imagen. Repetir la lectura con el adaptador local devolvió 200, y agregar un parámetro `name` reprodujo el 404. La inyección de ese parámetro en Vercel queda como hipótesis. Se verificó que la revisión, fecha de actualización y referencia original del producto permanecieron idénticas. Quedaron sin ejecutar expiración, render publicado y sesiones de otras cuentas.
- Se restauró la base, se comprobó bandera apagada y alcance ausente, y se repitió el 503 con el administrador. El firewall bloquea los hosts todavía vinculados al deployment temporal y se conservan los objetos y la intención por alcance autorizado. Los ocho índices y el ruleset se verificaron sin cambios. El [runbook](release-v0.6.0.md) contiene las claves exactas. No hubo órdenes, cambios de documentos de producto, push, etiqueta ni cambios en el duplicado.

## Hotfix de entrega BUG-003 · 6 de diciembre de 2026

- La base oficial seguía devolviendo 404 para GET y HEAD del WebP de prueba. R2 respondió 200 y el objeto conservó sus 68 bytes y SHA-256. Una compilación local aislada del CLI de Vercel generó `/api/catalog-media/[name]?name=$1`. Vercel Dev reprodujo el pathname público con `name` agregado. Los valores conflictivos, repetidos y adicionales fueron observables en la réplica.
- Se acotó la excepción al adaptador de Vercel. El servicio usa el pathname como origen de la clave R2 y admite solo un eco literal coincidente. La misma lectura del WebP real respondió 200 en local en ambas formas admitidas. Los controles de WebP, SHA-256, tamaño, namespace y caché quedaron intactos.
- Pasaron 485 pruebas unitarias en 43 archivos y 18 pruebas de emulador en cuatro. La cobertura global alcanzó 69,19 % de líneas y 62,95 % de ramas. El servicio tocado obtuvo 100 % de líneas y ramas. Build, TypeScript, ESLint y auditoría aprobaron sin vulnerabilidades. La prueba autenticada de bloqueo sigue cubierta localmente por la suite de handlers.
- Se comprobó que el duplicado conserva el enlace con GitHub y solo lista su propio subdominio. La CLI no listó recursos Marketplace asociados. Se solicitó autorización para desconectar su enlace, como condición del push. La base oficial mantiene subidas apagadas y la regla de denegación de la URL temporal está activa. No se realizaron cambios remotos, commits, push ni despliegues en esta fase.

## Publicación autorizada de BUG-003 · 6 de diciembre de 2026

- Se desconectó el vínculo GitHub de `proyecto-integrador-m5-zomp` y se comprobó que el vínculo de `proyecto-integrador-m5` a `main` sigue activo. Se preservaron el dominio, los diez deployments y la configuración de variables del duplicado. La inspección de Marketplace no mostró recursos asociados.
- Se guardó evidencia local y sanitizada de los alias y del deployment temporal. Se verificó que el dominio oficial y la base de rollback correspondían a otro deployment. Se retiró solo `dpl_8uwLhYFfaucuLrBWuKDLazdEWk8p` y la API confirmó HTTP 404. Las claves de R2 y los documentos Firestore de la prueba quedaron intactos.
- GitHub confirmó el SHA `ec9d1c8` después de los tres commits. Solo el proyecto oficial generó un deployment nuevo. Se promovió `dpl_3pjzkMKJWhah3ZqHMSrWSstX56n7`, en estado `READY`, y el WebP existente respondió 200 para GET y HEAD con 68 bytes declarados, HEAD vacío y SHA-256 coincidente.
- La prueba del dominio oficial mostró HTTP 200 para un parámetro `name` conflictivo y para `name` duplicado. Los demás controles de rutas inválidas devolvieron 404. Se restauró la base `dpl_8kWTToFvm7MoC3D1X8tVybgDzuAp` y se verificaron el 503 autenticado en ambas rutas de carga, el 401 anónimo, la tienda, los filtros, el carrito y las rutas autenticadas de pedidos y checkout.
- Se preparó en local un rewrite a un destino estático que no agrega parámetros. La réplica del build de Vercel generó un destino sin query y Vercel Dev conservó los parámetros originales. La corrección posterior no se empujó ni se desplegó. El [runbook](release-v0.6.0.md) conserva la evidencia y el orden propuesto para la próxima promoción.

## Segunda publicación autorizada de BUG-003

- Se autorizó publicar el rewrite estático con las subidas apagadas. Se reconfirmó el SHA remoto `ec9d1c8`, la base oficial `b85323d`, el ruleset vigente y las variables de seguridad. El plan usa un candidato Production con el dominio oficial todavía asignado a la base y verifica caché fría y caliente antes de dar por aceptado el cambio.
- Se repitieron los controles locales. Aprobaron 485 pruebas en 43 archivos y 18 en cuatro archivos de emulador, con cobertura global de 69,17 % de líneas y 62,90 % de ramas. Formato, TypeScript, ESLint, build y `git diff --check` aprobaron. La auditoría informó cero vulnerabilidades y no hubo scripts de instalación sin revisar.
- Los commits `64faf27`, `4c117e6` y `017c3e3` quedaron publicados en `main`. Vercel preparó `dpl_2oGScjKXPiDRxCCMA3nuH1ByhB21` en Production sin asignarle el dominio. La URL propia devolvió 302 por la protección. Se promovió explícitamente y se verificó el dominio oficial antes de aceptar el despliegue. El duplicado siguió sin vínculo y conservó sus diez deployments.
- GET y HEAD del WebP existente devolvieron 200. GET entregó 68 bytes con SHA-256 coincidente y pasó de `MISS` a `HIT`. HEAD declaró 68 bytes y entregó un cuerpo vacío. Las 13 variantes negativas devolvieron 404 antes y después del `HIT`. Chrome decodificó la imagen de 12 × 12. Las pruebas pasaron para tienda, búsqueda, paginación, detalle, carrito y guards, y para panel, Cómics + Activo, checkout e historial con el administrador.
- Presign y finalize devolvieron 503 con la sesión administradora y 401 sin token o con token inválido. Se conservaron el ruleset y los ocho índices. El deployment promovido queda como nueva base R2 de rollback. No hubo nuevas intenciones, objetos, productos modificados, órdenes ni etiqueta. La matriz y la próxima aprobación se detallan en el [runbook](release-v0.6.0.md).

## Smoke complementario autorizado · 6 de diciembre de 2026

- El titular autorizó una intención adicional de PNG sintético, una asociación temporal en Mafalda y el cierre y retiro del deployment de prueba. Se verificaron el claim `admin: true`, el correo verificado, el SKU y su revisión. Vercel preparó `dpl_BwKahuAmquDLn1wYQ1Jgxfw24Dru` desde `017c3e3` sin mover el dominio. La URL propia redirigió al SSO con HTTP 302. Se promovió el temporal para comprobar el flujo en el origen autorizado por CORS.
- Ambos endpoints devolvieron 401 sin token y con token inválido. Otro SKU devolvió 403 y el presign autorizado devolvió 200. El PUT desde Chrome devolvió 200 y expuso el mismo ETag que el HEAD autenticado. GET y HEAD anónimos a staging devolvieron 400 y el BFF devolvió 404. Dos finalizaciones simultáneas y un reintento devolvieron 200 con la misma referencia. R2 listó un solo WebP y el BFF sirvió sus bytes con SHA-256 coincidente. Una única sonda directa con `If-None-Match: *` contra ese mismo WebP y sus mismos bytes capturó el HTTP 412 `PreconditionFailed` real de R2. Los HEAD antes y después confirmaron que no hubo sobrescritura.
- Se asoció temporalmente el WebP anterior mediante el BFF. Firestore verificó referencia, alt y campos ajenos a las imágenes. Chrome renderizó catálogo, detalle y editor a 393, 768 y 1440 px y después de recargar, con cero errores de consola durante ese recorrido. Se guardaron nueve capturas recortadas. Se restauraron imágenes y alt con la revisión vigente y se verificó el placeholder. Aprobaron 30 pruebas focalizadas. Cliente y otro administrador quedaron con evidencia automatizada porque no hubo una sesión autorizada disponible para esos roles.
- El PUT a las `20:25:55 ART`, siete segundos después del vencimiento, devolvió HTTP 403 `ExpiredRequest`. El HEAD autenticado confirmó que el objeto de staging conservó ETag, tamaño y fecha de modificación. Se apagó la bandera, se quitó el alcance y se restauró la base `dpl_2oGScjKXPiDRxCCMA3nuH1ByhB21`. Se retiró solo el temporal `dpl_BwKahuAmquDLn1wYQ1Jgxfw24Dru` y se confirmó HTTP 404 en la API. Las claves exactas y el próximo lote de aprobación figuran en el [runbook](release-v0.6.0.md).
- Tras cerrar la ventana, ambos WebP respondieron 200 para GET y HEAD con integridad verificada y las rutas de medios inválidas devolvieron 404. El host temporal devolvió `DEPLOYMENT_NOT_FOUND`. Se comprobó el 503 autenticado y 401 anónimo de ambos endpoints, junto con tienda, carrito, panel, filtros, checkout e historial. Se confirmaron el ruleset original y los ocho índices `READY`. No se crearon órdenes ni se modificó otro producto. El registro queda local, sin push ni tag.

## Activación general autorizada de v0.6.0

- El titular aceptó la evidencia automatizada de rechazo de cliente y segundo administrador y autorizó la activación general en Production. Se registraron los límites de la prueba real: `412` observado en la sonda condicional directa de R2, finalizaciones concurrentes del BFF con la misma referencia y GET/HEAD anónimos de staging con `400` sin entrega del objeto.
- Se consolidaron BUG-001, BUG-002, BUG-003 y los dos smokes en el [registro de la versión](release-v0.6.0.md). La metadata pasó a 0.6.0 y se conservó el código de aplicación del SHA `017c3e3`. La decisión de arquitectura registra el bloqueo de verificación de AWS y la aceptación académica pendiente.
- La corrida inicial en paralelo con el emulador y el build agotó el timeout de una prueba de carrito. La ejecución de la suite completa y de cobertura con cuatro workers aprobó 485 pruebas en 43 archivos sin cambiar el test ni su timeout. La cobertura fue 69,17 % de líneas y 62,72 % de ramas. Aprobaron 18 pruebas de emulador, formato, TypeScript, ESLint, build y `git diff --check`. La auditoría informó cero vulnerabilidades y cero scripts de instalación sin revisar. El escaneo de valores de R2, archivos privados y patrones de credenciales no detectó coincidencias en el diff del release, historial o bundle examinado.

## Milestone 09A · Piloto de imágenes de catálogo · 7 de diciembre de 2026

- El titular autorizó un piloto de seis productos, condicionado a disponer de imágenes pertinentes y permisos verificables. La consulta pública de Firestore devolvió 29 activos con placeholders y la inspección de solo lectura confirmó 30 documentos. Hellboy: Semilla de destrucción figura inactivo. Se eligieron dos cómics, dos coleccionables y dos artículos de merchandising y se registraron sus datos observados en el [manifiesto](catalog-media-manifest.md).
- La revisión de archivos y de documentación del workspace detectó logos, el placeholder y capturas de interfaz o de pruebas previas. No encontró una imagen de los seis SKU con una licencia o permiso documentado de exhibición en la tienda. Se documentó un pedido de archivo por SKU, con el alt propuesto sujeto a la imagen que se reciba. La carga quedó bloqueada para los seis. No se invocó presign ni finalize, no se abrió una sesión administrativa y no hubo mutaciones de producción.
- Pasaron 26 pruebas focalizadas de carga y entrega, incluida la conversión JPEG a WebP sin EXIF. Chrome verificó cinco placeholders en Home, seis tarjetas y seis fichas a 393, 768 y 1440 px. Cargaron con el alt exacto y `object-fit: contain`, sin desbordamiento horizontal ni errores de consola en el recorrido. La ficha de la gorra conservó el placeholder tras recargar. Se verificó la identidad del deployment oficial en `READY` y se mantuvieron el tag, las reglas y los ocho índices. Los resultados de las imágenes reales y del editor quedan pendientes hasta recibir los archivos y sus permisos.

### Cambio a imágenes auténticas

- El titular priorizó fotos fieles del producto y cubiertas de la edición exacta, y reservó las imágenes generativas para elementos promocionales y decorativos. Se releyeron 30 documentos y se preparó un [inventario de identificación](catalog-media-inventory.md), con las fuentes de consulta y los datos faltantes de cada SKU.
- Se compararon los seis SKU del piloto con fichas de Ovni Press, Ivrea, McFarlane e Iron Studios y con referencias de licencias o proveedor para merchandising. Firestore no registra ISBN en los cómics y los coleccionables del piloto carecen de código de modelo. Para las dos prendas no se acreditó una ficha de Vault Basics. Ninguna referencia se trató como permiso de republicación. No se copiaron fotos de terceros a la lámina ni se pidieron permisos en nombre del titular.
- La lectura pública del WebP manual de Batman: Año Uno devolvió HTTP 200. El hash coincide con el nombre y la imagen de 1308 × 736 muestra a Wolverine. Se dejó intacta la referencia y su alt. La [estrategia](catalog-media-strategy.md) documenta la discrepancia, la aprobación pendiente y el aviso académico. Se armó la [lámina de seis posiciones](catalog-media-contact-sheet.html) con enlaces a las fuentes y la imagen existente identificada como tal. Todas las cargas nuevas siguen bloqueadas. No hubo escrituras remotas ni cambios de código.

### Alineación del catálogo académico

- El titular aclaró que las fichas son datos de una tienda ficticia y autorizó definir referencias publicadas sin inventario físico. Se releyeron los 30 documentos de Firestore. La [alineación](catalog-alignment.md) selecciona 29 referencias comerciales con permisos de imagen pendientes y propone un póster original. Se conservaron los IDs y se dejaron vacíos los identificadores sin sustento. No se aplicaron correcciones ni se cargaron archivos.
- Se prepararon la [lámina completa](catalog-alignment-contact-sheet.html), una propuesta de aviso académico para el pie y el procedimiento de restauración de Batman con revisión vigente. La referencia de Wolverine y el objeto publicado permanecen intactos. Se aplicó localmente el marco carbón 3:4 con contención y relleno a las tarjetas y al detalle, sin cambiar el arte ni desplegar código.
- Se comprobó que el inventario y la lámina contienen los 30 ID únicos de Firestore y que solo se incrusta la imagen manual existente. Aprobaron formato, ESLint, build con TypeScript, 485 pruebas unitarias y `git diff --check`. El build conserva el aviso existente de tamaño del bundle de Firebase. El tag `v0.6.0` mantiene su commit.

## Milestone 09B · Premium Experience

- Con autorización del titular, se restauró el placeholder de Batman: Año Uno y se añadieron únicamente los ISBN de Mafalda y El Eternauta. Las tres escrituras pasaron por el BFF con revisión vigente y la relectura comprobó los campos esperados. Se verificaron la entrega del WebP manual, el ruleset previo y los ocho índices. Permanecieron precios, stock, estado, IDs y referencias históricas. Los cambios de edición o modelo ambiguos quedaron como propuestas. No hubo subidas de productos ni órdenes de producción.
- Se integraron Mi Bóveda, la vista rápida, el pie académico y el marco 3:4 en el [candidato local](premium-experience.md). La ruta lazy usa el mismo carrito y Firebase existentes. El almacenamiento conserva el borrador invitado hasta confirmación de la unión. Las reglas locales limitan acceso al titular y la forma de cada documento. No se desplegaron reglas ni frontend.
- La primera verificación señaló un selector de `status` ambiguo y un mock incompleto al volver a consultar favoritos. Se corrigieron y la suite final y la cobertura aprobaron 493 pruebas unitarias. Aprobaron 19 pruebas de emulador. Chrome verificó los tres perfiles y tres anchos con emuladores. Se registraron las limitaciones del carrito, recuperación de checkout, cobertura y runtime de Vercel.

## Revisión de publicación v0.7.0 — 7 de diciembre de 2026

El propietario autorizó la publicación controlada de Premium Experience y las reglas privadas de Mi Bóveda. La revisión detectó que la confirmación tardía de una escritura podía reemplazar un snapshot más reciente. Se dejó el estado de cuenta a cargo de la suscripción confirmada y se agregó una prueba de regresión. Se amplió la prueba de reglas para invitados, clientes ajenos y administradores, documentos malformados, actualizaciones y consultas superiores al límite. Las reglas de las colecciones existentes conservan su texto.

Vercel confirmó el despliegue activo de v0.6.0. Sus logs identificaron Node 24.x por `engines.node` y la configuración por defecto del proyecto mostró 26.x. Se respaldó el ruleset activo de Firestore y se observaron ocho índices READY. Se preparó el procedimiento de publicación, recuperación y el [plan de Milestone 10](milestone-10.md).

Se aprobaron 494 pruebas unitarias en 45 archivos y 19 casos del emulador en cuatro archivos. En Chrome conectado al emulador se verificaron invitado, cliente y administrador a 393, 768 y 1440 px. La cuenta de administrador autorizada en producción permitió probar la versión activa, incluyendo filtros, editor, checkout e historial. Las sondas de subida enviaron un cuerpo nulo y no generaron intenciones. No se ejecutó una compra.

La cobertura global de la revisión fue 70,60 % de líneas y 63,27 % de ramas. La cobertura de líneas del proveedor de Mi Bóveda se ubicó en 87,35 %. La auditoría de dependencias informó cero vulnerabilidades y la inspección de scripts cero pendientes.

## Milestone 10 — Endurecimiento del candidato

El pedido «COMIC VAULT — Milestone 10: Release Candidate Hardening» solicitó ampliar el carrito, recuperar compras tras interrupciones, aumentar la cobertura de fallos y auditar accesibilidad, rendimiento, seguridad y requisitos académicos. Se autorizó trabajar y hacer commits locales, preservando v0.7.0 en producción.

- Se eligió el mismo documento de carrito, versionado y con escrituras privilegiadas que comparan revisión. La alternativa de ampliar la lista en las reglas habría multiplicado las expresiones. Se preparó una clave de invitado independiente y un procedimiento de reversión que conserva datos.
- Se probó la compra perdida con una consulta autenticada antes de reintentar. Se guardan únicamente identificador y fecha del intento. El precio, el stock y el consumo de la revisión vigente se deciden en la transacción.
- La primera corrida de emulador detectó dos fallos al adaptar pruebas heredadas. El lector web aceptaba solamente el tipo Timestamp del SDK cliente y el test Node intentaba resolver una URL relativa sin servidor. Se compartió la validación de campos con comprobaciones de Timestamp en cada runtime y el emulador pasó a ejercitar el handler real con la solicitud autenticada.
- La primera medición de catálogo y detalle mostró desplazamiento del footer al resolver el contenido. Se reservó un área mínima y se limitaron las lecturas de Home a las entradas renderizadas. Se verificaron roles y tamaños con Chrome y datos del emulador. Los resultados, límites y procedimientos están en el [documento del candidato](release-candidate.md).

## Revisión de publicación v0.8.0

El pedido de publicación estable exigió un deployment de recuperación v2 validado antes de publicar reglas y un carrito de prueba autorizado. La revisión detectó que el candidato exigía revisión exacta a carritos v2 o a clientes que enviaban el flag nuevo. Se cerró esa excepción para órdenes nuevas de cualquier versión y se conservó el hash de reintentos históricos. Se amplió la prueba de cancelación a doce líneas y se verificó con el SDK web que un payload v0.7.0 no puede reemplazar ni borrar un carrito migrado.

Se aisló un snapshot de recuperación en `a97c478` con vista rápida deshabilitada y la misma capa transaccional, administración y entrega de medios. El build local dejó el diálogo fuera de sus chunks y pasaron 27 pruebas críticas. El emulador aprobó sus 23 casos en cuatro suites. La cuenta de cliente autorizada presentó un carrito v1 de una línea. La lectura de esa línea base no escribió datos. Los detalles de rollout y recuperación están en el [procedimiento v0.8.0](release-v0.8.0.md).

## Milestone 10B.2 — Hero y categorías

El pedido «COMIC VAULT — Milestone 10B.2: Homepage Visual Implementation» autorizó preparar una vista previa local a partir de siete imágenes elegidas por el estudiante y reemplazar únicamente la composición del hero y las tres categorías. Se desestimaron los bocetos generados en la etapa anterior como recursos definitivos.

- Los siete nombres base estaban en las carpetas `01-HERO` y `02-CATEGORIAS` del Escritorio, con extensión JPEG. Se inspeccionaron las composiciones, se corrigió en los derivados el giro de DC y Marvel y se verificó por SHA-256 que los originales quedaron intactos. Se usó Sharp para codificar variantes WebP. La etapa no generó imágenes con IA.
- Se preparó una activación local mediante parámetro de URL y fuera del build de producción. Las consultas de los estantes y las demás secciones de Home conservaron su implementación. Se agregaron siete pruebas de navegación, giro automático, pausa, foco, movimiento reducido y respaldo de medios.
- Se inspeccionó la procedencia disponible sin poder acreditar permisos de publicación. Los archivos y capturas permanecen fuera de Git. El detalle técnico y el procedimiento de revisión están en la [dirección artística de Home](homepage-art-direction.md).
- Vitest aprobó 513 pruebas en 47 suites. Chrome generó 14 capturas a 393, 768 y 1440 px. Las siete rutas consultadas devolvieron productos del emulador. El primer intento de seed falló con un timeout y el emulador reportó un error de recursos para el locale `es_AR`. Tras reiniciar Java con locale `en_US`, el seed local creó las 30 fichas.

## Milestone 10B — Universos y Piezas de colección

El estudiante pidió integrar las cinco imágenes de su selección, preservar el encuadre CSS manual de Manga y preparar una única revisión local. La primera búsqueda no encontró los archivos. Una segunda inspección de la carpeta local encontró cuatro JPEG y un PNG. Se generaron diez WebP con Sharp y se confirmó que los hashes de los originales y del CSS manual no cambiaron.

Se reutilizaron el render de medios local y el filtro de colecciones existente. Demon Slayer tiene una salida para el resultado vacío sin incorporar entradas al catálogo. Para las dos piezas se colocó el texto debajo de la fotografía porque la inspección visual mostró marcas y créditos en sus bordes. Las fotografías de Prime 1 Studio y Sideshow quedaron como referencias editoriales locales, con CTA a colecciones y permiso de publicación pendiente. La [dirección artística](homepage-art-direction.md) documenta pesos, encuadres y rutas.

La primera corrida de Vitest mostró timeouts al ejecutarse junto con otros controles. La repetición con dos workers aprobó los 517 casos en 48 suites. Chrome verificó la Home a 393, 768 y 1440 px, la navegación por teclado, los cinco destinos de colección y Mi Bóveda, Quick View y carrito como invitado. Las rutas se verificaron con lecturas del catálogo público. El build excluyó los recursos privados. Prettier señaló el formato preexistente de `HomeVisuals.css` en la comprobación global. El CSS manual se preservó byte a byte.

## Home · Resolución de imágenes para producción

El estudiante informó que las imágenes aprobadas visualmente aparecían en desarrollo y faltaban tras publicar la Home. Se verificó que el código del commit `f82156e` exigía el modo desarrollo y el parámetro privado. La manifestación de disponibilidad editorial solo existía en la carpeta local. Se separó la resolución pública de la vista privada, se prepararon las cuatro carpetas estáticas y se agregó una verificación de build para mantener sincronizados los WebP públicos y el registro de permisos. Como la documentación no acreditaba reutilización de ninguno de los 12 recursos, se mantuvieron sus 24 derivados fuera del build. Las rutas, los estilos y los encuadres aprobados se reutilizaron.

Chrome verificó los respaldos en el build de producción y las doce imágenes en desarrollo a 393, 768 y 1440 px. El preview público local se abrió sin parámetros y no registró 404 de recursos propios. Se comprobó que el build excluyera los archivos y las rutas privadas.

## v0.9.0 — Publicación de medios de Home

El estudiante aprobó expresamente la publicación de las doce imágenes de su selección. El pedido distinguió esa decisión de los permisos de terceros, que siguen sin comprobarse, y exigió conservar el diseño y la configuración de Firebase, R2 y Vercel. Se copiaron los 24 WebP existentes comparando sus bytes, se registró la aprobación en el código y se preparó la versión 0.9.0. La [dirección artística](homepage-art-direction.md) documenta el origen local, las atribuciones disponibles y el peso de las variantes.

La validación previa al push aprobó 520 pruebas, auditó cero vulnerabilidades y verificó las 24 respuestas WebP y sus hashes. Chrome revisó la versión candidata a 393, 768 y 1440 px. Se verificó por lectura que el deployment anterior y la recuperación compatible con v2 estaban en estado READY.
