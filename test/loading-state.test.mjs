// 最小 React hooks 运行时：驱动 dsh-update-checker 的客户端组件，验证加载态与结果态。
// 用法：node test/loading-state.test.mjs [bundle 路径，默认 lib/client.js]
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const file = process.argv[2] ? resolve(process.argv[2]) : resolve(repoRoot, 'lib/client.js')
const src = readFileSync(file, 'utf8')

let factory = null
globalThis.window = { __ModuleLoader__: { load: (spec) => { factory = spec.factory } } }
globalThis.document = undefined // 跳过 style 注入分支
new Function(src)() // 执行 bundle，捕获 factory

const MIN_SPIN_MS = 900 // 与 bundle 内的常量保持一致

// ---- React 桩 ----
let hookStates = []
let hookIdx = 0
let pendingRender = false
const effectQueue = []

const React = {
  useState(init) {
    const i = hookIdx++
    if (!(i in hookStates)) hookStates[i] = init
    return [hookStates[i], (v) => {
      hookStates[i] = typeof v === 'function' ? v(hookStates[i]) : v
      pendingRender = true
    }]
  },
  useRef(init) {
    const i = hookIdx++
    if (!(i in hookStates)) hookStates[i] = { current: init }
    return hookStates[i]
  },
  useEffect(fn) {
    const i = hookIdx++
    if (!(i in hookStates)) { hookStates[i] = true; effectQueue.push(fn) }
  },
  useCallback(fn) { return fn },
  createElement(type, props, ...children) {
    return { type, props: props || {}, children }
  },
}

