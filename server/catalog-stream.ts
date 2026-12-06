import { OrderError } from './order-errors.js'

export async function readImageBytes(
  stream: ReadableStream<Uint8Array> | undefined | null,
  size: number,
  maximum: number,
) {
  if (!stream || !Number.isSafeInteger(size) || size < 1 || size > maximum) {
    await stream?.cancel()
    throw new OrderError(422, 'invalid-image-content')
  }
  const reader = stream.getReader()
  const bytes = new Uint8Array(size)
  let offset = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      if (offset + value.byteLength > size) {
        await reader.cancel()
        throw new OrderError(422, 'invalid-image-content')
      }
      bytes.set(value, offset)
      offset += value.byteLength
    }
  } finally {
    reader.releaseLock()
  }
  if (offset !== size) throw new OrderError(422, 'invalid-image-content')
  return bytes
}
