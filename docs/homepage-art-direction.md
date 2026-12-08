# Dirección artística de la Home v0.9.0

La selección de siete imágenes realizada por el estudiante reemplaza los bocetos de esta primera investigación. El registro anterior se conserva para trazabilidad. La implementación revisable está al final de este documento.

Propuesta para revisión local del 8 de diciembre de 2026. La Home vigente usa logo y hero estático, tres categorías, nuevos ingresos, destacados, un especial DC, enlaces a historias y editoriales y una selección de coleccionista. Se conservan el logo original, Bebas Neue, Inter, la navegación y los componentes de la tienda. El dorado se reserva para la marca, el CTA y el foco. Azules fríos, rojo editorial y tonos de tinta distinguen las colecciones sin saturar la UI.

## P0 · Hero principal

Cuatro piezas con objetivo de 1920 × 800 px. Reservar aproximadamente el 40 % izquierdo para título en HTML en escritorio. Separar foto y CTA en móvil. Usar Multiverse como imagen inicial, cargar las otras cuando se soliciten y mantener un marco estable. El cambio puede ser manual con botones nombrados y foco visible. Si se aprueba reproducción automática, ofrecer una pausa visible, detener al recibir foco y desactivarla con prefers-reduced-motion. El arte es decorativo con alt vacío cuando el título y contexto ya estén en HTML.

| Boceto                                                     | Destino vigente                           | Escritorio WebP      | Móvil WebP           | Original PNG del tablero  |
| ---------------------------------------------------------- | ----------------------------------------- | -------------------- | -------------------- | ------------------------- |
| [Multiverse](../visual-assets.local/hero-multiverse.webp)  | `/shop`                                   | 821 × 342 · 19.294 B | 420 × 280 · 15.644 B | 1086 × 1448 · 2.562.268 B |
| [Universo DC](../visual-assets.local/hero-dc.webp)         | `/shop?collection=dc`                     | 821 × 342 · 22.072 B | 420 × 280 · 18.530 B | 1086 × 1448 · 2.562.268 B |
| [Universo Marvel](../visual-assets.local/hero-marvel.webp) | `/shop?collection=marvel`                 | 821 × 342 · 54.576 B | 420 × 280 · 41.532 B | 1086 × 1448 · 2.562.268 B |
| [Manga & Anime](../visual-assets.local/hero-manga.webp)    | `/shop?category=comics&subcategory=manga` | 821 × 342 · 46.402 B | 420 × 280 · 34.762 B | 1086 × 1448 · 2.562.268 B |

## P1 · Categorías y universos

Las categorías tienen objetivo de 1200 × 800 px. El encuadre deja respirar el objeto y conserva su silueta. Los universos usan filtros vigentes. El hero de Manga & Anime enlaza a la subcategoría Manga. Dragon Ball tiene enlace separado a `/shop?collection=dragon-ball` y puede reutilizar el ambiente de tinta cuando se apruebe. Para DC y Marvel se reutilizan las variantes del hero. Star Wars, Transformers y El Eternauta tienen propuestas originales propias.

| Boceto                                                              | Destino vigente                 | Escritorio WebP      | Móvil WebP           | Original PNG del tablero  |
| ------------------------------------------------------------------- | ------------------------------- | -------------------- | -------------------- | ------------------------- |
| [Cómics](../visual-assets.local/category-comics.webp)               | `/shop?category=comics`         | 450 × 300 · 28.154 B | 420 × 270 · 28.962 B | 1536 × 1024 · 2.574.385 B |
| [Coleccionables](../visual-assets.local/category-collectibles.webp) | `/shop?category=collectibles`   | 450 × 300 · 11.296 B | 420 × 270 · 9.854 B  | 1536 × 1024 · 2.574.385 B |
| [Merchandising](../visual-assets.local/category-merchandise.webp)   | `/shop?category=merchandising`  | 450 × 300 · 27.832 B | 420 × 270 · 19.346 B | 1536 × 1024 · 2.574.385 B |
| [Star Wars](../visual-assets.local/universe-star-wars.webp)         | `/shop?collection=star-wars`    | 450 × 300 · 8.776 B  | 420 × 270 · 9.856 B  | 1672 × 941 · 2.439.222 B  |
| [Transformers](../visual-assets.local/universe-transformers.webp)   | `/shop?collection=transformers` | 450 × 300 · 16.070 B | 420 × 270 · 14.270 B | 1672 × 941 · 2.439.222 B  |
| [El Eternauta](../visual-assets.local/universe-eternauta.webp)      | `/shop?collection=el-eternauta` | 450 × 300 · 36.030 B | 420 × 270 · 30.998 B | 1672 × 941 · 2.439.222 B  |

