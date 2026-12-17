import * as T from './three/three.module.min.js'
const point = new T.Vector3()
const bubble = document.getElementById('speech')
let prev = ''
export function speak(camera, entry) {
  if (entry) {
    const [head, name, text] = entry
    camera.updateMatrixWorld()
    head.getWorldPosition(point)
    point.y += 0.31
    point.project(camera)
    if (Math.abs(point.x) < 1 && point.y < 0.85 && point.y > -0.85 && Math.abs(point.z) < 1) {
      if (prev !== name + text) {
        bubble.firstElementChild.textContent = name
        bubble.lastElementChild.textContent = text
        prev = name + text
      }
      const x = ((1 + point.x) * innerWidth) / 2
      const y = ((1 - point.y) * innerHeight) / 2
      const center = Math.max(105, Math.min(innerWidth - 105, x))
      bubble.style.setProperty('--tail', Math.min(76, Math.max(-76, x - center)) + 'px')
      bubble.style.transform =
        'translate(' + center + 'px,' + y + 'px) translate(-50%,calc(-100% - 10px))'
      bubble.hidden = false
      return
    }
  }
  bubble.hidden = true
}
