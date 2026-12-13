import * as T from 'three'
import { group, mesh, mat, random, canvas, texture, V, rad, metal } from './workshop.js'
import { dimensions, clamp, isH } from './physics.js'
const base = texture('rough_concrete_Diffuse'),
  norm = texture('rough_concrete_nor_gl'),
  gravel = texture('gravel_embedded_concrete_Diffuse'),
  gn = texture('gravel_embedded_concrete_nor_gl')
const rock = mat(0x584e45, 0.03, 0.87, { map: gravel, normalMap: gn, side: T.DoubleSide })
const pores = canvas(2048, 2048, (c, w, h) => {
  c.fillStyle = 'white'
  c.fillRect(0, 0, w, h)
  const r = random(427)
  for (let i = 0; i < 15500; i++) {
    const x = w * r(),
      y = h * r(),
      a = 0.68 + 9.4 * r() ** 17,
      b = a * (0.5 + 0.7 * r())
    c.beginPath()
    c.ellipse(x, y + 1, a * 1.12, b * 1.12, 0, 0, Math.PI * 2)
    c.fillStyle = '#ffffff'
    c.fill()
    c.beginPath()
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
    c.fillStyle = 'rgba(14,11,8,' + (0.37 + r() * 0.62) + ')'
    c.fill()
  }
})
pores.colorSpace = T.NoColorSpace
const barMat = metal(0x9b9891, 0.54)
const rusty = texture('metal_plate_Diffuse')
const heat = new T.Color()
function field(c, v) {
  const k = clamp(0.5 + 0.5 * v)
  c.setHSL((1 - k) * 0.66, 0.94, 0.5)
  return c
}
function appearance(p, view) {
  const b = isH(p),
    core = p.shape === 'Testigo'
  const m = b
    ? mat(0xc3c2c3, 0.015, 0.78, {
        map: core ? gravel : base,
        normalMap: core ? gn : norm,
        aoMap: pores,
        aoMapIntensity: clamp(0.4 + p.pores * 0.063),
        side: T.DoubleSide,
      })
    : barMat.clone()
  if (b) {
    m.normalScale.setScalar(0.29 + p.pores * 0.024)
    m.color.multiplyScalar(1.17 - 0.003 * p.humidity)
  } else if (p.rust) {
    m.map = rusty
    m.color.lerp(new T.Color(0xbf6631), p.rust / 100)
    m.roughness += p.rust * 0.003
  }
  if (['Tensiones', 'Fisuración'].includes(view)) {
    m.map = null
    m.vertexColors = true
    m.color.set(0xffffff)
    m.metalness = 0.07
    m.roughness = 0.7
  }
  m.userData.own = true
  return m
}
function seedOf(p) {
  let n = 17
  for (const k of [
    'mat',
    'shape',
    'd',
    'height',
    'len',
    'b',
    'eccentric',
    'pores',
    'flaw',
    'crack',
    'agg',
    'age',
    'water',
    'bearing',
    'span',
    'spacing',
    'rust',
    'free',
    'loss',
  ])
    for (const a of String(p[k])) n = (n * 31 + a.charCodeAt(0)) | 0
  return n
}
// Intersección de poliedros convexos con los planos bisectores de las semillas.
function trim(faces, n, d, cap = 1) {
  const next = [],
    edge = []
  for (const [f, kind] of faces) {
    const poly = []
    for (let i = 0; i < f.length; i++) {
      const a = f[i],
        b = f[(i + 1) % f.length],
        da = a.dot(n) - d,
        db = b.dot(n) - d
      if (Math.abs(da) < 1e-8) edge.push(a)
      if (da <= 0) poly.push(a)
      if (da * db < 0) {
        const t = a.clone().lerp(b, da / (da - db))
        poly.push(t)
        edge.push(t)
      }
    }
    if (poly.length > 2) next.push([poly, kind])
  }
  if (edge.length >= 3) {
    const o = edge.reduce((a, b) => a.add(b), V()).divideScalar(edge.length)
    const u = V()
        .crossVectors(n, Math.abs(n.y) < 0.8 ? V(0, 1, 0) : V(1, 0, 0))
        .normalize(),
      v = V().crossVectors(n, u)
    const angle = (P) => Math.atan2(P.dot(v) - o.dot(v), P.dot(u) - o.dot(u))
    const poly = edge
      .sort((a, b) => angle(a) - angle(b))
      .filter((a, i) => !i || a.distanceToSquared(edge[i - 1]) > 1e-8)
    if (poly.length > 2) next.push([poly, cap])
  }
  return next
}
function shell(p) {
  const [x, y, z] = dimensions(p),
    split = p.id === 'H03',
    circ = ['Testigo', 'Cilindro'].includes(p.shape)
  const a = [],
    b = [],
    n = circ ? 80 : 4
  for (let i = 0; i < n; i++) {
    const t = ((i + (circ ? 0 : 0.5)) * Math.PI * 2) / n
    const X = (x / 2) * Math.cos(t) * (circ ? 1 : Math.SQRT2),
      Z = ((split ? y : z) / 2) * Math.sin(t) * (circ ? 1 : Math.SQRT2)
    a.push(split ? V(X, Z + y / 2, -z / 2) : V(X, 0, Z))
    b.push(split ? V(X, Z + y / 2, z / 2) : V(X, y, Z))
  }
  const faces = [
    [a, 0],
    [b, 0],
  ]
  for (let i = 0; i < n; i++) faces.push([[a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], 0])
  return faces
}
function concrete(root, p, view, cut, m) {
  const [x, y, z] = dimensions(p),
    r = random(seedOf(p)),
    flex = p.id === 'H02',
    split = p.id === 'H03',
    comp = !flex && !split
  const circ = ['Testigo', 'Cilindro'].includes(p.shape)
  const seeds = [],
    parts = [],
    dots = [],
    phase = r() * 20,
    fault = flex ? (r() - 0.5) * Math.max(14, p.spacing * 0.69) : 0
  if (comp) {
    for (let i = 0; i < 16 + Math.floor(p.pores / 3); i++) {
      const angle = i * 2.4,
        radial = 0.27 + 0.22 * r()
      seeds.push(
        V(
          x * radial * Math.sin(angle) + p.eccentric * 0.25,
          y * (0.03 + 0.94 * r()),
          z * radial * Math.cos(angle),
        ),
      )
    }
    seeds.push(V(0, y * 0.05, 0), V(0, y * 0.95, 0), V(0, y * 0.46, 0))
  } else seeds.push(V(fault - x / 4, y / 2, 0), V(fault + x / 4, y / 2, 0))
  let outer = shell(p)
  if (view === 'Sección') outer = trim(outer, V(0, 0, 1), (z * cut) / 200, 2)
  const material = appearance(p, view)
  const damageUniform = { value: 0 }
  if (!material.vertexColors) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uDamage = damageUniform
      shader.uniforms.uCavity = { value: pores }
      shader.uniforms.uRock = { value: gravel }
      shader.vertexShader =
        'attribute float edge; varying float vEdge; varying vec3 vLocal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vEdge=edge;vLocal=position;',
        )
      shader.fragmentShader =
        'varying float vEdge; varying vec3 vLocal; uniform float uDamage; uniform sampler2D uCavity; uniform sampler2D uRock;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
    float cav=texture2D(uCavity,vMapUv).r;
    float micro=texture2D(uCavity,vMapUv*.58+.25).r;
    float grain=texture2D(uRock,vMapUv*1.6).r;
    vec3 chips=texture2D(uRock,vMapUv*1.4).rgb;
    float dirt=smoothstep(.15,.55,grain);
    float h=vLocal.y/${y.toFixed(2)};
    float contact=.50+.5*smoothstep(.0,.075,min(h,1.-h));
    float front=1.-smoothstep(.0,1.35,abs(vLocal.z)/${(z / 2).toFixed(2)});
    float k=1.-smoothstep(.04,1.3,abs(vLocal.x)/${(x / 2).toFixed(2)});
    float vein=uDamage*(1.9+10.5*dirt+4.*grain);
    float chip=smoothstep(.15,1.,vein-vEdge);
    float shade=1.-smoothstep(.0,.43+uDamage*1.6,vEdge);
    float branch=abs(vEdge-6.*sin(vLocal.y*.082+vLocal.z*.14)-grain*7.);
    shade=max(shade,.86*(1.-smoothstep(.0,.67,branch))*smoothstep(.08,.98,uDamage));
    diffuseColor.rgb*=mix(.31,1.,pow(cav*micro,2.2))*(.81+.34*dirt);
    diffuseColor.rgb*=mix(1.,.34,pow(1.-cav,2.));
    diffuseColor.rgb=mix(diffuseColor.rgb,chips*(.22+.77*dirt),chip*clamp(uDamage*4.,0.,1.));
    diffuseColor.rgb*=1.-shade*clamp(uDamage*9.,0.,.94);
    diffuseColor.rgb*=contact*(.63+.37*max(k,front));
    diffuseColor.rgb*=.51+.79*smoothstep(-.4,.78,-vLocal.x/${(x / 2).toFixed(2)});
   `,
        )
    }
    material.customProgramCacheKey = () => [x, y, z, 'mortar'].join('/')
  }
  function distort(P) {
    let { x: X, y: Y, z: Z } = P
    const wave = (a, b, c) =>
      Math.sin(phase + a * 0.071 + b * 0.094 + c * 0.121) * Math.cos(a * 0.05 - c * 0.075) +
      Math.sin(a * 0.51 + b * 0.82 + c * 1.1) * 0.36
    const s = 0.45 + p.agg * 0.085
    const off = wave(X, Y, Z) * s
    if (comp) {
      const f = circ
        ? clamp((1 - Math.hypot((X * 2) / x, (Z * 2) / z)) * 7)
        : clamp(Math.min(1 - Math.abs((X * 2) / x), 1 - Math.abs((Z * 2) / z)) * 8)
      const tangent = wave(Y, X, Z) * s * 2.35
      const u = clamp(1.2 - (Math.abs(X) * 2) / x),
        v = clamp(1.2 - (Math.abs(Z) * 2) / z)
      const t = V(
        X + off * (0.24 + f) + tangent * u,
        Y + wave(Y, Z, X) * s * 1.95 * clamp(Math.min(Y, y - Y) / 10),
        Z + wave(Z, X, Y) * s * (0.24 + f) + tangent * v,
      )
      if (circ && f < 0.3) {
        const scale = (Math.hypot(X, Z) + off * 0.38) / Math.hypot(t.x, t.z)
        t.x *= scale
        t.z *= scale
      }
      return t
    }
    return V(X + clamp(1 - Math.abs(X - fault) / 60) * (off * 1.8 + Math.sin(Y * 0.057 + phase) * 1.8), Y, Z)
  }
  for (const [i, s] of seeds.entries()) {
    let faces = outer
    for (const q of seeds) {
      if (q === s) continue
      const n = q.clone().sub(s).normalize()
      faces = trim(faces, n, s.clone().lerp(q, 0.5).dot(n))
    }
    const g = group(root)
    for (const exterior of [true, false]) {
      const vertices = [],
        uvs = [],
        fields = [],
        damage = [],
        edges = []
      for (const [poly, kind] of faces) {
        if (exterior !== (kind !== 1)) continue
        const center = poly.reduce((a, b) => a.add(b), V()).divideScalar(poly.length)
        const normal = V().crossVectors(poly[0].clone().sub(center), poly[1].clone().sub(center)).normalize()
        const planeY = Math.abs(normal.y) > 0.75,
          planeX = Math.abs(normal.x) > 0.75
        function push(P) {
          const Q = kind === 2 ? P : distort(P)
          vertices.push(Q.x, Q.y, Q.z)
          const distance = P.distanceToSquared(s)
          let edge = 150
          for (const q of seeds)
            if (s !== q)
              edge = Math.min(edge, Math.abs(P.distanceToSquared(q) - distance) / (2 * q.distanceTo(s)))
          edges.push(kind === 2 ? 150 : edge)
          const d = kind === 0 ? 260 : 100 + 2 * p.agg
          if (circ && kind === 0 && !(split ? Math.abs(normal.z) > 0.99 : planeY)) {
            let angle = Math.atan2(P.x, split ? P.y - y / 2 : P.z)
            if (angle < 0 && center.x > 0 && Math.abs(angle) > 2) angle += Math.PI * 2
            if (angle > 0 && center.x < 0 && angle > 2) angle -= Math.PI * 2
            uvs.push((angle * x) / 2 / d, (split ? P.z : P.y) / d)
          } else uvs.push((planeX ? P.z : P.x) / d, (planeY ? P.z : P.y) / d)
          let val = -(1 + (8 * p.eccentric * P.x) / (x * x))
          if (flex) val = (1 - (2 * P.y) / y) * clamp((p.span / 2 - Math.abs(P.x)) / ((p.span - p.spacing) / 2))
          if (split) {
            const X = P.x / (x / 2),
              Y = (P.y - y / 2) / (y / 2)
            const f = (a) => (a * X * X) / Math.max(0.0001, (X * X + a * a) ** 2)
            val = 1 - 2 * (f(1 + Y) + f(1 - Y))
          }
          fields.push(val)
          damage.push(
            comp
              ? clamp(0.45 + 0.35 * Math.sin(Q.y * 0.04 + phase) + 0.18 * Math.cos(Q.z * 0.08 + Q.x * 0.14))
              : clamp(1 - Math.abs(Q.x - fault) / 48) * (flex ? 1 - Q.y / y : 1),
          )
        }
        function tri(A, B, C, level) {
          if (level) {
            const ab = A.clone().lerp(B, 0.5),
              bc = B.clone().lerp(C, 0.5),
              ca = C.clone().lerp(A, 0.5)
            tri(A, ab, ca, level - 1)
            tri(B, bc, ab, level - 1)
            tri(C, ca, bc, level - 1)
            tri(ab, bc, ca, level - 1)
          } else {
            push(A)
            push(B)
            push(C)
          }
        }
        const steps = poly.length > 14 ? 2 : comp ? (window.innerWidth < 740 ? 2 : 3) : kind === 1 ? 4 : 3
        for (let j = 0; j < poly.length; j++) tri(center, poly[j], poly[(j + 1) % poly.length], steps)
      }
      if (!vertices.length) continue
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
      geo.setAttribute('edge', new T.Float32BufferAttribute(edges, 1))
      geo.computeVertexNormals()
      if (material.vertexColors) {
        const col = new T.Float32BufferAttribute(new Float32Array(vertices.length), 3)
        geo.setAttribute('color', col)
        dots.push({ col, fields, damage })
      }
      const obj = mesh(g, geo, exterior || material.vertexColors ? material : rock)
      obj.userData.inner = !exterior
    }
    const force = comp ? clamp(Math.hypot(s.x / x, s.z / z) * 2.1) * (0.6 + r() * 0.65) : 1
    parts.push({ g, s, force, spin: r() - 0.5, i })
  }
  const chips = []
  if (comp) {
    const count = 310,
      geo = new T.IcosahedronGeometry(1, 0),
      inst = new T.InstancedMesh(geo, rock, count)
    root.add(inst)
    inst.castShadow = true
    inst.frustumCulled = false
    const dummy = new T.Object3D()
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2,
        R = (circ ? x / 2 : x * 0.54) + 1
      const dx = Math.cos(a),
        dz = Math.sin(a)
      chips.push({
        a,
        dx,
        dz,
        R,
        Y: y * r(),
        speed: r() ** 2 * 115 + 13,
        scale: 0.74 + 10 * r() ** 3.8,
        when: 0.02 + r() * 0.66,
      })
      inst.setColorAt(i, new T.Color().setScalar(0.65 + r() * 3.8))
    }
    parts.chips = (a) => {
      inst.visible = a.damage > 0.03
      if (!inst.visible) return
      for (let i = 0; i < chips.length; i++) {
        const c = chips[i],
          t = clamp((a.damage - c.when) * 1.5) * 0.49
        const R = Math.min(p.plate / 2 - c.scale - 6 * (Math.sin(c.a * 63) + 1), c.R + c.speed * t)
        dummy.position.set(R * c.dx, Math.max(c.scale * 0.7, c.Y - 4905 * t * t), R * c.dz)
        dummy.rotation.set(c.a, t * 9, c.a + t)
        dummy.scale.set(1, 0.66, 0.77).multiplyScalar(t ? c.scale : 0)
        dummy.updateMatrix()
        inst.setMatrixAt(i, dummy.matrix)
      }
      inst.instanceMatrix.needsUpdate = true
    }
  }
  return (a, amp) => {
    const d = a.damage
    damageUniform.value = d
    for (const { g, s, force, spin, i } of parts) {
      g.children.forEach((o) => (o.visible = !o.userData.inner || d > 0.0001 || view === 'Sección'))
      if (comp) {
        const k = 1 + (a.lateral * amp) / x
        g.scale.set(k, 1 - (a.delta * amp) / y, k)
        g.position.set(s.x * d * force * 0.32, -Math.min(s.y * 0.047 * d * force, 5), s.z * d * force * 0.32)
        g.rotation.set(spin * d * 0.043, spin * d * 0.168, -spin * d * 0.048)
      } else if (flex) {
        const sign = i ? 1 : -1
        const angle = Math.atan2(a.delta * amp, p.span / 2)
        g.rotation.z = angle * sign
        g.position.set(sign * (d * 2 + y * angle * 0.9), -a.delta * amp, 0)
      } else {
        g.scale.y = 1 - (a.delta * amp) / y
        g.position.x = (i ? 1 : -1) * d * 8
      }
    }
    parts.chips?.(a)
    for (const { col, fields, damage } of dots) {
      for (let j = 0; j < fields.length; j++) {
        if (view === 'Tensiones') field(heat, (fields[j] * a.s) / m.stress)
        else
          heat.setHSL(
            0.105 * (1 - clamp(6 * d * damage[j])),
            0.04 + 0.9 * clamp(7 * d * damage[j]),
            0.72 - 0.34 * clamp(5 * d * damage[j]),
          )
        col.setXYZ(j, heat.r, heat.g, heat.b)
      }
      col.needsUpdate = true
    }
  }
}
function steelBar(root, p, view, cut, m) {
  const bend = p.id === 'A02',
    pull = p.id === 'A03',
    L = bend ? p.len : p.free,
    d = p.d * Math.sqrt(m.loss),
    R = (d + p.mandrel) / 2
  const r = random(seedOf(p)),
    breakAt = 0.34 + 0.32 * r(),
    mats = appearance(p, view)
  const rings = Math.min(1900, Math.ceil((L / p.d) * 13)),
    N = 40,
    slices = []
  const start = view === 'Sección' ? Math.acos(cut / 100) : 0
  const offset = bend ? 0.5 - ((p.mandrel + d) * p.angle * rad) / (4 * L) : 0
  for (const [a, b] of pull
    ? [
        [0, breakAt],
        [breakAt, 1],
      ]
    : [[0, 1]]) {
    const n = Math.ceil((b - a) * rings),
      geo = new T.BufferGeometry(),
      indices = [],
      uv = [],
      data = []
    for (let i = 0; i <= n; i++) {
      const t = a + ((b - a) * i) / n
      for (let j = 0; j <= N; j++) {
        const theta = start + ((Math.PI - start) * 2 * j) / N
        const xx = Math.sin(theta),
          zz = Math.cos(theta)
        const rib =
          Math.max(0, Math.cos(((L * t) / (d * 0.68) + zz * 0.51) * Math.PI * 2)) ** 3 * (1 - zz ** 16)
        const D = d * (0.465 + 0.06 * rib + 0.044 * zz ** 32) * (1 - 0.0017 * p.flaw * r())
        data.push([t, D * xx, D * zz])
        uv.push(j / N, (t * L) / (d * 4))
        const k = i * (N + 1) + j
        if (i < n && j < N) indices.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1)
      }
    }
    for (const v of [0, n]) {
      const k = v * (N + 1)
      for (let j = 1; j < N - 1; j++) indices.push(k, k + j, k + j + 1)
    }
    const pos = new T.Float32BufferAttribute(new Float32Array(data.length * 3), 3)
    const colors = new T.Float32BufferAttribute(new Float32Array(data.length * 3), 3)
    geo.setIndex(indices)
    geo.setAttribute('position', pos)
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    if (mats.vertexColors) geo.setAttribute('color', colors)
    mats.side = T.DoubleSide
    mesh(root, geo, mats).frustumCulled = false
    slices.push({ pos, geo, data, colors, a })
  }
  return (q, amp) => {
    for (const { pos, geo, data, colors, a } of slices) {
      const alpha = q.angle * rad
      for (let i = 0; i < data.length; i++) {
        let [t, X, Z] = data[i],
          x,
          y,
          z = Z,
          v = 1,
          damage = 0
        if (bend) {
          const u = (t - offset) * L,
            ang = clamp(u / R, 0, alpha),
            straight = u - ang * R
          x = (R - X) * Math.sin(ang) + straight * Math.cos(ang)
          y = R - (R - X) * Math.cos(ang) + straight * Math.sin(ang)
          v = ((-2 * X) / d) * (u >= 0 && u <= alpha * R ? 1 : 0)
          damage = q.damage * clamp(1 - Math.abs(u - alpha * 0.5 * R) / (d * 0.23)) * clamp((-X * 3) / d)
          if (damage) {
            y += damage * 2 * Math.cos(ang)
            x -= damage * 2 * Math.sin(ang)
          }
        } else if (pull) {
          damage = q.neck * Math.exp(-((((t - breakAt) * L) / (1.42 * d)) ** 2))
          const k = (1 - 0.31 * q.eps) * (1 - damage * 0.39)
          x = X * k
          z *= k
          y = (L + q.delta * amp) * t
          if (q.done) y += (a > 0 ? 1 - breakAt : -breakAt) * Math.max(3, d * 0.4)
        } else {
          const phi = t * Math.PI,
            U = [
              Math.sin(phi),
              0.5 * (1 - Math.cos(phi * 2)),
              Math.sin(phi) * (0.6 + t * 0.7),
              1 - Math.cos(phi / 2),
            ][[1, 0.5, 0.699, 2].indexOf(m.K)]
          x = X + U * q.lateral * amp
          y = (L - q.delta * amp) * t
          v = -1
          damage = q.damage * U
        }
        pos.setXYZ(i, x, y, z)
        if (mats.vertexColors) {
          if (view === 'Tensiones') field(heat, (v * q.s) / m.stress)
          else heat.setHSL(0.08, 0.05 + 0.94 * damage, 0.63 - 0.25 * damage)
          colors.setXYZ(i, heat.r, heat.g, heat.b)
        }
      }
      colors.needsUpdate = true
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
}
export function sample(parent, p, view, cut, m) {
  const root = group(parent),
    body = group(root)
  const update = (isH(p) ? concrete : steelBar)(body, p, view, cut, m)
  body.position.y = p.id === 'A02' ? 0 : -dimensions(p)[1] / 2
  return { root, update }
}
