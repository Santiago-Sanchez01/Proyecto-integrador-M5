# BUG-001 — Filtros de productos administrativos

El 4 de diciembre de 2026 se reprodujo el error con una consulta de solo lectura a Firestore en `comic-vault-ecomerce`. La combinación **Cómics + Activo** devolvió HTTP 400, `FAILED_PRECONDITION` y el mensaje `The query requires an index.`. También falló **Cómics + Todos**. Las lecturas sin filtro y por prefijo con estado activo respondieron. La consulta que falló con Cómics y Activo también devolvió el mismo error con acceso público.

| Índice de `products`, ámbito colección, ascendente | Repositorio | Producción antes del hotfix |
| -------------------------------------------------- | ----------- | --------------------------- |
| `category + nameNormalized`                        | Declarado   | Ausente                     |
| `category + active + nameNormalized`               | Declarado   | Ausente                     |

Los otros seis índices declarados estaban `READY`. El desempate ascendente por ID de documento usa el campo implícito `__name__`. La consulta, el límite de 12 filas y los cursores se conservan. El cliente local agrega **Limpiar filtros**, que vuelve a la primera página. Un error Firebase muestra el código original con un mensaje recuperable. Los detalles devueltos por Firestore quedan fuera de la interfaz.

## Publicación independiente

El 6 de diciembre de 2026 se crearon los índices `CICAgNiav4AK` y `CICAgNjpgYIK` con las definiciones de arriba y sin tocar reglas o documentos. Ambos llegaron a `READY`. Los seis existentes se conservaron. Durante la primera lectura al salir de `CREATING` hubo respuestas HTTP 400 sin diagnóstico conservado. La repetición en serie confirmó HTTP 200 para 18 combinaciones de categoría, actividad y prefijo. Cómics activos fue accesible con y sin autenticación. El prefijo `maf` devolvió un resultado, y el cursor de Cómics activos devolvió 12 y 3 filas en dos páginas sin superposición. Esta validación se realizó contra la API de producción. El hotfix visual sigue local.

1. Tras la aprobación explícita, crear únicamente los dos índices faltantes en la base `(default)`. Volver a listar el inventario antes de ejecutar y omitir cualquier índice que ya exista.

   ```powershell
   gcloud.cmd firestore indexes composite create --project comic-vault-ecomerce --database '(default)' --collection-group products --query-scope collection --field-config 'field-path=category,order=ascending' --field-config 'field-path=nameNormalized,order=ascending' --async
   gcloud.cmd firestore indexes composite create --project comic-vault-ecomerce --database '(default)' --collection-group products --query-scope collection --field-config 'field-path=category,order=ascending' --field-config 'field-path=active,order=ascending' --field-config 'field-path=nameNormalized,order=ascending' --async
   gcloud.cmd firestore indexes composite list --project comic-vault-ecomerce --database '(default)'
   ```

2. Esperar el estado `READY` de los ocho índices. Repetir las consultas acotadas y hacer smoke con una sesión administrativa existente. Comprobar categoría y estado con y sin prefijo, cursor siguiente/anterior, categoría sola y una combinación vacía. El deployment actual ya contiene las consultas correctas y recupera la carga con los dos índices. Firestore Emulator prueba reglas y comportamiento de consultas, pero no exige índices compuestos. [Índices de Firestore](https://firebase.google.com/docs/firestore/query-data/indexing) · [Diferencias del emulador](https://firebase.google.com/docs/emulator-suite/connect_firestore#how_the_cloud_firestore_emulator_differs_from_production)
3. Publicar los cambios de interfaz solo si se autorizan. Partir del SHA vigente de `origin/main` en un checkout aislado. Aplicar únicamente `src/pages/admin/AdminState.tsx`, `AdminLists.tsx`, `AdminDashboard.tsx`, `src/tests/admin/admin-views.test.tsx`, `src/tests/emulator/admin.integration.ts` y este documento. Revisar el staging por nombre y diff antes de crear el commit `fix(admin): improve catalog filter recovery`. El registro de IA contiene cambios de varias sesiones y puede incorporarse en un commit documental posterior.
4. Si la interfaz publicada falla, volver al deployment anterior de Vercel. Conservar los índices para que la consulta de ese deployment siga funcionando. No cambiar reglas, Firebase Auth, recursos AWS ni valores de Production como parte de este hotfix.

## Lecturas operativas

Los cuatro filtros de pedidos y la consulta de completados de 30 días respondieron HTTP 200 en producción. Los conteos leídos fueron 30 productos activos, 0 inactivos, 2 sin stock y 9 con stock entre 1 y 5. Había 1 pedido completado, 1 cancelado y ninguno pendiente o en preparación. Los KPI de stock cuentan el catálogo, mientras las ventas simuladas incluyen pedidos completados y se agrupan por la fecha del pedido en Buenos Aires.
