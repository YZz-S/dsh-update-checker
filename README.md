# dsh-update-checker

DeepSeek Harness（dsh）Web GUI 的更新检查插件：在会话顶栏显示当前版本号，自动检查 npm 上的最新版本，有新版时提示升级。

![运行效果](./images/%E8%BF%90%E8%A1%8C%E6%95%88%E6%9E%9C.png)

## 功能

- **顶栏版本徽章**：注册在会话顶栏动作区（标题旁），加法式注册，不替换任何自带 UI
- **页面加载自动检查**：挂载即检查一次，无需手动操作
- **三种徽章状态**：
  - 已是最新 → 显示「已经是最新版本」
  - 有新版本 → 显示「更新到 vX.Y.Z」并在右上角亮红点
  - 检查失败 → 徽章变红显示「检查失败」
- **对比面板**：点击徽章立即重新检查并弹出面板，显示当前版本 / 最新版本 / 更新状态 / 升级指引
- **逐级诊断**：检查失败时面板展示诊断块（fs / web / subprocess 服务可用性 + 每一级回退尝试的具体报错），便于快速定位

## 文件说明

| 文件 | 说明 |
| --- | --- |
| `host.js` | Host 半部分：读取当前安装版本、查询 npm registry 最新版本，通过 `harness.handle('check-update')` 暴露包私有 RPC |
| `client.js` | Client 半部分：渲染顶栏徽章与对比面板，通过 `host.call('check-update')` 调用 Host |
| `README.md` | 本说明 |
| `LICENSE` | MIT 许可证 |
| `package.json` | 包元信息（本项目不发布到 npm，`private: true`） |

## 使用方法

### 方式一：动态 Cordis 插件（临时运行）

在 dsh Web GUI 的会话中，用 Cordis 工具定义并运行：

1. 调用 `cordis_define`：`code.host` 粘贴 `host.js` 的内容，`code.client` 粘贴 `client.js` 的内容（`plugin.kind: 'new'`，`idPrefix` 取 3–6 个小写字母）
2. 调用 `cordis_run` 激活，在界面上允许授权
3. 刷新页面即可在会话顶栏看到徽章

> 注意：动态插件的生命周期与当前 dsh 进程相同。重启 dsh 后需重新定义运行。

### 方式二：做成正式插件

把 Host / Client 逻辑封装为 npm 包并挂载到 profile（参见 DeepSeek Harness 插件开发文档）。`host.js` / `client.js` 均为可直接复用的函数体。

## 工作原理

**当前版本**（按顺序降级）：

1. `fs` 服务读取候选路径的 `@deepseek-ai/dsh/package.json`（相对 `node_modules`、常见全局安装目录）
2. `fs` 扫描 npx 缓存目录（`npxCacheRoots` 候选，可按需增删）
3. `subprocess` 兜底：`node -e` 脚本按环境变量（`npm_config_cache`、`LOCALAPPDATA`、`APPDATA`、`HOME`）自动探测 npm 缓存并读取版本

**最新版本**（按顺序降级）：

1. `web.fetch` 查询 `registry.npmmirror.com`，失败再试 `registry.npmjs.org`
2. `subprocess` 兜底：`node <npm-cli.js> view @deepseek-ai/dsh version`

## 隐私说明

- 网络请求**仅**指向公开 npm registry（npmmirror.com / npmjs.org），且仅在检查触发时发出
- 不采集、不上传任何本地数据；本地仅读取 `@deepseek-ai/dsh/package.json`
- 无遥测、无持久化存储、无文件写入

## 已知限制

- `web.fetch` 是否可用取决于部署是否挂载 fetch provider；不可用时自动降级到 npm-cli.js 路径
- 当前版本探测依赖安装位置，探测失败时面板诊断块会给出具体原因
- 徽章位于会话顶栏；空白新会话（无标题栏）不显示
- 动态插件为进程级生命周期，重启后需重新运行

## 开源前检查

- [x] 无硬编码密钥 / Token / 密码（已扫描 `api[_-]?key`、`secret`、`token`、`password`、私钥头等模式）
- [x] 无个人信息（用户名、机器路径、内部 IP、邮箱）
- [x] 网络端点仅公开 npm registry，已在 README 披露
- [x] MIT 许可证齐全，README 完整
- [x] 无遥测 / 无第三方数据收集
- [x] 代码仅使用 dsh 动态插件公开接口（Services / harness.handle / slots / styles / React），副作用全部挂在插件 Fiber 上，停止即清理

## License

[MIT](./LICENSE)
