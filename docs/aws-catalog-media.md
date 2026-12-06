# Imágenes de catálogo en AWS S3

## Subida y validación

El navegador acepta JPEG, PNG y WebP de hasta 5 MiB, comprueba una firma inicial y calcula SHA-256. `POST /api/admin/uploads/presign` recibe `{productId,mime,size,checksum}`, verifica el ID token y su revocación, exige el claim booleano `admin` y vincula la intención a su UID y al producto. El backend elige un UUID y firma un POST de 300 segundos para una key exacta en `catalog/staging/`, un MIME, un checksum y un rango de tamaño con mínimo y máximo iguales. El navegador envía el archivo directo a S3. [Políticas POST](https://docs.aws.amazon.com/AmazonS3/latest/developerguide/sigv4-HTTPPOSTConstructPolicy.html)

`POST /api/admin/uploads/finalize` acepta solo `{id}`. Verifica el UID y permite finalizar hasta cinco minutos después de la expiración del POST. Un HEAD comprueba tamaño, MIME, checksum, ETag y versión. Un GET condicional lee esa versión exacta con un búfer limitado al tamaño declarado. El backend recalcula SHA-256 y decodifica **todos los píxeles** con `sharp`. Acepta un único cuadro, hasta 4096 píxeles por lado y 8 millones en total. Rechaza contenido truncado, formato discordante y decodificación fuera de plazo. El archivo entra al backend desde S3 solo durante la verificación. Se publica el original validado, por lo que la operación no elimina metadatos ni reemplaza un análisis antimalware. [Sharp y límites de decodificación](https://sharp.pixelplumbing.com/api-constructor/)

La copia usa el ID de versión y ETag verificados de origen y `If-None-Match: *` en destino. Dos intentos simultáneos solo reconocen un destino ya existente si concuerdan tamaño, tipo, checksum y codificación. El registro de publicación se escribe después en una transacción Firestore. Tras una respuesta fallida de finalización, la interfaz reutiliza el mismo ID mientras siga vigente. Repetir un POST firmado puede generar versiones de cuarentena idénticas hasta su vencimiento. No puede publicar un objeto diferente ni sobrescribir la key gestionada. [Versiones en CopyObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_CopyObject.html) · [Escrituras condicionales](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)

`catalogMedia/{id}` queda fuera del acceso directo de clientes. Para añadir una imagen, el endpoint de producto exige la misma key, URL, SKU y UID del administrador que inició la subida. Un administrador distinto puede editar el producto y conservar una imagen ya asociada. El storefront carga URLs estables de CloudFront. Quitar una referencia del producto deja el objeto y los snapshots históricos disponibles.

## Cuenta y acceso operativo

El 4 de diciembre de 2026 se verificó AWS CLI 2.43.2 en Windows. En la primera inspección, la lista de perfiles estaba vacía y STS devolvió `NoCredentials`.

En la sesión posterior se autenticó el perfil `comic-vault` con `aws login --region us-east-2 --profile comic-vault` y STS confirmó la identidad temporal del proyecto. El rol administrado tiene `AdministratorAccess` adjunto y está sujeto a las políticas de la nueva experiencia AWS. Las consultas no encontraron buckets, distribuciones, OAC, proveedores OIDC ni el rol dedicado propuesto. Free Tier informó estado activo, USD 100 de crédito y vencimiento el 4 de junio de 2027. El crédito y su fecha pueden cambiar con el consumo. Mantener esta sesión para lecturas y no usar ese rol para inferir que todas las operaciones de provisionamiento están admitidas.

Con un permiso de solo lectura ya asignado en IAM Identity Center, ejecutar `aws configure sso --profile comic-vault-readonly`. Usar la URL y la región del portal de acceso, que puede estar en una región distinta a la del bucket. Elegir la cuenta y el rol de lectura en el asistente, y completar la autenticación en el navegador. Para renovar la sesión usar `aws sso login --profile comic-vault-readonly`. Si ya existe una identidad IAM con acceso a consola y permisos para inicio de sesión local, se puede usar `aws login --profile comic-vault-readonly` en su lugar. Completar la comprobación con `aws sts get-caller-identity --profile comic-vault-readonly`. [IAM Identity Center](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html) · [Inicio de sesión con credenciales temporales de consola](https://docs.aws.amazon.com/signin/latest/userguide/command-line-sign-in.html)

### Agent Toolkit para Codex

Se instaló `uv` 0.13.12 y el asistente oficial instaló 27 skills para Codex. El servidor `aws-mcp` usa el endpoint de Virginia del Norte con `AWS_MCP_PROXY_PROFILES=comic-vault`. La configuración de Codex habilita solo cinco herramientas de documentación, skills y disponibilidad regional. El proxy respondió a la inicialización y a la consulta de regiones, y una instancia local nueva de Codex enumeró las cinco herramientas. Las lecturas de inventario y facturación se hicieron con AWS CLI. Reiniciar VS Code y abrir una sesión nueva de Codex para que herede el PATH actualizado y lea `AGENTS.md`. [Configuración oficial de AWS MCP](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/getting-started-aws-mcp-server.html)

### Inspección previa de solo lectura

Con el perfil autenticado, confirmar la cuenta y el ARN sin usar root. Consultar la región operativa del perfil, inventariar S3, IAM y CloudFront y comprobar los beneficios visibles. Usar las operaciones de detalle si los listados devuelven coincidencias del proyecto. En el proyecto de COMIC VAULT, usar el perfil `comic-vault` y `us-east-2` para las operaciones regionales de S3. Las operaciones de CloudFront siguen siendo globales.

```powershell
aws sts get-caller-identity --profile comic-vault
aws configure get region --profile comic-vault
aws s3api list-buckets --profile comic-vault --region us-east-2 --query "Buckets[].Name"
aws iam list-open-id-connect-providers --profile comic-vault
aws iam get-role --role-name comic-vault-catalog-production --profile comic-vault
aws cloudfront list-distributions --profile comic-vault --region us-east-1 --no-paginate
aws cloudfront list-origin-access-controls --profile comic-vault --region us-east-1 --no-paginate
aws freetier get-account-plan-state --profile comic-vault --region us-east-1
aws freetier get-free-tier-usage --profile comic-vault --region us-east-1
```

Para coincidencias, revisar ubicación y controles de bucket, audiencias del proveedor OIDC, confianza y políticas del rol, y origen/OAC de la distribución. Contrastar créditos y vencimiento en **Billing → Free Tier / Credits** si la API o el rol de lectura no los muestra. Un `AccessDenied` deja la comprobación pendiente y STS por sí solo no acredita permisos de aprovisionamiento. La disponibilidad global del nombre del bucket solo queda confirmada cuando AWS acepta su creación. Si hay una colisión o un recurso incompatible, pausar el lote y acordar el destino antes de modificarlo. [API de plan Free Tier](https://docs.aws.amazon.com/aws-cost-management/latest/APIReference/API_freetier_GetAccountPlanState.html)

## Configuración preparada para la aprobación

**Región definitiva.** El bucket y su origen REST se planifican en Ohio (`us-east-2`), región del proyecto indicada por el titular y corroborada en el perfil. CloudFront, OAC e IAM son globales. Agent Toolkit usa su endpoint en `us-east-1`. El adaptador local pasa la región validada de `AWS_CATALOG_REGION` tanto a S3 como al cliente STS. `AWS_REGION` sigue como respaldo compatible si la variable de catálogo está ausente. Configurar la variable de catálogo explícitamente en Production. [Reglas de la nueva experiencia](https://github.com/aws/agent-toolkit-for-aws/blob/main/rules/aws-starter-rules.md) · [Servicios disponibles](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html)

**Validación de OIDC.** El intento autorizado de `CreateOpenIDConnectProvider` tuvo éxito con `comic-vault`. Una lectura posterior confirmó el issuer y la única audiencia registrada. La denegación de `iam:*Provider*` publicada para la nueva experiencia no se manifestó en esta operación. Las lecturas previas de AWS Organizations devolvieron `AccessDeniedException`, así que no se determinó por qué difiere del texto publicado. Falta comprobar `AssumeRoleWithWebIdentity` desde Vercel Production una vez creado el rol. [SCP y RCP de proyectos](https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html) · [Límites del simulador](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_testing-policies.html)

### Estado del lote aprobado

El 4 de diciembre de 2026 se creó el rol `comic-vault-catalog-production`, el bucket `comic-vault-catalog-282400617515-us-east-2` y la política de cabeceras `comic-vault-catalog-security` (ID `ad062c34-0f4e-4260-b30f-0eddb55b6566`). Se reutilizó el proveedor OIDC existente. `CreateDistribution` devolvió `AccessDenied` con el mensaje “Your account must be verified before you can add new CloudFront resources”. AWS solicita verificar la cuenta con [AWS Support Center](https://console.aws.amazon.com/support/home#/). El lote se detuvo antes de crear la distribución, OAC o AWS Budgets. El contacto de alertas ya fue indicado por el titular y queda fuera del repositorio.

Para retomar, confirmar que AWS levantó la restricción y reutilizar la política de cabeceras. Crear la distribución deshabilitada, vincular el ARN con alcance exclusivo a `catalog/managed/*`, adjuntar OAC y habilitarla. Mientras no exista la distribución, la política del bucket solo contiene la denegación de transporte inseguro. El acceso público directo sigue bloqueado.

### Configuración objetivo

El lote cubre el rol dedicado, S3 y CloudFront. El estado anterior indica qué recursos reutilizar. Las variables de Vercel y cualquier publicación quedan para una aprobación de integración después de verificar la infraestructura. Configuración objetivo:

1. Bucket S3 regional privado con versionado activo, Block Public Access completo, Object Ownership Bucket owner enforced, SSE-S3, HTTPS y sin ACL. Reservar `catalog/staging/` para la cuarentena y `catalog/managed/` para referencias publicadas.
2. Rol dedicado `comic-vault-catalog-production` fuera de la ruta administrada `/managed/`. Confiar en el proveedor OIDC de Vercel ya registrado. Después de autorizar la integración, verificar la asunción del rol desde Production y la denegación desde Preview.
3. CloudFront con dominio generado `*.cloudfront.net`, origen REST regional del bucket y OAC de tipo S3 firmado Always. Solo GET/HEAD, HTTPS para visitantes y caché por key estable sin reenviar cookies ni query strings. Aplicar `X-Content-Type-Options: nosniff` y `Content-Security-Policy: default-src 'none'; sandbox` con una política de cabeceras. OAC solo puede leer `catalog/managed/*`. [Origin Access Control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
4. Para la integración posterior, configurar `AWS_CATALOG_REGION=us-east-2`, `AWS_CATALOG_BUCKET`, `AWS_CATALOG_ROLE_ARN` y `AWS_CATALOG_IMAGE_ORIGIN` exclusivamente en Vercel Production. Tras comprobar la configuración y con aprobación de publicación, activar `VITE_CATALOG_UPLOADS_ENABLED=true` en Production. La bandera está deshabilitada por defecto y no contiene credenciales. El SDK AWS y `sharp` se usan solo del lado servidor.

En el lote AWS, revisar primero el proveedor existente y el destino. Preparar el rol, el bucket con sus controles y la distribución inicialmente deshabilitada. Vincular el ARN exacto de la distribución a la política del bucket antes de habilitar OAC y la distribución. Verificar CORS, cifrado, versionado, bloqueo público, rutas y estado `Deployed`. Ante una denegación de IAM o CloudFront, detener el lote y conservar la bandera de subidas apagada. Cualquier prueba con objetos reales requiere autorización específica.

Trust exacto del rol, con ID de cuenta por completar:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<AWS_ACCOUNT_ID>:oidc-provider/oidc.vercel.com/santiago-sanchez01"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "oidc.vercel.com/santiago-sanchez01:aud": "https://vercel.com/santiago-sanchez01",
          "oidc.vercel.com/santiago-sanchez01:sub": "owner:santiago-sanchez01:project:proyecto-integrador-m5:environment:production"
        }
      }
    }
  ]
}
```

La API de Vercel confirmó OIDC habilitado en modo `team` y el destino Production. El documento público de descubrimiento confirmó `https://oidc.vercel.com/santiago-sanchez01` y su JWKS. La audiencia predeterminada y el sujeto se derivan de la configuración del proyecto y de la referencia oficial de Vercel. El sujeto se aplica en la confianza del rol, así que su comprobación con un token de runtime queda para la prueba de STS. Preview, Development y otros proyectos quedan fuera de ese sujeto. [OIDC para AWS](https://vercel.com/docs/oidc/aws) · [Claims de Vercel](https://vercel.com/docs/oidc/reference#standard-openid-connect-claims)

Política del rol:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": [
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-2/catalog/staging/*",
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-2/catalog/managed/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": "s3:GetObjectVersion",
      "Resource": "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-2/catalog/staging/*"
    }
  ]
}
```

El rol carece de permisos de listado y borrado. El destino solo se valida con un HEAD de la versión actual. Para evitar ACL, etiquetas o anotaciones aportadas por el cliente, la copia reemplaza metadatos, no copia tags y excluye anotaciones.

`GetObject` cubre el HEAD de ambos prefijos. `GetObjectVersion` se restringe a cuarentena y permite leer la versión verificada. `PutObject` cubre el POST firmado a cuarentena y el destino de la copia. Se conserva `If-None-Match: *` en la copia del código. La política del bucket evita imponer un encabezado condicional de forma global, porque AWS documenta que eso puede impedir `CopyObject`. La ejecución real de copia, lectura por versión y acceso OAC queda para la prueba aprobada. [CopyObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_CopyObject.html) · [Políticas de escrituras condicionales](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes-enforce.html)

Política del bucket:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": [
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-2",
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-2/*"
      ],
      "Condition": { "Bool": { "aws:SecureTransport": "false" } }
    },
    {
      "Effect": "Allow",
      "Principal": { "Service": "cloudfront.amazonaws.com" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-2/catalog/managed/*",
      "Condition": {
        "StringEquals": {
          "AWS:SourceArn": "arn:aws:cloudfront::<AWS_ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>"
        }
      }
    }
  ]
}
```

CORS S3:

```json
{
  "CORSRules": [
    {
      "AllowedOrigins": ["https://proyecto-integrador-m5.vercel.app"],
      "AllowedMethods": ["POST"],
      "AllowedHeaders": ["Content-Type"],
      "MaxAgeSeconds": 300
    }
  ]
}
```

## Consumo de referencia y recuperación

Estimación mensual en USD, antes de impuestos, créditos y beneficios. Escenario alto de almacenamiento con 30 productos, 30–120 imágenes de 5 MiB, 120 subidas, 10.000 vistas HTTPS en Sudamérica y 10 % de fallos de caché. Una vista corresponde a una solicitud de imagen.

| Concepto          | Supuesto                                                                                            | Estimación USD |
| ----------------- | --------------------------------------------------------------------------------------------------- | -------------: |
| S3 Standard       | 0,146–0,586 GiB publicados sin contar versiones de cuarentena, a USD 0,023 por GB-mes               |  0,0034–0,0135 |
| S3 escritura      | 120 POST y 120 COPY a USD 0,005 por 1.000                                                           |         0,0012 |
| S3 lectura        | 120 HEAD, 120 GET de verificación y 1.000 lecturas de origen, a USD 0,0004 por 1.000                |         0,0005 |
| S3 a CloudFront   | Transferencia desde el origen AWS                                                                   |              0 |
| S3 a Vercel       | Hasta 0,586 GiB para decodificación, a USD 0,09 por GB si se agotó la franquicia agregada de egreso |        0–0,053 |
| CloudFront HTTPS  | 10.000 solicitudes a USD 0,022 por 10.000                                                           |          0,022 |
| CloudFront salida | 9,77 GiB a 1 MiB promedio, o 48,83 GiB con archivos de 5 MiB, a USD 0,110 por GB                    |      1,07–5,37 |

Total ilustrativo en modalidad por uso: **USD 1,10–5,46/mes**. Cada 0,586 GiB adicional de cuarentena retenida todo el mes suma aproximadamente USD 0,014. Los reintentos, tiempos de retención y tráfico cambian el total. Se usaron tarifas públicas de S3 y egreso de Ohio y CloudFront Sudamérica. [Catálogo S3 Ohio](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/us-east-2/index.json) · [Catálogo CloudFront](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudFront/current/index.json) · [Egreso](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSDataTransfer/current/index.json)

Proponer CloudFront por uso para conservar la política de cabeceras personalizada. El plan CloudFront Free flat rate admite OAC, pero AWS reserva las políticas de cabeceras personalizadas a Business y Premium. El cálculo anterior es bruto. Si hay saldo en la franquicia mensual publicada para CloudFront por uso, de 1 TB y 10 millones de solicitudes, el cargo por distribución del escenario puede quedar cubierto. Las solicitudes S3, el egreso a Vercel, las versiones retenidas y los impuestos dependen de la cuenta y del consumo. Los créditos de cuenta no se imputaron en la estimación. [Planes CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) · [Franquicia CloudFront por uso](https://docs.aws.amazon.com/solutions/latest/automated-security-response-on-aws/cost.html) · [AWS Free Tier](https://aws.amazon.com/free/free-tier-faqs/)

Lifecycle de cuarentena aplicado solo a `catalog/staging/`: expiración de la versión actual después de 7 días, expiración de versiones no actuales después de otros 7 días desde que dejaron de ser actuales y eliminación de marcadores sin versiones. La regla no alcanza `catalog/managed/`. Las alertas pendientes son umbrales reales de USD 1 y USD 5 en un presupuesto mensual, sin acciones automáticas ni reportes pagos. AWS no cobra por monitorear y recibir estas alertas. Son avisos y no un límite de consumo. [Precios de AWS Budgets](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/)

## Integración y prueba posterior

| Variable                       | Valor previsto                                                       |
| ------------------------------ | -------------------------------------------------------------------- |
| `AWS_CATALOG_REGION`           | `us-east-2`                                                          |
| `AWS_CATALOG_BUCKET`           | `comic-vault-catalog-282400617515-us-east-2`                         |
| `AWS_CATALOG_ROLE_ARN`         | `arn:aws:iam::282400617515:role/comic-vault-catalog-production`      |
| `AWS_CATALOG_IMAGE_ORIGIN`     | `https://<dominio-asignado>.cloudfront.net`, pendiente de CloudFront |
| `VITE_CATALOG_UPLOADS_ENABLED` | `false` hasta aprobar la activación y verificar la infraestructura   |

1. Con autorización de integración, configurar las cuatro variables de servidor y conservar la bandera apagada. En una prueba de runtime acotada y protegida, usar el token interno de Vercel con el proveedor de credenciales y llamar a `GetCallerIdentity`. Registrar únicamente la cuenta y el nombre del rol asumido o su coincidencia. Comprobar que una sesión Preview no puede asumir ese rol. Mantener esta prueba fuera de una ruta pública.
2. Con aprobación de publicación, habilitar la bandera, comprobar el acceso administrativo y el rechazo de cualquier cliente sin claim. Solicitar autorización específica antes de usar una imagen en AWS.
3. Con la imagen autorizada, comprobar POST firmado para Ohio, finalización con la versión y checksum esperados, respuesta HTTPS por CloudFront con las cabeceras configuradas y denegación en staging y S3 directo. Confirmar que el storefront usa la URL estable y que el reintento no sobrescribe el objeto.
4. Si falla la integración, volver al deployment con la bandera apagada. Para detener nuevas sesiones, restringir la confianza del rol dedicado. Para cortar escrituras de sesiones emitidas, retirar su permiso S3 con aprobación. Conservar el bucket, CloudFront, los objetos publicados y las referencias históricas. Mientras CloudFront siga sin crearse, mantener el bucket privado y las subidas apagadas.

Después de aprobar el lote, verificar región, cifrado, versionado, bloqueo público, políticas, CORS y estado `Deployed` de CloudFront con operaciones de lectura. Mantener la bandera de subidas apagada hasta completar esa revisión. Una prueba con imagen real necesita su propia autorización.

Para desactivar subidas, revertir el deployment con la bandera en `false` o deshabilitar la bandera y desplegar esa configuración. Si hace falta cortar acceso AWS de inmediato, retirar el permiso de escritura del rol dedicado y revisar sus sesiones activas. Quitar solo la confianza OIDC evita nuevas sesiones y no invalida necesariamente las ya emitidas. Mantener CloudFront y los objetos publicados para los productos y pedidos históricos. Diagnosticar fallas parciales por ID de intención. Revisar referencias activas e históricas antes de proponer cualquier limpieza.

## Funciones avanzadas y alternativas

El alta del proveedor permite mantener el plan gratuito para la prueba posterior de STS. **Activate advanced AWS features** exige pasar previamente a Paid y es irreversible. Transfiere la gestión de AWS Organizations y sus políticas al titular, y elimina los límites de gasto configurados en AWS Settings. Se pueden usar presupuestos y alertas, que no sustituyen un tope de consumo. AWS indica que los créditos ya ganados siguen aplicando a cargos elegibles hasta su vencimiento, que la activación termina la posibilidad de ganar créditos adicionales del Free Tier y que el uso no cubierto se factura por consumo. Confirmar el vencimiento exacto de cada crédito en Billing si se evalúa esa vía. [Funciones avanzadas](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html) · [Preguntas de Free Tier](https://aws.amazon.com/free/free-tier-faqs/)

Si la asunción del rol desde Vercel falla por una restricción efectiva, mantener el panel con placeholders y las subidas apagadas mientras se diagnostica. Para cumplir la rúbrica con S3 y URLs prefirmadas sin claves AWS permanentes, una alternativa es mover solo las operaciones de medios a Lambda regional en Ohio con rol de ejecución y una invocación autenticada de corta duración. La alternativa requiere diseño de autenticación, control de repetición y costos adicionales de cómputo y logs. Si la consigna exige que Vercel firme directamente, evaluar la habilitación de capacidades avanzadas o una cuenta AWS autorizada que admita federación. El flujo actual en Vercel sigue siendo la opción más directa mientras la prueba de STS resulte exitosa. [Roles de ejecución de Lambda](https://docs.aws.amazon.com/lambda/latest/dg/lambda-intro-execution-role.html) · [Precios de Lambda](https://aws.amazon.com/lambda/pricing/)
