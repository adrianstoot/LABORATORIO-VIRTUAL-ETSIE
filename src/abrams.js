import * as T from 'three'
import {
  V,
  rad,
  random,
  canvas,
  texture,
  mesh,
  group,
  mat,
  metal,
  chrome,
  black,
  dark,
  paint,
  cream,
  brass,
  yellow,
  steel,
  iron,
  box,
  cyl,
  cable,
  contact,
  batch,
  label,
} from './workshop.js'
import { clamp } from './physics.js'
const grit = texture('gravel_embedded_concrete_Diffuse'),
  gritN = texture('gravel_embedded_concrete_nor_gl')
const wear = texture('metal_plate_Rough', 2)
const galvanized = mat(0xa6a6a2, 0.89, 0.54, { roughnessMap: wear, bumpMap: wear, bumpScale: 0.064 })
const wet = mat(0x999992, 0.055, 0.47, {
  map: grit,
  normalMap: gritN,
  normalScale: new T.Vector2(0.56, 0.56),
  roughnessMap: wear,
  side: T.DoubleSide,
})
const mud = mat(0x5d5a56, 0.02, 0.36, {
  roughnessMap: wear,
  normalMap: gritN,
  normalScale: new T.Vector2(0.6, 0.6),
})
const worn = mat(0x696b6b, 0.8, 0.39, { map: patinaBase(), bumpMap: wear, bumpScale: 0.023 })
function patinaBase() {
  return canvas(1024, 1024, (c, w, h) => {
    const r = random(123)
    c.fillStyle = '#f9f8f6'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) {
      const x = w * r(),
        y = h * r()
      c.strokeStyle = 'rgba(25,23,21,' + r() ** 3 * 0.4 + ')'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() ** 3 * 232, y + 54 * (r() - 0.5))
      c.stroke()
    }
  })
}
const enamel = mat(0xf5ae13, 0.12, 0.43)
const patina = canvas(1024, 1024, (ctx, w, h) => {
  const r = random(803)
  ctx.fillStyle = '#eeeeed'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 6400; i++) {
    const x = w * r(),
      y = h * r()
    ctx.fillStyle = 'rgba(35,31,24,' + r() * 0.32 + ')'
    if (i % 2) {
      ctx.beginPath()
      ctx.ellipse(x, y, 1 + r() * 2, r() ** 3 * 95, 0.12 * (r() - 0.5), 0, Math.PI * 2)
      ctx.fill()
    } else ctx.fillRect(x, y, r() * 2, r() * 7)
  }
  for (let i = 0; i < 310; i++) {
    const x = r() * w,
      y = r() ** 5 * 48 + (r() > 0.5 ? 0 : 990)
    ctx.fillStyle = 'rgba(47,44,41,' + r() * 0.65 + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, 2 + r() * 13, 2 + r() * 10, r(), 0, Math.PI * 2)
    ctx.fill()
  }
})
const shellMat = galvanized.clone()
shellMat.map = patina
shellMat.side = T.DoubleSide
const marks = canvas(128, 2048, (c, w, h) => {
  c.fillStyle = '#ecba37'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j <= 300; j++) {
    const y = h - (j * h) / 300
    c.fillStyle = j % 100 === 0 ? '#ab230d' : '#17191b'
    c.fillRect(0, y, j % 10 === 0 ? 47 : j % 5 === 0 ? 33 : 19, j % 10 === 0 ? 4 : 2)
    if (j % 10 === 0) {
      c.font = 'bold 34px Arial'
      c.fillText(String(j / 10), 53, y + 11)
    }
  }
})
const ruler = mat(0xffffff, 0.07, 0.45, { map: marks })
function ring(g, y, r, t, m) {
  const o = mesh(g, new T.TorusGeometry(r, t, 10, 112), m, 0, y, 0)
  o.rotation.x = -Math.PI / 2
  return o
}
function stand(g) {
  const a = group(g)
  box(a, 0, -13, -10, 1050, 18, 692, steel, 9)
  box(a, 0, -38, -10, 1030, 40, 687, dark, 8)
  box(a, 0, -60, -10, 1010, 10, 671, paint, 4)
  for (const i of [-1, 1])
    for (const k of [-1, 1]) {
      box(a, i * 468, -478, k * 270, 49, 843, 54, dark, 5)
      cyl(a, i * 468, -888, k * 270, 47, 24, black)
      cyl(a, i * 485, -4.8, k * 301, 11, 7, iron, 6)
    }
  box(a, 0, -3, 0, 842, 6, 592, worn, 2)
  box(a, 0, -24, 334, 338, 39, 4, iron, 2)
  label(a, 0, -23, 337, 311, 29, 'ETSIE    /    HORMIGÓN  FRESCO', '#eef1ef', '#171b20')
  for (let j = -400; j <= 400; j += 10) box(a, j, 0.23, 277, 1, 0.4, j % 50 === 0 ? 18 : 8, black)
  for (const sign of [-1, 1]) {
    box(a, sign * 424, -1, 0, 8, 7, 480, chrome)
    cable(
      a,
      [
        [sign * 400, 0, 75],
        [sign * 411, 16, 75],
        [sign * 445, 20, 68],
        [sign * 445, 20, -68],
        [sign * 411, 16, -75],
        [sign * 400, 0, -75],
      ],
      6,
      chrome,
    )
    for (const u of [-1, 1]) cyl(a, sign * 389, 1, u * 265, 11, 3, steel, 6)
  }
  for (const v of [-1, 1]) box(a, 0, -706, v * 270, 927, 52, 48, dark, 4)
  contact(a, 0, -898, 0, 1920, 1660)
  batch(a)
}
function mold(parent, section) {
  const g = group(parent),
    len = section ? Math.PI * 1.35 : 2 * Math.PI,
    start = section ? 0.98 : 0
  for (const [k, m] of [
    [1.8, shellMat],
    [0, iron],
  ]) {
    const geo = new T.CylinderGeometry(50 + k, 100 + k, 300, 128, 1, true, start, len)
    if (!k) geo.scale(-1, 1, 1)
    mesh(g, geo, m, 0, 150, 0)
  }
  for (const [y, r] of [
    [2.8, 102],
    [297.5, 52],
  ]) {
    ring(g, y, r, 2.7, chrome)
    ring(g, y === 2.8 ? 7 : 294, r - 0.2, 1.3, iron)
  }
  box(g, 0, 162, -76, 4, 270, 5, steel).rotation.x = 0.165
  for (const s of [-1, 1]) {
    const foot = group(g)
    foot.rotation.y = s > 0.1 ? 1.57 : 4.71
    box(foot, 0, 2.2, 137, 68, 4.4, 78, galvanized, 2)
    for (let n = 0; n < 6; n++) box(foot, 0, 5, 119 + 9 * n, 60, 2, 2, steel, 1)
    box(foot, 0, 17, 100, 54, 30, 4, iron, 2).rotation.x = -0.165
    for (const X of [-19, 19]) cyl(foot, X, 17, 103, 4, 6, steel, 6, 'z')
    cable(
      foot,
      [
        [0, 122, 81],
        [0, 114, 106],
        [0, 120, 120],
        [0, 141, 121],
        [0, 194, 112],
        [0, 211, 98],
        [0, 210, 82],
        [0, 202, 67],
      ],
      5,
      chrome,
    )
    for (const [h, r] of [
      [122, 82],
      [202, 68],
    ]) {
      box(foot, 0, h, r, 27, 34, 4, galvanized, 2).rotation.x = -0.165
      cyl(foot, 0, h, r + 1, 9, 7, iron, 30, 'z')
    }
    batch(foot)
  }
  if (!section) {
    const plaque = group(g, 0, 181, 73)
    plaque.rotation.x = -0.165
    box(plaque, 0, 0, 0, 65, 41, 3, black, 1.4)
    label(plaque, 0, 6, 1.6, 58, 18, 'ETSIE   /   UPV', '#fff', '#282c2f', 0.58)
    label(plaque, 0, -9, 1.6, 58, 11, 'H04   ·   300 mm', '#15181d', '#fe7625', 0.67)
    for (const s of [-1, 1]) for (const y of [-17, 17]) cyl(plaque, s * 29, y, 1, 1.5, 2, steel, 8, 'z')
    batch(plaque)
  }
  return batch(g)
}
function mixture(parent, p, section) {
  const n = 104,
    rows = 46,
    crown = 17,
    geom = new T.BufferGeometry(),
    pts = [],
    idx = [],
    uv = []
  const rnd = random(Math.round(p.water * 1306 + p.agg * 257 + p.yieldPa))
  const rough = (p.agg / 20) ** 0.48 * (1.1 - 0.16 * p.additive)
  for (let j = 0; j <= rows + crown; j++) {
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        a = (i / n) * Math.PI * 2,
        t = Math.min(j / rows, 1),
        u = Math.max(0, (j - rows) / crown)
      const x = Math.sin(a),
        z = Math.cos(a)
      const noise = rough * (rnd() - 0.5) * 3
      pts.push({ t, u, x, z, a, noise: i === n ? pts[k - n].noise : noise })
      uv.push((i / n) * 2, (j / rows) * 1.5)
      if (j < rows + crown && i < n) idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
    }
  }
  const pos = new T.Float32BufferAttribute(new Float32Array(pts.length * 3), 3)
  geom.setIndex(idx)
  geom.setAttribute('position', pos)
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mix = mesh(parent, geom, wet)
  mix.frustumCulled = false
  const aggregate = new T.InstancedMesh(new T.DodecahedronGeometry(1), mud, 580),
    pebbles = []
  aggregate.castShadow = true
  aggregate.frustumCulled = false
  parent.add(aggregate)
  const aux = new T.Object3D()
  for (let i = 0; i < 580; i++) {
    const k = Math.floor((i < 365 ? rows * rnd() : rows + crown * rnd()) * (n + 1))
    const s = (1.01 + 5.8 * rnd() ** 2) * rough
    pebbles.push({ k, s, spin: rnd() * 6.28 })
    aggregate.setColorAt(i, new T.Color().setScalar(0.4 + 0.97 * rnd()))
  }
  const shade = contact(parent, 0, 0.4, 0, 313, 313)
  return (q, m) => {
    const { fill: H, delta: drop } = q
    mix.visible = aggregate.visible = H > 0.3
    const d = drop / 300
    // Escalado radial de área para conservar el volumen del tronco cuando baja la altura.
    let I = 0
    function profile(t) {
      const s = 100 - 50 * t + d * (40 * Math.exp(-t * 6) - 21 * t * t + 13 * Math.sin(t * 3))
      return s
    }
    for (let j = 0; j < rows; j++) {
      const a = profile(j / rows),
        b = profile((j + 1) / rows)
      I += (a * a + a * b + b * b) / (rows * 3)
    }
    const scale = q.lift ? Math.sqrt((300 * 17500) / 3 / (H * I)) : 1
    shade.scale.setScalar(Math.max(1, scale * (1 + 0.37 * d)))
    let maxH = H
    for (let k = 0; k < pts.length; k++) {
      const { x, z, t, u, a, noise } = pts[k]
      let y = H * t
      const rim = q.lift ? profile(t) * scale : 100 - Math.min(300, y) / 6
      const jitter = rough * (Math.sin(a * 7 + t * 16) + Math.sin(a * 3 + 9 * t) * 0.63 + noise)
      const release = q.lift ? clamp((q.lift * 335 - y + 10) / 34) : 0
      const spread = release * (m.trueSlump ? 0 : Math.min(d * 130, 71))
      const R =
        (rim +
          release * (jitter * 1.52 + 5 * d * Math.sin(a * 5 + 4 * t) + 3 * d * Math.sin(a * 2.0 + 9 * t))) *
        (1 - u)
      if (u > 0) y -= u * (1 - u) * Math.abs(noise) * 4
      if (u > 0 && q.step === 'tamp') y -= Math.sin(q.strokes * Math.PI) ** 2 * (1 - u) * 4
      if (u > 0 && q.step === 'fill') y += Math.sin(u * 1.57) * 6 * clamp(H / 20)
      if (release) y -= Math.abs(jitter) * u * (1 - u) * 4 + drop * 0.13 * (1 - u) ** 4 * t ** 9
      y -= spread * t * t * (1 + x * 0.6) * 0.14
      const X = x * R + spread * t ** 2
      pos.setXYZ(k, X, Math.max(0, y), z * R)
    }
    pos.needsUpdate = true
    geom.computeVertexNormals()
    for (let i = 0; i < pebbles.length; i++) {
      const { k, s, spin } = pebbles[i],
        v = pts[k]
      const y = pos.getY(k),
        w = v.u ? 1 : clamp((q.lift * 335 - y) / 19)
      aux.position.set(
        pos.getX(k) - v.x * s * 0.21,
        Math.max(0.5 * s, y - 0.7 * s),
        pos.getZ(k) - v.z * s * 0.21,
      )
      aux.scale.set(s, 0.68 * s, 0.83 * s).multiplyScalar(w * clamp(H / 15))
      aux.rotation.set(spin * 0.36, spin, spin * 0.74)
      aux.updateMatrix()
      aggregate.setMatrixAt(i, aux.matrix)
    }
    aggregate.instanceMatrix.needsUpdate = true
  }
}
function scoop(parent) {
  const a = group(parent)
  const metal = galvanized.clone()
  metal.side = T.DoubleSide
  metal.userData.own = true
  const tray = mesh(
    a,
    new T.CylinderGeometry(59, 42, 224, 40, 1, true, Math.PI / 2, Math.PI),
    metal,
    115,
    44,
    0,
  )
  tray.rotation.order = 'ZXY'
  tray.rotation.z = -Math.PI / 2
  tray.rotation.y = Math.PI / 2
  box(a, 116, 1, 0, 230, 4, 81, galvanized, 2)
  for (const s of [-1, 1]) box(a, 116, 24, s * 42, 230, 49, 3, galvanized, 1)
  box(a, 231, 32, 0, 4, 64, 88, steel, 2)
  cyl(a, 257, 38, 0, 14, 54, chrome, 32, 'x')
  cyl(a, 343, 38, 0, 20, 140, dark, 32, 'x')
  for (let i = 0; i < 18; i++) cyl(a, 297 + i * 6, 38, 0, 21, 2, iron, 24, 'x')
  const mix = box(a, 116, 30, 0, 226, 53, 79, wet, 12)
  const flow = mesh(parent, new T.CylinderGeometry(31, 20, 1, 28, 44, true), wet)
  const pos = flow.geometry.attributes.position,
    arr = pos.array.slice()
  flow.frustumCulled = false
  return (q) => {
    a.visible = q.step === 'fill'
    flow.visible = a.visible && q.u > 0 && q.u < 1
    if (!a.visible) return
    a.rotation.z = (0.1 + 0.77 * Math.sin(Math.PI * q.f)) * 1.18
    a.position.set(
      13 + 470 * (1 - clamp(Math.min(q.f, 1 - q.f) / 0.12)),
      337 + 74 * (1 - Math.sin(q.f * Math.PI)),
      0,
    )
    mix.scale.y = 1 - q.u
    mix.position.y = 3 + 26 * (1 - q.u)
    if (!flow.visible) return
    for (let i = 0; i < pos.count; i++) {
      const x = arr[3 * i],
        z = arr[3 * i + 2],
        f = arr[3 * i + 1] + 0.5
      const w =
        clamp(Math.sin(q.u * Math.PI) * 4) *
        (0.95 + 0.17 * Math.sin(f * 25 + q.t * 13) + 0.09 * Math.sin(x * 92 + z * 13 + q.t * 18))
      pos.setXYZ(
        i,
        x * w + Math.sin(f * 15 + q.t * 19) * 3 - 3,
        q.fill * 0.95 + (a.position.y + 7 - q.fill * 0.95) * f,
        z * w,
      )
    }
    pos.needsUpdate = true
    flow.geometry.computeVertexNormals()
  }
}
export function abrams(g, p, m, style, mt) {
  stand(g)
  const cone = mold(g, style.view === 'Sección')
  const rod = group(g),
    scale = group(g),
    mortar = mixture(g, p, style.view === 'Sección'),
    pour = scoop(g)
  cyl(rod, 0, 300, 0, 8, 584, chrome, 32)
  for (const y of [8, 592]) mesh(rod, new T.SphereGeometry(8, 24, 12), steel, 0, y, 0)
  for (let i = 1; i < 12; i++) cyl(rod, 0, i * 50, 0, 8.06, 1.4, iron, 32)
  box(scale, 0, 156, 0, 30, 312, 4, steel, 1)
  mesh(scale, new T.PlaneGeometry(28, 300), ruler, 0, 150, 2.1)
  box(scale, 0, 2, 0, 50, 4, 26, iron, 1)
  const pointer = group(scale)
  box(pointer, 0, 0, 4, 37, 3, 6, paint)
  box(pointer, -89, 1, -7, 179, 2, 11, steel)
  box(pointer, -175, 1, -7, 16, 2, 11, paint)
  const baseAO = contact(g, 0, 0.5, 0, 342, 342)
  const guide = group(g)
  for (const x of [-276, 276]) box(guide, x, 2, 222, 25, 4, 41, black, 1)
  batch(rod)
  batch(scale)
  batch(guide)
  batch(pointer)
  const dampMat = mat(0x8c9599, 0.66, 0.17, {
    map: wear,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    side: T.DoubleSide,
  })
  dampMat.userData.own = true
  if (p.damp) {
    const rnd = random(5431)
    const drops = new T.InstancedMesh(new T.SphereGeometry(1, 8, 4), dampMat, 190)
    const aux = new T.Object3D()
    for (let i = 0; i < 190; i++) {
      const r = 1 + rnd() ** 3 * 5
      aux.position.set((rnd() - 0.5) * 732, 0.11, (rnd() - 0.5) * 501)
      aux.scale.set(r, 0.46, r * 0.85)
      aux.updateMatrix()
      drops.setMatrixAt(i, aux.matrix)
    }
    g.add(drops)
  }
  return (q) => {
    const { step, f, u, layer, strokes } = q
    cone.visible = mt.fixture
    const rest = step === 'rest' ? f : step === 'measure' ? 1 : 0
    const move = clamp(rest * 2.35)
    const smooth = (x) => x * x * (3 - 2 * x)
    const X = -282 * smooth(move),
      y = 336 * (q.lift - smooth(clamp((rest - 0.48) * 1.94)))
    cone.position.set(X + Math.sin(p.tilt * rad) * y, y, 0)
    cone.rotation.y = 1.57 * smooth(move)
    cone.rotation.z = -p.tilt * rad * Math.sin(q.lift * Math.PI)
    baseAO.position.x = X
    baseAO.visible = y < 17
    rod.visible = mt.sensor
    rod.rotation.set(0, 0, -Math.PI / 2)
    rod.position.set(-300, 12, 222)
    scale.visible = step === 'measure'
    scale.position.set(181, q.done ? 0 : (1 - u) * 445, 10)
    pointer.position.y = 300 - q.delta
    if (step === 'tamp') {
      const n = Math.floor(strokes),
        t = strokes - n
      const phi = strokes <= 0.12 ? 0 : (n - 1 + clamp(t / 0.2)) * 2.4,
        r = Math.sqrt(1 - strokes / p.blows) * (layer === 1 ? 73 : layer === 2 ? 54 : 39)
      const entry = clamp((Math.min(f, 1 - f) * (0.63 * p.blows + 1.6)) / 0.8)
      const Y = layer * 100 + 34 - Math.sin(clamp((t - 0.18) / 0.82) * Math.PI) ** 2 * (layer === 1 ? 130 : 141)
      rod.position.set(Math.cos(phi) * r, Y + (1 - entry) * 350, Math.sin(phi) * r)
      const lateral = Math.max(0, r - 31) / (300 - Y + 44)
      rod.rotation.set(-Math.sin(phi) * lateral, 0, Math.cos(phi) * lateral)
    } else if (step === 'level') {
      rod.position.set(
        -300 + Math.sin(u * 27) * 21,
        308 + 180 * (1 - clamp(Math.min(f, 1 - f) * 8)),
        (u - 0.5) * 159,
      )
    } else if (step === 'measure') {
      rod.position.set(-395, 308 + 170 * (1 - smooth(clamp(f * 3))), 0)
    }
    pour(q)
    mortar(q, m)
  }
}
