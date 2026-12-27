import { decryptCourse } from './dechiffrer.js'

const get = id => document.getElementById(id)
const courses = get('courses')
const form = get('access')
const key = get('key')
const viewer = get('viewer')
let frame = viewer.querySelector('iframe')
const submit = form.querySelector('button')
let attempt = 0
let pages = []
let chapter = -1

function showChapter() {
  if (!pages.length) return
  const requested = /^#chapitre-(\d+)$/.exec(location.hash)
  const next = requested && pages[+requested[1]] ? +requested[1] : 0
  if (next === chapter) return
  chapter = next
  // Un nouveau document sans ajouter une seconde entrée à l’historique.
  const page = frame.cloneNode(false)
  page.title = courses.selectedOptions[0].text + (next ? ' · Chapitre ' + next : ' · Sommaire')
  page.srcdoc = pages[next]
  frame.replaceWith(page)
  frame = page
  frame.focus()
}

window.addEventListener('hashchange', showChapter)
window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || pages.length < 2) return
  const next = event.data?.chapter
  if (!Number.isInteger(next) || !pages[next] || next === chapter) return
  location.hash = next ? 'chapitre-' + next : 'sommaire'
})

function selectCourse() {
  attempt++
  form.reset()
  submit.disabled = false
  get('status').textContent = ''
  const title = courses.selectedOptions[0].text
  const subject = 'Demande de clé pour le cours « ' + title + ' »'
  const body = 'Bonjour Abou,\n\nJe souhaite suivre le cours « ' + title + ' ». Comment obtenir ma clé d’accès ?\n\nMerci !'
  get('mail').href = 'mailto:abouopensource@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
}

async function loadCourses() {
  const response = await fetch('reserves/catalogue.json', {cache:'no-store'})
  if (!response.ok) throw Error()
  const items = await response.json()
  if (!items.length) {
    get('intro').textContent = 'Les cours actuels restent en accès libre. Pour suivre un prochain cours, écris-moi en précisant le sujet qui t’intéresse.'
    return
  }
  for (const {id,title} of items) courses.add(new Option(title,id))
  const url = new URL(location.href)
  const requested = url.searchParams.get('cours')
  // Les anciens liens comportent un code de module avant le nom du cours.
  const anciensLiens = new Map([["gfn204-bis", "marches-a-terme"], ["gfn206", "risques-portefeuille"]])
  const id = items.find(item => item.id === requested)?.id
    ?? items.find(item => item.id === anciensLiens.get(requested))?.id
    ?? items.find(item => item.id === requested?.replace(/^[a-z]{3}\d{3}-/, ''))?.id
  if (id) {
    courses.value = id
    if (requested !== id) {
      url.searchParams.set('cours', id)
      history.replaceState(null, '', url)
    }
  }
  get('intro').textContent = 'Sélectionne ton cours et saisis la clé reçue par e-mail.'
  get('choice').hidden = form.hidden = false
  selectCourse()
}

courses.addEventListener('change',selectCourse)
form.addEventListener('submit',async event => {
  event.preventDefault()
  const current = ++attempt
  const id = courses.value
  const secret = key.value.trim()
  key.value = ''
  get('status').textContent = ''
  if (!crypto.subtle) {
    get('status').textContent = 'Ouvre cette page en HTTPS dans un navigateur récent.'
    return
  }
  submit.disabled = true
  let message = 'Téléchargement impossible. Vérifie ta connexion et réessaie.'
  try {
    const response = await fetch('reserves/' + encodeURIComponent(id) + '.bin', {cache:'no-store'})
    if (!response.ok) throw Error()
    const bytes = await response.arrayBuffer()
    message = 'Impossible d’ouvrir ce cours. Vérifie la clé et le cours choisi.'
    const html = await decryptCourse(id,secret,bytes)
    if (current !== attempt) return
    pages = html.startsWith('{"pages":') ? JSON.parse(html).pages : [html]
    get('gate').hidden = true
    viewer.hidden = false
    showChapter()
  } catch {
    if (current === attempt) {
      get('status').textContent = message
      key.focus()
    }
  } finally {
    if (current === attempt) submit.disabled = false
  }
})

function closeCourse() {
  attempt++
  pages = []
  chapter = -1
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  frame.removeAttribute('srcdoc')
  form.reset()
  submit.disabled = false
  viewer.hidden = true
  get('gate').hidden = false
}
get('close').addEventListener('click',()=>{ closeCourse(); key.focus() })
window.addEventListener('pagehide',closeCourse)
loadCourses().catch(()=>{
  get('intro').textContent = 'La liste des cours est indisponible. Réessaie dans un instant ou contacte-moi.'
})
