// Keep links to the original single-page lesson working.
if (document.body.classList.contains("catalog")) {
  const follow = () => {
    if (["#concept", "#example", "#exercise"].includes(location.hash)) {
      location.replace("memory/07.html" + location.hash)
    }
  }
  follow()
  window.addEventListener("hashchange", follow)
}
document.getElementById("print").addEventListener("click", () => window.print())
let collapsed = []
window.addEventListener("beforeprint", () => {
  collapsed = [...document.querySelectorAll("details:not([open])")]
  collapsed.forEach(item => item.open = true)
})
window.addEventListener("afterprint", () => {
  collapsed.forEach(item => item.open = false)
})
document.querySelectorAll(".check").forEach(form => {
  const field = form.querySelector("input")
  const feedback = form.querySelector("[role=status]")
  form.addEventListener("submit", event => {
    event.preventDefault()
    const value = Number(field.value.trim().replace(",","."))
    const correct = field.value.trim() && Math.abs(value - Number(form.dataset.answer)) < 1e-6
    feedback.textContent = correct ? "Correct. " + form.dataset.solution : "Try again. " + form.dataset.hint
  })
  form.querySelector("button[type=button]").addEventListener("click", () => {
    feedback.textContent = form.dataset.solution
  })
  field.addEventListener("input", () => feedback.textContent = "")
})
