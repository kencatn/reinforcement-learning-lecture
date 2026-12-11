<script setup>
// 大通りと近道の状態遷移図。問題の定義は snippets/road.js。
// 丸＝地点（状態）、青い文字＝行動（自分が選ぶ）、黒い点から先＝何が起きるか（環境が決める）。
//
// 静止画として使うとき（show）：
//   <RoadGraph />                 図だけ
//   <RoadGraph legend />          図の下に凡例
//   <RoadGraph show="policy" />   出発での行動の確率（半々）
//   <RoadGraph show="values" />   丸に今の方策の価値 v_π、出発の下に最善の価値 v*
//   <RoadGraph show="q" />        黒い点に行動の価値（1手＋行き先の価値の平均）
//   <RoadGraph show="q" hide-outcomes />  黒い点から先（何が起きるか）を伏せる（環境のモデルを知らない）
//   act-note：行動名の脇に書く文字（例 { 'S:short': '0.5→0.6' }）
// 実演（RlBackupGraph）から使うとき：values（丸の中の値）、changed、here、path（[s, a, next] の列）を渡す。
import { computed } from 'vue'

// 同じページに複数の図があっても矢印の印が混ざらないよう、図ごとに id を変える
const uid = `rg${Math.random().toString(36).slice(2, 8)}`
import { NODES, DOTS, R, STATES, ACTION_NAME, actions, outcomes, solveV, qOf, fmt, HALF } from '../snippets/road.js'

const props = defineProps({
  show: { type: String, default: '' },
  legend: { type: Boolean, default: false },
  values: { type: Object, default: null },
  changed: { type: Array, default: () => [] },
  here: { type: String, default: null },
  path: { type: Array, default: () => [] },
  width: { type: [Number, String], default: '100%' },
  actNote: { type: Object, default: null },
  hideOutcomes: { type: Boolean, default: false },
})

const ACC = '#b5541c', BLUE = '#2f6fb3', GRAY = '#8a99a6', INK = '#17324a', HOT = '#d97706'
const vPi = solveV()
const vStar = solveV({ useMax: true })

// 丸（または到着の四角）の縁の点：中心 c から点 p の向き
function rim(k, p) {
  const c = NODES[k], dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy)
  if (c.terminal) {
    const t = Math.min(38 / Math.abs(dx || 1e-9), 26 / Math.abs(dy || 1e-9))
    return { x: c.x + dx * t, y: c.y + dy * t }
  }
  return { x: c.x + (dx / d) * R, y: c.y + (dy / d) * R }
}
function toward(p, q, len) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); return { x: p.x + dx / d * len, y: p.y + dy / d * len } }

const onAct = (s, a) => props.path.some(([x, y]) => x === s && y === a)
const onOut = (s, a, n) => props.path.some(([x, y, z]) => x === s && y === a && z === n)

const edges = computed(() => {
  const out = []
  for (const s of STATES) for (const a of actions(s)) {
    const key = `${s}:${a}`, d = DOTS[key]
    const p0 = rim(s, d), p1 = toward(d, p0, 7)
    let actLabel = ACTION_NAME[a]
    let prob = ''
    if (props.show === 'policy') prob = s === 'S' ? `確率 ${HALF[a]}` : ''
    if (props.actNote && props.actNote[key]) prob = props.actNote[key]
    out.push({ kind: 'act', key, x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, on: onAct(s, a), label: actLabel, lx: d.lx, ly: d.ly, prob })
    for (const o of outcomes(s, a)) {
      const ctrl = o.curve
      const end = rim(o.next, ctrl || d)
      const start = toward(d, ctrl || end, 7)
      const hid = props.hideOutcomes
      out.push({ kind: 'out', key: `${key}:${o.next}`, start, end, ctrl, on: !hid && onOut(s, a, o.next), hid, label: hid ? '' : o.label, lx: o.lx, ly: o.ly, anchor: o.anchor || 'middle' })
    }
  }
  return out
})

const dots = computed(() => Object.entries(DOTS).map(([key, d]) => {
  const [s, a] = key.split(':')
  return { key, ...d, q: props.show === 'q' ? fmt(qOf(s, a, vPi)) : null }
}))

function inside(k) {
  if (NODES[k].terminal) return null
  if (props.values) return props.values[k] !== undefined ? fmt(props.values[k]) : null
  if (props.show === 'values') return fmt(vPi[k])
  return null
}
const H = computed(() => (props.legend ? 330 : 300))
</script>

