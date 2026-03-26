const STORAGE_KEY = 'team_urls'

function getSites() {
  try {
    const raw = window.utools?.dbStorage?.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function matchSite(site, keyword) {
  if (!keyword) return true
  const k = keyword.toLowerCase()
  const name = (site.name || '').toLowerCase()
  const url = (site.url || '').toLowerCase()
  const keywords = (site.keywords || []).map((x) => x.toLowerCase())
  return (
    name.includes(k) ||
    url.includes(k) ||
    keywords.some((kw) => kw.includes(k) || k.includes(kw))
  )
}

export function setupMainPush() {
  if (!window.utools?.onMainPush) return

  window.utools.onMainPush(
    (action) => {
      if (action.code !== 'urls') return []
      const keyword = (action.payload || '').trim()
      const sites = getSites()
      const matched = keyword
        ? sites.filter((s) => matchSite(s, keyword))
        : sites.slice(0, 6)
      return matched.slice(0, 6).map((s) => ({
        icon: '🌐',
        title: s.name,
        text: s.url,
        url: s.url
      }))
    },
    (action, option) => {
      if (action.code !== 'urls' || !option?.url) return
      window.utools?.shellOpenExternal(option.url)
      window.utools?.outPlugin?.()
    }
  )
}
