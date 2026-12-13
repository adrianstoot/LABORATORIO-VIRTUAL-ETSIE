import { slump } from './slump.js'
// Unidades internas: mm, N, MPa y s. La interfaz convierte la fuerza a kN.
export const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export const grades = ['HA-25', 'HA-30', 'HA-35', 'HA-40', 'HA-45', 'HA-50'],
  steels = ['B 400 S', 'B 500 S', 'B 400 SD', 'B 500 SD']
export const diameters = [6, 8, 10, 12, 14, 16, 20, 25, 32, 40]
export const fixtures = [
  'Articulado · Articulado',
  'Empotrado · Empotrado',
  'Empotrado · Articulado',
  'Empotrado · Libre',
]
export const tests = {
  H01: [
    'Compresión',
    'UNE-EN 12390-3:2020 · 12390-4:2025',
    'Prensa hidráulica',
    'f꜀ = Fmáx / A꜀',
    'MPa/s',
    0.6,
    'Platos de carga',
  ],
  H02: [
    'Flexión',
    'UNE-EN 12390-5:2020',
    'Bancada de flexión',
    'fᶜᶠ = 3 Fmáx (L − s) / (2 b h²)',
    'MPa/s',
    0.05,
    'Rodillos',
  ],
  H03: [
    'Tracción indirecta',
    'UNE-EN 12390-6:2024',
    'Prensa hidráulica',
    'fᶜᵗ = 2 Fmáx / (π L d)',
    'MPa/s',
    0.05,
    'Bandas de reparto',
  ],
  H04: [
    'Cono de Abrams',
    'UNE-EN 12350-2:2020',
    'Mesa de consistencia',
    'h = 300 mm − altura final',
    's',
    3,
    'Cono de Abrams',
  ],
  A01: [
    'Pandeo',
    'Estabilidad · Ensayo didáctico',
    'Máquina universal',
    'Pcr = π² E I / (K L)²',
    'mm/s',
    0.5,
    'Apoyos',
  ],
  A02: ['Doblado', 'UNE-EN ISO 15630-1:2019', 'Dobladora de barras', 'εext ≈ d / (D + d)', '°/s', 6, 'Mandril'],
  A03: [
    'Tracción',
    'UNE-EN ISO 15630-1:2019 · ISO 6892-1:2020',
    'Máquina universal',
    'σ = F / A₀   ·   ε = ΔL / L₀',
    'mm/s',
    1,
    'Mordazas',
  ],
}
export const isH = (p) => p.id[0] === 'H'
export function mandrel(p) {
  return (p.reverse ? (p.d <= 16 ? 5 : p.d <= 25 ? 8 : 10) : p.d <= 16 ? 3 : 6) * p.d
}
export function grade(p) {
  if (p.id === 'H04') return p
  if (isH(p)) {
    p.E = +(22 * ((parseInt(p.mat.slice(3)) + 8) / 10) ** 0.3).toFixed(1)
  } else {
    p.fy = Number(p.mat.split(' ')[1])
    p.fu = Math.round(p.fy * (p.mat.endsWith('D') ? 1.22 : 1.13))
    p.duct = p.mat.endsWith('D') ? 18 : 13
  }
  return p
}
export function defaults(id = 'H01', mode = 'Normativo') {
  const h = id[0] === 'H'
  if (id === 'H04')
    return {
      id,
      mode,
      shape: 'Cono de Abrams',
      mat: 'Hormigón fresco',
      d: 200,
      height: 300,
      agg: 20,
      rho: 2370,
      water: 0.51,
      additive: 0.25,
      viscosity: 42,
      yieldPa: 710,
      temp: 20,
      tilt: 0,
      rate: 3,
      blows: 25,
      damp: true,
    }
  return grade({
    id,
    mode,
    mat: h ? 'HA-30' : 'B 500 SD',
    shape: h ? (id === 'H02' ? 'Prisma' : 'Cilindro') : 'Barra',
    d: h ? 150 : 16,
    height: 300,
    b: 150,
    depth: 150,
    len: id === 'H03' ? 300 : id === 'A02' ? 800 : id === 'A01' ? 900 : 600,
    free: id === 'A01' ? 700 : 400,
    age: 28,
    cure: 'Húmedo',
    water: 0.5,
    pores: 5,
    agg: 20,
    E: h ? 33 : 200,
    flaw: 0,
    crack: 0,
    humidity: 70,
    eccentric: 0,
    bearing: 'Uniforme',
    span: 450,
    spacing: 150,
    plate: id === 'H03' ? 400 : 250,
    support: fixtures[0],
    bow: 1,
    rust: 0,
    loss: 0,
    mandrel: 48,
    angle: 180,
    reverse: false,
    rate: tests[id][5],
  })
}
export function dimensions(p) {
  const { id, d, b, depth, height, len, shape, free } = p
  if (id === 'H04') return [200, 300, 200]
  if (id === 'H01')
    return shape === 'Cubo' ? [b, b, b] : shape === 'A medida' ? [b, height, depth] : [d, height, d]
  if (id === 'H02') return [len, depth, b]
  if (id === 'H03') return [d, d, len]
  if (id === 'A02') return [len, d, d]
  return [d, free, d]
}
export function adjust(p, key) {
  if (key === 'mat') grade(p)
  if (p.id === 'A02' && p.mode !== 'Libre') {
    p.mandrel = mandrel(p)
    p.angle = p.reverse ? 90 : 180
  }
  if (p.id === 'A02')
    p.len = Math.max(p.len, Math.ceil(((p.mandrel + p.d) * p.angle * Math.PI) / 360 + 6 * p.d))
  if (p.id === 'H02') {
    p.span = Math.min(p.len - 40, p.span)
    p.spacing = Math.min(p.span - 40, p.spacing)
  }
  if (p.id === 'H01' && p.shape === 'Cubo') p.plate = Math.max(p.plate, p.b)
  if (!isH(p)) {
    p.fu = Math.max(p.fy * 1.03, p.fu)
    p.free = Math.min(p.free, p.len - 80)
  }
  return p
}
export function warnings(p, m) {
  const w = [],
    { id, rate } = p
  if (id === 'H04') {
    if (rate < 2 || rate > 5) w.push('Retira el molde en 2 a 5 s.')
    if (p.blows !== 25) w.push('Se requieren 25 golpes en cada capa.')
    if (!p.damp) w.push('Humedece la placa y el molde antes de llenar.')
    if (p.tilt) w.push('El molde debe salir verticalmente.')
    return w
  }
  if (isH(p)) {
    if (id === 'H01' ? rate < 0.4 || rate > 0.8 : rate < 0.04 || rate > 0.06)
      w.push('Velocidad fuera del intervalo de referencia.')
    if (p.age !== 28) w.push('Edad distinta de la referencia de 28 días.')
    if (id === 'H02' && (p.span !== 3 * p.depth || p.spacing !== p.span / 3 || p.b !== p.depth))
      w.push('Montaje alternativo. Se aplica la expresión general de flexión.')
    if (
      id === 'H01' &&
      (p.eccentric ||
        p.bearing !== 'Uniforme' ||
        p.shape === 'A medida' ||
        p.shape === 'Testigo' ||
        (p.shape === 'Cilindro' && p.height !== p.d * 2))
    )
      w.push('Compresión fuera del montaje de referencia.')
    if (id === 'H03' && p.len < p.d) w.push('La longitud es inferior al diámetro.')
    if (p.crack || p.flaw) w.push('Muestra con daño inicial.')
    if (m?.peak > 2000) w.push('El equipo alcanzará su capacidad antes del pico.')
  } else if (id === 'A01') w.push('Estabilidad didáctica. No es un ensayo de recepción.')
  else if (id === 'A02' && (p.mandrel !== mandrel(p) || p.angle !== (p.reverse ? 90 : 180)))
    w.push('El mandril o el ángulo difieren del Código Estructural.')
  return w
}
export function model(p) {
  if (p.id === 'H04') return slump(p)
  const { id, rate, d, len, free, span, spacing, depth, b } = p,
    [x, y, z] = dimensions(p),
    pi = Math.PI
  const A = (pi * d * d) / 4,
    E = p.E * 1000
  const circ = p.shape === 'Cilindro' || p.shape === 'Testigo'
  let area = circ ? A : x * z,
    peak,
    stress,
    peakTime,
    duration,
    critical = 0,
    mode,
    ult = 0,
    rupture = 0,
    K = 1,
    cracked = false,
    limit = false,
    fc,
    ey,
    ep
  let start = isH(p) ? 0.8 : 0.2
  const loss = (1 - p.loss / 100) * (1 - 0.002 * p.rust),
    effective = A * loss,
    fy = p.fy * (1 - 0.001 * p.rust - 0.002 * p.flaw),
    fu = Math.max(fy * 1.01, p.fu * (1 - 0.0015 * p.rust - 0.003 * p.flaw))
  const dif = 1 - 0.004 * p.flaw - 0.002 * p.rust
  if (isH(p)) {
    const fck = +p.mat.slice(3)
    const age = Math.exp(0.25 * (1 - Math.sqrt(28 / p.age))),
      cure = { Húmedo: 1, 'Al aire': 0.87, Deficiente: 0.68 }[p.cure]
    fc =
      (fck + 8) *
      age *
      cure *
      (0.5 / p.water) ** 0.78 *
      Math.exp(-0.023 * (p.pores - 5)) *
      (1 - p.flaw * 0.004) *
      (1 - p.crack * 0.006) *
      (1 - 0.0008 * (p.humidity - 70)) *
      (1 + 0.001 * (p.agg - 20))
    const tensile = 0.3 * Math.max(fc * 0.79, 1) ** (2 / 3)
    if (id === 'H01') {
      const shape = circ
        ? clamp(1 + 0.12 * (2 - y / x), 0.78, 1.18)
        : clamp(1.2 - 0.12 * (y / x - 1), 0.85, 1.22)
      stress =
        (fc * shape * { Uniforme: 1, Lubricado: 0.94, Irregular: 0.81 }[p.bearing]) /
        (1 + ((circ ? 8 : 6) * p.eccentric) / x)
      mode =
        p.eccentric || p.bearing === 'Irregular'
          ? 'Cortante oblicuo y aplastamiento'
          : 'Fisuración axial y descascarillado'
    } else if (id === 'H02') {
      area = (2 * b * depth ** 2) / (3 * (span - spacing))
      stress = tensile * Math.max(1, 1.6 - depth / 1000)
      mode = 'Fractura en la fibra traccionada'
    } else {
      area = (pi * len * d) / 2
      stress = tensile / 0.9
      mode = 'Separación diametral'
    }
    peak = (area * stress) / 1000
    peakTime = stress / rate
    duration = peakTime + Math.max(1.3, peakTime * 0.045)
    if (peak > 2000) {
      limit = true
      duration = (peakTime * 2000) / peak
      mode = 'Parada por capacidad de la prensa'
    }
  } else {
    area = A
    if (id === 'A01') {
      K = [1, 0.5, 0.699, 2][fixtures.indexOf(p.support)]
      critical = (pi * pi * E * ((pi * d ** 4 * loss ** 2) / 64)) / (K * free) ** 2 / 1000
      const squash = (fy * effective) / 1000,
        eta = (8 * p.bow) / d
      // Amplificación de segundo orden. Primera plastificación de la fibra extrema.
      const sum = squash + critical * (1 + eta)
      peak = (2 * squash * critical) / (sum + Math.sqrt(Math.max(0, sum ** 2 - 4 * squash * critical)))
      stress = (peak * 1000) / A
      peakTime = (peak * 1000 * free) / (effective * E * rate)
      duration = peakTime + (free * 0.032) / rate
      mode = critical > squash ? 'Plastificación dominante' : 'Pandeo por flexión'
    } else if (id === 'A02') {
      const strain = d / (d + p.mandrel)
      cracked = strain * (p.reverse ? 1.14 : 1) > ((p.duct / 100) * 1.65 + 0.062) * dif
      peakTime = p.angle / rate
      duration = peakTime + (p.reverse ? 20 / rate : 0) + 0.7
      stress = fy + (fu - fy) * clamp(strain / (p.duct / 100))
      peak = (((stress * d ** 3) / 6) * loss ** 1.5) / (p.mandrel / 2 + 2 * d) / 1000
      mode = cracked ? 'Grietas en el extradós' : 'Doblado sin grietas visibles'
    } else {
      ey = fy / E
      ult = (p.duct / 100) * dif
      ep = ult * 0.62
      rupture = ult + (fu * 0.68) / E
      stress = fu * loss
      peak = (fu * effective) / 1000
      peakTime = (ep * free) / rate
      duration = (rupture * free) / rate
      mode = 'Estricción localizada y rotura dúctil'
    }
  }
  function at(t) {
    const time = clamp(t - start, 0, duration),
      r = clamp(time / peakTime),
      post = clamp((time - peakTime) / Math.max(0.00001, duration - peakTime))
    const done = t >= start + duration - 1e-8,
      contact = clamp(t / start)
    let F = 0,
      s = 0,
      delta = 0,
      eps = 0,
      damage = 0,
      lateral = 0,
      angle = 0,
      neck = 0,
      maxF = 0,
      phase = 'Elástico'
    if (isH(p)) {
      const soft = limit ? 1 : Math.exp(-5 * post)
      s = r * stress * soft
      const em = E * clamp((fc / (+p.mat.slice(3) + 8)) ** 0.3, 0.5, 1.4)
      if (id === 'H01') {
        const ePeak = Math.max(0.002, (1.5 * stress) / em)
        // Inversión de una curva de compresión con tangente inicial E y tangente nula en el pico.
        const k = (em * ePeak) / stress
        eps =
          ePeak * ((2 * r) / (k - (k - 2) * r + Math.sqrt(Math.max(0, (k - (k - 2) * r) ** 2 - 4 * r)))) +
          0.008 * post
        delta = eps * y
        lateral = eps * x * (0.2 + 0.65 * r ** 4)
      } else if (id === 'H02') {
        const a = (span - spacing) / 2,
          I = (b * depth ** 3) / 12
        delta =
          ((stress * r * area * a * (3 * span ** 2 - 4 * a * a)) / (48 * em * I)) * (1 + 0.2 * r ** 5) +
          post * depth * 0.055
        eps = (stress * r) / em + 0.002 * post
      } else {
        eps = (stress * r * 3) / em + 0.004 * post
        delta = eps * d
      }
      damage = clamp(p.crack / 150 + clamp((r - (0.72 - p.flaw * 0.002)) / 0.28) ** 2 * 0.15 + post * 1.5)
      phase = post > 0 ? 'Rotura frágil' : r > 0.86 ? 'Fisuración' : r > 0.55 ? 'Microfisuración' : 'Elástico'
      F = (s * area) / 1000
      maxF = peak * r
    } else if (id === 'A01') {
      delta = time * rate
      eps = delta / free
      F = peak * r * (1 - 0.38 * Math.sqrt(post))
      lateral =
        p.bow / (1 - Math.min(0.94, (peak * r) / critical)) + (Math.sqrt(post * 0.032) * free * 2) / Math.PI
      s = (1000 * F) / A
      maxF = peak * r
      damage = post
      phase = post > 0.35 ? 'Plastificación' : post ? 'Pandeo' : 'Compresión axial'
    } else if (id === 'A02') {
      const back = clamp((time - peakTime) * rate, 0, p.reverse ? 20 : 0)
      const relax = clamp((time - duration + 0.7) / 0.7)
      angle =
        r * p.angle -
        back -
        relax * Math.max(0, p.angle - back) * clamp((fy / E) * (1 + p.mandrel / d) * 2, 0, 0.14)
      eps = (d / (d + p.mandrel)) * clamp(angle / 18)
      damage = cracked ? clamp((r - 0.7) / 0.3) : 0
      let f = Math.min(1, (eps * E) / stress) * (0.84 + 0.16 * r) * (1 - 0.35 * damage) * (1 - relax)
      s = stress * f
      F = peak * f
      maxF = peak * Math.max(f, r > 0.7 && cracked ? 0.952 : 0, r === 1 && !cracked ? 1 : 0)
      delta = ((angle * pi) / 360) * (p.mandrel + d)
      phase = relax
        ? 'Recuperación'
        : back
          ? 'Desdoblado'
          : damage
            ? 'Agrietamiento'
            : eps > fy / E
              ? 'Plastificación'
              : 'Elástico'
    } else {
      eps = (time * rate) / free
      let trueStress
      if (eps < ey) trueStress = E * eps
      else if (eps < 0.009) {
        trueStress = fy
        phase = 'Fluencia'
      } else if (eps < ep) {
        trueStress = fy + (fu - fy) * (1 - (1 - (eps - 0.009) / (ep - 0.009)) ** 2)
        phase = 'Endurecimiento'
      } else {
        neck = post ** 1.5
        trueStress = fu * (1 - 0.32 * neck)
        phase = 'Estricción'
      }
      if (done) {
        trueStress = 0
        eps = ult
      }
      s = trueStress * loss
      F = (s * A) / 1000
      delta = eps * free
      maxF = r >= 1 ? peak : F
      damage = neck
    }
    if (done && !limit && id !== 'A01') {
      F = s = 0
    }
    if (done)
      phase = limit
        ? 'Límite de carga'
        : id === 'A02'
          ? cracked
            ? 'Con grietas'
            : 'Doblada'
          : id === 'A01'
            ? 'Pandeada'
            : 'Rotura'
    else if (contact < 1) phase = t ? 'Aproximación' : 'Intacta'
    return { t, F, s, eps, delta, lateral, angle, neck, damage, phase, maxF, contact, post, r, done }
  }
  return {
    at,
    area,
    peak,
    peakTime: peakTime + start,
    total: duration + start,
    stress,
    mode,
    critical,
    limit,
    fy,
    fu,
    loss,
    ult,
    ep,
    K,
    fc,
    start,
    cracked,
    E,
  }
}
// Ciclos antes del pico. Se conserva la deformación irreversible al descargar.
export function unload(p, m, a, fraction) {
  const k = clamp(fraction)
  const elastic = isH(p)
    ? a.delta * (1 - 0.22 * a.r ** 3)
    : p.id === 'A02'
      ? a.delta * 0.04
      : ((a.s * m.area) / (m.E * m.loss * m.area)) * p.free
  const ratio = 1 - (1 - k) * Math.min(1, elastic / Math.max(a.delta, 1e-9))
  return {
    ...a,
    F: a.F * k,
    s: a.s * k,
    delta: a.delta * ratio,
    eps: a.eps * ratio,
    angle: a.angle * ratio,
    phase: k ? 'Descarga' : 'Descargada',
  }
}
