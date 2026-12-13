import './style.css'
import { freshCharts } from './fresh-ui.js'
import { stage } from './stage.js'
import {
  tests,
  fixtures,
  defaults,
  grade,
  adjust,
  model,
  unload,
  isH,
  dimensions,
  grades,
  steels,
  clamp,
  warnings,
} from './physics.js'
import {
  $,
  top,
  side,
  meter,
  timeline,
  viewport,
  icon,
  btn,
  drop,
  sect,
  select,
  field,
  row,
  views,
  tools,
  modes,
  names,
  stamp,
  num,
  norm,
  modeTitle,
} from './ui.js'
import {
  library,
  results,
  plot,
  setup,
  table,
  samples,
  line,
  download,
  csv,
  pdf,
  disclaimer,
  limits,
  geometryInfo,
} from './data.js'
import { storage, sound } from './io.js'

const fresh = () => p.id === 'H04'
const charts = () => (fresh() ? freshCharts : modes)
let replayTime = 0,
  p = defaults(),
  m = model(p),
  mt,
  style = { view: 'Realista', cut: 0, amp: 1 },
  tool = 'orbit',
  other,
  cm,
  curve,
  ref,
  a,
  history,
  otherHistory,
  cursor,
  progress,
  run = false,
  speed = 1,
  last,
  unloading = 0,
  unloadingFrom,
  replay = false,
  finished = false,
  chart = 0,
  advanced = false,
  blur = 9,
  toastTimeout,
  comparison,
  recordKey,
  notes = '',
  picture,
  dialogName,
  exercise,
  practiceDone = false
const dialog = $('dialog'),
  pop = $('#popup')
const s = stage($('#stage'), pick)
const practicing = () => p.mode === 'Prácticas ETSIE' && !practiceDone
const clearMount = () => ({
  mounted: true,
  power: true,
  guard: true,
  fixture: true,
  sensor: true,
  clamped: true,
  rotation: [0, 0, 0],
})
const mounted = () =>
  fresh()
    ? mt.fixture && mt.sensor && mt.mounted
    : mt.mounted &&
      mt.power &&
      mt.guard &&
      mt.fixture &&
      (p.id !== 'A03' || mt.sensor) &&
      (!['A01', 'A03'].includes(p.id) || mt.clamped)
