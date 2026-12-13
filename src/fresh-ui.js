import { btn, icon, sect, drop, row, field, select, num } from './ui.js'
import { warnings, tests } from './physics.js'
export const freshCharts = ['Asiento – Tiempo', 'Altura – Tiempo', 'Volumen – Tiempo']
export function freshSide(p, m, open, practicing) {
  const f = (...a) => field(p, ...a)
  return `<h2>${icon('SlidersHorizontal', 19)}Configuración${btn('closePanels', 'X', '', 'mobile', 'Cerrar')}</h2><div class="pad">
 ${drop('test', null, '<b class="id">H04</b><span><strong>Cono de Abrams</strong><small>' + (practicing ? 'Identifica la norma' : 'UNE-EN 12350-2') + '</small></span>', 'test')}
 ${p.mode === 'Prácticas ETSIE' ? btn('practice', 'GraduationCap', 'Cuaderno de prácticas', 'outline wide') : ''}
 ${sect('Hormigón fresco', 'Cylinder')}
 ${row(f('water', 'Agua / cemento', 0.32, 0.82, '', 0.01), f('agg', 'Árido máx.', 4, 40))}
 ${f('additive', 'Superplastificante', 0, 2, '%', 0.05)}
 ${btn('advanced', open ? 'Minus' : 'Plus', 'Propiedades avanzadas', 'more')}
 ${open ? row(f('rho', 'Densidad', 2000, 2700, 'kg/m³'), f('temp', 'Temperatura', 5, 42, '°C')) + row(f('yieldPa', 'Umbral base', 180, 1900, 'Pa'), f('viscosity', 'Viscosidad', 10, 95, 'Pa·s')) + '<p class="note">Parámetros efectivos del modelo viscoplástico. El asiento es orientativo.</p>' : ''}
 ${sect('Procedimiento', 'Settings2')}
 ${row(f('blows', 'Golpes por capa', 8, 40, '', 1, p.mode !== 'Libre'), f('rate', 'Retirada', 1, 9, 's', 0.5))}
 ${p.mode === 'Libre' ? f('tilt', 'Desviación vertical', 0, 12, '°') : ''}
 ${warnings(p, m)
   .map((w) => '<p class="warn">' + icon('TriangleAlert', 14) + w + '</p>')
   .join('')}
 <div class="steps">${m.parts.map((a, i) => '<button data-a="phase:' + i + '"><span>' + String(i + 1).padStart(2, '0') + '</span>' + a.title + icon('ChevronRight', 13) + '</button>').join('')}</div>
 ${btn('assembly', 'Wrench', 'Preparar el material' + icon('ChevronRight', 15), 'outline wide mount')}</div>`
}
export function freshMeter(p, chart) {
  const data = [
    ['Layers', 'Capa', 's', '/ 3'],
    ['ArrowDownToLine', 'Golpes', 'eps', '/ ' + p.blows],
    ['MoveVertical', 'Altura', 'delta', 'mm'],
    ['Cylinder', 'Volumen', 'maxF', 'L'],
  ]
  return `<h2>${icon('Activity', 20)}Consistencia<span class="live" id="live"></span>${btn('closePanels', 'X', '', 'mobile', 'Cerrar')}</h2>
 <div class="readings"><div class="primaryMeter"><div>Asiento del hormigón</div><div class="large"><span id="F">—</span><em>mm</em></div><div class="gauge"><b></b></div><div class="limits"><span>0</span><span id="limit">300 mm</span></div></div>
 <div class="rows">${data.map(([i, l, k, u]) => '<div>' + icon(i, 16) + l + '<b id="' + k + '"></b><small>' + u + '</small></div>').join('')}</div>
 <div class="chartHead">${drop('chart', null, freshCharts[chart])}${btn('graph', 'Maximize2', '', 'bare', 'Ampliar gráfica', 16)}</div>
 <div class="plot"><canvas id="chart"></canvas></div><div class="legend"><span>Ensayo</span><span id="prediction">Modelo</span></div></div>
 <div class="actions"><div class="status">Fase <b id="status"></b></div><div class="buttons">${btn('start', 'Play', 'Iniciar ensayo', 'cta')}${btn('nextPhase', 'StepForward', '', 'outline', 'Completar esta fase', 19)}</div></div>`
}
export function readings(q, m, p) {
  const rows = [
    ['Tiempo', num(q.t) + ' s'],
    ['Golpes', q.blows + ' / ' + p.blows],
    ['Altura', num(q.fill, 1) + ' mm'],
    ['Volumen', num(q.volume, 2) + ' L'],
    ['Retirada', num(q.lift * p.rate, 1) + ' s'],
  ]
  if (q.lift) rows.push(['Asiento calculado', num(q.delta, 1) + ' mm'])
  if (q.done) {
    rows.push(['Forma', m.mode])
    if (m.trueSlump) rows.push(['Lectura a 10 mm', m.read + ' mm'])
    rows.push(['Consistencia', m.valid ? m.consistency : 'No clasificable'])
  }
  return rows
}
export function freshSetup(p) {
  return [
    'Mesa de consistencia',
    'Cono Ø 200 / 100 × 300 mm',
    'Tres capas · ' + p.blows + ' golpes/capa',
    'Retirada ' + p.rate + ' s · inclinación ' + p.tilt + '°',
    'Placa ' + (p.damp ? 'húmeda' : 'seca'),
    'a/c ' + p.water + ' · aditivo ' + p.additive + ' %',
    'Árido ' + p.agg + ' mm · ' + p.temp + ' °C',
    'Densidad ' + p.rho + ' kg/m³',
    'Viscosidad ' + p.viscosity + ' Pa·s · umbral ' + p.yieldPa + ' Pa',
  ]
}
