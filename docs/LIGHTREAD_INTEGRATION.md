# 阅读组件（基于 LightRead）

## 当前：Workers 原生 AI

阅读对话和划词解读经同源 Workers `/ddli-ai/v1/status` 与 `/ddli-ai/v1/chat/completions` 接口，服务端用 `env.AI.run` 调用 `WORKERS_AI_MODEL` 指定的 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`；浏览器模型别名仍为 `ddli`。仅管理员可用，沿用会话、CSRF 和每账号额度；缺少绑定时报告 `AI_NOT_CONFIGURED`，不返回假回复。会话标识使用 `X-DDLI-Conversation-Id`。

Workers 配置的 `AI` 是远程绑定，本地 D1/R2 仍为模拟器；本地真实推理消耗 Cloudflare 账号预算，可能产生费用。Wrangler 需要该账号的授权或 token；Docker Compose 启动时须在宿主环境提供有 Workers AI 权限的 `CLOUDFLARE_API_TOKEN`，它会传入容器。不要提交 token。生产原生绑定不需要 `AI_GATEWAY_*` 或上游 API key。配置与本地推理不代表云端已部署；部署须另行授权。启动详情见 [LOCAL_RUN.md](LOCAL_RUN.md)。

以下记录为历史，涉及 Makers、VPS、PG、旧网关和历史验证的描述不代表当前 Workers 调用链或启动配置。


## 2026-11-09：移除页面署名提示

按要求移除天气详情中的 Open-Meteo 署名及阅读设置底部的作者、许可提示；许可原文件仍保留。阅读器构建和 12 项定向测试通过，Chrome 检查两处提示已消失。正式发布前仍须核对 Open-Meteo CC BY 4.0 的署名要求及 LightRead AGPL 的许可和对应源码提供要求，不能以移除界面提示替代履行许可。

本次正常重建的 Web 因当前源码缺少 `applications.mjs` 无法启动；本地改用保留的旧基础镜像并补入本次站点适配，页面可访问，但 Compose 健康检查未通过。未改数据库、未部署云端；完整恢复需补齐当前源码依赖并重新构建。

## 2026-11-09：设置页关于区调整

DDLI 阅读设置移除“关于”导航及对应区块，手机设置首页同步移除入口；独立 LightRead 保留原页面。阅读器来源、作者、上游源码和 AGPL 许可链接保留在设置页底部。天气数据署名从桌面“关于”移至天气详情，保留 Open-Meteo 链接。

本地构建及 12 项定向检查通过；Chrome 验证桌面和手机阅读设置、桌面关于页及天气署名链接。当前展示的是上游源码链接，尚未验证对外提供本项目修改版对应源码的途径；云端发布前需确认 AGPL 相关义务。

## 最新：额度统一放在用户面板（2026-11-09）

DDLI 组件内不再展示 AI 管理模块：阅读的桌面/手机设置中移除 AI 导航、服务状态、额度、测试连接及服务商/密钥配置；旧 `#/settings?page=ai` 回到有效设置界面，不显示空白 AI 页面。阅读对话、划词解读等实际功能入口保留，独立运行的上游 LightRead 仍保留自己的服务设置。

额度唯一展示入口为 **DDLI 首页左侧头像 → 个人信息 → AI 额度**，沿用原生用户面板和主题。显示服务端真实的剩余、已用、预留、总额度（token），不新增套餐、周期重置、价格或数据库表。当前仍仅管理员开放 AI；普通账号显示“AI 暂未开放”，游客不展示上一账号余额，不伪造零额度。

面板打开、手动刷新、窗口聚焦及同源组件用量通知时重新读取；不持久化余额。读取前后核对会话，账号变化/后续刷新/卸载会中止或丢弃旧结果。阅读调用完成后仅向宿主发送用量变更通知，不从组件传递余额、用户身份或结算金额。

