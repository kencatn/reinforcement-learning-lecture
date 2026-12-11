<script setup>
// 大通りと近道の状態遷移図の上で、DP・MC・TD の更新を見せる。問題の定義は snippets/road.js、図は RoadGraph.vue。
// 評価する方策：出発で「大通りへ」「近道へ」を半々に選ぶ（DPでは「最善を選ぶ」にも切り替えられる）。割引なし。
import { ref, computed } from 'vue'
import RoadGraph from './RoadGraph.vue'
import { NODES, STATES, ACTION_NAME, outcomes, qOf, solveV, fmt } from '../snippets/road.js'

const props = defineProps({ mode: { type: String, default: 'dp' } })
const mode = ref(props.mode)

let seed = 2024
const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const zeroV = () => ({ S: 0, A: 0, B: 0, C: 0 })
const vOf = (V, k) => (k === 'T' ? 0 : V[k])
const V = ref(zeroV())
const alpha = ref(0.5)
const useMax = ref(false)
const sweeps = ref(0), episodes = ref(0)
const changed = ref([]), calc = ref([]), path = ref([])
const tdState = ref(null)   // TD：今いる状態（null なら次の1歩で出発から）

const L = k => NODES[k].label
const fp = x => (x < 0 ? `(${fmt(x)})` : fmt(x))   // 引き算の右側で負の数を括弧で囲む
const sample = list => { let u = rand(), acc = 0; for (const o of list) { acc += o.p; if (u < acc) return o } return list[list.length - 1] }
const policy = s => (s === 'S' ? (rand() < 0.5 ? 'road' : 'short') : 'go')

function qText(s, a, Vs) {
  return outcomes(s, a).map(o => `${o.p < 1 ? o.p + '×' : ''}(${o.r} + ${fmt(vOf(Vs, o.next))})`).join(' + ')
}

// DP：全部の状態を、更新前の値から同時に1回更新する（同期更新）。1状態ずつ進めることもできる
const DP_ORDER = ['B', 'A', 'C', 'S']
const dpIdx = ref(0)          // 次に更新する状態の番号（0 なら新しい1回の更新を始める）
let dpOld = null              // この1回の更新で使う「更新前の値」
function dpValue(s, old) {
  if (s !== 'S') return qOf(s, 'go', old)
  const qr = qOf('S', 'road', old), qs = qOf('S', 'short', old)
  return useMax.value ? Math.max(qr, qs) : 0.5 * qr + 0.5 * qs
}
function dpLine(s, old, val) {
  if (s === 'S') {
    return `出発：${useMax.value ? 'max' : '½×'}[ ${ACTION_NAME.road} ${qText('S', 'road', old)} ${useMax.value ? ',' : '+ ½×'} ${ACTION_NAME.short} ${qText('S', 'short', old)} ] = ${fmt(val)}`
  }
  return `${L(s)}：${qText(s, 'go', old)} = ${fmt(val)}`
}
function dpOne() {
  if (dpIdx.value === 0) { dpOld = { ...V.value }; calc.value = ['（この1回の更新では、どの状態も更新前の値を使う）'] }
  const s = DP_ORDER[dpIdx.value], val = dpValue(s, dpOld)
  V.value = { ...V.value, [s]: val }
  changed.value = [s]; path.value = []
  calc.value = [...calc.value, dpLine(s, dpOld, val)]
  dpIdx.value = (dpIdx.value + 1) % DP_ORDER.length
  if (dpIdx.value === 0) sweeps.value++
}
function dpSweep() {
  const start = dpIdx.value
  do { dpOne() } while (dpIdx.value !== 0)
  if (start === 0) changed.value = [...DP_ORDER]
}

// MC：1試行を最後まで進め、通った状態をまとめて実際の収益へ近づける。1歩ずつ進めることもできる
const mcSteps = ref([])       // 進行中の試行で通った遷移
const mcCur = ref(null)       // 進行中の試行で今いる状態（null なら試行していない）
function mcUpdate() {
  const steps = mcSteps.value, nv = { ...V.value }, lines = []
  const Gs = []
  let G = 0
  for (let i = steps.length - 1; i >= 0; i--) { G += steps[i].r; Gs[i] = G }
  steps.forEach((st, i) => {
    const before = nv[st.s]
    nv[st.s] = before + alpha.value * (Gs[i] - before)
    lines.push(`${L(st.s)}：収益 G = ${Gs[i]}、 ${fmt(before)} + ${alpha.value}×(${Gs[i]} − ${fp(before)}) = ${fmt(nv[st.s])}`)
  })
  V.value = nv; episodes.value++; changed.value = steps.map(x => x.s)
  calc.value = ['到着したので、通った状態をまとめて更新：', ...lines]
  mcCur.value = null
}
function mcStep() {
  if (mcCur.value === null) { mcSteps.value = []; mcCur.value = 'S'; changed.value = [] }
  const s = mcCur.value, a = policy(s), o = sample(outcomes(s, a))
  mcSteps.value = [...mcSteps.value, { s, a, r: o.r, next: o.next, via: o.via }]
  path.value = mcSteps.value.map(x => [x.s, x.a, x.next])
  if (o.next === 'T') { mcUpdate(); return }
  mcCur.value = o.next
  calc.value = ['経路：' + ['出発', ...mcSteps.value.map(x => `${L(x.next)}${x.via === 'closed' ? '（通行止め）' : ''}（${x.r}）`)].join(' → '),
    'まだ値は更新しない（到着するまで収益がわからない）']
}
function mcEpisode() { do { mcStep() } while (mcCur.value !== null) }

