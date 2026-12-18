// Original IronCalc illustrations. Node 24 + Chrome + playwright-core + ffmpeg.
// From the project root: node scripts/exercise-art.mjs [exercise-id ...]
// No browser-side rendering libraries are required to use the images.
import { library } from '../src/data/exercises.ts'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'

const out = resolve(process.env.IC_ART_OUT || 'public/exercises')
const ids = process.argv.slice(2)
const lifts = library.filter((l) => !ids.length || ids.includes(l.id))
if (!lifts.length || ids.some((id) => !library.some((l) => l.id === id))) throw Error('Unknown exercise ID')
const { PI, cos, sin, sqrt, hypot, max, min, abs, atan2 } = Math
const rad = PI / 180,
  C = (a) => cos(rad * a),
  S = (a) => sin(rad * a),
  clamp = (t) => max(0, min(1, t))
const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (a, v) => a.map((k) => k * v)
const dot = (a, b) => a.reduce((k, v, i) => k + v * b[i], 0),
  len = (a) => hypot(...a),
  unit = (a) => mul(a, 1 / (len(a) || 1))
const mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  offset = (p, x = 0, y = 0, z = 0) => add(p, [x, y, z])
const n = (v) => +v.toFixed(2),
  xy = (p) => p.slice(0, 2).map(n).join(',')
const Y = [0, 1, 0],
  Z = [0, 0, 1],
  X = [1, 0, 0],
  up = (a) => [S(a), C(a), 0],
  front = (a) => [C(a), -S(a), 0]
const sum = (...xyz) => xyz.reduce(add),
  axis = (p, a, r) => add(p, mul(a, r))
// Two-link inverse kinematics. Pole selects the anatomical bend direction.
function joint(a, b, pole, l = 31, r = 32) {
  const d = max(0.05, len(sub(b, a))),
    v = unit(sub(b, a))
  const along = (d * d + l * l - r * r) / (2 * d)
  const side = unit(sub(pole, mul(v, dot(pole, v))))
  return sum(a, mul(v, along), mul(side, sqrt(max(0, l * l - along * along))))
}
const skin = '#d78a5c',
  light = '#efa671',
  shade = '#ad5d40',
  dark = '#874635'
const jet = '#162531',
  navy = '#263e4d',
  slate = '#3d5766',
  deep = '#10212c',
  black = '#111c23',
  ember = '#ed5226',
  red = '#bd3516',
  sun = '#ff8051'
const steel = '#92a2a7',
  pale = '#dce2e0',
  white = '#fffdfa',
  floor = '#f7f6f1'
