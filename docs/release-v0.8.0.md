# COMIC VAULT v0.8.0 — Publicación y recuperación

La línea base anterior es v0.7.0, commit `04bbce705e684286e7d65019e8940d83bcf5e784`, deployment `dpl_7S1PhXUkNb59fHttAfnTsR5SvBDf` y ruleset `b2803ccf-fba9-4073-8c57-4f5d1b303ba6`. El cambio de reglas se limita a proteger carritos con versión. Conservar los ocho índices, el dominio oficial, habilitación de carga y credenciales existentes.

## Migración y controles

- El documento de la cuenta se migra al primer guardado por `PATCH /api/cart`. Se preservan las líneas y se admiten hasta doce productos y 99 unidades por línea. Firestore conserva el permiso de lectura del titular y permite a v0.7.0 escribir únicamente carritos sin versión. Una pestaña vieja que intente reemplazar o borrar un documento migrado recibe un error de permisos. La recarga debe usar el cliente compatible.
- Toda orden nueva, incluso si viene de v0.7.0, exige coincidencia exacta de revisión, IDs y cantidades. El servidor consulta precios y stock del catálogo. La transacción crea la orden, descuenta stock y limpia el carrito solo al consumir esa revisión. El hash del intento conserva el contrato anterior para responder a reintentos de órdenes históricas. Consultar un ID ajeno nunca devuelve la orden del otro UID.
- Las marcas de intento contienen ID y fecha por cuenta. Un marcador heredado se importa conservando el ID y toma la fecha de la primera importación. Los marcadores vencidos se limpian después de confirmar que no hay una orden. Un reloj atrasado conserva la marca para una consulta posterior.
- Ese vencimiento corresponde al marcador del navegador. El backend conserva la clave de idempotencia en la orden existente para que pueda recuperarse después de ese plazo. Los intentos que nunca registraron orden no crean documentos que limpiar.
- La edición local del carrito se confirma por revisión. Si la escritura vence, se carga el estado confirmado y se pide revisar antes de repetir. Los datos invitados v1 se conservan en una clave separada. Conviene recargar pestañas antiguas tras el cambio de frontend.

## Orden de publicación

1. Detener temporalmente la asignación automática del alias en el proyecto oficial. Construir dos deployments con configuración Production y protección de acceso. El snapshot de recuperación `a97c478cbcb7cf58a917f65583d16a26d8fd3b48` conserva exactamente el mismo backend de carrito y órdenes y compila la vista rápida deshabilitada. El candidato estable vuelve a habilitarla.
2. Validar IDs, SHAs, Node 24.x, estado READY y el enrutamiento en ambas URL protegidas. Probar autorización, creación simultánea, recuperación, migración y cancelación de doce líneas en emulador. El smoke sobre el deployment protegido valida rutas y entrega R2 con solicitudes sin efectos.
3. Respaldar las reglas remotas y publicar solo el archivo Firestore revisado. Verificar hash, los ocho índices y que v0.7.0 todavía lea el carrito heredado. Mantener el alias en v0.7.0 hasta completar estas comprobaciones.
4. Promover el candidato y verificar el alias. Con el cliente de prueba autorizado, validar el carrito heredado, añadir cinco productos distintos o completar ese mínimo, comprobar persistencia, conflicto de revisión y rechazo de una escritura heredada. Retirar únicamente líneas de prueba y conservar la versión 2. Probar checkout por navegación y consulta, sin crear compras de producción.
5. Validar invitado, cliente y administración, y comprobar entrega R2 existente. Crear el tag anotado y la release solo después de verificar producción. Restituir el ajuste original de asignación automática.

## Rollback

**Desde el primer commit exitoso de un documento con `version: 2` en Firestore, queda prohibido regresar a v0.7.0 o a las reglas anteriores.** Al promover, considerar posible una escritura de cualquier sesión activa. Usar el deployment compatible si no puede demostrarse que todavía no ocurrió una escritura v2.

- Antes de cualquier escritura v2 confirmada, recuperar el alias de v0.7.0 si corresponde. Verificar catálogo, autenticación, reglas y estado del carrito. Con las reglas nuevas, v0.7.0 sigue operando carritos v1.
- Después de una escritura v2, promover exclusivamente el deployment de recuperación READY y conservar el ruleset compatible. Esta versión mantiene carrito, checkout, administración, cancelación, Mi Bóveda y entrega R2. Se puede retirar temporalmente la vista rápida con ese cambio de frontend. El modelo y las órdenes se conservan.
- Una falla compartida por ambos deployments requiere corregir el backend compatible. No truncar carritos, revertir su versión ni editar inventario para subsanar un incidente.

## Evidencia académica

| Área                             | Evidencia automatizada o local                                                                                          | Verificación de producción                                                                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carrito, checkout y pedidos      | Emulador con migración, rechazo del cliente heredado, doce líneas, recuperación, revisión consumida y restitución única | Lectura y migración acotadas al cliente autorizado. Creación de órdenes, cancelación y descuento de stock se verifican en emulador                                   |
| Auth, administración y Mi Bóveda | Guards, claim verificado, rechazo de acceso cruzado y límite de consulta de wishlist                                    | Smoke de navegación y permisos con sesiones autorizadas                                                                                                              |
| Medios                           | Verificación de carga, integridad, idempotencia y servidor privado                                                      | Solo lectura de WebP existentes. Sin nuevas subidas                                                                                                                  |
| Accesibilidad y rendimiento      | Auditoría práctica y mediciones de laboratorio documentadas                                                             | Smoke responsive en tres anchos. Las métricas de laboratorio no representan datos de usuarios reales                                                                 |
| Consigna y procedencia           | Arquitectura, reproducibilidad, registro de IA y manifiestos                                                            | Rúbrica oficial completa pendiente de cotejo. Sustitución de AWS S3 por Cloudflare R2 pendiente de aceptación académica. Permisos de imágenes comerciales pendientes |

Las evidencias de despliegue y el resultado del smoke se publican con la release cuando se supera la verificación. [Procedimiento de promoción en Vercel](https://vercel.com/docs/deployments/promoting-a-deployment)

La revisión local del candidato estable aprobó 506 pruebas unitarias y 23 casos de emulador. El build conserva el chunk Firebase Web de 740,63 kB minificados. La auditoría informó cero vulnerabilidades, cero scripts de instalación pendientes y el escaneo no encontró coincidencias con secretos locales ni archivos privados rastreados.