验证：Vue 类型检查和 Web 构建通过；额度身份/刷新/卸载竞态 5 项、原生适配/注册/导出 4 项定向检查通过。真实浏览器验证桌面与 390px 手机设置无 AI 管理区块、无额度和密钥字段；用户面板读取真实的剩余 99959、已用 41、预留 0；切换身份时旧余额消失，普通账号拒绝展示私有额度，退出后不残留。仅更新本地 Docker Web，本轮没有模型调用、数据库迁移或云端发布。

证据：`artifacts/central-ai-quota-20261109.json`、`artifacts/central-ai-quota-user-panel-20261109.png`、`artifacts/central-ai-quota-reader-mobile-20261109.png`。下方“阅读设置页测试连接”的记录保留为历史验证，不再是当前入口。


## 最新：共享 AI 接口（2026-11-09）

本节覆盖下方历史记录中的“自带 AI 服务”说明。DDLI 内的阅读对话、划词解读改用共享接口；不新增独立聊天应用，不接支付或套餐。原版独立运行模式保留自己的服务配置。DDLI 仅保留旧配置数据，不读取其中的密钥发请求，也不回退上游试用通道。点睛自动批处理不在本轮开放范围。

### 边界与调用链

- 阅读只提交原有提示词、最近成功的对话和用户明确选中的文本；失败/中止轮次不进入下次上下文。Agent 不读取书库、不自动发送整本书，也不提供搜索、浏览器、Shell、图像或写入个人数据的工具。
- `GET /ddli-ai/v1/status`、`POST /ddli-ai/v1/chat/completions` 由 Makers Agent 承载；后者是受限 OpenAI-compatible 文本接口，浏览器模型别名固定为 `ddli`。服务端从 `context.env` 读取 Makers Models 配置，支持项目有权使用的 `@makers/*` 模型，不强制 BYOK。可用性、配额及正式使用条件以具体模型的平台说明为准。
- VPS 使用现有 Cookie/CSRF 会话并逐次核验管理员身份、会话归属和余额。普通账号 403，游客 401；未配置模型时管理员状态为 `enabled:false` / `AI_NOT_CONFIGURED`，不伪装可用。
- `/internal/ai/reserve`、`/internal/ai/settle` 仅接受 Agent 的服务签名，不进入普通 Makers 代理白名单。结算还有不向浏览器返回的单次凭据；不能由客户端填写用户、额度或实际 token 数。
- 会话 Cookie 改为 HttpOnly、SameSite=Strict 的根路径 Cookie（HTTPS 时 Secure），使独立 Agent 命名空间可复用身份。登录、有效会话刷新和退出同时清除旧 `/dtab` Cookie，不保留两份同名凭据。

### 用量与迁移

迁移 `013-ai-usage.sql` 增加 `ai_accounts`、`ai_conversations`、`ai_runs`。账本只记录账号、组件、会话/调用标识、请求摘要、模型、token 和状态，不保存提示词或书籍正文，也不是新的云端聊天历史。

初始管理员预算为 **100000 token 单位**，是固定技术额度，不是价格、月套餐或自动重置规则。输入/输出 token 相加计量，不声称等同模型费用；运行账号无权修改预算上限或删除账本。调用前按 UTF-8 请求大小加安全余量及最大输出预占，每账号同时一个生成；最多 32 条消息、24000 字符、64 KiB，请求最大输出 2048 token。

实际 token 仅采信模型返回的 usage；成功结算幂等，退出登录后仍可结算原调用。明确拒绝且未生成才释放；断流/取消后无法确认 usage 则记 `uncertain` 并保留预占。90 秒调用超时；崩溃遗留的 180 秒租约到期仅解除并发占位，不退回可能已消耗的额度，需核对供应方记录后由维护者处理。流结束、额度结算成功后才发送成功终止帧，不能把半段回复当作已完成。

### 本地配置

