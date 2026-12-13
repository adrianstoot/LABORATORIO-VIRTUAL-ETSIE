import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import {
  V,
  rad,
  frame,
  apparatus,
  room,
  group,
  dispose,
  mesh,
  box,
  cyl,
  steel,
  black,
  paint,
  chrome,
  label,
  batch,
} from './workshop.js'
import { abrams } from './abrams.js'
import { console3D } from './instrument.js'
import { sample } from './specimen.js'
import { dimensions, clamp, isH, defaults, model } from './physics.js'
export function stage(host, onPick) {
  const surface = document.createElement('canvas')
  const gl = surface.getContext('webgl2', {
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  if (!gl) {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<main class="unavailable"><h2>Laboratorio de materiales</h2><p>El navegador no ha podido activar WebGL 2. Comprueba la aceleración gráfica o abre el laboratorio en otro navegador actualizado.</p></main>',
    )
    document.body.classList.add('noWebGL')
    return null
  }
  const renderer = new T.WebGLRenderer({
    canvas: surface,
    context: gl,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  const el = renderer.domElement
  const loading = host.querySelector('#loading')
  el.addEventListener('webglcontextlost', () => {
    loading.textContent = 'Recuperando el contexto gráfico…'
    loading.hidden = false
  })
  el.addEventListener('webglcontextrestored', () => {
    loading.hidden = true
    dirty = true
  })
  host.prepend(el)
  renderer.info.autoReset = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 1, 16000)
  scene.background = new T.Color(0x99a3ae)
  const controls = new OrbitControls(camera, el)
  controls.enableDamping = true
  controls.dampingFactor = 0.16
  controls.minDistance = 7
  controls.maxDistance = 4950
  controls.zoomToCursor = true
  controls.maxPolarAngle = Math.PI * 0.92
  let dirty = true,
    blur = 9,
    tool = 'orbit',
    p,
    m,
    mt,
    view,
    cut,
    amp,
    main,
    fixture,
    body,
    stakes,
    previous,
    arrows,
    caliper,
    comparison
  let fresh,
    display,
    dragged = null,
    down,
    focus = 'home'
  controls.addEventListener('change', () => (dirty = true))
  T.DefaultLoadingManager.onLoad = () => {
    loading.hidden = true
    dirty = true
  }
  const env = new T.PMREMGenerator(renderer)
  const tmp = env.fromScene(new RoomEnvironment(), 0.03)
  scene.environment = tmp.texture
  new HDRLoader().load(import.meta.env.BASE_URL + 'university_workshop_hdri.hdr', (hdr) => {
    hdr.mapping = T.EquirectangularReflectionMapping
    scene.environment = hdr
    scene.background = hdr
    scene.environmentIntensity = 0.56
    scene.backgroundIntensity = 0.7
    scene.environmentRotation.y = scene.backgroundRotation.y = 1.1
    tmp.dispose()
    env.dispose()
    dirty = true
    host.dataset.hdr = 'ready'
  })
  scene.add(new T.HemisphereLight(0xbfdfff, 0xada396, 0.54))
  const sun = new T.DirectionalLight(0xf3faff, 2.4)
  sun.position.set(-1250, 825, 880)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { near: 20, far: 3200, left: -790, right: 790, top: 958, bottom: -864 })
  const shadowSize = innerWidth < 740 ? 1024 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.normalBias = 0.65
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 4
  scene.add(sun)
  const rim = new T.DirectionalLight(0xc0e2ff, 2.6)
  rim.position.set(1, 1, -2)
  scene.add(rim)
  room(scene)
  const staticLab = group(scene)
  for (const [id, X, Z, ang] of [
    ['H02', -2380, 30, 0.4],
    ['A03', 2270, 640, -0.4],
    ['A02', 1480, 2320, -1.85],
  ]) {
    const q = defaults(id),
      a = group(staticLab, X, 0, Z)
    a.rotation.y = ang
    frame(a, q, true)
    apparatus(a, q, { fixture: true, guard: true, clamped: true }).update(model(q).at(0), 1)
  }
  staticLab.traverse((o) => (o.castShadow = false))
  // Profundidad del búfer en mm. El muestreo se limita al fondo, fuera de la zona enfocada.
  const target = new T.WebGLRenderTarget(1, 1, {
    type: gl.getExtension('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    samples: Math.min(gl.getParameter(gl.MAX_SAMPLES), innerWidth < 740 ? 2 : 4),
    depthTexture: new T.DepthTexture(1, 1),
  })
  const post = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    tex: { value: target.texture },
    depth: { value: target.depthTexture },
    size: { value: new T.Vector2() },
    focus: { value: 1 },
    blur: { value: blur },
  }
  const pass = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;
 uniform sampler2D tex,depth;
 uniform vec2 size;
 uniform float focus,blur;
 void main(){
  float z=1./(1.-texture2D(depth,v).x*(1.-1./16000.));
  float b=blur*smoothstep(.15,.83,1.-focus/z);
  vec3 c=texture2D(tex,v).rgb;
  if(b>.18){
   vec3 sum=c;
   vec2 offset=vec2(0.,1.);
   for(int i=1;i<=28;i++){
    offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
    vec2 sampleUV=v+offset*sqrt(float(i)/28.)*b/size;
    sum+=texture2D(tex,sampleUV).rgb;
   }
   c=sum/29.;
  }
  c*=vec3(.88,.965,1.13)*(1.12-.96*dot(v-.5,v-.5));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), pass))
  function render() {
    if (!dirty) return
    dirty = false
    renderer.info.reset()
    const dist = camera.position.distanceTo(controls.target)
    staticLab.visible = innerWidth >= 740 || dist > 2020 || Math.abs(controls.target.x) > 900
    uniforms.focus.value = dist
    uniforms.blur.value = blur
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, flat)
    const inv = camera.quaternion.clone().invert()
    for (let i = 0; i < 3; i++) {
      const v = V(+(i === 0), +(i === 1), +(i === 2)).applyQuaternion(inv)
      const a = host.querySelectorAll('.gizmo g')[i]
      if (a) {
        a.firstChild.setAttribute('x2', v.x * 23)
        a.firstChild.setAttribute('y2', -v.y * 23)
        a.lastChild.setAttribute('transform', 'translate(' + v.x * 29 + ',' + -v.y * 29 + ')')
      }
    }
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const dpr = Math.min(devicePixelRatio, w < 600 ? 1.35 : 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    target.setSize(Math.floor(w * dpr), Math.floor(h * dpr))
    uniforms.size.value.set(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    dirty = true
  }
  new ResizeObserver(resize).observe(host)
  resize()
  function look(at = 'home') {
    if (!p) return
    if (p.id === 'H04') {
      const lateral = at === 'side' ? 1.57 : at === 'front' ? 0 : at === 'room' ? 0.73 : 0.24
      const lift = at === 'sample' ? 0.91 : at === 'front' ? 0.018 : at === 'room' ? 0.52 : 0.32
      const f =
        at === 'sample'
          ? Math.max(385, 326 / camera.aspect)
          : at === 'room'
            ? 2520
            : at === 'lab'
              ? 1460
              : Math.max(721, 813 / camera.aspect)
      const dist = f / (2 * Math.tan((camera.fov * rad) / 2))
      controls.target.set(at === 'sample' ? 0 : -62, at === 'sample' ? 209 : 200, 0)
      controls.update()
      camera.position
        .copy(controls.target)
        .add(
          V(
            Math.sin(lateral) * Math.cos(lift),
            Math.sin(lift),
            Math.cos(lateral) * Math.cos(lift),
          ).multiplyScalar(dist),
        )
      controls.update()
      dirty = true
      return
    }
    const [x, y, z] = dimensions(p),
      bend = p.id === 'A02',
      H = bend ? 80 : y / 2
    const aspect = camera.aspect
    let f = Math.max(
      isH(p) ? y + 477 : y + 390,
      (bend ? x * 1.32 : x + 195) / aspect,
      Math.min(710, 584 / aspect),
    )
    if (comparison) f = Math.max(f, 1450 / aspect)
    if (at === 'sample')
      f = bend ? Math.max(330, p.mandrel * 1.6) : Math.max(y * 1.51, ((x + 0.15 * z) * 1.62) / aspect)
    if (at === 'room') f = 2460
    if (at === 'lab') f = Math.max(1810, y + 1470, 1800 / aspect)
    if (at === 'inspect') f = Math.max(y * 1.91, ((x + 0.12 * z) * 1.68) / aspect)
    const side =
      at === 'side'
        ? 1.57
        : at === 'front'
          ? 0
          : at === 'room'
            ? 0.73
            : bend
              ? 0.185
              : p.id === 'H03'
                ? 0.53
                : 0.215
    const h = at === 'room' ? 0.43 : at === 'front' || bend ? 0.02 : at === 'sample' ? 0.09 : 0.185
    const dist = f / (2 * Math.tan((camera.fov * rad) / 2))
    controls.target.set(
      at === 'inspect' ? -850 : at === 'lab' ? 140 : 0,
      at === 'room' ? 45 : at === 'inspect' ? y / 2 + 42 : at === 'lab' ? -58 : at === 'sample' ? H : H - 18,
      at === 'inspect' ? -1620 : 0,
    )
    controls.update()
    if (at === 'monitor' && !comparison) {
      const x = p.id === 'H02' ? 833 : 596
      controls.target.set(x, 99, 130)
      camera.position.set(x - 170, 174, 760)
    } else
      camera.position
        .copy(controls.target)
        .add(V(Math.sin(side) * Math.cos(h), Math.sin(h), Math.cos(side) * Math.cos(h)).multiplyScalar(dist))
    controls.update()
    dirty = true
    focus = at
  }
  function build(q, simulation, assembly, style, comparisonP, keep = false) {
    p = q
    m = simulation
    mt = assembly
    view = style.view
    cut = style.cut
    amp = style.amp
    dispose(main)
    main = group(scene)
    comparison = null
    fresh = null
    if (p.id === 'H04') {
      body = null
      fixture = null
      caliper = null
      fresh = abrams(main, p, m, style, mt)
      if (!keep) look()
      dirty = true
      return
    }
    const spacing = p.id === 'H02' ? 565 : p.id === 'A02' ? Math.max(420, p.len * 0.6) : 395
    function unit(param, M, X) {
      const a = group(main, X, 0, 0)
      frame(a, param)
      const fx = apparatus(a, param, mt)
      const ob = sample(a, param, view, cut, M)
      return { a, fx, ob }
    }
    if (comparisonP) {
      const other = model(comparisonP)
      comparison = { ...unit(comparisonP, other, spacing), model: other, p: comparisonP }
    }
    const first = unit(p, m, comparison ? -spacing : 0)
    display = comparison ? () => {} : console3D(first.a, p, m, [p.id === 'H02' ? 833 : 596, 64, 130])
    fixture = first.fx
    body = first.ob
    stakes = first.a
    const [x, y, z] = dimensions(p)
    arrows = group(stakes)
    if (view === 'Fuerzas') {
      const isT = p.id === 'A03',
        flex = p.id === 'H02'
      for (const side of [-1, 1]) {
        const u = side * (isT ? 1 : -1),
          dist = flex ? (side > 0 ? p.spacing : p.span) : 0
        for (const X of dist ? [-dist / 2, dist / 2] : [0]) {
          const arrow = new T.ArrowHelper(
            V(0, u, 0),
            V(X, (side > 0 ? y : 0) - u * 110, z / 2 + 45),
            102,
            side === 1 ? 0xff6a00 : 0x32bcff,
            34,
            22,
          )
          arrows.add(arrow)
        }
      }
    }
    caliper = group(stakes)
    const measurement = p.id === 'H02' ? p.depth : p.id === 'A02' ? p.d : x
    const a = p.id === 'H02' || p.id === 'A02'
    caliper.position.set(0, p.id === 'A02' ? 0 : y / 2, z / 2 + 15)
    if (a) caliper.rotation.z = Math.PI / 2
    const jaw = group(caliper)
    box(jaw, 24, 0, 0, measurement + 145, 12, 6, chrome)
    for (const s of [-1, 1]) box(jaw, s * (measurement / 2 + 3), -10, -9, 6, 46, 26, steel)
    box(jaw, measurement / 2 + 15, 0, 8, 66, 34, 16, black, 2)
    label(jaw, measurement / 2 + 15, 0, 17, 57, 20, measurement.toFixed(2), '#141617', '#bcd1ac')
    batch(jaw)
    caliper.visible = tool === 'measure'
    if (!keep) look()
    dirty = true
  }
  function update(a, other, points) {
    previous = a
    if (fresh) {
      fresh(a)
      dirty = true
      return
    }
    display(a, points)
    const [x, y] = dimensions(p)
    const factor = view === 'Deformaciones' ? amp : 1
    fixture.update(a, factor)
    body.update(a, factor)
    body.root.position.set(p.id === 'H01' ? p.eccentric : 0, p.id === 'A02' ? 0 : y / 2, 0)
    body.root.rotation.set(0, 0, 0)
    if (!mt.mounted) {
      body.root.position.set(-850, y / 2 + 42, -1620)
      if (p.id === 'A02') body.root.position.y = 42 + p.d / 2
      body.root.rotation.set(...mt.rotation.map((t) => t * rad))
      const extents = new T.Box3().setFromObject(body.root, true)
      body.root.position.y += 42 - extents.min.y
    }
    if (comparison) {
      const b = other || comparison.model.at(a.t)
      comparison.fx.update(b, factor)
      comparison.ob.update(b, factor)
      comparison.ob.root.position.y = p.id === 'A02' ? 0 : dimensions(comparison.p)[1] / 2
    }
    caliper.visible = tool === 'measure' && mt.mounted
    arrows.visible = a.F > 0
    for (const [j, v] of arrows.children.entries()) {
      const length = 28 + (84 * a.F) / m.peak
      v.setLength(length, 20, 15)
      if (p.id === 'A02') {
        const theta = a.angle * rad
        const normal = V(-Math.sin(theta), Math.cos(theta), 0).multiplyScalar(j ? -1 : 1)
        const R = (p.d + p.mandrel) * 0.5
        v.position.set(R * Math.sin(theta), R * (1 - Math.cos(theta)), 62).addScaledVector(normal, -length - 4)
        v.setDirection(normal)
      }
    }
    dirty = true
  }
  const ray = new T.Raycaster(),
    plane = new T.Plane(V(0, 0, 1), 0)
  function pointer(e) {
    const b = el.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
      camera,
    )
  }
  function pickTool(t) {
    tool = t
    controls.mouseButtons.LEFT = t === 'pan' ? T.MOUSE.PAN : T.MOUSE.ROTATE
    controls.touches.ONE = t === 'pan' ? T.TOUCH.PAN : T.TOUCH.ROTATE
    el.style.cursor = t === 'pan' ? 'move' : t === 'measure' ? 'crosshair' : 'grab'
    if (caliper) caliper.visible = t === 'measure' && mt.mounted
    dirty = true
  }
  el.addEventListener(
    'pointerdown',
    (e) => {
      if (!body) return
      down = [e.clientX, e.clientY]
      pointer(e)
      if (tool === 'grab' && ray.intersectObject(body.root).length && onPick('can')) {
        controls.enabled = false
        e.stopImmediatePropagation()
        el.setPointerCapture(e.pointerId)
        dragged = true
        el.style.cursor = 'grabbing'
      }
    },
    { capture: true },
  )
  el.addEventListener('pointermove', (e) => {
    if (!dragged) return
    pointer(e)
    const q = ray.ray.intersectPlane(plane, V())
    if (q) {
      body.root.position.copy(stakes.worldToLocal(q))
      dirty = true
    }
  })
  function drop(e) {
    if (!dragged) return
    dragged = false
    controls.enabled = true
    el.style.cursor = 'grab'
    const pos = body.root.position,
      dy = dimensions(p)[1] / 2
    const rel = pos.y - (p.id === 'A02' ? 0 : dy)
    if (e.type === 'pointercancel') update(previous)
    else onPick(Math.abs(pos.x) < 100 && Math.abs(rel) < Math.max(80, dy) ? 'mount' : 'remove', pos.x)
  }
  el.addEventListener('pointerup', drop)
  el.addEventListener('pointercancel', drop)
  el.addEventListener('dblclick', (e) => {
    pointer(e)
    const hit = ray.intersectObject(scene).find((h) => !h.object.material.transparent)
    if (hit) {
      const dir = camera.position.clone().sub(controls.target).normalize()
      controls.target.copy(hit.point)
      camera.position.copy(hit.point).addScaledVector(dir, Math.max(35, hit.distance * 0.45))
      controls.update()
      dirty = true
    }
  })
  el.addEventListener('click', (e) => {
    if (!body || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return
    pointer(e)
    if (
      tool === 'grab' &&
      ray
        .intersectObject(fixture.guard)
        .some((a) => a.object.material !== undefined && !a.object.material.transparent)
    )
      onPick('guard')
    if (tool === 'measure') onPick('measure')
  })
  function loop() {
    controls.update()
    render()
    requestAnimationFrame(loop)
  }
  loop()
  return {
    redraw() {
      dirty = true
    },
    scene,
    build,
    update,
    look,
    pickTool,
    image() {
      dirty = true
      render()
      return el.toDataURL('image/jpeg', 0.91)
    },
    setBlur(v) {
      blur = v
      dirty = true
    },
    zoom(k) {
      camera.position.lerp(controls.target, k)
      controls.update()
      dirty = true
    },
    stats() {
      const materials = new Set()
      let meshes = 0
      scene.traverse((o) => {
        if (o.isMesh) {
          materials.add(o.material)
          meshes++
        }
      })
      return { ...renderer.info.render, ...renderer.info.memory, materials: materials.size, meshes }
    },
  }
}
