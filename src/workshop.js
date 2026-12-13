import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dimensions, isH } from './physics.js'
export const V = (...v) => new T.Vector3(...v)
export const rad = Math.PI / 180
export function random(seed = 37) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export function texture(name, count = 1) {
  const t = new T.TextureLoader().load(import.meta.env.BASE_URL + name + '.jpg')
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(count, count)
  t.anisotropy = 8
  if (name.includes('Diffuse')) t.colorSpace = T.SRGBColorSpace
  return t
}
export const mat = (color, metalness = 0, roughness = 0.65, extra = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extra })
const scratch = canvas(1024, 1024, (ctx, w, h) => {
  const r = random(),
    a = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    const v = r() * 28
    for (let x = 0; x < w; x++) {
      const i = 4 * (x + y * w)
      a.data[i] = a.data[i + 1] = a.data[i + 2] = 190 + v + r() * 45
      a.data[i + 3] = 255
    }
  }
  ctx.putImageData(a, 0, 0)
  for (let i = 0; i < 2700; i++) {
    const x = r() * w,
      y = r() * h,
      ang = r() * 6,
      l = 80 * r() ** 3
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l)
    ctx.lineWidth = r() * 1.7
    ctx.strokeStyle = 'rgba(20,15,12,' + r() * 0.34 + ')'
    ctx.stroke()
  }
})
const worn = texture('metal_plate_Rough', 2)
const machined = canvas(1024, 1024, (ctx, w, h) => {
  const r = random(73)
  ctx.fillStyle = '#b9b9b9'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < h; i++) {
    ctx.fillStyle = 'rgba(12,12,12,' + (0.03 + r() * 0.24) + ')'
    ctx.fillRect(0, i, w, 1)
  }
  for (let i = 0; i < 2200; i++) {
    ctx.beginPath()
    const x = r() * w,
      y = r() * h
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + r() * 31, y + r() * 18, x + r() ** 4 * 164, y + (r() - 0.5) * 53)
    ctx.strokeStyle = r() > 0.5 ? '#07050333' : '#ffffff65'
    ctx.lineWidth = r() * 2.2
    ctx.stroke()
  }
})
export const metal = (c, rough = 0.34) =>
  mat(c, 0.93, rough, { map: scratch, roughnessMap: worn, bumpMap: scratch, bumpScale: 0.047 })
export const chrome = metal(0xf7fbff, 0.29),
  iron = metal(0x696b70, 0.62),
  black = mat(0x16181a, 0.13, 0.6),
  steel = metal(0xb8c2c9, 0.48),
  brass = metal(0xe4b678, 0.48),
  dark = mat(0x2a3036, 0.48, 0.42, { bumpMap: worn, bumpScale: 0.076 }),
  paint = mat(0xff6419, 0.32, 0.4, { bumpMap: worn, bumpScale: 0.0765 }),
  cream = mat(0xd0d5d4, 0.28, 0.46),
  red = mat(0xed2814),
  yellow = mat(0xffb000),
  clear = mat(0x9dd4e0, 0.25, 0.18, {
    transparent: true,
    opacity: 0.023,
    depthWrite: false,
    side: T.DoubleSide,
  })
const spindle = mat(0xe4e4e6, 0.91, 0.39, {
  map: scratch,
  roughnessMap: machined,
  bumpMap: machined,
  bumpScale: 0.042,
})
const parker = mat(0x15191b, 0.63, 0.36, { map: machined })
const decals = new Map()
export function label(g, x, y, z, w, h, str, fg = '#eceeea', bg = '#191c1e', size = 0.63) {
  const key = [str, fg, bg, w / h, size].join()
  if (!decals.has(key)) {
    const tex = canvas(Math.round((128 * w) / h), 128, (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.fillStyle = fg
      c.font = 'bold ' + size * H + 'px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      if (str === '⚠') {
        c.beginPath()
        c.moveTo(W / 2, 4)
        c.lineTo(W - 6, H - 7)
        c.lineTo(6, H - 7)
        c.closePath()
        c.fillStyle = '#ffbb00'
        c.fill()
        c.strokeStyle = '#191919'
        c.lineWidth = 7
        c.stroke()
        c.fillStyle = '#151515'
        c.fillText('!', W / 2, H * 0.63)
      } else if (str === '///') {
        for (let i = -1; i < 12; i++) {
          c.beginPath()
          c.moveTo((i * W) / 10, 0)
          c.lineTo(((i + 0.5) * W) / 10, 0)
          c.lineTo(((i - 0.5) * W) / 10, H)
          c.lineTo(((i - 1) * W) / 10, H)
          c.fill()
        }
      } else c.fillText(str, W / 2, H * 0.535, W * 0.91)
    })
    decals.set(key, mat(0xffffff, 0.07, 0.45, { map: tex, transparent: bg === 'transparent' }))
  }
  return mesh(g, new T.PlaneGeometry(w, h), decals.get(key), x, y, z)
}
export function group(g, x = 0, y = 0, z = 0) {
  const a = new T.Group()
  a.position.set(x, y, z)
  g.add(a)
  return a
}
export function mesh(g, geo, m, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(geo, m)
  a.position.set(x, y, z)
  g.add(a)
  a.castShadow = !m.transparent
  a.receiveShadow = true
  return a
}
export const box = (g, x, y, z, w, h, d, m, r = 0) =>
  mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
