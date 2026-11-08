# DTab 原生阅读组件（本地第一版）

> 后续已按用户决定接入 LightRead v2.7.1 原版 UI，见 [LightRead 接入说明](LIGHTREAD_INTEGRATION.md)。以下保留旧阅读器的实现与历史验收记录。旧数据可通过 `/app.html?component=readerLegacy` 访问，未自动迁入轻阅。


2026-11-06；开发分支 `feat/native-reader`。仅在 `D:\opt\ddlitab` 本地开发和独立预览环境验证，未修改线上网站、线上 PostgreSQL、现有用户资料或 main，未提交和推送 Git。

## 已实现的产品范围

- 原版“小组件”目录新增“阅读”，用户自己添加到桌面，不修改任何既有默认模板。桌面卡片展示最近阅读书名、章节和进度；点击后通过原版 DTab 弹窗继续阅读。
- 个人书架支持 EPUB、TXT 导入、重复文件识别和移除；重复导入保留原进度。
- EPUB 使用固定版本 Epub.js 0.3.93，提供原章节目录、分页、上下页、阅读位置（CFI）、字号和主题。
- TXT 支持 UTF-8 与 GB18030 解码，识别独立章节标题，正文以纯文本显示，保存字符位置；长章按小块展示，避免一次渲染整本超长文本。
- 字号 12–32；界面、桌面卡片和 EPUB 正文统一跟随 DTab 原版系统主题，取消阅读器独立的明亮/纸张/夜间选项。登录后书籍与进度继续保存在原 DDLI 账号；未登录时可直接导入与续读，保存在当前浏览器的独立 IndexedDB。
- 书架改用原版控件组成的侧栏书籍列表，不再使用手绘封面卡片；没有在线小说搜索/书源、追更、OPDS、批注、AI、朗读、支付或新的管理后台。

## 接入方式与数据

复用 DDLI 的 HttpOnly 登录会话、CSRF 校验和 `createSessionTransaction` 账号隔离。新增 `itab_lite.reader_books` 一张表，保存文件、元信息及阅读进度，不另建账号系统。迁移文件 `source/webos/ddli-lite/migrations/011-reader.sql` 已接入现有迁移执行器和运行角色授权；服务启动不自动创建表。

登录用户的小范围使用第一版直接把文件存到现有 PostgreSQL `bytea`，因此沿用既有数据库备份范围，不新增对象存储或后台进程。当前单本限制 **15 MiB**，每账号 **50 本 / 150 MiB**。这是本期的简单容量边界，不适合大规模公共书库；未来容量真的增长时再迁移对象存储。当前备份定时任务并未因此重新部署或修改。

游客书架位于当前来源的 `ddli-reader-guest-v1` IndexedDB，书籍元信息和文件分别存储，更新进度不重写整本书。与账号书架相互独立：登录不自动上传或合并，退出后游客书籍仍在；另一个浏览器或设备不会自动看到，清除站点数据会删除。游客模式不是离线应用承诺。网络异常不伪装成游客会话；会话变更时当前已打开阅读器提示重新打开，避免把待保存数据写入另一个账号。

接口：`GET/POST /dtab/reader/books`、`GET /dtab/reader/books/:id/file`、`PUT /dtab/reader/books/:id/progress`、`DELETE /dtab/reader/books/:id`。书籍列表不返回文件内容或其他账号标识。不同账号读取、更新或删除对方书籍返回 404。

EPUB 正文仍由 Epub.js 的禁脚本 iframe 渲染，禁用弹窗，渲染前移除可执行节点和事件属性，并在章节文档加入 CSP；阅读器应用界面本身不再套 iframe。文件解析错误给出中文提示。仅支持用户有权使用且无 DRM 限制的 EPUB/TXT，不提供去除 DRM 功能。

## 成熟代码与原版兼容

