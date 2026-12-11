<script setup>
import { ref, computed } from 'vue'
const names=['A','B','C'], rewards=[2,3,10], gamma=.9
const q=ref([[0,0],[0,0],[0,0]]), visits=ref([[0,0],[0,0],[0,0]]), state=ref(0), done=ref(false), episodes=ref(0), steps=ref(0), alpha=ref(1), eps=ref(.2), last=ref(null)
let seed=1234
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function begin(){if(done.value){state.value=0;done.value=false}}
function step(a){
  begin()
  const s=state.value, terminal=a===1, ns=terminal?-1:(s+1)%3, r=terminal?rewards[s]:0
  const old=q.value[s][a], future=terminal?[0,0]:[...q.value[ns]], m=terminal?0:Math.max(...future), target=r+gamma*m
  const rate=Math.max(0,Math.min(1,Number(alpha.value)||0)), next=old+rate*(target-old)
  q.value[s][a]=next;visits.value[s][a]++;steps.value++
  last.value={s,a,ns,r,old,future,m,target,next,alpha:rate,terminal}
  if(terminal){done.value=true;episodes.value++}else state.value=ns
}
function auto(){begin();const v=q.value[state.value], a=rand()<Math.max(0,Math.min(1,Number(eps.value)||0))?Math.floor(rand()*2):v[0]===v[1]?Math.floor(rand()*2):v[0]>v[1]?0:1;step(a)}
function train(n){for(let i=0;i<n;i++)auto()}
function reset(){seed=1234;q.value=[[0,0],[0,0],[0,0]];visits.value=[[0,0],[0,0],[0,0]];state.value=0;done.value=false;episodes.value=0;steps.value=0;last.value=null}
const fmt=x=>x.toFixed(2)
const active=computed(()=>done.value?'終端':names[state.value])
</script>
<template>
<div class="tiny-q">
  <div class="tq-top">
    <div>
      <div class="tq-label">環境の規則（講師側の確認用）</div>
      <table class="tq-table"><thead><tr><th>状態</th><th>進む</th><th>終了</th></tr></thead><tbody>
        <tr v-for="(name,s) in names" :key="name" :class="{current:!done&&state===s}"><th>{{name}}</th><td>→ {{names[(s+1)%3]}} ／ +0</td><td>→ 終端 ／ +{{rewards[s]}}</td></tr>
      </tbody></table>
    </div>
    <div>
      <div class="tq-label">エージェントの全Q値（括弧内は更新回数）</div>
      <table class="tq-table"><thead><tr><th>状態</th><th>進む</th><th>終了</th></tr></thead><tbody>
        <tr v-for="(name,s) in names" :key="name" :class="{current:!done&&state===s}"><th>{{name}}</th><td v-for="a in [0,1]" :key="a" :class="{changed:last?.s===s&&last?.a===a,best:q[s][a]===Math.max(...q[s])}"><strong>{{fmt(q[s][a])}}</strong> <small>({{visits[s][a]}})</small></td></tr>
      </tbody></table>
    </div>
  </div>
  <div class="tq-controls">
    <button @click="step(0)">進む</button><button @click="step(1)">終了</button><button @click="auto">ε-greedy 1手</button><button @click="train(50)">50手学習</button><button @click="reset">リセット</button>
    <label>α <input v-model.number="alpha" type="number" min="0" max="1" step=".1"></label><label>ε <input v-model.number="eps" type="number" min="0" max="1" step=".1"></label>
  </div>
  <div class="tq-status">現在：<b>{{active}}</b> ／ 完了 {{episodes}} 回 ／ {{steps}} 手 ／ γ = 0.9 <span v-if="done">（次の操作はAから）</span></div>
  <div v-if="last" class="tq-calc">
    <div>経験：{{names[last.s]}} ─ {{last.a===0?'進む':'終了'}} → {{last.terminal?'終端':names[last.ns]}}、報酬 {{last.r}}</div>
    <div>更新目標 = {{last.r}} + 0.9 × <template v-if="last.terminal">0（終端）</template><template v-else>max({{fmt(last.future[0])}}, {{fmt(last.future[1])}})</template> = {{fmt(last.target)}}</div>
    <div>Q({{names[last.s]}}, {{last.a===0?'進む':'終了'}}) ← {{fmt(last.old)}} + {{last.alpha}} × ({{fmt(last.target)}} − {{fmt(last.old)}}) = <b>{{fmt(last.next)}}</b></div>
  </div>
  <div v-else class="tq-calc">操作すると、観測した遷移と更新式をここに表示します。</div>
  <div class="tq-note">橙枠：直前に更新したQ値。緑の下線：各状態でのgreedy候補（同率最大も含む）。数値は表示時に丸める。</div>
</div>
</template>
<style scoped>
.tiny-q{font-size:16px}.tq-top{display:grid;grid-template-columns:1fr 1fr;gap:14px}.tq-label{font-size:14px;font-weight:bold;margin-bottom:4px}.tq-table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.3}.tq-table th,.tq-table td{padding:5px 8px;border:1px solid #a9b9c3;text-align:center}.tq-table thead{background:#e8eff5}.tq-table .current th{background:#f4dfbf}.tq-table small{color:#526477;font-size:12px}.tq-table .best strong{border-bottom:2px solid #147e71}.tq-table .changed{box-shadow:inset 0 0 0 2px #d97706;background:#fff3df}.tq-controls{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:10px 0 6px}.tq-controls button{background:#145e83;color:white;border-radius:5px;padding:6px 9px;font-size:14px;cursor:pointer}.tq-controls button:nth-child(5){background:#586575}.tq-controls label{font-size:13px;display:flex;align-items:center;gap:3px}.tq-controls input{width:45px;border:1px solid #a9b9c3;border-radius:3px;color:#17324a;background:white}.tq-status{font-size:14px;margin-bottom:6px}.tq-calc{background:#eef4f6;color:#17324a;padding:8px 10px;border-radius:6px;line-height:1.6;font-size:16px;font-variant-numeric:tabular-nums}.tq-note{margin-top:5px;font-size:12px;color:#526477}
</style>
