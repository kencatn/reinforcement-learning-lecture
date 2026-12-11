<script setup>
// 鍵付き迷路の実演。mode="pg"：方策勾配（REINFORCE）、mode="q"：Q-learning
import { ref, computed } from 'vue'
import { GRID, ROWS, COLS, START, KEY, DOOR, MOVES, sid, isOpen, makeRng, softmax, zeros, pgEpisode, qEpisode } from '../snippets/rlmaze.js'

const props = defineProps({ mode: { type: String, default: 'pg' } })
const isPG = props.mode === 'pg'
const CS = 56, PAD = 4

let rand = makeRng(1234)
const table = ref(zeros())          // PG: theta、Q: 行動価値
const episodes = ref(0), history = ref([]), last = ref(null)
const baseline = ref(-50), useBaseline = ref(true)
const lr = ref(0.01), alpha = ref(1), eps = ref(0.1)
const showKey = ref(0)

function runOne() {
  let ep
  if (isPG) {
    ep = pgEpisode(table.value, Number(lr.value) || 0, rand, useBaseline.value ? baseline.value : 0)
    ep.b = useBaseline.value ? baseline.value : 0
    baseline.value += 0.05 * (ep.G - baseline.value)
  } else {
    ep = qEpisode(table.value, Number(alpha.value) || 0, Number(eps.value) || 0, rand)
  }
  episodes.value++
  history.value.push({ G: ep.G, success: ep.success })
  return ep
}
function run(n) {
  let ep
  for (let i = 0; i < n; i++) ep = runOne()
  last.value = ep
  table.value = [...table.value]    // 再描画
}
function reset() {
  rand = makeRng(1234); table.value = zeros(); episodes.value = 0; history.value = []; last.value = null; baseline.value = -50
}

const recent = computed(() => history.value.slice(-50))
const avgG = computed(() => recent.value.length ? recent.value.reduce((a, h) => a + h.G, 0) / recent.value.length : null)
const rate = computed(() => recent.value.length ? recent.value.filter(h => h.success).length / recent.value.length : null)

const cells = computed(() => {
  const out = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) out.push({ r, c, ch: GRID[r][c] })
  return out
})
// PG：4方向の確率。Q：最大のQとその方向
const probs = (r, c) => softmax(table.value[sid(r, c, showKey.value)])
const qmax = (r, c) => Math.max(...table.value[sid(r, c, showKey.value)])
const qbest = (r, c) => { const q = table.value[sid(r, c, showKey.value)]; return q.indexOf(Math.max(...q)) }
const qRange = computed(() => {
  const vs = cells.value.filter(x => isOpen(x.r, x.c)).map(x => qmax(x.r, x.c))
  return [Math.min(...vs), Math.max(...vs)]
})
function fill(x) {
  if (x.ch === '#') return '#4a4a4a'
  if (x.ch === 'D') return '#fde2e2'
  if (isPG) return '#fff'
  const [lo, hi] = qRange.value
  if (hi - lo < 1e-9) return '#fff'
  const t = (qmax(x.r, x.c) - lo) / (hi - lo)
  return `rgb(${Math.round(241 - 194 * t)},${Math.round(246 - 135 * t)},${Math.round(252 - 73 * t)})`
}
const center = (r, c) => [PAD + c * CS + CS / 2, PAD + r * CS + CS / 2]
function arrowPath(r, c, a, len) {
  const [x, y] = center(r, c), [dr, dc] = MOVES[a]
  const x2 = x + dc * len, y2 = y + dr * len
  return { x1: x, y1: y, x2, y2 }
}
const trajPoints = computed(() => last.value ? last.value.traj.map(p => center(p.r, p.c).join(',')).join(' ') : '')
const fmt = (x, d = 1) => (x === null || x === undefined) ? '—' : x.toFixed(d)
</script>

