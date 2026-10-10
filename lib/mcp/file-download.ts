import { lookup } from 'node:dns/promises'
import https from 'node:https'
import { isIP } from 'node:net'

const maxDownloadBytes = 10 * 1024 * 1024

export function isPublicIPv4(address: string) {
  if (isIP(address) !== 4) return false
  const [a, b, c] = address.split('.').map(Number)
  return a !== 0 && a !== 10 && a !== 127 && a < 224 &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113)
}

export async function downloadAttachedImage(source: string) {
  const url = new URL(source)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || isIP(url.hostname)) {
    throw new Error('The attached file must have a public HTTPS download URL.')
  }
  const addresses = await lookup(url.hostname, { all: true })
  const address = addresses.find(item => isPublicIPv4(item.address))
  if (!address || addresses.some(item => item.family === 4 && !isPublicIPv4(item.address))) {
    throw new Error('The attached file URL must resolve only to public addresses.')
  }

  return await new Promise<Buffer>((resolve, reject) => {
    const request = https.get(url, {
      lookup: (_hostname, _options, callback) => callback(null, address.address, 4),
      timeout: 15_000,
      headers: { Accept: 'image/*' },
    }, response => {
      if (response.statusCode !== 200) {
        response.resume()
        reject(new Error('The attached file could not be downloaded.'))
        return
      }
      if (Number(response.headers['content-length'] || 0) > maxDownloadBytes) {
        response.destroy()
        reject(new Error('The attached image must be no larger than 10 MiB.'))
        return
      }
      const chunks: Uint8Array[] = []
      let size = 0
      response.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size > maxDownloadBytes) {
          response.destroy()
          reject(new Error('The attached image must be no larger than 10 MiB.'))
        } else chunks.push(new Uint8Array(chunk))
      })
      response.on('end', () => {
        resolve(Buffer.concat(chunks, size))
      })
      response.on('error', reject)
    })
    request.on('timeout', () => request.destroy(new Error('The attached file download timed out.')))
    request.on('error', reject)
  })
}
