import { freshSide, freshMeter } from './fresh-ui.js'
import {
  createElement,
  Activity,
  History,
  BookOpen,
  Settings2,
  Settings,
  CircleHelp,
  ChevronDown,
  ChevronRight,
  Box,
  Boxes,
  SlidersHorizontal,
  RotateCcw,
  RotateCw,
  Move3d,
  Maximize,
  Minimize,
  Camera,
  Orbit,
  Hand,
  Grab,
  Ruler,
  Scan,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  StepForward,
  Volume2,
  VolumeX,
  ShieldCheck,
  FlaskConical,
  GraduationCap,
  Square,
  FileDown,
  ChartSpline,
  ChartNoAxesCombined,
  ArrowDownUp,
  MoveVertical,
  TrendingUp,
  Timer,
  GitCompareArrows,
  Maximize2,
  Layers,
  Axis3d,
  Wrench,
  Check,
  Plus,
  Minus,
  X,
  Power,
  Eye,
  ArrowDownToLine,
  TriangleAlert,
  Info,
  Save,
  FolderOpen,
  PanelLeft,
  PanelRight,
  BookText,
  Focus,
  FileText,
  Download,
  ArrowRight,
  Microscope,
  RefreshCcw,
  Ellipsis,
  ArrowUpFromLine,
  ArrowDown,
  ArrowUp,
  Cylinder,
  PackageOpen,
  MousePointer2,
} from 'lucide'
import { tests, fixtures, diameters, grades, steels, dimensions, isH, warnings } from './physics.js'
const ico = {
  Activity,
  History,
  BookOpen,
  Settings2,
  Settings,
  CircleHelp,
  ChevronDown,
  ChevronRight,
  Box,
  Boxes,
  SlidersHorizontal,
  RotateCcw,
  RotateCw,
  Move3d,
  Maximize,
  Minimize,
  Camera,
  Orbit,
  Hand,
  Grab,
  Ruler,
  Scan,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  StepForward,
  Volume2,
  VolumeX,
  ShieldCheck,
  FlaskConical,
  GraduationCap,
  Square,
  FileDown,
  ChartSpline,
  ChartNoAxesCombined,
  ArrowDownUp,
  MoveVertical,
  TrendingUp,
  Timer,
  GitCompareArrows,
  Maximize2,
  Layers,
  Axis3d,
  Wrench,
  Check,
  Plus,
  Minus,
  X,
  Power,
  Eye,
  ArrowDownToLine,
  TriangleAlert,
  Info,
  Save,
  FolderOpen,
  PanelLeft,
  PanelRight,
  BookText,
  Focus,
  FileText,
  Download,
  ArrowRight,
  Microscope,
  RefreshCcw,
  Ellipsis,
  ArrowUpFromLine,
  ArrowDown,
  ArrowUp,
  Cylinder,
  PackageOpen,
  MousePointer2,
}
export const $ = (s) => document.querySelector(s)
export const icon = (name, size = 17) =>
  name
    ? createElement(ico[name], { width: size, height: size, 'stroke-width': 1.8, 'aria-hidden': 'true' })
        .outerHTML
    : ''
export const btn = (act, ic, txt = '', cls = '', title = '', size = 17) =>
  `<button data-a="${act}" class="${cls}" ${title ? 'title="' + title + '" aria-label="' + title + '"' : ''}>${icon(ic, size)}${txt}</button>`
export const drop = (act, ic, txt, cls = '') => btn(act, ic, txt + icon('ChevronDown', 14), 'drop ' + cls)
export const num = (n, d = 2) =>
  Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d })
export const stamp = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':') +
  ',' +
  String(Math.floor(100 * (t % 1))).padStart(2, '0')
export const names = { Normativo: 'ShieldCheck', Libre: 'FlaskConical', 'Prácticas ETSIE': 'GraduationCap' }
export const logo = `<svg width="37" height="39" viewBox="0 0 42 46" fill="currentColor"><path d="M21 0 41 11.5 21 23 1 11.5ZM1 16 19 26.4V33L1 22.5ZM1 27 19 37.5V45L1 34.5ZM23 26.4 41 16V34.5L23 45Z"/></svg>`
export function top(p) {
  $('header').innerHTML =
    `<div class="brand">${logo}<strong>ETSIE</strong><span>UPV</span></div><i></i><div class="brandtext">Laboratorio de materiales</div>
 <nav>${btn('main', 'Box', 'Simulador', 'active')}${btn('archive', 'History', 'Historial')}${btn('library', 'BookOpen', 'Biblioteca')}</nav>
 <div class="push"></div>${drop('mode', names[p.mode], '<span>' + (p.mode === 'Prácticas ETSIE' ? p.mode : 'Modo ' + p.mode.toLowerCase()) + '</span>', 'mode')}
 <i></i>${btn('help', 'CircleHelp', '', 'bare', 'Ayuda', 19)}${btn('settings', 'Settings', '', 'bare', 'Ajustes', 19)}${btn('mobileNav', 'Ellipsis', '', 'mobile', 'Menú')}`
}
export const field = (p, k, label, min, max, unit = 'mm', step = 1, lock = false) =>
  `<label class="field">${label}<div class="input"><input aria-label="${label}" type="number" step="${step}" min="${min}" max="${max}" data-p="${k}" value="${p[k]}" ${lock ? 'disabled' : ''}><span>${unit}</span></div></label>`
