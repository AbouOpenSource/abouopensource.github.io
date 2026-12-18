// Les 12 premiers octets contiennent le vecteur d’initialisation.
export async function decryptCourse(id, secret, file) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) throw Error('Clé invalide')
  const base64 = secret.replaceAll('-', '+').replaceAll('_', '/') + '='
  const raw = atob(base64)
  if (btoa(raw) !== base64) throw Error('Clé invalide')
  const key = await crypto.subtle.importKey('raw', Uint8Array.from(raw, c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt'])
  const clear = await crypto.subtle.decrypt({
    name:'AES-GCM', iv:file.slice(0,12), additionalData:new TextEncoder().encode(id)
  }, key, file.slice(12))
  return new TextDecoder('utf-8',{fatal:true}).decode(clear)
}