// TD：1歩進むごとに、今の状態を「報酬 + 行き先の推定値」へ近づける
function tdStep() {
  const s = tdState.value ?? 'S'
  const a = policy(s), o = sample(outcomes(s, a))
  const before = V.value[s], vNext = vOf(V.value, o.next), target = o.r + vNext
  const nv = { ...V.value }
  nv[s] = before + alpha.value * (target - before)
  V.value = nv; changed.value = [s]
  calc.value = [`${L(s)} → ${ACTION_NAME[a]} → ${L(o.next)}${o.via === 'closed' ? '（通行止め）' : ''}、報酬 ${o.r}`,
    `目標 = 報酬 + 行き先の推定値 = ${o.r} + ${fmt(vNext)} = ${fmt(target)}`,
    `${L(s)}：${fmt(before)} + ${alpha.value}×(${fmt(target)} − ${fp(before)}) = ${fmt(nv[s])}`]
  path.value = [[s, a, o.next]]
  if (o.next === 'T') { tdState.value = null; episodes.value++ } else tdState.value = o.next
}

function step(n = 1) { for (let i = 0; i < n; i++) (mode.value === 'dp' ? dpSweep : mode.value === 'mc' ? mcEpisode : tdStep)() }
function fine() { (mode.value === 'dp' ? dpOne : mcStep)() }
function reset() { seed = 2024; V.value = zeroV(); sweeps.value = 0; episodes.value = 0; changed.value = []; calc.value = []; path.value = []; tdState.value = null; mcSteps.value = []; mcCur.value = null; dpIdx.value = 0; dpOld = null }
function setMode(m) { mode.value = m; reset() }

const TRUE_PI = solveV()
const TRUE_STAR = solveV({ useMax: true })
const trueText = computed(() => {
  const T = mode.value === 'dp' && useMax.value ? TRUE_STAR : TRUE_PI
  return STATES.map(k => `${L(k)} ${fmt(T[k])}`).join('、')
})
const stepLabel = computed(() => (mode.value === 'dp' ? '1回更新（全状態）' : mode.value === 'mc' ? '1試行' : '1歩'))
const stepLabel10 = computed(() => (mode.value === 'dp' ? '' : mode.value === 'mc' ? '10試行' : '10歩'))
const fineLabel = computed(() => (mode.value === 'dp' ? '1状態ずつ' : mode.value === 'mc' ? '1歩' : ''))
// 今いる状態（TD と、進行中の MC）
const here = computed(() => (mode.value === 'td' ? tdState.value : mode.value === 'mc' ? mcCur.value : null))
</script>

<template>
<div class="bg">
  <div class="tabs">
    <button v-for="m in ['dp', 'mc', 'td']" :key="m" :class="{ on: mode === m }" @click="setMode(m)">{{ m === 'dp' ? 'DP（モデルを使う）' : m === 'mc' ? 'MC（最後まで待つ）' : 'TD（1歩ごと）' }}</button>
  </div>
  <div class="row">
    <div class="graph">
      <RoadGraph :values="V" :changed="changed" :here="here" :path="path" />
    </div>
    <div class="side">
      <div class="ctrl">
        <button v-if="fineLabel" @click="fine">{{ fineLabel }}</button>
        <button @click="step(1)">{{ stepLabel }}</button>
        <button v-if="stepLabel10" @click="step(10)">{{ stepLabel10 }}</button>
        <button class="gray" @click="reset">リセット</button>
      </div>
      <div class="ctrl small">
        <label v-if="mode !== 'dp'">α <input v-model.number="alpha" type="number" min="0" max="1" step="0.1"></label>
        <label v-else><input type="checkbox" v-model="useMax" @change="reset"> 出発で最善を選ぶ（max）</label>
      </div>
      <div class="stat">{{ mode === 'dp' ? `更新 ${sweeps} 回` : `試行 ${episodes} 回` }}</div>
      <div class="muted">
        出発では「大通りへ」「近道へ」を半々に選ぶ方策を評価する<template v-if="mode === 'dp' && useMax">（今は最善を選ぶ）</template>。<br>
        真の値：{{ trueText }}
      </div>
    </div>
  </div>
  <div class="calc">
    <div v-if="!calc.length">ボタンを押すと、更新の計算をここに表示します。</div>
    <div v-for="(l, i) in calc" :key="i">{{ l }}</div>
  </div>
</div>
</template>

<style scoped>
.bg { font-size: 14px; }
.tabs { display: flex; gap: 4px; margin-bottom: 4px; }
.tabs button { padding: 3px 10px; border-radius: 5px 5px 0 0; background: #dfe7ec; color: #17324a; font-size: 13px; }
.tabs button.on { background: #145e83; color: #fff; }
.row { display: flex; gap: 10px; align-items: flex-start; }
.graph { width: 580px; flex: none; }
.side { flex: 1; min-width: 0; }
.ctrl { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 6px; }
.ctrl button { background: #145e83; color: #fff; border-radius: 5px; padding: 5px 10px; font-size: 14px; }
.ctrl button.gray { background: #586575; }
.ctrl.small { font-size: 13px; }
.ctrl input[type=number] { width: 52px; border: 1px solid #a9b9c3; border-radius: 3px; background: #fff; color: #17324a; }
.stat { margin: 4px 0; }
.muted { color: #526477; font-size: 12px; line-height: 1.5; }
.calc { background: #eef4f6; color: #17324a; padding: 6px 10px; border-radius: 6px; line-height: 1.55; font-size: 13px; font-variant-numeric: tabular-nums; min-height: 3.2em; }
</style>
