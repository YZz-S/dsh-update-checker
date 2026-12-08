/* dsh-update-checker client half: session-header version badge + compare panel.
 * Loaded through the client module loader (CJS wrapper). The loader id MUST
 * equal the package name: client-modules verifies the boot graph row id
 * (the package name) against the id registered via __ModuleLoader__.load. */
window.__ModuleLoader__.load({
  id: 'dsh-update-checker',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    var React = require('react')

    var css = [
      '.dsh-upc-root{position:relative;display:inline-flex;align-items:center}',
      '.dsh-upc-badge{color:var(--dsw-alias-label-primary);cursor:pointer;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;align-items:center;gap:5px;height:26px;padding:0 10px;font-family:inherit;font-size:12px;line-height:16px;display:inline-flex;position:relative;white-space:nowrap}',
      '.dsh-upc-badge:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}',
      '.dsh-upc-badge[aria-busy="true"]{cursor:progress}',
      '.dsh-upc-badge-error{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}',
      '@keyframes dsh-upc-spin{to{transform:rotate(360deg)}}',
      '.dsh-upc-spin{animation:dsh-upc-spin .8s linear infinite;transform-origin:50% 50%}',
      '@media (prefers-reduced-motion:reduce){.dsh-upc-spin{animation:none;opacity:.65}}',
      '.dsh-upc-badgeLabel{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}',
      '.dsh-upc-dot{position:absolute;top:-4px;right:-4px;width:10px;height:10px;background:var(--dsw-alias-state-error-primary);border:2px solid var(--dsw-alias-bg-base);border-radius:50%;box-sizing:content-box}',
      '.dsh-upc-panel{z-index:30;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);width:420px;max-width:calc(100vw - 24px);max-height:70vh;box-shadow:var(--dsw-shadow-lv2);border-radius:12px;flex-direction:column;display:flex;position:fixed;overflow:hidden}',
      '.dsh-upc-header{box-sizing:border-box;border-bottom:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);flex:none;justify-content:space-between;align-items:center;min-height:44px;padding:10px 12px;display:flex}',
      '.dsh-upc-title{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:20px}',
      '.dsh-upc-close{color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:6px;width:24px;height:24px;font-size:16px;line-height:1;padding:0}',
      '.dsh-upc-close:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}',
      '.dsh-upc-body{flex:1;min-height:0;padding:4px 12px 12px;overflow-y:auto}',
      '.dsh-upc-row{justify-content:space-between;align-items:center;gap:12px;padding:6px 0;display:flex}',
      '.dsh-upc-rowLabel{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}',
      '.dsh-upc-rowValue{color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;line-height:18px}',
      '.dsh-upc-status{margin:4px 0 0;font-size:12px;line-height:18px}',
      '.dsh-upc-tone-ok{color:var(--dsw-alias-state-success-primary)}',
      '.dsh-upc-tone-warn{color:var(--dsw-alias-state-warn-primary)}',
      '.dsh-upc-tone-error{color:var(--dsw-alias-state-error-primary)}',
      '.dsh-upc-tone-neutral{color:var(--dsw-alias-label-secondary)}',
      '.dsh-upc-hint{color:var(--dsw-alias-label-secondary);margin:8px 0 0;font-size:12px;line-height:18px}',
      '.dsh-upc-actions{justify-content:flex-end;gap:8px;margin-top:10px;display:flex}',
      '.dsh-upc-btn{color:var(--dsw-alias-label-primary);cursor:pointer;background:var(--dsw-alias-interactive-bg-hover);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:4px 12px;font-family:inherit;font-size:12px;line-height:20px;display:inline-flex;align-items:center;gap:5px}',
      '.dsh-upc-btn:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}',
      '.dsh-upc-btn:disabled{opacity:.5;cursor:default}',
      '.dsh-upc-diag{margin-top:10px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);padding:6px 8px;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:10px;line-height:15px;max-height:140px;overflow:auto;white-space:pre-wrap;word-break:break-all}',
    ].join('\n')

    if (typeof document !== 'undefined' && document.querySelector('style[data-plugin="dsh-update-checker"]') === null) {
      var styleTag = document.createElement('style')
      styleTag.dataset.plugin = 'dsh-update-checker'
      styleTag.textContent = css
      document.head.appendChild(styleTag)
    }

    function apiCheck(force) {
      return fetch('/api/dsh-update-checker/check' + (force ? '?force=1' : '')).then(function (r) {
        if (!r.ok) throw new Error(String(r.status))
        return r.json()
      })
    }

    function RefreshIcon(props) {
      return React.createElement('svg', {
        width: 13,
        height: 13,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        className: props && props.spinning ? 'dsh-upc-spin' : undefined,
      },
        React.createElement('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }),
        React.createElement('path', { d: 'M21 3v6h-6' }),
      )
    }

    function VersionRow(props) {
      return React.createElement('div', { className: 'dsh-upc-row' },
        React.createElement('span', { className: 'dsh-upc-rowLabel' }, props.label),
        React.createElement('span', { className: 'dsh-upc-rowValue' }, props.value),
      )
    }

    function UpdateBadge() {
      var openHook = React.useState(false)
      var open = openHook[0], setOpen = openHook[1]
      // 正在进行的检查请求数：>0 即「检查中」。
      // 用计数而不是布尔量，页面加载的静默检查与用户点击触发的检查可以叠加而不互相吞掉状态。
      var pendingHook = React.useState(0)
      var pending = pendingHook[0], setPending = pendingHook[1]
      var checking = pending > 0
      var resultHook = React.useState(null)
      var result = resultHook[0], setResult = resultHook[1]
      var errorHook = React.useState(null)
      var error = errorHook[0], setError = errorHook[1]
      var anchorHook = React.useState(null)
      var anchor = anchorHook[0], setAnchor = anchorHook[1]
      var badgeRef = React.useRef(null)
      var aliveRef = React.useRef(true)

      React.useEffect(function () {
        aliveRef.current = true
        return function () {
          aliveRef.current = false
        }
      }, [])

      // force=true 时跳过 Host 端 60s 缓存，向 npm 真查一次。
      function runCheck(force) {
        setPending(function (n) { return n + 1 })
        return apiCheck(force).then(function (data) {
          if (data && typeof data === 'object') {
            setResult(data)
            setError(typeof data.error === 'string' && data.error ? data.error : null)
          } else {
            setError('invalid response')
          }
        }).catch(function (err) {
          setError(String((err && err.message) || err))
        }).finally(function () {
          if (aliveRef.current) setPending(function (n) { return Math.max(0, n - 1) })
        })
      }

      // 页面加载（组件挂载）时静默检查一次（走 Host 缓存）。
      React.useEffect(function () {
        runCheck(false)
      }, [])

      var current = result ? result.current : null
      var latest = result ? result.latest : null
      var newer = !!(current && latest && current !== latest)

      // 徽章文案：检查中 → “正在检查…”（优先级最高，点击后立刻可见）；
      // 否则依次是 检查失败 / 已是最新 / 更新到 vX.Y.Z / 检查更新。
      var badgeText = checking
        ? '正在检查…'
        : error !== null
          ? '检查失败'
          : current && latest
            ? (current === latest ? '已经是最新版本' : '更新到 v' + latest)
            : '检查更新'

      var statusText = '尚未检查'
      var statusTone = 'neutral'
      if (checking) {
        statusText = '正在检查更新…'
        statusTone = 'neutral'
      } else if (error !== null) {
        statusText = '检查失败：' + error
        statusTone = 'error'
      } else if (result) {
        if (!latest) {
          statusText = '无法获取最新版本'
          statusTone = 'warn'
        } else if (current && current === latest) {
          statusText = '已经是最新版本 ✓'
          statusTone = 'ok'
        } else if (current && current !== latest) {
          statusText = '发现新版本 v' + latest
          statusTone = 'warn'
        } else {
          statusText = '无法确定更新状态'
          statusTone = 'warn'
        }
      }

      var diag = result && result.diag
      var diagText = diag
        ? (diag.currentLog || []).map(function (line) { return 'current | ' + line }).join('\n')
          + ((diag.currentLog || []).length && (diag.latestLog || []).length ? '\n' : '')
          + (diag.latestLog || []).map(function (line) { return 'latest   | ' + line }).join('\n')
        : ''

      function toggle() {
        var next = !open
        if (next) {
          var rect = badgeRef.current ? badgeRef.current.getBoundingClientRect() : null
          setAnchor(rect ? { top: rect.bottom + 6, left: rect.left } : { top: 12, left: 12 })
          runCheck(true)
        }
        setOpen(next)
      }

      var panelStyle = anchor ? { position: 'fixed', top: anchor.top, left: anchor.left } : undefined

      var panel = open && React.createElement('section', {
        className: 'dsh-upc-panel',
        style: panelStyle,
        role: 'dialog',
        'aria-label': 'DeepSeek Harness 更新检查',
      },
        React.createElement('header', { className: 'dsh-upc-header' },
          React.createElement('span', { className: 'dsh-upc-title' }, 'DeepSeek Harness 更新'),
          React.createElement('button', {
            type: 'button',
            className: 'dsh-upc-close',
            'aria-label': '关闭',
            onClick: function () { setOpen(false) },
          }, '×'),
        ),
        React.createElement('div', { className: 'dsh-upc-body' },
          React.createElement(VersionRow, { label: '当前版本', value: current || '未知' }),
          React.createElement(VersionRow, { label: '最新版本', value: latest || '未知' }),
          React.createElement('p', {
            className: 'dsh-upc-status dsh-upc-tone-' + statusTone,
            role: 'status',
            'aria-live': 'polite',
            'aria-busy': checking ? 'true' : undefined,
          }, statusText),
          newer && React.createElement('p', { className: 'dsh-upc-hint' },
            '升级方式：npm install -g @deepseek-ai/dsh@latest 后重启 dsh。'),
          diagText ? React.createElement('pre', { className: 'dsh-upc-diag' }, diagText) : null,
          React.createElement('div', { className: 'dsh-upc-actions' },
            React.createElement('button', {
              type: 'button',
              className: 'dsh-upc-btn',
              disabled: checking,
              'aria-busy': checking ? 'true' : undefined,
              onClick: function () { runCheck(true) },
            },
              checking ? React.createElement(RefreshIcon, { spinning: true }) : null,
              React.createElement('span', null, checking ? '检查中…' : '重新检查'),
            ),
          ),
        ),
      )

      return React.createElement('div', { className: 'dsh-upc-root' },
        panel,
        React.createElement('button', {
          type: 'button',
          ref: badgeRef,
          className: error !== null && !checking ? 'dsh-upc-badge dsh-upc-badge-error' : 'dsh-upc-badge',
          title: checking ? '正在检查 DeepSeek Harness 更新…' : '检查 DeepSeek Harness 更新',
          'aria-label': checking ? '正在检查 DeepSeek Harness 更新' : '检查 DeepSeek Harness 更新',
          'aria-busy': checking ? 'true' : undefined,
          'aria-expanded': open,
          onClick: toggle,
        },
          React.createElement(RefreshIcon, { spinning: checking }),
          React.createElement('span', { className: 'dsh-upc-badgeLabel', 'aria-live': 'polite' }, badgeText),
          newer && React.createElement('span', { className: 'dsh-upc-dot', title: '发现新版本：' + latest }),
        ),
      )
    }

    var inject = ['slots']

    function apply(ctx) {
      // 会话顶栏动作区（标题旁）——加法式注册，不替换任何自带 UI。
      ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register(
        { name: 'conversation.session.header.actions', id: 'dsh-update-check', order: 5, label: '检查更新' },
        UpdateBadge,
      ))
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