## P1/P2 · Colecciones y galerías

- **El Eternauta**. Usar el ambiente de la costanera nevada y un CTA a `/products/seed-comic-eternonauta`. Mostrar el título en HTML y conservar el placeholder en la ficha hasta contar con la portada autorizada.
- **Optimus Prime**. Usar el ambiente industrial y un CTA a `/products/seed-collectible-optimus-limited`. El fondo ambienta la colección. La fotografía del fabricante sigue pendiente de permiso.
- Las fotos secundarias y más banners quedan en P2. El pipeline actual acepta archivos de entrada de hasta 5 MiB, limita cada lado a 4096 px y el total a 8 millones de píxeles, y limita la publicación WebP a 4 MiB. Las vistas previas locales están por debajo de esos límites. No se hicieron pruebas de subida.

## Distribución por pantalla

**Escritorio, 1440 px.** Header, búsqueda y navegación vigentes. Hero panorámico con título, CTA y controles fuera del foco visual principal. Bento de tres categorías. Nuevos ingresos y destacados en filas de cuatro cards. Universos en una banda de navegación, luego la propuesta comercial, editoriales y el footer académico vigente.

**Tablet, 768 px.** Hero con altura reservada y texto legible. Categorías en dos columnas o una según ancho efectivo. Estantes en dos o tres columnas. Universos en un grid que permite salto de línea.

**Móvil, 393 px.** Header compacto y navegación inferior existentes. Foto del hero con variante propia y título y CTA debajo. Categorías apiladas, cards en dos columnas si el nombre y los controles disponen de espacio, universos con ajuste de línea. Mantener controles de 44 px, scroll vertical y un único CTA principal por banner.

En fichas y cards de productos, encuadre fijo 3:4 carbón, object-fit contain y márgenes parejos. Conservar proporciones, colores, logo y arte original de cada producto. Usar tamaño reservado antes de cargar, lazy loading bajo el pliegue, foco visible y contraste medido sobre cada fondo aprobado. Las descripciones visuales del CSV se pueden usar si agregan información que el texto adyacente no transmite.

## Procedencia de los conceptos

Se usó ImageGen para tres tableros de bocetos originales. El primero pidió cuatro franjas con espacio negativo oscuro a la izquierda y clima de bóveda, ciudad art déco, trama urbana de cómic y ciudad de tinta. El segundo pidió un libro genérico abierto, un busto geométrico y una remera y llavero sin marca. El tercero pidió eclipse, acero industrial y ciudad nevada. Las escenas se pidieron sin texto, logos ni personajes identificables. Los recortes y WebP son derivados técnicos de los PNG conservados. Las dimensiones de la tabla son las de los bocetos actuales. Los tamaños objetivo corresponden a los masters después de la aprobación.

Los originales y WebP están en `visual-assets.local/`, ignorado por Git. Abrir la [lámina HTML](visual-asset-contact-sheet.html) desde este checkout para ver los bocetos inline. Los enlaces externos de producto abren los recursos en el sitio fuente. La publicación de los conceptos y la adquisición de archivos comerciales quedan para revisión humana.

## Validación local de la lámina

Chrome cargó las 40 imágenes de la lámina a 393, 768 y 1440 px, sin desplazamiento horizontal. A 393 px usó los WebP móviles y a 768 y 1440 px los de escritorio. La búsqueda por «Mafalda» devolvió las fichas del cómic y de la taza. Las capturas quedaron en `visual-assets.local/contact-sheet-{393,768,1440}.webp`. Esta verificación corresponde a la lámina, que funciona de forma independiente de la futura implementación de Home.

## Milestone 10B.2 · Selección e implementación local

Se localizaron los nombres base seleccionados en `COMIC-VAULT-MEDIA/01-HERO` y `COMIC-VAULT-MEDIA/02-CATEGORIAS`. Las siete fuentes son JPEG. Todas decodificaron sin advertencias y su EXIF efectivo era 1, incluida la orientación implícita en archivos sin etiqueta. La posición de los personajes confirmó que DC necesitaba 90° antihorarios y Marvel, 90° horarios. El resto conserva la orientación original. El SHA-256 de cada JPEG se comprobó antes y después de preparar las variantes.

