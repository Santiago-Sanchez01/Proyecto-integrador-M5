# Carrito y experiencia de compra

CartProvider se monta bajo AuthProvider y expone CartContext y useCart. El reducer aplica las cinco acciones de dominio de forma pura. Valida cantidades enteras, disponibilidad, stock de referencia y unicidad. Cero elimina la línea. Los totales se derivan en centavos de ARS con las utilidades compartidas. Las cards y el detalle agregan productos. El Header abre un diálogo nativo con foco devuelto al cierre y bloqueo de scroll. La página de carrito muestra estimaciones y pide confirmación para vaciar.

## Persistencia y revalidación

El invitado usa la clave y versión de almacenamiento existentes con fecha ISO. Se valida el snapshot, se recupera un carrito vacío ante datos incompatibles y se conserva un borrador en memoria si falla la escritura. Antes de migrar un invitado o cargar un carrito de cuenta, se consultan los IDs únicos del catálogo y se refrescan precio, stock y presentación. Se recortan cantidades y se retiran productos inactivos, sin stock o ausentes. Si un permiso puntual es ambiguo se comprueba el acceso al catálogo activo. Una falla global preserva los datos para reintento y oculta los precios no verificados. Los importes de pantalla siguen siendo estimativos.

Al iniciar sesión se lee el documento privado por UID. Una transacción reevalúa el último carrito y aplica el merge. Una línea compartida toma la **mayor** cantidad válida, con tope de stock. Las líneas existentes de cuenta tienen prioridad. El invitado conserva las líneas que no entran en el límite. El almacenamiento invitado se compara con el snapshot leído antes de actualizarlo, después de confirmar la transacción. Si otra pestaña modificó los datos se conserva la versión más nueva. La comparación de localStorage es optimista entre pestañas. Repetir el merge sobre el mismo estado converge y no suma unidades.

Las ediciones de cuenta se guardan una a la vez con transacciones. Una adición reintentada asegura la cantidad objetivo. Dos adiciones simultáneas que parten de la misma cantidad y buscan el mismo objetivo se consolidan. El reintento de una cantidad explícita aplica esa cantidad sobre la última versión, si sigue siendo válida. Una falla conserva la operación pendiente en memoria por UID durante cambios de sesión de esa pestaña. Una recarga completa puede perder operaciones que nunca llegaron al servidor. Las respuestas de una sesión anterior se descartan al cambiar la identidad. Se evita onSnapshot para que una lectura remota no sobrescriba un cambio optimista y para limitar lecturas. La vista vuelve a leer al cambiar sesión o al reintentar.

## Límite temporal

Se conservan **cuatro líneas y 99 unidades por línea**, igual que en Firestore. El ensayo anterior con cinco líneas completas superó el presupuesto de expresiones. Se evaluó separar las líneas en una subcolección. Requiere migración, nuevas reglas, paginación, borrado coherente y una forma transaccional de acotar el total de líneas. Un esquema más compacto también cambiaría el contrato del documento y la hidratación de carritos existentes. Se mantiene la validación actual hasta probar una migración compatible. Las reglas y los índices de este milestone conservan el esquema desplegable anterior.

## Rendimiento medido

| JavaScript del build         |             Base `94478c7` |               Milestone 06 |
| ---------------------------- | -------------------------: | -------------------------: |
| Entrada de la aplicación     | 976,54 kB · 262,72 kB gzip |  242,85 kB · 80,77 kB gzip |
| SDK Firebase separado        |     Incluido en la entrada | 734,99 kB · 184,71 kB gzip |
| JavaScript inicial combinado | 976,54 kB · 262,72 kB gzip | 977,84 kB · 265,48 kB gzip |

Catálogo, ficha, carrito completo, drawer y servicio de carrito de cuenta se difieren hasta que se usan. El SDK tiene su propio archivo cacheable y sigue siendo necesario al inicio. La transferencia fría combinada creció levemente. Vite aún advierte por el tamaño del SDK. El hero móvil usa 40 px de padding vertical por lado y un emblema de hasta 272 px. Chrome verificó el build compilado con Firebase remoto bloqueado.

## Antes de Checkout & Orders

Implementar servidor privilegiado con token verificado, relectura de precios y stock, idempotencia por UID y checkoutId, y orden e inventario en la misma transacción. Definir restauración única al cancelar, retención de SKUs, costos de envío y validación de concurrencia. El carrito actual no descuenta ni reserva inventario.
