import { randomBytes, createCipheriv } from 'node:crypto'
import { mkdir, readFile, writeFile, rename, realpath, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'

export async function publish(site, id, title) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id || '') || !title?.trim()) {
    throw Error('Utilisation : node _tools/publier.mjs identifiant "Titre public"')
  }
  const privateDir = resolve(site, '../cours-prives')
  const out = join(site, 'courses/reserves')
  const source = join(privateDir,id+'.html')
  const keyFile = join(privateDir,id+'.key')
  const catalogue = join(out,'catalogue.json')
  const target = join(out,id+'.bin')
  const html = await readFile(source,'utf8')
  if (!/<html[\s>]/i.test(html) || !html.trim()) throw Error('Fournir une page HTML autonome.')
  if (await realpath(privateDir) !== privateDir || await realpath(source) !== source) throw Error('Utiliser des fichiers privés sans lien symbolique.')
  await mkdir(out,{recursive:true})
  const items = JSON.parse(await readFile(catalogue,'utf8'))
  const previous = items.find(course => course.id===id)
  let key
  try {
    key = (await readFile(keyFile,'utf8')).trim()
    if (Buffer.from(key,'base64url').length!==32 || Buffer.from(key,'base64url').toString('base64url')!==key) throw Error('Clé locale invalide.')
  } catch (err) {
    if (err.code!=='ENOENT') throw err
    const exists = await stat(target).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e})
    if (previous || exists) throw Error('Clé absente. Restaure la clé du cours avant la mise à jour.')
    key = randomBytes(32).toString('base64url')
    await writeFile(keyFile,key+'\n',{flag:'wx',mode:0o600})
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm',Buffer.from(key,'base64url'),iv)
  cipher.setAAD(Buffer.from(id))
  const payload = await coursePayload(privateDir, id, html)
  const content = Buffer.concat([iv,cipher.update(payload,'utf8'),cipher.final(),cipher.getAuthTag()])
  await writeFile(target+'.tmp',content)
  await rename(target+'.tmp',target)
  if (previous) previous.title=title.trim()
  else items.push({id,title:title.trim()})
  await writeFile(catalogue+'.tmp',JSON.stringify(items,null,2)+'\n')
  await rename(catalogue+'.tmp',catalogue)
  return keyFile
}

// Les chapitres partagent la clé du sommaire. Aucun fichier HTML en clair sur le site.
async function coursePayload(dir, id, html) {
  const chapters = [...html.matchAll(/<a [^>]*data-page="(\d+)" href="([^"]+)"/g)]
  if (!chapters.length) return html
  const pages = [html]
  for (const [, number, href] of chapters) {
    const expected = id + '/' + String(pages.length).padStart(2, '0') + '.html'
    if (+number !== pages.length || href !== expected) throw Error('Sommaire invalide')
    const file = join(dir, href)
    if (await realpath(file) !== file) throw Error('Lien symbolique interdit')
    pages.push(await readFile(file, 'utf8'))
  }
  return JSON.stringify({pages})
}
