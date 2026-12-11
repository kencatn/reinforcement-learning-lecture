<script setup>
import {ref,computed} from 'vue'
const p=ref(.2),eta=ref(.02),nBatch=ref(20),count=ref(0),last=ref(null),summary=ref(null)
let seed=1234
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const objective=p=>.75*(3+p-p*p), gradient=p=>.75*(1-2*p), fmt=x=>x.toFixed(3)
const expected=computed(()=>objective(p.value))
function trial(z){let level=1,u=0;const rows=[]
 for(let t=0;t<3;t++){const invest=t<2&&rand()<z,r=invest?0:rand()<.75?level:0,prob=t===2?1:invest?z:1-z,score=t===2?0:invest?1/z:-1/(1-z);if(invest)level++;u+=r;rows.push({a:invest?'強化':r?'生産成功':'生産失敗',r,prob,score})}
 const score=rows.reduce((s,r)=>s+r.score,0);return {rows,u,score,g:u*score}
}
function batch(n,update=true){n=Math.max(1,Math.min(1000,Math.floor(Number(n)||1)));const before=p.value;let sum=0;for(let i=0;i<n;i++){last.value=trial(before);sum+=last.value.g}const mean=sum/n;count.value+=n;if(update)p.value=Math.max(.05,Math.min(.95,before+Math.max(0,Math.min(.1,Number(eta.value)||0))*mean));summary.value={before,after:p.value,sum,n,mean,eta:Math.max(0,Math.min(.1,Number(eta.value)||0)),update,truth:gradient(before)}}
function reset(z=.2){seed=1234;p.value=z;count.value=0;last.value=null;summary.value=null}
function manual(){last.value=null;summary.value=null}
</script>
<template><div class="spg">
<div class="spg-top"><label>共通の強化確率 p <b>{{fmt(p)}}</b><input v-model.number="p" @input="manual" type="range" min=".05" max=".95" step=".01"></label><div>真の期待利益（確認用）<b>{{fmt(expected)}}</b><small>最大 2.4375（p=0.5）</small></div><div>真の勾配（確認用）<b>{{fmt(gradient(p))}}</b><small>試行数 {{count}}</small></div></div>
<div class="spg-controls"><button @click="batch(1,false)">1試行・観察</button><button @click="batch(1)">1試行で更新</button><button @click="batch(nBatch)">バッチで更新</button><button @click="reset(.2)">p=.2から</button><button @click="reset(.8)">p=.8から</button><label>η <input v-model.number="eta" type="number" min="0" max=".1" step=".005"></label><label>バッチ <input v-model.number="nBatch" type="number" min="1" max="1000" step="1"></label></div>
<div v-if="last"><table class="spg-table"><thead><tr><th>最後の軌跡</th><th v-for="i in 3" :key="i">{{i}}ターン目</th></tr></thead><tbody><tr><th>行動・応答</th><td v-for="(r,i) in last.rows" :key="i">{{r.a}}</td></tr><tr><th>利益</th><td v-for="(r,i) in last.rows" :key="i">{{r.r}}</td></tr><tr><th>行動確率</th><td v-for="(r,i) in last.rows" :key="i">{{fmt(r.prob)}}</td></tr><tr><th>対数確率の微分</th><td v-for="(r,i) in last.rows" :key="i">{{i===2?'0':(r.a==='強化'?'1':'−1')+'/'+fmt(r.prob)+' = '+fmt(r.score)}}</td></tr></tbody></table>
<div class="spg-calc">U = {{last.rows.map(r=>r.r).join(' + ')}} = {{last.u}} ／ g = {{last.u}} × ({{last.rows.map(r=>fmt(r.score)).join(' + ')}}) = {{fmt(last.g)}}<br>平均勾配 = {{fmt(summary.sum)}} / {{summary.n}} = {{fmt(summary.mean)}}（真の勾配 {{fmt(summary.truth)}}）<br><template v-if="summary.update">p ← {{fmt(summary.before)}} + {{summary.eta}} × ({{fmt(summary.mean)}}) → <b>{{fmt(summary.after)}}</b></template><template v-else>観察のみ（更新なし）</template></div></div><div v-else class="spg-calc">試行すると、勾配推定値と計算過程を表示します。</div>
<div class="spg-note">pは0.05〜0.95に制限。真の性能・勾配は学習には使わない。表示は丸め値。</div>
</div></template>
<style scoped>
.spg{font-size:15px}.spg-top{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.spg-top>div,.spg-top>label{background:#eef4f6;color:#17324a;border-radius:6px;padding:6px 9px;display:flex;flex-direction:column}.spg-top b{font-size:22px}.spg-top small{font-size:12px}.spg-controls{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:8px 0}.spg-controls button{background:#145e83;color:white;border-radius:4px;padding:5px 8px;font-size:13px;cursor:pointer}.spg-controls label{display:flex;align-items:center;gap:3px;font-size:13px}.spg-controls input{width:56px;border:1px solid #a9b9c3;border-radius:3px;background:white;color:#17324a}.spg-table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.25}.spg-table th,.spg-table td{padding:4px 7px;border:1px solid #a9b9c3;text-align:center}.spg-table thead{background:#e8eff5}.spg-calc{background:#eef4f6;color:#17324a;border-radius:6px;padding:7px 9px;margin-top:6px;font-size:15px;line-height:1.55;font-variant-numeric:tabular-nums}.spg-note{font-size:12px;color:#526477;margin-top:4px}
</style>
