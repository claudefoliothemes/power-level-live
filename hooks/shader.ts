// Power Level Live. PRIVATE: an unofficial fan theme after the mood of Dragon Ball Z, so it is
// never part of the public themes repo. Nothing from the show is in it: no character, no face,
// no logo, no lettering of its own. Every shape here is drawn from scratch.
// A rocky wasteland at dusk: mesas and spires of rock under a huge streaked sky, and a cracked
// plain running to the horizon. Right of the chat a column of aura flame rises out of a crater
// with nobody inside it, pebbles and boulders lifting off the ground around it. Left of the chat
// seven orange orbs with small red stars rest together on a flat rock, and above them a small
// readout shows a power level. It rests at 9000, with a pale flame. A press takes it over 9000:
// the number climbs, the flame grows and turns gold, lightning stands beside it, the cloud rings
// back from it, the rocks float higher, and the readout flashes once as it goes over. Left alone
// it settles back to 9000 over about half a minute. Now and then it powers up by itself. The
// pointer stirs dust and small sparks.
// "land" draws what holds still, once; "power" keeps the level, the pointer, and the last press;
// the picture adds the cloud, the flame, the rocks, the lightning, and the number.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights are parts of the window from its foot; widths are in window heights, measured from the
// sidebar's edge on the left ("xl") and from the right edge on the right ("xr").
const HORIZON = 0.33
// Where the last light of the day sits on the horizon.
const GLOW_X = 0.3
// The flat rock the orbs rest on: its two ends, the back and front edges of its top, its foot.
const SLAB_A = 0
const SLAB_B = 0.182
const SLAB_BACK = 0.194
const SLAB_LIP = 0.17
const SLAB_FOOT = 0.106
const ORB_R = 0.02
// The readout's plate, the line its digits sit on, and the line its label sits on.
const PLATE_A = 0.012
const PLATE_B = 0.168
const PLATE_LOW = 0.4
const PLATE_HIGH = 0.516
const DIGIT_Y = 0.444
const LABEL_Y = 0.496
// The crater the flame rises from.
const AURA_X = 0.1
const CRATER_Y = 0.118
// The number the readout rests on, how far a full charge takes it past that, how far past it
// the flame is all gold, the most charge it holds, how long it waits before it settles, how
// fast it settles, and how often it powers up by itself.
const REST = 9000
const CLIMB = 14500
const GOLD = 3000
const FULL = 1.2
const HOLD = 3
const FALL = 0.04
const STORY = 150

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
// 1 inside a box, 0 outside, soft over `e` at the edge.
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, e: number) =>
  smoothstep(x0 - e, x0 + e, x) * smoothstep(x1 + e, x1 - e, x) * smoothstep(y0 - e, y0 + e, y) * smoothstep(y1 + e, y1 - e, y)
// How far a spot is from the line from a to b.
const dseg = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  return sqrt(qx * qx + qy * qy)
}
const disc = (x: number, y: number, cx: number, cy: number, r: number, e: number) =>
  smoothstep(r + e, r - e, sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)))
// How far outside a box with round corners a spot is (below 0 inside it).
const pill = (x: number, y: number, halfX: number, halfY: number, round: number) => {
  const ox = abs(x) - halfX + round
  const oy = abs(y) - halfY + round
  const mx = max(ox, 0)
  const my = max(oy, 0)
  return sqrt(mx * mx + my * my) + min(max(ox, oy), 0) - round
}
// How far a spot is from the strokes of a plain letter drawn in a box 2w wide and 2h tall.
const letO = (x: number, y: number, w: number, h: number) => abs(pill(x, y, w, h, w * 0.7))
const letE = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, -h, -w, h), dseg(x, y, -w, h, w, h)), min(dseg(x, y, -w, 0, 0.6 * w, 0), dseg(x, y, -w, -h, w, -h)))
const letL = (x: number, y: number, w: number, h: number) => min(dseg(x, y, -w, h, -w, -h), dseg(x, y, -w, -h, w, -h))
const letP = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, -h, -w, h), dseg(x, y, -w, h, w, h)), min(dseg(x, y, w, h, w, 0), dseg(x, y, w, 0, -w, 0)))
const letR = (x: number, y: number, w: number, h: number) => min(letP(x, y, w, h), dseg(x, y, -0.1 * w, 0, w, -h))
const letW = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, h, -0.5 * w, -h), dseg(x, y, -0.5 * w, -h, 0, 0.35 * h)), min(dseg(x, y, 0, 0.35 * h, 0.5 * w, -h), dseg(x, y, 0.5 * w, -h, w, h)))
const letV = (x: number, y: number, w: number, h: number) => min(dseg(x, y, -w, h, 0, -h), dseg(x, y, 0, -h, w, h))
// How far inside a five-point star of radius 1 a spot is (above 0 inside), a tip pointing up.
const star = (x: number, y: number) => {
  const fold = abs(mod(atan(x, y) + 0.6283, 1.2566) - 0.6283)
  const far = sqrt(x * x + y * y)
  return (1 - far * cos(fold)) * 0.309 - far * sin(fold) * 0.951
}
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))
// How far over its rest a level takes the number, and the number it shows.
const over = (level: number) => CLIMB * level * sqrt(max(level, 0))
const reading = (level: number) => REST + floor(over(level))

