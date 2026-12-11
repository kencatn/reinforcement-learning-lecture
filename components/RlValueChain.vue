<script setup>
import {ref} from 'vue'
const method=ref('TD'), alpha=ref(1), v=ref([0,0,0,0]), episodes=ref(0), position=ref(0), last=ref('まだ経験していない'), calculation=ref([])
function reset(){v.value=[0,0,0,0];episodes.value=0;position.value=0;last.value='まだ経験していない';calculation.value=[]}
function step(){
  if(position.value===4)position.value=0
  const i=position.value, next=[...v.value];calculation.value=[]
  if(method.value==='TD'){
    const target=i===3?10:next[i+1]
    const before=next[i],r=i===3?10:0,following=i===3?0:next[i+1];next[i]+=alpha.value*(target-before)
    calculation.value=[`目標 = ${r} + ${following.toFixed(2)} = ${target.toFixed(2)}`,`V(${['A','B','C','D'][i]}) ← ${before.toFixed(2)} + ${alpha.value.toFixed(1)} × (${target.toFixed(2)} − ${before.toFixed(2)}) = ${next[i].toFixed(2)}`]
    last.value=`TD: ${['A','B','C','D'][i]} の価値を更新（目標 ${target.toFixed(2)}）`
  }else if(i===3){
    for(let j=0;j<4;j++){const before=next[j];next[j]+=alpha.value*(10-before);calculation.value.push(`V(${['A','B','C','D'][j]}) ← ${before.toFixed(2)} + ${alpha.value.toFixed(1)} × (10 − ${before.toFixed(2)}) = ${next[j].toFixed(2)}`)}
    last.value='MC: 終端に到達。収益10で A〜D を更新'
  }else last.value='MC: 終端までの収益をまだ観測していないため更新しない'
  v.value=next;position.value=i+1
  if(position.value===4)episodes.value++
}
function episode(){const target=episodes.value+1;while(episodes.value<target)step()}
</script>
<template><div class="rl-chain">
  <div class="controls"><label>更新方法 <select v-model="method" @change="reset"><option value="TD">TD(0)</option><option value="MC">Monte Carlo</option></select></label><label>学習率 {{alpha.toFixed(1)}} <input type="range" v-model.number="alpha" min="0.1" max="1" step="0.1"></label><button @click="step">1ステップ</button><button @click="episode">1エピソード</button><button @click="reset">リセット</button></div>
  <svg viewBox="0 0 820 190" class="chain-figure" role="img" aria-label="4状態の価値推定値と報酬の伝播">
    <g v-for="(x,i) in [75,240,405,570,735]" :key="i">
      <rect :x="x-38" y="22" width="76" height="42" rx="7" :fill="i===4?'#c5cbd2':'#b6dcd4'" :stroke="i===position?'#d97706':'#506674'" :stroke-width="i===position?4:1"/>
      <text :x="x" y="48" text-anchor="middle" font-size="17" fill="#17324a">{{['A','B','C','D','終端'][i]}}</text>
      <g v-if="i<4"><path :d="`M${x+38} 43 H${x+125} l-8 -5 m8 5 l-8 5`" stroke="currentColor" fill="none" stroke-width="1.6"/><text :x="x+82" y="17" text-anchor="middle" font-size="16" fill="currentColor">{{i===3?'+10':'0'}}</text><rect :x="x-25" :y="148-v[i]*7" width="50" :height="v[i]*7" fill="#147e71" rx="3"/><text :x="x" y="172" text-anchor="middle" font-size="18" fill="currentColor">{{v[i].toFixed(2)}}</text></g>
    </g>
  </svg>
  <div>完了：{{episodes}} エピソード ／ 現在：{{['A','B','C','D','終端'][position]}} ／ 真の価値：各10</div><div class="last">{{last}}</div><div v-if="calculation.length" class="calc-lines"><div v-for="line in calculation" :key="line">{{line}}</div></div>
</div></template>
<style scoped>
.rl-chain{font-size:18px}.controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.controls label{display:flex;gap:6px;align-items:center}.controls select{background:#e8eff5;color:#17324a;padding:6px;border-radius:5px}.controls input{width:110px}.controls button{background:#145e83;color:#fff;padding:8px 13px;border-radius:6px;cursor:pointer}.last{font-size:15px;margin-top:4px}.chain-figure{width:100%;margin-top:10px;max-height:175px}.calc-lines{display:grid;grid-template-columns:repeat(2,1fr);gap:4px;font-size:14px;background:#eef4f6;color:#17324a;padding:8px;border-radius:6px;margin-top:5px}.calc-lines>div{font-variant-numeric:tabular-nums}
</style>
