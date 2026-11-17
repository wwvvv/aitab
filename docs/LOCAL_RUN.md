# 本地运行与验收：18149 统一站

界面新增或修改请遵循 [AiTab 界面设计契约](DESIGN_CONTRACT.md)：先以应用中心为样板，其他模块随实际修改逐步采用；其中列明现有令牌作用域、素材许可与真实浏览器验收要求。

## 用户设置

- 设置移除左侧重复的“登录/注册”按钮，保留“个人信息”入口；未登录时在个人信息页登录。已登录可编辑昵称、修改密码、使用备份/恢复，查看共享积分钱包、权益、订单、AI消费明细和流水。改密先保存恢复点，成功后所有设备须重新登录；用户名不支持修改。
- 同步按 [GoTab 固定版本行为研究](GOTAB_SYNC_RESEARCH.md) 落地：云端较新时自动采用云端；其余差异显示本机、云端、合并选择，合并可选冲突优先方；409 必须重新选择。其他账号缓存不能上传。
- `/dtab/sync` 使用时间戳、内容哈希和模块哈希执行条件读取及模块增量保存，后台焦点、联网和定时检查变化。服务端 CAS 与恢复点在同一事务内提交；便签保留 notesV2 增量协议。云端保留10个恢复点，本机保留当前及最近20个节点；本机恢复会同步至云端。只有合并路径保留登录前副本，云端直接采用不额外备份，与研究版本一致。
- PostgreSQL 新环境需应用 `021-sync.sql` 与运行角色权限；旧数据库不在请求中自动迁移。本次运行目标为本地 Workers/D1，不迁移旧 PG 业务数据库。浏览器多存储不具备原子回滚；中途故障仍由账号隔离的恢复保护阻止继续写入。
- 应用收费已按[积分钱包方案](APP_BILLING_DESIGN.md)实现本地前后台：10积分＝1元、六位积分精度，应用订阅/次数包、AI冻结与实际用量结算。收款渠道未选定，充值订单不能由浏览器确认到账；未部署云端，未改现有免费功能。PG新增 `022-billing.sql`，仅在独立测试库验证，未迁移旧业务库。
- 设置页面文案仅保留必要标签、状态及风险说明；设计依据见设计契约，不在前端展示。
- 本地页面验收：明暗两种主题下，1440、768、390px 窗口均无设置内容横向溢出；手机使用分类选择器，主题色触控项为 44px。方向键、Home/End 同步移动焦点和当前分类；两类重置取消后，本机桌面配置未变，关闭设置回到原入口。
- 适配器、账号、重置、组件入口、注册及恢复点相关定向回归通过。保留原版资源，未部署云端。
- 2026-11-16 本地真实浏览器复验：取消登录不写入云端；选云端后再加载；昵称持久化；登录前副本按账号导出；改密保存恢复点后撤销本人会话，其他账号不受影响；选本机覆盖桌面/便签/待办；409 后重选恢复默认云端选项。个人信息页桌面明暗主题和手机暗色均无横向溢出，截图位于 `artifacts/account-sync-proof/`。
- 应用中心新增下班倒计时会先调用原版配置标准化函数，再复制到桌面，补齐白底、文字颜色及工作时间等默认配置；已有桌面配置不重写。`node tools/verify-countdown-default.mjs` 使用独立访客浏览器实际新增，断言保存配置与渲染白底（无背景图片）；截图为 `artifacts/account-sync-proof/countdown-default.png`。
- 完整同步迁移验收：51项定向回归通过；本地真实 Workers/D1 验证条件拉取、过期版本409、浏览器登录自动采用较新云端、保存到云端、焦点触发自动拉取、本机历史恢复后同步至云端、两步合并优先版本选择。浏览器未捕获脚本错误，临时账号已删除。截图位于 `artifacts/sync-proof/`。PG 本轮为协议/事务单元验证，未操作旧 PG 数据库；未部署云端。
- 钱包验证：D1/AI/HTTP/前端定向回归首次46/48通过；修复PG金额常量拼写、移除文案绑定断言后，相关两文件7项复验全通过。独立PG18账本、历史补偿及会话/CAS组合11项通过。通用PG运行器另暴露旧认证契约4个叶子用例失败（cookie路径、随后会话/退出、注册响应约定），不计为本次账本通过；新计费测试的固定token冲突已改为独立随机token并复验。阅读器类型检查与构建、管理端构建和目录检查通过。
- 本地管理端最新产物需明确传入：`AITAB_ADMIN_ASSETS=artifacts/admin-build-20261114221150/apps/web-antd/dist node tools/build-workers.mjs`；默认 `artifacts/admin-workers` 仍为先前产物，不能把仅构建staging视为已更新运行界面。
- 本地真实页面/API验收：手机与桌面钱包、应用中心确认兑换、扣除积分、未使用次数退款及幂等重放、订阅续期增加30天、未生效续订退款、已生效订阅自动退款返回409、后台按积分编辑商品并保存新版本均通过。修复后台查询期间切换分类导致错配行数据的问题；文案精简为必要价格、状态与确认。证据位于 `artifacts/billing-proof/`。两个验收商品已下架，测试余额已冲回零，测试账号已禁用；账本审计不删除。