// The seven orbs: where each rests (across from the sidebar's edge, and up) and how many stars
// it holds. Four on the rock and three on top of them.
const ORBS = table([
  [0.03, 0.202, 4, 0],
  [0.0705, 0.202, 1, 0],
  [0.111, 0.202, 6, 0],
  [0.1515, 0.202, 3, 0],
  [0.05025, 0.2366, 7, 0],
  [0.09075, 0.2366, 2, 0],
  [0.13125, 0.2366, 5, 0],
])

// The rocks that lift off round the crater: how far each is from the flame (left of it below 0),
// how fast it rises, where in its rise it starts, and how big it is.
const ROCKS = table([
  [-0.182, 0.052, 0.07, 0.0067],
  [-0.148, 0.081, 0.61, 0.015],
  [-0.115, 0.047, 0.33, 0.0093],
  [-0.084, 0.09, 0.85, 0.006],
  [-0.052, 0.063, 0.19, 0.02],
  [-0.018, 0.049, 0.52, 0.0077],
  [0.03, 0.076, 0.94, 0.012],
  [0.058, 0.058, 0.41, 0.0072],
  [0.082, 0.07, 0.76, 0.0058],
])

// Which strokes each digit lights: top 1, upper right 2, lower right 4, foot 8, lower left 16,
// upper left 32, middle 64.
const STROKES = table([
  [63, 0, 0, 0],
  [6, 0, 0, 0],
  [91, 0, 0, 0],
  [79, 0, 0, 0],
  [102, 0, 0, 0],
  [109, 0, 0, 0],
  [125, 0, 0, 0],
  [7, 0, 0, 0],
  [127, 0, 0, 0],
  [111, 0, 0, 0],
])

