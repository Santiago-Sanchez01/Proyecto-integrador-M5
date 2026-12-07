# Milestone 09A · Piloto de imágenes de catálogo

> **Estrategia vigente.** El titular priorizó imágenes auténticas del producto. La [revisión actual](catalog-media-strategy.md) y la [lámina de aprobación](catalog-media-contact-sheet.html) reemplazan la decisión anterior. El inventario y los resultados de abajo corresponden al corte previo a la carga manual del titular.

La [alineación 09B](catalog-alignment.md) registra la restauración confirmada del placeholder y los dos ISBN aplicados. El WebP de prueba queda conservado y las imágenes comerciales siguen pendientes de autorización. Mi Bóveda y vista rápida se prepararon por separado.

**Estado al 7 de diciembre de 2026.** Seis productos elegidos. **0 de 6 con imagen autorizada, 0 cargas, 0 intenciones y 6 placeholders.** La carga quedó bloqueada por falta de archivos con permiso de reutilización verificable.

## Inventario verificado en Firestore

La lectura de solo consulta en `comic-vault-ecomerce` confirmó 30 documentos de producto, 29 activos y 29 placeholders entre los activos. `seed-comic-hellboy-seed` (Hellboy: Semilla de destrucción) está inactivo y conserva su placeholder. Se eligieron dos activos por categoría. Cinco aparecen en Home y el sexto tiene `featured: true` y está visible en el catálogo destacado. Se priorizaron los destacados con stock disponible.

La revisión es el valor exacto de `updatedAt` usado por el editor para detectar conflictos. `updateTime` es el timestamp del documento devuelto por Firestore. Ambos se indican en UTC. Cada producto tiene una sola referencia a `/images/catalog-placeholder.svg` sin `storageKey`. El alt actual de cada referencia es `Imagen provisoria de ` seguido del nombre exacto de la tabla.

| ID Firestore                       | Producto                 | Categoría / subcategoría          | Vista destacada      | Revisión `updatedAt`       | `updateTime`                  |
| ---------------------------------- | ------------------------ | --------------------------------- | -------------------- | -------------------------- | ----------------------------- |
| `seed-comic-batman-year-one`       | Batman: Año Uno          | `comics` / `trade-paperbacks`     | Productos destacados | `2026-12-02T15:12:45.717Z` | `2026-12-02T15:12:45.857268Z` |
| `seed-comic-dragon-ball-one`       | Dragon Ball, tomo 1      | `comics` / `manga`                | Catálogo destacado   | `2026-12-02T15:12:45.717Z` | `2026-12-02T15:12:45.857268Z` |
| `seed-collectible-batman-figure`   | Figura articulada Batman | `collectibles` / `action-figures` | Productos destacados | `2026-12-04T06:45:03.793Z` | `2026-12-04T06:45:03.891443Z` |
| `seed-collectible-superman-statue` | Estatua Superman         | `collectibles` / `statues`        | Productos destacados | `2026-12-02T15:12:45.717Z` | `2026-12-02T15:12:45.857268Z` |
| `seed-merchandise-batman-shirt`    | Remera Batman            | `merchandising` / `apparel`       | Nuevos ingresos      | `2026-12-02T15:12:45.717Z` | `2026-12-02T15:12:45.857268Z` |
| `seed-merchandise-dragon-ball-cap` | Gorra Dragon Ball        | `merchandising` / `apparel`       | Nuevos ingresos      | `2026-12-02T15:12:45.717Z` | `2026-12-02T15:12:45.857268Z` |

## Archivos y permisos por conseguir

Se revisaron `public/images`, `src/assets`, la documentación del repositorio y las carpetas vecinas de evidencia y artefactos del proyecto. Había un placeholder SVG, el logo y capturas de interfaz y de las pruebas sintéticas previas. Los WebP de esas pruebas no representan productos. Para **cada una de las seis filas** quedan pendientes el archivo o URL de origen, el fotógrafo o autor de la imagen, el titular y permiso de los elementos que aparecen, el texto de atribución aplicable, la autorización de exhibición en la tienda pública y de conversión a WebP, y las dimensiones y formato reales. La editorial o marca de Firestore figura para identificar el SKU y orientar el pedido, sin atribuirle la titularidad de una fotografía o portada específica.

| Producto / ID                                               | Descripción exacta en Firestore                                                   | Archivo a conseguir y evidencia específica                                                                                                                                                                                | Alt propuesto, sujeto a confirmar contra la imagen              | Estado                  |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------- |
| Batman: Año Uno / `seed-comic-batman-year-one`              | Batman: Año Uno de DC, parte de la selección inicial de Comic Vault.              | Portada frontal completa de la edición en español que coincida con la ficha de Ovni Press. Pedir el archivo y documentación de uso web de esa portada a la editorial o a un distribuidor que pueda acreditar ese permiso. | Portada de Batman: Año Uno, edición en español de Ovni Press.   | Bloqueado · placeholder |
| Dragon Ball, tomo 1 / `seed-comic-dragon-ball-one`          | Dragon Ball, tomo 1 de Dragon Ball, parte de la selección inicial de Comic Vault. | Portada frontal del tomo 1 de la edición en español de Ivrea. Pedir evidencia que cubra esa portada y confirmar el tomo y la edición con el archivo recibido.                                                             | Portada del tomo 1 de Dragon Ball, edición en español de Ivrea. | Bloqueado · placeholder |
| Figura articulada Batman / `seed-collectible-batman-figure` | Figura articulada Batman de DC, parte de la selección inicial de Comic Vault.     | Foto autorizada de la figura McFarlane Toys de 18 cm. Pedir referencia del modelo y permiso de la foto y del uso visible de la figura y su diseño. Encuadrar la pieza completa.                                           | Figura articulada de Batman de 18 cm, de McFarlane Toys.        | Bloqueado · placeholder |
| Estatua Superman / `seed-collectible-superman-statue`       | Estatua Superman de DC, parte de la selección inicial de Comic Vault.             | Foto autorizada de la estatua Iron Studios de 22 cm. Pedir variante exacta y permiso sobre la foto y la pieza representada. Incluir la base si corresponde al modelo real.                                                | Estatua de Superman de 22 cm, de Iron Studios.                  | Bloqueado · placeholder |
| Remera Batman / `seed-merchandise-batman-shirt`             | Remera Batman de DC, parte de la selección inicial de Comic Vault.                | Foto frontal de la remera de algodón registrada con marca Vault Basics. Confirmar el artículo con el proveedor y documentar permiso de la foto y del estampado visible.                                                   | Remera de algodón Batman de Vault Basics, vista de frente.      | Bloqueado · placeholder |
| Gorra Dragon Ball / `seed-merchandise-dragon-ball-cap`      | Gorra Dragon Ball de Dragon Ball, parte de la selección inicial de Comic Vault.   | Foto de frente o a tres cuartos de la gorra de gabardina registrada con marca Vault Basics. Confirmar variante y vista, y documentar permiso de la foto y del diseño visible.                                             | Gorra Dragon Ball de gabardina de Vault Basics.                 | Bloqueado · placeholder |

