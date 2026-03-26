<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { parseDocIdFromFeatureCode, syncDocFeatures } from '../docFeatures'

const props = defineProps({
  enterAction: { type: Object, default: null }
})
import { marked } from 'marked'

const STORAGE_KEY = 'team_docs'
const docs = ref([])
const currentDoc = ref(null)
const editing = ref(false)
const previewMode = ref(true)

const docList = computed(() => docs.value)

function loadDocs() {
  try {
    const raw = window.utools?.dbStorage?.getItem(STORAGE_KEY)
    docs.value = raw ? JSON.parse(raw) : []
  } catch {
    docs.value = []
  }
}

function saveDocs() {
  try {
    window.utools?.dbStorage?.setItem(STORAGE_KEY, JSON.stringify(docs.value))
    syncDocFeatures()
  } catch (e) {
    console.error('保存失败', e)
  }
}

function addDoc() {
  const id = Date.now().toString()
  const doc = { id, title: '新建文档', content: '' }
  docs.value.unshift(doc)
  saveDocs()
  openDoc(doc)
}

function openDoc(doc) {
  currentDoc.value = doc
  editing.value = true
}

function removeDoc(doc) {
  const i = docs.value.findIndex((d) => d.id === doc.id)
  if (i >= 0) docs.value.splice(i, 1)
  saveDocs()
  if (currentDoc.value?.id === doc.id) {
    currentDoc.value = docs.value[0] || null
    editing.value = !!currentDoc.value
  }
}

function updateTitle() {
  if (!currentDoc.value) return
  const d = docs.value.find((x) => x.id === currentDoc.value.id)
  if (d) d.title = currentDoc.value.title
  saveDocs()
}

function updateContent() {
  if (!currentDoc.value) return
  const d = docs.value.find((x) => x.id === currentDoc.value.id)
  if (d) d.content = currentDoc.value.content
  saveDocs()
}

function backToList() {
  currentDoc.value = null
  editing.value = false
}

const htmlContent = computed(() => {
  const c = currentDoc.value?.content
  if (!c) return ''
  return marked.parse(c || '')
})

function exportDoc(doc) {
  const blob = new Blob([doc.content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${doc.title || '文档'}.md`
  a.click()
  URL.revokeObjectURL(url)
}

function exportAll() {
  const blob = new Blob(
    [JSON.stringify(docs.value, null, 2)],
    { type: 'application/json;charset=utf-8' }
  )
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'team-docs-export.json'
  a.click()
  URL.revokeObjectURL(url)
}

function importDocs(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target?.result || '[]')
      if (Array.isArray(data)) {
        docs.value = [...docs.value, ...data]
        saveDocs()
      }
    } catch {
      console.error('导入失败')
    }
  }
  reader.readAsText(file)
  e.target.value = ''
}

function applyEnterAction(action) {
  const docId = parseDocIdFromFeatureCode(action?.code)
  if (!docId) return
  const doc = docs.value.find((d) => d.id === docId)
  if (doc) openDoc(doc)
}

onMounted(() => {
  loadDocs()
  syncDocFeatures()
  applyEnterAction(props.enterAction)
})

watch(
  () => props.enterAction,
  (action) => {
    applyEnterAction(action)
  }
)
</script>

<template>
  <div class="docs">
    <header class="docs-header">
      <h2>团队共享文档</h2>
      <div class="docs-actions">
        <button v-if="!editing" @click="addDoc">新建</button>
        <button v-if="!editing" @click="exportAll">导出全部</button>
        <label v-if="!editing" class="import-btn">
          <input type="file" accept=".json" @change="importDocs" hidden />
          导入
        </label>
        <button v-if="editing" @click="backToList">← 返回</button>
      </div>
    </header>

    <template v-if="!editing">
      <ul class="doc-list" v-if="docList.length">
        <li
          v-for="doc in docList"
          :key="doc.id"
          class="doc-item"
          @click="openDoc(doc)"
        >
          <span class="doc-title">{{ doc.title || '未命名' }}</span>
          <div class="doc-item-actions">
            <button class="icon-btn" @click.stop="exportDoc(doc)" title="导出">📄</button>
            <button class="icon-btn" @click.stop="removeDoc(doc)" title="删除">🗑</button>
          </div>
        </li>
      </ul>
      <div v-else class="empty">
        <p>暂无文档，点击「新建」开始</p>
      </div>
    </template>

    <template v-else-if="currentDoc">
      <div class="editor-bar">
        <input
          v-model="currentDoc.title"
          class="doc-title-input"
          placeholder="文档标题"
          @blur="updateTitle"
        />
        <div class="editor-toolbar">
          <button
            :class="{ active: previewMode }"
            @click="previewMode = true"
          >
            预览
          </button>
          <button
            :class="{ active: !previewMode }"
            @click="previewMode = false"
          >
            编辑
          </button>
        </div>
      </div>
      <div class="editor-area">
        <textarea
          v-show="!previewMode"
          v-model="currentDoc.content"
          class="md-input"
          placeholder="支持 Markdown 语法..."
          @input="updateContent"
        />
        <div
          v-show="previewMode"
          class="md-preview"
          v-html="htmlContent"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.docs {
  padding: 12px 16px;
  min-height: 100vh;
  box-sizing: border-box;
}

.docs-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.docs-header h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.docs-actions {
  display: flex;
  gap: 6px;
}

.docs-actions button,
.import-btn {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  background: var(--blue);
  color: var(--light);
}

.import-btn {
  display: inline-block;
  line-height: 2;
}

.doc-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.doc-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  margin-bottom: 6px;
  border-radius: 6px;
  background: rgba(128, 128, 128, 0.15);
  cursor: pointer;
  transition: background 0.15s;
}

.doc-item:hover {
  background: rgba(128, 128, 128, 0.25);
}

.doc-title {
  flex: 1;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.doc-item-actions {
  display: flex;
  gap: 4px;
}

.icon-btn {
  padding: 2px 6px !important;
  font-size: 14px;
}

.empty {
  text-align: center;
  padding: 40px 20px;
  color: #888;
  font-size: 13px;
}

.editor-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.doc-title-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 14px;
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
}

.editor-toolbar {
  display: flex;
  gap: 4px;
}

.editor-toolbar button {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 4px;
  background: rgba(128, 128, 128, 0.2);
  color: inherit;
}

.editor-toolbar button.active {
  background: var(--blue);
  color: var(--light);
}

.editor-area {
  min-height: 300px;
  border: 1px solid rgba(128, 128, 128, 0.2);
  border-radius: 6px;
  overflow: hidden;
}

.md-input {
  width: 100%;
  min-height: 280px;
  padding: 12px;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
  border: none;
  background: transparent;
  box-sizing: border-box;
}

.md-preview {
  padding: 12px;
  min-height: 280px;
  font-size: 13px;
  line-height: 1.6;
  overflow-y: auto;
}

.md-preview :deep(pre) {
  overflow-x: auto;
  padding: 10px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
}

.md-preview :deep(code) {
  background: rgba(0, 0, 0, 0.2);
  padding: 2px 6px;
  border-radius: 4px;
}

.md-preview :deep(ul),
.md-preview :deep(ol) {
  padding-left: 20px;
}
</style>