// Everything that holds still. x, y, z: its color. w: above 0, how much it shines by its own
// light (the orbs); below 0, open sky.
const land = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const left = 0.165 * wide
  const glowAt = left + GLOW_X

  // The sky at dusk: gold on the horizon, then orange, rose, violet, and deep blue overhead.
  const s1 = smoothstep(0.33, 0.42, v)
  const s2 = smoothstep(0.4, 0.56, v)
  const s3 = smoothstep(0.52, 0.76, v)
  const s4 = smoothstep(0.72, 1.02, v)
  let r = mix(mix(mix(mix(1, 0.98, s1), 0.8, s2), 0.36, s3), 0.07, s4)
  let g = mix(mix(mix(mix(0.8, 0.5, s1), 0.27, s2), 0.14, s3), 0.055, s4)
  let b = mix(mix(mix(mix(0.44, 0.26, s1), 0.32, s2), 0.38, s3), 0.22, s4)
  let own = -1
  // Paint: a new color laid over what is there, where `m` is 1.
  const put = (m: number, cr: number, cg: number, cb: number, cs: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
    own = mix(own, cs, m)
  }
  const below = (line: number) => smoothstep(line + e, line - e, v)

  // The last of the day, low on the horizon, and the first stars high up.
  const gx = xa - glowAt
  const glow = exp(-(gx * gx) / 0.5 - ((v - HORIZON) * (v - HORIZON)) / 0.022)
  r = lit(r, 0.3 * glow)
  g = lit(g, 0.24 * glow)
  b = lit(b, 0.1 * glow)
  const sx = xa / 0.023
  const sy = v / 0.023
  const twinkle = hash(floor(sx), floor(sy))
  const spot = (fract(sx) - 0.5) * (fract(sx) - 0.5) + (fract(sy) - 0.5) * (fract(sy) - 0.5)
  const speck = (twinkle > 0.9 ? 1 : 0) * smoothstep(0.011, 0, spot) * smoothstep(0.64, 0.95, v) * (0.35 + 0.65 * hash(floor(sx), floor(sy) + 9.1))
  r = lit(r, 0.8 * speck)
  g = lit(g, 0.8 * speck)
  b = lit(b, 0.9 * speck)

  // Far mesas in the haze: flat tops, sloped sides, and here and there a smaller cap.
  const lotA = floor(xa / 0.19 + 2.37)
  const fA = fract(xa / 0.19 + 2.37)
  const sideA = clamp(min(fA - 0.08, 0.92 - fA) / 0.06, 0, 1)
  const capA = fA > 0.3 && fA < 0.6 && sideA > 0.99 ? 0.012 * hash(lotA, 4.4) : 0
  const roofA = HORIZON - 0.004 + (hash(lotA, 1.3) > 0.22 ? 1 : 0) * ((0.02 + 0.045 * hash(lotA, 2.9)) * sideA + capA)
  put(below(roofA) * (v > HORIZON - 0.012 ? 1 : 0), 0.68, 0.37, 0.36, 0)
  // Nearer mesas: a cliff with a skirt of fallen rock, and a pale caprock that catches the light.
  const lotB = floor(xa / 0.31 + 7.61)
  const fB = fract(xa / 0.31 + 7.61)
  const tB = hash(lotB, 5.1)
  const tallB = 0.05 + 0.085 * tB * tB
  const cliffB = clamp(min(fB - 0.2, 0.8 - fB) / 0.035, 0, 1)
  const skirtB = clamp(min(fB - 0.05, 0.95 - fB) / 0.16, 0, 1)
  const roofB = HORIZON - 0.004 + max(tallB * cliffB, 0.32 * tallB * skirtB)
  const mesaB = below(roofB) * (v > HORIZON - 0.012 ? 1 : 0)
  put(mesaB, 0.43, 0.21, 0.27, 0)
  put(mesaB * (cliffB > 0.99 && v > roofB - 0.007 ? 1 : 0), 0.7, 0.4, 0.33, 0)
  put(mesaB * (cliffB > 0.5 && fract(v / 0.011 + 0.2 * sin(xa * 40)) < 0.2 ? 0.35 : 0), 0.3, 0.14, 0.2, 0)

  // The plain: cracked into plates that shrink toward the horizon, pale where the last light
  // skims it and dark at the viewer's feet.
  const deep = max(HORIZON - v, 0.0005)
  const fall = clamp(deep / HORIZON, 0, 1)
  let pr = mix(mix(0.82, 0.5, smoothstep(0, 0.12, deep)), 0.2, smoothstep(0.09, 0.33, deep))
  let pg = mix(mix(0.5, 0.27, smoothstep(0, 0.12, deep)), 0.1, smoothstep(0.09, 0.33, deep))
  let pb = mix(mix(0.3, 0.21, smoothstep(0, 0.12, deep)), 0.135, smoothstep(0.09, 0.33, deep))
  const skim = 0.16 * exp(-(gx * gx) / 0.3) * smoothstep(0.16, 0, deep)
  const farZ = 0.12 / (deep + 0.004)
  const cellX = ((xa - 0.5 * wide) * farZ) / 0.09
  const cellZ = farZ / 0.09
  let near1 = 9
  let near2 = 9
  let plate = 0
  for (let k = 0; k < 9; k++) {
    const nx = floor(cellX) + mod(k, 3) - 1
    const nz = floor(cellZ) + floor(k / 3) - 1
    const ox = nx + 0.15 + 0.7 * hash(nx, nz) - cellX
    const oz = nz + 0.15 + 0.7 * hash(nz + 17.3, nx - 4.1) - cellZ
    const far = ox * ox + oz * oz
    near2 = far < near1 ? near1 : far < near2 ? far : near2
    plate = far < near1 ? hash(nx + 3.3, nz + 7.7) : plate
    near1 = far < near1 ? far : near1
  }
  const seam = sqrt(near2) - sqrt(near1)
  const clear = smoothstep(0.018, 0.11, deep)
  const tone = 1 + clear * (0.22 * plate - 0.11)
  const crack = clear * smoothstep(0.075, 0.02, seam)
  const lip = clear * smoothstep(0.2, 0.08, seam) * 0.1
  pr = mix(pr * tone + skim + lip, 0.09, 0.82 * crack)
  pg = mix(pg * tone + 0.6 * skim + 0.6 * lip, 0.04, 0.82 * crack)
  pb = mix(pb * tone + 0.3 * skim + 0.4 * lip, 0.065, 0.82 * crack)
  put(v < HORIZON - 0.004 ? 1 : 0, pr, pg, pb, 0)
  put(box(xa, v, -1, 9, HORIZON - 0.008, HORIZON - 0.001, e), 0.5, 0.25, 0.26, 0)

  // A long shadow on the plain, from a foot at (x0, y0) to its tip, widening as it goes.
  const shade = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) => {
    const dx = x1 - x0
    const dy = y1 - y0
    const along = clamp(((xa - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy), 0, 1)
    const off = sqrt((xa - x0 - dx * along) * (xa - x0 - dx * along) + (v - y0 - dy * along) * (v - y0 - dy * along))
    const width = mix(w0, w1, along)
    put(0.5 * smoothstep(width, width * 0.35, off) * (1 - along) * (v < HORIZON - 0.006 ? 1 : 0), 0.07, 0.03, 0.065, 0)
  }
  shade(left - 0.075, 0.3, left - 0.36, 0.1, 0.026, 0.07)
  shade(left + 0.222, 0.3, left + 0.15, 0.04, 0.018, 0.06)
  shade(0.53 * wide, 0.3, 0.53 * wide + 0.08, 0.02, 0.024, 0.07)
  shade(wide - 0.245, 0.3, wide - 0.13, 0.02, 0.02, 0.07)
  shade(left + 0.09, 0.112, left - 0.06, 0.02, 0.085, 0.13)

  // A spire of rock: a column that narrows in two steps to a slanted top, dark against the sky
  // with a warm edge on the side toward the light.
  const spire = (x0: number, half: number, top: number, seed: number) => {
    const foot = HORIZON - 0.035
    const t = clamp((v - foot) / (top - foot), 0, 1)
    // Its width changes at every ledge on the way up, and its top is broken and falls away at
    // the shoulders.
    const rung = v / 0.043 + seed * 7
    const ledge = mix(hash(floor(rung), seed), hash(floor(rung) + 1, seed), smoothstep(0.35, 0.65, fract(rung)))
    const hw = half * (1.3 - 0.55 * t) * (0.82 + 0.34 * ledge)
    const dx = xa - x0 - half * 0.6 * t * (seed - 0.5)
    const cap = top - 0.012 * abs(sin(dx * 85 + seed * 9)) - 0.5 * max(abs(dx) - hw * 0.45, 0)
    const body = smoothstep(hw + e, hw - e, abs(dx)) * (v < cap ? 1 : 0) * (v > foot ? 1 : 0)
    const toward = x0 < glowAt ? 1 : -1
    const flank = smoothstep(hw * 0.15, hw, dx * toward)
    put(body, mix(0.2, 0.86, 0.8 * flank), mix(0.09, 0.42, 0.8 * flank), mix(0.15, 0.26, 0.8 * flank), 0)
    // The rubble at its foot.
    const mound = foot + 0.009 - (abs(xa - x0) / (half * 3.2)) * 0.03
    put(below(mound) * (v > foot - 0.014 ? 1 : 0), 0.2, 0.095, 0.14, 0)
  }
  spire(left - 0.075, 0.03, 0.6, 0.31)
  spire(left + 0.222, 0.02, 0.555, 0.77)
  spire(left + 0.262, 0.013, 0.45, 0.2)
  spire(0.53 * wide, 0.028, 0.5, 0.62)
  spire(wide - 0.245, 0.024, 0.585, 0.44)
  spire(wide - 0.208, 0.013, 0.47, 0.85)
  spire(wide + 0.005, 0.032, 0.53, 0.12)

  // A boulder: a low dome, lit along the top on the side toward the light.
  const boulder = (x0: number, y0: number, across: number, up: number) => {
    const dx = (xa - x0) / across
    const dy = (v - y0) / up
    const dome = smoothstep(1 + (2 * e) / up, 1 - (2 * e) / up, dx * dx + dy * dy) * (dy > -0.12 ? 1 : 0)
    const light = clamp(0.25 + 0.75 * dy + (x0 < glowAt ? 0.45 : -0.45) * dx, 0, 1)
    put(0.45 * exp(-(dx * dx) / 1.6 - ((dy + 0.1) * (dy + 0.1)) / 0.02), 0.07, 0.03, 0.065, 0)
    put(dome, mix(0.13, 0.66, light * light), mix(0.06, 0.34, light * light), mix(0.1, 0.24, light * light), 0)
  }
  boulder(left + 0.215, 0.07, 0.03, 0.021)
  boulder(left - 0.045, 0.045, 0.045, 0.03)
  boulder(0.44 * wide, 0.19, 0.022, 0.014)
  boulder(0.66 * wide, 0.085, 0.036, 0.024)
  boulder(wide - 0.262, 0.2, 0.018, 0.012)
  boulder(wide - 0.012, 0.04, 0.04, 0.03)

  if (xl > -0.03 && xl < 0.21 && v > 0.08 && v < 0.53) {
    // The flat rock: a pale top that catches the light, and a dark front in layers.
    const foot = SLAB_FOOT + 0.007 * sin(xl * 55 + 1)
    put(0.55 * exp(-((v - SLAB_FOOT + 0.006) * (v - SLAB_FOOT + 0.006)) / 0.00016) * box(xl, v, SLAB_A - 0.01, SLAB_B + 0.012, 0, 1, 0.01), 0.06, 0.025, 0.06, 0)
    const low = clamp((SLAB_LIP - v) / (SLAB_LIP - SLAB_FOOT), 0, 1)
    const ragged = 0.0025 * sin(v * 120) + 0.011 * low
    const front = box(xl, v, SLAB_A + ragged, SLAB_B - ragged, foot, SLAB_LIP, e)
    put(front, mix(0.3, 0.15, low), mix(0.14, 0.07, low), mix(0.17, 0.11, low), 0)
    put(front * (fract(v / 0.017 + 0.07 * sin(xl * 30)) < 0.15 ? 0.4 : 0), 0.4, 0.2, 0.2, 0)
    put(front * (abs(fract(xl / 0.057 + 0.1 * sin(v * 60)) - 0.5) < 0.018 ? 0.6 : 0), 0.09, 0.04, 0.075, 0)
    const back = clamp((v - SLAB_LIP) / (SLAB_BACK - SLAB_LIP), 0, 1)
    const top = box(xl, v, SLAB_A + 0.014 * back, SLAB_B - 0.014 * back, SLAB_LIP, SLAB_BACK, e)
    put(top, mix(0.8, 0.66, back), mix(0.5, 0.39, back), mix(0.36, 0.3, back), 0)
    put(top * (abs(fract(xl / 0.043 + 0.3 * sin(v * 160)) - 0.5) < 0.03 ? 0.6 : 0), 0.3, 0.15, 0.16, 0)
    put(box(xl, v, SLAB_A, SLAB_B, SLAB_LIP - 0.0025, SLAB_LIP + 0.0015, e), 0.95, 0.66, 0.46, 0)

    // The orbs: the one under this spot, its shading, its stars, and its glint.
    let ox = 9
    let oy = 9
    let count = 0
    for (let k = 0; k < 7; k++) {
      const orb = ORBS.at(k)
      const isHere = (xl - orb.x) * (xl - orb.x) + (v - orb.y) * (v - orb.y) < ox * ox * ORB_R * ORB_R + oy * oy * ORB_R * ORB_R
      ox = isHere ? (xl - orb.x) / ORB_R : ox
      oy = isHere ? (v - orb.y) / ORB_R : oy
      count = isHere ? orb.z : count
      // The dark where it rests on the rock or on the orbs under it.
      put(0.4 * exp(-((xl - orb.x) * (xl - orb.x)) / 0.00022 - ((v - orb.y + ORB_R) * (v - orb.y + ORB_R)) / 0.000018), 0.1, 0.03, 0.04, 0)
    }
    const round = sqrt(ox * ox + oy * oy)
    const glass = smoothstep(1 + e / ORB_R, 1 - e / ORB_R, round)
    const hx = ox + 0.35
    const hy = oy - 0.4
    const lightness = clamp(1 - sqrt(hx * hx + hy * hy) / 1.3, 0, 1)
    const rim = 1 - 0.3 * round * round * round * round
    put(glass, mix(0.84, 1, lightness) * rim, mix(0.3, mix(0.62, 0.84, lightness), lightness) * rim, mix(0.02, mix(0.1, 0.42, lightness), lightness) * rim, 0.6)
    const hasMiddle = count < 1.5 || count > 4.5 ? 1 : 0
    const around = count - hasMiddle
    const reach = count < 2.5 ? 0.33 : 0.5
    const big = count > 5.5 ? 0.17 : count > 2.5 ? 0.2 : 0.25
    let inStar = hasMiddle * smoothstep(-0.04, 0.04, star(ox / big, oy / big))
    for (let i = 0; i < 6; i++) {
      const turn = (i * 6.2832) / max(around, 1) + (count < 2.5 ? 0 : 1.5708)
      inStar = max(inStar, (i < around - 0.5 ? 1 : 0) * smoothstep(-0.04, 0.04, star((ox - reach * cos(turn)) / big, (oy - reach * sin(turn)) / big)))
    }
    put(glass * inStar, 0.82, 0.07, 0.04, 0.35)
    put(glass * smoothstep(0.17, 0.11, sqrt((ox + 0.4) * (ox + 0.4) + (oy - 0.44) * (oy - 0.44))), 1, 0.97, 0.88, 0.9)
    put(0.3 * glass * smoothstep(0.3, 0.1, sqrt((ox - 0.35) * (ox - 0.35) + (oy + 0.5) * (oy + 0.5))), 1, 0.8, 0.4, 0.6)

    // The readout: a dark plate with a thin edge, and its label in plain letters.
    const inPlate = box(xl, v, PLATE_A, PLATE_B, PLATE_LOW, PLATE_HIGH, e)
    put(0.8 * inPlate, 0.055, 0.03, 0.075, 0)
    const edge = abs(pill(xl - 0.5 * (PLATE_A + PLATE_B), v - 0.5 * (PLATE_LOW + PLATE_HIGH), 0.5 * (PLATE_B - PLATE_A), 0.5 * (PLATE_HIGH - PLATE_LOW), 0.0005))
    put(0.85 * smoothstep(0.0013 + e, 0.0013 - e, edge), 1, 0.74, 0.38, 0)
    const lw = 0.0046
    const lh = 0.0078
    const ly = v - LABEL_Y
    const word = min(
      min(min(letP(xl - 0.026, ly, lw, lh), letO(xl - 0.0388, ly, lw, lh)), min(letW(xl - 0.0522, ly, 0.0054, lh), letE(xl - 0.0656, ly, lw, lh))),
      min(min(letR(xl - 0.0784, ly, lw, lh), letL(xl - 0.104, ly, lw, lh)), min(min(letE(xl - 0.1168, ly, lw, lh), letV(xl - 0.1296, ly, lw, lh)), min(letE(xl - 0.1424, ly, lw, lh), letL(xl - 0.1552, ly, lw, lh)))),
    )
    put(smoothstep(0.0014 + e, 0.0014 - e, word), 1, 0.84, 0.6, 0)
  }

  if (xr < 0.26 && v < 0.2) {
    // The crater: a dark bowl with a raised lip, pale on its far side, and cracks running out.
    const dx = xa - (wide - AURA_X)
    const dy = v - CRATER_Y
    const ring = (dx * dx) / 0.0081 + (dy * dy) / 0.00058
    const lipLight = clamp(0.5 + dy / 0.05, 0, 1)
    put(smoothstep(1.55, 1.3, ring) * smoothstep(0.9, 1.05, ring), mix(0.2, 0.7, lipLight), mix(0.09, 0.41, lipLight), mix(0.11, 0.3, lipLight), 0)
    put(smoothstep(1.02, 0.95, ring), mix(0.06, 0.2, clamp(0.5 + dy / 0.04, 0, 1)), mix(0.025, 0.09, clamp(0.5 + dy / 0.04, 0, 1)), mix(0.05, 0.1, clamp(0.5 + dy / 0.04, 0, 1)), 0)
    const spoke = abs(fract((atan(dy * 3.74, dx) / 6.2832) * 11 + 0.08 * sin(ring * 2.3)) - 0.5)
    put(0.75 * smoothstep(0.045, 0.012, spoke * sqrt(ring)) * smoothstep(1.5, 1.8, ring) * smoothstep(6.5, 2.5, ring), 0.08, 0.035, 0.06, 0)
  }
  return vec4(r, g, b, own)
})