Docker Desktop 仍使用现有 Web + PG。Web 注入与线上相同的 Agent handler；内部结算是进程内能力，不增加浏览器可访问的内部 HTTP 路由。本地适配不等同 Makers 云环境验收。

在 **`runtime/reader-preview/ai.env`** 配置以下变量，然后重建/重建容器使环境生效；该文件由 Compose 可选加载，不提交源码：

```dotenv
AI_GATEWAY_API_KEY=<Makers Models 网关密钥>
AI_GATEWAY_BASE_URL=https://ai-gateway.edgeone.link/v1
AI_GATEWAY_MODEL=<Makers 提供的精确模型标识，可使用 @makers/*>
```

当前适配只接受 `ai-gateway.edgeone.link` 网关，不接受浏览器自定义上游。源码模板在 `source/webos/ddli-makers/ai.env.example`；Makers 组装产物提供 `.env.example`，另需配置 `DDLI_LITE_ORIGIN`、`DDLI_API_ORIGIN`、`DDLI_SERVICE_KEY`，数据库凭据仅留 VPS。没有自动拉取或修改云端环境变量。
`AI_GATEWAY_BASE_URL` 是基础地址，不是完整的 `/v1/chat/completions` 调用地址；程序会追加 `/chat/completions`。不要重复填写端点路径，也不要在 KEY 值前加 `Bearer `。

```powershell
node tools/build-lightread.mjs
node tools/test-shared-ai-postgres.mjs
node --test source/webos/ddli-lite/tests/ai-gateway.test.mjs source/webos/ddli-lite/tests/ai-handler.test.mjs source/webos/ddli-lite/tests/auth-cookie.test.mjs
docker compose -f source/container/compose.reader.yaml up -d --no-build --no-deps --force-recreate --wait web
```

PG 验证脚本仅新建并销毁 tmpfs 隔离容器，不读取现有账号配置。现有本地库已显式应用迁移 013，重放无新增迁移，16 张原业务表内容摘要不变；迁移前备份在 `runtime/reader-preview/backups/`，证据为 `artifacts/shared-ai-postgres-20261109.json`。

Makers 组装新增 `--lightread <artifacts/lightread-web>`，同时带上阅读静态资源、两个 Agent 入口和网关环境模板。省略该参数时 manifest 明确标记未包含阅读构建；`--local-check` 产物仍禁止云执行。当前 Docker 基底 `ddlitab-history2331-web:local` 缺失，不能把旧文档中的 Compose 全量 `--build` 当作已通过；本轮使用现有本地镜像增量构建，仅重启 Web，未重启 DB、未部署云端。

初次本地验收已验证管理员额度状态、普通账号/游客拒绝、密钥输入隐藏及配置缺失提示。当时未配置网关，模型协议使用明确隔离的确定性 fixture；不把这些结果当作真实模型请求或云端验收。

定向后端/会话/组装检查通过，隔离 PG18 验证了并发预占、额度不足、跨账号会话拒绝、退出后的结算、重复结算、租约保留和真实 HMAC HTTP 边界。真实浏览器还以明确标记的模型协议 fixture 验证了完整终止帧成功、断流失败、结算错误失败，未把这些当作模型联调。证据：`artifacts/shared-ai-browser-20261109.json`、`artifacts/shared-ai-settings-20261109.png`。

官方 CLI 1.6.40 的 Agent 扫描器会跳过纯重导出入口，生成器已改为显式 `onRequestGet` / `onRequestPost`。官方 dev build 确认两个路由，`edgeone makers dev` 在 8088 展示了原首页并命中两个 Agent handler；未配置运行变量时均明确返回 503，而非 404 或假回复。仅复用既有 DDLI 项目的本地 link 元数据，关闭环境/网关同步，无部署；预览和构建进程已停止，Docker Web/PG 保留。证据：`artifacts/shared-ai-makers-20261109.json`。这不代替正式 Makers + VPS HTTPS 验收。

