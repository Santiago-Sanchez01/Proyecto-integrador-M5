# Capa de datos de Comic Vault

Los tipos existentes en `src/types` representan el dominio. `src/data/documents.ts` valida y transforma los datos externos. `src/data/firestore.ts` adapta snapshots y centraliza errores. Los módulos de `src/services` usan el SDK configurado en `src/config/firebase.ts` y se pueden invocar fuera de React.

## Colecciones

| Ruta                   | Identidad y datos persistidos                                                                                                                                                                                                     | Acceso                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `products/{productId}` | ID en la ruta. Nombre y nombre normalizado, descripción, moneda ARS, precio en centavos, stock, imágenes, franquicia, marca, personajes, colecciones, categoría, subcategoría, especificaciones, visibilidad, destacado y fechas. | Lectura pública de activos. Escrituras y lectura de inactivos con claim administrativo.               |
| `users/{uid}`          | UID de Firebase Auth en la ruta. Email, nombre visible, foto, rol y fechas.                                                                                                                                                       | Lectura propia. Alta como `customer` con email del token. Edición propia de nombre y foto.            |
| `carts/{uid}`          | UID en ruta y campo `userId`. Líneas con ID de producto, presentación, imagen, cantidad, precio orientativo y stock orientativo, más fecha de actualización.                                                                      | Lectura, escritura y borrado propios.                                                                 |
| `orders/{orderId}`     | ID en la ruta. `checkoutId`, comprador e identificación, líneas históricas con precios unitarios y subtotales, envío, pago simulado, importes, estado, historial y fechas.                                                        | Lectura del comprador o administrador. Todas las mutaciones se reservan para un backend privilegiado. |

Las categorías y subcategorías se mantienen como constantes TypeScript. El tipo Producto conserva tres variantes con especificaciones propias. Las reglas validan las categorías, campos, tipos y límites de escritura. Los mappers complementan las reglas con validación de unicidad de líneas, elementos de listas y normalización de texto. El carrito admite hasta cuatro líneas y 99 unidades por línea. Cada producto admite hasta cuatro imágenes. Los dos límites son temporales. El emulador rechazó escrituras válidas al probar cinco líneas y cinco imágenes con campos opcionales porque se alcanzaron las 1.000 expresiones de reglas. Para ampliar los límites, hay que reducir el costo de validación y volver a probar altas y ediciones con documentos completos.

En Firestore las fechas son `Timestamp`. Los servicios usan `serverTimestamp()` para las escrituras actuales. Durante la lectura, los mappers incorporan el ID del documento, transforman fechas e historial a `Date` y validan el resultado. Los campos opcionales ausentes se omiten durante la escritura. El contrato del carrito de invitado conserva campos de fecha como string ISO para localStorage.

Los costos se representan como enteros en centavos de ARS. Los datos del carrito sirven para mostrar el contenido. El backend debe volver a leer precios, stock, vigencia y costos de envío antes de confirmar. Las órdenes guardan snapshots independientes del catálogo y del perfil actual.

## Consultas

- `listProducts` restringe siempre a activos. Devuelve hasta 12 productos y lee uno adicional para detectar otra página. El cursor corresponde a los filtros de esa consulta y normaliza variantes equivalentes del prefijo. Cada página conserva los dos límites del intervalo cuando existe un límite superior. La edición de un producto usa su fecha de actualización para detectar conflictos con cambios concurrentes.
- Los filtros por categoría, subcategoría, destacado y editorial usan igualdad. Personaje y colección usan `array-contains`. El filtro por nombre usa un intervalo de prefijo sobre `nameNormalized`. La búsqueda opera sobre el comienzo del nombre normalizado.
- Los índices compuestos de productos sirven para `active` con `nameNormalized`, `characterIds`, `collectionIds` o `createdAt` descendente para nuevos ingresos.
- Los listados de órdenes se ordenan por fecha descendente y tienen un límite de 50. Los índices de usuario y estado con `createdAt` también permiten combinar ambos filtros mediante fusión de índices.
- Cuando las reglas permiten la consulta del documento, un resultado inexistente devuelve `null`. Una regla basada en el documento puede rechazar una búsqueda puntual cuando Firestore carece de los campos requeridos para autorizarla. El servicio conserva el código `permission-denied` en ese caso.

