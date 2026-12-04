const ROOT_DOMAIN = 'senamfo.com.br'
const CHUNK_SIZE = 3200
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30
export const SSO_STORAGE_KEY = 'tess-sso-auth'
function isSharedDomain(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const host = window.location.hostname.toLowerCase()
  return host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`)
}
function readCookies(): Map<string, string> {
  const map = new Map<string, string>()
  if (typeof document === 'undefined' || !document.cookie) return map
  for (const part of document.cookie.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const k = part.slice(0, idx).trim()
    const v = part.slice(idx + 1).trim()
    try {
      map.set(k, decodeURIComponent(v))
    } catch {
      map.set(k, v)
    }
  }
  return map
}
function setCookie(name: string, value: string, maxAge = MAX_AGE_SECONDS): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; Domain=.${ROOT_DOMAIN}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`
}
function clearCookieChunks(key: string): void {
  const cookies = readCookies()
  const prefix = `${key}.`
  for (const name of cookies.keys()) {
    if (name === key || name.startsWith(prefix)) setCookie(name, '', 0)
  }
}
export const ssoStorage = {
  getItem(key: string): string | null {
    if (!isSharedDomain())
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null
    const cookies = readCookies()
    const single = cookies.get(key)
    if (single !== undefined) return single
    const chunks: string[] = []
    for (let i = 0; ; i++) {
      const part = cookies.get(`${key}.${i}`)
      if (part === undefined) break
      chunks.push(part)
    }
    return chunks.length ? chunks.join('') : null
  },
  setItem(key: string, value: string): void {
    if (!isSharedDomain()) {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value)
      return
    }
    clearCookieChunks(key)
    if (value.length <= CHUNK_SIZE) {
      setCookie(key, value)
      return
    }
    for (let i = 0, offset = 0; offset < value.length; i++, offset += CHUNK_SIZE) {
      setCookie(`${key}.${i}`, value.slice(offset, offset + CHUNK_SIZE))
    }
  },
  removeItem(key: string): void {
    if (!isSharedDomain()) {
      if (typeof window !== 'undefined') window.localStorage.removeItem(key)
      return
    }
    clearCookieChunks(key)
  },
}
