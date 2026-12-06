import { randomUUID } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { connect as connectTcp } from 'node:net'
import { connect as connectTls, getCACertificates } from 'node:tls'
import { execFileSync } from 'node:child_process'
import {
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const {
  R2_ACCOUNT_ID: account,
  R2_ACCESS_KEY_ID: accessKeyId,
  R2_SECRET_ACCESS_KEY: secretAccessKey,
  R2_BUCKET_NAME: Bucket,
} = process.env
if (!/^[a-f0-9]{32}$/.test(account ?? '')) {
  console.error(
    'R2_ACCOUNT_ID is missing or malformed. Use the 32 lowercase hexadecimal characters from the bucket S3 API endpoint in Cloudflare, without the protocol or domain.',
  )
  process.exit(1)
}
if (Bucket !== 'comic-vault-catalog') {
  console.error('R2_BUCKET_NAME must be comic-vault-catalog for this read-only diagnostic.')
  process.exit(1)
}
const host = account + '.r2.cloudflarestorage.com'
const endpoint = 'https://' + host
const redact = (value) =>
  [host, account, accessKeyId, secretAccessKey]
    .filter(Boolean)
    .reduce((message, sensitive) => message.split(sensitive).join('<redacted>'), String(value))
const log = (check, result) => console.log(JSON.stringify({ check, ...result }))
const safeCode = (value) =>
  typeof value === 'string' && /^[a-zA-Z0-9_/-]{1,80}$/.test(value) ? value : undefined

async function probe(check, run, transport = false) {
  try {
    const result = await run()
    log(check, result)
    return result
  } catch (error) {
    const cause = error.cause ?? error
    log(check, {
      status: error.$metadata?.httpStatusCode,
      name: safeCode(error.name),
      code: safeCode(cause.code),
      ...(transport || (!error.$metadata?.httpStatusCode && cause.code === 'EPROTO')
        ? {
            message: redact(cause.message),
            stack: [cause.stack, error.stack]
              .filter(Boolean)
              .join('\n')
              .split('\n')
              .filter((line) => /^\s+at /.test(line))
              .slice(0, 3)
              .map(redact),
          }
        : {}),
    })
  }
}

const variables = [
  'HTTPS_PROXY',
  'HTTP_PROXY',
  'ALL_PROXY',
  'NO_PROXY',
  'NODE_OPTIONS',
  'NODE_EXTRA_CA_CERTS',
  'NODE_USE_SYSTEM_CA',
  'NODE_USE_ENV_PROXY',
  'SSL_CERT_FILE',
  'SSL_CERT_DIR',
]
log('runtime', {
  node: process.version,
  openssl: process.versions.openssl,
  utc: new Date().toISOString(),
  defaultRoots: getCACertificates('default').length,
  systemRoots: getCACertificates('system').length,
  environmentOverrides: variables.filter((variable) => Boolean(process.env[variable])),
})

function socketProbe(target, secure, maxVersion) {
  return new Promise((resolve, reject) => {
    const socket = secure
      ? connectTls({
          host: target,
          port: 443,
          servername: target,
          rejectUnauthorized: true,
          minVersion: 'TLSv1.2',
          maxVersion,
        })
      : connectTcp({ host: target, port: 443 })
    socket.once('error', reject)
    socket.setTimeout(6000, () =>
      socket.destroy(Object.assign(new Error('Socket timed out'), { code: 'ETIMEDOUT' })),
    )
    socket.once(secure ? 'secureConnect' : 'connect', () => {
      const result = { connected: true, family: socket.remoteFamily }
      if (secure) {
        const chain = []
        let certificate = socket.getPeerCertificate(true)
        while (
          certificate?.fingerprint &&
          !chain.some((item) => item.fingerprint === certificate.fingerprint) &&
          chain.length < 6
        ) {
          chain.push({
            subject: redact(certificate.subject.CN),
            issuer: redact(certificate.issuer.CN),
            until: certificate.valid_to,
            fingerprint: certificate.fingerprint,
          })
          certificate = certificate.issuerCertificate
        }
        Object.assign(result, {
          protocol: socket.getProtocol(),
          authorized: socket.authorized,
          chain,
        })
      }
      socket.destroy()
      resolve(result)
    })
  })
}

const http = (url, options) =>
  fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000), ...options })