阅读引擎采用 npm 官方发行包 Epub.js **0.3.93（BSD-2-Clause）**，依赖 JSZip **3.10.1（选择 MIT 许可）**。发行包在复制前核验 SHA-512；文件、许可证和逐文件摘要保存在 `source/webos/ddli-lite/vendor/reader/`，页面从本站加载，不依赖运行时 CDN。没有引入第二套前端框架。

原版 593 份 iTab 2.3.31 文件保持不变。通过既有适配导出流程扩展原版组件注册：组件市场/弹窗使用异步加载，原版全局图标插件使用静态模块对象；两者分别接入，不替换 PDF 或其他组件。阅读界面直接挂载在原版 `d-dialog` 内，复用原版 Vue 和 Element Plus 的按钮、输入框、选择器、滚动条、空状态、进度条和滑块，以及 `d-layout`、`d-bg-panel`、`d-label` 等原样式。独立 `reader.css` 已删除，固定绿色配色与外层 iframe 已移除；仅阅读引擎保留必要字号、段落和分页样式。原版独立应用窗口也已注册 reader 内容入口。

关键源码：`src/reader*.mjs`、`src/itab-2331-reader.mjs`、`src/browser/reader-*.mjs`、`src/browser/reader/`；已有运行时、路由及三个组装脚本增加必要依赖。路径均相对 `source/webos/ddli-lite/`。

## 本地体验

- 桌面：`http://127.0.0.1:18139/`。
- 书架直达：`http://127.0.0.1:18139/app.html?component=reader`，无需登录。旧 `__ddli/reader/index.html` 自动跳至这个原版独立应用入口。
- 普通体验账号：`reader_demo`；密码查看 `D:\opt\ddlitab\runtime\reader-preview\accounts.json`，不在文档和聊天中公开。
- 桌面空白处右键 → 添加图标 → 小组件 → 搜索“阅读” → 添加。点击卡片进入阅读；已有阅读记录时直接续读，点“书架”切回列表后导入其他书籍。
- **2026-11-06 已切换为 Docker Desktop Compose**：`ddlitab-reader-web` + `ddlitab-reader-db` 两个容器，数据库仍为 `ddli_lite_reader_preview`；保留原数据卷 `ddlitab-reader-preview-data`。原旧容器 `ddlitab-reader-preview-pg` 已删除，未删除数据卷；数据库不再对 Windows 主机公开 15469。前端仍为 `127.0.0.1:18139`。

日常启动：先打开 Docker Desktop，然后双击 `D:\opt\ddlitab\tools\start-reader-preview.cmd`。也可在项目目录运行：

```powershell
cd D:\opt\ddlitab
node tools/start-reader-preview.mjs
```

启动器现在调用 `docker compose -f source/container/compose.reader.yaml up -d --no-build --wait`，两个容器均设置 `restart: unless-stopped`。可在 Docker Desktop 管理、查看日志及重启；关闭终端不影响服务，Docker Desktop 启动后容器会按重启策略恢复。重新构建镜像使用 `docker compose -f source/container/compose.reader.yaml up -d --build --wait`。

原 `tools/serve-reader-preview.mjs` 仅保留为历史本地调试入口，不要与 Docker 同时启动，否则端口冲突。原 Windows Node 服务已停止。迁移前备份为 `artifacts/reader-preview-before-docker-20261106.dump`（已验证归档目录含 reader_books），旧库 3 个账号、2 本书；新库核对仍为 3 个账号、2 本书。

`setup-reader-preview.mjs --create` 只用于创建全新独立预览，资源已存在时会拒绝执行，不要用它覆盖现有预览数据。测试账号和配置位于受限的 `runtime/reader-preview/`。

### 本地无法访问修复（2026-11-06）

