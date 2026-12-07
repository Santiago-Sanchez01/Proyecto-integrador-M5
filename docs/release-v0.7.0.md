# Publicación v0.7.0 — Premium Experience

El backend incorpora únicamente las reglas de `users/{uid}/wishlist/{productId}`. Cada documento contiene el ID del producto. Su titular puede leerlo, crearlo o borrarlo. Las consultas requieren un límite de hasta 60 resultados. Un administrador conserva los permisos de su propia cuenta. Los ocho índices existentes y las variables de Firebase y R2 se conservan.

## Publicación controlada

1. Verificar el enlace GitHub del proyecto oficial `proyecto-integrador-m5`, el destino de `main` y el proyecto Firebase `comic-vault-ecomerce`. Comparar el ruleset activo con el código de v0.6.0 y respaldar la fuente remota.
2. Confirmar los controles locales, el runtime efectivo del candidato, y que el SHA revisado construya un candidato Production sin mover el dominio oficial mientras se completa la verificación.
3. Publicar solo Firestore Rules y comprobar que la fuente coincide con la revisada. Confirmar los ocho índices READY y verificar v0.6.0 con las nuevas reglas.
4. Promover el candidato READY. Comprobar que el dominio sirve su SHA, que `VITE_CATALOG_UPLOADS_ENABLED` conserva `true` y que `CATALOG_UPLOAD_SMOKE_TARGET` sigue ausente.
5. Verificar catálogo, R2, carrito, vista rápida y Mi Bóveda en el dominio oficial. Usar sesiones autorizadas para comprobar las rutas protegidas. Guardar y restaurar cambios de prueba de Mi Bóveda. La publicación del tag depende de estas verificaciones.

## Recuperación

La línea base de v0.6.0 se verificó como READY en `46e297bf70dd33a0d36389f6b811e4d9a4086b18`, con ocho índices READY. Los logs de compilación de Vercel identifican Node 24.x por `engines.node` pese al valor 26.x en los ajustes del proyecto. Firebase Admin 14.5.1 requiere Node 22 o superior y Sharp 0.35.6 requiere 20.9 o superior. La misma selección debe verificarse en los logs del candidato. [Resolución de Node.js en Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

- Frontend. Volver a `dpl_9yAuSLHnJ4x94BmtNZRTVFzDBkPT` mediante Vercel Instant Rollback. El fallback de emergencia `dpl_2oGScjKXPiDRxCCMA3nuH1ByhB21` conserva la entrega R2 con subidas deshabilitadas. Comprobar el alias, el SHA, el catálogo y la entrega WebP después del cambio.
- Firestore. Volver a publicar como release activa el ruleset previamente respaldado `8010a6aa-fa01-4b8f-864c-5758f8a6f640` si las reglas causan la regresión. Los documentos de Mi Bóveda se conservan y la release anterior deniega su acceso. Un rollback del frontend por sí solo no requiere cambiar el ruleset de Mi Bóveda.
- Runtime. El repo solicita Node 24.x en `engines.node`. Si el proveedor informa otro runtime efectivo, detener la promoción y documentar el candidato afectado. Ante un cambio de configuración, recuperar el valor anterior del proyecto y, si afectó el despliegue actual, reasignar el alias al despliegue seguro ya construido.

Los identificadores de la publicación y las pruebas realizadas se pueden contrastar con el [historial de releases](https://github.com/Santiago-Sanchez01/Proyecto-integrador-M5/releases).
