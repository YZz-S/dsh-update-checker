// 最小 React hooks 运行时：驱动 dsh-update-checker 的客户端组件，验证加载态。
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
let resolveNext = null
function installFetch(handler) {
  globalThis.fetch = async (url) => {
    calls.push(url)
    const payload = await handler(url)
    return { ok: true, status: 200, json: async () => payload }
  }
}

// ---- 收集渲染树 ----
function textOf(node) {
  if (node === null || node === undefined || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return (node.children || []).map(textOf).join('')
}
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
function findBadge(tree) {
  return walk(tree).find((n) => n.props && typeof n.props.className === 'string' && n.props.className.includes('dsh-upc-badge'))
}
function findBadgeLabel(tree) {
  return walk(tree).find((n) => n.props && n.props.className === 'dsh-upc-badgeLabel')
}
function findSpinner(tree) {
  return walk(tree).find((n) => n.props && n.props.className === 'dsh-upc-spin')
}
function findPanelButton(tree) {
  return walk(tree).find((n) => n.props && typeof n.props.className === 'string' && n.props.className.includes('dsh-upc-btn'))
}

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
function render() {
  do {
    pendingRender = false
    hookIdx = 0
    tree = Component()
    while (effectQueue.length > 0) effectQueue.shift()()
  } while (pendingRender)
}

const tick = () => new Promise((r) => setTimeout(r, 0))
let failures = 0
function assert(label, cond, extra = '') {
  if (cond) console.log('  ✓ ' + label)
  else { failures += 1; console.log('  ✗ ' + label + (extra ? '  → ' + extra : '')) }
}

const latestAnswer = { current: '0.2.2-rc.5', latest: '0.2.2-rc.5', diag: { currentLog: [], latestLog: [] } }

installFetch(async () => latestAnswer)
render() // 挂载 + 首次静默检查

console.log('[1] 首次静默检查进行中')
assert('徽章显示「正在检查…」', textOf(findBadgeLabel(tree)) === '正在检查…', textOf(findBadgeLabel(tree)))
assert('图标带旋转 class', findSpinner(tree) !== undefined)
assert('徽章 aria-busy=true', findBadge(tree).props['aria-busy'] === 'true')
assert('首次检查走缓存（不带 force）', calls[0] === '/api/dsh-update-checker/check', calls[0])

await tick(); render()
console.log('[2] 首次检查完成')
assert('徽章显示「已经是最新版本」', textOf(findBadgeLabel(tree)) === '已经是最新版本', textOf(findBadgeLabel(tree)))
assert('图标停止旋转', findSpinner(tree) === undefined)
assert('aria-busy 已撤销', findBadge(tree).props['aria-busy'] === undefined)

console.log('[3] 点击徽章 → 重新检查（这就是原来分不清的场景）')
findBadge(tree).props.onClick() // toggle：开面板 + runCheck(true)
render()
assert('点击后立刻显示「正在检查…」', textOf(findBadgeLabel(tree)) === '正在检查…', textOf(findBadgeLabel(tree)))
assert('点击后图标立刻旋转', findSpinner(tree) !== undefined)
assert('点击请求带 force=1', calls[calls.length - 1] === '/api/dsh-update-checker/check?force=1', calls[calls.length - 1])
const panelBtn = findPanelButton(tree)
assert('面板按钮禁用', panelBtn.props.disabled === true)
assert('面板按钮文案「检查中…」', textOf(panelBtn) === '检查中…', textOf(panelBtn))

await tick(); render()
console.log('[4] 重新检查完成')
assert('徽章恢复「已经是最新版本」', textOf(findBadgeLabel(tree)) === '已经是最新版本', textOf(findBadgeLabel(tree)))
assert('面板按钮恢复「重新检查」且可点', textOf(findPanelButton(tree)) === '重新检查' && findPanelButton(tree).props.disabled === false)

console.log('[5] 发现新版本 + 并发检查')
hookStates = [] // 重置组件状态
pendingRender = false
installFetch(async () => ({ current: '0.2.2-rc.5', latest: '0.3.0', diag: { currentLog: [], latestLog: [] } }))
render()
assert('初始仍在检查中', textOf(findBadgeLabel(tree)) === '正在检查…')
await tick(); render()
assert('显示「更新到 v0.3.0」', textOf(findBadgeLabel(tree)) === '更新到 v0.3.0', textOf(findBadgeLabel(tree)))
assert('红点出现', walk(tree).some((n) => n.props && n.props.className === 'dsh-upc-dot'))

console.log('[6] 失败态')
hookStates = []
pendingRender = false
installFetch(async () => { throw new Error('boom') })
render()
await tick(); render()
assert('徽章显示「检查失败」', textOf(findBadgeLabel(tree)) === '检查失败', textOf(findBadgeLabel(tree)))
assert('徽章红色 class', findBadge(tree).props.className.includes('dsh-upc-badge-error'))

console.log(failures === 0 ? '\nALL PASS' : '\n' + failures + ' FAILED')
process.exit(failures === 0 ? 0 : 1)
