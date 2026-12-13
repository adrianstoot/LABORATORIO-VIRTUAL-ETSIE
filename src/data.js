import { readings, freshSetup, freshCharts } from './fresh-ui.js'
import { num, modeTitle, icon, btn, stamp, sect, modes } from './ui.js'
import { tests, dimensions, model, isH, warnings } from './physics.js'
export function line(m) {
  return Array.from({ length: 301 }, (_, i) => m.at((m.total * i) / 300))
    .concat(m.at(m.peakTime))
    .sort((a, b) => a.t - b.t)
}
const nice = (n) => {
  const u = 10 ** Math.floor(Math.log10(Math.max(0.0001, n)))
  return (Math.ceil((n / u) * 2) * u) / 2
}
const labels = [
  ['ε (‰)', 'σ (MPa)'],
  ['t (s)', 'F (kN)'],
  ['Δ (mm)', 'F (kN)'],
]
export function plot(canvas, k, data, ref, live, practice = false) {
  if (!canvas) return
  const w = canvas.clientWidth || 480,
    h = canvas.clientHeight || 236
  if (canvas.width !== w * 2 || canvas.height !== h * 2) {
    canvas.width = w * 2
    canvas.height = h * 2
  }
  const c = canvas.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, w, h)
  c.textAlign = 'left'
  const fresh = live.step !== undefined
  const x = (q) => (fresh ? q.t : k === 0 ? q.eps * 1000 : k === 1 ? q.t : q.delta),
    y = (q) => (fresh ? [q.delta, q.fill, q.volume][k] : k === 0 ? q.s : q.F)
  const all = [...data, ...ref, live]
  const high = (fun) => all.reduce((a, b) => Math.max(a, fun(b)), 0.001)
  const X = nice(high(x) * 1.055),
    Y = nice(high(y) * 1.05)
  const l = Y >= 1000 ? 39 : 31,
    r = w - 12,
    t = 21,
    b = h - 25
  const px = (q) => l + ((r - l) * x(q)) / X,
    py = (q) => b - ((b - t) * y(q)) / Y
  c.font = '500 ' + (w > 360 ? 12 : 10) + 'px "IBM Plex Mono",monospace'
  c.fillStyle = '#a5adb8'
  const fmt = (n, lim) =>
    n === 0
      ? '0'
      : num(n, lim >= 10 ? (n % 1 ? 1 : 0) : lim >= 1 ? 2 : lim > 0.1 ? 3 : 4)
          .replace(/(,\d*?)0+$/, '$1')
          .replace(/,$/, '')
  c.fillText(fresh ? ['h (mm)', 'H (mm)', 'V (L)'][k] : labels[k][1], 1, 11)
  c.textAlign = 'right'
  c.fillText(fresh ? 't (s)' : labels[k][0], w - 1, h - 3)
  c.strokeStyle = '#373c43'
  c.lineWidth = 0.85
  for (let j = 0; j <= 5; j++) {
    const u = j / 5,
      yy = b - (b - t) * u,
      xx = l + (r - l) * u
    c.beginPath()
    c.moveTo(l, yy)
    c.lineTo(r, yy)
    c.moveTo(xx, b)
    c.lineTo(xx, t)
    c.stroke()
    c.textAlign = 'right'
    c.fillText(fmt(Y * u, Y), l - 7, yy + 3)
    c.textAlign = 'center'
    if (j < 5) c.fillText(fmt(X * u, X), xx, h - 7)
  }
  function curve(array, color, dash) {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = dash ? 1.55 : 2.1
    c.setLineDash(dash ? [5, 4] : [])
    for (const q of array) c.lineTo(px(q), py(q))
    c.stroke()
    c.setLineDash([])
  }
  if (!practice) curve(ref, '#939faa', true)
  curve(data, '#ff762a', false)
  c.beginPath()
  c.fillStyle = '#ff782f'
  c.arc(px(live), py(live), 3.7, 0, Math.PI * 2)
  c.fill()
}
export const textInfo = {
  H01: [
    'Resistencia axial de cilindros y cubos. El área es la de la cara cargada.',
    'Prensa de 2.000 kN y platos planos. Verifica las bases, mide la sección y centra la muestra. Cierra la pantalla y aumenta la presión sin impactos hasta el máximo.',
    '0,60 ± 0,20 MPa/s',
    'Revisa centrado, planeidad y patrón de fisuras. Una carga excéntrica reduce el pico. No confundas la resistencia individual con la característica.',
  ],
  H02: [
    'Resistencia de las fibras inferiores a tracción por flexión.',
    'Prisma de 150 × 150 × 600 mm. Luz L de 450 mm y separación s de 150 mm. Asienta los rodillos y reparte la fuerza en dos cargas iguales.',
    '0,04 a 0,06 MPa/s',
    'Con s = L/3 resulta Fmáx L / (b h²). Para una carga central usa s = 0. Comprueba el contacto de los rodillos y la posición de la grieta.',
  ],
  H03: [
    'Resistencia a tracción por compresión diametral de un cilindro.',
    'Mide diámetro y longitud. Alinea las generatrices de carga del cilindro horizontal y coloca ambas bandas. Observa el plano de separación.',
    '0,05 MPa/s como referencia docente',
    'La tracción transversal abre una fisura diametral. Bandas desplazadas y aplastamiento local alteran el resultado.',
  ],
  H04: [
    'Consistencia de hormigón fresco por asentamiento.',
    'Humedece la placa horizontal y el molde, fíjalo y vierte tres capas de un tercio de altura compactada. Distribuye 25 golpes por capa. Penetra ligeramente en la anterior. Enrasa, limpia la base y levanta sin girar.',
    'Retirada en 2 a 5 s. Completa el proceso hasta retirar el molde en 150 s como máximo.',
    'Mide hasta el punto más alto y redondea el asiento a 10 mm. Un corte exige repetir. El ensayo es sensible entre 10 y 210 mm con árido de hasta 40 mm. El modelo viscoplástico estima altura a partir del peso y la tensión umbral. Mantiene el volumen del perfil ideal, sin dinámica de fluidos completa. Véase la tabla 33.5.a del Código Estructural.',
  ],
  A01: [
    'Inestabilidad de una barra esbelta. No es un control de recepción.',
    'Máquina universal, barra y apoyos. Comprueba la longitud libre y elige las coacciones. Carga en compresión y mide la flecha lateral.',
    '0,50 mm/s como ejemplo didáctico',
    'I = π d⁴/64. K vale 1, 0,5, 0,699 o 2 según los vínculos. Euler supone barra perfecta y régimen elástico. Si Pcr supera el límite de la sección, deja de predecir el fallo.',
  ],
  A02: [
    'Aptitud al doblado y a la inversión parcial de la curvatura.',
    'Dobladora y mandril de diámetro D. Doblado simple de 180° con D = 3d hasta 16 mm y 6d por encima. Para doblar 90° y desdoblar 20° usa 5d hasta 16 mm, 8d hasta 25 mm y 10d para diámetros mayores.',
    '6 °/s como ejemplo didáctico',
    'Examina las grietas del extradós. Referencia del Código Estructural, art. 34.2. No se simula el tratamiento de envejecimiento ni la inspección real.',
  ],
  A03: [
    'Comportamiento axial de una barra desde la elasticidad hasta la rotura.',
    'Máquina universal, mordazas y extensómetro. Mide la barra, fija los extremos y ajusta la base de medida. Registra fuerza y alargamiento.',
    '1 mm/s como ejemplo didáctico',
    'E = σ / ε en el tramo lineal. Diferencia fluencia, endurecimiento, máximo y estricción. Evita deslizamiento en mordazas o una rotura fuera de la base medida.',
  ],
}
export const disclaimer = 'Simulación educativa sin validez de certificación experimental.'
export const limits =
  'Modelos mecánicos reducidos sin calibración experimental propia. Contacto y rozamiento equivalentes. Los campos de tensiones son aproximaciones analíticas, sin elementos finitos. La fragmentación y el daño superficial son ilustrativos.'
