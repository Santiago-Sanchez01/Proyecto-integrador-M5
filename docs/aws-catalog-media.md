# Imágenes de catálogo en AWS S3

## Subida y validación

El navegador acepta JPEG, PNG y WebP de hasta 5 MiB, comprueba una firma inicial y calcula SHA-256. `POST /api/admin/uploads/presign` recibe `{productId,mime,size,checksum}`, verifica el ID token y su revocación, exige el claim booleano `admin` y vincula la intención a su UID y al producto. El backend elige un UUID y firma un POST de 300 segundos para una key exacta en `catalog/staging/`, un MIME, un checksum y un rango de tamaño con mínimo y máximo iguales. El navegador envía el archivo directo a S3. [Políticas POST](https://docs.aws.amazon.com/AmazonS3/latest/developerguide/sigv4-HTTPPOSTConstructPolicy.html)

`POST /api/admin/uploads/finalize` acepta solo `{id}`. Verifica el UID y permite finalizar hasta cinco minutos después de la expiración del POST. Un HEAD comprueba tamaño, MIME, checksum, ETag y versión. Un GET condicional lee esa versión exacta con un búfer limitado al tamaño declarado. El backend recalcula SHA-256 y decodifica **todos los píxeles** con `sharp`. Acepta un único cuadro, hasta 4096 píxeles por lado y 8 millones en total. Rechaza contenido truncado, formato discordante y decodificación fuera de plazo. El archivo entra al backend desde S3 solo durante la verificación. Se publica el original validado, por lo que la operación no elimina metadatos ni reemplaza un análisis antimalware. [Sharp y límites de decodificación](https://sharp.pixelplumbing.com/api-constructor/)

La copia usa el ID de versión y ETag verificados de origen y `If-None-Match: *` en destino. Dos intentos simultáneos solo reconocen un destino ya existente si concuerdan tamaño, tipo, checksum y codificación. El registro de publicación se escribe después en una transacción Firestore. Tras una respuesta fallida de finalización, la interfaz reutiliza el mismo ID mientras siga vigente. Repetir un POST firmado puede generar versiones de cuarentena idénticas hasta su vencimiento. No puede publicar un objeto diferente ni sobrescribir la key gestionada. [Versiones en CopyObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_CopyObject.html) · [Escrituras condicionales](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)

`catalogMedia/{id}` queda fuera del acceso directo de clientes. Para añadir una imagen, el endpoint de producto exige la misma key, URL, SKU y UID del administrador que inició la subida. Un administrador distinto puede editar el producto y conservar una imagen ya asociada. El storefront carga URLs estables de CloudFront. Quitar una referencia del producto deja el objeto y los snapshots históricos disponibles.

## Cuenta y acceso operativo

La máquina de preparación carece de AWS CLI y de perfil o sesión detectable. Cuenta, recursos, permisos operativos, plan y créditos siguen sin verificar. Con una identidad operativa existente de solo lectura, instalar AWS CLI v2, ejecutar `aws configure sso --profile comic-vault-readonly`, `aws sso login --profile comic-vault-readonly` y comprobar la identidad con `aws sts get-caller-identity --profile comic-vault-readonly`. Ningún paso requiere compartir claves o tokens. Verificar región, distribuciones, buckets, proveedores OIDC, roles y el panel Billing → Free Tier/Credits según el acceso de esa identidad. [Configurar SSO en AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html)

## Configuración preparada para la aprobación

Región `us-east-1`. Nombre propuesto `comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1`. Quedan pendientes el número de cuenta, la verificación de disponibilidad del nombre y la elegibilidad del plan de distribución. Recursos previstos:

1. Bucket S3 regional privado con versionado activo, Block Public Access completo, Object Ownership Bucket owner enforced, SSE-S3, HTTPS y sin ACL. Reservar `catalog/staging/` para la cuarentena y `catalog/managed/` para referencias publicadas.
2. Proveedor OIDC de Vercel y rol dedicado `comic-vault-catalog-production`. Usar la identidad federada en Vercel, sin claves AWS permanentes.
3. CloudFront con origen REST del bucket y OAC firmado Always. Solo GET/HEAD, HTTPS para visitantes, caché por key estable, `X-Content-Type-Options: nosniff` y `Content-Security-Policy: default-src 'none'; sandbox`. OAC solo puede leer `catalog/managed/*`. [Origin Access Control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
4. Configurar `AWS_REGION`, `AWS_CATALOG_BUCKET`, `AWS_CATALOG_ROLE_ARN` y `AWS_CATALOG_IMAGE_ORIGIN` exclusivamente en Vercel Production. Tras validar la configuración, activar la bandera pública `VITE_CATALOG_UPLOADS_ENABLED=true` en Production y desplegar. La bandera está deshabilitada por defecto y no contiene credenciales. El SDK AWS y `sharp` se usan solo del lado servidor.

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

La API de Vercel confirmó OIDC habilitado en modo `team` para el proyecto de producción. El issuer previsto es `https://oidc.vercel.com/santiago-sanchez01`. Comprobar audiencia y sujeto efectivos antes de crear el proveedor. Preview, Development y otros proyectos quedan fuera del sujeto autorizado. [OIDC para AWS](https://vercel.com/docs/oidc/aws)

Política del rol:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": [
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1/catalog/staging/*",
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1/catalog/managed/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": "s3:GetObjectVersion",
      "Resource": "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1/catalog/staging/*"
    }
  ]
}
```

El rol carece de permisos de listado y borrado. El destino solo se valida con un HEAD de la versión actual. Para evitar ACL, etiquetas o anotaciones aportadas por el cliente, la copia reemplaza metadatos, no copia tags y excluye anotaciones.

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
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1",
        "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1/*"
      ],
      "Condition": { "Bool": { "aws:SecureTransport": "false" } }
    },
    {
      "Effect": "Allow",
      "Principal": { "Service": "cloudfront.amazonaws.com" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::comic-vault-catalog-<AWS_ACCOUNT_ID>-us-east-1/catalog/managed/*",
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

Total ilustrativo en modalidad por uso: **USD 1,10–5,46/mes**. Cada 0,586 GiB adicional de cuarentena retenida todo el mes suma aproximadamente USD 0,014. Los reintentos, tiempos de retención y tráfico cambian el total. Se usaron tarifas públicas verificadas para S3 `us-east-1`, egreso de Virginia del Norte y CloudFront Sudamérica. [Catálogo S3](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/us-east-1/index.json) · [Catálogo CloudFront](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudFront/current/index.json) · [Egreso](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSDataTransfer/current/index.json)

Evaluar CloudFront Free flat rate si la cuenta y la distribución son elegibles. AWS publica USD 0/mes, 1 millón de solicitudes, 100 GB de transferencia y 5 GB de almacenamiento S3 incluido. Solicitudes S3, versiones retenidas, impuestos y condiciones de la cuenta requieren verificación. Los créditos para cuentas nuevas no se imputaron en la estimación. [Planes CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) · [AWS Free Tier](https://aws.amazon.com/free/free-tier-faqs/)

Proponer alertas de consumo con umbrales de USD 1 y USD 5, y revisar límites o acciones por separado. Las alertas no constituyen un límite duro. Proponer lifecycle de cuarentena de 7 días con expiración de versiones no actuales y tratamiento de delete markers, limitado a `catalog/staging/`. Mantenerlo deshabilitado hasta autorizar específicamente el borrado automático. No configurar expiración para `catalog/managed/`.

Para desactivar subidas, revocar o estrechar el trust y retirar las variables de escritura. Mantener CloudFront y los objetos publicados para los productos y pedidos históricos. Diagnosticar fallas parciales por ID de intención. Revisar referencias activas e históricas antes de proponer cualquier limpieza. Validar CORS, políticas y permisos en AWS solo después de aprobar el lote y con objetos de prueba específicamente autorizados.
