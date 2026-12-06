# Administración · Milestone 08

El panel local usa un layout propio y las rutas `/admin`, `/admin/products`, `/admin/products/new`, `/admin/products/:id/edit`, `/admin/orders` y `/admin/orders/:id`. Las rutas requieren sesión y el claim booleano `admin`. Las reglas de Firestore protegen los datos y la función de transición vuelve a verificar el ID token, su revocación y el claim. El rol del perfil sirve como dato de presentación.

## Productos

El listado combina prefijo de nombre normalizado, categoría y estado. Lee hasta 13 documentos para presentar una página de 12 y detectar la siguiente. Los dos índices locales nuevos permiten ordenar por nombre con categoría y categoría más estado. Los formularios seleccionan la unión de especificaciones según categoría, guardan importes en centavos y preservan ID y fecha de creación. La opción Activo permite desactivar y reactivar. Las reglas prohíben borrar físicamente el producto.

Las ediciones comparan la revisión exacta de Firestore y el stock que vio el administrador dentro de una transacción. Si checkout u otro operador cambió la revisión, el panel rechaza el guardado y pide revisar el estado actual. Si el cambio ocurre durante la transacción, Firestore reintenta la lectura y se vuelve a comprobar la revisión. Los snapshots de pedidos conservan los valores al momento de comprar.

La primera imagen es la principal. Quitar una referencia solo modifica el producto. El producto guarda hasta cuatro imágenes y los placeholders anteriores siguen funcionando. El editor reserva un SKU al abrir un formulario nuevo y guarda mediante `POST /api/admin/products`. El backend verifica el claim y valida la revisión y las referencias de imagen. Cada alta de imagen exige una intención del mismo SKU y operador. Las reglas impiden registrar referencias gestionadas por escrituras directas.

El candidato v0.6.0 usa [R2 privado y PUT firmado](adr/001-cloud-storage-provider.md). El backend publica una imagen WebP validada y el panel conserva la previsualización, el progreso y los reintentos. Los índices requeridos por el catálogo administrativo se gestionan por separado en el [plan de BUG-001](admin-filters-hotfix.md).

## Pedidos

El listado por estado ordena por fecha descendente, usa cursores de Firestore y muestra 12 órdenes por página. El detalle muestra importes, entrega e historial. Las transiciones usan `PATCH /api/admin/order-status`, con cuerpo exacto `{orderId, status}` y un ID token Firebase. El operador se obtiene exclusivamente del token. El historial guarda el estado anterior, el nuevo, fecha y UID. Las órdenes admiten pendiente → en proceso o cancelado, en proceso → completado o cancelado. Cancelado y completado son terminales. Un diálogo confirma la cancelación. La transacción de checkout restituye inventario y agrega una entrada de auditoría una sola vez.

## Indicadores

- Productos activos e inactivos son conteos de catálogo. Sin stock y stock bajo consideran todos los productos, inclusive los inactivos. Stock bajo significa 1 a 5 unidades.
- Pedidos totales suman los conteos de cada estado. El listado reciente utiliza los cinco pedidos más nuevos.
- Ventas simuladas, evolución diaria y productos más vendidos consideran pedidos completados creados en los últimos 30 días. El monto incluye envío, y los productos se ordenan por unidades históricas. Se consulta un máximo de 401 documentos para informar si el resumen se limita a los 400 más recientes. Se agrupa por fecha de Buenos Aires. Cancelados, pendientes y en proceso quedan fuera de las ventas.
- Firestore calcula los conteos en servidor. Las vistas muestran estados vacíos y errores con reintento. Los valores representan compras académicas.

## Desarrollo y publicación

Iniciá Auth y Firestore Emulator con `demo-comic-vault`. Corré el seed solo en el emulador y Vite con `VITE_FIREBASE_USE_EMULATORS=true`. Para la sesión administrativa local se puede crear una cuenta en Auth Emulator y asignar `admin: true` con Admin SDK apuntando explícitamente a ambos emuladores. Cerrá e iniciá sesión para renovar el token. La operación fuera de emuladores requiere autorización por UID y una identidad separada. Consultá [aprovisionamiento](admin-provisioning.md).

Antes de publicar v0.5.0, aprobar además la publicación de reglas e índices del Milestone 08, comprobar los índices `READY` y validar el API con un administrador autorizado. Verificar protección de rutas para invitado, cliente y administrador, guardado concurrente, carga con mock y luego contra AWS autorizado, permanencia de la imagen en storefront, creación de una orden y cancelación auditada. La compra y cancelación en producción requieren aprobación específica. Guardar el deployment y ruleset previos. Ante fallo, restaurar el deployment anterior, consultar el pedido si hubo respuesta ambigua y conservar la auditoría de cualquier transacción confirmada.