| Recurso        | JPEG original           | Giro visual     | WebP escritorio        | WebP móvil             |
| -------------- | ----------------------- | --------------- | ---------------------- | ---------------------- |
| Multiverse     | 1200 × 600 · 308 381 B  | Ninguno         | 1200 × 600 · 248 106 B | 720 × 360 · 99 264 B   |
| DC             | 736 × 1318 · 262 309 B  | 90° antihorario | 1318 × 736 · 244 796 B | 720 × 402 · 72 446 B   |
| Marvel         | 1063 × 2047 · 605 326 B | 90° horario     | 1440 × 748 · 304 820 B | 720 × 374 · 100 850 B  |
| Manga & Anime  | 736 × 1596 · 367 784 B  | Ninguno         | 620 × 1344 · 234 146 B | 440 × 954 · 125 284 B  |
| Cómics         | 1200 × 2133 · 550 065 B | Ninguno         | 840 × 1493 · 261 396 B | 640 × 1138 · 161 996 B |
| Coleccionables | 800 × 1120 · 103 898 B  | Ninguno         | 800 × 1120 · 76 464 B  | 640 × 896 · 49 232 B   |
| Merchandising  | 736 × 981 · 188 255 B   | Ninguno         | 736 × 981 · 150 884 B  | 640 × 853 · 114 168 B  |

Los derivados conservan proporciones y se codificaron en WebP sRGB con Sharp, sin ampliación ni recortes en archivo. Los encuadres dependen de CSS. Manga conserva todo el retrato y la foto de Coleccionables preserva la silueta. En escritorio, el texto queda frente a un degradado oscuro al lado de las imágenes. En móvil, el texto y CTA están debajo para preservar legibilidad. Los tiles de categoría tienen una proporción de 3:4 en escritorio y 5:4 en pantallas angostas. Cada tarjeta completa es un enlace. Las ilustraciones acompañan títulos HTML y se presentan como decorativas para tecnologías de asistencia.

El carrusel avanza cada siete segundos y pausa al recibir foco o hover, además del control explícito. Con movimiento reducido solo queda la navegación manual. Los controles mantienen foco, tienen nombres accesibles, objetivos de 44 px y admiten flechas de teclado. Hay una única imagen de hero montada por vez, con prioridad alta para la primera. Las tres de categoría usan carga diferida.

### Cómo abrir la vista previa

Usar el checkout local con los 14 WebP ya preparados en `homepage-media.local/`. Arrancar Vite en loopback y abrir `http://127.0.0.1:5173/?preview-home-media`. Para cargar el catálogo sin producción, ejecutar el emulador configurado en el proyecto, poblarlo con `npm run seed:catalog` y usar la configuración de emuladores existente. Los JPEG permanecen en sus directorios del Escritorio. El inventario técnico y los hashes están en `homepage-media.local/asset-verification.json`.

El parámetro solo activa las imágenes en el servidor de desarrollo. El build de producción entrega la composición con respaldo de logo e iconos, sin copiar los WebP ni hacer solicitudes a la carpeta local. El hero y las categorías conservan la cantidad de consultas de catálogo existente. Las capturas de revisión quedan en `homepage-media.local/screenshots/`, también ignorada por Git.

### Verificación de la implementación

Chrome verificó el catálogo de 30 fichas sembradas en el emulador local. Cantidades visibles en la primera página de cada CTA o tarjeta:

| Destino                                   | Productos visibles |
| ----------------------------------------- | -----------------: |
| `/shop`                                   |                 12 |
| `/shop?collection=dc`                     |                  8 |
| `/shop?collection=marvel`                 |                  8 |
| `/shop?category=comics&subcategory=manga` |                  2 |
| `/shop?category=comics`                   |                 12 |
| `/shop?category=collectibles`             |                 10 |
| `/shop?category=merchandising`            |                  5 |

Se verificaron flechas, conservación del foco, ausencia de desplazamiento horizontal y altura idéntica entre slides en los tres tamaños. La altura del hero fue 593 px a 393 px, 533 px a 768 px y 605 px a 1440 px. Tras más de siete segundos en modo de movimiento reducido, el primer slide seguía activo. Se guardaron tres capturas de Home, ocho de slides y tres de categorías.

El primer hero pesa 99 264 B en móvil y 248 106 B en escritorio en la vista previa. Los otros tres banners se solicitan al seleccionarlos. El build local excluyó los siete archivos y sus derivados. La advertencia de tamaño de Firebase Web sigue en 740,63 kB minificados. Las 513 pruebas Vitest en 47 suites pasaron, incluidas las siete específicas del cambio.

### Permisos

La elección artística es del estudiante. Los archivos locales no aportaron una URL de origen, una licencia ni créditos verificables. Se detectó IPTC en DC sin campos útiles de crédito y una descripción EXIF vacía en Merchandising. Las siete imágenes quedan con permiso pendiente. Para la publicación, confirmar por archivo la fuente original, el titular, el alcance de uso en un sitio académico público, los cambios técnicos permitidos y el crédito exigido.

