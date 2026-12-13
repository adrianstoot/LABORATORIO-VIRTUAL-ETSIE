// Aproximación de flujo viscoplástico. La tensión efectiva es un parámetro de la mezcla.
// Se estima un equilibrio entre peso propio y umbral plástico. Sin CFD ni calibración.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const consistency = (mm) =>
  mm <= 20
    ? 'Seca · S'
    : mm <= 40
      ? 'Plástica · P'
      : mm <= 90
        ? 'Blanda · B'
        : mm <= 150
          ? 'Fluida · F'
          : mm <= 210
            ? 'Líquida · L'
            : 'Fuera de rango'
export function slump(p) {
  const gravity = 9.81,
    rho = p.rho,
    V = ((Math.PI * 300) / 3) * (100 ** 2 + 100 * 50 + 50 ** 2)
  const yieldPa =
    p.yieldPa *
    Math.exp(-4.3 * (p.water - 0.5) - 0.59 * p.additive + 0.006 * (p.agg - 20)) *
    (1 + 0.004 * (p.temp - 20))
  const finalHeight = clamp(300 * Math.sqrt(yieldPa / (rho * gravity * 0.3 * 0.19)), 20, 300)
  const loss = clamp((25 - p.blows) * 0.4, -5, 10)
  const settlement = clamp(300 - finalHeight + loss, 0, 280)
  const read = Math.round(settlement / 10) * 10
  const shear = p.tilt > 3 || p.blows < 14
  const collapse = settlement > 225
  const trueSlump = !collapse && !shear
  const type = collapse ? 'Colapso' : shear ? 'Asiento por corte' : 'Asiento verdadero'
  const valid =
    trueSlump &&
    settlement >= 10 &&
    settlement <= 210 &&
    p.blows === 25 &&
    !p.tilt &&
    p.rate >= 2 &&
    p.rate <= 5 &&
    p.damp
  const parts = []
  let elapsed = 0
  function phase(title, sec, step, layer = 3) {
    parts.push({ title, begin: elapsed, duration: sec, step, layer })
    elapsed += sec
  }
  for (let layer = 1; layer <= 3; layer++) {
    phase('Llenado · capa ' + layer, 6 - layer * 0.9, 'fill', layer)
    phase('Picado · capa ' + layer, 0.63 * p.blows + 1.6, 'tamp', layer)
  }
  phase('Enrase', 3.3, 'level')
  const liftAt = elapsed
  phase('Retirada vertical', p.rate, 'lift')
  phase('Asentamiento', 3.2, 'rest')
  phase('Medición', 2.2, 'measure')
  const total = elapsed
  const at = (t) => {
    const done = t >= total - 1e-8
    const j = parts.findLastIndex((o) => o.begin <= t + 1e-9)
    const part = parts[Math.max(j, 0)],
      { title, begin, duration, step, layer } = part
    const f = clamp((t - begin) / duration),
      u = clamp((f - 0.12) / 0.76)
    const strokes =
      step === 'tamp' ? clamp((t - begin - 0.8) / 0.63, 0, p.blows) : step === 'fill' ? 0 : p.blows
    const blows = Math.floor(strokes + 1e-8)
    const lift = clamp((t - liftAt) / p.rate),
      relax = Math.max(0, t - liftAt)
    // La fricción del molde desaparece al extraerlo. Respuesta retardada por viscosidad.
    const tau = 0.085 + p.viscosity / 180
    const disp = settlement * (done ? 1 : 1 - Math.exp(-relax / tau)) * (1 - (1 - lift) ** 2)
    const fill =
      step === 'fill'
        ? 100 * (layer - 1) + u * (layer === 3 ? 121 : 110)
        : step === 'tamp'
          ? layer * 100 + (layer === 3 ? 9 : 0) + (layer === 3 ? 12 : 10) * (1 - strokes / p.blows)
          : step === 'level'
            ? 300 + 9 * (1 - u)
            : 300 - disp
    const h = lift === 0 ? fill : 300 - disp
    const volume = Math.min(V, Math.PI * h * (10000 - (100 * h) / 6 + (h * h) / 108))
    return {
      t,
      F: 0,
      s: 0,
      eps: disp / 300,
      delta: disp,
      lateral: 0,
      angle: 0,
      neck: 0,
      damage: 0,
      maxF: 0,
      r: lift,
      post: lift,
      contact: 1,
      done,
      step,
      f,
      u,
      layer,
      strokes,
      blows,
      fill: h,
      lift,
      volume: (lift ? V : volume) / 1e6,
      index: j,
      phase: done ? type : t === 0 ? 'Molde listo' : title,
    }
  }
  return {
    id: 'H04',
    total,
    at,
    peakTime: liftAt,
    parts,
    mode: type,
    area: 0,
    stress: 0,
    peak: 1,
    settlement,
    read,
    trueSlump,
    valid,
    consistency: consistency(read),
    volume: V / 1e6,
    yieldPa,
    mass: (rho * V) / 1e9,
  }
}
