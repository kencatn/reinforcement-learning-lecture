// 鍵付き迷路（講義スライド・RlMaze.vue 用）。Python の experiments/maze/maze.py と同じルール。
// 1手ごとに -1、鍵を持って扉に入ると +20 で終了。壁・外周・鍵なしの扉にぶつかるとその場に留まる。
export const GRID = [
  '....#K',
  '.##.#.',
  '......',
  'S#..D#',
]
export const ROWS = GRID.length, COLS = GRID[0].length
export const MOVES = [[-1, 0], [1, 0], [0, -1], [0, 1]] // 上 下 左 右
export const MAX_STEPS = 50
const find = ch => { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (GRID[r][c] === ch) return [r, c] }
export const START = find('S'), KEY = find('K'), DOOR = find('D')
export const isOpen = (r, c) => GRID[r][c] !== '#' && GRID[r][c] !== 'D'
export const sid = (r, c, k) => (r * COLS + c) * 2 + k
export const N_STATES = ROWS * COLS * 2

export function move(r, c, k, a) {
  const nr = r + MOVES[a][0], nc = c + MOVES[a][1]
  if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || GRID[nr][nc] === '#') return { r, c, k, reward: -1, done: false }
  if (nr === DOOR[0] && nc === DOOR[1]) return k ? { r: nr, c: nc, k, reward: 19, done: true } : { r, c, k, reward: -1, done: false }
  const nk = k || (nr === KEY[0] && nc === KEY[1]) ? 1 : 0
  return { r: nr, c: nc, k: nk, reward: -1, done: false }
}

export function makeRng(seed = 1234) {
  let s = seed >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

export function softmax(xs) {
  const m = Math.max(...xs), e = xs.map(x => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0)
  return e.map(x => x / z)
}

function sample(ps, rand) {
  let u = rand(), acc = 0
  for (let i = 0; i < ps.length; i++) { acc += ps[i]; if (u < acc) return i }
  return ps.length - 1
}

// 1試行を実行する。choose(state) が行動を返す。
export function runEpisode(choose, onStep = null) {
  let [r, c] = START, k = 0, G = 0
  const traj = [{ r, c, k }], steps = []
  for (let t = 0; t < MAX_STEPS; t++) {
    const s = sid(r, c, k), a = choose(s)
    const res = move(r, c, k, a)
    const st = { s, a, reward: res.reward, s2: sid(res.r, res.c, res.k), done: res.done }
    steps.push(st)
    if (onStep) onStep(st)
    G += res.reward; r = res.r; c = res.c; k = res.k
    traj.push({ r, c, k })
    if (res.done) return { G, traj, steps, success: true }
  }
  return { G, traj, steps, success: false }
}

// 方策勾配（REINFORCE）：theta[s][a] のソフトマックス方策
// baseline を渡すと G の代わりに (G - baseline) を使う（「平均より良かったか」）
// 試行の間は方策を固定し、各行動を選んだときの確率で勾配を計算して合計してから、一度に更新する
export function pgEpisode(theta, lr, rand, baseline = 0) {
  const probs = []
  const ep = runEpisode(s => { const p = softmax(theta[s]); probs.push(p); return sample(p, rand) })
  const adv = ep.G - baseline
  const grad = new Map()
  ep.steps.forEach(({ s, a }, i) => {
    const p = probs[i]
    const g = grad.get(s) || [0, 0, 0, 0]
    for (let b = 0; b < 4; b++) g[b] += adv * ((b === a ? 1 : 0) - p[b])
    grad.set(s, g)
  })
  for (const [s, g] of grad) for (let b = 0; b < 4; b++) theta[s][b] += lr * g[b]
  ep.adv = adv
  return ep
}

// Q-learning（ε-greedy、割引なし）
export function qEpisode(Q, alpha, eps, rand) {
  const greedy = s => { const m = Math.max(...Q[s]); const best = [0, 1, 2, 3].filter(a => Q[s][a] === m); return best[Math.floor(rand() * best.length)] }
  return runEpisode(s => (rand() < eps ? Math.floor(rand() * 4) : greedy(s)), ({ s, a, reward, s2, done }) => {
    const target = reward + (done ? 0 : Math.max(...Q[s2]))
    Q[s][a] += alpha * (target - Q[s][a])
  })
}

export const zeros = () => Array.from({ length: N_STATES }, () => [0, 0, 0, 0])