## Milestone 10B · Universos y Piezas de colección

El estudiante eligió cinco piezas que se localizaron en las carpetas `03-Universe` y `04-colecciones` de `COMIC-VAULT-MEDIA`. Los formatos se identificaron al decodificar los archivos. Las cinco fuentes tienen orientación efectiva 1 y se verificó su SHA-256 antes y después de preparar los derivados. Los nombres nuevos usan kebab-case y solo cambian en las copias.

| Archivo original               | Formato y tamaño de origen      | WebP escritorio         | WebP móvil             |
| ------------------------------ | ------------------------------- | ----------------------- | ---------------------- |
| `universe-dc.jpg`              | JPEG · 648 × 366 · 27 196 B     | 648 × 366 · 18 768 B    | 648 × 366 · 14 648 B   |
| `universe-marvel.jpg`          | JPEG · 736 × 414 · 26 256 B     | 736 × 414 · 14 464 B    | 680 × 383 · 10 256 B   |
| `universe-demon-slayer.png`    | PNG · 1152 × 2048 · 4 745 626 B | 810 × 1440 · 185 160 B  | 574 × 1020 · 113 368 B |
| `collection-optimus-prime.jpg` | JPEG · 1200 × 1697 · 258 158 B  | 1018 × 1440 · 156 822 B | 680 × 962 · 77 718 B   |
| `collection-star wars.jpg`     | JPEG · 1200 × 1548 · 234 265 B  | 1080 × 1393 · 138 034 B | 680 × 877 · 60 656 B   |

Los WebP se codificaron en sRGB sin ampliación, recortes de archivo ni cambios en los elementos gráficos. Los tres universos usan cajas 16:9. DC y Marvel muestran la composición completa. Demon Slayer usa un encuadre horizontal centrado en su logotipo. En Piezas de colección, las imágenes conservan sus bordes en cajas 3:4. Los textos y botones van debajo de la gráfica para dejar visibles los créditos impresos. Todas las imágenes nuevas usan carga diferida.

La procedencia disponible es la selección local del estudiante. El propietario identificó Prime 1 Studio para Optimus Prime y Sideshow para Darth Vader. Son referencias editoriales distintas de las figuras del catálogo. Los CTA abren `/shop?collection=transformers` y `/shop?collection=star-wars`. Las fichas de DC, Marvel y Demon Slayer van a sus respectivos filtros de colección. El permiso de publicación sigue pendiente para las cinco piezas. El nombre de una marca visible o de un fabricante no acredita derechos sobre el archivo.

Demon Slayer usa el modelo existente. Al cargar productos desde el panel, el dato que habilita el filtro es `collectionIds` con `demon-slayer`. El campo `franchise` puede mostrar «Demon Slayer» como texto. La consulta existente filtra productos activos que contienen ese ID. Mientras esté vacía, ofrece volver al catálogo. La entrada de Home vive en el arreglo de universos y puede cambiarse por otra colección existente sin alterar la consulta ni los datos.

El parámetro `?preview-home-media` activa los derivados privados mediante un manifiesto local de nombres. Los archivos, el manifiesto y la evidencia están en `homepage-media.local/`. Permanecen fuera de Git. El orden editorial intercala Universos entre nuevos ingresos y destacados y cierra con las dos piezas. Los enlaces a personajes, editoriales y ediciones limitadas se conservaron dentro de las secciones relacionadas. El archivo del encuadre manual de Manga mantuvo su SHA-256.

### Revisión local del Milestone 10B

La vista se abrió en `http://127.0.0.1:5174/?preview-home-media`. Chrome verificó el diseño a 393, 768 y 1440 px con lectura del catálogo público. DC y Marvel devolvieron ocho productos cada uno. Transformers y Star Wars devolvieron uno cada uno. Demon Slayer devolvió cero y el estado vacío ofreció volver a `/shop`. Se verificaron los flujos locales de invitado para Mi Bóveda, apertura y cierre de Quick View y persistencia de carrito. Se conservaron las dos consultas existentes de Home. La revisión visual comprobó los tres logos completos, los créditos visibles de las piezas y el ajuste manual de Manga.

El [índice de capturas](../homepage-media.local/editorial-screenshots/index.html) incluye Home completa y cada sección en los tres tamaños, además de Manga y el estado vacío. Los derivados editoriales tienen un total de 513 248 B en escritorio y 276 646 B en móvil, con carga diferida. El build verificó la exclusión de los WebP y el manifiesto privado. TypeScript, ESLint, Vitest (517 casos en 48 suites), el build y `git diff --check` aprobaron. Prettier aprobó los archivos trabajados en esta etapa y la comprobación global señaló el formato previo de `HomeVisuals.css`, preservado byte a byte a pedido del estudiante.

