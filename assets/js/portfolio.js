const peek=document.querySelector('.peek');const rows=[...document.querySelectorAll('.project')];function position(x,y){if(!peek)return;const pad=16,r=peek.getBoundingClientRect();let left=x+22,top=y+20;if(left+r.width>innerWidth-pad)left=x-r.width-22;if(top+r.height>innerHeight-pad)top=innerHeight-r.height-pad;peek.style.left=Math.max(pad,left)+'px';peek.style.top=Math.max(pad,top)+'px'}function reveal(row,x,y){if(!peek||matchMedia('(hover:none)').matches)return;peek.querySelector('.peek-art').dataset.kind=row.dataset.kind;peek.querySelector('.peek-index').textContent='PROJECT / '+row.querySelector('small').textContent;peek.querySelector('.peek-caption strong').textContent=row.dataset.title;peek.querySelector('.peek-summary').textContent=row.dataset.summary;peek.querySelector('.peek-tech').textContent=row.dataset.tech;peek.classList.add('show');position(x,y)}rows.forEach(row=>{row.addEventListener('pointerenter',e=>reveal(row,e.clientX,e.clientY));row.addEventListener('pointermove',e=>position(e.clientX,e.clientY));row.addEventListener('focus',()=>reveal(row,Math.min(innerWidth-300,600),170));row.addEventListener('pointerleave',()=>peek.classList.remove('show'));row.addEventListener('blur',()=>peek.classList.remove('show'))});document.querySelector('#year').textContent=new Date().getFullYear();

// Draw the initials with letters from the course and project index.
function initMosaic() {
  const canvas = document.querySelector('.mosaic')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const caption = canvas.nextElementSibling
  const hint = caption.textContent
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const entries = [...document.querySelectorAll('.course, .project')].map(target => ({
    target,
    name: target.dataset.title || target.querySelector('.course-meta span:last-child').textContent
  }))
  const size = 480
  const center = size / 2
  const mask = document.createElement('canvas')
  mask.width = mask.height = size
  const stencil = mask.getContext('2d')
  stencil.font = '900 230px Arial, sans-serif'
  stencil.textAlign = 'center'
  stencil.fillText('AS', center, 320, 338)
  const pixels = stencil.getImageData(0, 0, size, size).data
  const cells = []
  let word = 0
  let offset = 0
  for (let y = 10; y < size; y += 10) {
    for (let x = 6; x < size; x += 6) {
      const radius = Math.hypot(x - center, y - center)
      const ring = radius > 193 && radius < 221
      if (!ring && !pixels[(y * size + x) * 4 + 3]) continue
      const entry = entries[word % entries.length]
      const letters = entry.name.toUpperCase().replaceAll(' ', '·') + '/'
      cells.push({x, y, dx: 0, dy: 0, letter: letters[offset], entry, ring})
      if (++offset === letters.length) {
        offset = 0
        word++
      }
    }
  }

  let active = null
  let frame = 0
  function paint() {
    frame = 0
    let moving = false
    ctx.clearRect(0, 0, size, size)
    for (const cell of cells) {
      ctx.fillStyle = cell.entry === active ? '#739c25' : cell.ring ? '#536a3f' : '#171b1b'
      ctx.fillText(cell.letter, cell.x + cell.dx, cell.y + cell.dy)
      if (Math.abs(cell.dx) + Math.abs(cell.dy) > 0.15 && !motion.matches) {
        cell.dx *= 0.90
        cell.dy *= 0.90
        moving = true
      } else {
        cell.dx = cell.dy = 0
      }
    }
    if (moving) frame = requestAnimationFrame(paint)
  }

  function resize() {
    canvas.width = canvas.height = Math.max(size, Math.ceil(canvas.clientWidth * devicePixelRatio))
    const scale = canvas.width / size
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.font = 'bold 10px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (!frame) paint()
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  function select(entry) {
    active = entry
    caption.textContent = entry ? entry.name + ' ↓' : hint
    canvas.style.cursor = entry ? 'pointer' : 'default'
    if (!frame) frame = requestAnimationFrame(paint)
  }

  function interact(event) {
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX - rect.left) * size / rect.width
    const y = (event.clientY - rect.top) * size / rect.height
    let closest = 22
    let selected = null
    for (const cell of cells) {
      const dx = cell.x - x
      const dy = cell.y - y
      const distance = Math.hypot(dx, dy)
      if (distance < closest) {
        closest = distance
        selected = cell.entry
      }
      if (distance < 78 && !motion.matches) {
        const force = 48 * (1 - distance / 78) ** 2 / Math.max(1, distance)
        cell.dx = (dx - dy * .35) * force
        cell.dy = (dy + dx * .35) * force
      }
    }
    select(selected)
  }

  canvas.addEventListener('pointermove', interact)
  canvas.addEventListener('pointerdown', interact)
  canvas.addEventListener('pointerleave', () => select(null))
  canvas.addEventListener('pointercancel', () => select(null))
  canvas.addEventListener('click', event => {
    interact(event)
    if (active?.target.matches('.course')) active.target.click()
    else active?.target.scrollIntoView({block: 'center'})
    select(null)
  })
}
initMosaic()

// Use the local simulator when previewing the two sites together.
if (location.origin === "http://127.0.0.1:4174") {
  const simulator = "http://127.0.0.1:5173/engine-sim/"
  document.querySelector('.course[data-title="EngineSim"]').href = simulator
  document.querySelector('[data-kind="engine"] .project-name').href = simulator + "#simulateur"
}