// ---- fetch 桩 ----
const calls = []
function installFetch(handler) {
  globalThis.fetch = async (url) => {
    calls.push(url)
    const payload = await handler(url)
    return { ok: true, status: 200, json: async () => payload }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---- 渲染树工具 ----
function walk(node, out = []) {
  if (!node || typeof node !== 'object') return out
  if (typeof node.type === 'function') {
    // 展开函数组件（RefreshIcon / VersionRow 内部没有 hooks）
    return walk(node.type(node.props), out)
  }
  out.push(node)
  for (const child of node.children || []) walk(child, out)
  return out
}
function textOf(node) {
  if (node === null || node === undefined || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node.type === 'function') return textOf(node.type(node.props))
  return (node.children || []).map(textOf).join('')
}
const findByClass = (tree, cls) => walk(tree).find((n) => n.props && typeof n.props.className === 'string' && n.props.className.split(/\s+/).includes(cls))
const findBadge = (tree) => findByClass(tree, 'dsh-upc-badge')
const findBadgeLabel = (tree) => findByClass(tree, 'dsh-upc-badgeLabel')
const findSpinner = (tree) => findByClass(tree, 'dsh-upc-spin')
const findRows = (tree) => walk(tree).filter((n) => n.props && n.props.className === 'dsh-upc-row').map(textOf)

const mod = { exports: {} }
const api = factory(() => React)
let Component = null
api.apply({
  slots: {
    inject: (_name, fn) => fn(),
    register: (_opts, component) => { Component = component },
  },
})

let tree = null
let panelOpen = false
function render() {
  do {
    pendingRender = false
    hookIdx = 0
    tree = Component()
    while (effectQueue.length > 0) effectQueue.shift()()
  } while (pendingRender)
}

// 打开对比面板并等这一轮（点击触发的）检查收尾；面板只在 open 时才会渲染。
async function openPanel() {
  if (panelOpen) return
  findBadge(tree).props.onClick()
  panelOpen = true
  render()
  await sleep(MIN_SPIN_MS + 80)
  render()
}
function resetComponent() {
  hookStates = []
  pendingRender = false
  panelOpen = false
}

let failures = 0
function assert(label, cond, extra = '') {
  if (cond) console.log('  ✓ ' + label)
  else { failures += 1; console.log('  ✗ ' + label + (extra ? '  → ' + extra : '')) }
}

const answer = (current, latest) => ({ current, latest, diag: { currentLog: [], latestLog: [] } })

// ---------------------------------------------------------------- 首次静默检查
installFetch(async () => answer('0.2.2-rc.5', '0.2.2-rc.5'))
render()

console.log('[1] 首次静默检查进行中')
assert('徽章显示「正在检查…」', textOf(findBadgeLabel(tree)) === '正在检查…', textOf(findBadgeLabel(tree)))
assert('图标带旋转 class', findSpinner(tree) !== undefined)
assert('徽章 aria-busy=true', findBadge(tree).props['aria-busy'] === 'true')
assert('首次检查走缓存（不带 force）', calls[0] === '/api/dsh-update-checker/check', calls[0])

await sleep(20); render()
console.log('[2] 首次检查完成')
assert('徽章显示「已经是最新版本」', textOf(findBadgeLabel(tree)) === '已经是最新版本', textOf(findBadgeLabel(tree)))
assert('图标停止旋转', findSpinner(tree) === undefined)
assert('aria-busy 已撤销', findBadge(tree).props['aria-busy'] === undefined)

// ---------------------------------------------------------------- 点击重新检查
console.log('[3] 点击徽章 → 重新检查（原来「一闪而过」的场景）')
findBadge(tree).props.onClick()
panelOpen = true
render()
assert('点击后立刻显示「正在检查…」', textOf(findBadgeLabel(tree)) === '正在检查…', textOf(findBadgeLabel(tree)))
assert('点击后图标立刻旋转', findSpinner(tree) !== undefined)
assert('点击请求带 force=1', calls[calls.length - 1] === '/api/dsh-update-checker/check?force=1', calls[calls.length - 1])
assert('面板按钮禁用', findByClass(tree, 'dsh-upc-btn').props.disabled === true)
assert('面板按钮文案「检查中…」', textOf(findByClass(tree, 'dsh-upc-btn')) === '检查中…')

// 请求本身 20ms 就回来了，但动画必须撑满 MIN_SPIN_MS
await sleep(120); render()
assert('请求已返回但动画仍在转（不会一闪而过）', textOf(findBadgeLabel(tree)) === '正在检查…', textOf(findBadgeLabel(tree)))
await sleep(MIN_SPIN_MS); render()
console.log('[4] 转满一圈后收尾')
assert('徽章恢复「已经是最新版本」', textOf(findBadgeLabel(tree)) === '已经是最新版本', textOf(findBadgeLabel(tree)))
assert('面板按钮恢复「重新检查」且可点', textOf(findByClass(tree, 'dsh-upc-btn')) === '重新检查' && findByClass(tree, 'dsh-upc-btn').props.disabled === false)
assert('面板有「最近检查」行且已填时间', findRows(tree).some((t) => t.startsWith('最近检查') && !t.includes('—')), JSON.stringify(findRows(tree)))
assert('面板显示当前/最新版本', findRows(tree).some((t) => t.startsWith('当前版本0.2.2-rc.5')) && findRows(tree).some((t) => t.startsWith('最新版本0.2.2-rc.5')), JSON.stringify(findRows(tree)))

// ---------------------------------------------------------------- 保持原结论：不闪烁
console.log('[5] 结束态不会被「正在检查」覆盖（动画结束后文案必须变成结论）')
assert('短暂等待后没有回到检查中', textOf(findBadgeLabel(tree)) === '已经是最新版本')

// ---------------------------------------------------------------- 发现新版本
console.log('[6] 有新版')
resetComponent()
installFetch(async () => answer('0.2.2-rc.5', '0.3.0'))
render()
assert('检查中', textOf(findBadgeLabel(tree)) === '正在检查…')
await openPanel()
assert('显示「更新到 v0.3.0」', textOf(findBadgeLabel(tree)) === '更新到 v0.3.0', textOf(findBadgeLabel(tree)))
assert('红点出现', walk(tree).some((n) => n.props && n.props.className === 'dsh-upc-dot'))
assert('状态行带当前版本', textOf(walk(tree).find((n) => n.props && String(n.props.className || '').includes('dsh-upc-status'))).includes('当前 v0.2.2-rc.5'))

// ---------------------------------------------------------------- 本机识别不到当前版本
console.log('[7] 只拿到最新版本（本机当前版本识别失败）')
resetComponent()
installFetch(async () => answer(null, '0.3.0'))
render()
await openPanel()
assert('徽章显示「最新 v0.3.0」而不是退回「检查更新」', textOf(findBadgeLabel(tree)) === '最新 v0.3.0', textOf(findBadgeLabel(tree)))
assert('不是失败态（无红边）', !findBadge(tree).props.className.includes('dsh-upc-badge-error'))
assert('提示本机未识别安装位置', walk(tree).some((n) => String(n.props && n.props.className || '') === 'dsh-upc-hint' && textOf(n).includes('未识别')))

// ---------------------------------------------------------------- 拿不到最新版本
console.log('[8] 拿不到最新版本（响应里 latest 为空）')
resetComponent()
installFetch(async () => ({ current: '0.2.2-rc.5', latest: null, diag: { currentLog: [], latestLog: [] } }))
render()
await sleep(20); render()
assert('徽章显示「检查失败」', textOf(findBadgeLabel(tree)) === '检查失败', textOf(findBadgeLabel(tree)))
assert('徽章红色 class', findBadge(tree).props.className.includes('dsh-upc-badge-error'))

// ---------------------------------------------------------------- 网络报错
console.log('[9] 网络/接口报错')
resetComponent()
installFetch(async () => { throw new Error('boom') })
render()
await sleep(20); render()
assert('徽章显示「检查失败」', textOf(findBadgeLabel(tree)) === '检查失败', textOf(findBadgeLabel(tree)))
assert('徽章红色 class', findBadge(tree).props.className.includes('dsh-upc-badge-error'))

console.log(failures === 0 ? '\nALL PASS' : '\n' + failures + ' FAILED')
process.exit(failures === 0 ? 0 : 1)
