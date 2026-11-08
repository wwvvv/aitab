# 阅读组件（基于 LightRead）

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