配置后的真实模型验证：已移除误加的 `@makers/*` 禁用规则，使用用户配置的 `@makers/hy3` 从阅读设置页发起真实 SSE 请求，约 2147 毫秒返回 `OK`。发现并修正本地 env 将完整 `/v1/chat/completions` 端点误填为基础地址的问题，仅将 BASE_URL 改为 `/v1`，保留密钥和模型。首次错误路径请求未扣额度；修正后已用 41、剩余 99959、预占 0。网关定向测试 11 项通过；本地 Web 已加载配置，无云端部署。证据：`artifacts/shared-ai-makers-live-20261109.json`。本地真实模型成功不等同正式 Makers + VPS HTTPS 上线验收。


## 最新：组件化收尾（2026-11-07）

对外名称统一为 **阅读**：桌面卡片、窗口内应用名、页面标题和 PWA 一致。保留 `/lightread/` 路径、PWA id/scope、原 IndexedDB 与旧入口，避免更新造成书库或已安装入口丢失；原作者、源码链接和许可证保留。手机使用原版响应式 Web/PWA，不新增 `src/mobile` 原生 App 构建。

### 本轮调整

- 保留书架、正文、目录、排版和阅读模式；PC 原生弹窗与主题继续沿用 DDLI，手机全页。原 CSS 和 Vue 样式块未改。
- 桌面/手机显示 DDLI 身份和真实保存范围；操作称为“刷新书架”，不再显示未接通的 WebDAV、自动同步、设置同步、密钥同步。界面主题跟随宿主，正文纸张配色仍可选。
- 停用嵌入模式的上游更新检查、安装包/社区入口、设备互传及自动统计。AI 保留自带服务配置，移除并阻止上游内置试用，不宣称已接 DDLI 模型服务。
- `storageLocation` 区分本机/账号，`noSync` 仅指主动私密。新导入的本机格式不自动标为私密；已有私密标记不擅自清除。隐藏账号书籍尚不支持的私密转换操作；本机取消私密不会自动上传。转 EPUB 保留原保存位置和私密选择。
- OKF 与旧 JSON 藏书包保留私密标记。账号下恢复前使用原版弹窗选“本机/当前账号”，默认本机，私密始终不上传；不支持云保存的格式仍在本机，重复恢复不重复入库。中断时报告已恢复数量，保留已恢复书籍。
- 外部服务连接配置按账号/游客隔离，字号和语言继续作为设备偏好。历史未归属配置保留在本机 `ddli-reading-unassigned-connections-v1`，不自动分给任何账号，需在对应身份重新填写；这不是浏览器端密钥保险库。

没有新增后台、服务器、数据库表或同步引擎。**账号云保存仍仅覆盖 EPUB/TXT 原文件、元数据及阅读位置；其他格式、笔记、书单、自定义封面与排版设置不是全量云同步。** 游客离线可用；账号离线和实体手机安装未验收。PDF 大型引擎保留原缓存策略，本轮不报告包体/首屏流量改善。

### 验收

最终汇总 `artifacts/reading-component-result-20261107.json`：后端回归 531 项、配置/会话测试 11 项、新组件浏览器检查 14 项、真实账号流程 11 项、原版主题/手机集成 9 项通过。新组件检查使用隔离浏览器和模拟账号 API；真实账号测试只用本地测试账号创建唯一标识书籍并清理。原 3 账号/2 本书摘要不变，DB 未重启；593 个 iTab 文件不变，101 个宿主源码与容器一致。LightRead 82 个 Vue/CSS 文件中 6 个模板/入口有集成改动，CSS 与样式块未变，不声称全部 UI 逐字节未改。

```powershell
node --test tools/test-reading-settings.mjs tools/test-lightread-session.mjs
node tools/test-reading-component.mjs
node tools/test-lightread-account.mjs
node tools/test-lightread-integration.mjs
```

以下保留前阶段实现与验收；旧名称和行为描述与本节冲突时以本节为准。

## 范围

