import { createServer } from 'vite'
import { Timestamp } from 'firebase/firestore'

const project = 'comic-vault-ecomerce'
const argv = process.argv.slice(2)
const apply = argv.includes('--apply')
const offline = argv.includes('--offline')
const allowed = new Set([
  '--project=' + project,
  '--confirm-project=' + project,
  '--apply',
  '--offline',
])
if (
  !argv.includes('--project=' + project) ||
  argv.some((argument) => !allowed.has(argument)) ||
  (apply && (offline || !argv.includes('--confirm-project=' + project)))
) {
  throw new Error(
    'Specify --project=comic-vault-ecomerce. Applying also requires --apply --confirm-project=comic-vault-ecomerce.',
  )
}
if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error('Unset emulator host overrides before using the production seed.')
}

function encode(value) {
  if (value === null) return { nullValue: null }
  if (value instanceof Timestamp) return { timestampValue: value.toDate().toISOString() }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } }
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'string') return { stringValue: value }
  if (Number.isSafeInteger(value)) return { integerValue: String(value) }
  if (typeof value === 'number' && Number.isFinite(value)) return { doubleValue: value }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return {
      mapValue: {
        fields: Object.fromEntries(
          Object.entries(value).map(([key, entry]) => [key, encode(entry)]),
        ),
      },
    }
  }
  throw new Error('Unexpected catalog field')
}

const database = 'projects/' + project + '/databases/(default)'
const base = 'https://firestore.googleapis.com/v1/' + database
const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.vite-seed-production',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
})
let writes
try {
  const { createSeedCatalog } = await server.ssrLoadModule('/src/data/catalog.ts')
  const { productDocument } = await server.ssrLoadModule('/src/data/documents.ts')
  writes = createSeedCatalog().map((product) => {
    const document = productDocument(product)
    const fields = encode(document).mapValue.fields
    delete fields.createdAt
    delete fields.updatedAt
    return {
      update: { name: database + '/documents/products/' + product.id, fields },
      currentDocument: { exists: false },
      updateTransforms: ['createdAt', 'updatedAt'].map((fieldPath) => ({
        fieldPath,
        setToServerValue: 'REQUEST_TIME',
      })),
    }
  })
  if (writes.length !== 30 || new Set(writes.map(({ update }) => update.name)).size !== 30) {
    throw new Error('Invalid seed catalog')
  }
} finally {
  await server.close()
}

if (offline) {
  console.log(
    JSON.stringify(
      {
        project,
        mode: 'offline-plan',
        validated: writes.length,
        ids: writes.map(({ update }) => update.name.split('/').pop()),
      },
      null,
      2,
    ),
  )
} else {
  if (process.stdin.isTTY)
    throw new Error('Pipe an OAuth access token from an authorized identity through stdin.')
  let input = ''
  for await (const chunk of process.stdin) {
    input += chunk
    if (input.length > 16384) throw new Error('Unexpected input size')
  }
  const token = input.trim()
  if (!token || /\s/.test(token)) throw new Error('Missing or invalid stdin token')
  async function post(method, body) {
    const response = await fetch(base + '/documents:' + method, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok)
      throw new Error(method + ' HTTP ' + response.status + '. No automatic retry was made.')
    return response.json()
  }
  const documents = writes.map(({ update }) => update.name)
  const state = await post('batchGet', { documents, mask: { fieldPaths: ['active'] } })
  if (!Array.isArray(state) || state.length !== documents.length)
    throw new Error('Incomplete existence check')
  const existing = new Set(state.flatMap((entry) => (entry.found?.name ? [entry.found.name] : [])))
  const missing = new Set(state.flatMap((entry) => (entry.missing ? [entry.missing] : [])))
  if (documents.some((name) => existing.has(name) === missing.has(name)))
    throw new Error('Invalid existence check')
  const pendingWrites = writes.filter(({ update }) => missing.has(update.name))
  console.log(
    JSON.stringify(
      {
        project,
        mode: apply ? 'apply' : 'dry-run',
        existing: existing.size,
        planned: pendingWrites.map(({ update }) => update.name.split('/').pop()),
      },
      null,
      2,
    ),
  )
  if (apply && pendingWrites.length) {
    await post('commit', { writes: pendingWrites })
    console.log('Created ' + pendingWrites.length + ' catalog products')
  }
}
