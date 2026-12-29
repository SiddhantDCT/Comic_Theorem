import { schema } from './reader-schema'
export { schema, mutation } from './reader-schema'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { guest, type Reader } from './reader'
export const cookieName = 'ct-books-v1'
export function encode(reader: Reader) {
  return deflateRawSync(JSON.stringify(reader)).toString('base64url')
}
export function decode(cookie?: string): Reader {
  if (!cookie || cookie.length > 3800) return guest
  try {
    const body = inflateRawSync(Buffer.from(cookie, 'base64url'), { maxOutputLength: 32768 })
    return schema.parse(JSON.parse(body.toString()))
  } catch {
    return guest
  }
}
export { applyChange } from './reader'
