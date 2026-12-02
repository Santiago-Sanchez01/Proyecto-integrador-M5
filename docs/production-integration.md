# Diagnóstico de producción y plan de integración

La tabla registra el diagnóstico previo al release. El 2 de diciembre de 2026 se ejecutó el lote autorizado para `comic-vault-ecomerce`. Se verificó el dominio oficial en Auth, se publicaron reglas e índices sin Test Mode y se crearon los 30 productos con IDs determinísticos. Un segundo dry-run confirmó 30 existentes y 0 pendientes.

## Evidencia

| Área              | Estado observado                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel            | `proyecto-integrador-m5` está vinculado a `Santiago-Sanchez01/Proyecto-integrador-M5`, rama `main`. El deployment de producción Ready `dpl_H2r95UXv1osPhqPUChZdhnxHLTy8` corresponde a `94478c766cb51512a7f4864ec42238a99fa23b4a`.                                                                                                                                                                                          |
| Configuración web | El proyecto principal tiene los seis nombres de variables Firebase con destino Production. En Chrome la app hizo solicitudes al proyecto `comic-vault-ecomerce`. Los valores de las variables quedaron fuera del reporte.                                                                                                                                                                                                   |
| Segundo proyecto  | `proyecto-integrador-m5-zomp` está vinculado a la misma rama y commit. La inspección no devolvió variables de producción para ese duplicado.                                                                                                                                                                                                                                                                                |
| Dominios          | El alias principal está en el deployment inspeccionado. `comic-vault.vercel.app` respondió HTTP 200 con un sitio de título «Comic vault», y Vercel CLI no lo encontró en el scope de la cuenta. La titularidad y disponibilidad del alias quedan sin verificar.                                                                                                                                                             |
| Firestore         | El catálogo mostró error en Chrome y la consulta pública devolvió HTTP 403 `PERMISSION_DENIED`. La release activa `64061716-48ff-45b2-a342-0c08a724ce66` aplica `allow read, write: if false` global. El conteo privilegiado devolvió cero productos totales y cero activos. La CLI devolvió cero índices compuestos.                                                                                                       |
| Firebase Auth     | Email/Password y Google están habilitados. La lista autoriza `localhost`, los dos dominios Firebase y `comic-vault.vercel.app`, pero falta `proyecto-integrador-m5.vercel.app`. El popup de Google necesita ese dominio autorizado. Aunque Email/Password emita una sesión, la regla actual impide recuperar o crear el perfil Firestore y habilitar la cuenta en la app. La validez de credenciales reales no se verificó. |

## Procedimiento de integración y recuperación

Destino Firebase `comic-vault-ecomerce` y Vercel `proyecto-integrador-m5`. Conservar ambos proyectos y el alias actual. Confirmar titularidad antes de cualquier decisión futura sobre el dominio preferido.

1. En Firebase Console, Authentication → Settings → Authorized domains, agregar `proyecto-integrador-m5.vercel.app`. Conservar el dominio previsto y los existentes.
2. Antes de desplegar, registrar la release actual y resguardar una copia local del ruleset. Validar la versión del repositorio en emulador. Ejecutar el comando de despliegue solo después de autorizar este lote.

   ```bash
   firebase deploy --only firestore:rules,firestore:indexes --project comic-vault-ecomerce
   firebase firestore:indexes --project comic-vault-ecomerce
   ```

3. Esperar que los índices estén listos. Confirmar lectura pública de productos activos, denegación de documentos privados y guard de órdenes. La verificación con usuarios de prueba reales requiere autorización explícita.
4. Revisar y simular el catálogo. El primer comando es totalmente local. El segundo solo lee la existencia de los 30 IDs. Usá una identidad operativa con credenciales de corta duración y permisos Firestore, fuera del frontend y del repositorio. El ejemplo usa Application Default Credentials de Google Cloud CLI.

   ```bash
   node scripts/seed-production.mjs --project=comic-vault-ecomerce --offline
   gcloud auth application-default print-access-token | node scripts/seed-production.mjs --project=comic-vault-ecomerce
   ```

5. Comparar los IDs planificados y aplicar únicamente con autorización y confirmación explícita de proyecto.

   ```bash
   gcloud auth application-default print-access-token | node scripts/seed-production.mjs --project=comic-vault-ecomerce --apply --confirm-project=comic-vault-ecomerce
   ```

6. Verificar recorrido de catálogo, Email/Password, Google, perfil y persistencia en el alias autorizado. Usar cuentas de prueba aprobadas. Registrar sus UID para deshabilitarlas al terminar.

El script valida los 30 documentos con el mapper existente, usa IDs determinísticos y envía un lote atómico con la precondición `exists:false` por alta. Si otro operador crea un ID después del dry-run, Firestore rechaza el lote y se puede simular de nuevo. El token se lee por stdin y queda en memoria. El seed de desarrollo sigue apuntando exclusivamente al emulador.

**Riesgos y recuperación.** Las reglas tienen efecto sobre todas las sesiones, los índices pueden tardar y el catálogo inicial incluye imágenes provisorias. Si falla el acceso, restaurar la release de reglas registrada o desplegar su copia aprobada. Para revertir Auth, retirar únicamente el dominio agregado. Si se necesita ocultar el seed, desactivar solo los IDs creados según el reporte y verificar que nadie los haya modificado. Deshabilitar las cuentas de prueba autorizadas. Mantener los índices mientras se evalúa su uso. Cualquier rollback que escriba producción requiere autorización. El plan no cambia Spark.
