# App Center 桌面应用接入

## 当前：全部可用应用的本地封面（2026-11-12）

- 当前 32 款可用应用逐款配置功能主题 SVG 插画，另有一款未知组件默认封面；不是外站截图或远程图床。源插画集中在 `source/webos/ddli-lite/src/app-cover-art.mjs`。
- 封面从 `/__ddli/app-covers/{component}.svg` 同源提供，不依赖外部图片、字体或脚本。公共组件目录与 App Center 目录使用同一封面选择逻辑，已有 `cover_image` 配置优先，空值使用本地插画。
- 精选卡片、分类/全部应用列表与详情页沿用同一 `cover_image`；后台应用列表返回相应 `cover`。不修改个人桌面，不迁移数据库，不重新启用外部嵌入应用。
- 本地 18139 已仅重建网页容器，数据库容器及数据卷保持不变。22 项定向测试通过；全部 32 款封面均通过 SVG 栅格化与实际 HTTP 图片响应验证，浏览器逐项滚动确认 32 张列表图片加载成功，390px 窄屏无整页横向溢出。
- 验收图与记录：`artifacts/app-covers/`，包含总览、桌面列表、详情、窄屏及逐项加载结果。
- 桌面 App Center **图标组件**（不是应用中心列表）：1x2、2x1、2x2、2x4 最多轮播三个应用，删除组件内“精选”及“精选推荐”标识；1x1/mini 保持纯图标。此前误改的应用中心列表布局已恢复。10 项定向测试通过，并用真实布局预览控件验证五种尺寸；四种轮播均只含三项且没有推荐标识。证据见 `artifacts/app-center-widget/`。

## 当前调整：外部嵌入应用停用

外部网址应用不再作为可嵌入应用提供或运行；已有桌面项和目录数据保留，不影响普通网址书签。图库、阅读器等本地应用继续可用。后台不得重新发布被停用的外部嵌入应用。以下历史方案中的外部 iframe 运行及发布说明仅供追溯，不代表当前行为。

品牌显示改为 ddli；本项目隐私政策和服务条款尚未发布，不能把原站政策视为本项目的承诺。注册仍遵循原有后台开关；登录与注册界面不再将操作表述为同意原站协议。


## 当前：应用管理与实时目录（2026-11-10）

后台入口改为 `http://127.0.0.1:18139/admin/#/apps`，原“组件管理”已由“应用管理”取代。统一管理网页与原生应用，不再只覆盖组件。当前后台共 178 项：131 个网页、47 个原生记录；174 项上架，4 项下架。前台可见 131 个网页和 43 个原生应用。

