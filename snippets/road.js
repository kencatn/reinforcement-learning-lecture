// 大通りと近道：小さな状態遷移図の問題の定義（図・実演・価値の計算で共有する）。
// 地点：出発 → 地点A → 地点B → 到着（大通り、3区間）、出発 → 地点C → 到着（近道、2区間）。
// 地点Cから先は 40% で通行止めになり、地点Aへ回る。
// 報酬：1区間ごとに −1、到着すると +10（到着の区間は −1 + 10 = +9）。割引なし。

export const P_OK = 0.6

export const STATES = ['S', 'A', 'B', 'C']   // 終端（到着）T は含めない

// 図の上の位置。丸は半径 R、到着は四角
export const R = 38
export const NODES = {
  S: { label: '出発', x: 60, y: 150 },
  A: { label: '地点A', x: 300, y: 55 },
  B: { label: '地点B', x: 530, y: 55 },
  C: { label: '地点C', x: 300, y: 245 },
  T: { label: '到着', x: 714, y: 150, terminal: true },
}

export const ACTION_NAME = { road: '大通りへ', short: '近道へ', go: '進む' }
export const actions = s => (s === 'S' ? ['road', 'short'] : ['go'])

// 行動を選んだ後の黒い点（ここから先は環境が決める）。lx, ly は行動名の位置
export const DOTS = {
  'S:road': { x: 170, y: 95, lx: 112, ly: 100 },
  'S:short': { x: 170, y: 205, lx: 112, ly: 214 },
  'A:go': { x: 412, y: 55, lx: 372, ly: 43 },
  'B:go': { x: 618, y: 100, lx: 568, ly: 110 },
  'C:go': { x: 430, y: 245, lx: 380, ly: 233 },
}

// 1手の結果：[{ p, next, r, via, label, lx, ly, curve }]
// label は黒い点から出る矢印に付ける文字、curve は曲線にするときの制御点
export function outcomes(s, a) {
  if (s === 'S') return a === 'road'
    ? [{ p: 1, next: 'A', r: -1, label: '−1', lx: 215, ly: 64 }]
    : [{ p: 1, next: 'C', r: -1, label: '−1', lx: 215, ly: 250 }]
  if (s === 'A') return [{ p: 1, next: 'B', r: -1, label: '−1', lx: 452, ly: 43 }]
  if (s === 'B') return [{ p: 1, next: 'T', r: 9, label: '+9', lx: 668, ly: 106 }]
  if (s === 'C') return [
    { p: P_OK, next: 'T', r: 9, via: 'ok', label: '0.6：抜けられる +9', lx: 560, ly: 236 },
    { p: 1 - P_OK, next: 'A', r: -1, via: 'closed', label: '0.4：通行止め −1', lx: 420, ly: 150, anchor: 'start', curve: { x: 380, y: 150 } },
  ]
  return []
}

// 方策：出発で「大通りへ」「近道へ」を選ぶ確率。ほかの地点は「進む」だけ
export const HALF = { road: 0.5, short: 0.5 }
export const policyProb = (s, a, pS = HALF) => (s === 'S' ? pS[a] : 1)

// 行動の価値（1手＋行き先の価値の平均）
export function qOf(s, a, V) {
  return outcomes(s, a).reduce((acc, o) => acc + o.p * (o.r + (o.next === 'T' ? 0 : V[o.next])), 0)
}

// 方策の価値 v_π（useMax なら最善の価値 v*）。小さいので、収束するまで繰り返す
export function solveV({ pS = HALF, useMax = false } = {}) {
  let V = { S: 0, A: 0, B: 0, C: 0 }
  for (let k = 0; k < 200; k++) {
    const nv = {}
    for (const s of STATES) {
      const qs = actions(s).map(a => qOf(s, a, V))
      nv[s] = useMax ? Math.max(...qs) : actions(s).reduce((acc, a, i) => acc + policyProb(s, a, pS) * qs[i], 0)
    }
    V = nv
  }
  return V
}

export const fmt = x => (Math.round(x * 100) / 100).toString()
