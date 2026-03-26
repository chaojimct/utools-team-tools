<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import Docs from './Docs/index.vue'
import Urls from './Urls/index.vue'
import { setupMainPush } from './mainPush'
import { isDocFeatureCode, syncDocFeatures } from './docFeatures'
import { openSiteByFeatureCode, isUrlSiteFeatureCode, syncUrlSiteFeatures } from './urlFeatures'

const route = ref('')
const enterAction = ref({})

onMounted(() => {
  setupMainPush()
  syncDocFeatures()
  syncUrlSiteFeatures()
  window.utools?.onPluginEnter?.((action) => {
    if (isDocFeatureCode(action.code)) {
      route.value = 'docs'
      enterAction.value = action
      return
    }
    if (isUrlSiteFeatureCode(action.code)) {
      if (openSiteByFeatureCode(action.code)) return
    }
    route.value = action.code
    enterAction.value = action
  })
  window.utools?.onPluginOut?.(() => {
    route.value = ''
  })
})
</script>

<template>
  <template v-if="route === 'docs'">
    <Docs :enterAction="enterAction" />
  </template>
  <template v-else-if="route === 'urls'">
    <Urls :enterAction="enterAction" />
  </template>
  <!-- 默认入口：直接进入网页快开 -->
  <template v-else>
    <Urls :enterAction="enterAction" />
  </template>
</template>

<style scoped>
</style>
