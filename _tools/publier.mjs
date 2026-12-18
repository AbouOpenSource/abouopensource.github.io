import {fileURLToPath} from 'node:url'
import {publish} from './publication.mjs'

const [id,title] = process.argv.slice(2)
const site = fileURLToPath(new URL('../',import.meta.url))
const file = await publish(site,id,title)
console.log('Clé privée dans',file)
console.log('Lien après déploiement : https://abouopensource.github.io/courses/acces.html?cours='+id)