const results = await Promise.all([
  probe(
    'r2-dns',
    async () => ({ families: (await lookup(host, { all: true })).map(({ family }) => family) }),
    true,
  ),
  probe('r2-tcp', () => socketProbe(host, false), true),
  probe('r2-tls', () => socketProbe(host, true), true),
  probe('r2-tls-1.2', () => socketProbe(host, true, 'TLSv1.2'), true),
  probe('https-control-tls', () => socketProbe('developers.cloudflare.com', true), true),
  probe(
    'https-control-clock',
    async () => {
      const response = await http('https://developers.cloudflare.com/', {
        method: 'HEAD',
        redirect: 'follow',
      })
      const remoteDate = Date.parse(response.headers.get('date') ?? '')
      return {
        status: response.status,
        clockDifferenceSeconds: Number.isFinite(remoteDate)
          ? Math.round((Date.now() - remoteDate) / 1000)
          : null,
      }
    },
    true,
  ),
  probe(
    'r2-anonymous-bucket-head',
    async () => ({ status: (await http(endpoint + '/' + Bucket, { method: 'HEAD' })).status }),
    true,
  ),
  probe('r2-curl', () => {
    try {
      const status = execFileSync(
        process.platform === 'win32' ? 'curl.exe' : 'curl',
        [
          '--disable',
          '--silent',
          '--show-error',
          '--head',
          '--output',
          process.platform === 'win32' ? 'NUL' : '/dev/null',
          '--write-out',
          '%{http_code}',
          '--max-time',
          '8',
          endpoint,
        ],
        { encoding: 'utf8', stdio: 'pipe' },
      )
      return { exit: 0, status: Number(status) }
    } catch (error) {
      return {
        exit: error.status,
        status: Number(error.stdout) || null,
        message: redact(error.stderr?.trim() ?? error.code),
      }
    }
  }),
])

if (accessKeyId && secretAccessKey) {
  const client = new S3Client({
    endpoint,
    region: 'auto',
    forcePathStyle: true,
    maxAttempts: 1,
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
  const run = (command) => client.send(command, { abortSignal: AbortSignal.timeout(8000) })
  const [head, list] = await Promise.all([
    probe('r2-authenticated-head', async () => ({
      status: (await run(new HeadBucketCommand({ Bucket }))).$metadata.httpStatusCode,
    })),
    probe('r2-authenticated-list', async () => {
      const result = await run(
        new ListObjectsV2Command({ Bucket, Prefix: 'published/', MaxKeys: 1 }),
      )
      return {
        status: result.$metadata.httpStatusCode,
        publishedObjectsPresent: Boolean(result.KeyCount),
      }
    }),
  ])
  if (!results[2]?.authorized && !results[3]?.authorized)
    log('r2-endpoint-check', {
      guidance:
        'Validate the exact bucket S3 API endpoint in Cloudflare. A correctly formatted account identifier may still point to a different account.',
    })
  if (
    (results[2]?.authorized || results[3]?.authorized) &&
    (head?.status === 200 || list?.status === 200)
  ) {
    const url = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket,
        Key: 'staging/' + randomUUID(),
        ContentType: 'image/png',
        ContentLength: 64,
      }),
      { expiresIn: 300, signableHeaders: new Set(['content-type', 'content-length']) },
    )
    const cors = async (origin) => {
      const r = await http(url, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'PUT',
          'Access-Control-Request-Headers': 'content-type',
        },
      })
      const allowedOrigin = r.headers.get('access-control-allow-origin')
      await r.body?.cancel()
      return {
        status: r.status,
        originAllowed: allowedOrigin === origin || allowedOrigin === '*',
        wildcard: allowedOrigin === '*',
        put: r.headers.get('access-control-allow-methods')?.includes('PUT') ?? false,
        contentType:
          r.headers.get('access-control-allow-headers')?.toLowerCase().includes('content-type') ??
          false,
      }
    }
    await Promise.all([
      probe('r2-cors-production', () => cors('https://proyecto-integrador-m5.vercel.app')),
      probe('r2-cors-unapproved', () => cors('https://example.invalid')),
    ])
  }
  client.destroy()
} else {
  log('r2-authentication', { skipped: 'local credential variables missing' })
}
