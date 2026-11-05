# 第一版本地验收：当前入口与证据（2026-11-02）

## 最新网站基本设置：已实现并本地验证，待用户体验

打开[网站设置](http://127.0.0.1:18149/admin/#/settings)，修改网站名称／图标地址／简介／帮助和联系链接后保存，刷新前台查看；帮助和联系在原“设置 → 关于”中，不增加首页区块。实际页面和HTTP已通过，测试值恢复；个人及公共网站数据不变，注册开关保留。392源码回归、后台类型检查／构建、593原件／599资源、新版13表备份恢复通过，当前54份报告；详情见`D:\opt\ddlitab\docs\SITE_SETTINGS.md`。以下公共库385测试等为此前阶段记录；旧用户验收不自动覆盖当前增量，不推送不部署。

## 最新公共网站库增量：已实现并通过本地验证，待用户体验

入口：[公共网站库](http://127.0.0.1:18149/admin/#/websites)。支持新增/编辑、多选原版分类、数字排序和上下架；最新已按用户确认迁入4420个普通网站，789站多分类及原顺序保留，8个功能入口暂不迁入。原版界面不重画；后台保存、原版双分类显示/搜索及全量分页字段核对通过，个人数据不变。385源码测试、593原件/599资源校验、导入后13表真实备份恢复通过。原3条测试记录仍下架，未点击添加写入个人桌面。范围、证据见`D:\opt\ddlitab\docs\WEBSITE_IMPORT.md`。

此前用户“验收通过没有问题”属于下述基线，不自动覆盖本增量。当前索引`local-handoff-current.json`的`runtimeMatchesSource=true`、`userAcceptanceComplete=false`、`wholeGoalComplete=false`、`releaseAllowed=false`；旧已验收索引另存`local-handoff-before-websites.json`。不推送、不部署。

## 此前已验收第一版基线（保留历史范围）

**用户于2026-11-02自行验收后明确确认“验收通过没有问题”，18149第一版本地验收通过，本地目标完成；不推送、不部署、不更新main。** 用户确认与程序证据分开记录，不编造未提供的逐项操作、浏览器名称或截图。

原Docker资源中途在当前引擎不可见，未确认物理数据是否被删除，也未删除旧数据盘。新PG/新卷/新库恢复了12表；10张业务表与新增测试便签前基线一致。当前重新验证了页面、接口权限、原包资源及新备份恢复，其他旧场景报告明确作为恢复前证据，不混算。

## 现在怎么打开

- 桌面：[18149](http://127.0.0.1:18149/)
- Vben后台：[18149管理](http://127.0.0.1:18149/admin/)
- 当前临时账号：historyadmin、historyfriend；密码只在本机 D:\opt\ddlitab\runtime\history2331\accounts.json，不发到聊天。
- 启停与备份操作：D:\opt\ddlitab\docs\LOCAL_RUN.md。
- 用户自行创建的demo、demo2此前已只读核实正常，新密码未收集或写入上述账号文件。手工清单与最终确认：D:\opt\ddlitab\docs\MANUAL_ACCEPTANCE.md。

当前引擎未重建18148网页和备份，也未创建其业务库。启动18149会按用户选择带起本项目共享PG，不启动或停止18148网页，也不更换数据库/数据卷。当前仅有18149的备份容器；原先两个备份容器自动恢复的描述属于恢复前环境。

## 已经实际做过什么

下面程序报告只证明各自范围，与后续用户整体确认分别记录，不表示所有异常情况均已覆盖。报告均位于 D:\opt\ddlitab\artifacts\itab-2.3.31\。

| 项目 | 实际证据 | 还不能算什么 |
| --- | --- | --- |
| 当前环境的归档恢复 | history-recovery-current.json：用户批准恢复07:48的90116字节归档，12表导入新库；10业务表匹配原基线，原归档/账号文件不变；history-recovery-browser.json验证新站正常退出重登和Vben三栏目 | 新增的08点离线测试便签不在归档内，未重新创建；不是原卷被找回 |
| 原版2.3.31与旧流程迁移 | 原包593文件、18149公开599资源严格核对；live-assets-history.json。最近完整源码日志 D:\opt\ddlitab\artifacts\full-tests-current.txt 为372通过，来自上轮实际运行 | 没做Makers构建，不是云端通过 |
| Docker Desktop、PG18、18149启动 | history-startup-actual.json：从Docker未运行状态恢复，实际启动器启动已停止PG并构建18149，原PG ID/卷不变；启动后、登录前12表与先前归档一致，18148网页仍停止 | 不是主动全局停机或整机断电测试 |
| 当前后台修复已进入运行版本 | 同一实际启动报告核对admin/template运行SHA与源码一致；前后隔离报告isolated-admin-current.json、isolated-admin-fixed-current.json保留原失败与修复结果 | 隔离假账号不等于用户亲自创建账号 |
| 桌面、网址、分组与位置 | history-desktop-edit-db.json、history-desktop-drag-db.json、history-group-delete-db.json：18149实际页面编辑、拖动、获准删除新建测试分组，其余范围分别核对 | 不把单个拖动当所有布局都通过 |
| 搜索、天气与公共组件 | history-search-navigation-browser.json：18149原搜索框回车后真实打开百度新页，搜索词保留；history-public-browser.json、history-public-http.json：18149天气/热榜/电影卡片/一言/壁纸列表实际显示及HTTP通过 | 外站页面抓取超时，搜索只证明正确跳转，不证明结果内容或天气准确性；未授权联想词 |
| 官方静态壁纸 | history-wallpaper-db.json：实际选择、关闭并刷新后保留，其他字段和账号不变 | 不包括动态壁纸、所有来源、私人图片上传或下载 |
| 便签V2增量同步与迁移 | 原版升级、旧便签迁移、编辑、重连补传、冲突副本、获准删除与账号隔离的分场景记录见 D:\opt\ddlitab\docs\NOTES_V2.md；history-notes-race-after.json、history-notes-immediate-reopened.json分别验证同浏览器双页冲突及普通立即关页修复 | 不是双独立浏览器或强制崩溃测试；历史失败原样保留 |
| 当前版本正常退出、游客、重登 | history-current-saved-logout-browser.json及history-current-saved-relogin.png：当前新版对已保存内容实际退出，游客不显示个人便签，重登原正文仍在 | 未同步退出另列待验，不拿正常退出代替 |
| DDLI历史恢复 | history-desktop-browser-restore.json、history-v2-browser-restore.json、history-browser-restore.json：18149桌面、便签、待办分别恢复；手动最近5点、恢复前保护点，V2版本不倒退 | 各报告是对应时间的场景，不要求旧恢复值等于现在的编辑结果 |
| Vben三栏目和权限 | 当前Vben实际显示用户管理、网站设置、默认桌面；history-admin-read.json、history-admin-write-guards.json验证读写权限拒绝，服务端控制权限；用户亲自创建demo/demo2 | 不是只靠隐藏按钮；用户整体确认不改写程序报告为逐项改密操作日志 |
| 停用后会话失效及恢复 | history-disable-ui-http-db.json：用户本次明确授权的18149 Vben停用/恢复historyfriend，旧会话401，恢复后旧会话仍失效，新登录成功；10张稳定表不变 | historyfriend当前正常，不是永久停用或改密 |
| 新用户继承默认桌面 | isolated-admin-fixed-current.json：独立假账号实际HTTP验证注册及后台创建继承当时模板，原账号不被后续设置覆盖；18149模板保存/恢复见history-default-template-restored.json | 用户已亲自创建两个账号并整体确认通过；未提供模板继承的逐项截图，程序记录仍限原范围 |
| 真实备份恢复 | 新环境history-backup-restore.json：实际90215字节归档恢复到新校验库，12表摘要一致且源库不变；备份容器正常 | 不证明24小时完整周期或角色/ACL灾难重建 |
| 桌面重置 | history-reset-cancel-db.json：18149游客/登录态预览取消；isolated-desktop-reset-current.json：独立假账号实际HTTP提交图标/设置重置及重试、其他内容不变 | 用户已整体确认通过，未另交页面重置执行明细；不把预览取消报告改成提交通过 |
| 扩展、历史、书签入口 | 按用户逐项确认保留原图标、显示如何打开浏览器相应页面的操作说明；不是读取或上传浏览器个人数据 | 不安装配套扩展，不伪装成已取得插件权限 |
| 免费工具与PDF范围 | 本期免费，后续DDLI套餐另议；原入口及已有代码保留。PDF按用户最新决定暂缓 | 不接支付、不开发Office引擎，不把暂缓能力算交付 |

## 用户最终确认

用户自行接手验收后，明确回复“验收通过没有问题”，据此关闭本地验收阶段。确认原文、当前库、恢复批次、网页镜像及源码摘要记录于D:\opt\ddlitab\artifacts\itab-2.3.31\user-acceptance-20261102.json。用户未提供逐项操作明细，此记录只代表整体接受，不宣称代理观察了所有手工步骤。

## 保留的证据局限

1. **未同步退出：** 用户已明确批准该条为可丢弃测试内容。恢复前实际点击离线退出，出现同步未完成提示；PG不变，联网后完整可见文字自动保存为version4/cursor28，原有便签及其他业务数据未变。随后原运行环境不可见，因此原环境内连续退出重登未完成；新环境已另做正常退出重登。两阶段见history-logout-20261102-result.json、history-recovery-browser.json，不合并成一次不间断流程。该新便签不在07:48归档，目前未补写。
2. **18149页面重置提交：** 代理保留的独立证据只有预览取消和假账号HTTP测试；用户此次整体确认通过，没有另交页面重置明细，不补写代理实际提交过。
3. **用户亲自操作：** demo、demo2由用户创建且已只读核实；用户选择自行验证后整体确认通过，未另交新密码/改密、自助注册、两个独立浏览器的逐项执行日志。用户确认和程序证据分开，密码只在本机输入，不收集或补造测试数据。收尾只读确认注册仍关闭、默认模板仍为null。

不为配额耗尽、损坏、断电等额外场景无限追加设计或测试框架；不扩大已确认的第一版范围。发现实际问题就修，未经执行的项目不算完成。

## 记录从哪里看

- 当前简表：D:\opt\ddlitab\docs\FIRST_EDITION_STATUS.md。
- 实际运行和证据索引：D:\opt\ddlitab\artifacts\itab-2.3.31\local-handoff-current.json；runtimeMatchesSource=true、userAcceptanceComplete=true、wholeGoalComplete=true、releaseAllowed=false。
- 全部过程与历史失败：D:\opt\ddlitab\docs\WORK_STATE.md，以及各带时间的原始报告。
- 原验收文档完整副本：D:\opt\ddlitab\docs\ACCEPTANCE_BEFORE_20261102.md。里面的18148入口、旧测试数和“尚未修复”等描述仅是当时记录，不作为当前操作指南；本页和用户最新确认优先。

最终交付已由用户整体本地验收通过，不是发布。更新wwvvv/ddlitab的main、推送或部署仍须另行明确批准。

### 当前新环境停启已复验（2026-11-02）
D:\opt\ddlitab\artifacts\itab-2.3.31\history-recovery-restart.json：当前新PG、18149网页/备份实际全部停止，再通过现有启动器自动拉起PG并启动网页/备份；PG ID和数据卷不变，12张表摘要一致，原浏览器会话无需重新登录，刷新可读取原便签。停止脚本要求18148存在的兼容缺陷已修复，失败记录保留；仍不停止PG或18148，只有这次特定验收在确认恢复标签和PG ID后额外停止了新PG。日常停止命令保持只停18149网页/备份。
