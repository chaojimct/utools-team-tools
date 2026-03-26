const STORAGE_KEY = 'team_docs'
const FEATURE_CODE_PREFIX = 'doc_item_'

function getDocs() {
  try {
    const raw = window.utools?.dbStorage?.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function normalizeCmd(cmd) {
  return String(cmd || '').trim()
}

function buildFeature(doc) {
  const title = normalizeCmd(doc?.title)
  if (!doc?.id || !title) return null

  return {
    code: `${FEATURE_CODE_PREFIX}${doc.id}`,
    explain: `团队文档：${title}`,
    cmds: [title]
  }
}

export function isDocFeatureCode(code) {
  return typeof code === 'string' && code.startsWith(FEATURE_CODE_PREFIX)
}

export function parseDocIdFromFeatureCode(code) {
  if (!isDocFeatureCode(code)) return ''
  return code.slice(FEATURE_CODE_PREFIX.length)
}

export function syncDocFeatures() {
  if (!window.utools?.getFeatures || !window.utools?.setFeature || !window.utools?.removeFeature) {
    return
  }

  const docs = getDocs()
  const featureMap = new Map()

  docs.forEach((doc) => {
    const feature = buildFeature(doc)
    if (feature) featureMap.set(feature.code, feature)
  })

  const dynamicFeatures = window.utools
    .getFeatures()
    .filter((f) => isDocFeatureCode(f.code))

  dynamicFeatures.forEach((feature) => {
    if (!featureMap.has(feature.code)) {
      window.utools.removeFeature(feature.code)
    }
  })

  featureMap.forEach((feature) => {
    window.utools.setFeature(feature)
  })
}