<template>
  <svg :width="width" :viewBox="`0 0 770 ${H}`" style="max-height: 100%" font-family="'Noto Sans JP','Hiragino Sans','Yu Gothic',sans-serif">
    <defs>
      <marker :id="`${uid}-h`" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" :fill="GRAY" /></marker>
      <marker :id="`${uid}-ho`" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" :fill="HOT" /></marker>
    </defs>
    <template v-for="e in edges" :key="e.key">
      <template v-if="e.kind === 'act'">
        <line :x1="e.x1" :y1="e.y1" :x2="e.x2" :y2="e.y2" :stroke="e.on ? HOT : GRAY" :stroke-width="e.on ? 4 : 2.5" />
        <text :x="e.lx" :y="e.ly" style="font-size:15px" :fill="BLUE" font-weight="700" text-anchor="middle">{{ e.label }}</text>
        <text v-if="e.prob" :x="e.lx" :y="e.ly + (e.ly < 150 ? -20 : 20)" style="font-size:15px" :fill="ACC" font-weight="700" text-anchor="middle">{{ e.prob }}</text>
      </template>
      <template v-else>
        <path v-if="e.ctrl" :d="`M ${e.start.x} ${e.start.y} Q ${e.ctrl.x} ${e.ctrl.y} ${e.end.x} ${e.end.y}`" fill="none"
              :stroke-dasharray="e.hid ? '5 5' : null" :opacity="e.hid ? 0.3 : 1"
              :stroke="e.on ? HOT : GRAY" :stroke-width="e.on ? 4 : 2.5" :marker-end="e.on ? `url(#${uid}-ho)` : `url(#${uid}-h)`" />
        <line v-else :x1="e.start.x" :y1="e.start.y" :x2="e.end.x" :y2="e.end.y"
              :stroke-dasharray="e.hid ? '5 5' : null" :opacity="e.hid ? 0.3 : 1"
              :stroke="e.on ? HOT : GRAY" :stroke-width="e.on ? 4 : 2.5" :marker-end="e.on ? `url(#${uid}-ho)` : `url(#${uid}-h)`" />
        <text :x="e.lx" :y="e.ly" style="font-size:15px" fill="#44576a" :text-anchor="e.anchor">{{ e.label }}</text>
      </template>
    </template>
    <g v-for="d in dots" :key="d.key">
      <circle :cx="d.x" :cy="d.y" r="7" :fill="GRAY" />
      <text v-if="hideOutcomes" :x="d.x + 14" :y="d.y - 10" style="font-size:18px" fill="#8a99a6" font-weight="700">?</text>
      <text v-if="d.q" :x="d.x" :y="d.y + 26" style="font-size:15px" :fill="ACC" font-weight="700" text-anchor="middle">{{ d.q }}</text>
    </g>
    <g v-for="(n, k) in NODES" :key="k">
      <rect v-if="n.terminal" :x="n.x - 38" :y="n.y - 26" width="76" height="52" rx="6" fill="#e6f4ea" stroke="#1a7f37" stroke-width="2" />
      <circle v-else :cx="n.x" :cy="n.y" :r="R" :fill="changed.includes(k) ? '#fff3df' : '#fff'"
              :stroke="changed.includes(k) ? HOT : (here === k ? '#145e83' : INK)" :stroke-width="changed.includes(k) || here === k ? 3.5 : 2" />
      <template v-if="inside(k) !== null">
        <text :x="n.x" :y="n.y - 6" style="font-size:16px" :fill="INK" font-weight="700" text-anchor="middle">{{ n.label }}</text>
        <text :x="n.x" :y="n.y + 20" style="font-size:20px" fill="#145e83" font-weight="700" text-anchor="middle">{{ inside(k) }}</text>
      </template>
      <text v-else :x="n.x" :y="n.y + 6" style="font-size:17px" :fill="INK" font-weight="700" text-anchor="middle">{{ n.label }}</text>
    </g>
    <text v-if="show === 'values'" :x="NODES.S.x - 18" :y="NODES.S.y + 60" style="font-size:14px" :fill="ACC" font-weight="700" text-anchor="middle">最善なら {{ fmt(vStar.S) }}</text>
    <text v-if="legend" x="10" :y="H - 8" style="font-size:14px" fill="#44576a">丸＝地点（状態）　青い文字＝行動（自分が選ぶ）　黒い点から先＝何が起きるか（環境が決める）</text>
  </svg>
</template>
