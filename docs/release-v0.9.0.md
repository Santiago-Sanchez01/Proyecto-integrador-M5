# COMIC VAULT v0.9.0

## Cambios

- Home con cuatro banners rotativos, tres categorías, tres universos y dos piezas de colección.
- Doce recursos elegidos por el estudiante, con variantes WebP de escritorio y móvil. El build valida las 24 rutas públicas. La portada funciona sin activar la vista previa privada.
- Se conservan el encuadre de Manga & Anime y Coleccionables, las alturas reservadas del carrusel, el diseño de colección de 900 px con imágenes de 400 px en escritorio y el aviso académico.

## Procedencia y alcance

Los archivos publicados son copias idénticas de los WebP que el estudiante aprobó para esta entrega el 8 de diciembre de 2026. Pesan 3 033 746 B en total. Se conservan los créditos y logotipos visibles. Prime 1 Studio y Sideshow son las procedencias comerciales identificadas por el estudiante para las referencias de Optimus Prime y Darth Vader. Se exhiben como referencias temáticas, vinculadas a sus colecciones. Los permisos de reutilización de terceros siguen sin verificar. [Dirección artística y registro de procedencia](homepage-art-direction.md)

El alcance se limita a la Home, sus recursos estáticos y los metadatos de versión. Se conservan la configuración de producción y la compatibilidad con los carritos v2. La publicación usa la integración Git de Vercel para `main`. El tag anotado se crea después de verificar el deployment oficial y los medios.

## Validación del candidato

Prettier, TypeScript, ESLint, build y `git diff --check` aprobaron. Vitest aprobó 520 pruebas en 49 suites y npm audit informó cero vulnerabilidades. Se verificaron los hashes de los 24 WebP del build y no se detectaron secretos locales en los archivos propuestos ni en el bundle.

`npm run preview` devolvió HTTP 200 y `image/webp` para los 24 archivos. Chrome mostró las doce imágenes a 393, 768 y 1440 px sin 404 propios ni ancho desbordado. Se comprobaron el foco del carrusel, los créditos visibles en las referencias, el aviso académico y las medidas del diseño. Persiste el aviso de tamaño del chunk de Firebase Web.

## Recuperación

El deployment `dpl_8TXTnFEoUFqRtHsvxTfvPoc3rnnt` del commit `f82156e` es el destino inmediato de reversión para la Home. El deployment de recuperación compatible con carrito v2 es `dpl_8Pb5j7stNu8avw6tmbSYSdw2aPbn`. Conservar el ruleset compatible y seguir el [procedimiento v0.8.0](release-v0.8.0.md) para una recuperación del modelo. La verificación de esta publicación usa lecturas de catálogo y medios estáticos, más flujos de invitado locales.

Producción oficial · [COMIC VAULT](https://proyecto-integrador-m5.vercel.app/)
