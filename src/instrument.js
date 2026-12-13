import * as T from 'three'
import {
  box,
  cyl,
  mesh,
  group,
  steel,
  chrome,
  iron,
  black,
  paint,
  red,
  cream,
  brass,
  dark,
  yellow,
  label,
  cable,
  batch,
  canvas,
  rad,
} from './workshop.js'
import { model, tests, dimensions } from './physics.js'
// Consola articulada con adquisición en vivo, un único lienzo para todos los canales.
export function console3D(parent, p, m, position = [520, 38, 172]) {
  const a = group(parent, ...position)
  const t = canvas(768, 488, () => {})
  t.anisotropy = 4
  const monitor = new T.MeshBasicMaterial({ map: t, toneMapped: false })
  monitor.userData = { own: true, releaseMap: true }
  box(a, -172, -216, -32, 335, 35, 43, dark, 5)
  box(a, -150, -216, -32, 286, 23, 48, steel, 4)
  cyl(a, -29, -169, -32, 30, 70, iron)
  cyl(a, -318, -216, -32, 43, 78, steel)
  const screen = group(a, 0, 45, 0)
  screen.rotation.y = -17 * rad
  screen.rotation.x = -7 * rad
  box(screen, 0, 0, 0, 322, 235, 54, dark, 11)
  box(screen, 0, 0, 23, 314, 225, 17, black, 7)
  mesh(screen, new T.PlaneGeometry(289, 184), monitor, 0, 7, 32)
  label(screen, 0, -98, 32, 88, 11, 'D A Q    /    ETSIE', '#d3d5d4', '#101315')
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      cyl(screen, x * 149, 101 * y, 32, 3, 2, steel, 6, 'z')
    }
  for (let i = 0; i < 20; i++) box(screen, -114 + i * 12, 114, -8, 6, 2, 21, black)
  box(a, 0, -104, -5, 96, 109, 61, iron, 7)
  box(a, -115, -129, -5, 284, 102, 98, cream, 7)
  for (let x = 0; x < 3; x++) {
    cyl(a, -191 + 52 * x, -130, 45, 17, 12, black, 48, 'z')
    cyl(a, -191 + 52 * x, -130, 54, 13, 16, x === 0 ? paint : x === 1 ? steel : dark, 48, 'z')
  }
  cyl(a, -40, -130, 48, 31, 9, yellow, 42, 'z')
  cyl(a, -40, -130, 65, 21, 34, red, 48, 'z')
  cyl(a, -40, -130, 82, 27, 10, red, 48, 'z')
  cable(
    a,
    [
      [0, 0, -24],
      [66, -113, -78],
      [40, -292, -109],
      [-135, -279, -171],
      [-365, -250, -160],
    ],
    7,
  )
  batch(screen)
  batch(a)
  const c = t.image.getContext('2d')
  const text = (x, y, str, size = 19, color = '#b5c3cf') => {
    c.fillStyle = color
    c.font = '600 ' + size + 'px Arial'
    c.fillText(str, x, y)
  }
  let history = []
  return (q, points) => {
    if (points) history = points
    else history = [q]
    c.fillStyle = '#0c161f'
    c.fillRect(0, 0, 768, 488)
    c.fillStyle = '#273647'
    c.fillRect(0, 0, 768, 55)
    text(18, 36, 'ETSIE    /    ' + p.id + '    ' + tests[p.id][0].toUpperCase(), 23, '#f3f5f7')
    text(611, 36, q.t.toFixed(2) + ' s', 24, '#8fd4ff')
    text(20, 101, q.phase.toUpperCase(), 23, '#67daa8')
    text(20, 157, q.F.toFixed(2) + ' kN', 45, '#ff822f')
    text(20, 215, q.s.toFixed(3) + ' MPa', 29)
    text(20, 268, q.delta.toFixed(3) + ' mm', 29)
    text(20, 321, (q.eps * 1000).toFixed(3) + ' ‰', 29)
    text(20, 377, 'Máx.  ' + q.maxF.toFixed(2) + ' kN', 23, '#e1e8ed')
    text(20, 452, p.mat + '    /    ' + p.rate + ' ' + tests[p.id][4], 23)
    c.strokeStyle = '#354857'
    c.lineWidth = 1.5
    for (let k = 0; k <= 8; k++) {
      c.beginPath()
      c.moveTo(300, 106 + k * 36)
      c.lineTo(731, 106 + k * 36)
      c.moveTo(300 + k * 54, 106)
      c.lineTo(300 + k * 54, 394)
      c.stroke()
    }
    c.strokeStyle = '#ff852e'
    c.lineWidth = 4
    c.beginPath()
    for (let i = 0; i < history.length; i += Math.max(1, Math.floor(history.length / 512))) {
      const a = history[i]
      c.lineTo(300 + (431 * a.t) / Math.max(q.t, m.total), 394 - (270 * a.F) / m.peak)
    }
    c.stroke()
    text(300, 91, 'F (kN)', 18)
    text(693, 420, 't (s)', 18)
    t.needsUpdate = true
  }
}