新增 `tools/start-reader-preview.mjs` 和双击入口 `tools/start-reader-preview.cmd`。独立进程已在启动命令结束后继续响应；重复运行启动器返回 `alreadyRunning:true`，未新建第二个网页进程。真实 Chrome 验证首页 200、原版界面登录 200、桌面阅读卡片可见、书架接口与页面 200、两本已有书籍显示且刷新后保持，pageerror 为 0。测试未导入、移除或改写书籍；阅读 PG 启动时间未变，未修改旧 18149 或云端。最终报告：`artifacts/reader-preview-recovery-verified-20261106.json`。初次验证错等“书架已同步”（直达入口实际显示“已连接当前 DTab 账号”），失败报告保留，修正测试断言后通过，没有因此修改阅读产品代码。

## 当前：原版主题与游客模式验证（2026-11-06）

完整源码回归 **523/523 通过**，其中新增 6 项客户端测试覆盖游客路由、账号 CSRF、身份变更和界面组件复用。Chrome 已验证游客 EPUB/TXT 导入、本机保存、刷新续读、原版主题变化同步到打开中的 EPUB、登录不上传游客书籍、退出恢复游客书架，以及游客通过原版添加面板添加卡片、在原版弹窗阅读。当前浏览器验证入口为 `node tools/test-native-reader.mjs`（调用 `test-reader-native-guest.mjs`），只在临时浏览器上下文导入书籍，账号书架只读，不清理现有账号内容。证据汇总：`artifacts/reader-native-guest-result.json`；全量测试日志：`artifacts/reader-native-guest-regression.log`。

本轮只重建 `ddlitab-reader-web`；未迁移数据库、未改线上、未推送 Git。历史 iframe/独立配色版的验收记录与产物保留在下方，不再代表当前 UI。

## 历史：第一版验证记录

最终核心源码回归 **517/517 通过，0 失败、0 跳过**，结果和具体日志入口见 `artifacts/native-reader-regression-result.json`。新增 7 项阅读定向测试覆盖接口、格式、鉴权、正文解析和原版注册扩展；原有迁移、接口组装测试已按新增第 11 号迁移与依赖更新，而非跳过失败项。

真实浏览器验证由 `tools/test-native-reader.mjs` 执行，使用 Chrome、真实本地 API 和 PostgreSQL，不模拟成功响应。每次结果保存在独立 `artifacts/native-reader-browser-*/report.json`，失败记录和截图保留。测试使用本任务原创的 EPUB/TXT 文件；包括 UTF-8/GB18030、损坏 EPUB 和无害脚本探针。最新验收总结果以 `artifacts/native-reader-result.json` 为准。

本轮最终真实浏览器结果为 **12/12 通过，页面脚本错误 0**，报告 `artifacts/native-reader-browser-1793937604907/report.json`。实际验证了桌面卡片渲染及刷新保持、卡片点击自动续读、EPUB/TXT 导入、目录和位置恢复、重复导入、字号/主题、不同账号访问隔离、损坏文件拒绝与 EPUB 脚本禁用。早期 TXT 标题误判、静态/动态组件注册差异及测试等待条件的失败记录保留，修正后重新验证；没有把早期失败报告改写为成功。

最终原版导出和 Makers 源组装为 `artifacts/native-2331-reader-final-20261106`、`artifacts/native-reader-makers-final-20261106`；API 源组装为 `artifacts/native-reader-api-20261106`。逐文件校验见 `artifacts/native-reader-final-assembly-verification.json`。这些用于验证依赖闭包，**不是已经上线或完成云平台验收的生产包**；未混入现网图标镜像及私密配置。

## 仍未包含

没有覆盖全部复杂 EPUB（固定版式、特殊脚本交互、超大图片书等），移动端也未完成系统性验收。TXT 目录是标题规则识别，不保证所有小说格式都能完美分章。阅读进度采用当前账号最新保存的位置，不提供多端并发编辑冲突合并。书源、真实封面提取、移动端体验优化均不作为这次基础阅读器的隐含完成项。

上线前需要用户本地体验确认，再按项目规则执行正式备份、显式数据库迁移和发布。当前没有触碰原线上服务。
