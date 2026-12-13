export async function storage(fn) {
  const db = await new Promise((ok, no) => {
    const req = indexedDB.open('laboratorio-etsie', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('registros', { keyPath: 'key' })
    req.onsuccess = () => ok(req.result)
    req.onerror = () => no(req.error)
  })
  return new Promise((ok, no) => {
    const t = db.transaction('registros', 'readwrite')
    const req = fn(t.objectStore('registros'))
    t.oncomplete = () => {
      ok(req.result)
      db.close()
    }
    t.onabort = t.onerror = () => no(t.error)
  })
}
let ctx, motor, gain
export const sound = {
  enabled: true,
  start() {
    if (!this.enabled) return
    if (!ctx) {
      ctx = new AudioContext()
      motor = ctx.createOscillator()
      gain = ctx.createGain()
      gain.gain.value = 0
      motor.type = 'triangle'
      motor.connect(gain)
      gain.connect(ctx.destination)
      motor.start()
    }
    ctx.resume()
  },
  run(load) {
    if (!ctx) return
    motor.frequency.setTargetAtTime(54 + 23 * load, ctx.currentTime, 0.08)
    gain.gain.setTargetAtTime(this.enabled && load > 0 ? 0.025 + 0.045 * load : 0, ctx.currentTime, 0.04)
  },
  impact(strength = 1) {
    if (!ctx || !this.enabled) return
    const l = (ctx.sampleRate * 0.45) | 0,
      buf = ctx.createBuffer(1, l, ctx.sampleRate),
      d = buf.getChannelData(0)
    for (let i = 0; i < l; i++) {
      let t = i / l
      d[i] =
        ((Math.random() - 0.5) * Math.exp(-t * 14) * 0.64 + Math.sin(243 * t) * Math.exp(-t * 10) * 0.37) *
        strength
    }
    const a = ctx.createBufferSource()
    a.buffer = buf
    a.connect(ctx.destination)
    a.start()
  },
}
