import { decryptCourse } from './dechiffrer.js'

const get = id => document.getElementById(id)
const courses = get('courses')
const form = get('access')
const key = get('key')
const viewer = get('viewer')
const frame = viewer.querySelector('iframe')
const submit = form.querySelector('button')
let attempt = 0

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
  const requested = new URLSearchParams(location.search).get('cours')
  if (items.some(item => item.id === requested)) courses.value = requested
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
    frame.title = courses.selectedOptions[0].text
    frame.srcdoc = html
    get('gate').hidden = true
    viewer.hidden = false
    get('close').focus()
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