const sides = [-1, 1]
function draw(lift, q, alternate) {
  const { id, mode, pattern } = lift,
    has = (s) => id.includes(s),
    is = (...s) => s.includes(id)
  const bar = mode === 'bar',
    db = mode === 'pair' || mode === 'single',
    single = mode === 'single'
  let az = 24,
    el = 10
  let hip, shoulder, tilt, U, F, headTilt
  const legs = {},
    arms = {},
    tools = [],
    bases = [],
    ropes = []
  const line = (a, b, w, c = steel) => bases.push([a, b, w, c])
  const seat = (x, y, w, depth = 42) => {
    for (const s of sides) {
      const v = x + s * (w / 2 - 4)
      line([v, 2, 0], [v, y - 3, 0], 4, slate)
      line([v, 2, -depth / 2], [v, 2, depth / 2], 4, jet)
    }
    line([x - w / 2, y - 3, 0], [x + w / 2, y - 3, 0], 8, navy)
  }
  const cable = (a, b) => ropes.push([a, b])
  const machine = (x, h, z = 0) => {
    line([x - 13, 1, z], [x + 12, 1, z], 4, slate)
    line([x, 2, z], [x, h, z], 6, steel)
    line([x, 5, z], [x, 42, z], 13, navy)
    for (let i = 9; i < 43; i += 6) line([x - 5, i, z], [x + 5, i, z], 1, slate)
  }
  const body = (p, angle, neck = angle) => {
    hip = p
    tilt = angle
    U = up(tilt)
    F = front(tilt)
    shoulder = axis(hip, U, 52)
    headTilt = neck
  }
  const sh = (s) => offset(shoulder, 0, 0, s * 18),
    hh = (s) => offset(hip, 0, 0, s * 9)
  function leg(s, k, a, foot = 0) {
    legs[s] = { k, a, foot }
  }
  function plant(s, a, foot = 0, z = 0) {
    leg(s, joint(hh(s), a, [1, 0, s * z], 43.5, 43.5), a, foot)
  }
  function arm(s, e, w) {
    arms[s] = { e, w }
  }
  function reach(s, w, pole = [-1, 0, s * 0.45]) {
    arm(s, joint(sh(s), w, pole), w)
  }
  function stand(bend = 0, angle = 0, spread = 14, h = 0) {
    body([-bend, 7 + sqrt(87 ** 2 - (spread - 9) ** 2 - bend * bend) + h, 0], angle)
    for (const s of sides) plant(s, [0, 7 + h, s * spread], h * 3.3)
  }
  function seated() {
    body([0, 57, 0], 0)
    seat(-1, 46, 35)
    for (const s of sides) leg(s, [42, 50, 14 * s], [45, 7, 14 * s])
  }
  function rack(high = false) {
    for (const s of sides) {
      const w = sum(shoulder, mul(F, high ? 12 : -10), mul(U, 4), mul(Z, s * (high ? 26 : 41)))
      const e = high
        ? sum(sh(s), mul(F, 29), mul(U, 1), mul(Z, 9 * s))
        : joint(sh(s), w, sum(mul(F, -0.6), mul(U, -1), mul(Z, s * 0.54)))
      arm(s, e, w)
    }
  }
  function hang(s, z = 25) {
    reach(s, offset(sh(s), 3, -62, s * (z - 18)), [-1, 0, s * 0.2])
  }
  const handWeights = db,
    barAt = bar
  let weightDir = Z,
    heldBoth = false,
    extra = null
  // World coordinates are in centimeters. Y is up, X faces forward and Z
  // separates right and left. Feet, benches and fixed handles constrain the pose.

  if (has('push-up') || has('shoulder-tap')) {
    const knees = has('knee'),
      pike = has('pike'),
      arch = has('archer'),
      tap = has('tap'),
      scap = has('scapular')
    const stance = arch ? 51 : has('wide') ? 43 : has('diamond') ? 5 : has('close') ? 11 : 23
    az = pike
      ? 19
      : arch
        ? 48
        : tap
          ? is('shoulder-tap')
            ? 56
            : 43
          : has('diamond')
            ? 43
            : has('wide')
              ? 35
              : 24
    el = arch ? 30 : tap ? 6 : 18
    let handX
    if (pike) {
      const a = 126 + 27 * q
      const shoulderY = 61 - 26 * q
      const height = min(knees ? 88 : 104, shoulderY - 52 * C(a))
      body([0, height, 0], a, 136 + 27 * q)
      handX = 44
      // The kneeling version uses a steeper torso and lower hips.
      if (knees) body([0, 49, 0], 93 + 25 * q, 118 + 24 * q)
      for (const s of sides) {
        if (knees) leg(s, [-5, 6, 13 * s], [-47, 7, 13 * s], -153)
        else plant(s, [-48, 19, 16 * s], 74)
      }
    } else {
      const y = arch ? 50 - 31 * q : tap ? 66 : scap ? 66 - 5 * q : 66 - 44 * q
      const z = arch ? q * 26 * alternate : tap ? -6 * q * alternate : 0
      const start = [0, knees ? 6 : 19, 0],
        d = knees ? 95 : 138
      const dx = sqrt(d * d - (y - start[1]) ** 2 - z * z)
      const a = atan2(dx, y - start[1]) / rad
      body([(dx * (d - 52)) / d, y - 52 * C(a), z], a, a - 4)
      for (const s of sides) {
        if (knees) leg(s, [0, 6, 12 * s], [-36, 29, 12 * s], -136)
        else
          leg(
            s,
            mix(offset(start, 0, 0, s * (tap ? 22 : 11)), hh(s), 0.5),
            offset(start, 0, 0, s * (tap ? 22 : 11)),
            74,
          )
      }
      handX = dx - (tap || scap ? 0 : 8 * q)
      if (knees) handX = 82
      else if (!tap) handX = 129
    }
    for (const s of sides) {
      let w = [handX, 3, s * stance]
      if (arch) w[2] = s * 48
      if (tap && s === alternate) {
        const dest = offset(sh(-s), is('shoulder-tap') ? -6 : 0, -8, s * 5)
        w = offset(mix(w, dest, q), 8 * sin(PI * q), 0, 0)
      }
      if (tap && s === alternate) reach(s, w, [-0.65, -1, 0.45 * s])
      else if (scap) arm(s, mix(sh(s), w, 0.5), w)
      else reach(s, w, [-1, 0.28, s * (arch ? 1 : has('wide') ? 1.4 : has('diamond') ? 0.12 : 0.45)])
    }
  } else if (has('prone-') || has('snow-angel')) {
    az = 5
    el = 57
    body([0, 10, 0], 86, 86)
    for (const s of sides) {
      leg(s, [-43, 7, 11 * s], [-85, 6, 14 * s], -174)
      if (has('snow')) {
        const a = 15 + 146 * q
        arm(s, offset(sh(s), 31 * C(a), 2, s * 31 * S(a)), offset(sh(s), 62 * C(a), 4, s * 62 * S(a)))
      } else if (has('raise')) {
        const a = has('y-') ? 46 : 89
        const d = 12 * S(q * 88)
        arm(
          s,
          offset(sh(s), 30 * C(a), -5 + d, s * 30 * S(a)),
          offset(sh(s), 60 * C(a), -10 + 1.85 * d, s * 60 * S(a)),
        )
      } else {
        let a = (has('w-') ? 57 : 22) + (has('y-') ? 62 : 76) * q
        const e = offset(sh(s), 31 * C(a), q * 2, s * 31 * S(a))
        const bend = has('w-') ? 36 - 60 * q : 22 - 25 * q
        arm(s, e, offset(e, 31 * C(bend), -3 + q * 6, s * 31 * S(bend)))
      }
    }
  } else if (
    (pattern === 'press' && id !== 'chest-press') ||
    pattern === 'incline' ||
    has('pullover') ||
    has('skull') ||
    has('lying-barbell') ||
    has('close-grip-bench')
  ) {
    const ground = has('floor'),
      incline = has('incline'),
      extension = has('skull') || has('extension')
    const height = ground ? 11 : 53
    body([0, height, 0], incline ? -60 : -90)
    az = has('close') ? 45 : has('pullover') ? 18 : bar ? 42 : 27
    el = bar ? 13 : 17
    if (!ground) {
      seat(-26, 42, 91)
      if (incline) line([-3, 41, 0], [-76, 84, 0], 8, slate)
    }
    for (const s of sides) {
      if (ground) plant(s, [66, 7, s * 17])
      else leg(s, [39, 50, s * 21], [36, 7, s * 26])
      if (has('pullover')) {
        const a = -(6 + 92 * q),
          bend = has('bent') ? 35 : 14
        const e = offset(sh(s), 31 * S(a + bend), 31 * C(a + bend), s * (db ? -5 : 4))
        const w = offset(e, 31 * S(a - bend), 31 * C(a - bend), s * (db ? -10 : 0))
        arm(s, e, w)
        heldBoth = db
      } else if (extension) {
        const e = offset(sh(s), -8 - 4 * q, 29, 2 * s)
        arm(s, e, offset(e, -31 * S(9 + 105 * q), 31 * C(9 + 105 * q)))
      } else {
        const close = has('close'),
          grip = close ? 21 : db ? 20 + 21 * q : 41
        const top = bar ? (close ? 62 : 58) : 62
        const liftHeight = ground ? 29 : has('spoto') ? 19 : incline ? 17 : 13
        let w = offset(
          shoulder,
          (incline ? -2 : 0) + q * (incline ? 3 : 11),
          top - (top - liftHeight) * q,
          s * grip,
        )
        reach(s, w, [close ? 1 : 0.53, -0.7, s * (close ? 0.32 : 1)])
      }
    }
    if (has('neutral')) weightDir = X
  } else if (id === 'chest-press' || pattern === 'overhead') {
    const chest = id === 'chest-press'
    if (chest || has('seated') || has('arnold')) {
      seated()
      line([-13, 46, 0], [-13, 118, 0], 9, slate)
    } else stand()
    az = chest ? 30 : has('arnold') ? 67 : 50
    el = 9
    for (const s of sides) {
      if (chest) {
        let w = offset(shoulder, 17 + 42 * q, -6, s * (35 - 7 * q))
        reach(s, w, [-1, -1, s * 0.9])
        line(offset(w, 0, -9), offset(w, 0, 12), 4, jet)
        line(offset(w, 0, -9), [-18, 7, 35 * s], 4, steel)
      } else {
        const arnold = has('arnold')
        const w = offset(
          sh(s),
          arnold ? 25 * (1 - q) : 14 * (1 - q),
          8 + 53 * q,
          s * (arnold ? -7 + 15 * q : bar ? 13 : 21 - 15 * q),
        )
        reach(s, w, [arnold ? 1 - q : -0.2, -1, s * (arnold ? 0.25 + q : 1)])
        if (arnold) weightDir = [S(180 * q), 0, C(180 * q)]
      }
    }
  } else if (pattern === 'triceps' && (has('pushdown') || has('rope'))) {
    stand()
    body([-5, 93, 0], 10, 4)
    az = 31
    machine(62, 192)
    const rope = has('rope')
    const jointPoint = offset(
      shoulder,
      -2 + 30 * C(77 * q - 10),
      -30 - 31 * S(77 * q - 10) + (rope ? 11 : 0),
      0,
    )
    cable([62, 192, 0], jointPoint)
    for (const s of sides) {
      const e = offset(sh(s), -2, -30, 0)
      const w = offset(e, 30 * C(77 * q - 10), -31 * S(77 * q - 10), s * (rope ? 14 * q - 5 : -3))
      arm(s, e, w)
      if (rope) cable(jointPoint, w)
    }
    if (!rope) line(arms[-1].w, arms[1].w, 4, jet)
  } else if (
    pattern === 'lateral' ||
    pattern === 'curl' ||
    has('kickback') ||
    has('face-pull') ||
    has('pec-deck')
  ) {
    const kick = has('kickback'),
      face = has('face-pull'),
      pec = has('pec-deck')
    stand()
    az = pattern === 'lateral' ? 74 : pattern === 'curl' ? 39 : 40
    el = 9
    if (kick) {
      body([-21, 85, 0], 57, 52)
      az = 25
    }
    if (pec) {
      seated()
      machine(78, 140)
      az = 50
      el = 23
    }
    if (face) machine(101, 161)
    if (has('cable')) machine(0, 35, -66)
    for (const s of sides) {
      const start = sh(s)
      if (pattern === 'lateral') {
        if ((single || mode === 'machine') && s < 0) {
          hang(s)
          continue
        }
        const a = 8 + 80 * q,
          b = has('bent') ? 42 : 10
        const e = offset(start, 3, -30 * C(a), s * 30 * S(a))
        const w = offset(e, 32 * S(b), -31 * C(a) * C(b), s * 31 * S(a) * C(b))
        arm(s, e, w)
        if (has('cable')) cable([0, 4, -66], w)
        weightDir = X
      } else if (kick) {
        const e = offset(start, -29, -9, 3 * s)
        arm(s, e, offset(e, -32 * S(-5 + 79 * q), -32 * C(-5 + 79 * q)))
        weightDir = X
      } else if (face) {
        const w = offset(start, 60 - 51 * q, 2 + 6 * q, s * (q * 12 - 8))
        reach(s, w, [-1, -0.1, s * 1.6])
        cable([101, 161, 0], w)
      } else if (pec) {
        const w = offset(start, 60 * C(87 * q), -3, s * (6 + 54 * S(87 * q)))
        reach(s, w, [0, -1, s * 0.7])
        line(offset(w, 0, -9), offset(w, 0, 10), 3, jet)
        line(offset(w, 0, 10), [78, 140, 0], 2, steel)
      } else {
        const angle = has('pulse') ? 78 + 24 * q : has('self') ? 34 + 81 * q : 8 + 134 * q
        const e = offset(start, 2 + 3 * q, -30, 3 * s)
        const w = offset(e, 32 * S(angle), -32 * C(angle), s * (has('self') ? -14 : 4))
        arm(s, e, w)
        if (has('hammer')) weightDir = [C(angle), S(angle), 0]
        if (has('reverse')) weightDir = [0.3, 0, 1]
        if (has('pulse')) weightDir = X
      }
    }
    if (has('self')) reach(-1, offset(arms[1].w, 0, 4, -5), [0.5, -1, -1])
  } else if (id === 'seated-cable-row' || has('pulldown')) {
    const row = id === 'seated-cable-row'
    seated()
    az = row ? 27 : 46
    el = 11
    if (row) {
      machine(102, 99)
      for (const s of sides) {
        plant(s, [78, 31, 13 * s])
        reach(s, offset(shoulder, 56 - 38 * q, -16, s * 12), [-1, -0.65, s * 0.55])
        cable([102, 86, 0], arms[s].w)
      }
      line([79, 26, -21], [79, 26, 21], 6, navy)
    } else {
      machine(36, 202, -26)
      line([36, 202, -26], [18, 202, 0], 5, slate)
      const narrow = has('neutral')
      for (const s of sides) {
        const w = offset(shoulder, 10 + 5 * q, (narrow ? 61 : 55) - 49 * q, s * (narrow ? 19 : 45))
        reach(s, w, [-0.4, -1, s * (narrow ? 0.14 : 1)])
        if (narrow) line(offset(w, -8), offset(w, 8), 3, jet)
      }
      line(arms[1].w, arms[-1].w, 3, jet)
      cable([18, 202, 0], mix(arms[1].w, arms[-1].w, 0.5))
      line([19, 65, -25], [19, 65, 25], 7, navy)
    }
  } else if (pattern === 'row' || pattern === 'rear') {
    const flat = has('pendlay'),
      gorilla = has('gorilla'),
      fly = has('fly')
    const high = has('wide'),
      wide = high || has('rear') || has('elbow-out')
    const a = flat ? 85 : single ? 74 : gorilla ? 64 : has('underhand') ? 46 : high ? 72 : 61
    az = fly ? 54 : gorilla ? 51 : high ? 43 : bar ? 36 : 26
    el = fly ? 27 : 16
    body([flat ? -30 : -26, flat ? 76 : gorilla ? 68 : 84, 0], a, a - 5)
    for (const s of sides) {
      plant(s, [0, 7, (gorilla ? 36 : 16) * s], 0, gorilla ? 0.57 : 0.1)
      const start = sh(s)
      if (single && s < 0) {
        const w = offset(start, 12, -60)
        reach(s, w, [1, 0, -1])
        seat(w[0], w[1] - 3, 33)
        continue
      }
      if (fly) {
        const a = 9 + 78 * q
        const e = offset(start, 0, -30 * C(a), 30 * S(a) * s)
        arm(s, e, offset(e, 8, -29 * C(a - 10), 29 * S(a - 10) * s))
        weightDir = X
      } else {
        const t = gorilla && s !== alternate ? 0 : q
        const w = offset(
          shoulder,
          -5 - (high ? 0 : wide ? 6 : 16) * t,
          -(high ? 53 : wide ? 57 : 61) + (high ? 38 : wide ? 34 : 40) * t,
          s * (high ? 49 : wide ? 37 : gorilla ? 17 : single ? 27 : has('underhand') ? 23 : 27),
        )
        reach(s, w, [-1, 0.3, s * (wide ? 1.3 : 0.18)])
        if (db) weightDir = gorilla ? [0.7, 0, 1] : X
      }
    }
  } else if (pattern === 'squat' || pattern === 'hinge') {
    const hinge = pattern === 'hinge',
      sumo = has('sumo'),
      roman = has('romanian')
    const free = mode === 'body',
      straight = roman || (free && hinge)
    az = sumo ? 50 : has('front') ? 29 : bar && !hinge ? 32 : 21
    el = 10
    const depth = hinge ? (straight ? 12 : sumo ? 42 : db ? 39 : 34) : 48
    const width = sumo ? 39 : hinge ? 14 : 19
    const back = hinge ? (straight ? 31 : sumo ? 18 : 27) : has('front') ? 16 : 24
    const ang = (hinge ? (straight ? 72 : sumo ? 46 : 64) : has('front') ? 18 : 32) * q
    const y = 7 + sqrt(87 ** 2 - (width - 9) ** 2) - depth * q
    body([-back * q, y, 0], ang, ang * 0.82)
    for (const s of sides) {
      plant(s, [0, 7, s * width], 0, sumo ? 0.82 : 0.16)
      if (hinge && !free) {
        const w = [
          (bar ? 9 : 3) + (straight ? 3 : 0) * q,
          shoulder[1] - sqrt(max(0, 62.5 ** 2 - (shoulder[0] - (bar ? 9 : 3)) ** 2)),
          s * (sumo ? 18 : bar ? 26 : 27),
        ]
        reach(s, w, [-1, 0, s * 0.1])
        if (db) weightDir = X
      } else if (hinge) {
        if (has('good')) reach(s, sum(sh(s), mul(U, 12), mul(F, -6), mul(Z, -9 * s)), [0.4, 0, s])
        else reach(s, offset(hh(s), 7, 7, 9 * s), [-1, 0.5, s * 0.4])
      } else if (free) {
        if (has('pause')) reach(s, offset(shoulder, 21, -6, 4 * s), [-0.2, -1, s])
        else {
          const a = has('tempo') ? 46 - 42 * q : 8
          reach(s, offset(sh(s), 62 * C(a), -62 * S(a), -6 * s), [0, -1, s * 0.2])
        }
      } else if (db && !has('front')) {
        hang(s, 31)
        weightDir = X
      }
    }
    if (!hinge && (bar || has('front'))) rack(has('front'))
  } else if (pattern === 'lunge') {
    const split = has('split'),
      length = split ? 89 : 90 * min(1, q * 1.8)
    az = 25
    el = 9
    body([-length * 0.43, split ? 80 - 33 * q : 93 - 46 * q, 0], 6 + 8 * q, 5)
    plant(1, [0, 7, 12])
    const aa = split ? 1 : clamp(q * 2)
    const rear = [-length, 7 + 12 * aa + (split ? 0 : 8 * sin(aa * PI)), -12]
    plant(-1, rear, aa * 76)
    for (const s of sides) {
      if (db) {
        hang(s)
        weightDir = X
      }
      if (mode === 'body') reach(s, offset(hh(s), 4, 5, s * 9), [-1, 0.4, s * 0.35])
    }
    if (bar) rack()
  } else if (pattern === 'bridge') {
    const thrust = has('thrust'),
      frog = has('frog')
    az = frog ? 45 : 24
    el = frog ? 36 : 12
    const a = thrust ? -55 - 35 * q : -90 - 36 * q
    const y = thrust ? 50 : 11
    body([-52 - 52 * S(a), y - 52 * C(a), 0], a, thrust ? -56 : -89)
    if (thrust) seat(-60, 39, 22, 67)
    for (const s of sides) {
      plant(s, [thrust ? 43 : 53, 7, s * (frog ? 4 : 16)], 0, frog ? 2.6 : 0.2)
      if (db || bar) reach(s, offset(hip, 1, 11, s * (bar ? 24 : 16)), [0, -1, s * 0.15])
      else reach(s, offset(shoulder, 57, -6, s * 21), [0, -1, s * 0.8])
    }
    if (db) heldBoth = true
    if (bar) extra = 'hip'
  } else if (pattern === 'calves') {
    const rise = has('pulse') ? 4 + 5 * q : 10 * q
    az = has('bent') ? 12 : 27
    el = 7
    if (has('seated')) {
      seated()
      for (const s of sides) {
        leg(s, [42, 50 + rise, 14 * s], [45, 7 + rise, 14 * s], rise * 3.4)
        reach(s, offset(legs[s].k, -5, 9, s * 2), [-1, -0.1, s * 0.7])
      }
      weightDir = X
    } else {
      if (has('bent')) {
        body([-11, 82 + rise, 0], 19, 6)
        for (const s of sides) plant(s, [0, 7 + rise, s * 14], rise * 3.3)
      } else stand(0, 0, 14, rise)
      if (bar) rack()
      else
        for (const s of sides) {
          if (db) {
            hang(s)
            weightDir = X
          } else reach(s, offset(hh(s), 7, 9, 8 * s), [-1, 0.5, s * 0.6])
        }
    }
  } else if (has('dead-bug') || has('hollow')) {
    const hollow = has('hollow')
    const a = hollow ? -73 + 11 * (2 * q - 1) : -87
    az = 20
    el = 18
    body([0, hollow ? 12 : 11, 0], a, hollow ? a + 17 : -82)
    for (const s of sides) {
      const active = alternate === s
      const f = hollow ? 70 + 11 * (2 * q - 1) : active ? 72 * q : 0
      const k = offset(hh(s), 43 * S(f), 43 * C(f))
      const b = hollow ? f + 6 : active ? 90 - 8 * q : 90
      leg(s, k, offset(k, 43 * S(b), 43 * C(b)), 15)
      const c = hollow ? a + 8 : active ? 0 : -90 * q
      arm(s, axis(sh(s), up(c), 31), axis(sh(s), up(c), 62))
    }
  } else if (id === 'bird-dog') {
    body([0, 49, 0], 72, 75)
    az = 20
    el = 18
    for (const s of sides) {
      const t = s === alternate ? q : 0,
        r = s !== alternate ? q : 0
      const k = offset(hh(s), -43 * S(t * 83), -43 * C(t * 83))
      leg(s, k, offset(k, -43 * C(t * 8), 43 * S(t * 8)), -161)
      const e = offset(sh(s), 31 * S(r * 95), -31 * C(r * 95))
      arm(s, e, offset(e, 31 * S(r * 95), -31 * C(r * 95)))
    }
  } else if (id === 'wall-slide') {
    stand()
    az = 59
    el = 5
    line([-13, 0, -57], [-13, 210, -57], 3, pale)
    for (const s of sides) {
      const e = offset(sh(s), -6, -5 + 30 * q, s * (30 - 14 * q * q))
      arm(s, e, offset(e, 0, 31, s * (4 - 14 * q)))
      line([-13, 0, 0], [-13, 0, 49 * s], 3, steel)
    }
  } else if (pattern === 'hang' || pattern === 'dip') {
    const dip = pattern === 'dip',
      chin = has('chin')
    az = chin ? 56 : dip ? 32 : 46
    el = 8
    if (dip) {
      body([-5, 118 - 30 * q, 0], 8 + 15 * q, 7)
      for (const s of sides) {
        const w = [0, 111, 29 * s]
        line([-32, 111, 29 * s], [32, 111, 29 * s], 5, jet)
        line([23, 0, 29 * s], [23, 109, 29 * s], 6, slate)
        line([-26, 2, 29 * s], [30, 2, 29 * s], 5, jet)
        reach(s, w, [-1, 0.25, s * 0.3])
      }
    } else {
      body([-2 - 10 * q, 108 + 67 * q, 0], -4 * q, 0)
      line([0, 219, -62], [0, 219, 62], 5, jet)
      for (const s of sides) {
        const w = [0, 219, s * (chin ? 17 : 37)]
        reach(s, w, [-0.15, -1, s * (chin ? 0.3 : 1)])
      }
    }
    for (const s of sides) {
      const k = offset(hh(s), 8, -42)
      leg(s, k, offset(k, -36, -23, -s * 5), 57)
    }
    if (has('weighted')) extra = 'belt'
  } else throw Error('Missing motion ' + id)

  // Orthographic projection, with far limbs and the back disc behind the torso.
  const P = ([x, y, z]) => [C(az) * x - S(az) * z, S(el) * (S(az) * x + C(az) * z) - C(el) * y]
  let box = [Infinity, Infinity, -Infinity, -Infinity],
    art = ''
  function bounds(p, r = 0) {
    const [x, y] = p
    box = [min(box[0], x - r), min(box[1], y - r), max(box[2], x + r), max(box[3], y + r)]
  }
  const path = (d, c, stroke = 'none', width = 0) => {
    art += '<path d="' + d + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + n(width) + '"/>'
  }
  const poly = (ps, c) => {
    for (const p of ps) bounds(p)
    path('M' + ps.map(xy).join('L') + 'Z', c)
  }
  const stroke = (ps, w, c) => {
    for (const p of ps) bounds(p, w / 2)
    path('M' + ps.map(xy).join('L'), 'none', c, w)
  }
  const oval = (o, rx, ry, c, a = 0) => {
    const rx2 = abs(rx * C(a)) + abs(ry * S(a)),
      ry2 = abs(rx * S(a)) + abs(ry * C(a))
    bounds([o[0] - rx2, o[1] - ry2])
    bounds([o[0] + rx2, o[1] + ry2])
    art +=
      '<ellipse rx="' +
      n(rx) +
      '" ry="' +
      n(ry) +
      '" fill="' +
      c +
      '" transform="translate(' +
      xy(o) +
      ') rotate(' +
      n(a) +
      ')"/>'
  }
  const circle = (o, r, c) => oval(o, r, r, c)
  const rod = (a, b, w, c) => stroke([P(a), P(b)], w, c)
  const disc = (o, r, c) => circle(P(o), r, c)
  const local = (o, x, y) => (a, b) => sum(o, mul(x, a), mul(y, b))
  const turn = ([x, y]) => [-y, x]
  // Polygonal contours, with overlapping rounded joints. The cross section of
  // each limb changes along its length rather than scaling a fixed sprite.
  function contour(a, b, widths, c, tint = null, dir = 1) {
    const A = P(a),
      B = P(b),
      d = sub(B, A),
      L = len(d),
      u = unit(d),
      r = mul(turn(u), dir)
    const left = [],
      right = []
    for (const [f, w, v = w] of widths) {
      const m = add(A, mul(d, f))
      left.push(axis(m, r, w))
      right.unshift(axis(m, r, -v))
    }
    poly([...left, ...right], c)
    const [first, last] = [widths[0][1], widths.at(-1)[1]]
    circle(A, first, c)
    circle(B, last, c)
    if (tint && L > 7) {
      const mid = add(mix(A, B, 0.54), mul(r, widths[Math.floor(widths.length / 2)][1] * 0.35))
      poly([left[0], ...left.slice(1, -1), left.at(-1), mid], tint)
    }
  }
  const shoe = (s, ankle, angle) => {
    const f = front(angle),
      u = up(angle)
    const t = (a, b) => P(sum(ankle, mul(f, a), mul(u, b)))
    const pts = (v, c) =>
      poly(
        v.map((p) => t(...p)),
        c,
      )
    pts(
      [
        [-7, -5],
        [-6, 3],
        [-2, 6],
        [3, 5],
        [7, 2],
        [18, -1],
        [20, -4],
        [16, -6],
      ],
      s > 0 ? navy : deep,
    )
    pts(
      [
        [-7, -4],
        [13, -4],
        [20, -3],
        [20, -5],
        [16, -7],
        [-7, -7],
      ],
      s > 0 ? white : pale,
    )
    stroke([t(-6, -6.8), t(15, -6.8), t(20, -5)], 1.3, jet)
    stroke([t(0, -2), t(5, -0.5), t(8, -2)], 1.8, ember)
    stroke([t(7, 1.2), t(9, -0.3)], 1, white)
  }
  function lower(s) {
    const { k, a, foot } = legs[s],
      h = hh(s),
      near = s > 0
    const base = near ? skin : shade,
      lightSide = near ? light : skin
    const sign = tilt > 50 && tilt < 110 ? 1 : -1
    contour(
      k,
      a,
      [
        [0, 5.9],
        [0.22, 6.6, 7.1],
        [0.38, 5.9, 7.2],
        [0.72, 3.8, 4.2],
        [1, 3.4],
      ],
      base,
      near ? shade : dark,
      sign,
    )
    contour(
      mix(k, a, 0.62),
      a,
      [
        [0, 4.5],
        [0.84, 3.9],
        [1, 4],
      ],
      near ? white : pale,
    )
    rod(mix(k, a, 0.66), mix(k, a, 0.7), 8.6, jet)
    rod(mix(k, a, 0.73), mix(k, a, 0.75), 8.1, slate)
    shoe(s, a, foot)
    contour(
      h,
      k,
      [
        [0, 10],
        [0.27, 10.6, 10],
        [0.48, 10.4, 9.4],
        [0.7, 8.9, 8.2],
        [0.9, 6, 5.5],
        [1, 5.8],
      ],
      base,
      near ? shade : dark,
      sign,
    )
    disc(k, 4.7, base)
    if (near) rod(mix(h, k, 0.73), mix(h, k, 0.87), 3, lightSide)
    const hem = mix(h, k, 0.58)
    contour(
      h,
      hem,
      [
        [0, 11.8],
        [0.4, 12.1],
        [1, 11.2],
      ],
      near ? ember : red,
      near ? red : '#922b1a',
      sign,
    )
    const u = unit(sub(P(hem), P(h))),
      v = turn(u),
      loc = local(P(hem), v, u)
    poly([loc(-11.3, -4), loc(11.3, -4), loc(11.3, 2), loc(-11.3, 2)], near ? ember : red)
    if (near) {
      stroke([axis(P(h), v, 4), loc(6, -3)], 1.8, sun)
      stroke([loc(-8, -4), loc(-2, -4)], 1.8, white)
    }
  }
  const trunk = () => {
    const h = P(hip),
      d = sub(P(shoulder), h),
      side = turn(unit(d))
    const width = sqrt(1 + 0.86 * S(az) ** 2)
    const plane = local(h, d, mul(side, width))
    const pts = (v, c) =>
      poly(
        v.map(([y, x]) => plane(y, x)),
        c,
      )
    circle(h, 12 * width, ember)
    pts(
      [
        [-0.1, -12],
        [-0.08, 12],
        [0.21, 11],
        [0.21, -11],
      ],
      ember,
    )
    pts(
      [
        [0.09, -12],
        [0.09, 12],
        [0.2, 11],
        [0.2, -11],
      ],
      red,
    )
    pts(
      [
        [0.12, -12.5],
        [0.1, 11.8],
        [0.5, 11],
        [0.73, 14],
        [0.92, 14],
        [1.04, 11],
        [1.07, -9],
        [0.87, -13],
        [0.57, -11],
        [0.43, -10.5],
      ],
      jet,
    )
    pts(
      [
        [0.14, -8.5],
        [0.15, 11],
        [0.54, 10],
        [0.83, 13.7],
        [1, 11],
        [1.04, -6],
        [0.85, -9],
        [0.46, -5],
      ],
      navy,
    )
    pts(
      [
        [0.72, -3],
        [0.96, -8],
        [1.035, 5],
        [0.9, 13.1],
        [0.81, 13],
        [0.72, 9],
      ],
      slate,
    )
    pts(
      [
        [0.15, -8],
        [0.16, -4],
        [0.57, -1],
        [0.89, -8],
        [0.76, -8],
        [0.5, -6],
      ],
      deep,
    )
    stroke([plane(0.16, -10), plane(0.5, -8.6), plane(0.8, -11)], 1.5, slate)
    for (let j = 0; j < 3; j++)
      stroke([plane(0.83, 4 + j * 1.6), plane(0.88, 4.7 + j * 1.6)], 1.15, j === 2 ? ember : white)
    if (extra === 'belt') {
      rod(offset(hip, -1, 2, -10), offset(hip, -1, 2, 10), 7, deep)
      const load = offset(hip, 9, -36, 0)
      for (const s of sides) rod(offset(hip, 8, 3, s * 11), load, 1.5, steel)
      disc(load, 13, jet)
      disc(load, 9, slate)
      disc(load, 4, ember)
    }
  }
  function head() {
    const hu = up(headTilt),
      hf = front(headTilt)
    const base = axis(shoulder, U, 6)
    const mid = sum(base, mul(hu, 14), mul(hf, 2))
    rod(shoulder, mid, 12, shade)
    const v = unit(sub(P(axis(mid, hu, 4)), P(mid)))
    const f = turn(v),
      t = local(P(mid), f, v)
    const hx = max(0.28, C(az))
    const face = (pts, c) =>
      poly(
        pts.map(([a, b]) => t(a, b)),
        c,
      )
    oval(P(mid), 10.2, 11, shade, atan2(f[1], f[0]) / rad)
    const edge = 9 + hx
    face(
      [
        [-5, 6],
        [7, 8],
        [edge, 4],
        [edge, 1],
        [edge + 1.8 * hx, -2.4],
        [edge, -3],
        [edge - 1.7, -9.8],
        [6 * hx, -12],
        [-4, -8],
      ],
      skin,
    )
    face(
      [
        [-4, -4],
        [0, -6],
        [6 * hx, -10],
        [edge - 1, -7],
        [edge - 2, -10],
        [5 * hx, -12.2],
        [-4, -8],
      ],
      shade,
    )
    face(
      [
        [-9, -4],
        [-11, 2],
        [-9.5, 9],
        [-4, 12],
        [0, 11.5],
        [6, 13.5],
        [10.3, 10.8],
        [9, 6.5],
        [3, 6],
        [0, 4],
        [-1.2, -1.3],
        [-4, -0.9],
        [-6, -5],
      ],
      black,
    )
    stroke([t(-6, 8), t(-3, 9), t(0.7, 8.5)], 1.5, slate)
    circle(t(-2, -1.8), 2.65, skin)
    circle(t(-2.2, -2), 1.1, shade)
    stroke([t(4 * hx, 2.4), t(4 * hx + 3, 1.8)], 1.4, deep)
    circle(t(4 * hx + 1.8, 0.1), 0.85, deep)
    stroke([t(4 * hx + 2, -6), t(4 * hx + 4.1, -6)], 0.86, dark)
  }
  function upper(s) {
    const { e, w } = arms[s],
      start = sh(s),
      near = s > 0
    const base = near ? skin : shade
    contour(
      start,
      e,
      [
        [0, 7.6],
        [0.28, 7.5, 8.4],
        [0.57, 6.9, 7.6],
        [0.76, 6.4, 6],
        [1, 4.2],
      ],
      base,
      near ? shade : dark,
    )
    disc(start, 8.6, base)
    if (near) rod(mix(start, e, 0.12), mix(start, e, 0.45), 4.2, light)
    contour(
      e,
      w,
      [
        [0, 4.35],
        [0.23, 5.7, 5.3],
        [0.47, 5.3, 4.9],
        [0.77, 3.6],
        [1, 3],
      ],
      base,
      near ? shade : dark,
    )
    // Raglan sleeve and wrist wrap.
    const sleeve = mix(start, e, 0.29)
    rod(start, sleeve, 16.9, near ? navy : jet)
    disc(start, 9, near ? slate : navy)
    rod(mix(start, e, 0.24), mix(start, e, 0.33), 15.4, near ? navy : jet)
    rod(mix(e, w, 0.78), mix(e, w, 0.86), 7.5, deep)
    rod(mix(e, w, 0.82), mix(e, w, 0.84), 7.7, near ? slate : navy)
    disc(w, 4.7, base)
    if (!bar && !db && w[1] < 6) rod(offset(w, -1), offset(w, 8), 5, base)
  }
  // Handles and collars have a projected elliptical face perpendicular to
  // their shaft. Split the bar into back and front layers at the grip.
  function plate(pos, dir, r, thick, near) {
    const v = unit(dir),
      tip = axis(pos, v, thick)
    const d = sub(P(tip), P(pos)),
      a = atan2(d[1], d[0]) / rad
    const face = max(0.11, sqrt(max(0, 1 - (len(d) / thick) ** 2)))
    const ellipse = (p, k, c) => oval(P(p), r * k * face, r * k, c, a)
    ellipse(pos, 1, deep)
    const f = mul(turn(unit(d)), r)
    poly([add(P(pos), f), add(P(tip), f), sub(P(tip), f), sub(P(pos), f)], jet)
    ellipse(tip, 1, near ? slate : navy)
    ellipse(tip, 0.91, jet)
    ellipse(tip, 0.77, navy)
    ellipse(tip, 0.59, jet)
    ellipse(tip, 0.37, near ? ember : red)
    ellipse(tip, 0.24, pale)
    ellipse(tip, 0.12, deep)
  }
  function bell(w, dir) {
    const u = unit(dir),
      a = axis(w, u, -9),
      b = axis(w, u, 9)
    plate(axis(a, u, -6), u, 9, 6, false)
    rod(a, b, 3.9, steel)
    disc(w, 4.5, skin)
    plate(b, u, 9, 6, true)
  }
  const middle = mix(arms[-1].w, arms[1].w, 0.5)
  const radius =
    extra === 'hip'
      ? 11
      : pattern === 'hinge'
        ? 21
        : pattern === 'squat'
          ? 19
          : pattern === 'curl'
            ? 11
            : 16
  const barLength = radius < 14 ? 54 : pattern === 'press' || pattern === 'row' ? 79 : 69
  // Ground shadows sit under each point of contact, even in a three-quarter view.
  const shadow = (p, w) => oval(P([p[0], 0, p[2]]), w, 2.3, '#e1e0d9', el * S(az))
  for (const s of sides) {
    const { a, k, foot } = legs[s],
      { w } = arms[s]
    if (a[1] <= 20 && foot >= 0) shadow(offset(a, foot > 50 ? 1 : 6), foot > 50 ? 8 : 15)
    if (w[1] <= 5) shadow(offset(w, 3), 9)
    if (k[1] <= 7) shadow(k, 10)
  }
  if (hip[1] < 14) shadow(hip, 20)
  if (shoulder[1] < 15) shadow(shoulder, 21)
  for (const [a, b, w, c] of bases) {
    rod(a, b, w, c)
    if (w > 3)
      rod(
        mix(a, b, 0.1),
        mix(a, b, 0.88),
        w * 0.22,
        c === navy ? slate : c === slate ? steel : c === jet ? slate : pale,
      )
  }
  for (const [a, b] of ropes) rod(a, b, 1.5, jet)
  if (barAt) {
    plate(offset(middle, 0, 0, -barLength - 7), Z, radius, 7, false)
    rod(offset(middle, 0, 0, -barLength), offset(middle, 0, 0, barLength), 3.5, steel)
  }
  lower(-1)
  upper(-1)
  if (handWeights && !heldBoth && !single) bell(arms[-1].w, weightDir)
  lower(1)
  trunk()
  head()
  upper(1)
  if (handWeights && !heldBoth) bell(arms[1].w, weightDir)
  if (handWeights && heldBoth) {
    bell(middle, has('pullover') ? Y : Z)
  }
  if (barAt) {
    const onBack = (has('squat') && !has('front')) || pattern === 'calves' || pattern === 'lunge'
    const from = offset(middle, 0, 0, onBack ? 10 : -barLength)
    const end = offset(middle, 0, 0, barLength + 12)
    rod(from, end, 3.7, slate)
    rod(from, end, 2.3, pale)
    for (const s of sides) {
      if (s < 0 && onBack) continue
      const w = arms[s].w
      rod(offset(w, 0, 0, -2), offset(w, 0, 0, 2), 7.6, s > 0 ? skin : shade)
      if (has('underhand') || has('reverse-curl')) disc(offset(w, 0, -2.1), 2.9, shade)
    }
    plate(offset(middle, 0, 0, barLength), Z, radius, 7, true)
  }
  if ([box, art].join('').includes('NaN') || !box.every(Number.isFinite))
    throw Error(id + ' invalid coordinates')
  return { art, box }
}

