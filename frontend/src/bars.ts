// Android app: its status and navigation bars take the colour the page sets as theme-color (the app
// background, or the mushaf page's colour while reading on a phone), so they blend into the page.
type Bridge = { setBars?: (hex: string, light: boolean) => void }
const bridge = (window as unknown as { QuraanScreen?: Bridge }).QuraanScreen

export function syncBars() {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (!bridge?.setBars || !meta) return
  let last = ''
  const push = () => {
    const hex = meta.getAttribute('content') ?? ''
    const light = document.documentElement.dataset.base === 'light'
    const key = hex + light
    if (key === last || !/^#[0-9a-f]{6}$/i.test(hex)) return
    last = key
    try { bridge.setBars!(hex, light) } catch { /* older app */ }
  }
  push()
  new MutationObserver(push).observe(meta, { attributes: true, attributeFilter: ['content'] })
  new MutationObserver(push).observe(document.documentElement, { attributes: true, attributeFilter: ['data-base'] })
}