export const select = (p, k, label, choices, suffix = '', prefix = '', extra = '') =>
  `<label class="field">${label}<div class="input">${extra}<select aria-label="${label}" data-p="${k}">${choices.map((v) => `<option value="${v}" ${v === p[k] ? 'selected' : ''}>${prefix}${v}${suffix}</option>`).join('')}</select>${icon('ChevronDown', 15)}</div></label>`
export const row = (...fields) => '<div class="row">' + fields.join('') + '</div>'
export const sect = (txt, ic, add = '') => `<div class="sect">${icon(ic, 16)}${txt}${add}</div>`
export const modeTitle = (p) =>
  p.mode === 'Prácticas ETSIE'
    ? 'Práctica ETSIE'
    : p.mode === 'Libre'
      ? 'Experimental'
      : p.id === 'A01'
        ? 'Didáctico'
        : 'Referencia normativa'
export const norm = (p) => tests[p.id][1].split(' · ')[0].split(':')[0]
export function advanced(p) {
  const f = (...a) => field(p, ...a)
  return (
    (isH(p)
      ? row(
          select(p, 'cure', 'Curado', ['Húmedo', 'Al aire', 'Deficiente']),
          f('water', 'Agua / cemento', 0.3, 0.85, '', 0.01),
        ) +
        row(f('pores', 'Porosidad', 1, 22, '%'), f('agg', 'Árido máx.', 4, 32)) +
        row(f('humidity', 'Humedad', 0, 100, '%'), f('crack', 'Fisuración previa', 0, 80, '%'))
      : row(f('fy', 'Límite elástico', 300, 650, 'MPa'), f('fu', 'Resistencia máx.', 330, 880, 'MPa')) +
        row(f('rust', 'Corrosión', 0, 100, '%'), f('loss', 'Sección perdida', 0, 60, '%')) +
        row(f('duct', 'Ductilidad', 8, 30, '%'), f('bow', 'Imperfección', 0.05, 15, 'mm', 0.05))) +
    row(f('E', 'Módulo E', isH(p) ? 12 : 150, isH(p) ? 58 : 230, 'GPa', 0.1), f('flaw', 'Defectos', 0, 80, '%'))
  )
}
function rate(p) {
  const [, , , formula, unit] = tests[p.id]
  const high = p.id === 'H01' ? 1.2 : isH(p) ? 0.15 : p.id === 'A02' ? 30 : 5
  const low = p.id === 'H01' ? 0.1 : isH(p) ? 0.01 : p.id === 'A02' ? 1 : 0.1
  return `<div class="rate"><div>Velocidad de carga</div>${field(p, 'rate', '', low, high, unit, isH(p) ? 0.01 : 0.1)}</div><input aria-label="Regular velocidad de carga" data-p="rate" type="range" min="${low}" max="${high}" step="${isH(p) ? 0.01 : 0.1}" value="${p.rate}" style="--v:${((p.rate - low) / (high - low)) * 100}%">`
}
function geometry(p) {
  const { id, shape } = p,
    choices = id === 'H01' ? ['Cilindro', 'Cubo', 'Testigo'] : [shape]
  return `<div class="tagline">Geometría${id === 'H01' ? btn('custom', null, shape === 'A medida' ? '✓ A medida' : 'A medida', 'link') : ''}</div><div class="shapes">${choices.map((k) => `<button class="shape ${k === shape ? 'chosen' : ''}" data-a="shape:${k}" draggable="true" aria-label="${k}" title="Arrastrar al área de ensayo"><span class="sample ${k}"><b></b></span><span>${{ Cilindro: id === 'H03' ? 'Cilindro horizontal' : 'Cilíndrica', Cubo: 'Cúbica', Prisma: 'Prismática', Barra: 'Barra corrugada', Testigo: 'Testigo' }[k]}</span></button>`).join('')}</div>`
}
export function side(p, m, open, practicing) {
  if (p.id === 'H04') {
    $('#left').innerHTML = freshSide(p, m, open, practicing)
    return
  }
  const h = isH(p),
    { id, shape } = p
  const f = (...a) => field(p, ...a)
  const dims = h
    ? id === 'H01'
      ? shape === 'Cubo'
        ? f('b', 'Arista', 70, 200)
        : shape === 'A medida'
          ? row(f('b', 'Ancho', 75, 195), f('depth', 'Canto', 75, 195)) + f('height', 'Altura', 75, 380)
          : row(f('d', 'Diámetro', 75, 200), f('height', 'Altura', 90, 400))
      : id === 'H02'
        ? row(f('b', 'Ancho', 80, 200), f('depth', 'Canto', 80, 200)) + f('len', 'Longitud', 350, 800)
        : row(f('d', 'Diámetro', 75, 200), f('len', 'Longitud', 100, 365))
    : row(select(p, 'd', 'Diámetro', diameters, ' mm'), f('len', 'Longitud', 240, 1500)) +
      (id !== 'A02' ? f('free', 'Longitud libre', 120, 1400) : '')
  const extra =
    id === 'H01'
      ? row(select(p, 'plate', 'Platos', [200, 250, 300, 350], ' mm'), f('eccentric', 'Excentricidad', 0, 25)) +
        select(p, 'bearing', 'Contacto', ['Uniforme', 'Lubricado', 'Irregular'])
      : id === 'H02'
        ? row(f('span', 'Luz', 180, 750), f('spacing', 'Separación', 0, 620))
        : id === 'A01'
          ? select(p, 'support', 'Apoyos', fixtures)
          : id === 'A02'
            ? select(p, 'reverse', 'Modalidad', ['Doblado simple', 'Doblado-desdoblado']).replace(
                'value="Doblado-desdoblado"',
                'value="Doblado-desdoblado" ' + (p.reverse ? 'selected' : ''),
              ) +
              row(
                f('mandrel', 'Mandril', 10, 420, 'mm', 1, p.mode !== 'Libre'),
                f('angle', 'Ángulo', 30, 180, '°', 1, p.mode !== 'Libre'),
              )
            : ''
  const a = $('#left'),
    scroll = a.scrollTop
  a.innerHTML = `<h2>${icon('SlidersHorizontal', 19)}Configuración${btn('closePanels', 'X', '', 'mobile', 'Cerrar')}</h2>
 <div class="pad">
 ${drop('test', null, `<b class="id">${id}</b><span><strong>${tests[id][0]}</strong><small>${practicing ? 'Identifica la norma' : norm(p)}</small></span>`, 'test')}
 ${p.mode === 'Prácticas ETSIE' ? btn('practice', 'GraduationCap', 'Cuaderno de prácticas', 'outline wide') : ''}
 ${sect('Probeta', 'Box')}
 ${select(p, 'mat', 'Material', h ? grades : steels, '', h ? 'Hormigón  ' : 'Acero  ', '<b class="texture ' + (h ? '' : 'metal') + '"></b>')}
 ${geometry(p)}
 ${dims}
 ${h ? select(p, 'age', 'Edad del hormigón', [3, 7, 14, 28, 56, 90], ' días') : ''}
 ${btn('advanced', open ? 'Minus' : 'Plus', 'Propiedades avanzadas', 'more')}
 ${open ? advanced(p) + (h && !practicing ? '<p class="note">Resistencia estimada a  ' + p.age + ' días · ' + num(m.fc) + ' MPa</p>' : '') : ''}
 ${sect('Parámetros de ensayo', 'Settings2')}
 ${rate(p)}${id !== 'H01' ? extra : ''}
 ${id === 'H01' && open ? extra : ''}
 ${warnings(p, m)
   .map((w) => '<p class="warn">' + icon('TriangleAlert', 14) + w + '</p>')
   .join('')}
 ${btn('assembly', 'Wrench', 'Montaje y equipo' + icon('ChevronRight', 15), 'outline wide mount')}
 </div>`
  a.scrollTop = scroll
}
export const views = {
  Realista: 'Box',
  Tensiones: 'Layers',
  Deformaciones: 'Move3d',
  Sección: 'Scan',
  Fisuración: 'Activity',
  Fuerzas: 'ArrowDownUp',
  Comparativo: 'GitCompareArrows',
}
export const tools = {
  orbit: ['Orbit', 'Orbitar'],
  pan: ['Hand', 'Desplazar'],
  grab: ['Grab', 'Manipular probeta'],
  measure: ['Ruler', 'Calibre digital'],
}
export function viewport(p, style, tool, m, other) {
  const { view, cut, amp } = style
  $('#overlay').innerHTML = `<div class="cameraTop">${drop('view', views[view], view, 'glass')}
 ${view === 'Sección' && p.id !== 'H04' ? '<label class="glass small">Corte <input type="range" data-style="cut" min="-90" max="90" value="' + cut + '"></label>' : view === 'Deformaciones' ? drop('amp', null, '×' + amp, 'glass') : view === 'Comparativo' ? drop('other', null, other.mat, 'glass') : ''}
 <div class="push"></div><div class="glass">${btn('capture', 'Camera', '', '', 'Guardar imagen', 18)}<i></i>${btn('max', document.body.classList.contains('big') ? 'Minimize' : 'Maximize', '', '', 'Ampliar vista', 18)}</div></div>
 <div class="info3d">${view === 'Tensiones' ? '<div class="glass small">Campo aproximado · MPa<span class="scale">−' + num(m.stress, 1) + ' <b></b> +' + num(m.stress, 1) + '</span></div>' : view === 'Comparativo' ? '<span class="glass small" id="compareText"></span>' : view === 'Fuerzas' ? '<div class="glass small" id="forceText"></div>' : view === 'Fisuración' ? '<div class="glass small">Daño estimado · gris a rojo</div>' : ''}</div>
 <svg class="gizmo" viewBox="-39 -39 78 78">${['X', 'Y', 'Z'].map((k, i) => `<g stroke="${['#ff7156', '#8fe580', '#79b7ff'][i]}"><line x1="0" y1="0" stroke-width="2"/><text dominant-baseline="middle" text-anchor="middle" fill="${['#ff7156', '#8fe580', '#79b7ff'][i]}" stroke="none">${k}</text></g>`).join('')}<circle r="3" fill="white"/></svg>
 <div class="floatbar glass">${Object.entries(tools)
   .filter(([k]) => p.id !== 'H04' || !['grab', 'measure'].includes(k))
   .map(([k, [ic, title]]) => btn('tool:' + k, ic, '', tool === k ? 'selected' : '', title, 19))
   .join(
     '',
   )}<i></i>${btn('zin', 'ZoomIn', '', '', 'Acercar', 19)}${btn('zout', 'ZoomOut', '', '', 'Alejar', 19)}<i></i>${btn('focus', 'Scan', '', '', 'Encuadrar máquina', 19)}${btn('camera', 'ChevronDown', '', 'cam', 'Más vistas', 15)}</div>
 <div class="mobiInstruments"><span id="mobileF"></span><span id="mobileS"></span></div>`
}
export const modes = ['Tensión – Deformación', 'Fuerza – Tiempo', 'Fuerza – Desplazamiento']
export function meter(p, chart) {
  if (p.id === 'H04') {
    $('#right').innerHTML = freshMeter(p, chart)
    return
  }
  const data = [
    ['MoveVertical', 'Tensión', 's', 'MPa'],
    ['ArrowDownUp', 'Desplazamiento', 'delta', 'mm'],
    ['Activity', 'Deformación', 'eps', '‰'],
    ['TrendingUp', 'Fuerza máxima', 'maxF', 'kN'],
  ]
  $('#right').innerHTML =
    `<h2>${icon('Activity', 20)}Instrumentación<span class="live" id="live"></span>${btn('closePanels', 'X', '', 'mobile', 'Cerrar')}</h2>
 <div class="readings"><div class="primaryMeter"><div>Fuerza aplicada</div><div class="large"><span id="F">0,00</span><em>kN</em></div><div class="gauge"><b></b></div><div class="limits"><span>0</span><span id="limit"></span></div></div>
 <div class="rows">${data.map(([i, l, k, u]) => `<div>${icon(i, 16)}${l}<b id="${k}"></b><small>${u}</small></div>`).join('')}</div>
 <div class="chartHead">${drop('chart', null, modes[chart])}${btn('graph', 'Maximize2', '', 'bare', 'Ampliar gráfica', 16)}</div>
 <div class="plot"><canvas id="chart"></canvas></div>
 <div class="legend"><span>Ensayo</span><span id="prediction">Modelo</span></div></div>
 <div class="actions"><div class="status">Probeta <b id="status"></b></div><div class="buttons">${btn('start', 'Play', 'Iniciar ensayo', 'cta')}${btn('unload', 'ArrowUpFromLine', '', 'outline', 'Descargar probeta', 20)}</div></div>`
}
export function timeline(speed, sound) {
  $('footer').innerHTML = `${btn('leftPanel', 'PanelLeft', '', 'mobile', 'Configuración')}
 <div class="playback">${btn('reset', 'RotateCcw', '', '', 'Reiniciar', 19)}${btn('play', 'Play', '', 'player', 'Reproducir o pausar', 18)}${btn('step', 'StepForward', '', '', 'Avanzar un paso', 18)}</div>
 <i></i><time id="clock">00:00,00</time><div class="scrub"><input type="range" aria-label="Revisar el historial" min="0" max="1000" value="0" id="scrub"></div>
 ${drop('speed', null, speed + '×', 'speed')}${btn('sound', sound ? 'Volume2' : 'VolumeX', '', '', 'Sonido', 19)}
 <i></i>${btn('report', 'FileText', 'Informe', 'report')}${btn('rightPanel', 'PanelRight', '', 'mobile', 'Instrumentación')}`
}
