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
