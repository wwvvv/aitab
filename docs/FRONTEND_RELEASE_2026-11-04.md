# 新前端生产发布与首管交付（2026-11-04）

> **历史阶段报告：**本文保留前次 `dp01d7o628ou` 发布时的结果与限制，不作为最新状态。后续增量维护已发布为 `dpyir9uw8fo1`，自助改密、备份状态和生产历史 UI 补验见 [本轮剩余完善交付](REMAINING_IMPROVEMENTS_2026-11-04.md)。最新回读中，最早 `dpbk49hqjhy0` 已为 **Invalid**；当前确认的直接回退参考是仍为 Success 的 `dp01d7o628ou`。下文旧版本、测试结果和当时待办原样保留。

## 当前结论与入口

新 iTab 2.3.31 前台与 Vben 后台已发布到原 Makers 项目，接通此前升级的原 API 与独立 PG18。最终生产版本为 dp01d7o628ou；平台回读、真实浏览器、生产首管、图标映射和最新备份均已完成对应验证。本文记录本轮实际交付，不把页面访问验证外推为所有生产业务写操作均已验收。

- 前台：[https://web.ddli.cn/](https://web.ddli.cn/)
- 后台：[https://web.ddli.cn/admin/](https://web.ddli.cn/admin/)
- 管理员用户名：ddliadmin。
- 初始密码文件：D:\opt\ddlitab\runtime\frontend-release-20261104\first-admin.password。密码未输出到聊天、源码、报告或截图。
- 如在本次升级期间打开过网站，建议先按 Ctrl+F5 强制刷新一次。电影静态文件使用长缓存且本次沿用原文件名；新浏览器已取到最终字节，不据此声称旧客户端缓存自动失效。
- 首次访问保留原版“新增全局快捷搜索”引导，关闭其右上角按钮即可继续使用。

当前可运行版本已经完成发布。用户对新增云端体验的接受、个人数据完整写入流程的生产验收及下列运维待办仍分别记录，未把工程验证写成项目全部完成。

## 发布与运行版本

| 项目 | 最终状态 |
| --- | --- |
| Makers 项目 | ddli-web-mvuxg4ch / makers-zowchig94sck，Upload / mainland / Normal |
| 正式域名 | web.ddli.cn，仍绑定原项目 |
| 最终部署 | dp01d7o628ou，Production / Success，唯一 UsedInProd=true；Project.Deployment 同步指向此部署 |
| CLI 完成 | 2026-11-04 11:50:04.141 UTC，即北京时间19:50:04 |
| 平台回读 | 2026-11-04 11:52:17.641 UTC，22/22项通过 |
| 原生产版本 | dpbk49hqjhy0 保留，Success，UsedInProd=false |
| API | 原 tabapi.ddli.cn / ddli-independent-api，仍使用升级后的同一镜像 |
| API Image ID | sha256:dc445d60c88238dcdecabc402ef9b48646015241678224c8cf6cfea6237b2e45 |
| API 最新启动 | 2026-11-04 11:55:17.038888231 UTC，即北京时间19:55:17；仅启用图标配置后重启 |
| 数据库 | 原 ddli-remote-pg18 / ddli_lite_preview；PG启动时间仍为2026-10-29 01:07:32.019448336 UTC |
| 健康与连接 | API healthy，本机health200/ready=true；公网API health404；数据库回环15439及严格TLS保持 |
| 发布授权 | 本轮已获准对现有Upload项目做一次手动生产发布；未推送Git或更新main，后续main发布规则仍有效 |

最终候选位于：

- 源候选：D:\opt\ddlitab\artifacts\cloud-existing-makers-moviefix-20261104-web
- 预构建：D:\opt\ddlitab\artifacts\cloud-existing-makers-moviefix-prebuilt-20261104-web
- source manifest SHA-256：f803f21b024a9ce69420b6d24a96caffc4feb9ecb4172419eca71c9e896b0b83
- 官方函数包 SHA-256：ccb134f35257401c98e4a0441147c8f28a7efb7d60f831d2a1d79e79ba9e2bd1

原版593文件在生成前后完整校验不变。最终源候选5383项、预构建静态5300项均按清单校验；包内含4480个图标及221个后台文件。电影修复相对MIME修复候选仅改变一个电影chunk，其他5382个交付文件与官方函数输出逐字节保持。候选报告的 productionPublished=false 是构建当时快照，发布结果另有独立记录，未覆盖历史证据。

## 本轮实际修正

### 浏览器模块 MIME

首次发布 dpfn84dvh6l3 后，静态GET虽然200且内容正确，平台把 .mjs 返回为 application/octet-stream，浏览器在 nosniff 下拒绝加载，首页无法渲染。

在现有 assemble-makers.mjs 中为实际交付的13个 .mjs 枚举精确响应头规则，Content-Type为 text/javascript; charset=utf-8，并保留原四项安全响应头。实际组装测试2/2通过；MIME修复部署 dp9uq0yw131i 后真实浏览器已能渲染，最终部署继续验证两个启动模块的MIME、nosniff、TLS及字节一致性。

### 电影组件首次加载的空图片请求

电影接口真实返回正常图片，原组件在异步数据到达前把空对象的 mov_pic 拼成 url(undefined)，产生 /undefined 的404。修正仅位于既有、摘要固定的 itab-2331-site.mjs 适配层：没有有效图片字符串时用 background-image:none，图片到达后沿用原URL和颜色。

站点适配测试5/5通过，覆盖缺失、undefined、null、空串、空白字符串、有效HTTPS图片及严格原件哈希拒绝。原件未修改。最终电影文件公网SHA为 cf102fed1072f666126fdcfb414cffa7dfe45f60a3b27a917c8a1fa922af88f8，与165573字节候选完全一致；最终浏览器未观察到 /undefined 请求。

### 验收脚本与正常界面交互

后台头像图片加载后不再显示用户名尾字，原注销定位方式失效；最终根据实际头像元素、可见菜单和“确 认”按钮完成鼠标注销。首页的原版“新增全局快捷搜索”引导异步出现，早先一次可见性检查漏过，引导遮挡头像导致工具超时；已按实际关闭控件操作后复验通过，产品引导保持原样。

早期Axios错误来自工具主动阻断 /stat/userHm GET。核对该公共只读请求后，仅放行这个精确GET；其他非读取请求和统计拦截保持，未用响应替身、关闭TLS或忽略全部Axios错误来通过验收。工具补充了失败阶段、具体定位信息及遮挡DOM记录。所有原失败报告保留。

## 验证结果与边界

| 验证 | 实际结果 | 范围 |
| --- | --- | --- |
| 前次API升级回归 | 500/500源码、真实PG接管12/12、克隆79请求、最终镜像17请求、旧调用20请求、公网API9/9通过 | 前一API升级阶段证据；本轮未重复整套500项 |
| 本轮组装与电影适配 | 2/2、5/5通过 | 真实组装输出、模块MIME、空图片及原件约束 |
| 首轮公开HTTP检查 | 17个HTTP检查组通过，共20个主动GET | 静态字节、模板投影、目录数量、保护接口与方法门禁；当时浏览器组失败保留 |
| 最终平台回读 | 22/22通过 | 原项目、区域、域名、唯一生产指针、部署状态与旧记录保留 |
| 最终游客浏览器 | 3/3通过，2026-11-04 12:00:32.641 UTC完成 | 图标启用后的最终部署，两个启动模块+真实首页、关闭首访引导、前台登录框、后台登录表单及users访客守卫 |
| 首管登录与后台 | 10个检查通过 | 实际登录、身份权限、刷新后会话及7个后台页面 |
| 首管实际鼠标注销 | 完整流程通过 | 登录200、会话200、点击头像/退出/确认、注销200、后续会话401；测试会话已清理 |
| 公网图标映射 | 3个公共JSON及6个独特图标抽查通过 | 映射地址、200、图片MIME、TLS、长度/字节/SHA与候选相同 |
| 最新备份与副本 | 实际service成功，离机备份/配置SHA匹配，ACL通过 | 本轮最新归档未再做恢复演练；前一API升级归档已真实恢复并验证16表及权限 |

最终游客浏览器使用新建的Chrome临时上下文和正常证书验证。真实首页标题为DDLI Tab，未观察到本站静态资源失败、pageerror或 /undefined 请求，/stat/userHm GET为200。验收为游客读取流程，非读取请求被拦截；不能替代真实账号的便签、历史恢复和个人桌面写入验收。三张最终截图保存在该报告目录。

七个后台页面为用户管理、网站设置、默认桌面、公共网站库、公共壁纸、组件管理和备份记录，对应真实API全部200。此验证执行于MIME修复版；其221个后台文件、函数bundle、路由及MIME配置与最终仅修改电影chunk的版本逐字节相同。本轮未在最终部署重新遍历七页，最终部署另行复验了后台游客登录与访问保护。原整套管理员报告顶层仍为passed=false，前10项成功与随后独立退出成功分别引用。本轮未修改站点设置、公共目录或原用户业务内容。

## 首管与数据保全

使用现有维护CLI创建新的 ddliadmin；生产成员总数由1变为2，管理员为1，documents仍为0。原用户未被自动提权、改密或覆盖；创建前后原成员记录及既有文档、会话、设置和迁移记录按当时基线验证保持。注册仍关闭。

初始密码为随机生成值，仅保存在受限私密文件中；Windows目录和副本仅允许当前用户与SYSTEM访问。服务器首管初始化前后均实际备份，临时精确管理HBA规则已恢复为原字节，不留下开放管理通道。验证只创建和撤销首管测试会话，未新建普通生产测试用户或业务内容。

当前后台没有首管自身或其他管理员的密码修改入口，也没有强制首次改密流程；不能把现有普通用户密码重置功能当成首管改密已经完成。该项单独列入后续完善范围。

## 图标启用与运维收尾

静态文件实际发布后，在现有生产配置中只增加 DDLI_ICON_DIRECTORY=/app/itab-icons，其余字段与上阶段关闭图标后的私密快照逐项一致。配置原件和启用前快照保留，以原文件写入方式保持只读文件绑定的inode，再受控重启同一API镜像；API重新healthy，PG及其他4个现有运行容器的启动时间和镜像均未改变。

网站库、组件库和默认桌面响应分别观察到5、5、122个独特本站图标地址。每个响应取2个，共6个独特图标，公网200、图片MIME和字节校验均通过。这是明确的公网抽样，不声称4480个图标已逐个通过公网请求。运行时仍按已有实现把桌面保存地址归一为原始URL，启用配置本身不改写数据库业务内容。

每天北京时间03:30、最多随机延后120秒的服务器备份timer保持enabled/active。本轮再次实际执行service成功，最新归档：

- 名称：scheduled-20261104T115810Z-3158572.dump
- 大小：658281字节；服务器权限600。
- SHA-256：a27ca7ad6b676cf0c31f359f45785ca639e16202f3daa9850a185e462db5a106
- 服务器：/opt/ddli-api/backups/scheduled/scheduled-20261104T115810Z-3158572.dump
- Windows：D:\opt\ddlitab\runtime\frontend-release-20261104\scheduled-20261104T115810Z-3158572.dump
- 当前配置副本：D:\opt\ddlitab\runtime\frontend-release-20261104\api-config.current-icons-enabled.private.json

远近文件SHA均已核对，Windows私密ACL已实际检查。此次为一次离机副本，尚未实现自动异地复制、留存清理和备份失败告警。最新归档未重复恢复；此前API升级阶段归档 scheduled-20261104T084422Z-3108028.dump 的真实16表恢复及所有权/权限验证继续作为独立证据保留，两个归档对应不同数据时间点。

## 回退依据与未完成项

原部署 dpbk49hqjhy0、两个中间成功部署及旧API容器/镜像保留。现有CLI未验证独立rollback子命令；Makers历史记录的重新部署应经控制台执行并重新验证生产指针，不能把保留记录称为已测试的一键回退。

若回到不含 /itab-assets 的原前端，必须先恢复API关闭图标映射的配置，以同一镜像重启并确认输出原始图标地址，再切回旧前端，否则旧前端会接到不存在的本站图标地址。本轮没有执行生产前端回退演练。启用前私密快照位于 /opt/ddli-api/upgrades/20261104-controlled-upgrade/frontend-release/icons-enabled-20261104T115513180Z/api-config.before.private.json；配合同一新版API使用，不能把它当旧数据库降级方案。新功能写入后的数据库向旧版本无损降级未承诺。

尚需分别落实或验收：

1. 云端个人桌面、便签V2和历史恢复的完整真实账号写入组合，以及后台修改后前台读取的往返；本轮只读发布验收不覆盖这些生产写操作，已有本地/克隆证据保留。
2. 首管自身改密、备份自动异地复制、留存与失败告警。
3. 平台访客geo/IP、其他上游能力及实际失败降级；本轮不外推为全部48个公共入口或所有函数均完成公网专项验证。
4. 后续Git仓库/main/CI发布流程。此次手动例外已完成，不自动改变既定后续发布规则。
5. PDF组件继续按用户决定暂缓。云端新增体验仍待用户实际使用反馈。

## 主要变更与证据索引

代码仅修正既有交付/适配并补对应回归：

- source/webos/ddli-lite/scripts/assemble-makers.mjs
- source/webos/ddli-lite/src/itab-2331-site.mjs
- source/webos/ddli-lite/tests/makers-icon-delivery.test.mjs
- source/webos/ddli-lite/tests/site-settings.test.mjs
- tools/verify-production-frontend-20261104.mjs

最终及关键证据（均在 D:\opt\ddlitab 下）：

- artifacts/frontend-release-result-20261104.json
- artifacts/frontend-moviefix-candidate-20261104.json
- artifacts/frontend-production-moviefix-deploy-20261104.json
- artifacts/frontend-moviefix-platform-readback-20261104.json
- artifacts/frontend-first-admin-bootstrap-20261104.json
- artifacts/production-admin-20261104-20261104T113551670Z/report.json（前10项通过，原末尾注销定位失败保留）
- artifacts/production-admin-logout-final-20261104-20261104T114856398Z/report.json
- artifacts/production-frontend-20261104-20261104T115237912Z/published-movie-chunk.json
- artifacts/production-frontend-20261104-20261104T120014467Z/report.json
- artifacts/frontend-production-icon-enable-20261104.json
- artifacts/frontend-production-icon-public-verification-20261104.json
- artifacts/frontend-release-final-backup-20261104.json

先前API升级完整过程见 [原API升级阶段报告](API_UPGRADE_RESULT_2026-11-04.md)，剩余事项见 [云端缺口](CLOUD_GAPS.md)。首轮MIME失败、电影空图片、工具阻断统计请求、注销定位和异步首访引导超时均保留原报告，未改写成历史成功。