export function library(p) {
  return (
    Object.entries(tests)
      .map(([k, t]) => {
        const info = textInfo[k]
        return `<details ${k === p.id ? 'open' : ''}><summary><span class="id">${k}</span>${t[0]}</summary><p><strong>${t[1]}</strong></p><p>${info[0]}</p><div class="formula">${t[3]}</div><p>${info[1]}</p><p>Velocidad de referencia · ${info[2]}</p><p>${info[3]}</p></details>`
      })
      .join('') +
    `<h3>Referencias de estudio</h3><p><a target="_blank" rel="noopener" href="https://tienda.aenor.com/p/norma-une-en-12350-2-2020-n0063378">UNE-EN 12350-2:2020</a> para el asiento del hormigón fresco. Tabla 33.5.a del Código Estructural, en mm. Seca 0–20, plástica 30–40, blanda 50–90, fluida 100–150 y líquida 160–210.</p><p>UNE-EN 12390-1:2022 y 12390-2:2020 para geometría, fabricación y curado. UNE 36068 y UNE 36065 para barras soldables. Ediciones de consulta, sin reproducción íntegra de las normas.</p><p><a target="_blank" rel="noopener" href="https://www.boe.es/buscar/doc.php?id=BOE-A-2021-13681">Código Estructural · RD 470/2021</a> · <a target="_blank" rel="noopener" href="https://gdocu.upv.es/alfresco/service/api/internal/shared/node/content/lyu69vyrRoKgrAr2viYBKw?a=true.pdf">Guía UPV 10013 · 2024/25</a> · <a target="_blank" rel="noopener" href="https://riunet.upv.es/bitstreams/1505de3a-354a-4f31-b14a-33690ac2858f/download#page=111">Referencia del laboratorio DCAR</a></p><p>${disclaimer} Recreación independiente de la ETSIE. El modo normativo ofrece ajustes de referencia y advertencias parciales. Los ejercicios son propios.</p><p>${limits}</p>`
  )
}
export function geometryInfo(p) {
  if (p.id === 'H04') return 'Ø 200 / 100 × 300 mm'
  const [x, y, z] = dimensions(p)
  return isH(p)
    ? ['Testigo', 'Cilindro'].includes(p.shape)
      ? 'Ø ' + p.d + ' × ' + (p.id === 'H03' ? p.len : p.height) + ' mm'
      : [x, z, y].join(' × ') + ' mm'
    : 'Ø ' + p.d + ' × ' + p.len + ' mm'
}
export function results(p, m, q) {
  if (p.id === 'H04') return readings(q, m, p)
  const max = q.maxF,
    done = q.done
  const rows = [
    ['Fuerza máxima', num(max) + ' kN'],
    ['Tiempo', stamp(q.t)],
    ['Desplazamiento', num(q.delta, 3) + ' mm'],
    ['Deformación', num(q.eps * 1000, 3) + ' ‰'],
  ]
  if (p.id === 'H01' || !isH(p)) rows.push(['Sección inicial', num(m.area) + ' mm²'])
  if (p.id === 'H02') rows.push(['Luz / separación', p.span + ' / ' + p.spacing + ' mm'])
  if (isH(p)) {
    rows.push([done && !m.limit ? 'Resistencia' : 'Tensión máxima', num((max * 1000) / m.area) + ' MPa'])
    if (p.id === 'H01')
      rows.push(['Acortamiento', num(q.delta, 3) + ' mm'], ['Dilatación', num(q.lateral, 3) + ' mm'])
  } else if (p.id === 'A01') {
    rows.push(
      ['Longitud eficaz', num(p.free * m.K, 1) + ' mm'],
      ['Euler ideal', num(m.critical) + ' kN'],
      ['Flecha lateral', num(q.lateral) + ' mm'],
      ['Euler elástico', m.critical * 1000 < m.fy * m.area * m.loss ? 'Aplicable' : 'Fuera de rango'],
    )
  } else if (p.id === 'A02') {
    rows.push(
      ['Mandril', num(p.mandrel, 0) + ' mm'],
      ['Ángulo', num(q.angle, 1) + '°'],
      ['Grietas', q.damage > 0 ? 'Visibles' : 'Sin indicios'],
    )
  } else {
    const fy = m.fy * m.loss,
      fu = m.fu * m.loss
    rows.push(
      ['E efectivo', num(p.E * m.loss, 1) + ' GPa'],
      ['Límite elástico', (max * 1000) / m.area >= fy ? num(fy) + ' MPa' : 'Pendiente'],
    )
    if (q.r >= 1)
      rows.push(
        ['Resistencia máxima', num(fu) + ' MPa'],
        ['Rm / Re', num(fu / fy, 3)],
        ['Agt', num(m.ep * 100) + ' %'],
      )
    if (done)
      rows.push(
        ['Alargamiento A', num(m.ult * 100) + ' %'],
        ['Reducción local estimada', num(100 * (1 - ((1 - 0.31 * q.eps) * 0.61) ** 2), 1) + ' %'],
      )
  }
  return rows
}
export function setup(p) {
  if (p.id === 'H04') return freshSetup(p)
  const desc = [
    tests[p.id][2],
    p.shape + ' · ' + geometryInfo(p),
    p.rate + ' ' + tests[p.id][4],
    'E = ' + p.E + ' GPa',
  ]
  if (isH(p)) {
    desc.push(
      p.age + ' días · ' + p.cure,
      'a/c ' + p.water + ' · poros ' + p.pores + ' %',
      'Árido ' + p.agg + ' mm · humedad ' + p.humidity + ' %',
      'Fisuración ' + p.crack + ' % · defectos ' + p.flaw + ' %',
    )
    if (p.id === 'H01')
      desc.push('Plato Ø ' + p.plate + ' mm · ' + p.bearing, 'Excentricidad ' + p.eccentric + ' mm')
    if (p.id === 'H02') desc.push('Luz ' + p.span + ' mm · rodillos ' + p.spacing + ' mm')
    if (p.id === 'H03') desc.push('Bandas de reparto')
  } else {
    desc.push(
      'fy ' + p.fy + ' MPa · fu ' + p.fu + ' MPa',
      'Corrosión ' + p.rust + ' % · pérdida ' + p.loss + ' %',
      'Ductilidad ' + p.duct + ' % · defectos ' + p.flaw + ' %',
    )
    if (p.id !== 'A02') desc.push('Longitud libre ' + p.free + ' mm')
    if (p.id === 'A01') desc.push(p.support, 'Imperfección ' + p.bow + ' mm')
    if (p.id === 'A02')
      desc.push(
        'Mandril ' + p.mandrel + ' mm · ' + p.angle + '°',
        p.reverse ? 'Desdoblado de 20°' : 'Doblado simple',
      )
  }
  return desc
}
export const table = (rows) =>
  '<table>' +
  rows.map((c) => '<tr>' + c.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') +
  '</table>'
export function samples(data) {
  const fresh = !!data[0].step
  const rows = data.filter((_, i) => !(i % Math.max(1, Math.floor(data.length / 100))) || i === data.length - 1)
  if (fresh)
    return (
      '<table><thead><tr><th>t (s)</th><th>Capa</th><th>Golpes</th><th>Altura (mm)</th><th>h (mm)</th></tr></thead><tbody>' +
      rows
        .reverse()
        .map(
          (q) =>
            '<tr>' +
            [num(q.t), q.layer, q.blows, num(q.fill, 1), q.lift ? num(q.delta, 1) : '—']
              .map((v) => '<td>' + v + '</td>')
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table>'
    )
  return (
    '<table><thead><tr><th>t (s)</th><th>F (kN)</th><th>σ (MPa)</th><th>Δ (mm)</th><th>ε (‰)</th></tr></thead><tbody>' +
    rows
      .reverse()
      .map(
        (q) =>
          '<tr>' +
          [q.t, q.F, q.s, q.delta, q.eps * 1000]
            .map((n, i) => '<td>' + num(n, i >= 3 ? 4 : 2) + '</td>')
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table>'
  )
}
export function download(url, file) {
  const a = document.createElement('a')
  a.href = url
  a.download = file
  a.click()
}
export function csv(record) {
  const { data, p } = record
  const fresh = p.id === 'H04'
  const header = fresh
    ? ['Tiempo (s)', 'Capa', 'Golpes', 'Altura (mm)', 'Volumen (L)', 'Asiento (mm)', 'Fase']
    : [
        'Tiempo (s)',
        'F (kN)',
        'Tensión (MPa)',
        'Desplazamiento (mm)',
        'Deformación',
        'Máximo (kN)',
        'Flecha/expansión (mm)',
        'Ángulo (°)',
        'Daño',
        'Fase',
      ]
  const rows = data.map((q) =>
    (fresh
      ? [q.t, q.layer, q.blows, q.fill, q.volume, q.delta, q.phase]
      : [q.t, q.F, q.s, q.delta, q.eps, q.maxF, q.lateral, q.angle, q.damage, q.phase]
    ).map((n) => (typeof n === 'number' ? num(n, 7).replaceAll('.', '') : n)),
  )
  const content =
    '\uFEFF' +
    [header, ...rows, [disclaimer], [p.id, p.mat, modeTitle(p), ...setup(p)]]
      .map((r) => r.join(';'))
      .join('\r\n')
  const u = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  download(u, 'ETSIE-' + p.id + '.csv')
  setTimeout(() => URL.revokeObjectURL(u), 1500)
}
export async function pdf(record, graph, notes) {
  const { p, data, image, date } = record,
    m = model(p),
    q = data.at(-1),
    t = tests[p.id]
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF()
  const write = (s, x, y, sz = 10, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(sz)
    doc.text(String(s).replaceAll('‰', ' por mil').replaceAll('−', '-'), x, y)
  }
  doc.setFillColor(25, 27, 30)
  doc.rect(0, 0, 210, 35, 'F')
  doc.setTextColor(255, 123, 54)
  write('ETSIE   /   UPV', 14, 14, 14, true)
  doc.setTextColor(255, 255, 255)
  write(p.id + '    ' + t[0] + '    /    ' + p.mat, 14, 26, 17, true)
  write(date, 154, 14, 9)
  doc.setTextColor(35, 37, 42)
  write(modeTitle(p) + '     |     ' + t[1], 14, 44, 10, true)
  write('Configuración y probeta', 14, 55, 12, true)
  write('Resultados', 113, 55, 12, true)
  setup(p).forEach((v, i) => write(v, 14, 63 + 5.5 * i, 9))
  results(p, m, q).forEach(([k, v], i) => {
    write(k, 113, 63 + 5.5 * i, 8.5)
    write(v, 164, 63 + 5.5 * i, 8.5, true)
  })
  if (image) {
    const { width, height } = doc.getImageProperties(image),
      scale = Math.min(88 / width, 65 / height)
    doc.addImage(image, 'JPEG', 14, 130, width * scale, height * scale)
  }
  doc.setFillColor(32, 35, 39)
  doc.rect(106, 130, 91, 65, 'F')
  doc.addImage(graph, 'PNG', 108, 136, 87, 52)
  write('Muestra y montaje', 14, 201, 9, true)
  write(record.axis || modes[0], 106, 201, 9, true)
  const formula = {
    H04: 'h = 300 mm - altura final del punto más alto',
    H01: 'fc = Fmax / Ac',
    H02: 'fcf = 3 Fmax (L - s) / (2 b h²)',
    H03: 'fct = 2 Fmax / (pi L d)',
    A01: 'Pcr = pi² E I / (K L)²',
    A02: 'e = d / (D + d)',
    A03: 'sigma = F / A0     |     e = dL / L0     |     E = sigma / e',
  }
  write(formula[p.id], 14, 213, 11, true)
  write('Estado    ' + (q.done ? m.mode : q.phase + ' · registro parcial'), 14, 222, 10)
  write('Observaciones', 14, 232, 10, true)
  doc.setFontSize(9)
  doc.text(
    doc
      .splitTextToSize([notes, ...warnings(p, m)].filter(Boolean).join(' · ') || 'Sin observaciones.', 181)
      .slice(0, 5),
    14,
    238,
  )
  doc.setFontSize(8.5)
  doc.text(
    doc.splitTextToSize(
      p.id === 'H04'
        ? 'Estimación viscoplástica sin calibración ni dinámica de fluidos completa. La mezcla, el corte y el colapso se representan con un modelo didáctico. No permite validar la dosificación de una obra.'
        : limits,
      178,
    ),
    14,
    264,
  )
  doc.setDrawColor(225, 111, 46)
  doc.line(14, 279, 196, 279)
  write(disclaimer, 14, 286, 9, true)
  doc.save('ETSIE-' + p.id + '-' + p.mat + '.pdf')
}
