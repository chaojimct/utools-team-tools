<script setup>
import { ref, onMounted } from 'vue'
import { syncUrlSiteFeatures } from '../urlFeatures'

defineProps({
  enterAction: { type: Object, default: null }
})

const STORAGE_KEY = 'team_urls'
const view = ref('list') // 'list' | 'config'
const sites = ref([])
const newName = ref('')
const newUrl = ref('')
const newKeywords = ref('')

function loadSites() {
  try {
    const raw = window.utools?.dbStorage?.getItem(STORAGE_KEY)
    sites.value = raw ? JSON.parse(raw) : []
  } catch {
    sites.value = []
  }
}

function saveSites() {
  try {
    window.utools?.dbStorage?.setItem(STORAGE_KEY, JSON.stringify(sites.value))
    syncUrlSiteFeatures()
  } catch (e) {
    console.error('保存失败', e)
  }
}

function addSite() {
  const url = newUrl.value.trim()
  const name = newName.value.trim() || url
  if (!url) return
  sites.value.unshift({
    id: Date.now().toString(),
    name,
    url: url.startsWith('http') ? url : `https://${url}`,
    keywords: (newKeywords.value || '').trim().split(/\s+/).filter(Boolean)
  })
  newName.value = ''
  newUrl.value = ''
  newKeywords.value = ''
  saveSites()
}

function removeSite(site) {
  const i = sites.value.findIndex((s) => s.id === site.id)
  if (i >= 0) sites.value.splice(i, 1)
  saveSites()
}

function openUrl(site) {
  window.utools?.shellOpenExternal(site.url)
  window.utools?.outPlugin?.()
}

onMounted(() => {
  loadSites()
  syncUrlSiteFeatures()
})
</script>

<template>
  <div class="urls">
    <!-- 列表页：只展示、点击打开 -->
    <template v-if="view === 'list'">
      <header class="urls-header">
        <h2>网页快开</h2>
        <button class="btn-link" @click="view = 'config'">管理</button>
      </header>
      <ul class="site-list">
        <li
          v-for="site in sites"
          :key="site.id"
          class="site-item"
          @click="openUrl(site)"
        >
          <div class="site-info">
            <span class="site-name">{{ site.name }}</span>
            <span class="site-url">{{ site.url }}</span>
          </div>
        </li>
      </ul>
      <div v-if="!sites.length" class="empty">
        <p>暂无网址</p>
        <button @click="view = 'config'">去添加</button>
      </div>
    </template>

    <!-- 配置页：添加、删除 -->
    <template v-else>
      <header class="urls-header">
        <h2>网页快开 · 配置</h2>
        <button class="btn-link" @click="view = 'list'">返回列表</button>
      </header>
      <p class="tip">新添加的链接会自动加入主搜索框（可直接输入名称或关键词快速打开）。</p>
      <div class="add-form">
        <input v-model="newName" placeholder="名称（可选）" class="form-input" />
        <input v-model="newUrl" placeholder="网址（必填）" class="form-input" />
        <input v-model="newKeywords" placeholder="关键词，空格分隔" class="form-input" />
        <button @click="addSite">添加</button>
      </div>
      <ul class="site-list">
        <li
          v-for="site in sites"
          :key="site.id"
          class="site-item config-item"
        >
          <div class="site-info" @click="openUrl(site)">
            <span class="site-name">{{ site.name }}</span>
            <span class="site-url">{{ site.url }}</span>
            <span v-if="site.keywords?.length" class="site-keywords">
              {{ site.keywords.join(', ') }}
            </span>
          </div>
          <button class="del-btn" @click="removeSite(site)" title="删除">×</button>
        </li>
      </ul>
      <div class="data-note">
        <strong>数据说明：</strong>保存在 uTools 本地，开启 uTools 账户同步后可在多设备间同步；团队多人共享需通过「导出/导入」或第三方方式。
      </div>
    </template>
  </div>
</template>

<style scoped>
.urls {
  padding: 12px 16px;
  min-height: 100vh;
  box-sizing: border-box;
}

.urls-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.urls-header h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.btn-link {
  padding: 4px 10px !important;
  font-size: 12px;
  background: rgba(128, 128, 128, 0.2) !important;
}

.tip {
  margin: 0 0 12px 0;
  font-size: 12px;
  color: #888;
  line-height: 1.5;
}

.add-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.form-input {
  padding: 8px 10px;
  font-size: 13px;
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
}

.add-form button {
  padding: 8px;
}

.site-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.site-item {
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

.site-item:hover {
  background: rgba(128, 128, 128, 0.25);
}

.config-item .site-info {
  cursor: pointer;
}

.site-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.site-name {
  font-size: 13px;
  font-weight: 500;
}

.site-url {
  font-size: 11px;
  color: #888;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.site-keywords {
  font-size: 11px;
  color: #666;
}

.del-btn {
  padding: 2px 10px !important;
  font-size: 18px;
  line-height: 1.4;
  margin-left: 8px;
}

.empty {
  text-align: center;
  padding: 40px 20px;
  color: #888;
  font-size: 13px;
}

.empty button {
  margin-top: 12px;
}

.data-note {
  margin-top: 20px;
  padding: 10px 12px;
  font-size: 12px;
  color: #888;
  line-height: 1.5;
  background: rgba(128, 128, 128, 0.1);
  border-radius: 6px;
}
</style>