2026-11-06，按用户提供的作者二开授权接入。保留上游版权与 LICENSE，不在本次任务判断其他授权范围。

固定版本：`yzfly/LightRead`，tag `v2.7.1`，commit `3f47e05806e5266c8cb3dfc7c5d775a41354b69b`。完整只读参考在 `artifacts/lightread-upstream-v2.7.1`；用于 Web 构建的原版源码在 `source/apps/lightread`，来源记录 `UPSTREAM.json`。保留原版书架、正文、目录与工具栏。除启动、构建、存储适配外，设置页 AccountCard 增加 DDLI 身份分支，复用原控件和 CSS；没有重新绘制阅读界面。

## 入口

- DDLI 桌面：`http://127.0.0.1:18139/`，现有“阅读”卡片进入轻阅。
- LightRead 原版 PWA：`http://127.0.0.1:18139/lightread/`。
- 旧阅读器保留：`http://127.0.0.1:18139/app.html?component=readerLegacy`。

PC 通过原版 `d-dialog` 承载同源 LightRead Web 子应用。标题栏占用的高度按原生窗口实测尺寸预留，避免覆盖轻阅顶部控件。手机宽度不超过 720px 时直接导航到完整 PWA，不套桌面弹窗。原版 `app.html?component=reader` 独立入口同样接入轻阅。

## 主题

从当前 DDLI 原生窗口读取浅色/深色、主题色、表面色、文字色、边框与圆角，映射到轻阅已有语义变量。LightRead 原有控件、布局、字号阶梯和交互不重写。默认阅读主题 `auto` 继续使用原版随外观变化的逻辑；读者主动选择纸张等正文配色仍由原版管理。

桌面卡片只显示“阅读”、最近书名和进度。游客摘要来自本机书架，登录后读取当前 DDLI 账号最近阅读；摘要按账号隔离，不再共用一个全局缓存。弹窗关闭使用原组件 beforeClose 回调，等待轻阅退出阅读页和当前保存完成，再销毁 iframe。

## 数据边界

**已接通现有 DDLI 账号书架。** 登录后 EPUB/TXT 通过原书籍 API 保存到 `itab_lite.reader_books`，同账号可在另一浏览器读取文件并续读。原账号书籍复用原记录，不重新上传、不迁移数据库。轻阅位置和元数据保存到现有 JSONB 的 `progress.lightread`，不覆盖旧阅读器的字符位置/CFI；旧 readerLegacy 保存也保留轻阅字段。

未登录继续使用原版 IndexedDB `lightread`；登录不会上传或合并游客书籍，退出后恢复本机书架。账号侧的本机缓存、封面、笔记、书单、阅读统计使用按 userId 分开的 IndexedDB，避免切换账号串库。原 `ddli-reader-guest-v1` 与旧入口均保留，不自动搬迁。

当前账号跨浏览器保存覆盖 EPUB/TXT 的原文件、书名/作者、阅读位置等元数据；**其他格式、笔记、书单、封面与阅读设置仍保存在本机，不承诺全部功能云同步**。登录后导入其他格式仍可本机使用，会显示本地保存提示；单本 15 MiB、每账号 50 本/150 MiB 的原有服务器限制不变。游客 PWA 断网重载已验证；账号模式需要联网校验身份，尚未实现离线账号编辑合并。

清除站点数据会删除游客书籍和本机附加数据，不会删除服务器中的账号书籍。

匿名使用统计继续关闭；账号请求复用同源 HttpOnly 会话和现有 CSRF，不向轻阅上游提供 DDLI 凭据。设置页使用 DDLI 身份，取消嵌入场景下的第二套邮箱登录。宿主模式的同步操作执行本站保存/刷新，不调用上游账号同步；原版其他可选联网功能未全部配置或验收。

## 本地运行与构建