<template>
<div class="rl-maze">
  <svg :width="COLS * CS + 2 * PAD" :height="ROWS * CS + 2 * PAD">
    <defs>
      <marker id="rlm-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#2f6fb3" />
      </marker>
      <marker id="rlm-head-k" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#222" />
      </marker>
    </defs>
    <g v-for="x in cells" :key="x.r + '-' + x.c">
      <rect :x="PAD + x.c * CS" :y="PAD + x.r * CS" :width="CS" :height="CS" :fill="fill(x)" stroke="#c8c8c8" />
      <text v-if="x.ch === 'S'" :x="PAD + x.c * CS + 6" :y="PAD + x.r * CS + 16" class="lab s">S</text>
      <text v-if="x.ch === 'K'" :x="PAD + x.c * CS + 5" :y="PAD + x.r * CS + 16" class="lab k">鍵</text>
      <text v-if="x.ch === 'D'" :x="PAD + x.c * CS + CS / 2" :y="PAD + x.r * CS + CS / 2 + 7" class="lab d" text-anchor="middle">扉</text>
      <template v-if="isOpen(x.r, x.c) && !(showKey === 0 && x.ch === 'K')">
        <template v-if="isPG">
          <line v-for="a in 4" :key="a" v-bind="arrowPath(x.r, x.c, a - 1, 6 + 18 * probs(x.r, x.c)[a - 1])"
                stroke="#2f6fb3" :stroke-width="1 + 3 * probs(x.r, x.c)[a - 1]" marker-end="url(#rlm-head)" />
        </template>
        <template v-else-if="episodes > 0">
          <line v-bind="arrowPath(x.r, x.c, qbest(x.r, x.c), 18)" stroke="#222" stroke-width="2.5" marker-end="url(#rlm-head-k)" />
          <text :x="PAD + x.c * CS + CS - 4" :y="PAD + x.r * CS + CS - 5" class="qv" text-anchor="end">{{ fmt(qmax(x.r, x.c), 0) }}</text>
        </template>
      </template>
    </g>
    <polyline v-if="last" :points="trajPoints" fill="none" stroke="#d97706" stroke-width="3" stroke-opacity="0.7" stroke-linejoin="round" />
    <rect :x="PAD" :y="PAD" :width="COLS * CS" :height="ROWS * CS" fill="none" stroke="#222" stroke-width="2" />
  </svg>

  <div class="side">
    <div class="ctrl">
      <button @click="run(1)">1試行</button>
      <button @click="run(10)">10試行</button>
      <button @click="run(100)">100試行</button>
      <button class="gray" @click="reset">リセット</button>
    </div>
    <div class="ctrl small">
      <label><input type="radio" :value="0" v-model="showKey"> 鍵なしの地図</label>
      <label><input type="radio" :value="1" v-model="showKey"> 鍵ありの地図</label>
    </div>
    <div v-if="isPG" class="ctrl small">
      <label>学習率 <input v-model.number="lr" type="number" step="0.005" min="0"></label>
      <label><input type="checkbox" v-model="useBaseline"> 平均との差を使う</label>
    </div>
    <div v-else class="ctrl small">
      <label>α <input v-model.number="alpha" type="number" step="0.1" min="0" max="1"></label>
      <label>ε <input v-model.number="eps" type="number" step="0.05" min="0" max="1"></label>
    </div>
    <div class="stat">
      試行 <b>{{ episodes }}</b> 回<br>
      直近50試行：平均収益 <b>{{ fmt(avgG) }}</b>、成功率 <b>{{ rate === null ? '—' : Math.round(rate * 100) + '%' }}</b><br>
      <span class="muted">（最短でゴールすると収益 +8）</span>
    </div>
    <div v-if="last" class="calc">
      直前の試行：{{ last.traj.length - 1 }}手、{{ last.success ? 'ゴール' : '打ち切り' }}、収益 G = <b>{{ last.G }}</b>
      <template v-if="isPG"><br>
        <template v-if="useBaseline">平均との差 G − b = {{ last.G }} − ({{ fmt(last.b) }}) = <b>{{ fmt(last.adv) }}</b><br></template>
        → この試行で選んだ行動を{{ last.adv >= 0 ? '選びやすく' : '選びにくく' }}する
      </template>
    </div>
    <div class="muted note">
      <template v-if="isPG">矢印の長さ・太さ：その方向を選ぶ確率。</template>
      <template v-else>矢印：Qが最大の方向。数字：そのマスの最大のQ。色が濃いほど大きい。</template>
      橙の線：直前の試行の経路。
    </div>
  </div>
</div>
</template>

<style scoped>
.rl-maze { display: flex; gap: 18px; align-items: flex-start; font-size: 15px; }
.side { flex: 1; min-width: 0; }
.ctrl { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 6px; }
.ctrl button { background: #145e83; color: #fff; border-radius: 5px; padding: 5px 10px; font-size: 14px; cursor: pointer; }
.ctrl button.gray { background: #586575; }
.ctrl.small { font-size: 13px; gap: 10px; }
.ctrl input[type=number] { width: 58px; border: 1px solid #a9b9c3; border-radius: 3px; background: #fff; color: #17324a; }
.stat { margin: 6px 0; line-height: 1.6; }
.calc { background: #eef4f6; color: #17324a; padding: 6px 9px; border-radius: 6px; line-height: 1.6; font-variant-numeric: tabular-nums; }
.muted { color: #526477; font-size: 12px; }
.note { margin-top: 6px; }
.lab { font-size: 13px; font-weight: 700; }
.lab.s { fill: #1a7f37; } .lab.k { fill: #b7791f; } .lab.d { fill: #c53030; font-size: 20px; }
.qv { font-size: 11px; fill: #17324a; }
</style>