## 应用图标与封面

- 32 个默认应用图标由 omp 内置 GPT Image 生成，实际模型为 `openai-codex/gpt-image-2-codex`，使用已登录的 ChatGPT 订阅；不依赖单独的 OpenAI API key。参考 Apple Design Resources 的图标原则，但不是 Apple 官方素材或原生 `.icon` 包。
- 原稿、组件映射与独立视觉审查保存在 `artifacts/app-icon-atlases/`；八张 1254px 四宫格各裁出 627px 原稿，源包输出 1024px PNG，运行资源为 512px WebP。来源尺寸如实记录在 `artifacts/native-icons/manifest.json`；PNG 放大不代表额外细节，SVG 只是光栅源容器，不是可编辑矢量。
- 打包命令为 `node tools/build-native-icons.mjs`；独立审查接受后运行 `node tools/build-native-icons.mjs --verify-only`。通用源包、圆角预览与 64px 联系表均在 `artifacts/native-icons/`；旧手绘产物保留在 `artifacts/native-icons-before-gpt-*`，没有当作本轮生图结果使用。
- 默认图标统一使用同源 `/__ddli/app-icons/<component>.webp`，只替换已知旧默认地址，保留管理员自定义图标。无专用桌面布局的应用按容器自适应显示图标；已有日历、天气等较大组件保留原布局，mini／1×1 使用新图标。
- 应用中心、桌面 App Center 卡片与应用编辑器依次采用：显式真实预览图 → GPT Image 产品 UI 海报 → 图标主色渐变。图片失败状态按 URL 记录；不将海报写入应用截图／媒体字段。后台“预览图片地址”未编辑时保留原值。封面不会替换原生桌面布局。
- 本地更新先构建后台，再运行 `node tools/build-workers.mjs`；后者在宿主机装配图标，容器直接读取生成的静态资源，不在启动时运行生图或图标打包工具。云端部署仍需单独确认。
- 验收：32 个图标源包校验通过，32 个运行时 WebP 均由实际浏览器成功解码为 512×512；15 项定向回归通过。浏览器检查应用中心渐变、后台随图标取色，以及真实截图优先显示；试验预览未保存，临时图片服务已关闭，截图已移出公开资源目录。
- 浏览器发现并修复 Vue 属性透传覆盖默认图标的问题：相册、阅读、App Center 显式声明 `data`；通用桌面包装器绑定组件标识，不依赖个人桌面数据恰好携带 `component`。相册实际显示 60×60 新图标；自动化渲染覆盖大尺寸图标与保留专用布局。未声称逐个打开全部应用功能，也未部署云端。
- 原生布局修复：异步注册适配器返回带 `__esModule` 标记的模块，让原版 Vue `defineAsyncComponent` 正确解包 `default`，避免布局预览已解析却挂载成空对象。回归使用原版实际 Vue 加载器，覆盖纯图标及天气、日历、时钟、备忘录、壁纸专用布局；壁纸的大尺寸背景和版权布局恢复为原生组件，小尺寸仍用新图标。
- 布局复验：实际应用中心显示壁纸 2×2 原图及版权信息，日历 2×2／2×4 原生月历与 1×1 新图标均可切换；独立访客浏览器实际右键切换桌面日历 1×1→2×2，图标及原生日期内容随尺寸恢复。验收使用隔离上下文并已关闭，没有修改原账号桌面。
- 最新封面方向为 Apple 产品宣传页式 UI 功能主视觉，不采用放大图标或真实室内摄影。32 张概念海报突出书架、阅读进度、相册、计时、天气等核心功能，无额外宣传说明；它们是生成的功能示意，不是应用精确截图。原稿与被否定的探索方向分别保存在 `artifacts/native-covers/sources/` 和 `rejected/`，来源、组件映射、尺寸与 SHA-256 在 `sources.json`／`manifest.json`。
- `node tools/build-native-covers.mjs` 将八张 1536×1024 原稿逐象限分离，等比缩小完整内容并延伸左侧留白，输出 768×432 WebP。`build-workers.mjs` 校验全部 32 个封面的清单、实际尺寸与摘要，发布 `/__ddli/app-covers/<component>.webp`；缺失时构建明确失败，不以临时图代替。旧手写 SVG 插画库已移除。
- 海报验收：25 项定向回归通过；浏览器实际解码全部 32 张 768×432 封面，并查看应用中心推荐卡片、详情及后台编辑器。后台使用完整 16:9 预览，详情按原比例显示；错误预览地址回退到海报，试验输入已取消、未保存。原生阅读布局仍单独显示，未被海报替代。本地服务已重启并通过健康检查，未部署云端。

