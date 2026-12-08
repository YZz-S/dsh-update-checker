// dsh-update-checker · Client 半部分
// 使用方式：把本文件内容整体作为 cordis_define 的 code.client 使用。
// ---------------------------------------------------------------------------
// 职责：在会话顶栏动作区渲染版本徽章：
//   - 页面加载自动检查更新
//   - 已是最新 → 徽章显示“已经是最新版本”
//   - 有新版本 → 徽章显示“更新到 vX.Y.Z”并亮红点
//   - 检查失败 → 徽章变红显示“检查失败”，面板展示逐级诊断日志
//   - 检查中 → 徽章图标旋转 + 文案“正在检查…”，面板按钮同态，且至少转满 MIN_SPIN_MS
//   - 本机识别不到当前版本但拿到最新版 → 徽章显示“最新 vX.Y.Z”，不再退回“检查更新”
//   - 点击徽章 → 重新检查并弹出对比面板（当前版本 / 最新版本 / 最近检查 / 状态 / 升级指引）
// 说明：仅使用 React（createElement）、host.call、styles.insert 与 slots 服务，
//       无任何全局 DOM 操作；样式使用主题变量自动适配深浅色。
// ---------------------------------------------------------------------------
return {
  apply(ctx) {
    const slots = ctx.get('slots')
    if (slots === undefined) return

    // 用户点击触发的检查至少让动画转够一圈，否则请求几百毫秒就回来，
    // 视觉上只是一闪，用户分不清到底查没查。
    const MIN_SPIN_MS = 900

    styles.insert([
      '.dsh-upc-root{position:relative;display:inline-flex;align-items:center}',
      '.dsh-upc-badge{color:var(--dsw-alias-label-primary);cursor:pointer;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;align-items:center;gap:5px;height:26px;padding:0 10px;font-family:inherit;font-size:12px;line-height:16px;display:inline-flex;position:relative;white-space:nowrap}',
      '.dsh-upc-badge:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}',
      '.dsh-upc-badge[aria-busy="true"]{cursor:progress}',
      '.dsh-upc-badge-error{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}',
      '@keyframes dsh-upc-spin{to{transform:rotate(360deg)}}',
      '.dsh-upc-spin{animation:dsh-upc-spin .7s linear infinite;transform-origin:50% 50%}',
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
    ].join('\n'))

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

    function clockText(timestamp) {
      if (timestamp === null || timestamp === undefined) return '—'
      try {
        return new Date(timestamp).toLocaleTimeString(undefined, { hour12: false })
      } catch (err) {
        return '—'
      }
    }

    function UpdateBadge() {
      const [open, setOpen] = React.useState(false)
      // 正在进行的检查请求数：>0 即「检查中」。
      // 用计数而不是布尔量，页面加载的静默检查与用户点击触发的检查可以叠加而不互相吞掉状态。
      const [pending, setPending] = React.useState(0)
      const checking = pending > 0
      const [result, setResult] = React.useState(null)
      const [error, setError] = React.useState(null)
      const [checkedAt, setCheckedAt] = React.useState(null)
      const [anchor, setAnchor] = React.useState(null)
      const badgeRef = React.useRef(null)
      const aliveRef = React.useRef(true)

      // 检查失败 = 网络/接口报错，或者拿到了响应但里面没有最新版本。
      // 两者都必须让徽章明确变红，否则会退回「检查更新」，看起来像没查过。
      const failed = error !== null || (result !== null && !result.latest)

      React.useEffect(() => {
        aliveRef.current = true
        return () => { aliveRef.current = false }
      }, [])

      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

      // force 仅对安装版 Host 有意义（跳过 60s 缓存）；动态版 Host 每次都真查。
      // 且保证加载动画至少转满 MIN_SPIN_MS，避免「一闪而过」。
      const runCheck = React.useCallback(async (force) => {
        const startedAt = Date.now()
        setPending((n) => n + 1)
        try {
          const data = await host.call('check-update', force ? { force: true } : {})
          if (data && typeof data === 'object') {
            setResult(data)
            setError(typeof data.error === 'string' && data.error ? data.error : null)
          } else {
            setError('invalid response')
          }
        } catch (err) {
          setError(String((err && err.message) || err))
        } finally {
          if (aliveRef.current) setCheckedAt(Date.now())
          if (force) {
            const remaining = MIN_SPIN_MS - (Date.now() - startedAt)
            if (remaining > 0) await sleep(remaining)
          }
          if (aliveRef.current) setPending((n) => Math.max(0, n - 1))
        }
      }, [])

      // 页面加载（组件挂载）时静默检查一次（走 Host 缓存）
      React.useEffect(() => {
        runCheck(false)
      }, [runCheck])

      const current = result ? result.current : null
      const latest = result ? result.latest : null
      const newer = !!(current && latest && current !== latest)

      // 徽章文案优先级：检查中 → 检查失败 → 已是最新 / 更新到 vX →
      // 只知道最新版本（本机识别不到当前版本）→ 检查更新。
      const badgeText = checking
        ? '正在检查…'
        : failed
          ? '检查失败'
          : current && latest
            ? (current === latest ? '已经是最新版本' : '更新到 v' + latest)
            : latest
              ? '最新 v' + latest
              : '检查更新'

      let statusText = '尚未检查'
      let statusTone = 'neutral'
      if (checking) {
        statusText = '正在检查更新…'
        statusTone = 'neutral'
      } else if (error !== null) {
        statusText = '检查失败：' + error
        statusTone = 'error'
      } else if (result) {
        if (!latest) {
          statusText = '获取最新版本失败，展开下方诊断查看具体原因'
          statusTone = 'error'
        } else if (!current) {
          statusText = '最新版本 v' + latest + '，但本机未识别到当前安装版本'
          statusTone = 'warn'
        } else if (current === latest) {
          statusText = '已经是最新版本 ✓'
          statusTone = 'ok'
        } else {
          statusText = '发现新版本 v' + latest + '（当前 v' + current + '）'
          statusTone = 'warn'
        }
      }

      const diag = result && result.diag
      const diagText = diag
        ? [
            'fs: ' + (diag.hasFs ? 'yes' : 'no') + '  web: ' + (diag.hasWeb ? 'yes' : 'no') + '  subprocess: ' + (diag.hasSubprocess ? 'yes' : 'no'),
            (diag.currentLog || []).map((line) => 'current | ' + line).join('\n'),
            (diag.latestLog || []).map((line) => 'latest   | ' + line).join('\n'),
          ].filter((line) => line.length > 0).join('\n')
        : ''

      const toggle = () => {
        const next = !open
        if (next) {
          const rect = badgeRef.current ? badgeRef.current.getBoundingClientRect() : null
          setAnchor(rect ? { top: rect.bottom + 6, left: rect.left } : { top: 12, left: 12 })
          runCheck(true)
        }
        setOpen(next)
      }

      const panelStyle = anchor ? { position: 'fixed', top: anchor.top, left: anchor.left } : undefined

      const panel = open && React.createElement('section', {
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
            onClick: () => setOpen(false),
          }, '×'),
        ),
        React.createElement('div', { className: 'dsh-upc-body' },
          React.createElement(VersionRow, { label: '当前版本', value: current || '未知' }),
          React.createElement(VersionRow, { label: '最新版本', value: latest || '未知' }),
          React.createElement(VersionRow, { label: '最近检查', value: checking ? '进行中…' : clockText(checkedAt) }),
          React.createElement('p', {
            className: 'dsh-upc-status dsh-upc-tone-' + statusTone,
            role: 'status',
            'aria-live': 'polite',
            'aria-busy': checking ? 'true' : undefined,
          }, statusText),
          newer && React.createElement('p', { className: 'dsh-upc-hint' },
            '升级方式：npm install -g @deepseek-ai/dsh@latest 后重启 dsh。'),
          !current && latest && !checking && React.createElement('p', { className: 'dsh-upc-hint' },
            '本机未识别到当前安装位置，可用 `dsh --version` 对照上面的最新版本。'),
          diagText && React.createElement('pre', { className: 'dsh-upc-diag' }, diagText),
          React.createElement('div', { className: 'dsh-upc-actions' },
            React.createElement('button', {
              type: 'button',
              className: 'dsh-upc-btn',
              disabled: checking,
              'aria-busy': checking ? 'true' : undefined,
              onClick: () => runCheck(true),
            },
              checking && React.createElement(RefreshIcon, { spinning: true }),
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
          className: failed && !checking ? 'dsh-upc-badge dsh-upc-badge-error' : 'dsh-upc-badge',
          title: checking ? '正在检查 DeepSeek Harness 更新…' : '检查 DeepSeek Harness 更新（' + badgeText + '）',
          'aria-label': checking ? '正在检查 DeepSeek Harness 更新' : '检查 DeepSeek Harness 更新，当前状态：' + badgeText,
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

    // 会话顶栏动作区（标题旁）——加法式注册，不替换任何自带 UI。
    slots.inject('conversation.session.header.actions', () => slots.register(
      { name: 'conversation.session.header.actions', id: 'dsh-update-check', order: 5, label: '检查更新' },
      UpdateBadge,
    ))
  },
}
