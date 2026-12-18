const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const PRIME = 100_000_007

export function encodeId(id: number): string {
  if (id <= 0) return '0'
  let n = id * PRIME
  let result = ''
  while (n > 0) {
    result = ALPHABET[n % 62] + result
    n = Math.floor(n / 62)
  }
  return result
}

export function decodeId(encoded: string): number | null {
  if (!encoded || !/^[0-9a-zA-Z]+$/.test(encoded)) return null
  let n = 0
  for (const char of encoded) {
    const index = ALPHABET.indexOf(char)
    if (index === -1) return null
    n = n * 62 + index
  }
  if (n % PRIME !== 0) return null
  const id = n / PRIME
  return id > 0 ? id : null
}

export function dietitianProfilePath(id: number, fullName: string): string {
  const encoded = encodeId(id)
  const slug = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `/dietitian/${encoded}/${slug}`
}