现有 Docker Desktop `ddlitab-reader-web` 提供 `/lightread/` 静态资源，构建产物 `artifacts/lightread-web` 只读挂载到 `/run/ddli/lightread`。没有新增常驻服务；数据库不需迁移或重启。

```powershell
cd D:\opt\ddlitab
node tools/build-lightread.mjs
docker compose -f source/container/compose.reader.yaml up -d --build --no-deps --wait web
node tools/test-lightread-integration.mjs
```

PWA manifest、Service Worker 和离线缓存限定在 `/lightread/`，不能接管 DDLI 首页。manifest 使用 `fullscreen`，保留 `standalone` 回退。浏览器直接打开是全页应用；手机安装后的显示模式由浏览器/系统支持决定。当前本地绑定 127.0.0.1，未为手机真机开放局域网或 HTTPS；真机安装需另行验证。

## 首次原版接入的历史验证

原版 UI 与 iTab 字节校验：`artifacts/lightread-upstream-ui-verification.json`。
本轮最终浏览器报告和测试汇总以 `artifacts/lightread-integration-result.json` 为准。早期尺寸参数、标题栏遮挡等失败结果保留在各次 `artifacts/lightread-integration-*/report.json`，不改写为通过。

最终本地验收：源码回归 **528/528**；PC/手机 Chromium 浏览器集成 **9/9**；页面脚本错误 **0**。实际验证了原版 TXT/EPUB、目录操作、关闭重开续读、宿主深浅色/主题色/圆角映射、390×844 手机全页模式、刷新持久化和 Service Worker 范围。另行断网重载 EPUB 通过，旧 readerLegacy 页面可访问。手机为触屏仿真，不是实体手机安装验收。

原版 LightRead 的 **82 个 Vue/CSS 文件**和 **593 个 iTab 原文件**逐文件校验未变；运行容器中的桥接源码与工作区一致。数据库仍为原 3 账号/2 本书，内容摘要及 DB 启动时间与本轮开始前一致。两个容器均 healthy。

## 本轮账号与窗口融合验证（2026-11-06）

- 完整后端回归 531/531 通过；会话适配定向测试 6/6 通过。
- 新增真实浏览器账号流程 11/11：游客导入、同窗口登录切库、TXT 账号保存、另一全新手机浏览器续读、原版账号卡、快速关闭弹窗保存、桌面摘要、EPUB 账号阅读、其他账号拒绝访问、退出恢复游客书库、游客离线重载。
- 原版界面集成再验 9/9：PC 原生窗口、深浅色/主题色/圆角、TXT/EPUB、重开续读、PWA scope、390×844 手机全页及刷新。两组页面脚本错误均为 0；不代表实体手机安装已验收。
- 此轮修复了直接书籍链接未加载书架状态、保存任务登记晚于会话校验，以及原生弹窗先销毁内容再更新 modelValue 的关闭时序；使用原 beforeClose 接口解决，未修改原版弹窗文件。
- LightRead 82 个 Vue/CSS 文件中仅 `components/settings/AccountCard.vue` 有身份分支改动，其他 81 个一致；593 份 iTab 原始文件完全未动。
- 测试只新增带唯一标识的原创书籍，测试后已删除；原 3 账号、2 本书的内容摘要和 DB 启动时间与开始前一致。Web/DB 均 healthy，运行源码与工作区一致。

最终汇总：`artifacts/lightread-account-result.json`。账号浏览器报告：`artifacts/lightread-account-1793973516116/report.json`；原版界面报告：`artifacts/lightread-integration-1793973612793/report.json`；回归：`artifacts/lightread-account-regression-final.json`；数据与版本：`artifacts/lightread-account-preservation.json`。早期失败报告保留，不改写结果。

复验：`node tools/test-lightread-account.mjs`（只操作本地测试账号中带本轮唯一标识的书籍并清理）、`node --test tools/test-lightread-session.mjs`。

本次只更新本地阅读 Web 服务，没有发布到 `web.ddli.cn`，没有推送 Git 或更新 main。