// What the theme remembers, in four texels.
// 0: the charge (x), when it was last fed (y), when the number last went over 9000 (z), and a mark
//    that the buffer has begun (w).
// 1: the level the flame follows (x), how gold it is (y), when a person last pressed (z), and
//    the number on the readout (w), which changes a few times a second at most.
// 2: where the pointer is (x and y, as parts of the window), how hard it is stirring (z), and
//    whether it is there (w).
// 3: where the newest press landed (x and y) and when (z).
const power: Buffer = buffer({ size: [4, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = power.at(vec2(0, 0))
  const eased = power.at(vec2(1, 0))
  const hover = power.at(vec2(2, 0))
  const hit = power.at(vec2(3, 0))
  const isNew = first || was.w < 0.5
  let pressed = 0
  let held = 0
  let pressX = hit.x
  let pressY = hit.y
  let overX = hover.x
  let overY = hover.y
  let moved = 0
  let there = 0
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    const isOver = finger.down < 0.5 && finger.gone < 0.001
    pressed = isPress ? 1 : pressed
    held = finger.down > 0.5 && finger.gone < 0.001 && finger.age >= 0.1 ? 1 : held
    pressX = isPress ? finger.at.x / size.x : pressX
    pressY = isPress ? finger.at.y / size.y : pressY
    overX = isOver ? finger.at.x / size.x : overX
    overY = isOver ? finger.at.y / size.y : overY
    const stepX = (finger.at.x - finger.was.x) / size.y
    const stepY = (finger.at.y - finger.was.y) / size.y
    moved = isOver ? max(moved, sqrt(stepX * stepX + stepY * stepY) / max(dt, 0.001)) : moved
    there = isOver ? 1 : there
  }
  const isPressNow = pressed > 0.5 && time - eased.z > 0.3
  // It powers up by itself, over six seconds, once every STORY seconds, if nobody has pressed
  // for a while.
  const beat = mod(time, STORY)
  const isStory = time - eased.z > 20 && beat >= 21.5 && beat < 27.5
  const isFed = isPressNow || held > 0.5 || isStory
  const gain = (isPressNow ? 0.21 : 0) + (held > 0.5 ? dt * 0.3 : 0) + (isStory ? dt * 0.215 : 0)
  const drop = isFed ? 0 : time - was.y > HOLD ? dt * FALL : 0
  const charge = isNew ? 0 : clamp(was.x + gain - drop, 0, FULL)
  const fedAt = isNew ? -99 : isFed ? time : was.y
  const level = isNew ? 0 : eased.x + (was.x - eased.x) * (1 - exp(-dt * 3))
  const isTick = floor(time / 0.4) > floor((time - dt) / 0.4)
  const shown = isNew || isTick ? reading(level) : eased.w
  const passedAt = isNew ? -99 : shown > REST && eased.w <= REST ? time : was.z
  const gold = isNew ? 0 : clamp(over(level) / GOLD, 0, 1)
  const pressAt = isNew ? -99 : isPressNow ? time : eased.z
  const stir = isNew ? 0 : hover.z + (min(moved * 4, 1) * there - hover.z) * (1 - exp(-dt * 5))
  const hitAt = isNew ? -99 : isPressNow ? time : hit.z
  const k = p.cell.x
  return vec4(
    k < 0.5 ? charge : k < 1.5 ? level : k < 2.5 ? overX : isPressNow ? pressX : hit.x,
    k < 0.5 ? fedAt : k < 1.5 ? gold : k < 2.5 ? overY : isPressNow ? pressY : hit.y,
    k < 0.5 ? passedAt : k < 1.5 ? pressAt : k < 2.5 ? stir : hitAt,
    k < 0.5 ? 1 : k < 1.5 ? shown : k < 2.5 ? there : 1,
  )
})