17项原生工具逐项核对后已恢复；三个旧游戏入口继续退役，PDF继续暂缓。原工具依赖修复、浏览器操作证据、数据保留及本地分发限制见 [恢复17项原生工具](PUBLIC_WIDGETS.md#2026-11-10恢复17项原生工具)。

- 概览、关键词、应用类型、App Center 分类、上架状态、精选状态、最新／热门／好评排序和分页；显示真实添加次数、评分人数及均分。桌面固定操作列，窄屏改为整表横向滚动，避免操作列遮住应用名称。
- 网页编辑沿用目录字段：名称、简介、网址、图标、封面、媒体、分类／其他标签、允许嵌入、显示光标、精选、上架、排序。原生编辑保留原生分类及其 App Center 映射，执行组件标识、核对说明和登录／等级策略只读。不新增代码上传或新建应用入口。
- 管理接口为 `GET /dtab/admin/apps`、`PUT/DELETE /dtab/admin/apps/{web-|widget-}{24位十六进制ID}`；原 `/dtab/admin/widgets` 已移除，不保留别名。编辑、上下架、精选和二次确认删除均使用现有管理员事务、Origin／client／CSRF 校验，不修改个人桌面。
- 迁移 17 将源码网页种子完整导入 `itab_lite.app_center_apps`，保留 ID、顺序和字段；原生继续使用 `public_widgets`。源码目录仅作为迁移种子和旧游戏转换依据，启动、请求和重复迁移不自动重建已删除条目。
- `GET /dtab/app-center/catalog` 提供数据库实时网页目录和原生目录；浏览器以单飞响应式存储加载，中心、图标和运行器不再从静态种子取得可运行 URL。纯身份契约显式接收目录。打开运行器需先成功刷新，禁止下架／删除应用或网络失败时使用旧 URL；始终忽略桌面行伪造的 URL。已有桌面图标外部名称保留用户保存值，中心和运行器使用当前目录名称。
- 公共目录导出升级为包含新表的 v2；旧 v1 归档仍按原校验和验证，导入仅允许空目录／未经修改的迁移种子目标，不覆盖已有管理数据。

本地已先备份，再仅重建网页容器并执行 `node tools/migrate-app-management-local.mjs --apply`；实际应用版本 `[17]`，原有业务表数量及摘要不变，数据库容器未重启。备份为 `runtime/reader-preview/backups/reader-preview-2026-11-09T13-44-51-724Z.dump`；迁移报告为 `artifacts/app-management-local-migration.json`。未发布云端、修改既有密码或个人桌面。

验证：61/61 定向源码测试通过；应用管理和已有删除的两个隔离 PostgreSQL 回归通过。实际后台用临时网页／原生记录验证编辑、上下架、精选、嵌入选项及确认删除，并在真实 App Center 列表看到对应变化。实际运行组件通过临时浏览器挂载验证实时 URL、忽略伪造 URL、禁止嵌入、下架／删除及网络失败无 iframe；这不是外站应用玩法验收，也未向个人桌面添加测试图标。390px 页面无整页横向溢出；浏览器脚本错误为 0。临时记录已删除，目录恢复上述数量。证据见 `artifacts/app-management-browser.json`，后台产物 `artifacts/admin-app-management` 已发布至 `artifacts/admin-public`。

以下为原始接入规划及历史假设；其中“静态目录／无后台编辑”等限制已由本节替代。

## Context
基于 `D:/opt/Archive/dalios` 的 App Center，在 `D:/opt/ddlitab` 提供一个原生 App Center 组件。用户在中心添加应用，只会在 iTab 桌面生成应用图标；只有点击桌面图标才创建应用运行界面。用户已选择在 iTab 原生弹窗内运行、支持最大化；仅迁入旧目录的 117 个网页应用，不迁入黑名单查询；第三方禁止嵌入时允许用户手动点击“在原网站打开”，绝不自动跳转。

## Approach

### 1. 固定目录与应用身份契约
1. 新增源码 `source/webos/ddli-lite/src/app-center-catalog.mjs`，从已核对的 `D:/opt/Archive/dalios/public/apps/catalog.json` 的 `.apps` 导入全部 117 条记录，保持原顺序和原字段。原数据字段为 `name,description,url,allowIframe,showCursor,featured,tags,icon_url,cover_image,media,is_live`；URL 全部 HTTPS、没有重复、没有本地资源路径。不要复制 dalios 的 dist、node_modules、数据库、账号或整个 React 工程。
2. 导出 `appCenterCatalog`，每条增加**显式写入源码、以后不随排序/名称改变**的 `id`：首次导入时取 `'web-' + SHA256(原始 url UTF-8).slice(0,24)`。哈希只在本次生成目录时计算，浏览器不计算；以后修订 URL 仍保留该条 id。导入时检查重复 id/URL，冲突直接失败，不按数组下标生成 `cat-0` 一类标识。
3. 保留来源与版权注释，指向现有 `source/webos/ddli-lite/vendor/dalios/LICENSE`（与旧项目同为 MIT、Copyright 2026 Amit Pathak）。目录是随代码交付的数据，不增加在线抓取、远程执行清单或后台编辑接口。
4. 新增 `source/webos/ddli-lite/src/app-center-contract.mjs`，导出以下无 DOM 契约：
   - `getAppCenterApp(appId)`：只从内置目录按 id 取记录，未知/空 id 返回 `null`。
   - `resolveAppCenterTarget(row)`：仅取 `row?.config?.appId` 交给上述查找；不存在或 `is_live === false` 返回 `null`，否则返回目录中的记录，忽略 row 中的 URL、名称和权限覆盖。运行弹窗/内容统一调用它。
   - `collectAppCenterIds(navConfig)`：遍历所有分组及文件夹的 `children`，收集 `component === 'appcenterapp'` 的 `config.appId`，返回 `Set`；空/非数组分支视为无条目。不匹配其他组件同名配置。
   - `createAppCenterDesktopItem(appId)`：不存在或 `is_live === false` 时抛 `APP_CENTER_APP_UNAVAILABLE`；否则每次创建新的普通对象，形状见下。不得把整条目录、运行 URL、介绍或媒体塞进个人桌面文档。

```js
{
  type: 'component', component: 'appcenterapp', insetType: '',
  name: app.name, size: '1x1', src: app.icon_url,
  backgroundColor: '', config: { appId: app.id }
}
```

采用单一运行器和单一图标组件，而不是给 117 个应用生成 117 套 Vue 模块。源码目前没有 App Center 目录/安装契约的等价实现，因此新增这些模块；保留既有阅读应用和原版应用注册。

### 2. 连接原生桌面添加与保存
依赖步骤 1。新增 `source/webos/ddli-lite/src/browser/app-center-host.mjs`：
- 从 `/chunks/stocksCache-Bg9B71aN.js` 导入 `b as useNavConfig`、`h as activeGroupId`；前者调用得到响应式 `Ref`，后者本身是当前分组的 Ref，不是函数。
- 从 `/chunks/addToDesk-BUsXhdV8.js` 导入默认 `addToDesk`。导出 `addAppCenterApp(appId)`：重新读取当前 navConfig，检查该 appId 是否已存在于任何分组/文件夹；存在则返回 `false`，不再添加。否则找到 `activeGroupId.value` 对应分组，找不到时采用第一组，确认 children 为数组且未达现有每组 300 项上限，再调用 `addToDesk(createAppCenterDesktopItem(appId))`，返回 `true`。
- 无分组时拒绝添加并显示“请先创建桌面分组”；children 异常显示“当前桌面分组不可用”；分组满显示“当前分组已满，请切换分组后添加”。不创建隐形分组，不让原函数向游离的 `[]` 插入后误报成功。
- `addToDesk` 已确认会同步生成新桌面实例 `id`、按当前组空位生成 `pos`、插入 children，再动态调用 `SAVE_CONFIG('navConfig')` 并提示成功。不要自己生成实例 id、计算位置、直接写 localStorage、调用后端写桌面或另建 installedApps 存储。
- 沿用现有保存调度器及身份隔离：游客保存在本浏览器，登录用户通过已有 `PUT /dtab/desktop` 和 revision/CSRF 链保存。保留原有失败提醒与退出保护；不增加第二套重试或同步系统。
- 添加函数不调用 `urlTo`、`window.open`、原生弹窗状态控制器，不创建 iframe，也不请求应用运行 URL。同步去重和同步插入足以防快速重复点击，不另加后台锁。

### 3. 实现 App Center 原生浏览界面与桌面图标
界面根类固定为 `.ddli-app-center`，中心桌面卡片为 `.ddli-app-center-card`，子应用卡片为 `.ddli-app-center-app-card` 并带 `data-app-id`；运行区域为 `.ddli-app-center-runner`，iframe 为 `.ddli-app-center-frame`。新增布局使用各组件内作用于上述根类的 CSS/inline style；不依赖原包未编译的新 Tailwind arbitrary class，也不改全局主题样式。
依赖步骤 1、2。所有新浏览器模块放 `source/webos/ddli-lite/src/browser/`，使用原包 Vue 渲染函数和已有主题/Element Plus 风格，不安装 React、Nuxt UI 或另一套 UI 库。

新增：
- `app-center-card.mjs`：App Center 自身的卡片，名称 `App Center`，显示应用中心图形、目录数量和“添加应用到桌面”。支持原生组件尺寸，1x1 为纯图标、2x2 为卡片；默认 2x2。卡片只负责展示，点击交给原版桌面分发。
- `app-center-dialog.mjs`：参照 `reader-dialog.mjs` 的 `modelValue,row,isEdit` props 和 `update:modelValue` 事件，使用 `/chunks/d-dialog-BK8MwWUY.js`，标题 `App Center`，宽 `min(1200px,94vw)`，高度 `Math.floor(Math.min(820,innerHeight*.86))+'px'` 随 resize 更新；`fullscreenBtn:true, openWindow:false, destroyOnClose:true`。**openWindow 是新标签页按钮，不是最大化开关。** 手机也保留该原生弹窗，利用 d-dialog 的移动端全屏行为，不复制阅读组件的移动跳转。
- `app-center-content.mjs`：发现页、分类、搜索、详情、我的应用。沿用旧 `AppCenter.jsx` 的分类：`all/发现`、`game/游戏`、`productivity/效率办公`、`cross-border-ecommerce/跨境电商`、`design/设计`、`developer/开发工具`、`education/教育`、`media/影音`、`utility/实用工具`、`installed/我的应用`。隐藏没有目录项的普通分类，保留“发现/我的应用”。桌面为左侧分类与右侧卡片列表，手机改为可横向滚动分类栏及单列卡片。
  - 发现页先展示 `featured` 项，再展示全部可见目录；分类/搜索结果不重复展示精选项。搜索 trim 后忽略大小写，匹配名称、介绍、标签及分类中文名，并与当前分类（包括“我的应用”）同时生效。
  - 卡片点击只打开详情；详情显示封面、名称、标签、介绍和媒体。图片懒加载；视频显示明确的预览链接，不自动嵌入/播放。简介复用旧 `DescMd/inlineMd` 支持的标题、列表、粗体、斜体、代码语义，以 Vue 文本节点构建，不使用未净化 HTML，不引入新的 Markdown 依赖。
  - 唯一应用动作是“添加到桌面”；已存在时禁用并显示“已添加”，附“请从桌面图标打开”。不保留旧中心的“启动”按钮，不把卡片双击做成运行捷径。
  - 安装状态由响应式 navConfig 与 `collectAppCenterIds` 推导，不保存第二份状态。桌面原生删除/移动到文件夹/切换账号后，中心重新反映状态；删除后能重新添加。删除继续使用 iTab 原生右键菜单，不新增“卸载并清数据”能力。
  - 空搜索显示“没有找到应用”；我的应用为空显示“尚未添加应用”；没有可见目录时显示“暂无可添加的应用”。缺图或加载失败显示名称首字母/本地 SVG 图形，缺封面省略封面。使用 `--d-*`、`--el-*` 和 currentColor，浅深主题均可读；详情和列表不加载运行 iframe。
- `app-center-app-card.mjs`：子应用桌面图标，props 固定为 `data:{type:Object,default:()=>({})},size:String`，通过 `data?.appId` 查目录显示 `icon_url`。桌面/文件夹展开传的是 `data:row.config`，市场预览可能只传 size，因此缺 data 也必须正常显示不可用图形。固定 1x1 添加，其他原生可选尺寸仍居中显示，不拉伸图片。图标失败显示名称首字母；未知 id 保留原桌面项。该组件绝不导入或挂载运行内容。根行的 `src` 必须保留：文件夹折叠缩略图不调用 card，直接读取 row.src；不为此改写原版文件夹渲染。

图标复用固定为 `app-center-app-card.mjs` 导出的 `AppCenterAppIcon` Vue 组件（props `appId:String`，内部管理图片错误状态），该模块默认导出的桌面 card 包装它；中心列表和详情也使用此命名导出。描述渲染函数只放在 `app-center-content.mjs` 内。不复制旧系统 AuthDialog、管理员编辑、反馈上报或旧安装权限检查。游客权限采用当前 iTab 的免登录组件惯例；第三方网站自己的登录仍由对方管理。

### 4. 点击后才挂载通用运行弹窗
依赖步骤 1；可与步骤 3 的中心 UI 独立实现，再在步骤 5 汇合。
- 新增 `app-center-app-dialog.mjs`，同样接受原生 `modelValue,row,isEdit`。根据 `row.config.appId` 从目录解析应用，标题用目录名称；Dialog 宽 `min(1280px,94vw)`、同中心高度算法、`fullscreenBtn:true,openWindow:false,destroyOnClose:true`。仅当 modelValue 为 true 时挂载内容。
- 新增 `app-center-app-content.mjs`，接受 `row:Object`。通过 `resolveAppCenterTarget(row)` 取运行记录；缺失 id、目录缺项或已下架时显示“此应用暂不可用，请返回 App Center”，不创建 iframe、不自动删图标。独立 `/app.html?component=appcenterapp&id=<桌面实例id>` 仍通过原版传入的 row 工作；无 row 时显示同一不可用状态，不默认启动第一款应用。Dialog 内以解析出的 app.id 作为内容 key，使切换应用时重置加载/游戏覆盖层状态，不泄漏上一个 iframe。
- 对支持嵌入的目录项创建一个 iframe，title 为应用名，`referrerpolicy='no-referrer'`，保留旧运行器兼容权限：
  - `allow='fullscreen; autoplay; camera; microphone; pointer-lock'`；摄像头/麦克风等仍需浏览器用户授权。
  - `sandbox='allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads allow-pointer-lock'`。
  - 不允许 top-navigation，不注入 DDLI token/cookie，不建立向第三方传身份的 postMessage 桥，不代理/改写外站来绕过 CSP 或 X-Frame-Options。
- 上方保留“重新加载”和“在原网站打开”操作。外链使用目录 HTTPS URL、`target='_blank',rel='noopener noreferrer'`，只在用户点击时触发。加载时提示；iframe load 后只结束加载指示，不宣称站点运行成功。常驻短提示“如页面空白或拒绝连接，可在原网站打开”，因为跨域下不能可靠检测 CSP 拒绝。明确 `allowIframe:false` 时不创建 iframe，直接显示“不支持内嵌显示”与手动外链。不要用超时自动新开页面。
- 参照 `lightread-content.mjs` 测量 d-dialog header 高度补内容区域，避免工具栏/iframe 被原生标题栏遮住；卸载时断开 ResizeObserver、移除事件监听并销毁 iframe，确保关窗后应用音频/活动不继续。
- 保留 Minecraft、GTA VC 的 `showCursor:false` 意图：运行区域内显示“点击开始游戏 / Esc 释放光标”的点击层，点击后移除并聚焦 iframe；允许游戏自行申请 pointer lock，退出 pointer lock 后恢复提示。不要复制旧 `document.body.style.cursor` 全局修改；不要承诺捕获跨域 iframe 内的 `/` 按键。该类应用设置 `closeOnPressEscape:false`，避免释放光标时误关整个窗口；关闭始终使用原生关闭按钮。

### 5. 注册组件并让用户从现有组件市场发现
依赖步骤 2–4 完成后一次接入，避免注册尚不存在的模块。
1. 在 `source/webos/ddli-lite/src/itab-2331-native-apps.mjs` 的 `nativeApps` 追加两个声明，ID 用 `appcenter` 和 `appcenterapp`（符合现有仅字母数字的 id 校验，**不使用 app-center-runner**）：
   - `appcenter`：card/dialog/content 分别为 `app-center-card.mjs`、`app-center-dialog.mjs`、`app-center-content.mjs`；modules 为这三项加 `app-center-host.mjs`；shared 为 `app-center-catalog.mjs`、`app-center-contract.mjs`；pages 为空。
   - `appcenterapp`：card/dialog/content 为三个 `app-center-app-*.mjs`；modules 为这三项；shared 同上；pages 为空。
   - 无 vendor、legacyContent、legacyUrls。shared 同一文件的同 URL 复用由现有校验允许。所有浏览器内部导入统一用 `/__ddli/<文件名>`，纯 shared 模块间采用同目录相对导入。
2. 复用现有 `adaptNativeAppRegistry` 六个接缝和 `buildItab2331Assets` 的文件收集；无需改写 loader、原包 vendor 文件或 `urlTo`。不设置 row.iframeSrc，否则原版会转入上游 widget.itab.link 分支。点击的既有路由是 `row.component → dialogApp.row → 已注册 dialog`。
3. 新增数据迁移 `source/webos/ddli-lite/migrations/014-app-center.sql`，使用 BEGIN/COMMIT，仅向 `itab_lite.public_widgets` 插入 App Center 一条记录：
   - id `_id` 均为 `00000000000000000000dd12`；component `appcenter`，name `App Center`，description `浏览应用，添加到桌面后点击图标运行`；type `component`，insetType/src/backgroundColor 均为空字符串，size `2x2`，config `{}`。
   - categories `ARRAY['efficiency','tool']`，sort_order `1`，published/recommended 均 true，requires_login false，tier `free`，review_note `dalios 网页应用目录；原生弹窗运行`。
   - 不修改任何成员桌面、默认模板、reader 行或其他目录项；不为每个网页应用插入 public_widgets 记录。主键冲突直接回滚并明确报错，不覆盖管理员已有记录。
4. 在 `source/webos/ddli-lite/src/cloud-database.mjs` 的 `DATABASE_MIGRATIONS` 追加版本 14；不增加表/列/权限，不改已有迁移文件。现有 `tests/cloud-database.test.mjs` 中硬编码最新版本、完整版本数组和表数量的实现细节断言应移除，不重新钉死新数字；保留并使用连续性、事务、校验和与重复迁移行为测试。
   - 精确处理 `tests/cloud-database.test.mjs` 的 `planning only advances a validated prefix...` 测试（当前 74–84 行）：移除 `[2,3,4]`、`[5,...,13]` 的版本字面量，分别按本测试传入的 `applied.slice(0,3)` 与 `migrations.slice(3)` 比较已应用/待应用次序；越界历史构造为 `{version:migrations.at(-1).version+1}`，保留未知、重复、缺口及 checksum 错误的拒绝断言。不得把这些数组重新写死为含 14 的新列表。

### 6. 在现有本地预览接通并保留运行数据
仅操作本地 18139；源文件改动在批准后进行。每次修改后按仓库规则运行 `node tools/check-layout.mjs`。
- 已只读确认现有 `ddlitab-reader-web:local`、`postgres:18.6-alpine` 镜像存在，reader web/db 健康；`Dockerfile.reader` 默认依赖的 `ddlitab-history2331-web:local` 镜像缺失。只读 psql 已确认本地迁移为 2–13 连续，owner/runtime 角色与下列值一致，`00000000000000000000dd12` 尚未被占用。
- 将 `source/container/Dockerfile.reader` 的固定 FROM 改为 `ARG DDLI_READER_BASE=ddlitab-history2331-web:local` 加 `FROM ${DDLI_READER_BASE}`，其余 COPY、USER、CMD 不变。本轮 build 传 `DDLI_READER_BASE=ddlitab-reader-web:local` 复用现有镜像；不把增量构建宣称为全新环境独立构建。
- 新增维护脚本 `tools/migrate-app-center-local.mjs`，仅接受 `--apply`。固定检查本地容器 `ddlitab-reader-web`/`ddlitab-reader-db`、数据库 `ddli_lite_reader_preview`，先要求现有迁移到 13，拒绝其他目标或未明确参数。读取已有 `runtime/reader-preview/db.env` 的 POSTGRES_USER/PASSWORD/DB 到内存（不回显、不写新账号文件）；用 `docker exec -i ddlitab-reader-web node --input-type=module` 的 stdin 在容器中导入 `/app/webos/ddli-lite/src/cloud-database.mjs` 的 `migrateDatabase`、`loadDatabaseMigrations` 和现有 pg。连接共享网络命名空间的 `127.0.0.1:5432`，使用现有 owner `ddli_reader_owner`、runtime `ddli_reader_runtime`。不走强制 TLS 的云 CLI，不暴露数据库新端口。
- 此脚本复用事务/校验和执行器，不手工 psql 绕过 migration ledger。允许已到 14 的重复运行返回无待迁移；若发现 id 被不同组件占用或历史不匹配，在任何写入前失败并报告。不要打印密码/连接串/整份配置。
- 使用已有 `tools/backup-reader-db.mjs` 先备份，再构建/仅重建 web 容器并迁移。Compose、`reader-entry.mjs` 现有 LightRead/AI 路由和挂载均保持，不重建 db、卷或账号，不触碰 18149、其他项目或云部署。

## Critical files & anchors
- `source/vendor/itab-2.3.31/chunks/main-Cgoff0cd.js`：组件图标 render 分支传 `data:row.config,size`；据此设计通用 app-card，原包只读。
- `source/vendor/itab-2.3.31/chunks/addToDesk-BUsXhdV8.js`：默认导出，当前组/第一组选择、无条件生成 id、位置计算和保存调用；不要复制这套机制。
- `source/vendor/itab-2.3.31/chunks/d-dialog-BK8MwWUY.js`：`fullscreenBtn` 与 `openWindow` 含义不同，移动端已自动 fullscreen；原包只读。
- `source/webos/ddli-api/src/lib/contracts.mjs`：`validDesktop` 已允许本方案的 config.appId，单组 children 上限 300；不扩大后端桌面契约。
- `source/webos/ddli-lite/src/browser/session-client.mjs`：`write` 使用 PUT、expectedRevision 和身份 generation，安装应留在原保存链，不能旁路。

## Verification

### 环境与精确命令
全部从 `D:/opt/ddlitab` 执行，需要已有 Node >=24、Docker Desktop、当前源码依赖和 Chrome。此规划阶段只读检查了文件、容器和镜像，没有执行下列写入/测试。

```powershell
node tools/backup-reader-db.mjs
docker compose -f source/container/compose.reader.yaml build --build-arg DDLI_READER_BASE=ddlitab-reader-web:local web
docker compose -f source/container/compose.reader.yaml up -d --no-deps --no-build --wait web
node tools/migrate-app-center-local.mjs --apply
```

实现后只跑一次定向检查：

```powershell
node --test source/webos/ddli-lite/tests/app-center.test.mjs source/webos/ddli-lite/tests/native-apps.test.mjs source/webos/ddli-lite/tests/cloud-database.test.mjs
node tools/check-layout.mjs
```

`app-center.test.mjs` 是新增确定性行为测试，仅覆盖容易出错的边界：跨分组/嵌套文件夹的重复识别、删除最后一个实例后的状态变化、`resolveAppCenterTarget` 对缺失/未知 id 返回 null、对有效 id 加伪造 row.url 时仍解析到同一目录记录。不要用源文本字符串匹配、固定目录数量或转发 mock 回声充当运行验证。117 条完整复制及 URL/id 唯一性用一次性脚本比对原 JSON 与新模块，重排目录/改显示名称不改变已固化 id。

### 数据迁移验收
一次性验证脚本固定为 `tools/smoke-app-center-postgres.mjs`，运行 `node tools/smoke-app-center-postgres.mjs`。只使用已有 `postgres:18.6-alpine`（`--pull=never`）、随机容器名、loopback 临时端口、临时存储，沿用既有脚本的 pg 与迁移执行器；不得指向 reader-preview。首次完整迁移后检查 App Center 与原 reader 条目；再创建一条合成桌面文档、修改 App Center 的可编辑展示字段，重跑迁移必须无新增且不覆盖这两者。固定业务断言不依赖公网。
- 上述脚本复用 `tools/test-shared-ai-postgres.mjs` 的临时容器/角色建立方式，额外通过 `createWidgets({pool}).listPublic(new URLSearchParams('name=App Center'))` 验证目录可读；报告写到 `artifacts/app-center-postgres.json`。
- 本地实际迁移前后记录目录变化及业务文档摘要，确认已有个人桌面、阅读数据未变。新目录可通过 `http://127.0.0.1:18139/widget/list?name=App%20Center` 读到 component=appcenter。

### 真实浏览器验收（不能用页面编译代替）
使用 `browser.open` 打开新隔离浏览器页，不借用用户现有登录页。现有工具示例 `tools/test-reader-native-guest.mjs` 提供原版添加面板控制器及 Chrome 环境；新验收用 browser 直接操作并截图，结束关闭所开的 tab。需要临时脚本时仅放 tools、产物放 artifacts。

1. **发现和添加中心**：打开 `http://127.0.0.1:18139/`，通过现有“添加图标 → 小组件”搜索 App Center，预览并添加中心卡片，关闭添加面板，点击中心卡片。确认分类、搜索、详情存在；搜索 `Desmos` 得到 `Desmos Calculator`。浅/深色、1440×900 与 390×844 均不横向溢出，操作控件可见。
2. **核心分段行为**：在添加前开始记录 page/iframe/document 请求和新窗口事件；点 Desmos 的“添加到桌面”。断言当前分组只增加一个 `component=appcenterapp,config.appId=<Desmos固定id>` 的 1x1 图标，有唯一实例 id/合法 pos，中心状态变为“已添加”；没有运行 iframe、没有新窗口、没有 `https://www.desmos.com/calculator` document 请求。图标和封面图片请求不算应用启动。快速重复点击/重新打开中心不能新增第二个实例。
3. **仅桌面点击运行**：关闭中心，确认桌面 Desmos 图标及名称，再点击该图标。确认原生 d-dialog 内出现唯一 iframe，src 为目录 URL，可放大/缩小；关闭后 iframe 被销毁，桌面保留图标。重新点击能再次打开，添加其他应用后不能串用前一应用 URL。
4. **持久化与去重范围**：等待原保存完成后刷新，图标仍在；移动到另一分组/文件夹后中心仍显示“已添加”；文件夹折叠预览有图标，展开后能点击运行同一应用；用原生右键菜单删除后刷新不复活，中心恢复可添加。空分组/满组边界可在隔离页面状态中构造，拒绝时不得出现伪成功或游离图标。
5. **登录保存**：仅用本地 `runtime/reader-preview/accounts.json` 的专用测试账号（不输出凭据），以真实登录进入现有桌面；记录基线后添加一个测试应用，观察真实 `PUT /dtab/desktop` 成功，在第二个独立浏览器上下文登录同一账号看到同一实例 id。另一测试账号不应出现该图标。只删除本次测试创建的图标，不覆盖整个个人桌面来复原。若凭据不存在，使用本地注册新建一次性测试成员，不使用真实用户账户。
6. **缺图/不可用/外站限制**：在隔离浏览器拦截一个图标为 404，仍显示可识别占位；以未知 appId 打开运行内容，显示不可用且无 iframe。对真实应用 document 响应注入 `X-Frame-Options: DENY` 的一次性网络场景，确认桌面不跳转、不自动弹新页，原生窗口与“在原网站打开”始终可用；仅手动点击后打开正确 HTTPS 地址且 opener 为 null。这只是故障模拟，不算外站成功运行。
7. **真实应用交互**：不拦截应用请求时，先在 Desmos iframe 输入 `y=x^2` 并看到图像；随后打开 Excalidraw 验证应用切换。若 Desmos 不可达，则在 Excalidraw 实际画出图形作为运行面证据；两者均不可达时尝试 Squoosh 载入一张本地测试图片并看到尺寸/压缩结果。三者全部不可达则记录具体响应/浏览器限制，不能把 load 事件或模拟页面写成真实应用验收通过。不得为过关修改外站 CSP。
8. **游戏与关闭释放**：以 Minecraft 检查点击开始提示、可聚焦/申请 pointer lock、Esc 不误关窗，关闭后释放 iframe/监听且宿主光标正常；该站不可达时改试 GTA VC。受外站可用性影响的游戏行为单独记录，不隐瞒。
9. **回归接缝**：打开已有阅读卡片和一个原版组件，确认仍可打开；不重复运行整个阅读导入/备份流程或全库测试。保留中心、添加后桌面、运行弹窗（含最大化）、手机界面的截图及请求观察证据。

## Assumptions & contingencies
- 用户已明确同意：只迁入 117 网页应用、站内弹窗运行、禁嵌入时提供手动外链。外站应用仍是第三方服务；iTab 同步的是图标/布局，不接管这些站点的账号、作品或游戏进度。
- 默认沿用当前免登录组件约定：游客可添加与运行，本机保存；登录用户用既有账号桌面同步。旧 dalios 的游客禁用策略不迁入。
- App Center 通过原有小组件市场添加，不自动修改现有用户桌面或默认模板。未提出云端发布，本次只交付本地 18139。
- 若实施期间版本 14 已被别的改动占用，使用当时 `DATABASE_MIGRATIONS` 的下一连续版本，迁移文件名和脚本预期随之调整；不得改写已应用迁移。若固定 public_widgets id 被别的组件占用，则停止该次事务并报告实际冲突，不擅自覆盖或换号。
- 若现有 reader 增量基础镜像也不可用，完成源码和隔离行为验证，但不得删除旧资源或用别的项目镜像替代；明确报告缺少 `ddlitab-reader-web:local` 本地运行前提。保留 dalios 和所有旧目录；所有新增源码/脚本/产物分别仅进入 source/tools/artifacts，私密配置仍只在 runtime。