export function cyl(g, x, y, z, r, h, m, n = 64, axis = 'y') {
  const a = mesh(g, new T.CylinderGeometry(r, r, h, n), m, x, y, z)
  if (axis === 'x') a.rotation.z = Math.PI / 2
  if (axis === 'z') a.rotation.x = Math.PI / 2
  return a
}
export function cable(g, points, r = 5, m = black) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => V(...a))), 42, r, 10, false), m)
}
const aoTex = canvas(256, 256, (c) => {
  const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  gr.addColorStop(0, '#000')
  gr.addColorStop(0.58, '#000c')
  gr.addColorStop(0.8, '#0005')
  gr.addColorStop(1, '#0000')
  c.fillStyle = gr
  c.fillRect(0, 0, 256, 256)
})
const ao = new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
export function contact(g, x, y, z, w, h) {
  const a = mesh(g, new T.PlaneGeometry(w, h), ao, x, y, z)
  a.rotation.x = -Math.PI / 2
  return a
}
export function batch(g) {
  const parts = new Map()
  for (const a of g.children) {
    if (!a.isMesh || a.material.transparent) continue
    if (!parts.has(a.material)) parts.set(a.material, [])
    parts.get(a.material).push(a)
  }
  for (const [m, arr] of parts) {
    if (arr.length < 2) continue
    const geo = mergeGeometries(
      arr.map((a) => {
        a.updateMatrix()
        const b = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry
        b.applyMatrix4(a.matrix)
        return b
      }),
    )
    for (const a of arr) {
      g.remove(a)
      a.geometry.dispose()
    }
    mesh(g, geo, m)
  }
  return g
}
export function dispose(g) {
  if (!g) return
  g.traverse((o) => {
    if (o.isMesh || o.isLine || o.isLineSegments) o.geometry.dispose()
    if (o.material?.userData.releaseMap) o.material.map.dispose()
    if (o.material?.userData.own) o.material.dispose()
  })
  g.removeFromParent()
}
function screw(g, x, y, z, r = 8, axis = 'z') {
  const dir = axis === 'y'
  cyl(g, x, y, z, r * 1.25, 2, black, 20, axis)
  cyl(g, x, y + (dir ? 2 : 0), z + (dir ? 0 : 2), r, 5, steel, 6, axis)
  cyl(g, x, y + (dir ? 5 : 0), z + (dir ? 0 : 5), r * 0.48, 1, black, 6, axis)
}
// Bastidor y circuito hidráulico
export function frame(g, p, low = false) {
  const h = dimensions(p)[1],
    bend = p.id === 'A02',
    universal = !isH(p),
    wide = p.id === 'H02'
  const w = wide ? 475 : universal ? 283 : 252,
    top = universal ? h + 335 : h + 204,
    H = top + 150
  const a = group(g),
    coat = universal ? cream : paint
  box(a, 0, -580, 0, 2 * w + 124, 576, 530, dark, 14)
  box(a, 0, -292, 0, 2 * w + 145, 32, 552, black, 6)
  box(a, 0, -205, 0, 2 * w + 140, 155, 550, coat, 12)
  box(a, 0, -125, 0, 2 * w + 120, 16, 522, iron, 4)
  box(a, 0, -553, 269, 2 * w + 40, 438, 12, black, 3)
  box(a, 0, -554, 279, 2 * w + 33, 431, 12, cream, 4)
  for (let i = 0; i < 9; i++) box(a, 0, -630 - i * 13, 286, 225, 6, 5, dark)
  label(a, 0, -426, 286, 250, 42, 'ETSIE   /   UPV', '#282b2d', '#d5d9d8')
  label(a, 0, -184, 276, 150, 30, bend ? 'BEND   400' : universal ? 'UTM   1000' : 'HPC  2000   kN')
  label(a, -w + 75, -189, 276, 56, 50, '⚠', 'black', 'transparent')
  for (const s of [-1, 1]) {
    for (const z of [-200, 200]) {
      cyl(a, w * s, -884, z, 45, 32, black, 20)
      screw(a, w * s, -116, z, 14, 'y')
    }
    if (!low) for (const y of [-150, -252]) screw(a, w * s, y, 276)
  }
  contact(a, 0, -898, 0, 2 * w + 1300, 1640)
  if (bend) {
    batch(a)
    return a
  }
  box(a, 0, top + 81, 0, 2 * w + 141, 162, 450, coat, 12)
  box(a, 0, top, 0, 2 * w + 107, 18, 410, dark, 4)
  box(a, 0, H + 14, 0, 2 * w + 116, 12, 430, iron, 4)
  label(a, 0, top + 81, 226, 240, 49, universal ? 'UTM  /  1000' : 'ETSIE    2000  kN')
  label(a, -w + 60, top + 79, 226, 68, 60, '⚠', 'black', 'transparent')
  cyl(a, 0, H + 76, 0, 116, 112, dark)
  cyl(a, 0, H + 140, 0, 128, 24, iron)
  for (const s of [-1, 1]) {
    const X = w * s
    cyl(a, X, top / 2 - 55, 0, 37, top + 125, chrome, low ? 20 : 72)
    for (const side of [0, 1]) {
      const Y = side ? top - 9 : -117,
        u = side ? -1 : 1
      cyl(a, X, Y + u * 5, 0, 62, 12, iron)
      cyl(a, X, Y + u * 18, 0, 51, 15, steel)
      cyl(a, X, Y + u * 29, 0, 46, 9, black)
      cyl(a, X, Y + u * 35, 0, 41, 3, steel)
      if (!low)
        for (let k = 0; k < 6; k++)
          screw(a, X + 54 * Math.cos(k * 1.047), Y + u * 12, 54 * Math.sin(k * 1.047), 5, 'y')
    }
    cyl(a, X, H + 38, 0, 53, 52, iron, 6)
    cyl(a, X, H + 68, 0, 37, 13, chrome)
    for (const y of [top + 25, top + 134]) screw(a, X, y, 225, 10)
    // Perfiles traseros que sostienen la protección lateral
    box(a, X, -58 + top / 2, -195, 24, top + 117, 24, dark, 2)
    box(a, X, -58 + top / 2, -108, 4, top + 112, 168, clear)
    if (low) continue
    for (let j = 0; j < 2; j++) {
      const z = -55 - j * 34
      cable(
        a,
        [
          [X * 0.34, H + 80, z],
          [X * 1.23, H + 100, z],
          [X * 1.3, top - 5, z],
          [X * 1.25, top * 0.55, z],
          [X * 1.32, -10, z],
          [X * 1.23, -160, z],
          [X, -208, z],
        ],
        7 - j * 2,
      )
      cyl(a, X * 1.24, top - 24, z, 11, 26, brass, 6)
    }
  }
  batch(a)
  return a
}
export function apparatus(g, p, mt) {
  const { id, d, free, span, spacing, plate } = p,
    [x, y, z] = dimensions(p),
    lower = group(g),
    upper = group(g),
    tool = group(g),
    sensor = group(g),
    guard = group(g),
    acc = group(g)
  const flex = id === 'H02',
    split = id === 'H03',
    w = flex ? 475 : isH(p) ? 252 : 283
  const offset = split && mt.fixture ? 6 : 0
  if (id === 'A02') {
    box(lower, 0, -64, -35, 668, 110, 66, iron, 8)
    box(lower, 0, 86, -86, 663, 388, 36, dark, 10)
    for (const sign of [-1, 1]) {
      for (const Y of [-80, 249]) screw(lower, sign * 305, Y, -66, 12)
      for (let j = 0; j < 4; j++) box(lower, sign * 250, 225 - j * 19, -66, 97, 5, 2, black)
    }
    for (let j = 0; j < 36; j++) {
      let t = (j * Math.PI) / 18
      const x = 156 * Math.sin(t),
        y = p.mandrel / 2 + d / 2 + 156 * Math.cos(t)
      box(lower, x, y, -27, 3, j % 3 ? 11 : 20, 4, black).rotation.z = -t
      if (j % 3 === 0)
        cyl(lower, 132 * Math.sin(t), p.mandrel / 2 + d / 2 + 132 * Math.cos(t), -27, 9, 9, iron, 28, 'z')
    }
    label(lower, 248, 112, -64, 51, 43, '⚠', 'black', 'transparent')
    label(lower, -230, 111, -65, 133, 26, 'BEND   400')
    cyl(lower, 0, p.mandrel / 2 + d / 2, -48, 177, 40, steel, 90, 'z')
    if (mt.fixture) {
      cyl(lower, 0, p.mandrel / 2 + d / 2, 0, p.mandrel / 2, 74, chrome, 90, 'z')
      screw(lower, 0, p.mandrel / 2 + d / 2, 38, 10)
    }
    const R = (p.mandrel + d) / 2
    for (let j = 0; j < 2; j++) {
      const X = -100 - j * 125
      cyl(lower, X, (j ? 1 : -1) * (26 + d / 2), -10, 26, 80, steel, 48, 'z')
      screw(lower, X, (j ? 1 : -1) * (26 + d / 2), 31)
    }
    tool.position.y = R
    box(tool, 0, -R / 2 - 23, -24, 42, R + 110, 12, paint, 5)
    cyl(tool, 0, -R - d / 2 - 28, -5, 28, 69, chrome, 48, 'z')
    screw(tool, 0, -R - d / 2 - 28, 30, 10)
  } else if (isH(p)) {
    cyl(lower, 0, -105, 0, 192, 24, dark, 96)
    cyl(lower, 0, -85, 0, 177, 22, steel, 96)
    if (!flex) cyl(lower, 0, -47, 0, 142, 58, parker, 96)
    for (let j = 0; j < 12; j++) {
      const u = (j * Math.PI) / 6
      screw(lower, 160 * Math.sin(u), -73, 160 * Math.cos(u), 7, 'y')
    }
    cyl(lower, 0, -72, 0, 150, 4, iron, 96)
    if (!flex) cyl(lower, 0, -24, 0, 143, 5, spindle, 96)
    if (!flex) cyl(lower, 0, -21, 0, 139, 3, black, 96)
    cyl(lower, 0, -115, 0, 193, 3, steel, 96)
    if (!flex) for (let i = 0; i < 4; i++) cyl(lower, 0, -65 + i * 10, 0, 143, 3, iron, 96)
    for (const s of [-1, 1]) {
      cyl(lower, 154 * s, -73, 0, 12, 15, steel, 6)
      if (!flex) {
        cable(
          lower,
          [
            [s * 129, -52, 0],
            [s * 184, -50, -15],
            [s * 198, -80, -88],
            [s * 180, -110, -187],
            [s * 180, -150, -200],
          ],
          6,
        )
        cyl(lower, s * 143, -52, 0, 12, 21, brass, 6, 'x')
      }
    }
    cyl(upper, 0, 148, 0, 130, 130, iron, 96)
    cyl(upper, 0, 90, 0, 144, 26, dark, 96)
    cyl(upper, 0, 74, 0, 119, 8, steel, 96)
    cyl(upper, 0, 48, 0, 90, 48, spindle, 96)
    cyl(upper, 0, 27, 0, 106, 13, iron, 96)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      cyl(upper, 131 * Math.cos(a), 72, 131 * Math.sin(a), 8, 12, steel, 6)
    }
    // Conector de la célula de carga, latiguillo y cable del transductor
    for (const sign of [-1, 1]) {
      const X = sign * 141
      cyl(upper, X, 90, 0, 12, 22, brass, 6, 'x')
      cyl(upper, X + sign * 13, 90, 0, 8, 19, steel, 28, 'x')
      for (let j = 0; j < 5; j++) cyl(upper, X + sign * (19 + 2 * j), 90, 0, 8 - j * 0.55, 1.3, black, 24, 'x')
      cable(
        upper,
        [
          [sign * 164, 90, 0],
          [sign * 182, 88, 0],
          [sign * 200, 47, -52],
          [sign * 209, 114, -118],
          [sign * 224, 198, -140],
        ],
        4.6,
      )
      for (const z of [-1, 1]) screw(upper, sign * 83, 146, z * 100, 7)
    }
    for (let i = 0; i < 4; i++) cyl(upper, 0, 105 + i * 8, 0, 130.3, 1.5, parker, 96)
    cyl(upper, 0, 105, 0, 133, 4, steel, 96)
    cyl(upper, 0, 77, 0, 145, 3, spindle, 96)
    cyl(upper, 0, 72, 0, 118, 4, black, 96)
    cyl(upper, 0, 29, 0, 108, 3, spindle, 96)
    cyl(upper, 0, 33, 0, 98, 4, black, 96)
    for (let i = 0; i < 4; i++) cyl(upper, 0, 35 + i * 2, 0, 91, 1, iron, 96)
    box(upper, 0, 90, 143, 93, 22, 5, iron, 1)
    label(upper, 0, 90, 146, 78, 18, 'LC  •  2000 kN', '#e4e8e9', '#101419', 0.54)
    for (const x of [-43, 43]) screw(upper, x, 90, 146, 2.1)
    label(upper, 70, 89, 128, 26, 23, '⚠', '#212325', 'transparent').rotation.y = 0.49
    if (flex) {
      box(lower, 0, -53, 0, 2 * w - 80, 46, 342, steel, 4)
      box(upper, 0, 45, 0, Math.max(260, spacing + 130), 45, 246, steel, 4)
      for (let k = -300; k <= 300; k += 10) box(lower, k, -42, 171.4, 1, k % 50 === 0 ? 18 : 8, 1, black)
      if (mt.fixture) {
        for (const [a, i, Y] of [
          [lower, span, -1],
          [upper, spacing, 1],
        ]) {
          for (const j of i ? [-1, 1] : [0]) {
            const X = (j * i) / 2
            cyl(a, X, 15 * Y, 0, 15, p.b + 48, chrome, 48, 'z')
            for (const s of [-1, 1]) {
              box(a, X, 24 * Y, s * (p.b / 2 + 12), 52, 28, 20, iron, 3)
              if (s > 0) screw(a, X, 19 * Y, s * (p.b / 2 + 23), 8)
            }
          }
        }
      }
    } else {
      for (const [a, u] of [
        [lower, -1],
        [upper, 1],
      ]) {
        if (!mt.fixture && !split) continue
        const R = plate / 2
        cyl(a, 0, (10 + offset) * u, 0, R, 20, spindle, 128)
        cyl(a, 0, (1.5 + offset) * u, 0, R - 1, 3, chrome, 128)
        cyl(a, 0, (17 + offset) * u, 0, R + 0.3, 1.6, black, 128)
        for (let i = 0; i < 5; i++) cyl(a, 0, (3 + i * 2.7 + offset) * u, 0, R + 0.15, 0.44, iron, 128)
        for (const s of [-1, 1]) {
          const phi = s * 0.78
          const obj = cyl(a, R * Math.sin(phi), u * (10 + offset), R * Math.cos(phi), 4, 2, black, 16, 'z')
          obj.rotation.order = 'YXZ'
          obj.rotation.y = phi
        }
        if (split && mt.fixture) box(a, 0, 3 * u, 0, 16, 6, z, matWood, 1)
        if (u === -1 && !split) {
          for (let r = 40; r < R - 4; r += 10) {
            const ring = mesh(a, new T.RingGeometry(r, r + 0.5, 96), iron, 0, 0.12, 0)
            ring.rotation.x = -Math.PI / 2
          }
        }
      }
    }
    if (!flex) contact(lower, p.eccentric, 0.33, 0, 1.65 * x, 1.55 * z)
  } else {
    for (const [a, u] of [
      [lower, -1],
      [upper, 1],
    ]) {
      const pin =
        id === 'A01' &&
        ((!p.support.startsWith('Empotrado') && u < 0) || (!p.support.endsWith('Empotrado') && u > 0))
      cyl(a, 0, u * 220, 0, 72, 240, chrome)
      cyl(a, 0, u * 133, 0, 112, 55, dark)
      cyl(a, 0, u * 104, 0, 107, 9, steel)
      if (!mt.fixture) continue
      box(a, 0, u * 59, -44, 172, 99, 66, iron, 6)
      for (const s of [-1, 1]) {
        box(a, s * 60, u * 55, 0, 57, 109, 128, dark, 6)
        box(a, s * 60, u * 95, 0, 58, 8, 131, steel, 1)
        cyl(a, s * 94, u * 61, 0, 13, 22, brass, 6, 'x')
        cable(
          a,
          [
            [s * 100, u * 61, 0],
            [s * 136, u * 62, 0],
            [s * 169, u * 125, -34],
            [s * 160, u * 183, -94],
            [s * 89, u * 221, -78],
            [s * 51, u * 212, -22],
          ],
          6,
        )
        screw(a, s * 60, u * 75, 65, 8)
        label(a, s * 60, u * 16, 65, 39, 10, '///', '#efae1a', '#1a1b1b')
        box(a, s * (d / 2 + 11 + (mt.clamped ? 0 : 18)), u * 38, 4, 22, 76, 60, steel, 2)
        for (let j = 0; j < 6; j++)
          box(a, s * (d / 2 + 10 + (mt.clamped ? 0 : 18)), u * (10 + j * 10), 35, 18, 1, 1, iron)
        screw(a, s * 61, u * 39, 65, 10)
      }
      if (pin) cyl(a, 0, u * 64, 63, 22, 16, chrome, 44, 'z')
    }
    if (id === 'A03' && mt.sensor) {
      box(sensor, -79, 0, 0, 36, 118, 36, dark, 4)
      box(sensor, -79, 0, 18, 31, 86, 6, steel, 1)
      label(sensor, -79, 16, 22, 29, 11, 'L₀', '#fff', '#232529')
      label(sensor, -79, -12, 22, 26, 8, '100 mm', '#303335', '#ede9de')
      for (const k of [-1, 1]) screw(sensor, -79, k * 48, 19, 5)
      label(sensor, -79, 0, 19, 30, 15, 'ε')
      for (const j of [-1, 1]) box(sensor, -40, j * 49, 0, 81, 5, 10, chrome)
      cable(
        sensor,
        [
          [-88, -42, -4],
          [-109, -134, -26],
          [-185, -free * 0.35 - 55, -121],
          [-266, -free * 0.55 - 145, -85],
        ],
        3,
      )
    }
  }
  if (id !== 'A02') {
    guard.position.set(-w - 24, -114, 213)
    box(guard, w + 24, (y + 268) / 2, 0, w * 2 + 48, y + 268, 4, clear)
    for (const X of [0, w * 2 + 48]) {
      box(guard, X, (y + 268) / 2, 0, 8, y + 268, 10, iron, 2)
      for (const Y of [56, y + 208]) box(guard, X, Y, 0, 18, 48, 18, dark, 3)
    }
    box(guard, w * 2 + 48, y / 2 + 114, 15, 14, 97, 28, black, 5)
    label(guard, 37, 38, 3, 60, 52, '⚠', 'black', 'transparent')
    label(guard, w * 2 - 42, 20, 3, 111, 12, '///', '#efac07', '#131619')
  } else {
    box(guard, 0, 96, 92, 662, 394, 6, clear)
    box(guard, 335, 96, 92, 10, 398, 10, dark)
  }
  if (id !== 'A02') guard.rotation.y = mt.guard ? 0 : 1.75
  else guard.visible = mt.guard
  if (id === 'H01' || id === 'H03') {
    const X = split ? 220 : 197
    box(acc, X, -107, 55, 30, 20, 36, black, 3)
    cyl(acc, X, -107, 44, 19, 40, steel, 32)
    cyl(acc, X, -5, 44, 6, 171, chrome, 32)
    cyl(acc, X, -75, 44, 11, 45, iron, 32)
    cyl(acc, X, 48, 44, 11, 90, steel, 32)
    cyl(acc, X, 90, 44, 12, 9, black, 32)
    cyl(acc, X, 100, 44, 8, 15, brass, 6)
    box(acc, X, 38, 53, 25, 48, 13, dark, 2)
    label(acc, X, 42, 60, 21, 24, 'V', '#fff', '#ac3614')
    label(acc, X, 24, 60, 22, 8, 'LVDT', '#181b20', '#d2d3d5')
    cable(
      acc,
      [
        [X, 105, 44],
        [X, 131, 44],
        [X + 30, 144, 44],
        [X + 52, 107, 47],
        [X + 51, -33, 45],
        [X + 52, -86, 51],
        [X + 67, -120, 48],
      ],
      3,
    )
    box(acc, X, 8, 26, 25, 12, 52, iron, 2)
    box(acc, X, 8, 0, 44, 12, 22, steel, 2)
    screw(acc, X, 8, 60, 4)
  }
  if (id !== 'A02') {
    box(acc, -w - 28, y / 2, -76, 14, y + 260, 21, steel)
    for (let i = 0; i < y + 225; i += 5) box(acc, -w - 28, -113 + i, -65, i % 25 === 0 ? 11 : 5, 1, 1, black)
  }
  for (const a of [lower, upper, tool, sensor, acc, guard]) batch(a)
  return {
    upper,
    lower,
    guard,
    sensor,
    update(a, amp) {
      upper.position.y =
        y + (isH(p) ? (1 - a.contact) * 18 : 0) + (id === 'A03' ? 1 : -1) * a.delta * amp * (flex ? 0.68 : 1)
      tool.rotation.z = a.angle * rad
      sensor.position.y = free * 0.43 + a.delta * 0.43
      sensor.scale.y = 1 + (id === 'A03' ? a.eps : 0)
      if (id === 'A01' && p.support.endsWith('Libre')) upper.position.x = a.lateral * amp
    },
  }
}
const matWood = mat(0xcaa776)
export function room(scene) {
  const g = group(scene),
    ground = mat(0x979fa2, 0.06, 0.42, {
      map: texture('concrete_floor_02_Diffuse', 6),
      roughnessMap: texture('concrete_floor_02_Rough', 6),
    })
  box(g, 0, -919, 0, 12200, 38, 9000, ground)
  for (let i = -2; i < 3; i++) box(g, i * 1800, -899, 0, 4, 0.5, 8900, dark)
  for (let i = -1; i < 2; i++) box(g, i * 1900, -898, 0, 46, 1, 2050, yellow)
  for (const s of [-1, 1]) {
    const X = s * 1470,
      Z = -1780
    box(g, X, 13, Z, 1870, 58, 672, cream, 5)
    box(g, X, -22, Z, 1860, 22, 670, iron)
    for (let k of [-1, 1]) for (let u of [-1, 1]) box(g, X + k * 902, -460, Z + u * 299, 47, 880, 47, dark)
    for (let i = 0; i < 9; i++) {
      const x = X + s * (i % 3) * 130,
        z = Z - 155 + Math.floor(i / 3) * 130
      cyl(g, x, 142, z, 50, 200, cream, 16)
    }
    const mx = X - 560 * s
    box(g, mx, 56, Z, 277, 28, 210, black)
    box(g, mx, 160, Z, 45, 210, 48, iron)
    box(g, mx, 313, Z, 495, 301, 40, black, 9)
    box(g, mx, 313, Z + 22, 466, 268, 7, dark)
    for (let j = 0; j < 14; j++)
      box(g, mx - 157, 420 - j * 16, Z + 27, 62 + ((j * 39) % 71), 4, 1, j === 3 ? paint : steel)
    box(g, mx, 52, Z + 205, 354, 20, 118, black)
    for (let j = 0; j < 5; j++) box(g, mx, 65, Z + 175 + j * 17, 329, 5, 11, iron)
    box(g, X + s * 693, -451, Z, 408, 851, 600, cream)
    for (let j = 0; j < 5; j++) {
      box(g, X + s * 693, -122 - j * 162, Z + 302, 387, 152, 22, iron)
      box(g, X + s * 693, -90 - j * 162, Z + 320, 126, 11, 24, chrome)
    }
  }
  for (const x of [-3270, 3280]) {
    for (const y of [-801, -419, -37, 345, 727]) {
      box(g, x, y, 2057, 2350, 39, 520, steel)
      for (let k = 0; k < 11; k++) box(g, x - 896 + k * 173, y + 95, 1952, 150, 150, 150, cream)
    }
    for (const a of [-1, 1])
      for (const s of [-1, 1]) box(g, x + 1160 * a, -25, 2057 + s * 246, 42, 1750, 42, paint)
  }
  batch(g)
}
