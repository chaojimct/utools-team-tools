const STORAGE_KEY = 'team_urls'
const FEATURE_CODE_PREFIX = 'url_site_'

function getSites() {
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

function buildFeature(site) {
  const cmds = Array.from(
    new Set([site.name, ...(site.keywords || [])].map(normalizeCmd).filter(Boolean))
  )

  if (!site?.id || !cmds.length) return null

  return {
    code: `${FEATURE_CODE_PREFIX}${site.id}`,
    explain: `网页快开：${site.name || site.url || '未命名链接'}`,
    mainHide: true,
    cmds
  }
}

export function isUrlSiteFeatureCode(code) {
  return typeof code === 'string' && code.startsWith(FEATURE_CODE_PREFIX)
}

export function syncUrlSiteFeatures() {
  if (!window.utools?.getFeatures || !window.utools?.setFeature || !window.utools?.removeFeature) {
    return
  }

  const sites = getSites()
  const featureMap = new Map()

  sites.forEach((site) => {
    const feature = buildFeature(site)
    if (feature) featureMap.set(feature.code, feature)
  })

  const dynamicFeatures = window.utools
    .getFeatures()
    .filter((f) => isUrlSiteFeatureCode(f.code))

  dynamicFeatures.forEach((feature) => {
    if (!featureMap.has(feature.code)) {
      window.utools.removeFeature(feature.code)
    }
  })

  featureMap.forEach((feature) => {
    window.utools.setFeature(feature)
  })
}

export function openSiteByFeatureCode(code) {
  if (!isUrlSiteFeatureCode(code)) return false

  const siteId = code.slice(FEATURE_CODE_PREFIX.length)
  if (!siteId) return false

  const site = getSites().find((item) => item.id === siteId)
  if (!site?.url) return false

  window.utools?.shellOpenExternal(site.url)
  window.utools?.outPlugin?.()
  return true
}