- 本轮原版前端验收：实际编译 `MasonryRoot/StableWall/Photo/Header`、`PhotoViewer/ProgressiveImage/GalleryThumbnail`；相册页保留原版堆叠封面变换与弹簧动效，另接 AiTab 管理动作。构建来源及 SHA-256 见 `artifacts/memora-web/provenance.json`。这不是 Go 服务、地图、公开分享或全部原版管理后台的完整移植。
- 12 项现存定向回归通过，覆盖视口事件、会话门控、同源窗口消息和图库适配。真实浏览器完成弹窗登录后原地进入、三张 Discord 图片上传、原版瀑布流和 Swiper 原图预览、键盘切换、相册分组／收藏、照片改名／搜索、删除相册保留三张照片及批量删除；三个媒体地址随后均为 404。临时账号已删除、存储渠道已恢复，验收记录与截图在 `artifacts/memora-acceptance/`。
## 统一移动窗口与登录开屏

- 公共 `d-dialog` 在窄屏手机使用可视视口全屏，触屏横屏同样适用；同步 `visualViewport` 尺寸及偏移，禁用窗口拖拽／缩放，保留关闭按钮。独立 `app.html` 保留其全屏入口。实际检查 App Center、无限相册在 390×844 为 `(0,0,390,844)`，触屏横屏为 `(0,0,844,390)`；访客备忘录正常打开且无横向溢出。并非声称逐个操作验收全部 32 个应用。
- 需 AiTab 登录的应用在业务组件挂载前显示应用图标、应用名及“登录”按钮；调用现有登录弹窗，cookie 会话验证成功后原地进入。取消不进入业务；账号失效时卸载业务并回开屏，切换账号重新挂载。目录标记为不需登录的阅读、备忘录等保留访客功能，第三方网站自身登录不替换成 AiTab 登录。
- 当前目录明确需登录的是无限相册；旧 PDF 工具保留受保护策略。共用门控覆盖原生窗口和独立入口，未给免费应用增加登录要求；旧桌面缺少名称时从目录补齐，避免只显示“应用”。
- 开屏背景、文字、按钮与强调色直接使用当前 `--el-*` 主题变量，不固定浅蓝配色。真实浏览器在系统跟随模式下切换亮／暗，开屏同步；无 GPT Image 调用或生成素材，使用现有应用图标。登录弹窗标题改为 AiTab，过期的“隐私政策尚未发布”提示替换为现有 `/privacy` 链接。