function frames(lift) {
  const alternate = /archer|gorilla|shoulder-tap|bird-dog|dead-bug/.test(lift.id)
  const slow = /tempo|slow|paus|spoto/.test(lift.id)
  const count = slow ? 40 : alternate ? 44 : 30
  const shots = Array.from({ length: count }, (_, i) => {
    const phase = ((i * (alternate ? 2 : 1)) / count) % 1
    const t = slow
      ? phase < 0.53
        ? phase / 0.53
        : phase < 0.72
          ? 1
          : (1 - phase) / 0.28
      : 1 - abs(2 * phase - 1)
    return draw(lift, 0.5 - 0.5 * cos(PI * t), i < count / 2 ? 1 : -1)
  })
  const lx = min(...shots.map((f) => f.box[0])),
    rx = max(...shots.map((f) => f.box[2]))
  const ty = min(...shots.map((f) => f.box[1])),
    by = max(...shots.map((f) => f.box[3]))
  const scale = min(348 / (rx - lx), 251 / (by - ty)),
    dx = 192 - ((lx + rx) * scale) / 2,
    dy = 140 - ((ty + by) * scale) / 2
  const baseline = n(by * scale + dy - 3),
    span = n(min(160, max(62, (rx - lx) * scale * 0.48)))
  const svg = ({ art }) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="768" height="576" viewBox="0 0 384 288" role="img" aria-label="' +
    lift.name +
    '"><title>' +
    lift.name +
    '</title><rect width="384" height="288" fill="' +
    floor +
    '"/><ellipse cx="192" cy="' +
    baseline +
    '" rx="' +
    span +
    '" ry="4" fill="#eeede7"/><g stroke-linecap="round" stroke-linejoin="round" transform="translate(' +
    n(dx) +
    ' ' +
    n(dy) +
    ') scale(' +
    scale.toFixed(5) +
    ')">' +
    art +
    '</g></svg>'
  return shots.map(svg)
}
function encode(dest, images) {
  const args = [
    '-v',
    'error',
    '-y',
    '-threads',
    '1',
    '-f',
    'image2pipe',
    '-framerate',
    '12',
    '-vcodec',
    'png',
    '-i',
    'pipe:0',
    '-filter_complex_threads',
    '1',
    '-filter_complex',
    '[0:v]split[a][b];[a]palettegen=max_colors=100:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop',
    '0',
    '-threads',
    '1',
    dest,
  ]
  return new Promise((ok, fail) => {
    const ff = spawn('ffmpeg', args, { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] })
    ff.on('error', fail)
    ff.once('close', (code) => (code === 0 ? ok() : fail(Error('GIF encoding failed for ' + dest))))
    ff.stdin.on('error', fail)
    ff.stdin.end(Buffer.concat(images.map((data) => Buffer.from(data, 'base64'))))
  })
}
const render = async ({ shots, still }) => {
  async function raster(svg, w) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = w * 0.75
    const ctx = canvas.getContext('2d', { alpha: false })
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    img.src = url
    await img.decode()
    ctx.drawImage(img, 0, 0, w, w * 0.75)
    URL.revokeObjectURL(url)
    return canvas.toDataURL('image/png').split(',')[1]
  }
  const poster = await raster(shots[still], 768)
  const images = []
  for (const svg of shots) images.push(await raster(svg, 384))
  return { poster, images }
}
await mkdir(out, { recursive: true })
const require = createRequire(import.meta.url)
const { chromium } = require(
  require.resolve('playwright-core', { paths: [process.cwd(), resolve('../../work')] }),
)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const queue = [...lifts]
  let finished = 0
  await Promise.all(
    Array.from({ length: min(3, lifts.length) }, async () => {
      const page = await browser.newPage()
      while (queue.length) {
        const lift = queue.shift(),
          path = join(out, lift.id),
          shots = frames(lift)
        const still = shots.length === 44 ? 11 : Math.floor(shots.length / 2)
        const { poster, images } = await page.evaluate(render, { shots, still })
        await writeFile(path + '.svg', shots[0] + '\n')
        await writeFile(path + '.png', Buffer.from(poster, 'base64'))
        await encode(path + '.gif', images)
        finished++
        if (finished % 10 === 0 || lifts.length < 12 || finished === lifts.length)
          console.log(finished + '/' + lifts.length + ' ' + lift.name)
      }
    }),
  )
} finally {
  await browser.close()
}
