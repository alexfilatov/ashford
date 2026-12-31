import * as T from './vendor/build/three.module.js'
const $ = (s) => document.querySelector(s),
  PI = Math.PI,
  canvas = $('canvas'),
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-6, 6, 1.61, -1.61, 0.1, 80)
cam.position.set(0, 3.6, 16)
cam.lookAt(0, 1.14, 0)
scene.add(new T.HemisphereLight(0xfffaff, 0xc7c9e8, 1.72))
for (let [x, y, z, c, i] of [
  [-5, 8, 4, 0xfff0da, 2.25],
  [3, 4, -4, 0xd6f2ff, 3],
  [3, 0, 4, 0xffedf2, 0.35],
]) {
  let l = new T.DirectionalLight(c, i)
  l.position.set(x, y, z)
  scene.add(l)
}
function put(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
const group = (p, ...a) => put(p, new T.Group(), ...a),
  mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.59 })
const mesh = (p, g, c, ...a) => put(p, new T.Mesh(g, mat(c)), ...a)
function ball(p, c, x, y, z, a, b = a, d = a) {
  let o = mesh(p, new T.SphereGeometry(1, 48, 32), c, x, y, z)
  o.scale.set(a, b, d)
  return o
}
const ink = 0x122335,
  mint = 0x18bda0,
  boot = 0x154a53,
  lemon = 0xffba17,
  coral = 0xf45854,
  blue = 0x3458d5,
  white = 0xfffdf7
