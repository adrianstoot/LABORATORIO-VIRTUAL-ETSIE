import test from 'node:test'
import assert from 'node:assert/strict'
import {
  tests,
  defaults,
  grade,
  adjust,
  model,
  unload,
  diameters,
  grades,
  steels,
  fixtures,
  mandrel,
} from '../src/physics.js'
const near = (x, y) => assert(Math.abs(x - y) < 1e-6, x + ' ≠ ' + y)
for (const id of Object.keys(tests))
  test(id + ' · estabilidad de parámetros y continuidad temporal', () => {
    for (const mat of id[0] === 'H' ? grades : steels) {
      for (const d of id[0] === 'H' ? [75, 150, 200] : diameters) {
        for (const cfg of [
          {},
          { age: 3, rust: 50, loss: 23, crack: 10, flaw: 18, water: 0.76, reverse: true, spacing: 0 },
          { age: 90, water: 0.35, pores: 1, d: 200, b: 200, shape: 'Cubo' },
        ]) {
          if (cfg.shape && id !== 'H01') continue
          const p = adjust(grade({ ...defaults(id), mat, d, ...cfg }))
          const m = model(p)
          let top = 0
          for (let i = 0; i <= 200; i++) {
            const a = m.at((m.total * i) / 200)
            for (const [k, v] of Object.entries(a))
              if (typeof v === 'number') assert(Number.isFinite(v) && v >= -1e-6, id + '/' + k + ' ' + v)
            assert(a.F <= a.maxF + 0.00001)
            assert(a.maxF >= top - 0.00001, 'máximo acumulado en ' + id + ' ' + top + ' > ' + a.maxF)
            top = a.maxF
          }
          assert(m.at(m.total).done)
          near(m.at(0).F, 0)
        }
      }
    }
  })
test('Compresión de cilindro y parada de la prensa', () => {
  const m = model(defaults()),
    a = m.at(m.total)
  near((a.maxF * 1000) / (Math.PI * 75 ** 2), 38)
  const h = model({ ...defaults(), shape: 'Cubo', mat: 'HA-50', b: 200 })
  assert(h.limit)
  near(h.at(h.total).F, 2000)
})
test('Flexión central y en tercios', () => {
  const p = defaults('H02'),
    t = model(p),
    c = model({ ...p, spacing: 0 })
  near(t.stress, (t.peak * 1000 * p.span) / p.b / p.depth ** 2)
  near(c.peak, (t.peak * 2) / 3)
})
test('Tracción indirecta', () => {
  const p = defaults('H03'),
    m = model(p)
  near(m.stress, (2 * m.peak * 1000) / (Math.PI * p.d * p.len))
})
test('Euler ideal y amplificación por imperfecciones', () => {
  const p = defaults('A01'),
    m = model(p)
  near(m.critical, (Math.PI ** 3 * 200000 * p.d ** 4) / 64 / p.free ** 2 / 1000)
  near(model({ ...p, support: fixtures[1] }).critical, m.critical * 4)
  assert(model({ ...p, bow: 4 }).peak < m.peak)
})
test('Mandriles · tablas 34.2.b y 34.2.c', () => {
  for (const [d, f, g] of [
    [16, 3, 5],
    [20, 6, 8],
    [25, 6, 8],
    [32, 6, 10],
  ]) {
    near(mandrel({ d }), d * f)
    near(mandrel({ d, reverse: true }), d * g)
  }
})
test('Tracción uniaxial, descarga y rotura', () => {
  const p = defaults('A03'),
    m = model(p),
    a = m.at(m.start + 0.5)
  near(a.s / a.eps, p.E * 1000)
  near(m.at(m.peakTime).s, p.fu)
  near(unload(p, m, a, 0).delta, 0)
  near(m.at(m.total).F, 0)
  near(m.at(m.total).eps, p.duct / 100)
})

test('Abrams · tres capas, 75 golpes, volumen y asiento', () => {
  const p = defaults('H04'),
    m = model(p)
  near(m.volume, Math.PI * 1.75)
  assert.equal(m.parts.filter((s) => s.step === 'tamp').length, 3)
  for (const part of m.parts.filter((s) => s.step === 'tamp'))
    assert.equal(m.at(part.begin + part.duration - 0.1).blows, 25)
  const q = m.at(m.total)
  assert(m.total < 150 && m.valid)
  near(300 - q.fill, q.delta)
  near(q.volume, m.volume)
  assert.equal(m.read, Math.round(q.delta / 10) * 10)
  assert.equal(m.read, 100)
  assert.equal(m.consistency, 'Fluida · F')
  assert(model({ ...p, water: 0.41 }).settlement < m.settlement)
  assert(model({ ...p, additive: 0.7 }).settlement > m.settlement)
  assert(!model({ ...p, blows: 19 }).valid)
  assert(!model({ ...p, rate: 7 }).valid)
  assert(!model({ ...p, tilt: 6 }).trueSlump)
  assert(!model({ ...p, yieldPa: 180, water: 0.8, additive: 2 }).trueSlump)
})
