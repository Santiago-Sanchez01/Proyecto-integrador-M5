# Storefront y autenticación

## Diseño y componentes

La tienda usa los tokens Dark Premium, Bebas Neue e Inter del proyecto. El layout conserva un ancho máximo de 1440 px, espaciado adaptable, foco visible, objetivos táctiles de al menos 44 px en los controles principales y una variante de movimiento reducido. La composición del hero usa el emblema local de Comic Vault. El catálogo usa la imagen provisoria local explícita cuando falta una foto o falla su descarga. La ficha amplía la imagen con un diálogo nativo con cierre por botón o Escape.

Los controles comparten estilos para botones y enlaces, inputs etiquetados, visibilidad de contraseña, select y badges. Contenedores, encabezados, breadcrumbs, feedback y skeletons presentan el contenido sin acceder a Firebase. La grilla renderiza ProductCard, que muestra un Product del dominio. El playground está en `/dev/components` durante desarrollo.

## Catálogo y rutas

- `/` presenta categorías, nuevos ingresos, destacados, la selección temática DC y entradas por personaje, universo y editorial. La sección del coleccionista enlaza a ediciones limitadas.
- `/shop` sincroniza filtros con la URL. Admite `q`, `category` con `subcategory`, `featured=1`, `character`, `collection` y `publisher`. Se mantiene una consulta a la vez. Elegir otra familia de filtros reemplaza la anterior. La búsqueda por nombre usa el comienzo del nombre normalizado y espera 300 ms desde la última edición.
- ProductsProvider usa `useReducer` para el historial de cursores de una consulta y lo reinicia al cambiar el filtro efectivo sin remontar el campo de búsqueda. `useRequest` ignora respuestas de solicitudes anteriores. Las lecturas idénticas que aún están en curso comparten una promesa por tipo de recurso. El catálogo consulta al servidor y la interfaz ofrece reintento si la lectura demora más de 15 segundos. Cada página muestra hasta 12 resultados. Firestore entrega un resultado adicional para detectar la última página.
- `/products/:id` muestra galería, stock, especificaciones por variante, cantidad, precio ARS y productos relacionados cuando están disponibles. Una lectura puntual denegada también puede corresponder a un documento oculto o inexistente. La ficha lo presenta como no disponible. Las consultas de Home y catálogo presentan un error con reintento cuando falla Firestore.
- Los nuevos ingresos ordenan productos activos por `createdAt` descendente. Se agregó el índice compuesto a la configuración local. En el seed, el lote comparte fecha de creación y Firestore resuelve los empates por ID.
- `/cart`, `/checkout`, `/orders`, `/orders/:id` y `/admin` explican las funcionalidades pendientes. La compra en el detalle aparece deshabilitada. El header concentra la búsqueda y la navegación móvil para dejar libre la zona inferior.

## Autenticación

AppProviders monta AuthProvider. El servicio de Auth encapsula registro, login, popup, recuperación, logout y observación del ID token. Firebase gestiona la persistencia en el navegador. El código de la aplicación delega el almacenamiento de sesión al SDK. El registro espera el nombre de Firebase Auth antes de crear el perfil. Una sesión sin perfil lo crea a través de la transacción idempotente de user.service. El provider protege el estado contra resoluciones obsoletas y ofrece reintento frente a fallas del perfil.

Las pantallas de acceso están en `/login`, `/register` y `/forgot-password`. La cuenta protegida `/account` permite editar nombre y URL HTTPS de la foto. Los tres formularios de acceso usan GuestRoute. ProtectedRoute conserva un destino local validado al redirigir al login. AdminRoute requiere el claim booleano del token observado. El rol guardado en Firestore sigue siendo una proyección de dominio. La cuenta permite renovar los permisos, y los cambios del token se vuelven a evaluar. El [aprovisionamiento administrativo](admin-provisioning.md) sigue reservado al Admin SDK.

## Desarrollo aislado

Usá Node 24, npm 11, Firebase CLI y Java 21. Iniciá los emuladores en el directorio del proyecto:

```bash
export JAVA_TOOL_OPTIONS="-Duser.language=en -Duser.country=US"
firebase emulators:start --only auth,firestore --project demo-comic-vault
```

En otra terminal Git Bash:

```bash
npm run seed:catalog
VITE_FIREBASE_USE_EMULATORS=true npm run dev -- --host 127.0.0.1
```

En PowerShell, usá `$env:VITE_FIREBASE_USE_EMULATORS = 'true'` antes de `npm.cmd run dev -- --host 127.0.0.1`. El SDK apunta a Auth en 9099 y Firestore en 8080, ambos en loopback. El proyecto demo tiene configuración pública de prueba propia. Los tests se conectan al demo en modo de prueba y el build de producción ignora la bandera. La configuración local usa los seis valores web existentes cuando se inicia en modo regular.

Ejecutá `npm run test:emulator` con ambos emuladores activos. La suite crea usuarios y documentos locales en una instancia descartable. Auth Emulator genera localmente los enlaces de recuperación y ofrece una ventana simulada de Google. Para staging quedan la verificación del dominio de Auth, los proveedores Email/Password y Google, y la disponibilidad de índices y reglas en ese entorno. [Authentication Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth) · [Local Emulator Suite](https://firebase.google.com/docs/emulator-suite/install_and_configure)