### Entrega esperada del Project Owner

Entregar un archivo `ID-DEL-PRODUCTO.jpg`, `.png` o `.webp` por fila. Para cada archivo, adjuntar en forma privada la referencia al permiso o licencia, quién la otorga y qué derechos cubre, el crédito exacto y dónde debe aparecer. El permiso debe cubrir la exhibición pública en la ficha y las tarjetas y permitir la optimización y reencodificación WebP. Una foto propia resuelve la autoría de la foto. Si incluye una portada, estampado o pieza licenciada también se debe comprobar que el permiso aplicable cubra su exhibición en el catálogo. El alt describe la imagen. Un crédito exigido en la vista pública debe poder mostrarse en el lugar y formato exigidos antes de publicar.

Usar un solo cuadro de hasta 5 MiB, con cada lado de hasta 4096 px y hasta ocho millones de píxeles. Mantener proporciones y conservar márgenes alrededor del producto cuando corresponda. Preferir una toma neutra con fondo discreto para figuras y prendas. Las portadas deben conservar su arte completo, sin filtros ni recortes. Al recibir cada archivo, registrar dimensiones, formato y SHA-256 y ajustar el alt a la vista confirmada. El backend valida el formato, limita la decodificación y recodifica a WebP sin conservar EXIF, GPS ni XMP.

## Checklist del piloto

- [x] Verificar el deployment oficial y consultar los seis documentos activos.
- [x] Guardar el baseline de nombres, descripciones, categorías, revisiones y referencias originales.
- [x] Revisar las carpetas disponibles y excluir placeholders, logos y capturas de prueba como fuentes de producto.
- [x] Ejecutar las pruebas focalizadas de recodificación WebP y entrega.
- [x] Verificar la presentación pública del placeholder actual en Chrome.
- [ ] Recibir los seis archivos, verificar su correspondencia con el SKU y registrar permisos, crédito y dimensiones reales.
- [ ] Releer el producto y su revisión antes de cambiar imágenes. Usar el editor con sesión administradora, emitir una intención por SKU y verificar PUT, finalize, entrega del WebP y persistencia en Firestore. Conservar campos ajenos a las imágenes y detenerse si hay conflicto. La cuota del sistema es de 12 intenciones por hora por administrador y este piloto admite seis, salvo recuperación documentada de un fallo real.
- [ ] Confirmar las imágenes publicadas, alt y crédito en Home cuando corresponda, catálogo, detalle y editor a 393, 768 y 1440 px. Revisar recarga, carga, error y fallback. Registrar las claves, la revisión posterior y el resultado por SKU.
- [ ] Si una asociación debe revertirse, releer la revisión vigente y quitar solo la referencia nueva del SKU desde el editor. Mantener otros cambios concurrentes. Las claves publicadas y sus intenciones quedan registradas para una limpieza separada si se autoriza.

## Producción y lotes posteriores

Se verificó el deployment oficial `dpl_9yAuSLHnJ4x94BmtNZRTVFzDBkPT`, SHA `46e297bf70dd33a0d36389f6b811e4d9a4086b18`, en `READY`, con subidas habilitadas y sin alcance temporal. La entrega de los dos WebP históricos respondió GET y HEAD 200 con SHA-256 coincidente en cada GET. Ninguno está asociado a los seis productos. No se cambió producción ni el tag `v0.6.0`. La base con entrega R2 y subidas apagadas sigue siendo `dpl_2oGScjKXPiDRxCCMA3nuH1ByhB21`. Quedan 24 productos fuera del piloto, 23 activos y uno inactivo. Una vez aceptado el piloto, usar el mismo registro de permisos y tandas acotadas para los activos. El producto inactivo requiere una decisión comercial aparte.

A 393, 768 y 1440 px, Chrome verificó los cinco placeholders de los seleccionados que aparecen en Home, las seis tarjetas destacadas y las seis fichas. Las imágenes cargaron con el alt exacto y `object-fit: contain`, sin desbordamiento horizontal. La ficha de la gorra conservó el placeholder después de recargar y el recorrido no registró errores de consola. La comprobación del editor, de las imágenes nuevas y de sus estados de carga y error queda pendiente. Pasaron las 26 pruebas focalizadas del pipeline y de entrega, incluida la prueba de conversión a WebP sin EXIF.