const dusk = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const state = power.at(vec2(0, 0))
  const eased = power.at(vec2(1, 0))
  const hover = power.at(vec2(2, 0))
  const hit = power.at(vec2(3, 0))
  const level = clamp(eased.x, 0, FULL)
  const full = clamp(level, 0, 1)
  const gold = eased.y

  const here = land.sample(vec2(u, v))
  const sky = clamp(-here.w, 0, 1)
  const own = clamp(here.w, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z
  // Paint: a new color over what is there, where `m` is 1. Shine: light added to it.
  const paint = (m: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
  }
  const shine = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }
  // The flame's color: a pale blue-white shimmer, or gold.
  const fr = mix(0.7, 1, gold)
  const fg = mix(0.87, 0.8, gold)
  const fb = mix(1, 0.2, gold)
  const cx = wide - AURA_X
  const dx = xa - cx

  // Long streaks of cloud, lit from below, drifting slowly, and a bank of cloud high over the
  // flame. Over 9000 the bank rings back from it and piles up bright at the ring's edge.
  if (v > 0.38) {
    const drift = time * 0.006
    const band = sin((xa + drift) * 2.3 + sin(v * 7.5) * 1.25 + 1.7) * sin(v * 19 + xa * 0.9)
    const streak = 0.62 * smoothstep(0.28, 0.95, band) * smoothstep(0.45, 0.6, v) * smoothstep(1.05, 0.84, v)
    const wisp = 0.42 * smoothstep(0.52, 1, sin((xa + 2 * drift) * 5.7 + v * 3.1) * sin(v * 61 + xa * 1.8)) * smoothstep(0.38, 0.49, v) * smoothstep(0.8, 0.6, v)
    const puff = 0.5 + 0.5 * sin(xa * 21 + v * 13 + sin(v * 37 - xa * 9) * 1.2)
    const ox = dx / 1.25
    const oy = v - 0.86
    const far = sqrt(ox * ox + oy * oy) + 0.014 * sin(xa * 31 + v * 23) + 0.008 * sin(xa * 67 - v * 41)
    const bank = 0.72 * smoothstep(0.4, 0.12, far) * (0.6 + 0.4 * puff) * smoothstep(0.5, 0.66, v)
    const ring = 0.04 + 0.2 * gold
    const piled = gold * exp(-((far - ring - 0.03) * (far - ring - 0.03)) / 0.0014) * (0.7 + 0.3 * puff) * smoothstep(0.5, 0.62, v)
    const cover = max(max(streak, wisp), bank) * (1 - gold * smoothstep(ring + 0.01, ring - 0.03, far)) + 0.75 * piled
    const high = smoothstep(0.52, 0.76, v)
    paint(sky * clamp(cover, 0, 1), mix(mix(1, 0.6, high), 1, piled), mix(mix(0.6, 0.27, high), 0.62, piled), mix(mix(0.42, 0.5, high), 0.6, piled))
  }

  // The orbs breathe, and glow a little harder as the power climbs.
  if (xl > -0.05 && xl < 0.23 && v > 0.13 && v < 0.53) {
    const pulse = 0.5 + 0.5 * sin(time * 1.1)
    const lx = xl - 0.09
    const ly = v - 0.214
    shine(exp(-(lx * lx) / 0.006 - (ly * ly) / 0.0024) * (0.1 + 0.14 * pulse + 0.16 * full), 1, 0.6, 0.2)
    shine(own * (0.1 + 0.22 * pulse + 0.18 * full), 1, 0.75, 0.3)

    // The readout: the number, in plain digits of seven strokes, turning gold as it climbs over
    // 9000, and one slow flash of the plate as it first goes over.
    const since = time - state.z
    shine(0.4 * exp(-since * 1.4) * smoothstep(0, 0.15, since) * box(xl, v, PLATE_A, PLATE_B, PLATE_LOW, PLATE_HIGH, e), 1, 0.85, 0.4)
    if (v > DIGIT_Y - 0.03 && v < DIGIT_Y + 0.03 && xl > 0.015 && xl < 0.165) {
      const number = eased.w
      const slot = clamp(floor((xl - 0.0194) / 0.0282), 0, 4)
      const place = slot < 0.5 ? 10000 : slot < 1.5 ? 1000 : slot < 2.5 ? 100 : slot < 3.5 ? 10 : 1
      const digit = mod(floor(number / place), 10)
      const isShown = number >= place || slot > 3.5 ? 1 : 0
      const strokes = STROKES.at(digit).x
      const sx = xl - (0.0335 + slot * 0.0282) + (digit > 0.5 && digit < 1.5 ? 0.0075 : 0)
      const sy = v - DIGIT_Y
      const w = 0.0086
      const h = 0.017
      let off = 9
      off = mod(strokes, 2) > 0.5 ? min(off, dseg(sx, sy, -w, h, w, h)) : off
      off = mod(floor(strokes / 2), 2) > 0.5 ? min(off, dseg(sx, sy, w, h, w, 0)) : off
      off = mod(floor(strokes / 4), 2) > 0.5 ? min(off, dseg(sx, sy, w, 0, w, -h)) : off
      off = mod(floor(strokes / 8), 2) > 0.5 ? min(off, dseg(sx, sy, -w, -h, w, -h)) : off
      off = mod(floor(strokes / 16), 2) > 0.5 ? min(off, dseg(sx, sy, -w, 0, -w, -h)) : off
      off = mod(floor(strokes / 32), 2) > 0.5 ? min(off, dseg(sx, sy, -w, h, -w, 0)) : off
      off = mod(floor(strokes / 64), 2) > 0.5 ? min(off, dseg(sx, sy, -w, 0, w, 0)) : off
      shine(0.3 * isShown * exp(-(off * off) / 0.000016), 1, mix(0.7, 0.8, gold), mix(0.4, 0.2, gold))
      paint(isShown * smoothstep(0.0031 + e, 0.0031 - e, off), 1, mix(0.92, 0.88, gold), mix(0.76, 0.32, gold))
    }
  }

  // The flame and everything round it.
  if (xr < 0.3) {
    const tall = 0.3 + 0.56 * full
    const h = (v - CRATER_Y + 0.014) / tall
    const lift = clamp(h, 0, 1)
    const phase = dx > 0 ? 1.3 : -2.1
    const base = 0.04 + 0.05 * full
    const strength = 0.5 + 0.5 * full
    // The light it throws: on the ground and the crater, and a soft bloom in the air.
    const ground = exp(-(dx * dx) / 0.02 - ((v - CRATER_Y) * (v - CRATER_Y)) / 0.0035) * (0.07 + 0.55 * full) * (1 - sky)
    const bowl = exp(-(dx * dx) / 0.003 - ((v - CRATER_Y - 0.006) * (v - CRATER_Y - 0.006)) / 0.00016) * (0.14 + 0.7 * full)
    const bloom = exp(-(dx * dx) / (base * base * 5)) * smoothstep(1.2, 0.1, h) * smoothstep(-0.12, 0.05, h) * (0.08 + 0.26 * full)
    shine(ground + bowl + bloom, fr, fg, fb)
    // The flame: an outer one with a bright skin and licks along its edge, and a paler one
    // inside it, two thirds as tall. Threads of light waver up through both.
    const tooth = fract(lift * 6.5 - time * 0.95 + phase * 0.37)
    const lick = 0.5 * (tooth * smoothstep(1, 0.5, tooth) - 0.3)
    const sway = 0.1 * sin(lift * 15 - time * 3.9 + phase) + 0.07 * sin(lift * 29 - time * 5.8 + phase * 2.3)
    const ragged = 1 + (lick + sway) * (0.3 + 0.7 * lift)
    // It stands in the bowl: its foot follows the crater's near edge.
    const foot = CRATER_Y - 0.014 * sqrt(max(1 - (dx * dx) / 0.0056, 0))
    const stands = smoothstep(foot - 0.003, foot + 0.007, v)
    const outer = base * sqrt(max(1 - lift, 0)) * (0.8 + 0.55 * sin(lift * 3.1416)) * ragged
    const across = abs(dx) / max(outer, 0.0005)
    const inside = smoothstep(1, 0.86, across) * (h < 1 ? stands : 0)
    const skin = inside * smoothstep(0.45, 0.95, across)
    const low = clamp(lift / 0.66, 0, 1)
    const inner = 0.5 * base * sqrt(max(1 - low, 0)) * (0.8 + 0.55 * sin(low * 3.1416)) * (1 + (sway - 0.6 * lick) * (0.3 + 0.7 * low))
    const core = smoothstep(1, 0.8, abs(dx) / max(inner, 0.0005)) * (lift < 0.66 ? stands : 0)
    const thread = 0.5 + 0.5 * sin((dx / base) * 7 + sin(lift * 11 - time * 4.4) * 1.6)
    const fade = 1 - 0.3 * lift
    const a1 = fade * skin
    const a2 = 0.85 * fade * (inside - skin) * (0.78 + 0.22 * thread)
    const a3 = 0.9 * core * (0.85 + 0.15 * thread)
    const sum = max(a1 + a2 + a3, 0.001)
    shine(
      strength * min(sum, 1),
      (a1 * mix(0.5, 1, gold) + a2 * mix(0.72, 1, gold) + a3 * mix(0.94, 1, gold)) / sum,
      (a1 * mix(0.78, 0.74, gold) + a2 * mix(0.88, 0.84, gold) + a3 * mix(0.97, 0.96, gold)) / sum,
      (a1 * mix(1, 0.12, gold) + a2 * mix(1, 0.25, gold) + a3 * mix(1, 0.66, gold)) / sum,
    )
    shine(0.3 * strength * exp(-max(across - 1, 0) * 2.4) * (1 - inside) * smoothstep(1, 0.9, lift) * (h < 1 ? stands : 0), fr, fg, fb)
    const shape = outer / max(base * ragged, 0.0005)

    // Pebbles and boulders lift off the ground, turn slowly, and fade as they rise. The higher
    // the power, the higher they go.
    for (let k = 0; k < 9; k++) {
      const rock = ROCKS.at(k)
      const rise = fract(time * rock.y + rock.z)
      const rx = cx + rock.x
      const ry = CRATER_Y - 0.02 + 0.045 * fract(rock.z * 7.31) + rise * (0.07 + 0.42 * full)
      const big = rock.w
      const turn = time * (fract(rock.z * 3.7) - 0.5) * 1.2 + k
      const px = (xa - rx) * cos(turn) + (v - ry) * sin(turn)
      const py = (v - ry) * cos(turn) - (xa - rx) * sin(turn)
      const stone = max(max(abs(px), abs(py) * 1.25), (abs(px) + abs(py)) * 0.78)
      const seen = smoothstep(0, 0.1, rise) * smoothstep(1, 0.75, rise)
      const facing = clamp(0.35 - (0.65 * (xa - rx) * (rx > cx ? 1 : -1)) / big, 0, 1) * (0.3 + 0.7 * full)
      paint(smoothstep(big + e, big - e, stone) * seen, mix(0.13, 0.9 * fr, 0.8 * facing), mix(0.06, 0.9 * fg, 0.8 * facing), mix(0.09, 0.9 * fb, 0.8 * facing))
    }

    // Thin arcs of lightning beside the flame once it is gold: each one stands for a
    // fifth of a second, and comes less than once a second.
    let bolt = 0
    for (let k = 0; k < 3; k++) {
      const round = time / (1.4 + 0.5 * k) + k * 0.37
      const life = fract(round)
      const live = (life < 0.2 ? 1 - life / 0.2 : 0) * smoothstep(0.35, 0.9, gold)
      const luck = hash(floor(round), k * 3.3 + 1.1)
      const low = 0.05 + 0.5 * fract(luck * 7.3)
      const high = low + 0.25 + 0.2 * fract(luck * 31.7)
      const along = lift * 9 + luck * 50
      const zig = abs(fract(along) - 0.5) - 0.25 + 0.6 * (abs(fract(along * 2.7 + luck) - 0.5) - 0.25) + 0.3 * sin(along * 0.9 + luck * 20)
      const off = abs(xa - (cx + (fract(luck * 13.7) > 0.5 ? 1 : -1) * (base * shape * 1.05 + 0.012) + zig * 0.045))
      bolt = bolt + (exp(-(off * off) / 0.0000028) + 0.25 * exp(-(off * off) / 0.00012)) * (lift > low && lift < high ? 1 : 0) * live
    }
    shine(bolt, 1, mix(0.97, 0.95, gold), mix(1, 0.7, gold))
  }

  // The pointer stirs up dust near the ground and a few small sparks that drift off it.
  const stir = hover.z * hover.w
  const mx = (u - hover.x) * wide
  const my = v - hover.y
  paint(0.6 * stir * exp(-(mx * mx + my * my) / 0.0025) * (1 - sky), 0.84, 0.62, 0.48)
  let spark = 0
  for (let k = 0; k < 4; k++) {
    const out = fract(time * 0.7 + k * 0.37)
    const turn = k * 1.571 + time * 1.3
    const sx = mx - (0.012 + 0.03 * out) * cos(turn)
    const sy = my - (0.012 + 0.03 * out) * sin(turn) - 0.012 * out
    spark = spark + (1 - out) * exp(-(sx * sx + sy * sy) / 0.000008)
  }
  shine(2 * stir * spark, 1, mix(0.95, 0.85, gold), mix(1, 0.45, gold))

  // A press sends one ring out from where it landed.
  const age = time - hit.z
  const ringX = (u - hit.x) * wide
  const ringY = v - hit.y
  const reach = sqrt(ringX * ringX + ringY * ringY) - age * 0.42
  const ring = (age < 0.9 ? 1 : 0) * (1 - age / 0.9) * exp(-(reach * reach) / 0.00012)
  shine(ring, 1, 0.86, 0.45)

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.3 * (ex * ex + ey * ey))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.025 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [land, power, dusk] })