function eyes(p, y, z, w = 0.155, c = ink) {
  for (let q of [-1, 1]) {
    ball(p, c, q * w, y, z, 0.045, 0.078, 0.032)
    if (c === ink) ball(p, white, q * w - 0.009, y + 0.033, z + 0.027, 0.012)
  }
}
const tex = document.createElement('canvas')
tex.width = tex.height = 128
const ctx = tex.getContext('2d'),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
grad.addColorStop(0, '#16304766')
grad.addColorStop(1, '#16304700')
ctx.fillStyle = grad
ctx.fillRect(0, 0, 128, 128)
const shadow = new T.CanvasTexture(tex)
const runners = []
for (let i = 0; i < 5; i++) {
  const base = group(scene, (i - 2) * 2.4),
    pivot = group(base),
    body = group(pivot),
    arms = [],
    feet = [],
    parts = []
  const shade = put(
    base,
    new T.Mesh(
      new T.PlaneGeometry(1.85, 1.36),
      new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    ),
  )
  shade.rotation.x = -PI / 2
  const color = [mint, lemon, blue, coral, 0x475971][i]
  if (i === 0) {
    let pip = ball(body, mint, 0, 0.04, 0, 0.597, 0.716, 0.53)
    const a = pip.geometry.attributes.position
    for (let j = 0; j < a.count; j++) {
      let k = 1 - 0.22 * a.getY(j)
      a.setX(j, k * a.getX(j))
      a.setZ(j, k * a.getZ(j))
    }
    pip.geometry.computeVertexNormals()
    eyes(body, 0.08, 0.514)
    for (const q of [-1, 1]) {
      ball(body, 0xff9484, q * 0.29, -0.015, 0.47, 0.069, 0.031, 0.022)
      const leaf = group(body, 0, 0.73, 0)
      parts.push(leaf)
      ball(leaf, q === 1 ? 0x49a33c : 0x94d731, 0, 0.152, 0, 0.118, 0.235, 0.058)
    }
  } else if (i === 1) {
    const shape = new T.Shape(),
      pts = []
    for (let j = 0; j < 160; j++) {
      let a = (2 * PI * j) / 160,
        r = 0.548 + 0.122 * Math.cos(5 * a)
      pts.push(new T.Vector2(r * Math.sin(a), r * Math.cos(a)))
    }
    shape.setFromPoints(pts)
    const star = mesh(
      body,
      new T.ExtrudeGeometry(shape, {
        depth: 0.08,
        bevelSize: 0.115,
        bevelThickness: 0.23,
        bevelSegments: 12,
      }),
      lemon,
      0,
      0,
      -0.04,
    )
    eyes(body, 0, 0.279)
    for (let q of [-1, 1]) ball(body, 0xf57432, q * 0.268, -0.081, 0.267, 0.061, 0.037, 0.018)
    ball(body, 0xff8b0e, 0, 0.018, -0.27, 0.195, 0.195, 0.033)
    ball(body, 0xffed9c, 0, 0.018, -0.301, 0.112, 0.112, 0.02)
  } else if (i === 2) {
    ball(body, blue, 0, -0.215, 0, 0.405, 0.48, 0.342)
    ball(body, blue, 0, 0.345, -0.05, 0.572, 0.56, 0.507)
    ball(body, 0x192f6a, 0, 0.32, 0.286, 0.482, 0.414, 0.218)
    ball(body, ink, 0, 0.301, 0.33, 0.436, 0.344, 0.197)
    eyes(body, 0.313, 0.517, 0.148, white)
    ball(body, 0xf6a42c, 0, -0.094, 0, 0.462, 0.092, 0.397)
    const bag = group(body, 0.046, -0.32, -0.323)
    const rect = new T.Shape()
    rect.moveTo(-0.14, -0.134)
    rect.lineTo(0.14, -0.134)
    rect.lineTo(0.14, 0.134)
    rect.lineTo(-0.14, 0.134)
    rect.closePath()
    mesh(
      bag,
      new T.ExtrudeGeometry(rect, {
        depth: 0.05,
        bevelSize: 0.093,
        bevelThickness: 0.087,
        bevelSegments: 6,
      }),
      0xc75d24,
      0,
      0,
      -0.089,
    )
    ball(bag, 0xffac2d, 0, 0.075, -0.138, 0.227, 0.124, 0.078)
    ball(bag, white, 0, 0.022, -0.213, 0.039, 0.04, 0.013)
    for (const q of [-1, 1]) ball(body, white, 0.075 * q, -0.22, 0.339, 0.016, 0.074, 0.018)
  } else if (i === 3) {
    ball(body, 0xbb305c, 0, 0.03, 0, 0.585, 0.315, 0.521)
    mesh(body, new T.SphereGeometry(0.677, 56, 36, 0, PI * 2, 0, PI / 2), coral, 0, 0.112, 0)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      ball(body, coral, 0.492 * Math.cos(a), 0.111, 0.492 * Math.sin(a), 0.196, 0.152, 0.196)
    }
    eyes(body, 0.351, 0.624, 0.163)
    for (let q of [-1, 1]) ball(body, 0xffb563, q * 0.298, 0.27, 0.588, 0.055, 0.028, 0.019)
    for (let j = -2; j <= 2; j++) {
      let f = group(body, j * 0.189, -0.095, Math.cos(j * 2) * 0.137)
      parts.push(f)
      ball(f, j % 2 ? 0xff8474 : 0xeb497a, 0, -0.152, 0, 0.077, 0.259 + 0.055 * Math.cos(j * 3), 0.079)
    }
  } else {
    ball(body, 0x283a53, 0, -0.402, 0, 0.421, 0.259, 0.335)
    parts.push(ball(body, 0x47657b, 0, -0.004, 0, 0.537, 0.307, 0.424))
    const head = group(body, 0, 0.445, 0)
    parts.push(head)
    ball(head, 0x7492a2, 0, 0, 0, 0.465, 0.372, 0.406)
    eyes(head, 0, 0.383)
    ball(body, lemon, 0, 0.182, 0, 0.466, 0.093, 0.399)
    for (let q of [-1, 1]) {
      const tail = group(body, 0.31, 0.178, -0.211)
      parts.push(tail)
      ball(tail, lemon, 0.094, 0, -0.252, 0.095, 0.042, 0.326)
    }
  }
  for (const q of [-1, 1]) {
    const hand = group(
      body,
      q * [0.54, 0.57, 0.358, 0.52, 0.475][i],
      [0, 0.099, -0.118, 0.058, -0.01][i],
      0,
    )
    arms.push(hand)
    let glove = ball(hand, i === 3 ? 0xff887c : color, q * 0.094, -0.156, 0, 0.115, 0.205, 0.128)
    glove.rotation.z = q * 0.39
    if (i !== 3) {
      let foot = group(pivot, q * 0.207, 0, 0)
      feet.push(foot)
      ball(foot, [boot, 0xe26723, ink, 0, 0x1d2f45][i], 0, 0, 0.034, 0.16, 0.132, 0.228)
      if (i === 2) ball(foot, white, 0, -0.081, 0.034, 0.161, 0.06, 0.229)
    }
  }
  runners.push((t, angle, m, scale) => {
    const speed = m === 2 ? 1 : m === 1 ? 0.54 : 0,
      p = t * (m === 2 ? 10 : 6) + i * 0.83,
      s = Math.sin(p),
      k = Math.cos(p),
      w = m === 3
    pivot.rotation.y = angle
    pivot.scale.setScalar(scale)
    body.position.y =
      [0.899, 0.909, 0.911, 1.065, 0.902][i] +
      (i === 3
        ? 0.078 * Math.sin(4 * t)
        : 0.019 * Math.sin(3 * t + i) + speed * (0.036 - 0.078 * Math.cos(2 * p)))
    body.rotation.set(
      0.19 * speed,
      0.157 * speed * s,
      (i === 1 ? 0.152 : 0.067) * s * speed + (w ? 0.09 : 0),
    )
    body.scale.y = 1 - 0.035 * speed * Math.cos(p * 2)
    feet.forEach((f, j) => {
      let b = j ? 1 : -1,
        lift = Math.max(0, -b * k)
      f.position.y = 0.144 + speed * (0.063 * Math.abs(s) + 0.224 * lift)
      f.position.z = b * s * speed * 0.367
      f.rotation.x = speed * (0.82 * lift - 0.48 * b * s)
    })
    arms.forEach((a, j) => {
      a.scale.y = w && j ? 1.55 : 1
      a.rotation.x = (j ? 1 : -1) * s * speed * 1.13
      a.rotation.z = w && j ? 1.66 + 0.46 * Math.sin(t * 12) : (j ? 1 : -1) * (0.043 + speed * 0.32)
      a.position.z = (j ? -1 : 1) * s * speed * 0.134
    })
    if (i === 0)
      parts.forEach((o, j) => {
        o.rotation.z = (j ? 1 : -1) * (0.85 + 0.12 * s)
        o.rotation.x = -0.41 * speed
      })
    if (i === 3)
      parts.forEach((o, j) => {
        o.rotation.x = 0.4 * speed + 0.44 * Math.sin(t * 6 + j)
        o.rotation.z = (j - 2) * 0.151 + 0.13 * s
      })
    if (i === 4) {
      parts[1].position.y = 0.455 + 0.032 * Math.sin(t * 6)
      parts[0].rotation.z = 0.078 * s
      parts.slice(2).forEach((o, j) => {
        o.rotation.x = -0.8 + speed * 0.76 + 0.21 * Math.sin(t * 7 + j)
        o.rotation.y = -0.25 - j * 0.51
      })
    }
    shade.scale.setScalar(scale)
    shade.material.opacity = i === 3 ? 0.56 : 0.89
  })
}
let m = 2,
  t = 0,
  angle = -0.32,
  goal = angle,
  paused = false,
  prev = 0
function draw() {
  runners.forEach((run) => run(t, angle, m, +$('input').value / 100))
  renderer.render(scene, cam)
}
function resize() {
  let w = canvas.clientWidth
  renderer.setSize(Math.round(w * devicePixelRatio), Math.round(w * 0.26833 * devicePixelRatio), false)
  draw()
}
window.onresize = resize
resize()
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  paused = true
  $('#pause').textContent = 'Play'
}
for (let id of ['move', 'view'])
  Array.from($('#' + id).children).forEach(
    (button, j) =>
      (button.onclick = () => {
        for (const b of button.parentNode.children) b.ariaPressed = String(b === button)
        if (id === 'move') m = j
        else goal = [-0.32, -PI / 2, -PI][j]
        draw()
      }),
  )
$('#pause').onclick = () => {
  paused = !paused
  $('#pause').textContent = paused ? 'Play' : 'Pause'
}
$('input').oninput = draw
function tick(now) {
  let dt = Math.min(0.05, (now - prev) / 1000)
  prev = now
  if (!paused) t += dt
  let moving = Math.abs(goal - angle) > 0.001
  angle += (goal - angle) * Math.min(1, dt * 11)
  if (moving || !paused) draw()
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
