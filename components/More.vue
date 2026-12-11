<script setup lang="ts">
// 後で見返す用の説明。画面ではボタンだけを出し、押すとスライドの上に重ねて開く（中はスクロールできる）。
// 使い方（中身はMarkdownで書ける。前後に空行を入れる）：
//   <More>
//
//   説明……
//
//   </More>
// PDFに書き出したときは表示しない。PDFでも見せたくなったら、isPrintMode のときに中身をそのまま出す、などを検討する。
import { ref } from 'vue'
import { useNav } from '@slidev/client'

withDefaults(defineProps<{ label?: string }>(), { label: '詳しく' })
const open = ref(false)
const { isPrintMode } = useNav()
</script>

<template>
  <template v-if="!isPrintMode">
    <button class="more-btn" @click.stop="open = true">▸ {{ label }}</button>
    <div v-if="open" class="more-overlay" @click.self="open = false">
      <div class="more-panel">
        <button class="more-close" aria-label="閉じる" @click.stop="open = false">×</button>
        <div class="more-body">
          <slot />
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.more-btn {
  position: absolute;
  right: 1.5rem;
  bottom: 0.9rem;
  z-index: 20;
  font-size: 0.8rem;
  padding: 0.15rem 0.7rem;
  border: 1px solid #b5541c;
  border-radius: 999px;
  color: #b5541c;
  background: #fff;
  cursor: pointer;
}
.more-btn:hover { background: #fdf1ea; }
.more-overlay {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: rgba(255, 255, 255, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
}
.more-panel {
  position: relative;
  width: 86%;
  max-height: 86%;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #d0d7de;
  border-left: 4px solid #b5541c;
  border-radius: 6px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.15);
  padding: 1rem 1.6rem 1rem 1.4rem;
  font-size: 0.85rem;
  line-height: 1.6;
  text-align: left;
}
.more-close {
  position: sticky;
  float: right;
  top: 0;
  font-size: 1.3rem;
  line-height: 1;
  color: #666;
  background: none;
  border: none;
  cursor: pointer;
}
.more-body :deep(p) { margin: 0.4rem 0; }
.more-body :deep(ul) { margin: 0.3rem 0; }
</style>