**最新：网站基本设置已实现并通过本地验证，待用户体验。** 入口：[网站设置](http://127.0.0.1:18149/admin/#/settings)。支持名称、图标地址、简介、帮助／联系链接，保留注册开关；保存后刷新前台生效，不改个人桌面。说明见`D:\opt\ddlitab\docs\SITE_SETTINGS.md`。当前008迁移已执行，日常启动不重复执行迁移；仅本地，不推送部署。

**公共网站库最新增量：已实现并本地验证，待用户体验确认。** 后台现新增第四栏[公共网站库](http://127.0.0.1:18149/admin/#/websites)，使用方法见`D:\opt\ddlitab\docs\PUBLIC_WEBSITES.md`。仍只运行18149，不推送、不部署。以下第一版通过记录是增量前基线，不自动覆盖新代码。

原版4420个普通网站已一次性迁入并上架，后台分类支持多选；8个内部入口按用户决定暂不迁入，原3条测试记录保留下架。迁入及备份验证记录见`D:\opt\ddlitab\docs\WEBSITE_IMPORT.md`，日常启动命令不变，不手工重复执行006/007迁移。

**18149第一版已由用户于2026-11-02自行验收并明确确认通过；18148保留不动。未推送、未更新main、未部署，后续仍需另行明确批准。**

唯一工作目录：`D:\opt\ddlitab`。原版 iTab 2.3.31 文件保留，界面不重画。

**2026-11-02最新：按用户批准从07:48归档恢复的新测试环境。** 当前18149及其备份healthy，PG18运行；新PG/新卷/新库，不是找回原Docker资源。账号文件未改。当前引擎未重建18148网页/备份，原数据盘未删除。恢复前的离线退出阻止和补传已有证据，新站正常退出/重登也已复验；08点新增测试便签不在07:48归档，当前不补写该记录。

## 打开页面

- 用户桌面：[18149 桌面](http://127.0.0.1:18149/)
- Vben 管理：[18149 后台](http://127.0.0.1:18149/admin/)
- 当前临时账号是 historyadmin（管理员）、historyfriend（普通用户）。凭据只在本机 `D:\opt\ddlitab\runtime\history2331\accounts.json`，不要发到聊天或复制进源码。
- demo、demo2是用户自行创建的测试账号，其新密码未由代理收集或加入上述账号文件。
- historyfriend 已经恢复正常；停用前的旧会话不会复活，需要重新登录。

## 启动 18149

先打开 Docker Desktop，然后在 PowerShell 执行：

```powershell
Set-Location D:\opt\ddlitab
node tools/start-history-docker.mjs
node tools/start-history-backup.mjs
```

第一个命令会在本项目共享PG已停止时先启动它，等数据库可连接后再启动18149；PG已运行则不重启。第二个命令管理18149备份容器。不迁移数据、不更换账号、不启动或停止18148网页。

**共享PG随18149启动的逻辑已经实现并实际跑通。** 只启动现有项目PG，沿用原数据卷，不创建替代数据库，不更改Docker自动启动策略。2026-11-02从Docker未运行、PG和两站网页均停止的状态恢复；18149恢复，18148网页未被启动。这是恢复前的启动记录。之后当前引擎的原资源不可见，经用户批准已重建PG和18149并恢复07:48归档；当前只运行18149备份，不重建18148备份。

可单独运行只读自检：

```powershell
node tools/check-history-startup.mjs
```

它只检查当前PG连接和必要表结构，不启动、停止或重建容器，也不改业务数据；PG停止时，这个诊断命令会报未运行，实际启动请用start-history-docker.mjs。实际启动证据见D:\opt\ddlitab\artifacts\itab-2.3.31\history-startup-actual.json；启动后、登录前12张表与上次手动归档摘要完全一致，两个后台修复文件与运行容器一致。

## 只停止 18149

```powershell
Set-Location D:\opt\ddlitab
node tools/stop-history-docker.mjs
```

先停 18149 备份，再停 18149 网页；容器、归档和数据卷都保留。共享 PG、18148 网页和 18148 备份不停止。重新启动仍用上面的两个 history 启动命令。

不要执行旧站的 `start-docker.mjs`、`stop-docker.mjs`，不要执行 `down -v`、`volume prune` 或删除数据库。

## 查看当前状态

```powershell
docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' ddlitab-history2331-web
docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' ddlitab-history2331-backup
docker logs ddlitab-history2331-backup --tail 10
```

18149 网页和备份应为 running/healthy。当前共3个项目容器：这两者及PG；不是原来5个容器都存在。PG 目前没有 Docker healthcheck，不能把它的 running 写成 healthy。网页只发布在 127.0.0.1:18149，PG 在 127.0.0.1:15439，不开放公网。

当前两容器停止/启动、原会话仍有效、十张稳定业务表一致已有实际证据：`D:\opt\ddlitab\artifacts\itab-2.3.31\history-lifecycle.json`。另见上述history-startup-actual.json：本次确实从Docker未运行状态恢复了共享PG及18149；不是主动关闭Docker或模拟整机断电的测试。

## 备份与恢复

- 定时归档：`D:\opt\ddlitab\runtime\history2331\scheduled-backups`。启动备份容器时做一次，成功后每 24 小时再做；失败 5 分钟后重试。不自动删除旧归档。
- 手工验收归档：`D:\opt\ddlitab\runtime\history2331\backups`。归档含账号数据，只留本机，不提交或公开。
- `.dump` 才是完成归档，`.part` 不是成功备份。电脑/Docker 关闭时不运行备份。
- 最新十二表真实恢复证据：`D:\opt\ddlitab\artifacts\itab-2.3.31\history-backup-restore.json`。只恢复到全新校验库，源库没有被覆盖。
- 角色、所有权和 ACL 灾难重建不在已通过范围；完整 24 小时周期仍未观察。

不要盲目重跑旧场景校验脚本。备份早于后续编辑时，不能要求它与当前数据相等，更不能回写源库或删除断言来让检查变绿。

## 只读核对原包及运行资源

```powershell
Set-Location D:\opt\ddlitab
node tools/verify-live-assets.mjs --history
node tools/check-layout.mjs
```

前者严格核对 593 个原包文件与 599 个公开资源，不读取密码、不改数据库、不重启服务。报告：`D:\opt\ddlitab\artifacts\itab-2.3.31\live-assets-history.json`。

## 下一步验收

手工步骤见 `D:\opt\ddlitab\docs\MANUAL_ACCEPTANCE.md`，当前状态见 `D:\opt\ddlitab\docs\FIRST_EDITION_STATUS.md`。新用户名、新密码及提交由用户亲自操作；不发到聊天。双独立浏览器不是同一浏览器的两个页签。

PDF 组件按用户最新决定暂缓；已有代码、入口和历史证据保留，不把未完成能力算通过。当前也不推送、不合并 main、不部署；以后仍需单独明确批准。

旧运行说明完整副本保留在 `D:\opt\ddlitab\docs\LOCAL_RUN_BEFORE_18149_20261101.md`，仅作历史参考，不能照旧命令操作当前验收站。


## 本次归档恢复的记录

恢复报告：D:\opt\ddlitab\artifacts\itab-2.3.31\history-recovery-current.json；新站页面：history-recovery-browser.json；新站最新90215字节归档的12表真实恢复：history-backup-restore.json。旧私密配置保存在D:\opt\ddlitab\runtime\history2331\recovery-1793589150352_5e9589\，原归档及账号文件未动。

tools/recover-history-docker.mjs是本次明确批准的一次性恢复脚本，现有目标存在时会拒绝；日常启停只用上面的start/stop-history命令，不重复运行恢复脚本。旧场景脚本绑定旧数据库/历史快照，不直接重跑来凑通过。

当前新环境的3容器停启及数据/原会话保留也已实际通过，见D:\opt\ddlitab\artifacts\itab-2.3.31\history-recovery-restart.json。stop-history-docker.mjs已兼容当前未重建18148的恢复模式；日常该命令仍只停18149网页/备份，不停PG或18148。
