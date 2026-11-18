# AiTab 本地运行

> 本地测试默认使用 Docker Desktop。当前桌面：**http://127.0.0.1:18187/**；后台：`/admin/`。18188 宿主机预览已停止，不再作为默认环境。

## 界面版本：1.2.33（隔离验收中，默认仍为 1.2.32）

- 自有版本从 1.2.31 起，与原版 2.3.31 分开；关于页只显示当前版本，不再放版本记录或占位免责声明。来源为 `source/webos/ddli-lite/src/product-version.mjs`，构建记录和反馈也使用该版本。天气来源及许可集中在隐私页。
- 同步选择合为一窗：保留本机/云端时间，差异按需展开，合并优先级直接选择；不按两端时间自动决定冲突内容。合并前的本机副本、单边删除可能重现、直接覆盖不留副本、导出与取消均保留。
- 手机页边距收窄，≤600px 时尽量保持左右 16px，不改保存坐标；≤900px 隐藏一言。页点横向热区为 28px、高 44px，保留触摸、键盘及原版分页组件。设置关闭图标居中，热区为 44px。
- 关于页“产品反馈”复用原版窗口。无需登录，联系方式必填；填写图形中的五位字母后提交，点击图片可更换。验证码错误只刷新图片，不清空正文或联系方式。后台 `/admin/#/feedback` 仍要求管理员登录。
- 图形验证码由本站使用 [trek-captcha 0.4.0](https://github.com/trekjs/captcha)（MIT）生成，服务端校验答案及五分钟有效期，绑定独立会话 Cookie；对应凭证只能用于一条反馈，相同请求重试不重复写入。旧滑块已移除；图形验证码并非强抗机器人服务，也不等同于拼图验证码。
- 快捷按钮是原版侧边栏的子组件，跟随侧边栏隐藏和重新挂载；极简模式可点桌面时间返回组件模式，也可经桌面右键“设置 → 布局 → 组件”返回。设置独立卡片及操作按钮之间留 12px，窄屏可换行。
- 实测记录见 UX_AUDIT.md 第二十五批；前端文案规则及上一批备份见第二十四批。


## Docker Desktop 默认环境（2026-11-17）

已有环境启动／重建：

```powershell
docker compose -f source/container/compose.workers.yaml -f runtime/workers/compose.port.yaml up -d --build --wait web
```

- 已重建 `aitab-workers-local` 和最新后台资源，健康检查通过；桌面、后台入口均返回 200。浏览器完成登录、待办新增／完成、数据库保存及刷新保留。截图工具仍超时，未取得有效截图；未据此宣称所有卡顿已解决。
- 数据继续使用 `runtime/workers/`，重建前已备份至 `runtime/workers-before-docker-20261117132526.tar`；未清空数据库、删除卷或重置账号。18188 使用的隔离数据仍在 `runtime/ux-audit/`，没有自动合并到 Docker 数据库。
- 用户选择本地默认关闭远程 AI：已移除本地 `AI` 绑定，新建本地配置也不再复制远程绑定；无需远程凭据启动，不调用云端推理。源站配置未改；恢复真实 AI 需另行确认。
- 不重跑初始化工具覆盖现有端口或密钥。Windows 的 8787 保留端口问题继续由现有 `compose.port.yaml` 处理。
- 更新静态资源后需使用 `--force-recreate` 重新挂载。只改固化在镜像里的兼容层源码时也要重建镜像，不能只 restart。下方历史端口、远程 AI 和旧环境记录不代表当前默认方式。
- 页面验证默认使用 ego 浏览器及其 skill。用户已确认 tern 内置浏览器卡顿、ego 正常；历史截图超时不是当前 ego 的结论。Web 阶段暂不验断网关页/离线启动，扩展阶段再做，已有保护保持。
- 在线同步若有未确认的本机变化，会先显示原生数据选择，不仅凭云端时间覆盖；应用选择后，先前排队的旧保存会失效，新编辑仍可保存。原版渲染生成的布局/偏好缓存按账号与已确认云端内容关联，已确认且无实际编辑时重开不重复选择；零时间戳也执行条件读取。隔离账号实测与设备验收缺口见 UX_AUDIT.md 第十一、十二、二十批。

界面新增或修改请遵循 [AiTab 界面设计契约](DESIGN_CONTRACT.md)：先以应用中心为样板，其他模块随实际修改逐步采用；其中列明现有令牌作用域、素材许可与真实浏览器验收要求。

## 独立本地验收（2026-11-18）

需要 Node 24+、Docker Desktop，以及当前目录的 Workers 主机依赖（`npm ci --prefix source/workers --ignore-scripts --no-audit --no-fund`）。运行资源使用当前已归档的原包/公共目录快照及 `artifacts/workers`；更新资源仍按下方既有构建流程执行。

新建独立数据与配置，不复制默认环境的数据库或凭据：

```powershell
node tools/setup-workers-local.mjs --runtime-dir runtime/m5-acceptance --origin http://localhost:18191
docker compose -f source/container/compose.workers.yaml -f runtime/m5-acceptance/compose.port.yaml up -d --build --wait --wait-timeout 180 web
```

- 测试入口为 **http://localhost:18191/**，后台 `/admin/`；不要改用 `127.0.0.1` 访问这个站点。来源与监听端口须一致，健康检查读取该环境的站点地址，错误来源仍拒绝；端口只绑定本机。
- 初始化保留已有配置、密钥、账号初始化文件及端口覆盖文件；已有目录指定不同来源时拒绝覆写，应改用新目录。默认不带远程 AI，独立覆盖配置不传入云端 Token；不读取默认环境的图床凭据。
- Workers 镜像默认采用 `node:24-bookworm-slim`，不再要求预先存在旧的 `ddlitab-reader-base:local`。本批实际无缓存构建镜像并在全新数据目录完成启动，所有挂载均来自当前目录，默认数据目录未挂载。
- 实测登录、分组/待办/便签保存、TXT 导入与阅读、手动恢复点、仅恢复便签和后台用户列表。强制重建后账号与上述业务数据保留，书籍原文件内容一致，未登录读取被拒绝。
- 第二十一批复用既有前端产物验证独立运行；三端冷构建已在下一节补验，图床及真实 AI 不在本批范围。默认 18187 保持此前资源，未切换本批冷产物；旧目录继续保留，未部署云端。

只停止独立环境，保留账号、数据库、文件与配置：

```powershell
docker compose -f source/container/compose.workers.yaml -f runtime/m5-acceptance/compose.port.yaml stop web
```

本批结束时独立环境已停止；默认环境仍运行。详细证据见 UX_AUDIT.md 第二十一批。

## 三端冷构建（2026-11-18）

范围为后台、阅读器、相册及 Workers 装配；固定 iTab 2.3.31 发行包、`artifacts/itab-2.3.31` 中的清单/当前公开快照，以及已批准的 `native-icons`、`native-covers` 仍是输入，不代表清空全部素材后也能构建。

在 `ovnfs new` 创建的隔离副本执行，不在默认目录搬动产物或依赖。先移出该副本已有前端产物及阅读器 TypeScript 增量缓存；以下输出目录须为新目录：

```powershell
docker build --no-cache --file source/container/Dockerfile.admin --target assets --output type=local,dest=artifacts/admin-workers source/admin
npm ci --prefix source/apps/lightread --no-audit --no-fund
node tools/build-lightread.mjs
docker build --no-cache --file source/container/Dockerfile.assets --target assets --output type=local,dest=artifacts/cold-workers .
```

- 后台使用标准 Node 24、固定 pnpm 11.16.0；相册使用固定 pnpm 10.34.1。锁文件不变。`Dockerfile.assets` 复用现有相册/装配脚本，使用新后台和阅读器产物，不启动 Go 服务。
- Docker 输入排除旧依赖、构建目录、私密配置及运行数据，只放行所需公开输入。本次宿主机隔离目录出现写入/链接失败及依赖下载超时，停止该路径后经用户确认改用 Linux Docker 完成相册与装配；没有修改镜像源、锁文件或放宽检查。
- 本次保留最终产物为 `artifacts/m5-cold-workers-final`，证据为 `artifacts/m5-cold-proof`。仅在 `runtime/m5-acceptance/compose.cold.yaml` 将它只读挂载到 `/work/artifacts/workers`，继续使用原隔离测试数据，不挂载默认数据库。
- 资源核对发现阅读器旧 SVG 图标引用，已修正 favicon 和 PWA 清单为实际发布的 WebP；66 个入口本地引用存在，图标在浏览器实际解码为 512×512。阅读器许可与相册构建来源记录保留。
- ego 实测后台登录及唯一管理员、原测试书正文、相册零张图库；相册配置/相簿/照片接口均成功，未连接存储服务或上传。仅对验收页面临时绕过浏览器资源缓存与 Service Worker，不清除原有数据，不作为离线验收。
- 构建仍提示后台 BigInt 目标兼容、阅读器 Node 模块浏览器外部化及相册大包；本批只验证当前 ego 和 TXT 路径，不宣称 PDF/压缩格式、旧浏览器或真实设备全部通过。

本机重开这批独立产物：

```powershell
docker compose -f source/container/compose.workers.yaml -f runtime/m5-acceptance/compose.port.yaml -f runtime/m5-acceptance/compose.cold.yaml up -d --force-recreate --wait --wait-timeout 180 web
```

停止时使用相同配置追加 `stop web`，不删除卷或重置数据。详细实测见 UX_AUDIT.md 第二十二批。


## 用户设置

- 设置保留“个人信息”入口；登录后分为“账户与安全 / 同步与备份 / 钱包与权益”，免费工具状态归入钱包与权益。可编辑昵称、修改密码、使用备份/恢复，查看共享积分钱包、权益、订单、AI消费明细和流水。改密先保存恢复点，成功后所有设备须重新登录；用户名不支持修改。昵称保存并还原、钱包状态及窄屏可达性见第二十批；手动恢复点与仅恢复便签已在第二十一批实测，文件导入、改密和充值本批未操作。
- 同步按 [GoTab 固定版本行为研究](GOTAB_SYNC_RESEARCH.md) 落地：云端较新时自动采用云端；其余差异显示本机、云端、合并选择，合并可选冲突优先方；409 必须重新选择。其他账号缓存不能上传。
- `/dtab/sync` 使用时间戳、内容哈希和模块哈希执行条件读取及模块增量保存，后台焦点、联网和定时检查变化。服务端 CAS 与恢复点在同一事务内提交；便签保留 notesV2 增量协议。云端保留10个恢复点，本机保留当前及最近20个节点；本机恢复会同步至云端。只有合并路径保留登录前副本，云端直接采用不额外备份，与研究版本一致。
- PostgreSQL 新环境需应用 `021-sync.sql` 与运行角色权限；旧数据库不在请求中自动迁移。本次运行目标为本地 Workers/D1，不迁移旧 PG 业务数据库。浏览器多存储不具备原子回滚；中途故障仍由账号隔离的恢复保护阻止继续写入。
- 应用收费已按[积分钱包方案](APP_BILLING_DESIGN.md)实现本地前后台：10积分＝1元、六位积分精度，应用订阅/次数包、AI冻结与实际用量结算。收款渠道未选定，充值订单不能由浏览器确认到账；未部署云端，未改现有免费功能。PG新增 `022-billing.sql`，仅在独立测试库验证，未迁移旧业务库。
- 设置页面文案仅保留必要标签、状态及风险说明；设计依据见设计契约，不在前端展示。
- 当前设置恢复原版 `ElDrawer → d-tabs → 设置面板`，不再使用手写居中窗口、手机分类下拉框或覆盖内部定位的拟原生控件；保留账号、备份、重置与关闭回焦。实际验收记录以 UX_AUDIT.md 最新批次为准。
- 历史 2026-11-16 设置窗口/分类选择器和尺寸验收对应已被替换的实现，不能作为当前组件版通过的证据。后续严格沿原版组件模块开发，遵循 DESIGN_CONTRACT.md，不另造窗口框架。
- 2026-11-16 本地真实浏览器复验：取消登录不写入云端；选云端后再加载；昵称持久化；登录前副本按账号导出；改密保存恢复点后撤销本人会话，其他账号不受影响；选本机覆盖桌面/便签/待办；409 后重选恢复默认云端选项。个人信息页桌面明暗主题和手机暗色均无横向溢出，截图位于 `artifacts/account-sync-proof/`。
- 应用中心新增下班倒计时会先调用原版配置标准化函数，再复制到桌面，补齐白底、文字颜色及工作时间等默认配置；已有桌面配置不重写。`node tools/verify-countdown-default.mjs` 使用独立访客浏览器实际新增，断言保存配置与渲染白底（无背景图片）；截图为 `artifacts/account-sync-proof/countdown-default.png`。
- 完整同步迁移验收：51项定向回归通过；本地真实 Workers/D1 验证条件拉取、过期版本409、浏览器登录自动采用较新云端、保存到云端、焦点触发自动拉取、本机历史恢复后同步至云端、两步合并优先版本选择。浏览器未捕获脚本错误，临时账号已删除。截图位于 `artifacts/sync-proof/`。PG 本轮为协议/事务单元验证，未操作旧 PG 数据库；未部署云端。
- 钱包验证：D1/AI/HTTP/前端定向回归首次46/48通过；修复PG金额常量拼写、移除文案绑定断言后，相关两文件7项复验全通过。独立PG18账本、历史补偿及会话/CAS组合11项通过。通用PG运行器另暴露旧认证契约4个叶子用例失败（cookie路径、随后会话/退出、注册响应约定），不计为本次账本通过；新计费测试的固定token冲突已改为独立随机token并复验。阅读器类型检查与构建、管理端构建和目录检查通过。
- M4 验收使用 `AITAB_ADMIN_ASSETS=artifacts/admin-m4-final node tools/build-workers.mjs`；这是历史 staging，不自动作为本批冷构建输入。默认桌面支持未保存 JSON 的只读布局预览、分组/文件夹查看和语法/字段错误定位；null 草稿预览固定原包内置桌面。预览不运行动态应用、不保存配置。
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

## 无限相册（Workers 原生移植）

- 应用目录新增「无限相册」（`gallery`，目录 ID `00000000000000000000dd16`），需登录 AiTab；不强制修改已有个人桌面。后台「应用管理 → 无限相册 → 后台配置」管理启用、上传开关、单文件大小和存储渠道，渠道凭据仍统一在「存储管理」维护。
- 上一版原生 `gallery-content.mjs` 是手写简化界面，仅复用了 Memora 的部分瀑布流算法，不应称为原版前端完整移植。现改为编译 `source/apps/memora/web` 的原版 Vue 组件，宿主只负责同源 iframe 与主题同步；账号、D1 和 ImgBed 后端保持 Workers 方案。不启动 Go，不包含 HEIC 转换、Live Photo 处理或地图服务；保留 MIT 许可和旧图库离线数据，不恢复旧数据表。
- 新表 `gallery_settings`、`gallery_albums`、`gallery_photos` 由迁移 `016-infinite-album.sql` 创建；`017-infinite-album-catalog.sql` 注册应用。D1 保存归属和媒体指针，原图及浏览器生成的 JPEG 缩略图上传现有 `https://cloud.aitab.de`，不占用系统 R2。
- 复用 `IMGBED_ORIGIN`、`IMGBED_CONTROL_TOKEN`、`IMGBED_API_TOKEN`。相册没有独立地址、凭据或普通用户渠道选择器；默认跟随存储服务渠道，也可由管理员指定 Telegram、Discord 或 Hugging Face 私有渠道。拒绝公共 Hugging Face 和付费回退。
- 不设累计容量／照片数量配额；默认单文件 10 MiB，可配置至 16 MiB，PNG/JPEG/WebP/GIF 原图保留原字节，原图上限 1 亿像素，缩略图最长边 512px。第三方仍有文件限制、可用性及条款约束，“无限”不代表永久无条件无限。
- 每个 JSON 接口、原图和缩略图均校验 AiTab 会话及归属；写入校验同源与 CSRF，响应私有且不缓存，不提供公开分享 URL。删除相簿仅解除照片关联；照片删除遵循提供方语义，Telegram 不删除频道原消息。账号仍有照片／未完成上传记录时禁止删除账号。
- 后端：`source/workers/src/gallery*.mjs`；原版前端及适配：`source/apps/memora/web`；窗口桥接：`source/webos/ddli-lite/src/browser/gallery-content.mjs`；管理配置：`source/admin/apps/web-antd/src/views/ddli/gallery-settings.vue`。前端由 `node tools/build-memora-web.mjs` 生成至 `artifacts/memora-web`，再运行 `node tools/build-workers.mjs` 装配 `/memora/`。这是构建时 Nuxt，运行时没有额外常驻服务。AiTab 主站没有云端发布。
- 中断上传／删除保留已知媒体指针；10 分钟租约到期后以异常照片显示，可再次清理。若上游已写入但响应未返回文件 ID，无法自动确认孤立文件，需在存储管理核对；不猜测路径删除其他文件。
- 上一版验收记录：26 项定向测试通过；真实 Discord 渠道完成 5 组 HTTP 场景，包括原图／缩略图字节一致、账号隔离、CSRF、配置版本冲突、公共 Hugging Face 拒绝和远端删除。浏览器验证了手写界面的上传、预览、搜索、相册和批量删除，不能作为原版 Memora 前端移植的证据。
- 上一版临时账号和媒体已删除，渠道恢复原配置；截图与 HTTP 记录位于 `artifacts/gallery-verification/`。`gallery-render.test.mjs` 现检查原版页面宿主与同源消息边界，不再验证已移除的手写图库布局。
- 当前应用目录为 32 个。修改共享组件注册或停用列表后，除 `node tools/build-workers.mjs` 外，还需 `docker compose -f source/container/compose.workers.yaml -f runtime/workers/compose.port.yaml build web` 并重建本地容器；这些源码固化在镜像内，仅重启不会更新。
- 本轮原版前端验收：实际编译 `MasonryRoot/StableWall/Photo/Header`、`PhotoViewer/ProgressiveImage/GalleryThumbnail`；相册页保留原版堆叠封面变换与弹簧动效，另接 AiTab 管理动作。构建来源及 SHA-256 见 `artifacts/memora-web/provenance.json`。这不是 Go 服务、地图、公开分享或全部原版管理后台的完整移植。
- 12 项现存定向回归通过，覆盖视口事件、会话门控、同源窗口消息和图库适配。真实浏览器完成弹窗登录后原地进入、三张 Discord 图片上传、原版瀑布流和 Swiper 原图预览、键盘切换、相册分组／收藏、照片改名／搜索、删除相册保留三张照片及批量删除；三个媒体地址随后均为 404。临时账号已删除、存储渠道已恢复，验收记录与截图在 `artifacts/memora-acceptance/`。

## 统一移动窗口与登录开屏

- 公共 `d-dialog` 在窄屏手机使用可视视口全屏，触屏横屏同样适用；同步 `visualViewport` 尺寸及偏移，禁用窗口拖拽／缩放，保留关闭按钮。独立 `app.html` 保留其全屏入口。实际检查 App Center、无限相册在 390×844 为 `(0,0,390,844)`，触屏横屏为 `(0,0,844,390)`；访客备忘录正常打开且无横向溢出。并非声称逐个操作验收全部 32 个应用。
- 需 AiTab 登录的应用在业务组件挂载前显示应用图标、应用名及“登录”按钮；调用现有登录弹窗，cookie 会话验证成功后原地进入。取消不进入业务；账号失效时卸载业务并回开屏，切换账号重新挂载。目录标记为不需登录的阅读、备忘录等保留访客功能，第三方网站自身登录不替换成 AiTab 登录。
- 当前目录明确需登录的是无限相册；旧 PDF 工具保留受保护策略。共用门控覆盖原生窗口和独立入口，未给免费应用增加登录要求；旧桌面缺少名称时从目录补齐，避免只显示“应用”。
- 开屏背景、文字、按钮与强调色直接使用当前 `--el-*` 主题变量，不固定浅蓝配色。真实浏览器在系统跟随模式下切换亮／暗，开屏同步；无 GPT Image 调用或生成素材，使用现有应用图标。登录弹窗标题改为 AiTab，过期的“隐私政策尚未发布”提示替换为现有 `/privacy` 链接。


## 2026-11-14：独立 ImgBed 已部署

- CloudFlare ImgBed **v2.7.8** 现作为 AiTab 专用后端，正式地址为 <https://cloud.aitab.de/>，管理入口为 `/dashboard`。独立 Worker `aitab-imgbed` 和同名 D1 属于 OS 账号；没有部署 AiTab 主站或修改系统 R2。当前 Worker 版本 `94693cb5-7326-45f6-bbba-4dcf354f63a7`。workers.dev 地址执行相同鉴权，不提供绕过入口。
- 用户已配置并启用 Telegram `tg01`、Discord `dc01`、Hugging Face `hf01`／`hf02`，默认渠道为 `telegram/tg01`。保留所有渠道凭据与开关；不绑定 R2、不启用付费回退。普通上传强制禁用跨渠道自动重试，未知渠道名和未指定名称的多渠道上传直接拒绝，不随机落入公共仓库。
- 管理用户名为 `admin`，独立随机密码、内部认证码和 AiTab API Token 仅保存在 `runtime/imgbed-cloud/credentials.json`；部署密钥通过 `--secrets-file` 上传。认证密码使用 PBKDF2，Cookie 为 Secure、HttpOnly。共享认证码与普通用户登录不再作为图床接入方式；管理员会话或服务端 Token 才能上传和读取文件，Token 不放进前端或 URL。
- 匿名首页转入管理员后台，管理员登录后仍可打开上传页。公开浏览、随机图 API、WebDAV 和共享登录路由禁用；遥测、IP 查询、图像审核、图片变换和 ImgBed AI 当前保持关闭。防盗链不能替代鉴权，Hugging Face 公共仓库内容仍可从供应商直接访问，不应用于私密媒体。
- 文件响应为 `private,no-store`，并移除上游适配层的共享响应缓存，修复“删除索引后仍返回已缓存文件”的问题。生成逻辑同步保存在 `tools/import-imgbed.mjs`，不是仅修改部署产物。源码在 `source/apps/imgbed/`，前端和适配产物在 `artifacts/imgbed/`；本轮未重做前端、未增加说明或备注。
- 验收：6 项回归通过；15 项线上定向检查通过。使用 Discord 临时 PNG 验证真实上传、鉴权读取、字节一致、管理员预览和匿名拒绝；已删除测试文件，两个域名均返回 404。真实浏览器验证登录、文件管理与管理员上传页。Telegram 与两个 Hugging Face 渠道仅确认配置启用，本轮未实际上传验收。
- 修改前独立 D1 导出为 `runtime/imgbed-cloud/before-aitab-only.sql`，设置快照为同目录 `before-aitab-only-settings.json`，均含私密数据，不可提交或发布。这是一次性备份，尚无自动备份任务；索引与配置备份不等于原图备份。Telegram 上游删除逻辑不删除频道中的原消息。
- 维护：导入 `node tools/import-imgbed.mjs`（拒绝覆盖已有源码）；部署 `node tools/deploy-imgbed-cloud.mjs`（保留 D1 与配置，并声明现有自定义域名）；回归 `node tools/test-imgbed-auth.mjs`；线上定向验收 `node tools/verify-imgbed-cloud.mjs`。备份应同时保护独立 D1、渠道凭据和 `AI_CONFIG_SECRET`。
- AiTab 后台“存储管理”保留 `/admin/#/assets`。主入口整理为「文件管理／存储服务／上传清理」，默认打开扩展文件；R2 文件与用户素材按来源切换，系统 R2 策略归入存储服务。上传配置使用弹窗，不在空列表上常驻。渠道、凭据、连接检测及状态仍统一管理，没有应用选择器；应用专属策略留在应用编辑器，独立图床后台保留作运维入口，不采用 iframe。
- 控制接口使用新增 `AITAB_CONTROL_TOKEN`，与原 `upload/list/delete` 文件 Token 分离。主站通过 `node tools/setup-imgbed-management-local.mjs` 写入私密的 `IMGBED_ORIGIN`、`IMGBED_CONTROL_TOKEN`、`IMGBED_API_TOKEN`；脚本拒绝覆盖不同的既有值。更换密钥时须同步两侧，不能放进前端构建。
- 存储管理全部操作验证 AiTab 管理员会话，写操作验证同源与 CSRF；凭据仅返回设置状态，配置更新用 D1 原子版本检查。实际四个渠道只读连接检查通过，临时渠道增改删和凭据保留验证通过。文件上传、读取和移除从主站服务端代理，提供方删除失败时不清理其索引。详情与验证命令见 `docs/ADMIN_MODULES.md`。
- 后台 Tailwind 使用 `source(none)`，只扫描应用入口与各包的 `src/`。不得把整个构建目录加入扫描，避免重新扫描 `dist/`、依赖树和生成文件；本机曾在原生 `Scanner.scan` 阶段卡住，源码限定扫描可正常完成。
- 「存储管理 → 文件管理」采用目录卡片、网格／列表、面包屑、标签筛选及文件／文件夹操作；复用 AiTab 管理员会话，不嵌入图床页面。移动、删除同步图床原生索引；文件读取按数组路径段合并后只解码一次，保留文件名里的逗号、百分号与 Unicode。
- `build-workers.mjs` 原子替换生成目录后，已有 Docker bind mount 可能仍指向旧目录。若新入口引用的哈希脚本在磁盘存在却返回 404，使用现有 compose 配置重建 `web` 容器以重新挂载；保留 `runtime/workers`，不删数据库或孤立容器。

## AI：本地默认关闭，云端使用 Workers AI

- Workers 通过原生 `env.AI.run` 调用 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`；模型由 `WORKERS_AI_MODEL` 配置，浏览器仍使用 `ddli` 别名。仅管理员可调用，沿用会话、CSRF 与账号额度。缺少绑定时返回 `AI_NOT_CONFIGURED`，不提供模拟回复。
- 当前 Docker 本地配置不包含远程 `AI` 绑定。`source/workers/wrangler.jsonc` 保留远程模板；`setup-workers-local.mjs` 新建本地配置时移除该绑定。D1 和两个 R2 桶仍使用本地模拟器。
- 只有明确启用远程 AI 时，才需向 Docker 传入具备相应权限的 `CLOUDFLARE_API_TOKEN`；宿主机 Wrangler 登录状态不会自动传入容器。真实推理会消耗云端额度并可能产生费用，不能作为日常页面验收的启动前提。
- 生产原生绑定不需要 `AI_GATEWAY_*` 或上游 API key。配置不代表已部署；云端部署仍需单独授权。
- 历史 AI 验证曾使用已有 Wrangler OAuth 授权传入本地容器；该授权已失效，不再依赖它启动默认测试环境。AiTab 主站未部署；独立 ImgBed 的历史云端部署见上节，系统 R2 未改动。
- 验证：11 项 AI 定向测试、阅读器类型检查和构建通过；真实 Workers AI 非流式／流式接口均返回“你好”，分别结算 43 token，两次合计 86，预占归零。实际浏览器阅读器对话收到“连接成功”；调用后已用 218、预占 0。前端没有新增配置说明或备注。
- 流式输出只转发原生 `response` 文本，避免与同时返回的 `choices` 重复；逐块 usage 不作为总账，收到最终累计 usage 和 `[DONE]` 后才结算。断流且无法确认总用量时保留预占，不伪造零用量。
- 官方依据：[Workers AI 绑定](https://developers.cloudflare.com/workers-ai/configuration/bindings/)、[Llama 3.3 模型与用量结构](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/)。

## 历史阶段：基础系统，不含相册（已由上方新相册替代）

- 相册应用已移除：桌面、添加应用目录、后台管理入口与照片 API 均不再提供。Duo Photos 前台源码和图库依赖已删除；Memora 保持停用，不恢复任何旧图库。
- 暂不提供独立用户空间和后台“用户文件”页签；账号、桌面同步、壁纸、图标、便签与阅读器保持原有功能。系统文件现已使用原生私有 R2，详见下节。
- `011-retire-gallery.sql` 清理相册专用表及持久化桌面中的相册图标；浏览器缓存、模板和历史恢复同样过滤相册，避免刷新或恢复备份后重新出现。
- 原相册文件不做物理清理，保留离线数据和历史源码目录；本轮不是整库回滚，也不删除其它应用文件。下方旧相册记录仅作历史，不代表当前功能。
- 本地验收：35 项相关前端契约通过，11 组真实 HTTP 场景通过；嵌套／相邻相册图标的迁移已验证，保留其它应用与配置。实际浏览器确认桌面无相册、后台无“用户文件”页签，原素材列表可正常显示。主站与图床重建后健康，停止的旧相册容器已移除；未部署云端。

## 2026-11-14：系统 R2 与应用扩展存储分层

- 系统存储：`PUBLIC_FILES`（`ddli-public`）承载公共运行资源；`PRIVATE_FILES`（`ddli-private`）承载个人壁纸、图标、组件配图与 TXT／EPUB。Workers 原生绑定读写，不经过 ImgBed，不要求配置 `USER_FILES_*` 或启动图床容器。日常仅运行页首主站启动命令。
- 文件索引及归属在 D1；R2 内私有素材采用 `system/<owner_id>/<object_id>`，书本采用 `books/cas/<sha256>`。全站相同字节的小说复用物理对象，各账号书架、进度与权限独立；用户必须上传实际文件，不提供按哈希查询他人书籍的公开接口。
- `012-system-storage.sql` 新增系统限额：默认每账号 5 张壁纸、10 本书；图片默认 10 MiB、最多可配置 14 MiB，书籍默认且最多 15 MiB。上传中的记录也占数量，超过时拒绝新上传，不自动替换或删除旧文件；调低限额不清理已有文件。“素材管理 → 系统存储”仅配置系统素材开关与图片大小；壁纸数量、书籍数量与书籍大小等应用专属配置移至“应用管理 → 编辑（后台配置）”按应用功能权限动态展示。
- 私有桶不公开；文件由主站逐请求校验账号／管理员权限，保持 `private,no-store`，不使用一年期强缓存绕过退出和换号鉴权。R2 服务端托管存储不等于端到端加密；本地为 R2 模拟器，不能声称本地磁盘已获云端托管加密。移除仍为逻辑移除，保留管理记录与原文件；CAS 对象不会在单账号移除或失败清理时被误删。有限额不代表物理留存自动清空，运营备份与彻底删除需单独管理。
- 旧系统文件显式迁移：主站、原 ImgBed 服务及旧 `USER_FILES_ORIGIN`／`USER_FILES_TOKEN`／`USER_FILES_KEY` 暂时保持可用，运行 `node tools/migrate-system-files-local.mjs`。工具仅接受本地 HTTP，可用 `AITAB_ADMIN_USERNAME`／`AITAB_ADMIN_PASSWORD` 覆盖本机管理员凭据；管理员鉴权与 CSRF 完整，不输出密钥。迁移逐文件解密、SHA-256 校验后更新同一索引，保持文件 ID、业务 URL 与归属不变，保留原 ImgBed／旧 R2 物理副本。再次执行跳过已完成记录；未迁移文件明确报错，不静默回退。仅迁移壁纸、图标、组件配图、书本；旧相册及暂停的用户空间文件保持原处，不灌入系统 R2。
- 本机实际迁移 3 条旧系统文件索引；停止 `aitab-imgbed-local` 后重跑迁移为 0 条，13 组真实 HTTP 场景通过，覆盖壁纸、图标、书籍字节、跨账号隔离、CAS 复用及单账号移除不影响他人。4 项隔离回归测试通过，覆盖配置凭据加密、应用隔离、CSRF、并发版本冲突与限额预留。浏览器实际保存“系统存储”“扩展存储”表单通过；未部署云端。
- 历史独立扩展配置表 `013-app-storage.sql` 与加密凭据保留，不被新无限相册读取；新相册使用上方统一存储服务和专属策略表。阅读只显示书籍数量／大小，壁纸只显示壁纸数量；能力由服务端登记并校验，不接受客户端自报权限。生图仍未注册或启用。
- 本地扩展密钥初始化：`node tools/setup-app-storage-local.mjs`，仅在 `runtime/workers/.dev.vars` 缺少 `APP_STORAGE_KEY` 时追加，保留端口和现有密钥；初始化后重启主站。生产使用独立 Workers secret，不将 Token 或密钥写进前端／构建变量；备份配置表时必须备份对应密钥。
- 本地扩展应用需要 ImgBed 时，单独启动：`docker compose -f source/container/compose.workers.yaml -f runtime/workers/compose.port.yaml -f source/container/compose.imgbed.yaml up -d --wait imgbed`。本地初始化工具仍为 `node tools/setup-imgbed-local.mjs`；可用 `--connect --app=gallery`（或 `ai-image`）保存本机图床凭据，仍保持关闭，不覆盖已设置凭据。本地 `cfr2` 仅为本机文件系统适配器；独立云端图床配置和验收情况见本文首节。
- 本机已实际执行 `--connect --app=gallery`，相册扩展配置已保存本地 ImgBed 地址及加密 Token，保持 `enabled:false`；验证后再次停止图床容器。此项只验证可选配置连接，不代表相册已启用或已接通线上免费渠道。
- 上述 012／013 阶段未启用相册。当前无限相册采用本文开头的新实现；系统 R2 配额不用于相册，且本轮不开发 AI 生图。选作系统素材仍应使用独立的 R2 上传链路。
- `014-clean-invalid-apps.sql` 清理 131 条废弃网页应用和 16 条不可用原生组件；`015-clean-external-iframes.sql` 继续清理其他外部 iframe 记录。只清理公共目录及其无效评分／统计，不删除个人书架、素材或桌面数据；有效但未上架的本地应用保留。构建种子也过滤无效应用，避免重启恢复。当前保留 31 个有效原生应用。
- 应用编辑器的限额使用版本校验并与目录元数据原子保存，过期修改返回 409，其他应用不能写入阅读／壁纸限额。登录要求仍按实际运行能力显示，不提供仅修改目录标记却不执行鉴权的假开关。
- 原生应用默认图标改为主站本地资源：复用已审核的原始镜像，媒体工具箱及原链接失效的翻译、电影日历、录屏使用项目已有对应插画；不替换管理员的自定义地址。构建检查镜像文件名、实际文件类型与 SVG 安全性，不在运行时依赖第三方图标地址。
- 本轮应用控制台验收：15 项针对性回归测试、13 组本地 HTTP 场景通过；阅读和壁纸后台配置及精简后的系统存储表单已在实际浏览器保存成功。时钟编辑器无无关存储字段，素材管理不再显示扩展存储或应用选择器；公开应用目录的 31 个图标均已由浏览器成功解码。未部署云端。



## 历史记录：独立私有文件服务与折纸猫标识（已由上方分层方案替代）

- 主站及后台：`http://127.0.0.1:18187/`、`/admin/`；独立图床管理：`http://127.0.0.1:18189/`。服务仅绑定本机。本地管理账号仅供本机使用，禁止用于公网。
- 已有配置的日常启动：

  ```powershell
  docker compose -f source/container/compose.workers.yaml -f runtime/workers/compose.port.yaml -f source/container/compose.imgbed.yaml up -d --wait
  ```

- 用户文件由独立 CloudFlare-ImgBed **2.7.8** Docker 服务承载。此处 `cfr2` 是上游的**本地文件系统适配器**，不是云端 R2，也不是已经接通的免费云存储。未配置生产免费渠道；R2 继续承载平台运行资源，未部署或修改云端域名。
- 壁纸、图标与书籍仍使用共享加密文件服务；主站 D1 保存归属、索引和留存状态。私有读取禁止公开缓存，未登录及跨账号访问被拒绝。它不是端到端加密，管理员访问与留存政策见 `/privacy`。用户空间的产品设计暂停，不另行增加入口。
- `008-user-files.sql` 取消个人素材／书籍总配额，保留单次文件及图像解码安全限制。旧文件通过受管理员鉴权的 `POST /dtab/admin/files/migrate-legacy` 显式复制加密，保留原 R2 副本；不使用静默回退。
- 私密配置与密钥：`runtime/workers/.dev.vars`、`runtime/memora/service.env`、`runtime/imgbed/service.env`；数据：Workers `state/`、`runtime/memora/tenants/`、`runtime/imgbed/data/`。备份必须同时保护元数据和密钥；丢失 `USER_FILES_KEY` 无法解密。不要重跑旧初始化工具覆盖当前端口或密钥。
- 用户批准归档的 Logo 原稿在 `source/branding/AiTab-Folded-Cat.original.svg`，原预览在 `artifacts/branding/AiTab-Folded-Cat-preview.png`。猫形几何不变；图标改为白色猫形配蓝色渐变底，解决蓝底蓝猫的低对比度。设置抽屉原内联鸟形标识及旧固定黑底已替换为跟随明暗文字色／面板色的猫形，“关于”菜单旧品牌图也替换；自定义品牌与头像保留。`tools/build-brand.mjs` 生成 SVG、16–512px PNG 和 ICO，网页构建自动调用。
- 以下旧版验证记录仅说明当时的状态，不能视为当前相册仍可用。设置抽屉和品牌图的历史验证仍见相关记录；免费线上存储接入暂缓。

下方 2026-11-13 及更早内容为历史基线，R2 用户素材、总配额和旧图库说明不代表当前实现。


## 2026-11-13：Workers 全栈本地环境

当前产品名为 **AiTab**；ddli 保留为公司品牌、内部兼容标识和旧资源名称。新环境使用真实 workerd、D1、R2 模拟器，不依赖 PostgreSQL、ImgBed 或 Sharp。以下旧 18149 记录保留为历史验收证据，不能作为新环境启动命令。旧目录和 18139 运行镜像没有删除。

### 访问与启动

- 桌面：<http://127.0.0.1:8787/>
- 后台：<http://127.0.0.1:8787/admin/>
- 阅读：<http://127.0.0.1:8787/lightread/>
- 本地管理员：`admin / admin123`，仅用于本机开发，禁止用于公网部署。

已有构建产物时，在项目根目录运行：

```powershell
node tools/setup-workers-local.mjs
docker compose -f source/container/compose.workers.yaml up -d --build --wait
```

本地初始化只在没有用户时创建开发管理员，不重置已有密码。启动时应用 D1 迁移和幂等公共目录种子，并上传固定版本的大体积运行资源到**本地** R2。数据库、对象和私密配置在 `runtime/workers/`，不会访问或覆盖云端桶。停止使用 `docker compose -f source/container/compose.workers.yaml stop`；不执行卷清理。

重建后台和 Workers 静态资源：

```powershell
docker build --target assets --file source/container/Dockerfile.admin --output type=local,dest=artifacts/admin-workers source/admin
node tools/build-workers.mjs
docker compose -f source/container/compose.workers.yaml -f runtime/workers/compose.port.yaml up -d --build --force-recreate --wait web
```

构建使用既有的 `artifacts/lightread-web` 阅读器产物；修改阅读器源码后需先按其既有流程构建。Workers 构建只使用固定原包和已验证的公开导入快照，不复制账号、旧数据库或 node_modules 到源码。

### 实现与边界

- `source/workers/src/`：账号、会话、管理员、个人桌面、便签同步、历史恢复、公共目录、图库、阅读器和 AI 网关。
- `source/workers/migrations/`：D1 表、事务冲突守卫、R2 配额预留及素材引用保护。已应用迁移不得修改；后续变更新增迁移。
- D1 存储权威业务数据。便签和历史按块存储，避免 D1 单行 2 MiB 限制。Workers KV 不用于权限、会话或冲突控制。
- R2 `PUBLIC_FILES` 绑定公开图片和运行资源；`PRIVATE_FILES` 绑定私有书籍。桶名保留 `ddli-public`、`ddli-private`，并非产品可见名称。
- 图库通过 WASM 实际解码并生成 WebP 缩略图；最大 800 万像素，单文件设置最高 14 MiB，后台明确展示。上传预留配额、失败上传清理、跨账号访问限制、被引用文件禁止删除均在服务端执行。
- 私有阅读文件只经登录接口读取，禁止公开缓存；管理员删除账号前必须清理其 R2 文件。
- FFmpeg WASM 原文件 32,232,419 字节，超过 Workers Static Assets 的 25 MiB 单文件上限，单独放入 R2；原访问路径保持不变。读取按流返回，未改用第三方 CDN。
- PDF 转换和 OCR 按用户决定暂时停用，API 明确返回 410，不把用户文件发送到未知免费 API。
- AI 需配置服务器端真实上游；当前未配置密钥，状态如实报告不可用，不提供假回复。
- 旧 PostgreSQL 文件系统备份不移植进 Worker，相关备份能力未启用。云端 D1 备份／Time Travel 需部署时按实际套餐配置，本次没有生成云端备份。
- 公开天气、热搜、电影等保留既有外部只读数据源；它们不是嵌入式外链应用。外部服务仍可能不可用。Workerd 不支持 `redirect:"error"`，适配层用 manual 并拒绝重定向，避免无意放宽原有边界。
- 新文件读取先检查 D1 状态，再使用 Workers Cache API；删除后不能继续命中旧缓存。Cache API 仅限当前数据中心，**不等于 Tiered Cache**。既有云端 `cdn.aitab.de` R2 直连及其防盗链／Smart Tiered Cache 配置未被这次本地实现改动；未来改接 Worker 路由必须重新验收缓存链路。

### 已观察的验证

`node tools/test-workers-local.mjs` 已通过 10 组真实 HTTP 场景：权限隔离、桌面 CAS 和 CSRF、超过 2 MiB 的便签、历史恢复和幂等回执、公共目录、R2 原图／WASM 缩略图／引用保护／删除后不可读、私有书籍／进度合并、配置 CAS／UTF-8 空间统计、处理功能停用、会话注销。脚本使用独立临时账号并清理自己创建的数据；报告在 `artifacts/workers-verification/http.json`。

真实 Chromium 已显示 AiTab 桌面、管理登录／用户管理、R2 存储设置和阅读器书架。天气、Bing、今日电影、热搜实际 HTTP 请求返回 200；R2 FFmpeg 完整下载的 SHA-256 与构建清单一致。目录检查通过。

这些结果不代表生产并发、32 MiB 历史快照极限、超大墓碑集合恢复、真实 AI 上游或扩展客户端已经验收。尚未创建云端 D1、部署 Worker 或切换域名；云端部署仍须用户确认，旧环境继续保留。

官方依据：[Static Assets 限制](https://developers.cloudflare.com/workers/static-assets/platform/limits/)、[D1 限制](https://developers.cloudflare.com/d1/platform/limits/)、[R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)、[Cache API 与 Tiered Cache 的区别](https://developers.cloudflare.com/workers/runtime-apis/cache/)、[本地开发与远程绑定](https://developers.cloudflare.com/workers/development-testing/)、[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。

## 历史记录：18149 统一站

**最新：网站基本设置已实现并通过本地验证，待用户体验。** 入口：[网站设置](http://127.0.0.1:18149/admin/#/settings)。支持名称、图标地址、简介、帮助／联系链接，保留注册开关；保存后刷新前台生效，不改个人桌面。说明见`D:\opt\ddlitab\docs\SITE_SETTINGS.md`。当前008迁移已执行，日常启动不重复执行迁移；仅本地，不推送部署。

**公共网站库最新增量：已实现并本地验证，待用户体验确认。** 后台现新增第四栏[公共网站库](http://127.0.0.1:18149/admin/#/websites)，使用方法见`D:\opt\ddlitab\docs\PUBLIC_WEBSITES.md`。仍只运行18149，不推送、不部署。以下第一版通过记录是增量前基线，不自动覆盖新代码。

原版4420个普通网站已一次性迁入并上架，后台分类支持多选；8个内部入口按用户决定暂不迁入，原3条测试记录保留下架。迁入及备份验证记录见`D:\opt\ddlitab\docs\WEBSITE_IMPORT.md`，日常启动命令不变，不手工重复执行006/007迁移。

**18149第一版已由用户于2026-11-02自行验收并明确确认通过；18148保留不动。未推送、未更新main、未部署，后续仍需另行明确批准。**

唯一工作目录：`D:\opt\ddlitab`。原版 iTab 2.3.31 文件保留，界面不重画。

**2026-11-02最新：按用户批准从07:48归档恢复的新测试环境。** 当前18149及其备份healthy，PG18运行；新PG/新卷/新库，不是找回原Docker资源。账号文件未改。当前引擎未重建18148网页/备份，原数据盘未删除。恢复前的离线退出阻止和补传已有证据，新站正常退出/重登也已复验；08点新增测试便签不在07:48归档，当前不补写该记录。

## 打开页面

- 用户桌面：[18149 桌面](http://127.0.0.1:18149/)
- 点击左上角头像打开居中的账号登录弹窗；注册开放时可在弹窗内进入注册。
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
