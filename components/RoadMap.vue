<script setup>
// 大通りと近道の地図風の絵。地点の名前は snippets/road.js と共有する（状態遷移図の丸と対応）。
// 大通り（出発→地点A→地点B→到着）は3区間、近道（出発→地点C→到着）は2区間。区間の長さをそろえて描く。
import { NODES } from '../snippets/road.js'

const ROAD = '#b8c2cc', INK = '#17324a'
// 地図の上での地点の位置（大通りの道のりを3等分、近道を2等分）
const CP = { A: { x: 167, y: 70, dy: -22 }, B: { x: 384, y: 70, dy: -22 }, C: { x: 275, y: 210, dy: 36 } }
</script>

<template>
  <svg width="100%" viewBox="0 0 550 280" style="max-height: 100%" font-family="'Noto Sans JP','Hiragino Sans','Yu Gothic',sans-serif">
    <!-- 大通り -->
    <path d="M 80 200 L 80 70 L 470 70 L 470 200" fill="none" :stroke="ROAD" stroke-width="26" stroke-linejoin="round" />
    <path d="M 80 200 L 80 70 L 470 70 L 470 200" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 10" />
    <!-- 近道 -->
    <path d="M 105 210 L 445 210" fill="none" :stroke="ROAD" stroke-width="14" />
    <!-- 通行止めのときの抜け道（地点C → 地点A） -->
    <path d="M 268 198 L 175 84" fill="none" :stroke="ROAD" stroke-width="10" stroke-dasharray="3 5" />
    <!-- 工事の看板 -->
    <g transform="translate(318,198)">
      <rect x="0" y="0" width="54" height="24" rx="3" fill="#f6c343" stroke="#8a6d00" />
      <path d="M6 24 L12 0 M20 24 L26 0 M34 24 L40 0 M48 24 L54 2" stroke="#222" stroke-width="3" />
    </g>
    <text x="372" y="188" style="font-size:14px" fill="#8a6d00" font-weight="700" text-anchor="middle">工事中：40%で通行止め</text>
    <text x="240" y="142" style="font-size:12px" fill="#555">通行止めなら</text>
    <text x="240" y="157" style="font-size:12px" fill="#555">{{ NODES.A.label }}へ回る</text>
    <!-- 出発と到着 -->
    <g transform="translate(52,196)">
      <path d="M0 22 L28 0 L56 22 Z" fill="#c05621" />
      <rect x="8" y="22" width="40" height="30" fill="#f3e3d3" stroke="#c05621" />
    </g>
    <text x="80" y="268" style="font-size:16px" :fill="INK" font-weight="700" text-anchor="middle">{{ NODES.S.label }}</text>
    <g transform="translate(446,190)">
      <rect x="0" y="0" width="48" height="56" fill="#e6f4ea" stroke="#1a7f37" />
      <rect x="8" y="8" width="10" height="10" fill="#1a7f37" /><rect x="30" y="8" width="10" height="10" fill="#1a7f37" />
      <rect x="8" y="28" width="10" height="10" fill="#1a7f37" /><rect x="30" y="28" width="10" height="10" fill="#1a7f37" />
    </g>
    <text x="470" y="268" style="font-size:16px" :fill="INK" font-weight="700" text-anchor="middle">{{ NODES.T.label }}</text>
    <!-- 地点（状態遷移図の丸に対応） -->
    <g v-for="(p, k) in CP" :key="k">
      <circle :cx="p.x" :cy="p.y" r="13" fill="#fff" :stroke="INK" stroke-width="2.5" />
      <circle :cx="p.x" :cy="p.y" r="5" :fill="INK" />
      <text :x="p.x" :y="p.y + p.dy" style="font-size:15px" :fill="INK" font-weight="700" text-anchor="middle">{{ NODES[k].label }}</text>
    </g>
    <text x="275" y="20" style="font-size:15px" :fill="INK" font-weight="700" text-anchor="middle">大通り：遠回りだが確実（3区間）</text>
    <text x="160" y="236" style="font-size:14px" :fill="INK" font-weight="700" text-anchor="middle">近道（2区間）</text>
  </svg>
</template>