Firestore Emulator ejecuta consultas válidas sin exigir que los índices compuestos estén creados. La verificación de índices y sus tiempos de construcción corresponde a un proyecto de staging autorizado. [Documentación de índices](https://firebase.google.com/docs/firestore/query-data/index-overview) · [Diferencias del emulador](https://firebase.google.com/docs/emulator-suite/connect_firestore)

## Emulador y catálogo

Desde la carpeta del proyecto, con Firebase CLI y Java instalados, iniciá el emulador configurado para el proyecto demo.

```bash
firebase emulators:start --only auth,firestore --project demo-comic-vault
```

Para la versión 1.22.0 del emulador, usá Java 21 y estas opciones si la JVM en español tiene problemas al renderizar errores de reglas. En Git Bash se pueden pasar a la CLI mediante `export JAVA_TOOL_OPTIONS="-Duser.language=en -Duser.country=US"`. Para una sesión solo de Firestore también se puede iniciar el JAR en forma directa. La suite completa y la autenticación de la app requieren Auth Emulator.

```bash
java -Duser.language=en -Duser.country=US -jar "$FIRESTORE_EMULATOR_JAR" --host 127.0.0.1 --port 8080 --project_id demo-comic-vault --rules firestore.rules
```

En otra terminal, ejecutá `npm run test:emulator` para validar reglas reales, datos y consultas. La suite escribe fixtures en el emulador. Usá una instancia local descartable. Para cargar el catálogo, ejecutá `npm run seed:catalog`; una segunda ejecución devuelve los productos existentes como omitidos.

El script apunta a `127.0.0.1:8080` y `demo-comic-vault` de forma fija. Usa una identidad simulada del emulador. Valida el catálogo antes de escribir, conserva cualquier documento con ID coincidente y crea 15 cómics, 10 coleccionables y 5 artículos de merchandising con IDs determinísticos y una imagen provisoria local. Los precios son ficticios.

## Administración y órdenes

El permiso administrativo surge del claim booleano `admin` de Firebase Auth. El campo `users.role` sirve al perfil. Un operador autorizado debe asignar o quitar el claim mediante Admin SDK y actualizar el perfil mediante una operación privilegiada. Conservá otros claims al modificar el token y pedí una renovación del token de sesión para refrescar el permiso. Para una revocación inmediata, el operador debe contemplar los tokens ya emitidos como parte del procedimiento.

El contrato `PrivilegedOrderGateway` recibe el `CreateOrderInput` o `UpdateOrderStatusInput` del dominio. Su implementación de servidor debe seguir este flujo.

1. Verificar el ID token y obtener el UID del comprador en el servidor. Validar las líneas únicas, el envío y el método de pago simulado.
2. Derivar una clave determinística a partir de UID y `checkoutId`, usada como ID de orden. En una transacción leer primero esa orden y devolver la existente si el pedido coincide. Si el ID se reutiliza con un pedido diferente, responder conflicto.
3. En esa misma transacción leer los productos activos, validar stock y cantidades, calcular precios y totales, crear el snapshot y descontar el inventario. Conservar una referencia suficiente para comparar reintentos incluso si el catálogo cambia.
4. Para actualizar el estado, verificar el claim administrativo y leer la orden actual dentro de una transacción. Aplicar las transiciones del dominio y agregar una entrada al historial con fecha y UID del actor.
5. Cuando se cancela, restituir stock y registrar el nuevo estado en la misma transacción. Una repetición de la cancelación devuelve el estado ya aplicado sin volver a incrementar el inventario. Antes de habilitar checkout, definir la retención del producto necesario para esa restitución y usar desactivación como camino habitual.

Transiciones válidas: `pending → processing | cancelled` y `processing → completed | cancelled`. `completed` y `cancelled` son terminales. El backend del Milestone 07 y sus pruebas de concurrencia están implementados localmente. Consultá [Checkout y pedidos](checkout-orders.md) para ver el contrato, el criterio de retención de productos y el procedimiento pendiente de IAM y publicación.

El Project Owner debe verificar la base Firestore y su región, confirmar proveedores de autenticación y dominios autorizados, aprovisionar al primer administrador de forma privilegiada y revisar reglas e índices en staging antes de autorizar su publicación. Las credenciales de Admin SDK corresponden al entorno del servidor. Consultá el [procedimiento de aprovisionamiento](admin-provisioning.md).