function toast(t) {
  $('#toast').textContent = t
  $('#toast').hidden = false
  clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => ($('#toast').hidden = true), 3400)
}
function modal(title, content, name = '', wide = false) {
  pauseIfNeeded(name)
  dialog.className = wide ? 'wider' : ''
  dialogName = name
  dialog.innerHTML =
    '<h2>' + title + btn('close', 'X', '', 'bare', 'Cerrar') + '</h2><div class="pad">' + content + '</div>'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function pauseIfNeeded(name) {
  if (run && name !== 'monitor' && name !== 'settings') pause()
}
function close() {
  pop.hidden = true
  dialog.close()
  dialogName = ''
  panels()
}
function panels() {
  $('aside#left').classList.remove('open')
  $('#right').classList.remove('open')
}
function menu(el, html) {
  pop.innerHTML = html
  pop.hidden = false
  const r = el.getBoundingClientRect(),
    width = pop.offsetWidth,
    height = pop.offsetHeight
  pop.style.top =
    clamp(
      r.bottom + 7 + height > innerHeight ? r.top - height - 8 : r.bottom + 7,
      5,
      innerHeight - height - 5,
    ) + 'px'
  pop.style.left = clamp(r.left, 6, innerWidth - width - 6) + 'px'
}
function options(el, action, map, selected) {
  menu(
    el,
    Object.entries(map)
      .map(([v, ic]) => btn(action + ':' + v, ic, v, v === selected ? 'mark' : ''))
      .join(''),
  )
}
function pause() {
  run = false
  last = 0
  replayTime = 0
  sound.run(0)
  if (a) render()
}
function newRun(keep = false) {
  run = false
  last = 0
  replayTime = 0
  sound.run(0)
  cursor = 0
  progress = 0
  replay = false
  finished = false
  unloading = 0
  picture = null
  notes = ''
  recordKey = Date.now()
  m = model(p)
  curve = line(m)
  history = [m.at(0)]
  a = history[0]
  if (other) {
    cm = model(other)
    ref = line(cm)
    otherHistory = [cm.at(0)]
  } else {
    cm = null
    ref = curve
    otherHistory = []
  }
  draw(keep)
}
function config(id, mode = p.mode) {
  close()
  mt = clearMount()
  p = defaults(id, mode)
  other = null
  style.view = 'Realista'
  tool = 'orbit'
  advanced = false
  comparison = null
  exercise = { spec: '', rule: '', calc: '', error: '', observation: '' }
  practiceDone = false
  if (practicing())
    Object.assign(mt, {
      mounted: false,
      guard: false,
      power: false,
      sensor: false,
      fixture: false,
      clamped: false,
    })
  newRun()
  s.pickTool(tool)
  if (practicing()) practice()
  window.history.replaceState(null, '', '#' + id)
}
function draw(keep = true) {
  top(p)
  side(p, m, advanced, practicing())
  meter(p, chart)
  timeline(speed, sound.enabled)
  observeGraph()
  build(keep)
}
function build(keep = true) {
  viewport(p, style, tool, m, other)
  s.build(p, m, mt, style, other, keep)
  render()
}
function graph() {
  const prediction = comparison?.data || (other && cursor ? otherHistory.slice(0, cursor + 1) : ref)
  for (const canvas of document.querySelectorAll('#chart,#bigChart'))
    plot(canvas, chart, history.slice(0, cursor + 1), prediction, a, practicing())
}
const resizeGraph = new ResizeObserver(() => graph())
function observeGraph() {
  resizeGraph.disconnect()
  for (const c of document.querySelectorAll('#chart,#bigChart')) resizeGraph.observe(c)
}
function setText(key, val) {
  const node = $('#' + key)
  if (node && node.textContent !== val) node.textContent = val
}
function render() {
  a = history[cursor]
  const b = otherHistory[cursor]
  s.update(a, b, history.slice(0, cursor + 1))
  const done = finished && cursor === history.length - 1
  if (fresh()) {
    setText('F', done ? (m.trueSlump ? num(m.read, 0) : '—') : a.lift ? num(a.delta, 1) : '—')
    setText('s', a.layer)
    setText('eps', a.blows)
    setText('delta', num(a.fill, 1))
    setText('maxF', num(a.volume))
    setText('clock', stamp(a.t))
    setText('status', a.done ? (m.valid ? m.consistency : m.mode) : a.phase)
    setText('mobileF', a.phase)
    setText('mobileS', a.lift ? num(a.delta, 1) + ' mm' : a.blows + ' / ' + p.blows)
    $('.gauge b').style.width = a.delta / 3 + '%'
    document
      .querySelectorAll('.steps button')
      .forEach((el, i) => (el.className = i === a.index ? 'current' : i < a.index ? 'passed' : ''))
  } else {
    const cap = isH(p) ? 2000 : p.id === 'A02' ? Math.ceil(m.peak / 10) * 10 : 1000
    $('.gauge b').style.width = clamp(a.F / cap) * 100 + '%'
    for (const key of ['s', 'F', 'eps', 'maxF', 'delta'])
      setText(key, num(key === 'eps' ? a.eps * 1000 : a[key], key === 'delta' || key === 'eps' ? 3 : 2))
    setText('clock', stamp(a.t))
    setText('limit', num(cap, 0) + ' kN')
    setText('status', mt.mounted ? a.phase : 'En bancada')
    setText('mobileF', num(a.F) + ' kN')
    setText('mobileS', num(a.s) + ' MPa')
  }
  setText(
    'live',
    !mt.power && !fresh()
      ? 'Apagada'
      : done
        ? 'Finalizado'
        : run
          ? replay
            ? 'Historial'
            : 'En curso'
          : cursor
            ? 'Pausa'
            : mounted()
              ? 'Lista'
              : 'Montaje',
  )
  $('#live').className = 'live ' + (run ? 'on' : !mt.power && !fresh() ? 'off' : '')
  setText(
    'forceText',
    'F = ' + num(a.F) + ' kN  ·  ' + (p.id === 'H02' ? '2 × ' + num(a.F / 2) : num(a.F)) + ' kN de reacción',
  )
  if (other && b)
    setText(
      'compareText',
      (done ? 'Fmáx  ·  ' : '') +
        p.mat +
        '  ' +
        num(done ? a.maxF : a.F) +
        ' kN   /   ' +
        other.mat +
        '  ' +
        num(done ? b.maxF : b.F) +
        ' kN',
    )
  if (!fresh())
    $('[data-a="unload"]').title = done ? 'Retirar o volver a colocar la probeta' : 'Descargar antes del pico'
  $('#prediction').hidden = practicing()
  setText('prediction', other ? other.mat : comparison ? comparison.p.mat : 'Modelo')
  const scrub = $('#scrub'),
    end = history.at(-1).t
  const total = Math.max(end, m.total, cm?.total || 0)
  scrub.max = total
  scrub.step = 'any'
  scrub.value = a.t
  scrub.style.setProperty('--v', (a.t / total) * 100 + '%')
  scrub.style.setProperty('--end', (end / total) * 100 + '%')
  const label = done
    ? practicing()
      ? 'Resolver práctica'
      : 'Ver resultados'
    : run
      ? 'Pausar ensayo'
      : !mounted()
        ? 'Preparar equipo'
        : cursor || finished
          ? 'Continuar'
          : 'Iniciar ensayo'
  const start = $('[data-a="start"]')
  if (start.dataset.label !== label || start.dataset.running !== String(run)) {
    start.dataset.running = String(run)
    start.dataset.label = label
    start.innerHTML = icon(done ? 'FileText' : run ? 'Pause' : !mounted() ? 'Wrench' : 'Play', 17) + label
    $('[data-a="play"]').innerHTML = icon(run ? 'Pause' : 'Play', 17)
  }
  graph()
  if (dialog.open && dialogName === 'monitor') refreshMonitor()
}
function add(q, b) {
  history.push(q)
  if (cm) otherHistory.push(b)
  cursor = history.length - 1
}
function advance(dt) {
  let t = a.t
  if (cursor < history.length - 1) {
    const dest = (replayTime || t) + dt
    replayTime = dest
    while (cursor < history.length - 1 && history[cursor + 1].t <= dest + 1e-8) cursor++
    if (cursor === history.length - 1 && finished) {
      run = false
      sound.run(0)
    }
    if (cursor === history.length - 1) {
      replay = false
      replayTime = 0
    }
    render()
    return
  }
  let left = dt
  while (left > 1e-7 && !finished) {
    let step = Math.min(left, 0.05)
    if (!unloading) {
      for (const pt of [
        ...(fresh() ? m.parts.map((x) => x.begin) : []),
        m.peakTime,
        m.total,
        cm?.peakTime || 0,
        cm?.total || 0,
      ]) {
        if (progress < pt - 1e-9 && progress + step > pt) step = pt - progress
      }
    }
    t += step
    left -= step
    if (unloading) {
      const { q, start, duration } = unloadingFrom,
        k = clamp((t - start) / duration)
      const f = unloading === 1 ? 1 - k : k
      add({ ...unload(p, m, q, f), t })
      if (k >= 1 - 1e-7) {
        if (unloading === 1) {
          unloading = 2
          unloadingFrom.start = t
          run = false
          sound.run(0)
          break
        }
        unloading = 0
      }
    } else {
      progress += step
      const q = { ...m.at(progress), t },
        b = cm?.at(progress)
      if (fresh()) {
        if (q.blows > history.at(-1).blows && q.step === 'tamp' && speed <= 2) sound.impact(0.09)
      } else if (!history.at(-1).post && q.post && isH(p)) sound.impact(0.85)
      if (q.done && !history.at(-1).done && p.id === 'A03') sound.impact(0.6)
      add(q, b)
      finished = q.done && (!b || b.done)
    }
  }
  render()
  if (run) sound.run(fresh() ? 0 : 0.22 + (0.78 * a.F) / m.peak)
  if (finished) {
    pause()
    picture = s.image()
    const item = record()
    if (!practicing())
      storage((db) => db.put(item)).catch(() => toast('No se pudo guardar en el navegador. Exporta el CSV.'))
    if (!dialog.open)
      toast(
        practicing()
          ? 'Ensayo terminado · Abre el cuaderno de prácticas'
          : 'Ensayo guardado · Consulta los resultados',
      )
    if (dialog.open && dialogName === 'monitor') monitor()
  }
}
function tick(now) {
  if (run) {
    if (!last) last = now
    const step = Math.min((now - last) / 1000, 0.25) * speed
    if (step >= 0.01) {
      last = now
      advance(step)
    }
  }
  requestAnimationFrame(tick)
}
function play(step = false) {
  if (run && !step) {
    pause()
    return
  }
  if (!mounted()) {
    assembly()
    return
  }
  if (practicing() && (!exercise.spec || !exercise.rule)) {
    practice()
    return
  }
  if (finished && cursor === history.length - 1) {
    cursor = 0
    replayTime = 0
    replay = true
    render()
  }
  sound.start()
  if (step) {
    pause()
    advance(fresh() ? 0.21 : Math.max(0.12, m.total / 160))
    return
  }
  run = true
  last = 0
  replay = cursor < history.length - 1
  render()
}
function change(k, v) {
  if (k === 'blows') v = Math.round(v)
  if (run || (cursor && !finished)) {
    pause()
    toast('Configuración modificada. Se inicia un registro nuevo.')
  }
  if (finished && !mt.mounted) mt = clearMount()
  p[k] = typeof p[k] === 'number' ? Number(v) : k === 'reverse' ? v === 'Doblado-desdoblado' : v
  adjust(p, k)
  if (other) {
    const mat = other.mat
    other = grade({ ...p, mat })
  }
  comparison = null
  practiceDone = false
  newRun(!['len', 'd', 'free', 'height', 'shape', 'b', 'depth'].includes(k))
}
function pick(act, x = 0) {
  if (act === 'can') return !run && (!history.at(-1).t || finished)
  if (act === 'measure') {
    toast('Calibre · ' + geometryInfo(p))
    return
  }
  if (!pick('can')) {
    toast('Detén y reinicia el ensayo para manipular el montaje.')
    return
  }
  if (act === 'guard') {
    mt.guard = !mt.guard
    build()
    return
  }
  if (mt.guard && !finished) {
    toast('Abre la protección en Montaje y equipo.')
    assembly()
    return
  }
  if (act === 'mount' && p.id === 'H01' && p.mode === 'Libre')
    p.eccentric = clamp(Math.round(Math.abs(x)), 0, 25)
  mt.mounted = act === 'mount'
  mt.rotation = [0, 0, 0]
  if (finished) build()
  else newRun()
  s.look(mt.mounted ? 'home' : 'inspect')
  toast(mt.mounted ? 'Probeta colocada' : 'Probeta en la mesa de trabajo')
}
function assembly() {
  if (run) pause()
  if (fresh()) {
    const control = (key, title, yes, no) =>
      '<div class="check">' +
      title +
      btn('freshSwitch:' + key, mt[key] ? 'Check' : 'Plus', mt[key] ? yes : no, mt[key] ? 'ok' : '') +
      '</div>'
    modal(
      'Preparar el material',
      '<p>Fija el molde sobre la placa horizontal y humedécelo sin dejar charcos.</p>' +
        control('mounted', 'Placa base', 'Nivelada', 'Nivelar') +
        control('fixture', 'Molde de 300 mm', 'Fijado', 'Fijar') +
        control('sensor', 'Varilla Ø 16 × 600 mm', 'Lista', 'Instalar') +
        '<div class="check">Molde y placa' +
        btn('damp', 'Check', p.damp ? 'Húmedos' : 'Secos', p.damp ? 'ok' : '') +
        '</div><p>Tres capas de 100 mm tras el picado. Enrasa el borde y retira el molde sin sacudidas. Usa los pasos de la izquierda para revisar cada operación.</p>' +
        btn('close', 'Check', 'Volver al ensayo', 'cta'),
      'assembly',
    )
    return
  }
  const operate = (key, label) =>
    '<div class="check">' +
    label +
    btn(
      'switch:' + key,
      mt[key] ? 'Check' : 'Plus',
      {
        mounted: ['Colocar', 'Retirar'],
        guard: ['Abierta', 'Cerrada'],
        power: ['Apagada', 'Encendida'],
        clamped: ['Abiertas', 'Cerradas'],
      }[key]?.[+mt[key]] || (mt[key] ? 'Instalado' : 'Instalar'),
      mt[key] ? 'ok' : '',
    ) +
    '</div>'
  const id = p.id,
    g = id === 'A01' || id === 'A03'
  modal(
    'Montaje y equipo',
    `<div class="bar"><span class="id">${id}</span><strong>${tests[id][2]}</strong></div>
 ${operate('power', 'Alimentación')}${operate('guard', 'Protección')}${operate('mounted', p.mat + ' · ' + geometryInfo(p))}
 ${!mt.mounted ? '<p>Girar sobre la mesa</p><div class="bar">' + ['X', 'Y', 'Z'].map((x, i) => btn('rot:' + i, 'RotateCw', x + ' ' + mt.rotation[i] + '°', 'outline')).join('') + '</div>' : ''}
 ${operate('fixture', tests[id][6])}${g ? operate('clamped', 'Cierre de mordazas') : ''}${id === 'A03' ? operate('sensor', 'Extensómetro') : ''}
 ${id === 'H01' ? '<div class="callout">' + row(select(p, 'plate', 'Platos', [200, 250, 300, 350], ' mm'), field(p, 'eccentric', 'Excentricidad', 0, 25)) + select(p, 'bearing', 'Contacto', ['Uniforme', 'Lubricado', 'Irregular']) + btn('center', 'Focus', 'Centrar probeta', 'outline') + '</div>' : ''}
 <p>${mounted() ? 'Montaje preparado.' : 'Abre la protección para intervenir. Coloca la probeta, instala los accesorios y cierra antes de aplicar carga.'}</p>
 <div class="bar">${btn('manual', 'Grab', 'Manipular en 3D', 'outline')}${btn('bench', 'Ruler', 'Medir', 'outline')}${btn('close', 'Check', 'Listo', 'cta')}</div>`,
    'assembly',
  )
}
function record() {
  return {
    p: { ...p },
    key: recordKey,
    date: new Date(recordKey).toLocaleString('es-ES'),
    image: picture || s.image(),
    data: history.slice(0, cursor + 1),
    other,
    otherData: otherHistory.slice(0, cursor + 1),
    notes,
    axis: charts()[chart],
  }
}
async function archive() {
  close()
  pause()
  let data
  try {
    data = (await storage((db) => db.getAll())).reverse()
  } catch {
    return toast('Historial no disponible en este navegador.')
  }
  modal(
    'Historial y galería 3D',
    data.length
      ? '<div class="gallery">' +
          data
            .map(
              (r) =>
                `<article class="card"><img src="${r.image}" alt="Muestra ${r.p.mat}"><h3>${r.p.id} · ${tests[r.p.id][0]} · ${r.p.mat}</h3><p>${r.date} · ${r.p.id === 'H04' ? num(r.data.at(-1).delta, 1) + ' mm' : num(r.data.at(-1).maxF) + ' kN'}</p><div class="bar">${btn('load:' + r.key, 'Box', 'Abrir en 3D', 'outline')}${btn('compare:' + r.key, 'GitCompareArrows', 'Comparar', 'outline')}</div></article>`,
            )
            .join('') +
          '</div>'
      : '<p>Al terminar se guarda la muestra en este navegador. También puedes conservar un registro parcial desde Informe.</p>',
    'archive',
    true,
  )
}
async function load(key, compare) {
  const r = await storage((db) => db.get(+key))
  if (compare) {
    if (r.p.id !== p.id) {
      modal(
        'Comparar ensayos',
        '<p>Elige una muestra del mismo ensayo (' +
          p.id +
          ') para comparar magnitudes equivalentes.</p>' +
          btn('archive', 'History', 'Volver', 'outline'),
      )
      return
    }
    comparison = r
    close()
    render()
    monitor()
    return
  }
  config(r.p.id, r.p.mode === 'Prácticas ETSIE' ? 'Normativo' : r.p.mode)
  p = r.p
  other = r.other
  style.view = other ? 'Comparativo' : 'Realista'
  newRun()
  recordKey = r.key
  history = r.data
  otherHistory = r.otherData
  cursor = history.length - 1
  finished = history[cursor].done
  progress = history[cursor].t
  picture = r.image
  notes = r.notes
  practiceDone = true
  render()
}
function monitor() {
  if (practicing()) {
    practice()
    return
  }
  const q = history[cursor],
    title = q.done ? 'Resultados del ensayo' : 'Monitor de adquisición'
  const name = tests[p.id]
  modal(
    title,
    `<div class="bar"><b class="id">${p.id}</b><strong>${name[0]} · ${p.mat}</strong><span class="muted">${geometryInfo(p)} · ${modeTitle(p)}</span><div class="push"></div>${btn('save', 'Save', 'Guardar', 'outline')}${btn('csv', 'Download', 'CSV', 'outline')}${btn('pdf', 'FileDown', 'PDF', 'cta')}</div>
 <div class="monitor"><div><div class="bar">${sect('Registro', 'ChartSpline')}<div class="push"></div>${btn('axis', 'RefreshCcw', charts()[chart], 'outline')}</div>
 <div class="plot"><canvas id="bigChart"></canvas></div><div class="legend"><span>${p.mat}</span><span>${other?.mat || comparison?.p.mat || 'Modelo'}</span></div>
 <div id="measurements" class="scroller"></div>
 <div class="formula">${name[3]}<div id="substitution"></div></div>
 <p>${name[1]} · ${name[2]}</p><p>${setup(p).slice(2).join('  ·  ')}</p></div>
 <div>${sect('Lecturas', 'Activity')}<div id="analysis"></div><div id="outcome"></div>
 <textarea aria-label="Observaciones" id="notes" placeholder="Observaciones de la práctica…" maxlength="380"></textarea></div></div>
 <div class="bar">${btn('monitorPlay', 'Play', run ? 'Pausar' : 'Reproducir', 'outline')}${btn('gallery', 'Box', 'Inspeccionar en 3D', 'outline')}${btn('archive', 'GitCompareArrows', 'Comparar', 'outline')}</div>
 <p class="note">${disclaimer} ${limits}</p>`,
    'monitor',
    true,
  )
  $('#notes').value = notes
  observeGraph()
  graph()
  refreshMonitor()
}
function refreshMonitor() {
  if (!$('#analysis')) return
  $('#analysis').innerHTML = table(results(p, m, a))
  $('#measurements').innerHTML = samples(history.slice(0, cursor + 1))
  const b = otherHistory[cursor] || comparison?.data.at(-1)
  $('#outcome').innerHTML =
    '<div class="callout">' +
    (a.done ? m.mode : a.phase) +
    ' · ' +
    (fresh() ? num(a.delta, 1) + ' mm' : num(a.F) + ' kN') +
    (fresh() && a.done && !m.valid
      ? '<p>Sin clasificación válida. Repite el ensayo con una muestra nueva.</p>'
      : '') +
    (b
      ? '<p>' +
        (other?.mat || comparison.p.mat) +
        (fresh() ? ' · ' + num(b.delta, 1) + ' mm' : ' · Fmáx ' + num(b.maxF) + ' kN') +
        '</p>'
      : '') +
    '</div>' +
    warnings(p, m)
      .map((w) => '<p class="warn">' + w + '</p>')
      .join('')
  if (a.done && picture)
    $('#outcome').insertAdjacentHTML('beforeend', '<img alt="Estado al finalizar" src="' + picture + '">')
  setText(
    'substitution',
    fresh()
      ? a.lift
        ? '300 − ' + num(a.fill, 1) + ' = ' + num(a.delta, 1) + ' mm'
        : 'Pendiente de retirada'
      : isH(p)
        ? num(a.maxF * 1000, 1) + ' N / ' + num(m.area, 1) + ' mm² = ' + num((a.maxF * 1000) / m.area) + ' MPa'
        : p.id === 'A01'
          ? 'K = ' + num(m.K, 3) + ' · L = ' + p.free + ' mm'
          : p.id === 'A02'
            ? 'd = ' + p.d + ' mm · D = ' + p.mandrel + ' mm'
            : num(a.F * 1000, 1) + ' N / ' + num(m.area, 1) + ' mm² = ' + num(a.s) + ' MPa',
  )
}

function practice() {
  const done = a.done,
    raw = (key) => exercise[key] || ''
  const quiz = (key, title, list) =>
    '<label class="field">' +
    title +
    '<div class="input"><select aria-label="' +
    title +
    '" data-quiz="' +
    key +
    '"><option value="">Selecciona una opción</option>' +
    list.map((k) => '<option ' + (k === raw(key) ? 'selected' : '') + '>' + k + '</option>').join('') +
    '</select></div></label>'
  const choices = [
    'Cubo o cilindro vertical',
    'Prisma',
    'Cilindro horizontal',
    'Hormigón fresco',
    'Barra metálica',
  ]
  const rules = [...new Set(Object.values(tests).map((v) => v[1].split(' · ')[0]))]
  modal(
    'Práctica · ' + tests[p.id][0],
    `<p>Materiales de Construcción III · Ejercicio propio para la ETSIE</p>
 ${quiz('spec', '1. Muestra adecuada', choices)}
 ${quiz('rule', '2. Referencia principal', rules)}
 <p>3. ${fresh() ? 'Prepara placa, molde y varilla antes de empezar.' : 'Instala la muestra con la protección abierta, comprueba los accesorios y cierra antes de arrancar.'}</p>
 ${done ? '<p>4. ' + (fresh() ? 'Altura = ' + num(a.fill, 1) + ' mm · ' : 'Fmáx = ' + num(a.maxF, 4) + ' kN · ') + geometryInfo(p) + '</p><label class="field">Calcula ' + (fresh() ? 'el asiento redondeado a 10 mm' : isH(p) ? 'la resistencia en MPa' : p.id === 'A01' ? 'Pcr de Euler en kN' : p.id === 'A02' ? 'la deformación exterior teórica en %' : 'Rm en MPa') + '<div class="input"><input type="number" step="any" data-quiz="calc" value="' + raw('calc') + '"></div></label>' + quiz('error', '5. ¿Qué alteraría la validez del ensayo?', fresh() ? ['Humedecer la placa', 'Girar el cono al extraerlo', 'Enrasar el borde'] : ['Registrar el máximo', 'Descentrar la probeta', 'Medir las dimensiones']) + '<textarea id="observ" placeholder="Interpreta los resultados y la forma final de la muestra."></textarea><p id="feedback"></p>' + btn('evaluate', 'Check', 'Finalizar y corregir', 'cta') : btn('assembly', 'Wrench', 'Preparar equipo', 'cta')}`,
    'practice',
  )
  if (done) $('#observ').value = exercise.observation
}
function evaluate() {
  const spec = [
    'Cubo o cilindro vertical',
    'Prisma',
    'Cilindro horizontal',
    'Hormigón fresco',
    'Barra metálica',
  ][isH(p) ? Object.keys(tests).indexOf(p.id) : 4]
  const rule = tests[p.id][1].split(' · ')[0]
  const answer = fresh()
    ? m.read
    : p.id === 'A01'
      ? m.critical
      : p.id === 'A02'
        ? (100 * p.d) / (p.d + p.mandrel)
        : (a.maxF * 1000) / m.area
  const checks = [
    exercise.spec === spec,
    exercise.rule === rule,
    Math.abs(Number(exercise.calc) - answer) < Math.max(0.02, answer * 0.02),
    exercise.error === (fresh() ? 'Girar el cono al extraerlo' : 'Descentrar la probeta'),
  ]
  if (!exercise.calc || !exercise.error || !exercise.observation.trim()) {
    setText('feedback', 'Completa el cálculo, el error y tu interpretación.')
    return
  }
  practiceDone = true
  notes = exercise.observation
  draw()
  storage((db) => db.put(record())).catch(() => toast('Exporta el informe para guardar una copia.'))
  modal(
    'Corrección de la práctica',
    '<p>Aciertos · ' +
      checks.filter(Boolean).length +
      ' de 4. Interpretación para revisión docente.</p>' +
      table([
        ['Probeta', spec],
        ['Método', rule],
        ['Resultado', num(answer)],
        ['Error', fresh() ? 'Girar el cono al extraerlo' : 'Descentrar la probeta'],
      ]) +
      '<p>' +
      m.mode +
      '</p>' +
      btn('report', 'FileText', 'Ver informe', 'cta'),
  )
}
function settings() {
  modal(
    'Ajustes del laboratorio',
    '<label class="field">Desenfoque del fondo<input type="range" min="0" max="18" value="' +
      blur +
      '" data-style="blur"></label><div class="check">Sonido mecánico' +
      btn(
        'sound',
        sound.enabled ? 'Volume2' : 'VolumeX',
        sound.enabled ? 'Activado' : 'Silenciado',
        'outline',
      ) +
      '</div><p>El tiempo de simulación y la velocidad de carga se regulan por separado. La ampliación de las deformaciones solo afecta al visor.</p><p>' +
      disclaimer +
      '</p>',
    'settings',
  )
}
function help() {
  modal(
    'Guía rápida',
    `<h3>Preparar</h3><p>Elige el ensayo en la ficha superior izquierda y ajusta la muestra. «Montaje y equipo» permite abrir la pantalla, retirar la probeta, cambiar accesorios y encender la máquina.</p><h3>Observar</h3><p>Arrastra para orbitar. Usa la rueda para acercarte, el botón derecho para desplazarte y un doble clic para enfocar una pieza. El menú junto al encuadre abre la vista del laboratorio y de la mesa.</p><h3>Ensayar</h3><p>Espacio inicia o pausa. La flecha derecha avanza un paso. Cambia la velocidad temporal en la barra inferior. Desplaza el cursor hacia atrás para revisar lo registrado.</p><p>La flecha de descarga permite descargar y volver a cargar antes del pico. Cada cambio de material o parámetros reinicia la adquisición.</p><h3>Analizar</h3><p>«Informe» y la ampliación de la gráfica abren el monitor de adquisición en directo. Usa el historial para inspeccionar roturas o superponer curvas del mismo ensayo.</p><p>${disclaimer}</p>`,
    'help',
  )
}
function styleChange(view) {
  if (view === 'Comparativo' && practicing()) {
    toast('Comparación disponible tras finalizar la práctica.')
    return
  }
  const rebuild = !!other || view === 'Comparativo'
  style.view = view
  if (view === 'Comparativo') {
    const options = isH(p) ? grades : steels
    other = grade({ ...p, mat: options[(options.indexOf(p.mat) + 2) % options.length] })
    mt = clearMount()
  } else other = null
  comparison = null
  if (rebuild) newRun()
  else build()
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button[data-a]')
  if (!el) {
    pop.hidden = true
    if (e.target === dialog && e.offsetX < 0) close()
    return
  }
  const [key, v] = el.dataset.a.split(':')
  pop.hidden = true
  switch (key) {
    case 'close':
      close()
      break
    case 'main':
      panels()
      s.look()
      break
    case 'mobileNav':
      menu(
        el,
        btn('test', 'Boxes', 'Cambiar ensayo') +
          btn('report', 'Activity', 'Monitor de adquisición') +
          btn('library', 'BookOpen', 'Biblioteca') +
          btn('archive', 'History', 'Historial') +
          btn('help', 'CircleHelp', 'Ayuda') +
          btn('settings', 'Settings', 'Ajustes'),
      )
      break
    case 'mode':
      options(el, 'modePick', names, p.mode)
      break
    case 'modePick':
      config(p.id, v)
      break
    case 'test':
      menu(
        el,
        Object.entries(tests)
          .map(
            ([k, t]) =>
              (k === 'H01' ? '<small>Hormigón</small>' : k === 'A01' ? '<small>Acero corrugado</small>' : '') +
              btn('testPick:' + k, null, '<b class="id">' + k + '</b>' + t[0], k === p.id ? 'mark' : ''),
          )
          .join(''),
      )
      break
    case 'testPick':
      config(v)
      break
    case 'archive':
      await archive()
      break
    case 'load':
    case 'compare':
      await load(v, key === 'compare')
      break
    case 'graph':
    case 'report':
      monitor()
      break
    case 'library':
      modal('Biblioteca normativa', library(p), 'library')
      break
    case 'settings':
      settings()
      break
    case 'help':
      help()
      break
    case 'practice':
      practice()
      break
    case 'evaluate':
      evaluate()
      break
    case 'leftPanel':
    case 'rightPanel': {
      const node = key === 'leftPanel' ? $('#left') : $('#right'),
        visible = node.classList.contains('open')
      panels()
      node.classList.toggle('open', !visible)
      break
    }
    case 'closePanels':
      panels()
      break
    case 'custom':
      change('shape', 'A medida')
      break
    case 'shape':
      if (v !== p.shape) change('shape', v)
      else toast(geometryInfo(p))
      break
    case 'advanced':
      advanced = !advanced
      side(p, m, advanced, practicing())
      if (advanced) $('.more').scrollIntoView({ block: 'center', behavior: 'smooth' })
      break
    case 'assembly':
      assembly()
      break
    case 'switch': {
      if (!['power', 'guard'].includes(v) && mt.guard && !finished) {
        $('.check button[data-a="switch:guard"]').textContent = 'Abrir primero'
        return
      }
      if (history.at(-1).t && v !== 'guard' && v !== 'power' && !finished) {
        close()
        toast('Reinicia para cambiar el montaje.')
        return
      }
      mt[v] = !mt[v]
      mt.rotation = [0, 0, 0]
      sound.start()
      sound.impact(0.15)
      build()
      assembly()
      break
    }
    case 'center':
      change('eccentric', 0)
      assembly()
      break
    case 'rot':
      mt.rotation[v] = (mt.rotation[v] + 45) % 360
      build()
      s.look('inspect')
      assembly()
      break
    case 'manual':
    case 'bench':
      close()
      tool = key === 'bench' ? 'measure' : 'grab'
      if (tool === 'grab') mt.guard = false
      if (tool === 'measure' && !mt.mounted) mt.mounted = true
      s.pickTool(tool)
      build()
      s.look(tool === 'measure' ? 'sample' : mt.mounted ? 'home' : 'inspect')
      toast(
        tool === 'measure'
          ? 'Calibre · ' + geometryInfo(p)
          : 'Arrastra la muestra o suéltala sobre el eje de carga.',
      )
      break
    case 'tool':
      tool = v
      s.pickTool(v)
      viewport(p, style, tool, m, other)
      render()
      if (v === 'measure') pick('measure')
      if (v === 'grab') toast('Abre la protección antes de mover la probeta.')
      break
    case 'view':
      options(el, 'viewPick', fresh() ? { Realista: 'Box', Sección: 'Scan' } : views, style.view)
      break
    case 'viewPick':
      styleChange(v)
      break
    case 'other':
      menu(
        el,
        (isH(p) ? grades : steels)
          .filter((x) => x !== p.mat)
          .map((x) => btn('otherPick:' + x, null, x, x === other.mat ? 'mark' : ''))
          .join(''),
      )
      break
    case 'otherPick':
      other = grade({ ...p, mat: v })
      newRun()
      break
    case 'amp':
      menu(el, [1, 2, 5, 10].map((n) => btn('amplify:' + n, null, '×' + n)).join(''))
      break
    case 'amplify':
      style.amp = +v
      build()
      break
    case 'capture':
      download(s.image(), 'ETSIE-' + p.id + '.jpg')
      break
    case 'max':
      document.body.classList.toggle('big')
      viewport(p, style, tool, m, other)
      requestAnimationFrame(() => s.look())
      break
    case 'zin':
    case 'zout':
      s.zoom(key === 'zin' ? 0.22 : -0.29)
      break
    case 'focus':
      s.look()
      break
    case 'camera':
      menu(
        el,
        ['home', 'sample', 'front', 'side', 'lab', 'room', 'inspect', 'monitor']
          .map((a, i) =>
            btn(
              'look:' + a,
              null,
              [
                fresh() ? 'Cono de Abrams' : 'Cámara de carga',
                fresh() ? 'Detalle del vertido' : 'Detalle de probeta',
                'Alzado frontal',
                'Vista lateral',
                'Equipo completo',
                'Laboratorio',
                'Mesa de trabajo',
                'Consola de adquisición',
              ][i],
            ),
          )
          .slice(0, fresh() ? 6 : 8)
          .join(''),
      )
      break
    case 'look':
      s.look(v)
      break
    case 'chart':
      menu(
        el,
        charts()
          .map((n, i) => btn('chartPick:' + i, 'ChartSpline', n, i === chart ? 'mark' : ''))
          .join(''),
      )
      break
    case 'chartPick':
    case 'axis':
      chart = v === undefined ? (chart + 1) % 3 : +v
      meter(p, chart)
      observeGraph()
      render()
      if (dialog.open) monitor()
      break
    case 'start':
      if (finished && cursor === history.length - 1) monitor()
      else {
        panels()
        play()
      }
      break
    case 'phase':
    case 'nextPhase': {
      if (!mounted()) {
        assembly()
        break
      }
      if (practicing() && (!exercise.spec || !exercise.rule)) {
        practice()
        break
      }
      pause()
      const i = key === 'phase' ? Number(v) : Math.max(0, a.index)
      const part = m.parts[i]
      const dest = key === 'phase' ? part.begin : part.begin + part.duration
      if (history.at(-1).t < dest) {
        cursor = history.length - 1
        a = history[cursor]
        advance(dest - a.t)
      } else {
        cursor = history.findLastIndex((q) => q.t <= dest + 0.0001)
        render()
      }
      if (key === 'phase') {
        panels()
        play()
      }
      break
    }
    case 'freshSwitch':
      mt[v] = !mt[v]
      newRun()
      assembly()
      break
    case 'damp':
      p.damp = !p.damp
      newRun()
      assembly()
      break
    case 'play':
      play()
      break
    case 'step':
      play(true)
      break
    case 'reset':
      if (p.mode === 'Prácticas ETSIE') {
        config(p.id)
        break
      }
      mt = clearMount()
      newRun()
      break
    case 'speed':
      menu(
        el,
        [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50]
          .map((n) => btn('speedPick:' + n, null, n + '×', n === speed ? 'mark' : ''))
          .join(''),
      )
      break
    case 'speedPick':
      speed = +v
      timeline(speed, sound.enabled)
      render()
      break
    case 'sound':
      sound.enabled = !sound.enabled
      if (sound.enabled) {
        sound.start()
        sound.impact(0.08)
      } else sound.run(0)
      timeline(speed, sound.enabled)
      render()
      if (dialog.open) settings()
      break
    case 'unload': {
      if (finished) {
        mt.guard = false
        mt.mounted = !mt.mounted
        build()
        s.look(mt.mounted ? 'home' : 'inspect')
        toast(mt.mounted ? 'Muestra en el equipo' : 'Muestra retirada a la mesa')
        break
      }
      if (!a.F || a.r >= 1 || other || unloading || cursor < history.length - 1) {
        toast('Descarga disponible antes del pico en un ensayo individual con carga.')
        break
      }
      unloading = 1
      unloadingFrom = { q: a, start: a.t, duration: Math.min(4, Math.max(1, a.t * 0.25)) }
      run = true
      last = 0
      break
    }
    case 'monitorPlay':
      play()
      if (dialogName === 'monitor')
        el.innerHTML = icon(run ? 'Pause' : 'Play') + (run ? 'Pausar' : 'Reproducir')
      break
    case 'gallery':
      close()
      s.look(mt.mounted ? 'sample' : 'inspect')
      break
    case 'save':
      await storage((db) => db.put(record()))
      el.innerHTML = icon('Check') + 'Guardado'
      break
    case 'csv':
      csv(record())
      break
    case 'pdf':
      await pdf(record(), $('#bigChart').toDataURL(), notes)
      break
  }
})
document.addEventListener('input', (e) => {
  const el = e.target
  if (el.id === 'scrub') {
    const next = +el.value
    pause()
    cursor = history.findLastIndex((q) => q.t <= next + 0.0001)
    if (cursor < 0) cursor = 0
    render()
  } else if (el.id === 'notes') notes = el.value
  else if (el.id === 'observ') exercise.observation = el.value
  else if (el.dataset.quiz) exercise[el.dataset.quiz] = el.value
  else if (el.dataset.style) {
    if (el.dataset.style === 'blur') {
      blur = +el.value
      s.setBlur(blur)
    } else {
      style.cut = +el.value
      s.build(p, m, mt, style, other, true)
      s.update(a, otherHistory[cursor])
    }
  } else if (el.type === 'range' && el.dataset.p) {
    $('.rate input').value = el.value
    el.style.setProperty('--v', ((el.value - el.min) / (el.max - el.min)) * 100 + '%')
  }
})
document.addEventListener('change', (e) => {
  const el = e.target,
    k = el.dataset.p
  if (!k) return
  let val = el.value
  if (el.type === 'number' || el.type === 'range') val = clamp(Number(val), Number(el.min), Number(el.max))
  change(k, val)
  if (dialog.open && dialogName === 'assembly') assembly()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    pop.hidden = true
    panels()
    if (document.body.classList.contains('big')) $('[data-a="max"]').click()
  }
  if (dialog.open || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName) || e.repeat) return
  if (e.code === 'Space') {
    e.preventDefault()
    play()
  }
  if (e.code === 'ArrowRight') play(true)
})
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest('.shape')
  if (el) e.dataTransfer.setData('application/x-etsie', el.dataset.a.split(':')[1])
})
$('#stage').addEventListener('dragover', (e) => e.preventDefault())
$('#stage').addEventListener('drop', (e) => {
  e.preventDefault()
  const shape = e.dataTransfer.getData('application/x-etsie')
  if (shape && !run) {
    mt.mounted = true
    change('shape', shape)
    s.look()
    toast('Muestra centrada en el equipo')
  }
})
dialog.addEventListener('close', () => {
  if (dialog.open) return
  dialogName = ''
  dialog.innerHTML = ''
  observeGraph()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
if (s) {
  config(Object.hasOwn(tests, location.hash.slice(1)) ? location.hash.slice(1) : 'H01')
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1)
    if (Object.hasOwn(tests, id) && p.id !== id) config(id)
  })
  requestAnimationFrame(tick)
}
if (import.meta.env.DEV) {
  window.s = s
  Object.defineProperty(window, '__THREE_GAME_DIAGNOSTICS__', {
    configurable: true,
    get: () => ({ renderer: s.stats() }),
  })
  window.__THREE_GAME_TEST_HOOKS__ = {
    setState: (state) => {
      pause()
      if (state === 'rotura') advance(m.total)
      if (state === 'activo') advance(m.total * 0.79)
    },
  }
}