## Diagnóstico previo a v0.9.0

La implementación enviada en `f82156e` habilitaba las imágenes solo con `import.meta.env.DEV` y `?preview-home-media`. Además, Universos y Piezas de colección dependían de `homepage-media.local/editorial-ready.json`. Ese manifiesto describía archivos de revisión y no autorizaba su publicación. En un build de producción, Vite desactivaba esas ramas, el directorio ignorado quedaba fuera del despliegue y la Home mostraba los respaldos existentes.

| Grupo       | Recursos elegidos                     | Reutilización pública |
| ----------- | ------------------------------------- | --------------------- |
| Hero        | Multiverse, DC, Marvel, Manga & Anime | 4 pendientes          |
| Categorías  | Cómics, Coleccionables, Merchandising | 3 pendientes          |
| Universos   | DC, Marvel, Demon Slayer              | 3 pendientes          |
| Colecciones | Optimus Prime, Darth Vader            | 2 pendientes          |

Al revisar los 12 recursos se encontró evidencia de selección visual, integridad y origen local. Sigue pendiente acreditar el permiso de reutilización pública por archivo. Los 24 WebP pesan 3 033 746 B en total. La versión de escritorio suma 2 033 860 B y la móvil 999 886 B. **Recursos seleccionados incorporados al build: 0, con 0 B adicionales de imágenes.** La Home pública usa los respaldos existentes de marca, tipografía e iconos.

`useHomeMedia` resuelve las imágenes autorizadas sin parámetros ni dependencias de archivos locales. La vista de desarrollo conserva la selección aprobada en `?preview-home-media`. La estructura pública se prepara en `public/images/home/heroes/`, `categories/`, `universes/` y `collections/`. El build exige que cada entrada de `approvedHomeMedia` tenga las dos variantes y rechaza archivos públicos no registrados en esa estructura.

Para habilitar una imagen, registrar primero la fuente, el titular, el permiso de exhibición pública y conversión a WebP y el crédito exigido. Copiar únicamente los WebP de escritorio y móvil con los nombres previstos, agregar el ID a `src/constants/home-media.ts` y verificar ambas variantes desde `npm run preview` en una URL sin parámetros. Mantener originales, manifiestos privados y capturas fuera de `public/` y Git. La aprobación visual conserva encuadres y composición. La paridad fotográfica requiere los permisos pendientes.

El candidato se sirvió con `npm run preview` en `http://127.0.0.1:4173/`. Chrome verificó 393, 768 y 1440 px sin 404 de recursos del sitio, solicitudes a la carpeta privada ni desplazamiento horizontal. El hero conservó la altura entre los cuatro slides en cada tamaño. Las tarjetas de colección midieron 900 px de ancho conjunto y sus imágenes reservaron 400 px de alto a 1440 px. En desarrollo se verificaron las 12 imágenes y sus variantes responsive, incluido el encuadre manual de Manga. Las capturas del build quedaron en `homepage-media.local/production-build-review/`.

## Integración v0.9.0

El 8 de diciembre de 2026 el estudiante aprobó expresamente la publicación de las doce imágenes seleccionadas y el diseño de la Home. COMIC VAULT es un proyecto educativo independiente, sin actividad comercial real, con compras simuladas. La aprobación consta en `homeMediaRelease.studentPublicationApproval`. El campo `thirdPartyRights` registra por separado que los permisos de los titulares **siguen sin verificar**. El contexto educativo y la aprobación del estudiante no acreditan una licencia de terceros.

Los cuatro heroes y las tres categorías provienen de los JPEG seleccionados en `01-HERO` y `02-CATEGORIAS`. Las tres imágenes de universos y las dos de colección provienen de la selección local en `03-Universe` y `04-colecciones`. La atribución disponible identifica Prime 1 Studio para la referencia editorial de Optimus Prime y Sideshow para la de Darth Vader. Se conservan las marcas y los créditos visibles en los archivos. Las imágenes se presentan como referencias temáticas y los botones llevan a sus colecciones.

La lista `homeMediaRelease.assets` registra las doce piezas y resuelve ambas variantes desde `public/images/home/` sin parámetros especiales en el navegador. Se copiaron los 24 WebP ya optimizados byte a byte. Peso de escritorio: 2 033 860 B. Peso móvil: 999 886 B. Peso total: **3 033 746 B**. El build verifica que las dos variantes de cada entrada estén presentes. Los JPEG y PNG originales, el manifiesto de desarrollo y las capturas quedan fuera de Git y de la publicación.
